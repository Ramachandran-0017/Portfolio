import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { navItems } from "./data/portfolio";

export const views = [...navItems, ["Contact", "contact"]] as const;

function currentView() {
  const hash = location.hash.slice(1);
  const index = views.findIndex(([, id]) => id === (hash === "resume" ? "experience" : hash));
  return { index: Math.max(0, index), resume: hash === "resume" };
}

// Keep the window stationary. Only a view that cannot fit (e.g. at high
// zoom) scrolls internally, and it consumes gestures until its edge.
function canScroll(el: Element, direction: number) {
  return direction > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 2 : el.scrollTop > 2;
}

// Keep the outgoing view painted (but inert) until its last frame. Hiding it
// afterwards lets offscreen canvases stop without losing form or gallery state.
export function usePanelTransition(index: number, paused: boolean) {
  const main = useRef<HTMLElement>(null);
  const previous = useRef(index);
  const running = useRef(new Map<HTMLElement, Animation>());

  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = index;
    const direction = Math.sign(index - from);
    const panels = main.current!.querySelectorAll<HTMLElement>(".panel");
    const animations = running.current;
    const immediate = paused || from === index;
    const reversing = animations.has(panels[index]);

    panels.forEach((panel, i) => {
      const entering = i === index;
      const pending = animations.get(panel);
      if (!immediate && !entering && i !== from) return;
      if (immediate) {
        pending?.cancel();
        animations.delete(panel);
        panel.hidden = !entering;
        return;
      }

      // Reverse from the actual painted position on a quick direction change.
      const style = getComputedStyle(panel);
      const start = pending ? { opacity: Number(style.opacity), transform: style.transform }
        : entering ? { opacity: 0, transform: `translateY(${direction * 18}px) scale(1.012)` }
        : { opacity: 1, transform: "none" };
      pending?.cancel();
      panel.hidden = false;
      const end = entering ? { opacity: 1, transform: "none" }
        : { opacity: 0, transform: `translateY(${-direction * 28}px) scale(.956)` };
      const animation = panel.animate([start, end], {
        duration: entering ? 570 : 580 * start.opacity,
        delay: entering && !reversing ? 400 : 0,
        easing: entering ? "cubic-bezier(.2,.68,.26,1)" : "cubic-bezier(.38,0,.52,1)",
        fill: "both",
      });
      animations.set(panel, animation);
      animation.onfinish = () => {
        if (animations.get(panel) !== animation) return;
        panel.hidden = !entering;
        animations.delete(panel);
        animation.cancel();
      };
    });
  }, [index, paused]);
  return main;
}

export function useViews() {
  const [view, setView] = useState(() => {
    const initial = currentView();
    return { ...initial, footerIndex: initial.index || 1 };
  });
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const panel = () => document.querySelector<HTMLElement>(".panel:not([inert])")!;
    const blocked = () => document.querySelector("dialog[open], nav.open");
    const navigate = (index: number) => {
      if (views[index]) location.hash = views[index][1];
    };
    const step = (direction: number) => navigate(currentView().index + direction);
    window.addEventListener("hashchange", () => {
      if (document.activeElement?.closest(".panel")) {
        document.getElementById("main")?.focus({ preventScroll: true });
      }
      const next = currentView();
      // Keep the old labels in place while the footer fades away on Home.
      setView(last => ({ ...next, footerIndex: next.index || last.footerIndex }));
    }, { signal });

    // Group trackpad momentum into one gesture, including the trailing deltas.
    let sum = 0, last = 0, consumed = false;
    let lastStep = -Infinity, lastDirection = 0;
    window.addEventListener("wheel", e => {
      if (blocked() || e.ctrlKey || e.metaKey || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      const direction = Math.sign(e.deltaY);
      if (e.timeStamp - last > 165 || direction !== Math.sign(sum)) {
        consumed = false;
        sum = 0;
      }
      last = e.timeStamp;
      sum += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      if (e.target instanceof HTMLTextAreaElement && canScroll(e.target, direction)) {
        consumed = true;
        return;
      }
      if (canScroll(panel(), direction)) {
        consumed = true;
        return;
      }
      e.preventDefault();
      if (consumed || Math.abs(sum) < 34) return;
      consumed = true;
      // Some trackpads split a single flick into several bursts. Suppress
      // those during the fade, while allowing an immediate reversal.
      if (direction === lastDirection && e.timeStamp - lastStep < 540 &&
          !document.documentElement.classList.contains("paused")) return;
      lastStep = e.timeStamp;
      lastDirection = direction;
      step(direction);
    }, { passive: false, signal });

    let start: { x: number; y: number; top: number; bottom: boolean } | undefined;
    window.addEventListener("touchstart", e => {
      start = undefined;
      if (blocked() || e.touches.length !== 1 || (visualViewport?.scale ?? 1) > 1 ||
          (e.target as Element).closest("input, textarea, select")) return;
      const touch = e.touches[0];
      const active = panel();
      start = { x: touch.clientX, y: touch.clientY, top: active.scrollTop, bottom: !canScroll(active, 1) };
    }, { passive: true, signal });
    window.addEventListener("touchend", e => {
      if (!start || blocked()) return;
      const { x, y, top, bottom } = start;
      start = undefined;
      const touch = e.changedTouches[0];
      const dy = y - touch.clientY;
      if (Math.abs(dy) < Math.max(48, Math.abs(x - touch.clientX) * 1.4)) return;
      if (dy > 0 ? bottom : top <= 2) step(Math.sign(dy));
    }, { passive: true, signal });
    window.addEventListener("touchcancel", () => { start = undefined; }, { signal });

    window.addEventListener("keydown", e => {
      if (blocked() || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey ||
          (e.target as Element).closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "Home" || e.key === "End") {
        navigate(e.key === "Home" ? 0 : views.length - 1);
      } else {
        const direction = e.key === "ArrowDown" || e.key === "PageDown" ? 1
          : e.key === "ArrowUp" || e.key === "PageUp" ? -1 : 0;
        if (!direction) return;
        const active = panel();
        if (canScroll(active, direction)) active.scrollBy(0, direction * active.clientHeight * .75);
        else if (!e.repeat) step(direction);
      }
      e.preventDefault();
    }, { signal });
    return () => controller.abort();
  }, []);
  return view;
}
