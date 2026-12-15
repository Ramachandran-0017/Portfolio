import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight, ArrowUpRight, Braces, Check, ChevronDown, Cpu, Database,
  Download, Github, Layers, Mail, Server, Smartphone, Sparkles, Terminal,
} from "lucide-react";
import { certifications, profile, projects, skills, timeline } from "./data/portfolio";
import type { Project } from "./types/portfolio";

function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -5% 0px" }} transition={{ duration: .55, ease: "easeOut" }}>
      {children}
    </motion.div>
  );
}

function Heading({ number, children }: { number: string; children: ReactNode }) {
  return <h2><span className="mono">{number} /</span>{children}</h2>;
}

function Tags({ items }: { items: string[] }) {
  return <div className="tags">{items.map(item => <span key={item}>{item}</span>)}</div>;
}

function ProjectArt({ accent }: { accent: string }) {
  return (
    <svg viewBox="-80 -60 160 120" className={"drawing " + accent} aria-hidden="true" fill="none" stroke="currentColor">
      {Array.from({ length: 30 }, (_, i) => {
        const angle = i * Math.PI / 30;
        if (accent === "cyan") return <rect key={i} x="-30" y={-45 + i*1.6} width="60" height="40" rx="6" transform="skewX(-30)" />;
        if (accent === "violet") return <circle key={i} cx={Math.sin(angle)*19 - 7} cy={Math.cos(angle)*15} r={36 - i*.25} />;
        if (accent === "emerald") return <path key={i} d={`M-79 40 Q-40 ${46-i*6} 0 ${-42+i*2} T79 20`} />;
        return <ellipse key={i} rx="45" ry={accent === "amber" ? 12 : 24} transform={`rotate(${i*6}) translate(0 ${accent === "amber" ? 7 : 0})`} />;
      })}
    </svg>
  );
}

function ProjectItem({ project, ask }: { project: Project; ask: () => void }) {
  const [open, setOpen] = useState(project.category === "AI/ML");
  const id = "details-" + project.accent;
  return (
    <motion.article layout="position" initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: .4 }}>
      <h3><button className="project" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <ProjectArt accent={project.accent} />
        <span className="name">{project.title}</span>
        <span className="mono">{project.category}</span>
        <span className="icon"><ChevronDown /></span>
      </button></h3>
      <div id={id}>
        <AnimatePresence initial={false}>
          {open && <motion.div className="expander" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: .32 }}>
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
          <button key={option} onClick={() => setFilter(option)} aria-pressed={option === filter}>{option}</button>
        ))}</div>
      </Reveal>
      {projects.filter(project => filter === "All" || filter === project.category).map(project =>
        <ProjectItem key={project.title} project={project} ask={ask} />)}
    </section>
  );
}

const icons = [Cpu, Braces, Layers, Server, Database, Terminal, Smartphone];

export function Background() {
  return (
    <>
      <section className="band" id="about">
        <Reveal className="wrap section split">
          <Heading number="02">About me</Heading>
          <div>
            <h3>I’m Ramachandran, a full-stack developer in <span className="gradient">{profile.location}.</span></h3>
            <p>I got my start building a Flutter shopping app for sports gear. Working on everything from login screens to API integration got me interested in how the whole application fits together.</p>
            <p>Today I work with Java, Spring Boot and React. I’m exploring what small AI models can do in a browser, starting with the assistant on this site.</p>
            <a className="text-link" target="_blank" rel="noreferrer" href={profile.resume}>View résumé <ArrowUpRight /></a>
          </div>
        </Reveal>
      </section>
      <section id="skills" className="wrap section split">
        <Reveal><Heading number="03">Skills</Heading></Reveal>
        <div className="skills">{Object.entries(skills).map(([name, tools], index) => {
          const Icon = icons[index] ?? Braces;
          return <Reveal key={name} className="skill"><h3><Icon />{name}</h3><Tags items={tools} /></Reveal>;
        })}</div>
      </section>
      <section id="experience" className="wrap section split">
        <Reveal><Heading number="04">Experience</Heading></Reveal>
        <div>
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
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");

  async function submitForm(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus("sending");
    try {
      const response = await fetch("https://formsubmit.co/ajax/" + profile.email, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(form),
      });
      if (!response.ok || String((await response.json()).success) !== "true") throw new Error();
      form.reset();
      setStatus("success");
    } catch {
      setStatus("error");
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
        </div>
        <form onSubmit={submitForm} onInput={() => { if (status !== "sending") setStatus("idle"); }}>
          <label>Name<input name="name" required autoComplete="name" /></label>
          <label>Email<input name="email" type="email" required autoComplete="email" /></label>
          <label>Message<textarea name="message" rows={5} required /></label>
          <input type="hidden" name="_subject" value={"New Portfolio Contact — " + profile.name} />
          <input type="hidden" name="_template" value="table" />
          <input type="hidden" name="_captcha" value="true" />
          <input type="text" name="_honey" tabIndex={-1} autoComplete="off" hidden />
          <button className="button primary" disabled={status === "sending"}>
            {status === "sending" ? "Sending…" : "Send message"} <ArrowRight />
          </button>
          <div role="status">
            {status === "success" && "Thanks for getting in touch. Your message was sent."}
            {status === "error" && "Your message couldn’t be sent. Try again or use the email link."}
          </div>
        </form>
      </Reveal>
    </section>
  );
}
