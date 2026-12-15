import { useContext, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useInView, useScroll } from "motion/react";
import {
  ArrowRight, ArrowUpRight, Braces, Check, ChevronDown, Cpu, Database,
  Download, Github, Layers, Mail, Server, Smartphone, Sparkles, Terminal,
} from "lucide-react";
import { aiSkills, certifications, learningGoals, profile, projects, skills, timeline } from "./data/portfolio";
import type { Project } from "./types/portfolio";
import { MotionArt, MotionSettings } from "./MotionArt";

function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const entered = useInView(ref, { once: true });
  return (
    <div ref={ref} className={`reveal ${entered ? "arrived" : ""} ${className ?? ""}`}>
      {children}
    </div>
  );
}

function Heading({ number, children }: { number: string; children: ReactNode }) {
  return <h2><span className="mono">{number} /</span><span className="title-line"><span>{children}</span></span></h2>;
}

function Tags({ items }: { items: string[] }) {
  return <div className="tags">{items.map((item, i) =>
    <span key={item} style={{ animationDelay: (80 + i * 50) + "ms" }}>{item}</span>)}</div>;
}

function ProjectArt({ accent }: { accent: string }) {
  return (
    <svg viewBox="-80 -60 160 120" className={"drawing " + accent} aria-hidden="true" fill="none" stroke="currentColor">
      <g>
        {Array.from({ length: 30 }, (_, i) => {
          const angle = i * Math.PI / 30;
          const trace = { pathLength: 1, style: { animationDelay: i*14 + "ms" } };
          if (accent === "cyan") return <rect key={i} {...trace} x="-30" y={-45 + i*1.6} width="60" height="40" rx="6" transform="skewX(-30)" />;
          if (accent === "violet") return <circle key={i} {...trace} cx={Math.sin(angle)*19 - 7} cy={Math.cos(angle)*15} r={36 - i*.25} />;
          if (accent === "emerald") return <path key={i} {...trace} d={`M-79 40 Q-40 ${46-i*6} 0 ${-42+i*2} T79 20`} />;
          return <ellipse key={i} {...trace} rx="45" ry={accent === "amber" ? 12 : 24} transform={`rotate(${i*6}) translate(0 ${accent === "amber" ? 7 : 0})`} />;
        })}
      </g>
    </svg>
  );
}

function ProjectItem({ project, ask }: { project: Project; ask: () => void }) {
  const [open, setOpen] = useState(project.category === "AI/ML");
  const { paused } = useContext(MotionSettings);
  const ref = useRef<HTMLElement>(null);
  const entered = useInView(ref, { once: true });
  const id = "details-" + project.accent;
  return (
    <motion.article ref={ref} className={entered ? "arrived" : ""} layout={paused ? false : "position"}>
      <h3><button className="project" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}
        onPointerMove={e => {
          if (paused || e.pointerType === "touch") return;
          const box = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--cursor", (e.clientX - box.left) + "px");
        }}>
        <ProjectArt accent={project.accent} />
        <span className="name">{project.title}</span>
        <span className="mono">{project.category}</span>
        <span className="icon"><ChevronDown /></span>
      </button></h3>
      <div id={id}>
        <AnimatePresence initial={false}>
          {open && <motion.div className="expander" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: paused ? 0 : .36, ease: [.22, .78, .2, 1] }}>
            <div className="details">
              <div>
                <p>{project.description}</p>
                <Tags items={project.technologies} />
                <div className="project-links">
                  {project.category === "AI/ML" && <button onClick={ask}><Sparkles /> Ask my AI</button>}
                  {project.demo && <a href={project.demo} target="_blank" rel="noreferrer">Live demo <ArrowUpRight /></a>}
                  {project.github && <a href={project.github} target="_blank" rel="noreferrer"><Github /> GitHub</a>}
                </div>
              </div>
              <div>
                <p>{project.problem}</p>
                <ul>{project.features.map(feature => <li key={feature}><Check />{feature}</li>)}</ul>
              </div>
            </div>
          </motion.div>}
        </AnimatePresence>
      </div>
    </motion.article>
  );
}

const filters = ["All", ...new Set(projects.map(project => project.category))];
export function Work({ ask }: { ask: () => void }) {
  const [filter, setFilter] = useState("All");
  return (
    <section className="wrap section" id="projects">
      <Reveal className="project-head">
        <Heading number="01">Selected projects</Heading>
        <div className="filters">{filters.map(option => (
          <button key={option} onClick={() => setFilter(option)} aria-pressed={option === filter}>
            {option === filter && <motion.span className="filter-mark" layoutId="project-selection" />}{option}
          </button>
        ))}</div>
      </Reveal>
      {projects.filter(project => filter === "All" || filter === project.category).map(project =>
        <ProjectItem key={project.title} project={project} ask={ask} />)}
    </section>
  );
}

const skillGroups = [
  { title: "AI engineering", items: aiSkills, icons: [Database, Cpu, Sparkles, Braces, Layers] },
  { title: "Software", items: skills, icons: [Braces, Layers, Server, Database, Terminal, Smartphone, Cpu] },
  { title: "Learning goals", items: learningGoals, icons: [Check, Sparkles, Server] },
];

function SignalNetwork({ layers }: { layers: number[] }) {
  const columns = layers.map((count, col) => Array.from({ length: count }, (_, row) => ({
    x: 20 + 320 * col / (layers.length - 1),
    y: 115 + (row - (count - 1) / 2) * 31,
  })));
  return (
    <svg className="signal-network" viewBox="0 0 360 230" aria-hidden="true">
      <defs>
        <linearGradient id="signal" gradientUnits="userSpaceOnUse" x1="20" x2="340">
          <stop stopColor="#54dfff" /><stop offset=".55" stopColor="#6b9bff" /><stop offset="1" stopColor="#bb84ff" />
        </linearGradient>
      </defs>
      {columns.slice(1).map((column, col) => (
        <g key={col} fill="none" stroke="url(#signal)" strokeWidth="1">
          {column.map((end, j) => columns[col].map((start, i) => {
            const mid = (end.x + start.x) / 2;
            const path = `M${start.x},${start.y} C${mid},${start.y} ${mid},${end.y} ${end.x},${end.y}`;
            return <g key={i + "-" + j}>
              <path d={path} opacity=".26" />
              {(i+j) % 3 === 0 && <path d={path} pathLength="100" className="signal"
                style={{ animationDelay: (col*.62 + i*.13 - 3.6) + "s" }} />}
            </g>;
          }))}
        </g>
      ))}
      {columns.map((column, col) => <g key={col} fill="url(#signal)">
        {column.map(({ x, y }, row) => <g key={row}>
          <circle cx={x} cy={y} r="9" className="halo" style={{ animationDelay: (col*.62 + row*.13 - 3.6) + "s" }} />
          <circle cx={x} cy={y} r="4" stroke="var(--bg)" strokeWidth="1.5" />
        </g>)}
      </g>)}
    </svg>
  );
}

function Skills() {
  const [selected, setSelected] = useState(0);
  const group = skillGroups[selected];
  return (
    <section id="skills" className="wrap section split">
      <Reveal className="skill-visual">
        <Heading number="03">Skills</Heading>
        <SignalNetwork key={group.title} layers={[[3,6,7,5,2], [4,5,5,4], [2,4,6,3]][selected]} />
      </Reveal>
      <div className="skills">
        <div className="filters" role="group" aria-label="Skill groups">
          {skillGroups.map(({ title }, i) => <button key={title} aria-pressed={selected === i}
            onClick={() => setSelected(i)}>
            {selected === i && <motion.span className="filter-mark" layoutId="skill-selection" />}{title}
          </button>)}
        </div>
        <div key={group.title} className="skill-list">
          {Object.entries(group.items).map(([name, tools], i) => {
            const Icon = group.icons[i] ?? Braces;
            return <Reveal key={name} className="skill"><h3><Icon />{name}</h3><Tags items={tools} /></Reveal>;
          })}
        </div>
      </div>
    </section>
  );
}

export function Background() {
  const history = useRef<HTMLDivElement>(null);
  const { paused } = useContext(MotionSettings);
  const { scrollYProgress } = useScroll({ target: history, offset: ["start 75%", "end 62%"] });
  return (
    <>
      <section className="band" id="about">
        <Reveal className="wrap section split">
          <div className="location">
            <Heading number="02">About me</Heading>
            <MotionArt kind="globe" />
          </div>
          <div className="bio">
            <h3>I’m Ramachandran, a full-stack developer in <span className="gradient">{profile.location}.</span></h3>
            <p>I got my start building a Flutter shopping app for sports gear. Working on everything from login screens to API integration got me interested in how the whole application fits together.</p>
            <p>I work with Python, PyTorch and scikit-learn alongside Java, Spring Boot and React. I’ve used LLM APIs, embeddings and retrieval-augmented generation. For this site, I built a small text classifier that runs entirely in your browser.</p>
            <a className="text-link" target="_blank" rel="noreferrer" href={profile.resume}>View résumé <ArrowUpRight /></a>
          </div>
        </Reveal>
      </section>
      <Skills />
      <section id="experience" className="wrap section split">
        <Reveal className="history-title">
          <Heading number="04">Experience</Heading>
          <MotionArt kind="hourglass" />
        </Reveal>
        <div className="history" ref={history}>
          <div className="track" aria-hidden="true">
            <motion.div style={{ scaleY: paused ? 1 : scrollYProgress }} />
          </div>
          {timeline.map(item => (
            <Reveal key={item.title} className="entry">
              <span className="mono">{item.date}</span>
              <h3>{item.title}</h3>
              <strong>{item.organization}</strong>
              <p>{item.description}</p>
              <Tags items={item.tags} />
            </Reveal>
          ))}
          <Reveal>
            <div id="resume">
              <h3>Certifications</h3>
              <ul>{certifications.map(c => <li key={c}><Check />{c}</li>)}</ul>
              <a href={profile.resume} download className="button">Download résumé <Download /></a>
            </div>
          </Reveal>
        </div>
      </section>
    </>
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
