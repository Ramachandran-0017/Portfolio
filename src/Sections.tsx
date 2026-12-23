import { lazy, Suspense, useRef, useState, useSyncExternalStore, type ReactNode, type TouchEvent } from "react";
import { motion, useInView } from "motion/react";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Braces, Check, ChevronDown, Cpu, Database,
  Download, Github, Layers, Mail, Server, Smartphone, Sparkles, Terminal,
} from "lucide-react";
import { aiSkills, certifications, education, learningGoals, profile, projects, skills, work } from "./data/portfolio";
import { MotionArt } from "./MotionArt";
import { TitleLine } from "./TitleLine";
import type { Project } from "./types/portfolio";

const SkillBrain = lazy(() => import("./SkillBrain"));

// Leave vertical swipes to the section navigator and edge swipes to the browser.
function useCarouselSwipe(move: (direction: number) => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart(e: TouchEvent) {
      start.current = null;
      if (e.touches.length !== 1 || (e.target as Element).closest("canvas,button,a")) return;
      const { clientX: x, clientY: y } = e.touches[0];
      if (x > 24 && x < innerWidth - 24) start.current = { x, y };
    },
    onTouchCancel() { start.current = null; },
    onTouchEnd(e: TouchEvent) {
      const origin = start.current;
      start.current = null;
      if (!origin || e.touches.length || (visualViewport?.scale ?? 1) > 1) return;
      const { clientX, clientY } = e.changedTouches[0];
      const delta = origin.x - clientX;
      if (Math.abs(delta) > Math.max(46, Math.abs(origin.y - clientY) * 1.5)) move(Math.sign(delta));
    },
  };
}

function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const entered = useInView(ref, { once: true });
  return (
    <div ref={ref} className={`reveal ${entered ? "arrived" : ""} ${className ?? ""}`}>
      {children}
    </div>
  );
}

function Heading({ number, children }: { number: string; children: string }) {
  return <h2><span className="mono">{number} /</span><TitleLine>{children}</TitleLine></h2>;
}

function Tags({ items }: { items: string[] }) {
  return <div className="tags">{items.map((item, i) =>
    <span key={item} style={{ animationDelay: (80 + i * 50) + "ms" }}>{item}</span>)}</div>;
}

function ProjectArt({ accent }: { accent: Project["accent"] }) {
  return (
    <svg viewBox="-80 -60 160 120" className={"drawing " + accent} aria-hidden="true" fill="none" stroke="currentColor">
      <g>
        {Array.from({ length: 30 }, (_, i) => {
          const angle = i * Math.PI / 30;
          const trace = { pathLength: 1, style: { animationDelay: i*14 + "ms" } };
          if (accent === "indigo") return <path key={i} {...trace} d={`M-62 ${i*2-24} C-26 ${i*2-85} 18 ${75-i*2} 62 ${i*2-24}`} />;
          if (accent === "coral") return <path key={i} {...trace} d={`M${-70+i} ${i*2-50} Q0 ${i+25} ${70-i} ${i*2-50}`} />;
          if (accent === "cyan") return <rect key={i} {...trace} x="-30" y={-45 + i*1.6} width="60" height="40" rx="6" transform="skewX(-30)" />;
          if (accent === "violet") return <circle key={i} {...trace} cx={Math.sin(angle)*19 - 7} cy={Math.cos(angle)*15} r={36 - i*.25} />;
          if (accent === "emerald") return <path key={i} {...trace} d={`M-79 40 Q-40 ${46-i*6} 0 ${-42+i*2} T79 20`} />;
          return <ellipse key={i} {...trace} rx="45" ry={accent === "amber" ? 12 : 24} transform={`rotate(${i*6}) translate(0 ${accent === "amber" ? 7 : 0})`} />;
        })}
      </g>
    </svg>
  );
}

const filters = ["All", ...new Set(projects.map(project => project.category))];
const compactQuery = matchMedia("(max-width: 57em), (max-width: 65em) and (max-height: 31em)");
function subscribeToLayout(update: () => void) {
  compactQuery.addEventListener("change", update);
  return () => compactQuery.removeEventListener("change", update);
}
function useCompactLayout() {
  return useSyncExternalStore(subscribeToLayout, () => compactQuery.matches);
}

function ProjectDetails({ project, ask, position }: {
  project: Project; ask: () => void; position?: number;
}) {
  const ref = useRef<HTMLElement>(null);
  const entered = useInView(ref, { once: true, margin: "80px 0px" });
  const mobile = position !== undefined;
  const features = <ul>{project.features.map(feature => <li key={feature}><Check />{feature}</li>)}</ul>;
  return (
    <article ref={ref} className={entered || !mobile ? "details arrived" : "details"} aria-label={project.title}>
      {mobile ? <div className="project-art">
        <MotionArt kind={project.accent} />
        <span className="mono">{String(position).padStart(2, "0")} / {project.category}</span>
      </div> : <span className="mono">{project.category}</span>}
      <h3>{project.title}</h3>
      <p>{project.description}{!mobile && " " + project.problem}</p>
      {!mobile && features}
      <Tags items={project.technologies} />
      <div className="project-actions">
        <div className="project-links">
          {project.assistant && <button onClick={ask}><Sparkles /> Ask my AI</button>}
          {project.demo && <a href={project.demo} target="_blank" rel="noreferrer">Live demo <ArrowUpRight /></a>}
          {project.github && <a href={project.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight /></a>}
        </div>
        {mobile && <details>
          <summary>Details <ChevronDown /></summary>
          <p>{project.problem}</p>
          {features}
        </details>}
      </div>
    </article>
  );
}

export function Work({ ask }: { ask: () => void }) {
  const gallery = useCompactLayout();
  const [filter, setFilter] = useState("All");
  const [index, setIndex] = useState(0);
  const matches = projects.filter(project => filter === "All" || filter === project.category);
  const project = matches[index];
  return (
    <section className={gallery ? "wrap section gallery" : "wrap section"} id="projects">
      <div className="project-head">
        <Reveal><Heading number="01">Selected projects</Heading></Reveal>
        <div className="filters" role="group" aria-label="Filter projects">{filters.map(option => (
          <button key={option} onClick={event => {
            if (gallery) event.currentTarget.closest(".panel")?.scrollTo(0, 0);
            setFilter(option);
            setIndex(0);
          }} aria-pressed={option === filter}>
            {option === filter && <motion.span className="filter-mark" layoutId="project-selection" />}{option}
          </button>
        ))}</div>
      </div>
      {gallery ? <div className="project-feed" key={filter}>
        {matches.map((item, i) => <ProjectDetails key={item.title} project={item} ask={ask} position={i+1} />)}
      </div> : <div className="project-grid">
        <div className="project-list">
          {matches.map((item, i) => (
            <button key={item.title} className="project" aria-pressed={index === i} onClick={() => setIndex(i)}>
              <ProjectArt accent={item.accent} />
              <span className="name">{item.title}</span>
              <ArrowRight />
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <ProjectDetails key={project.title} project={project} ask={ask} />
        </div>
      </div>}
    </section>
  );
}

const skillGroups = [
  { title: "AI engineering", items: aiSkills, icons: [Database, Cpu, Sparkles, Braces, Layers] },
  { title: "Software", items: skills, icons: [Braces, Layers, Server, Database, Terminal, Smartphone, Cpu] },
  { title: "Learning goals", items: learningGoals, icons: [Check, Sparkles, Server] },
];

function SkillTools({ id, open, items }: { id: string; open: boolean; items: string[] }) {
  return <div id={id} className="skill-tools" aria-hidden={!open}>
    <div><Tags items={items} /></div>
  </div>;
}

export function Skills() {
  const compact = useCompactLayout();
  const section = useRef<HTMLElement>(null);
  const nearby = useInView(section, { once: true, margin: "320px 0px" });
  const [selected, setSelected] = useState(0);
  const [active, setActive] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  const group = skillGroups[selected];
  const names = Object.keys(group.items);
  const tools = Object.values(group.items);
  const current = compact ? active : preview ?? active;
  const caption = <>
    <span className="mono">0{current+1} / 0{names.length}</span>
    <strong key={names[current]}>{names[current]}{compact && <ChevronDown />}</strong>
  </>;
  const swipe = useCarouselSwipe(delta => select(active + delta));
  function select(index: number, open = compact || expanded) {
    setPreview(null);
    setActive((index + names.length) % names.length);
    setExpanded(open);
  }
  return (
    <section ref={section} id="skills" className="wrap section split" {...swipe}
      onKeyDown={e => { if (e.key === "Escape") setExpanded(false); }}>
      <Reveal className="skill-visual">
        <Heading number="03">Skills</Heading>
        <Suspense fallback={<div className="brain" />}>
          {nearby ? <SkillBrain names={names} active={current} select={select} /> : <div className="brain" />}
        </Suspense>
        <div className="brain-caption">
          <button className="icon" aria-label="Previous skill" onClick={() => select(active-1)}><ArrowLeft /></button>
          <div aria-live="polite" aria-atomic="true">
            {compact ? <button className="skill-toggle" aria-expanded={expanded} aria-controls="current-tools"
              onClick={() => setExpanded(!expanded)}>{caption}</button> : caption}
          </div>
          <button className="icon" aria-label="Next skill" onClick={() => select(active+1)}><ArrowRight /></button>
        </div>
      </Reveal>
      <div className="skills">
        <div className="filters" role="group" aria-label="Skill groups">
          {skillGroups.map(({ title }, i) => <button key={title} aria-pressed={selected === i}
            onClick={() => { setSelected(i); select(0, compact); }}>
            {selected === i && <motion.span className="filter-mark" layoutId="skill-selection" />}{title}
          </button>)}
        </div>
        {compact ? <SkillTools id="current-tools" open={expanded} items={tools[current]} /> :
          <div key={group.title} className="skill-list" onPointerLeave={() => setPreview(null)}>
            {names.map((name, i) => {
              const Icon = group.icons[i] ?? Braces;
              const open = expanded && active === i;
              return <Reveal key={name} className={current === i ? "skill highlighted" : "skill"}>
                <div onPointerMove={e => { if (e.pointerType === "mouse") setPreview(i); }}>
                  <h3><button aria-expanded={open} aria-controls={"skill-tools-" + i} onClick={() => select(i, !open)}>
                    <Icon />{name}<span className="mono">0{i+1}</span><ChevronDown className="skill-chevron" />
                  </button></h3>
                  <SkillTools id={"skill-tools-" + i} open={open} items={tools[i]} />
                </div>
              </Reveal>;
            })}
          </div>}
        {!compact && (!expanded || current !== active) && <div className="selected-tools arrived" key={names[current]}>
          <Tags items={tools[current]} />
        </div>}
      </div>
    </section>
  );
}

export function About() {
  return (
    <section className="band" id="about">
      <Reveal className="wrap section split">
        <div className="location">
          <Heading number="02">About me</Heading>
          <MotionArt kind="globe" />
        </div>
        <div className="bio">
          <h3>I’m Ramachandran, an AI Engineer and Python Backend Developer based in <span className="gradient">{profile.location}.</span></h3>
          <p>I work with Python, PyTorch and scikit-learn to build machine learning applications. On the backend, I focus on how APIs and databases bring models and data together.</p>
          <p>I’m especially interested in search. I’ve used embeddings to find relevant text for language models. For this portfolio, I built a lightweight assistant that matches your questions to projects and skills directly in your browser.</p>
          <a className="text-link" target="_blank" rel="noreferrer" href={profile.resume}>View résumé <ArrowUpRight /></a>
        </div>
      </Reveal>
    </section>
  );
}

export function Experience({ resume }: { resume: boolean }) {
  const [index, setIndex] = useState(resume ? 2 : 0);
  const items = [work, education][index];
  return (
    <section id="experience" className="wrap section split">
      <Reveal className="history-title">
        <Heading number="04">Experience</Heading>
        <MotionArt kind="sculpture" shape={index} />
      </Reveal>
      <div className="history">
        <div className="filters" role="group" aria-label="Experience categories">
          {["Work", "Education", "Certifications"].map((label, i) =>
            <button key={label} aria-pressed={index === i} onClick={() => setIndex(i)}>
              {index === i && <motion.span className="filter-mark" layoutId="history-selection" />}{label}
            </button>)}
        </div>
        <div aria-live="polite">
          {items ? <div key={index} className="timeline">
            {items.map(item => <div key={item.title} className="entry arrived">
              <span className="mono">{item.date}</span>
              <h3>{item.title}</h3>
              <strong>{item.organization}</strong>
              {item.description && <p>{item.description}</p>}
              {item.tags && <Tags items={item.tags} />}
            </div>)}
          </div> : <div id="resume" className="arrived">
            <h3>Certifications</h3>
            <ul>{certifications.map(c => <li key={c}><Check />{c}</li>)}</ul>
          </div>}
        </div>
        <a href={profile.resume} download className="button">Download résumé <Download /></a>
      </div>
    </section>
  );
}

export function Contact() {
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "timeout" | "error">("idle");
  const [draft, setDraft] = useState("mailto:" + profile.email);

  function emailDraft(data: FormData) {
    const body = `${data.get("message")}\r\n\r\n${data.get("name")}\r\n${data.get("email")}`;
    return `mailto:${profile.email}?subject=Portfolio%20inquiry&body=${encodeURIComponent(body)}`;
  }

  async function submitForm(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    const form = e.currentTarget;
    const data = new FormData(form);
    setDraft(emailDraft(data));
    setStatus("sending");
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch("https://formsend.co/functions/handleSubmission", {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({
          _email: profile.email,
          _subject: "New Portfolio Contact — " + profile.name,
          _honeypot: data.get("_honeypot"),
          name: data.get("name"),
          email: data.get("email"),
          message: data.get("message"),
        }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Contact service unavailable");
      const result = await response.json();
      // A stored submission may be flagged as spam or have no notification queued.
      if (result.success !== true || result.is_spam !== false || result.email?.queued !== 1) {
        throw new Error("Email was not queued");
      }
      form.reset();
      setDraft("mailto:" + profile.email);
      setStatus("success");
    } catch {
      setStatus(controller.signal.aborted ? "timeout" : "error");
    } finally {
      window.clearTimeout(timeout);
    }
  }

  return (
    <section className="band" id="contact">
      <Reveal className="wrap section split">
        <div>
          <Heading number="05">Let’s talk</Heading>
          <p>Have a role or project in mind? I’d love to hear about it.</p>
          <a className="text-link" href={"mailto:" + profile.email}><Mail />{profile.email}</a>
          <div className="project-links">
            <a href={profile.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight /></a>
            <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn <ArrowUpRight /></a>
          </div>
          <MotionArt kind="wave" />
        </div>
        <form onSubmit={submitForm} onInput={e => {
          setDraft(emailDraft(new FormData(e.currentTarget)));
          setStatus("idle");
        }}>
          <label>Name<input name="name" required autoComplete="name" readOnly={status === "sending"} /></label>
          <label>Email<input name="email" type="email" required autoComplete="email" readOnly={status === "sending"} /></label>
          <label>Message<textarea name="message" rows={5} required readOnly={status === "sending"} /></label>
          <input type="text" name="_honeypot" tabIndex={-1} autoComplete="off" hidden />
          <div className="contact-actions">
            <button className="button primary" disabled={status === "sending"}>
              {status === "sending" ? "Sending…" : "Send message"}
              {status === "sending" ? <span className="spinner" /> : <ArrowRight />}
            </button>
            {status === "idle" && <a className="text-link" href={draft}><Mail />Use email app</a>}
          </div>
          <div role="status">
            {status === "success" && <span className="receipt"><Check /> Thanks! Your message is queued for email delivery.</span>}
            {(status === "timeout" || status === "error") && <div className="delivery-error">
              <p>{status === "timeout" ? "The email service timed out." : "The email service couldn’t confirm your submission."} Your message is still here. Open the draft and press Send in your email app.</p>
              <a className="text-link" href={draft}><Mail />Open email draft</a>
            </div>}
          </div>
        </form>
      </Reveal>
    </section>
  );
}
