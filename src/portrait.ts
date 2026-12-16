import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Group, LineSegments, Mesh,
  NormalBlending, OrthographicCamera, PlaneGeometry, Points, Quaternion, Scene, ShaderMaterial, SphereGeometry,
  TorusKnotGeometry, Vector2, Vector3, WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshSurfaceSampler } from "three/addons/math/MeshSurfaceSampler.js";

export type PortraitOptions = { index: number; paused: boolean; light: boolean };

// Ease toward a new gaze without overshooting or depending on the frame rate.
class HeadAxis {
  angle = 0;
  target = 0;
  velocity = 0;

  hold(angle = this.angle) {
    this.angle = this.target = angle;
    this.velocity = 0;
  }

  step(dt: number, rate: number) {
    const offset = this.angle - this.target;
    const change = this.velocity + rate * offset;
    const decay = Math.exp(-rate * dt);
    this.angle = this.target + (offset + change * dt) * decay;
    this.velocity = (this.velocity - rate * change * dt) * decay;
    if (Math.abs(this.angle - this.target) < .0005 && Math.abs(this.velocity) < .005) {
      this.hold(this.target);
    }
  }
}

// Counter-rotate the lower neck, tapering to the full head turn at the jaw.
// Use the same deformation for the solid scan, dots and connecting lines.
const neck = `
  uniform vec4 inverseTurn;
  vec3 pose(vec3 p) {
    float base = 1. - smoothstep(-2.95, -.85, position.y + max(position.z, 0.) * .42);
    vec4 q = normalize(mix(vec4(0.,0.,0.,1.), inverseTurn, base));
    return p + 2. * cross(q.xyz, cross(q.xyz, p) + q.w * p);
  }
`;

// Coordinates on the scan, in model units. The eyes are slightly asymmetric.
const eyes = `
  uniform float blink;
  uniform vec2 gaze;
  const vec2 leftEye = vec2(-.705,.885);
  const vec2 rightEye = vec2(.465,.89);
  vec2 socket(vec3 p) {
    return p.xy - (p.x < 0. ? leftEye : rightEye);
  }
  // The upper lid covers most of the opening during a blink.
  float aperture(vec2 uv, float side) {
    float x = uv.x / .27;
    float arch = max(0., 1. - x*x);
    float seam = -.028 + .018 * x * side;
    float top = seam + .101 * arch * (1. - blink);
    float bottom = seam - .058 * arch * (1. - blink);
    return min(top - uv.y, uv.y - bottom);
  }
`;

const vertex = `
  ${neck}
  ${eyes}
  uniform float time, scale, spread, kind;
  uniform vec2 pointer;
  attribute vec3 seed;
  varying vec3 tint;
  varying float alpha;
  #if defined(NETWORK) || defined(NODES)
    varying vec4 eyeOffset;
  #endif
  uniform bool light;
  void main() {
    vec3 n = normalMatrix * normal;
    vec3 p = position;
    float phase = time*.6 + seed.y*64.;
    float dust = step(.84,seed.x);
    float stray = dust * pow(seed.z, 4.) * 2.8;
    float wind = sin(p.y*2. + time*.7 + p.z);
    if(kind>2.5) {
      // Interference from two travelling waves and a pointer-controlled ripple.
      vec2 offset = p.xz - pointer*5.;
      float radius = length(offset);
      float u = p.x*1.6 + p.z*.73 + time;
      float v = p.z*2.1 - time*1.35;
      float wave = 4.*radius - time*2.4;
      p.y += .8*sin(u) + .48*cos(v) + .42*sin(wave);
      vec2 slope = vec2(1.28*cos(u), .584*cos(u)-1.008*sin(v))
                 + 1.68*cos(wave)*offset/max(radius,.001);
      n = normalMatrix * normalize(vec3(-slope.x,1.,-slope.y));
    } else if(kind>1.5) {
      p += normal * (.12*sin(4.*p.x + time)*cos(p.y*4. - time*.6));
    }
    p += normal * (stray + spread * (1. + seed.y*4.));
    p += (stray + spread)*vec3(.35*sin(phase),.3*cos(phase*.7),.4*wind);
    if (kind < .5) {
      p = pose(p);
      n = normalMatrix * pose(normal);
    }
    vec4 view = modelViewMatrix * vec4(p,1.);
    #if defined(NETWORK) || defined(NODES)
      // Fade even long connections that cross the eyes in projection.
      vec2 a = (modelViewMatrix * vec4(leftEye,1.94,1.)).xy;
      vec2 b = (modelViewMatrix * vec4(rightEye,1.94,1.)).xy;
      eyeOffset = kind < .5 ? vec4(view.xy - a,view.xy - b) : vec4(1.);
    #endif
    float x = view.x;
    float y = view.y;
    float rim = pow(1. - abs(n.z), 2.);
    float key = max(0.,dot(n,normalize(vec3(-.65,.66,.34))));
    float edge = max(0., dot(n,normalize(vec3(.85,.4,-.25))));
    float pulse = pow(.5+.5*sin(3.*p.y - time*1.7 + p.x*1.1),12.);
    float glow = .25 + 1.28*key + rim*.78 + .65*edge + .24*pulse;
    float hue = smoothstep(-2.1,2.25,x - .24*y + wind*.18);
    vec3 blue = mix(vec3(.13,.86,1.),vec3(.17,.36,1.),smoothstep(.0,.62,hue));
    tint = mix(blue,vec3(.67,.32,1.),smoothstep(.5,1.,hue));
    tint = mix(tint, vec3(.8,.95,1.), min(.68,.35*key*key + .28*rim));
    if(light) tint = mix(vec3(.0,.36,.65),vec3(.29,.04,.75),hue);
    float fade = kind<.5 ? smoothstep(-3.35,-.72,p.y) : 1.;
    if (kind > 2.5) fade = 1. - smoothstep(2.36,3.18,max(abs(position.x),abs(position.z)*1.12));
    alpha = (.23 + seed.y*.77) * glow * fade;
    alpha *= mix(smoothstep(-.15,.12,n.z),.58,dust);
    if (kind > 2.5) alpha *= .58;
    alpha *= (1.-spread) * (.88 + .12*sin(phase*3.));
    float size = (.87 + seed.z*1.48 + 1.7*step(.982,seed.y));
    #ifdef NETWORK
      alpha = (.2 + .35*pulse)*fade*(1.-spread);
    #endif
    #ifdef NODES
      size = (8. + seed.z*20.);
      alpha = (.8 + .36*sin(phase*1.8))*fade*(1.-spread);
    #endif
    if (kind < .5 && position.z > 1.55) {
      float opening = aperture(socket(position), sign(position.x));
      alpha *= 1. - .94 * smoothstep(-.032,.012,opening);
    }
    gl_PointSize = max(1.,scale*size);
    gl_Position = projectionMatrix * view;
  }
`;

const fragment = `
  varying vec3 tint;
  varying float alpha;
  #if defined(NETWORK) || defined(NODES)
    varying vec4 eyeOffset;
  #endif
  void main() {
    float a = alpha;
    vec3 color = tint;
    #if defined(NETWORK) || defined(NODES)
      vec4 offset = eyeOffset * vec4(1.,1.45,1.,1.45);
      a *= smoothstep(.18,.52,min(length(offset.xy),length(offset.zw)));
    #endif
    #ifndef NETWORK
      float d = length(gl_PointCoord - .5)*2.;
      #ifdef NODES
        a *= exp(-d*4.) + 1.2*(1.-smoothstep(.08,.2,d));
        color += vec3(.65)*(1.-smoothstep(.0,.19,d));
      #else
        a *= 1. - smoothstep(.36,1.,d);
      #endif
    #endif
    gl_FragColor = vec4(color, a);
  }
`;

// The dots, glowing nodes and connections share one coordinate system and shader.
function sampleSurface(mesh: Mesh, count: number) {
  const sampler = new MeshSurfaceSampler(mesh).build();
  const p = new Vector3(), n = new Vector3();
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    sampler.sample(p, n);
    p.toArray(positions, i * 3);
    n.toArray(normals, i * 3);
    seeds[i*3] = Math.random();
    seeds[i*3+1] = Math.random();
    seeds[i*3+2] = Math.random();
  }

  const cloud = new BufferGeometry();
  cloud.setAttribute("position", new BufferAttribute(positions, 3));
  cloud.setAttribute("normal", new BufferAttribute(normals, 3));
  cloud.setAttribute("seed", new BufferAttribute(seeds, 3));

  const nodes = new BufferGeometry();
  const nodeCount = 580;
  const edges: number[] = [];
  const points: Vector3[] = [];
  for (let i = 0; i < nodeCount; i++) {
    const point = new Vector3().fromArray(positions, i*3);
    const height = .05 + Math.pow(Math.random(), 3) * 1.12;
    point.addScaledVector(n.fromArray(normals, i*3), height);
    points.forEach((other, j) => {
      if (point.distanceToSquared(other) < .43) edges.push(i, j);
    });
    points.push(point);
  }
  nodes.setFromPoints(points);
  nodes.setAttribute("normal", new BufferAttribute(normals.slice(0, nodeCount*3), 3));
  nodes.setAttribute("seed", new BufferAttribute(seeds.slice(0, nodeCount*3).map(v => v*.82), 3));
  const web = nodes.clone().setIndex(edges);
  return { cloud, nodes, web };
}

export async function mountPortrait(
  canvas: HTMLCanvasElement, options: PortraitOptions, signal: AbortSignal,
) {
  const gltf = await new GLTFLoader().loadAsync(import.meta.env.BASE_URL + "face.glb");
  if (signal.aborted) return;
  const head = gltf.scene.children[0] as Mesh;
  head.geometry.translate(0, -.83, 0);
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-5, 5, 5, -5, .1, 50);
  camera.position.z = 15;
  const group = new Group();
  scene.add(group);
  const identity = new Quaternion();
  const pointer = new Vector2(), target = new Vector2();
  const gaze = new Vector2(), gazeTarget = new Vector2();
  const uniforms = {
    pointer: { value: pointer },
    gaze: { value: gaze }, blink: { value: 0 },
    inverseTurn: { value: new Quaternion() },
    time: { value: 0 }, scale: { value: 1 }, kind: { value: 0 },
    spread: { value: 0 }, light: { value: options.light },
  };
  const material = (defines: Record<string, number>) => new ShaderMaterial({
    uniforms, defines, vertexShader: vertex, fragmentShader: fragment,
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  });
  const shapes = [
    head,
    new Mesh(new TorusKnotGeometry(1.91, .57, 320, 48, 2, 3)),
    new Mesh(new SphereGeometry(2.63, 120, 80)),
    new Mesh(new PlaneGeometry(6.35, 5.7).rotateX(-Math.PI/2)),
  ];
  const count = canvas.clientWidth < 600 ? 75000 : 165000;
  const surfaces = new Map<number, ReturnType<typeof sampleSurface>>();
  function surface(i: number) {
    if (!surfaces.has(i)) surfaces.set(i, sampleSurface(shapes[i], count));
    return surfaces.get(i)!;
  }
  const first = surface(0);
  const cloud = new Points(first.cloud, material({}));
  const web = new LineSegments(first.web, material({ NETWORK: 1 }));
  const nodes = new Points(first.nodes, material({ NODES: 1 }));
  // Occlude distant particles so the facial features remain legible in profile.
  const core = new Mesh(head.geometry, new ShaderMaterial({
    uniforms, transparent: true,
    vertexShader: `
      ${neck}
      varying vec3 vNormal, pos;
      void main() {
        vNormal = normalMatrix * pose(normal);
        pos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pose(position - normal*.016),1.);
      }`,
    fragmentShader: `
      ${eyes}
      uniform bool light;
      uniform float spread;
      varying vec3 vNormal, pos;
      void main() {
        vec3 n = normalize(vNormal);
        float key = max(0.,dot(n,normalize(vec3(-.6,.75,.25))));
        float glow = pow(1.-abs(n.z),3.)*.4 + key*key*.4;
        vec3 rgb = mix(vec3(.05,.64,1.),vec3(.42,.17,1.),smoothstep(.1,2.,pos.x));
        vec3 color = light ? vec3(.92,.93,1.) - glow*vec3(.98,.5,.1) : vec3(.014,.025,.06) + glow*rgb;
        vec2 uv = socket(pos);
        if (pos.z > 1.55 && abs(uv.x) < .29 && abs(uv.y) < .17) {
          float lid = aperture(uv, sign(pos.x));
          vec2 iris = uv - gaze;
          float r = length(iris);
          float ring = smoothstep(.044,.06,r) * (1. - smoothstep(.092,.107,r));
          vec3 hue = pos.x < 0. ? vec3(.15,.84,1.) : vec3(.46,.57,1.);
          float fibers = .59 + .14 * cos(43. * atan(iris.y,iris.x)) - iris.y * 2.4;
          vec3 white = light ? vec3(.8,.88,.98) : vec3(.105,.21,.33);
          vec3 eye = mix(vec3(.002,.012,.036) + hue * ring * fibers, white, smoothstep(.1,.12,r));
          eye *= .48 + .52 * smoothstep(0.,.062,lid);
          eye += vec3(.84,.97,1.) * (1. - smoothstep(.008,.023,length(iris - vec2(-.028,.028))));
          color = mix(color, eye, smoothstep(-.005,.012,lid) * (1. - blink*blink));
        }
        gl_FragColor = vec4(color, smoothstep(-3.2,-1.3,pos.y)*(1.-spread));
      }`,
  }));
  core.renderOrder = -1;
  group.add(core, cloud, web, nodes);

  let frame = 0, last = 0, visible = true;
  let transition = 0, scrollSpread = 0;
  function scatterOnScroll() {
    if (!visible || options.paused) return;
    const bounds = canvas.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (-bounds.top / bounds.height - .14) / .74));
    const spread = progress * progress * .88;
    if (scrollSpread !== spread) {
      scrollSpread = spread;
      requestDraw();
    }
  }
  const yaw = new HeadAxis(), pitch = new HeadAxis();
  let blinkTimer = 0, blinkStart = 0;
  function resetBlink() {
    clearTimeout(blinkTimer);
    blinkTimer = blinkStart = uniforms.blink.value = 0;
  }
  function updateBlink(now: number) {
    if (options.paused || !visible || drag || transition || uniforms.kind.value !== 0) {
      resetBlink();
      return;
    }
    if (blinkStart) {
      const elapsed = now - blinkStart;
      const amount = Math.max(0, Math.min(1, elapsed / 83, (232 - elapsed) / 127));
      uniforms.blink.value = amount * amount * (3 - 2 * amount);
      if (elapsed < 232) return;
      resetBlink();
    }
    if (!blinkTimer) {
      blinkTimer = window.setTimeout(() => {
        blinkTimer = 0;
        blinkStart = performance.now();
        requestDraw();
      }, 3300 + Math.random() * 3700);
    }
  }
  let drag: { id: number; x: number; angle: number } | undefined;

  function turn(angle: number, tilt = pitch.angle) {
    gazeTarget.set(0, 0);
    gaze.copy(gazeTarget);
    yaw.hold(angle);
    pitch.hold(tilt);
    requestDraw();
  }

  function startDrag(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    canvas.setPointerCapture(e.pointerId);
    turn(yaw.angle);
    drag = { id: e.pointerId, x: e.clientX, angle: yaw.angle };
  }
  function endDrag(e: PointerEvent) {
    if (drag?.id !== e.pointerId) return;
    drag = undefined;
    requestDraw();
  }
  function track(e: PointerEvent) {
    if (drag) {
      if (e.pointerId === drag.id) {
        const halfTurn = Math.min(innerWidth * .38, canvas.clientHeight * .35);
        turn(drag.angle + Math.PI * (e.clientX - drag.x) / Math.max(1, halfTurn));
      }
      return;
    }
    if (!visible || options.paused || e.pointerType === "touch" || !e.isPrimary) return;
    const box = canvas.getBoundingClientRect();
    if (!box.height || box.bottom <= 0 || box.top >= innerHeight) return;
    // Project from the scan's eye line, not the center of the browser window.
    const unit = box.height / (2 * camera.top);
    const dx = e.clientX - (box.left + box.width / 2);
    const dy = e.clientY - (box.top + box.height / 2 - unit);
    const portrait = uniforms.kind.value === 0;
    const distance = 3.6 * unit;
    const look = Math.atan2(dx, distance) * (portrait ? .84 : .4);
    // Follow the shortest arc even after a manual turn through several revolutions.
    const delta = look - yaw.angle;
    yaw.target = yaw.angle + Math.atan2(Math.sin(delta), Math.cos(delta));
    pitch.target = Math.atan2(dy, Math.hypot(dx, distance)) * (portrait ? .42 : .19);
    // Saccades lead the slower head turn, then settle on the pointer.
    gazeTarget.set(.065 * Math.sin(look), -.042 * Math.sin(pitch.target * 2));
    target.set(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5);
    requestDraw();
  }
  function rotateWithKeys(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Home") turn(0, 0);
    else if (e.key === "ArrowLeft") turn(yaw.angle - Math.PI / 12);
    else if (e.key === "ArrowRight") turn(yaw.angle + Math.PI / 12);
    else return;
    e.preventDefault();
  }
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio, 2);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    const halfHeight = Math.max(4.22, 3.55*height/width);
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.right = halfHeight * width / height;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    uniforms.scale.value = ratio * Math.max(.64, height/760);
    scatterOnScroll();
    requestDraw();
  }
  function requestDraw() {
    if (!frame && visible && !signal.aborted) frame = requestAnimationFrame(draw);
  }
  function draw(now: number) {
    frame = 0;
    // A fresh input after an idle period should start with a small first step.
    const dt = last ? Math.min(.06, (now - last) / 1000) : 1 / 60;
    last = now;
    const changing = uniforms.kind.value !== options.index;
    transition = options.paused ? 0 :
      Math.max(0, Math.min(1, transition + (changing ? 3.4 : -2.15)*dt));
    uniforms.spread.value = options.paused ? 0 : Math.max(transition, scrollSpread);
    if (changing && (options.paused || transition >= 1)) {
      const next = surface(options.index);
      uniforms.kind.value = options.index;
      yaw.hold(0);
      pitch.hold(0);
      gaze.set(0, 0);
      gazeTarget.set(0, 0);
      cloud.geometry = next.cloud;
      web.geometry = next.web;
      nodes.geometry = next.nodes;
    }
    const portrait = uniforms.kind.value === 0;
    const waves = uniforms.kind.value === 3;
    updateBlink(now);
    if (options.paused) {
      yaw.hold();
      pitch.hold();
      gazeTarget.copy(gaze);
    } else {
      gaze.lerp(gazeTarget, 1 - Math.exp(-dt*38));
      yaw.step(dt, 15);
      pitch.step(dt, 17);
      pointer.lerp(target, 1 - Math.exp(-dt*4));
    }
    const moving = !portrait || transition > 0 || changing ||
      yaw.angle !== yaw.target || pitch.angle !== pitch.target;
    if (!options.paused && (moving || drag)) uniforms.time.value += dt;
    core.visible = portrait;
    group.scale.setScalar(waves || uniforms.kind.value === 1 ? .87 : 1);
    group.rotation.set(
      (portrait ? -.09 : waves ? .59 : .3) + pitch.angle,
      yaw.angle,
      portrait ? -.045 * Math.sin(yaw.angle) : waves ? .16 : 0, "YXZ",
    );
    if (portrait) {
      // Let the whole bust turn together for extreme manual spins.
      const q = group.quaternion;
      const anchor = Math.min(1, Math.max(0, (Math.abs(q.w) - .25) * 2));
      const inverse = uniforms.inverseTurn.value;
      if (q.w < 0) inverse.set(q.x, q.y, q.z, -q.w);
      else inverse.copy(q).invert();
      inverse.slerp(identity, 1 - anchor);
    }
    uniforms.light.value = options.light;
    for (const layer of [cloud, nodes, web]) {
      layer.material.blending = options.light ? NormalBlending : AdditiveBlending;
    }
    renderer.render(scene, camera);
    if (!options.paused && (moving || blinkStart)) requestDraw();
    else last = 0;
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) resetBlink();
    scatterOnScroll();
    if (visible) requestDraw();
  });
  const size = new ResizeObserver(resize);
  observer.observe(canvas);
  size.observe(canvas);
  canvas.addEventListener("pointerdown", startDrag, { signal });
  canvas.addEventListener("lostpointercapture", endDrag, { signal });
  canvas.addEventListener("keydown", rotateWithKeys, { signal });
  window.addEventListener("pointermove", track, { signal });
  window.addEventListener("scroll", scatterOnScroll, { passive: true, signal });
  resize();
  signal.addEventListener("abort", () => {
    resetBlink();
    cancelAnimationFrame(frame);
    observer.disconnect();
    size.disconnect();
    for (const mesh of shapes) {
      mesh.geometry.dispose();
      if (!Array.isArray(mesh.material)) mesh.material.dispose();
    }
    surfaces.forEach(s => Object.values(s).forEach(geo => geo.dispose()));
    group.children.forEach(layer => (layer as Points<BufferGeometry, ShaderMaterial>).material.dispose());
    renderer.dispose();
  }, { once: true });
  return () => { scatterOnScroll(); requestDraw(); };
}
