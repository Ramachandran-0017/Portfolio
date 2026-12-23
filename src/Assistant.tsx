import { useEffect, useRef, useState, type RefObject } from "react";
import { ArrowUp, ArrowUpRight, Sparkles, X } from "lucide-react";
import { aiSkills, certifications, education, learningGoals, profile, projects, work } from "./data/portfolio";

type Answer = { text: string; label: string; href: string };
type Topic = Answer & { examples: string[] };

const topics: Topic[] = [
  {
    examples: ["who are you", "who is Ramachandran", "about yourself background", "where based location live Chennai", "hello hi"],
    text: profile.name + " is a developer based in " + profile.location + ". He builds full-stack applications, mobile apps and browser-based AI tools.",
    label: "About Ramachandran", href: "#about",
  },
  {
    examples: ["what projects built portfolio", "show work", "project examples", "applications made"],
    text: "Try DocuMind AI for document search with source citations or SeatSync for real-time ticket booking. Both have live demos. You can also explore Portfolio AI, the Employee Management System and three frontend sites.",
    label: "All projects", href: "#projects",
  },
  {
    examples: ["FastAPI", "Python projects", "Python API", "FastAPI projects", "live demos", "Docker projects"],
    text: "DocuMind AI and SeatSync both use Python, FastAPI, PostgreSQL and Docker. DocuMind searches documents with Qdrant. SeatSync uses Redis and WebSockets for real-time ticket booking.",
    label: "Explore both projects", href: "#projects",
  },
  {
    examples: ["skills", "languages programming", "tech stack technologies tools", "frameworks databases", "backend frontend"],
    text: "He uses Python, scikit-learn and PyTorch for machine learning, FastAPI and Spring Boot for backend services, React and TypeScript for the web, and Flutter for mobile.",
    label: "View skills", href: "#skills",
  },
  {
    examples: ["AI skills", "AI engineer", "machine learning skills", "generative AI", "NLP", "RAG", ...Object.values(aiSkills).flat()],
    text: "Ramachandran has worked with Python, NumPy, pandas, scikit-learn and PyTorch, as well as LLM APIs, embeddings and retrieval-augmented generation (RAG). This assistant uses TF-IDF and cosine similarity for local search.",
    label: "AI engineering skills", href: "#skills",
  },
  {
    examples: ["learning goals", "learning next", "MLOps", ...Object.values(learningGoals).flat()],
    text: "His learning goals include evaluating language models, tool calling, model serving and monitoring.",
    label: "Explore skills", href: "#skills",
  },
  {
    examples: ["work experience", "internship intern", "where worked companies", "mobile development flutter android",
      "Hackwit", "Zidio", "Zidio Development", "Python full stack developer intern", "remote internship"],
    text: work.map(item => item.date + " — " + item.title + " at " + item.organization + "." +
      (item.description ? " " + item.description : "")).join(" "),
    label: "View experience", href: "#experience",
  },
  {
    examples: ["education study studied degree university college school graduation", "qualifications"],
    text: education.map(item => item.title + ", " + item.organization + " (" + item.date + ").").join(" "),
    label: "Education", href: "#experience",
  },
  {
    examples: ["certification certificate courses training"],
    text: certifications.join(". ") + ".", label: "Certifications", href: "#resume",
  },
  {
    examples: ["resume cv download"],
    text: "The résumé covers his internship, project work, technical skills and education.",
    label: "Open résumé (PDF)", href: profile.resume,
  },
  {
    examples: ["contact email reach get touch", "hire available work job opportunity open roles", "talk connect collaborate"],
    text: "For a project or job opportunity, email " + profile.email + " or send a message through the contact form.",
    label: "Get in touch", href: "#contact",
  },
  {
    examples: ["github repositories repos code"],
    text: "Explore Ramachandran’s repositories on GitHub.", label: "GitHub", href: profile.github,
  },
  {
    examples: ["linkedin"],
    text: "You can connect with Ramachandran on LinkedIn.", label: "LinkedIn", href: profile.linkedin,
  },
  {
    examples: ["3D graphics particle face animation portrait three.js webgl"],
    text: "The portrait uses Three.js to scatter points over a 3D scan. Custom shaders animate their brightness, color and movement. Use the arrow buttons to change the shape.",
    label: "See the scene", href: "#home",
  },
  ...projects.map(project => ({
    examples: [project.title, project.technologies.join(" "), ...project.queries],
    text: project.assistant
      ? "Portfolio AI runs in your browser. It compares your question with example questions using TF-IDF and cosine similarity, then shows the closest matching answer from the portfolio."
      : project.title + " — " + project.description,
    label: project.demo ? "Live demo" : project.github ? "View on GitHub" : "See projects",
    href: project.demo || project.github || "#projects",
  })),
];

const stopWords = new Set("a about an and as at can do does for from g he his how i in is me of on s show tell the to use uses using what where which with you your".split(" "));
function tokenize(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/).filter(word => word && !stopWords.has(word))
    .map(word => word.length > 3 ? word.replace(/s$/, "") : word);
}

// A tiny nearest-neighbor classifier. Fit the vocabulary once from the examples.
const examples = topics.flatMap(topic => topic.examples.map(example => ({ topic, words: tokenize(example) })));
const frequencies = new Map<string, number>();
for (const { words } of examples) {
  new Set(words).forEach(w => frequencies.set(w, (frequencies.get(w) ?? 0) + 1));
}
function vector(words: string[]) {
  const weights = new Map<string, number>();
  for (const word of words) {
    const frequency = frequencies.get(word);
    if (frequency) weights.set(word, (weights.get(word) ?? 0) + Math.log(1 + examples.length / frequency));
  }
  const length = Math.hypot(...weights.values());
  weights.forEach((weight, word) => weights.set(word, weight / length));
  return weights;
}
const training = examples.map(({ topic, words }) => ({ topic, weights: vector(words) }));

export function answer(question: string): Answer {
  const query = vector(tokenize(question));
  let best = .24;
  let result: Answer = {
    text: "I couldn’t match that to the portfolio. Try asking about skills, projects, education or work experience.",
    label: "Contact Ramachandran", href: "#contact",
  };
  for (const { topic, weights } of training) {
    let score = 0;
    weights.forEach((weight, word) => { score += weight * (query.get(word) ?? 0); });
    if (score > best) {
      best = score;
      result = topic;
    }
  }
  return result;
}

export function Assistant({ dialog }: { dialog: RefObject<HTMLDialogElement | null> }) {
  const [question, setQuestion] = useState("");
  const [value, setValue] = useState("");
  const response = question ? answer(question) : null;
  const reply = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (question) reply.current?.scrollIntoView({ block: "nearest" });
  }, [question]);
  function ask(input: string) {
    setQuestion(input.trim());
    setValue("");
  }
  return (
    <dialog ref={dialog} aria-labelledby="assistant-title" onClick={e => {
      if (e.target === dialog.current) dialog.current.close();
    }}>
      <div className="assistant">
        <div className="assistant-head">
          <Sparkles className="spark" /><h2 id="assistant-title">Portfolio AI</h2>
          <button className="icon" aria-label="Close assistant" onClick={() => dialog.current?.close()}><X /></button>
        </div>
        <p>Ask about Ramachandran’s work. Questions stay in your browser and match answers from this portfolio.</p>
        <div className="suggestions">
          {["What is DocuMind AI?", "How does SeatSync work?", "What are his AI skills?", "How can I contact him?"].map(q =>
            <button key={q} onClick={() => ask(q)}>{q}</button>)}
        </div>
        <div aria-live="polite">
          {response && <div className="response" ref={reply} key={question}>
            <strong>{question}</strong>
            <p>{response.text}</p>
            <a href={response.href} target={response.href.startsWith("#") ? undefined : "_blank"} rel="noreferrer"
              onClick={() => dialog.current?.close()}>{response.label} <ArrowUpRight /></a>
          </div>}
        </div>
        <form onSubmit={e => {
          e.preventDefault();
          if (matchMedia("(pointer: coarse)").matches) e.currentTarget.querySelector("input")?.blur();
          ask(value);
        }}>
          <input autoFocus={matchMedia("(pointer: fine)").matches} value={value} maxLength={200} placeholder="Ask a question…" aria-label="Ask a question"
            onChange={e => setValue(e.target.value)} />
          <button disabled={!value.trim()} className="icon" aria-label="Submit question"><ArrowUp /></button>
        </form>
      </div>
    </dialog>
  );
}
