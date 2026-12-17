import { useCallback, useEffect, useRef, useState } from "react";
import { MotionConfig } from "motion/react";
import {
  ArrowDown, ArrowDownRight, ArrowUp, ArrowUpRight, ArrowLeft, ArrowRight,
  Download, Github, Linkedin, Mail, Menu, Moon, MoveHorizontal, Pause, Play, Sparkles, Sun, X,
} from "lucide-react";
import { navItems, profile } from "./data/portfolio";
import type { PortraitOptions } from "./portrait";
import { usePanelTransition, useViews, views } from "./useViews";
import { Work, About, Skills, Experience, Contact } from "./Sections";
import { Assistant } from "./Assistant";
import { MotionSettings } from "./MotionArt";
import { ParticleField } from "./ParticleField";
import { TitleLine } from "./TitleLine";

const scenes = ["Neural portrait", "Torus knot", "Signal sphere", "Wave field"];

function Header({ index, light, toggleTheme, paused, toggleMotion }: {
  index: number; light: boolean; toggleTheme: () => void; paused: boolean; toggleMotion: () => void;
}) {
  const active = views[index][1];
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) document.querySelector<HTMLAnchorElement>("#navigation a")?.focus({ preventScroll: true });
  }, [open]);
  return (
    <header className={index > 0 || open ? "solid" : ""} onKeyDown={e => {
      if (e.key === "Escape" && open) {
        setOpen(false);
        menu.current?.focus();
      }
    }} onBlur={e => {
      if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
    }}>
      <div className="page-progress" style={{ transform: "scaleX(" + index / (views.length - 1) + ")" }} aria-hidden="true" />
      <div className="wrap bar">
        <a className="logo" aria-label={profile.name + " home"} href="#home" onClick={() => setOpen(false)}>
          RG<span>.</span>
        </a>
        <nav id="navigation" aria-label="Main" className={open ? "open" : ""}>
          {navItems.map(([label, id]) =>
            <a key={id} href={"#" + id} aria-current={id === active ? "location" : undefined}
               onClick={() => setOpen(false)}>{label}</a>)}
        </nav>
        <div className="tools">
          <button className="icon pause" aria-label={paused ? "Play animations" : "Pause animations"}
            title={paused ? "Play animations" : "Pause animations"} onClick={toggleMotion}>
            {paused ? <Play /> : <Pause />}
          </button>
          <button className="icon" onClick={toggleTheme} aria-label={light ? "Use dark theme" : "Use light theme"}>
            {light ? <Moon /> : <Sun />}
          </button>
          <a className="button talk" href="#contact" aria-current={active === "contact" ? "location" : undefined}
            onClick={() => setOpen(false)}>Let's talk <ArrowUpRight /></a>
          <button ref={menu} className="icon menu" aria-label="Toggle navigation" aria-expanded={open}
            aria-controls="navigation" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
      </div>
    </header>
  );
}

function Portrait({ index, light, paused, onError }: PortraitOptions & { onError: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const settings = useRef({ index, light, paused });
  const draw = useRef<(() => void) | undefined>(undefined);
  useEffect(() => {
    Object.assign(settings.current, { index, light, paused });
    draw.current?.();
  }, [index, light, paused]);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const element = canvas.current!;
    async function init() {
      if (!element.getContext("webgl2", { alpha: true, antialias: true })) {
        onError();
        return;
      }
      element.addEventListener("webglcontextlost", onError, { signal });
      const { mountPortrait } = await import("./portrait");
      if (signal.aborted) return;
      draw.current = await mountPortrait(element, settings.current, signal);
    }
    // A deep link to another view shouldn't download the 3D model.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || signal.aborted) return;
      observer.disconnect();
      init().catch(() => { if (!signal.aborted) onError(); });
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, [onError]);
  return (
    <canvas ref={canvas} tabIndex={0} role="img"
      aria-label={scenes[index] + (index === 0 && !paused ? ". Follows your pointer" : "") +
        ". Drag horizontally or use the left and right arrow keys to rotate. Press Home to face forward."} />
  );
}

function Socials() {
  return <>
    <a className="icon" aria-label="GitHub" href={profile.github} target="_blank" rel="noreferrer"><Github /></a>
    <a className="icon" aria-label="LinkedIn" href={profile.linkedin} target="_blank" rel="noreferrer"><Linkedin /></a>
    <a className="icon" aria-label="Email" href={"mailto:" + profile.email}><Mail /></a>
  </>;
}

type AskProps = { ask: () => void };

function Hero({ ask, light, paused }: AskProps & {
  light: boolean; paused: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [fallback, setFallback] = useState(false);
  const handleError = useCallback(() => setFallback(true), []);
  return (
    <section id="home">
      <div className="wrap hero">
        <div className="intro">
          <div className="status mono"><span />Available for work</div>
          <h1><TitleLine>AI &amp; Full-Stack</TitleLine>{" "}
            <TitleLine gradient>Developer.</TitleLine></h1>
          <p>I'm <strong>{profile.name}</strong>, a developer based in {profile.location}. I build AI-powered tools, web apps, and mobile experiences.</p>
          <div className="actions">
            <a className="button primary" href="#projects">View projects <ArrowDownRight /></a>
            <button className="button" onClick={ask}><Sparkles className="spark" /> Ask my AI</button>
          </div>
          <div className="socials">
            <Socials />
            <span />
            <a href={profile.resume} download>Resume <Download /></a>
          </div>
        </div>
        <div className="art">
          {fallback ? <img src={import.meta.env.BASE_URL + "portrait.webp"} alt="" /> :
            <Portrait index={index} light={light} paused={paused} onError={handleError} />}
        </div>
        <div className="hero-foot">
          <a href="#projects" className="scroll mono"><ArrowDown /> Scroll to explore</a>
          <div className="touch-hints">
            {!fallback && <span className="rotate-hint mono" aria-hidden="true"><MoveHorizontal /> Drag to rotate</span>}
            <a className="swipe-hint mono" href="#projects"><ArrowUp /> Swipe up</a>
          </div>
          <div className="controls">
            {!fallback && <>
              <span className="mono" aria-live="polite"><b>0{index + 1}</b> / 0{scenes.length} <i /> <span key={index}>{scenes[index]}</span></span>
              <button className="icon" onClick={() => setIndex((index + scenes.length - 1) % scenes.length)} aria-label="Previous scene"><ArrowLeft /></button>
              <button className="icon" onClick={() => setIndex((index + 1) % scenes.length)} aria-label="Next scene"><ArrowRight /></button>
            </>}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  const [light, setLight] = useState(() => localStorage.getItem("portfolio-theme") === "light");
  const { index, resume, footerIndex } = useViews();
  const [paused, setPaused] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const main = usePanelTransition(index, paused);
  const dialog = useRef<HTMLDialogElement>(null);
  const ask = () => dialog.current?.showModal();
  const panels = [
    <Hero ask={ask} light={light} paused={paused} />,
    <Work ask={ask} />, <About />, <Skills />, <Experience key={String(resume)} resume={resume} />, <Contact />,
  ];
  const next = views[(footerIndex + 1) % views.length];
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPaused(preference.matches);
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("light", light);
    localStorage.setItem("portfolio-theme", light ? "light" : "dark");
  }, [light]);
  useEffect(() => {
    document.documentElement.classList.toggle("paused", paused);
    document.documentElement.classList.toggle("motion-enabled", !paused);
  }, [paused]);
  return (
    <MotionConfig reducedMotion={paused ? "always" : "never"}>
      <MotionSettings.Provider value={{ light, paused }}>
        <ParticleField index={index} />
        <a className="skip" href="#main" onClick={event => {
          event.preventDefault();
          document.getElementById("main")?.focus({ preventScroll: true });
        }}>Skip to content</a>
        <Header index={index} light={light} toggleTheme={() => setLight(!light)} paused={paused} toggleMotion={() => setPaused(!paused)} />
        <main id="main" ref={main} data-view={views[index][1]} tabIndex={-1}>
          {views.map(([label, id], i) => (
            <div key={id} className="panel" inert={i !== index} role="region" aria-label={label}>
              {panels[i]}
            </div>
          ))}
        </main>
        <footer className="wrap" inert={index === 0}>
          <a href={"#" + views[footerIndex-1][1]}><ArrowUp /><span key={footerIndex}>{views[footerIndex-1][0]}</span></a>
          <div className="view-markers" role="group" aria-label="Choose a section">
            {views.map(([label, id], i) => (
              <a key={id} href={"#" + id} aria-label={label} title={label} aria-current={i === footerIndex ? "location" : undefined} />
            ))}
          </div>
          {footerIndex === views.length - 1 && <div className="credit">
            <span>© {new Date().getFullYear()} {profile.name}</span>
            <a href={import.meta.env.BASE_URL + "face-license.txt"} target="_blank" rel="noreferrer">3D model credit</a>
          </div>}
          <a href={"#" + next[1]}><span key={footerIndex}>{next[0]}</span> {footerIndex === views.length-1 ? <ArrowUp /> : <ArrowDown />}</a>
        </footer>
        <Assistant dialog={dialog} />
      </MotionSettings.Provider>
    </MotionConfig>
  );
}
