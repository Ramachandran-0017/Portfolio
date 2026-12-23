import type { Project } from "./types/portfolio";

const { cos, sin, PI } = Math;
const tau = PI * 2;
const palette = {
  indigo: ["#43ebff", "#788bff", "#da81ff"],
  coral: ["#ff916a", "#ff6fa9", "#af82ff"],
  blue: ["#39eaff", "#5683ff", "#c379ff"],
  cyan: ["#4e85ff", "#49e8ff", "#62ffd9"],
  violet: ["#888aff", "#bc70ff", "#ff9dd8"],
  emerald: ["#0af4db", "#63ffc3", "#60a5ff"],
  amber: ["#ff8063", "#ffcf6c", "#fff1a6"],
};

// A family of moving curves, one per project. The parameter u runs along
// each strand, and v selects a strand across the width of the surface.
type Curve = (u: number, v: number, time: number) => [number, number];
const curves: Record<Project["accent"], Curve> = {
  indigo(u,v,t) {
    // A stack of pages that curls as a ripple crosses it.
    const x = (u-.5)*320, phase = u*tau + t*.65;
    return [x + 20*sin(phase + v*2), (v-.5)*90 + 53*sin(phase - v*3) + 10*cos(phase*2)];
  },
  coral(u,v,t) {
    // Concentric rows of an amphitheatre.
    const angle = (u-.5)*2.5, radius = 54 + v*130;
    return [radius*sin(angle), radius*(.86*cos(angle)-.65) + v*65 - 36 + 9*sin(4*angle + v*5 - t)];
  },
  blue(u,v,t) {
    const a = u * tau;
    const twist = 3*a + t*.56;
    const tube = v*tau + a*2 + t*.36;
    const radius = 101 + 38*cos(twist) + 29*cos(tube);
    return [radius*sin(2*a), radius*cos(2*a)*.57 + 28*sin(twist) + 24*sin(tube)];
  },
  cyan(u,v,t) {
    const a = u * tau, theta = .74 + .33*sin(t*.65);
    // A stack of rounded squares viewed from above.
    const corner = (cos(a)**8 + sin(a)**8) ** (-1/8);
    const r = (99 + 6*sin(t*1.6 - v*6)) * corner;
    return [r*cos(a + theta), r*sin(a + theta)*.38 + (v-.5)*111];
  },
  violet(u,v,t) {
    const a = u*tau, b = v*tau + a*3;
    const r = 103 + 30*cos(b) + 15*sin(5*a - t*.8);
    return [r*cos(a), r*sin(a)*.65 + 22*sin(b + t*.62)];
  },
  emerald(u,v,t) {
    const x = (u-.5)*430;
    const wave = Math.exp(-((u-.5)**2)*9);
    return [x, 76*(v-.5) - wave*(62*cos(u*9 + v*4 + t*.72) + 35*sin(u*17 - v*7 - t*.6))];
  },
  amber(u,v,t) {
    const a = u*tau, b = v*PI + t*.38;
    const x = 117*cos(a), y = 31*sin(a) + 23*sin(3*b + t*.72);
    return [(x*cos(b) - y*sin(b))*1.27, (x*sin(b) + y*cos(b))*.85];
  },
};

function scene(accent: Project["accent"]) {
  const [left, middle, right] = palette[accent];
  const point = curves[accent];
  function paint(ctx: CanvasRenderingContext2D, time: number, _light: boolean, pointer: number) {
    const t = time + pointer*.7;
    ctx.translate(210,130);
    ctx.globalCompositeOperation = "lighter";
    const glow = ctx.createRadialGradient(0,0,8,0,0,189);
    glow.addColorStop(0, middle + "30");
    glow.addColorStop(1, middle + "00");
    ctx.fillStyle = glow;
    ctx.fillRect(-210,-130,420,260);
    const ink = ctx.createLinearGradient(-142,-50,142,50);
    ink.addColorStop(0,left);
    ink.addColorStop(.52,middle);
    ink.addColorStop(1,right);
    ctx.strokeStyle = ctx.fillStyle = ink;
    for (let i = 0; i < 100; i++) {
      ctx.globalAlpha = .33 + .25*sin(i + t);
      ctx.fillRect(206*cos(i*7.1),125*sin(i*2.95 + t*.03),1.4,1.4);
    }
    const strands = 42;
    for (let i = 0; i < strands; i++) {
      const v = i / strands;
      ctx.globalAlpha = .29 + .17*cos(v*13 - t*1.7);
      ctx.lineWidth = i%7 === 0 ? 1.6 : .9;
      ctx.beginPath();
      for (let j = 0; j <= 144; j++) {
        const [x,y] = point(j/144,v,t);
        ctx.lineTo(x,y);
      }
      ctx.stroke();
      if (i%3 === 0) {
        const [x,y] = point((t*.075 + i*.618) % 1,v,t);
        ctx.globalAlpha = .17;
        ctx.beginPath();
        ctx.arc(x,y,5,0,tau);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(x,y,2,0,tau);
        ctx.fill();
      }
    }
  }
  return { width: 420, height: 260, paint };
}

export const projectScenes = {
  indigo: scene("indigo"), coral: scene("coral"),
  blue: scene("blue"), cyan: scene("cyan"), violet: scene("violet"),
  emerald: scene("emerald"), amber: scene("amber"),
};
