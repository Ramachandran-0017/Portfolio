import { useEffect, useRef } from "react";

// Sample the actual heading once. The CSS mask and the particles share one
// animation clock, so a dropped frame never leaves a trail behind the text.
function assemble(label: HTMLSpanElement, canvas: HTMLCanvasElement) {
  const animation = label.getAnimations().find(a => a instanceof CSSAnimation && a.animationName === "resolve-title");
  const ctx = canvas.getContext("2d");
  if (!animation || !ctx || !label.offsetWidth || animation.playState !== "running") return;
  const style = getComputedStyle(label);
  const width = label.offsetWidth, height = label.offsetHeight;
  const pad = 38;
  canvas.width = width + 2 * pad;
  canvas.height = height + 2 * pad;
  ctx.font = style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
  ctx.letterSpacing = style.letterSpacing;
  const text = label.textContent ?? "";
  const metrics = ctx.measureText(text);
  const baseline = (height + metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;
  ctx.fillText(text, pad, pad + Math.round(baseline), width);
  const pixels = ctx.getImageData(pad, pad, width, height).data;
  const points: { x: number; y: number; dx: number; dy: number }[] = [];
  const step = height > 75 ? 3 : 2;
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (pixels[(y * width + x) * 4 + 3] < 96) continue;
      const phase = x * 13.82 + y * 6.94;
      points.push({ x, y, dx: 30 + 34 * Math.cos(phase), dy: 38 * Math.sin(phase * .79) });
    }
  }
  const ink = ctx.createLinearGradient(pad, 0, pad + width, 0);
  const light = document.documentElement.classList.contains("light");
  ink.addColorStop(0, light ? "#0066bf" : "#59f4ff");
  ink.addColorStop(.5, light ? "#3047ce" : "#87baff");
  ink.addColorStop(1, light ? "#6833bf" : "#d4a0ff");
  ctx.fillStyle = ink;
  let frame = 0;
  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (animation.playState !== "running") {
      canvas.width = canvas.height = 0;
      return;
    }
    // The computed mask position includes the keyframe's easing curve.
    const edge = 1.5 - .02 * parseFloat(style.maskPosition);
    for (const p of points) {
      const distance = p.x / width - edge;
      if (distance < -.26 || distance > .86) continue;
      const spread = Math.max(0, distance - .04) ** 1.65;
      ctx.globalAlpha = Math.max(0, 1 - Math.abs(distance - .06) * (distance < .06 ? 3.2 : 1.25));
      ctx.fillRect(pad + p.x + p.dx * spread, pad + p.y + p.dy * spread, 1.45, 1.45);
    }
    frame = requestAnimationFrame(draw);
  };
  draw();
  return () => cancelAnimationFrame(frame);
}

export function TitleLine({ children, gradient }: { children: string; gradient?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stop = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => stop.current?.(), []);
  return <span className="title-line">
    <span className={gradient ? "gradient" : undefined} onAnimationStart={event => {
      if (event.animationName !== "resolve-title" || !canvas.current) return;
      stop.current?.();
      stop.current = assemble(event.currentTarget, canvas.current);
    }}>{children}</span>
    <canvas ref={canvas} width={0} height={0} aria-hidden="true" />
  </span>;
}
