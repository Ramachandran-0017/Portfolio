import { useCallback, useEffect, useRef, useState } from "react";
import { motion, MotionConfig, useReducedMotion, useScroll } from "motion/react";
import {
  ArrowDown, ArrowDownRight, ArrowUp, ArrowUpRight, ArrowLeft, ArrowRight,
  Download, Github, Linkedin, Mail, Menu, Moon, MoveHorizontal, Pause, Play, Sparkles, Sun, X,
} from "lucide-react";
import { navItems, profile } from "./data/portfolio";
import type { PortraitOptions } from "./portrait";
import { Work, Background, Contact } from "./Sections";
import { Assistant } from "./Assistant";
import { MotionSettings } from "./MotionArt";
import { ParticleField } from "./ParticleField";

const scenes = ["Neural portrait", "Torus knot", "Signal sphere", "Wave field"];

function Header({ light, toggleTheme, paused, toggleMotion }: {
  light: boolean; toggleTheme: () => void; paused: boolean; toggleMotion: () => void;
}) {
  const { scrollYProgress } = useScroll();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("home");
  const [scrolled, setScrolled] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) document.querySelector<HTMLAnchorElement>("#navigation a")?.focus({ preventScroll: true });
  }, [open]);
  useEffect(() => {
    const sections = document.querySelectorAll<HTMLElement>("main section[id]");
    const scroll = () => {
      setScrolled(scrollY > 25);
      let id = "home";
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= innerHeight * .36) id = section.id;
      }
      setActive(id);
    };
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    return () => window.removeEventListener("scroll", scroll);
  }, []);
  return (
    <header className={scrolled || open ? "solid" : ""} onKeyDown={e => {
      if (e.key === "Escape" && open) {
        setOpen(false);
        menu.current?.focus();
      }
    }} onBlur={e => {
      if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
    }}>
      {!paused && <motion.div className="page-progress" style={{ scaleX: scrollYProgress }} aria-hidden="true" />}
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
          <a className="button talk" href="#contact" onClick={() => setOpen(false)}>Let's talk <ArrowUpRight /></a>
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
    init().catch(() => { if (!signal.aborted) onError(); });
    return () => controller.abort();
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
          <h1><span className="title-line"><span>AI &amp; Full-Stack</span></span>{" "}
            <span className="title-line"><span className="gradient">Developer.</span></span></h1>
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
          {!fallback && <span className="rotate-hint mono" aria-hidden="true"><MoveHorizontal /> Drag to rotate</span>}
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
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(!!reduced);
  const dialog = useRef<HTMLDialogElement>(null);
  const ask = () => dialog.current?.showModal();
  useEffect(() => { setPaused(!!reduced); }, [reduced]);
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
        <ParticleField />
        <a className="skip" href="#main">Skip to content</a>
        <Header light={light} toggleTheme={() => setLight(!light)} paused={paused} toggleMotion={() => setPaused(!paused)} />
        <main id="main">
          <Hero ask={ask} light={light} paused={paused} />
          <Work ask={ask} />
          <Background />
          <Contact />
        </main>
        <footer className="wrap">
          <span>© {new Date().getFullYear()} {profile.name}</span>
          <a href={import.meta.env.BASE_URL + "face-license.txt"} target="_blank" rel="noreferrer">3D model credit</a>
          <a href="#home">Back to top <ArrowUp /></a>
        </footer>
        <Assistant dialog={dialog} />
      </MotionSettings.Provider>
    </MotionConfig>
  );
}
