import type { Project, TimelineItem } from "../types/portfolio";

export const profile = {
  name: "Ramachandran G",
  location: "Chennai, India",
  email: "ramachandrang0011@gmail.com",
  github: "https://github.com/Ramachandran-0017",
  linkedin: "https://www.linkedin.com/in/ramachandran-g-618b37251",
  resume: import.meta.env.BASE_URL + "resume.pdf",
};

export const aiSkills = {
  "Python & data": ["Python", "NumPy", "pandas", "SQL"],
  "Machine learning": ["scikit-learn", "PyTorch", "SVM", "MLflow", "Model evaluation"],
  "Generative AI": ["LLM APIs", "LangChain", "Hugging Face embeddings", "RAG", "Prompt engineering"],
  "Natural language processing": ["OCR", "Text classification", "Tokenization", "TF-IDF"],
  "Search & retrieval": ["Qdrant", "pgvector", "Cosine similarity", "Recall@3"],
};

export const learningGoals = {
  "Model evaluation": ["LLM evaluation"],
  "AI applications": ["Tool calling"],
  "Deployment & MLOps": ["Model serving", "Monitoring"],
};

export const skills = {
  "Languages": ["Python", "Java", "JavaScript", "TypeScript", "SQL"],
  "Frontend": ["React", "HTML5", "CSS3", "Bootstrap", "Motion"],
  "Backend": ["FastAPI", "REST APIs", "WebSockets", "JWT", "Spring Boot"],
  "Databases": ["PostgreSQL", "Redis", "MySQL", "SQLAlchemy"],
  "Tools & Practices": ["Git", "GitHub Actions", "Docker", "Postman", "pytest", "Playwright", "Locust"],
  "Mobile": ["Flutter", "Android Application Development"],
  "3D graphics": ["Three.js", "GLSL", "WebGL"],
};

export const projects: Project[] = [
  {
    title: "DocuMind AI",
    queries: ["DocuMind", "document search", "AI project", "RAG project", "document processing", "OCR", "source citations", "Qdrant", "MiniLM", "document classification"],
    description: "DocuMind uses OCR and retrieval-augmented generation (RAG) to answer questions about documents with source citations.",
    problem: "On eight synthetic questions, MiniLM and Qdrant raised Recall@3 from 75% with keyword search to 100%.",
    features: ["Five file formats", "Eight document classes", "JWT authentication", "26 backend tests"],
    technologies: ["Python", "FastAPI", "React", "TypeScript", "PostgreSQL", "scikit-learn", "Qdrant", "Docker"],
    category: "AI/ML",
    github: profile.github + "/DocuMind-AI",
    demo: "https://documind-ai-kohl.vercel.app/",
    accent: "indigo",
  },
  {
    title: "SeatSync",
    queries: ["ticket booking", "seat reservation", "movie tickets", "event booking", "double booking", "seat locks", "WebSockets", "Redis", "Seat Sync"],
    description: "Book movie and event tickets in multiple languages. Seats update in real time and stay on hold for five minutes at checkout.",
    problem: "PostgreSQL row locks prevented double bookings. In a local test, only one of 100 simultaneous requests for the same seat succeeded.",
    features: ["Live seat selection", "Simulated payments", "Downloadable tickets", "Booking cancellations"],
    technologies: ["Python", "FastAPI", "React", "TypeScript", "PostgreSQL", "Redis", "WebSockets", "Docker"],
    category: "Full Stack",
    github: profile.github + "/SeatSync",
    demo: "https://ramachandran-0017.github.io/SeatSync/",
    accent: "coral",
  },
  {
    title: "Portfolio AI",
    assistant: true,
    queries: ["AI project built", "AI assistant chatbot", "artificial intelligence machine learning", "how does this work"],
    description: "An assistant that answers questions about my work directly in your browser. Try asking which project uses Spring Boot.",
    problem: "I wanted visitors to find a specific project or skill without having to read through my entire résumé.",
    features: ["Local text classification", "Suggested questions", "Links to relevant work", "No questions sent to a server"],
    technologies: ["TypeScript", "React", "TF-IDF", "Cosine similarity"],
    category: "AI/ML",
    accent: "blue",
  },
  {
    title: "Employee Management System",
    queries: ["full stack project", "spring boot project", "java project", "react project", "sql database rest api"],
    description:
      "A React app for viewing and updating employee records. A Spring Boot REST API connects it to PostgreSQL or MySQL.",
    problem:
      "I used form validation to catch input errors and role-based views to show each user the relevant actions.",
    features: ["CRUD operations", "Form validation", "Role-based views", "REST API integration"],
    technologies: ["Java", "Spring Boot", "React", "PostgreSQL", "MySQL"],
    category: "Full Stack",
    github: "https://github.com/Ramachandran-0017/Employee-Management-System",
    accent: "cyan",
  },
  {
    title: "Watch Store",
    queries: ["shop shopping watches ecommerce"],
    description:
      "A watch storefront built with HTML, CSS and JavaScript.",
    problem:
      "I designed the product listings so shoppers can browse watches on a phone or a larger screen.",
    features: ["Responsive product layout", "Shopping interface", "Mobile-friendly design", "Clean UI"],
    technologies: ["HTML5", "CSS3", "JavaScript"],
    category: "Frontend",
    demo: "https://ramachandran-0017.github.io/RH-Watch-Website/",
    github: "https://github.com/Ramachandran-0017",
    accent: "violet",
  },
  {
    title: "Genshin Impact Landing Page",
    queries: ["gaming game genshin"],
    description:
      "A responsive guide to the characters and features of Genshin Impact.",
    problem:
      "I used Bootstrap to give the character showcase and feature sections distinct layouts across screen sizes.",
    features: ["Responsive landing page", "Character showcase", "Feature sections", "Bootstrap components"],
    technologies: ["HTML5", "CSS3", "Bootstrap 5"],
    category: "Frontend",
    demo: "https://ramachandran-0017.github.io/Genshin-impact-Website/",
    github: "https://github.com/Ramachandran-0017",
    accent: "emerald",
  },
  {
    title: "AC Services Business Website",
    queries: ["AC services business"],
    description:
      "A mobile-friendly site for an air conditioning service provider.",
    problem:
      "I separated service listings from company information so customers can check what the business offers at a glance.",
    features: ["Service listings", "Business information", "Responsive layout", "Accessible UI"],
    technologies: ["HTML5", "CSS3", "JavaScript"],
    category: "Frontend",
    demo: "https://ramachandran-0017.github.io/AC-Services-Website/",
    github: "https://github.com/Ramachandran-0017",
    accent: "amber",
  },
];

export const work: TimelineItem[] = [
  {
    date: "Aug 2026 – Oct 2026",
    title: "Python Full Stack Developer Intern",
    organization: "Zidio Development (Remote)",
    description: "Built REST APIs and SQL queries for a React app.",
  },
  {
    date: "Jan 2023 – Feb 2024",
    title: "Flutter Developer Intern",
    organization: "Hackwit Technologies Pvt Ltd — Chennai",
    description:
      "Integrated sign-in and live data into a Flutter shopping app and tested it on Android.",
    tags: ["Flutter", "REST APIs", "Android"],
  },
];

export const education: TimelineItem[] = [
  {
    date: "2021 – 2025",
    title: "Bachelor of Technology — Information Technology",
    organization: "Sathyabama Institute of Science and Technology — Chennai",
    description:
      "Developed a broad software foundation through academic work and practical projects across programming, web development, databases and application engineering.",
    tags: ["B.Tech", "Information Technology", "Software Development"],
  },
];

export const certifications = [
  "Python Full Stack Development — Code 99 IT Academy",
  "Android Application Development using Flutter — September 2023",
];

export const navItems = [
  ["Home", "home"],
  ["Projects", "projects"],
  ["About", "about"],
  ["Skills", "skills"],
  ["Experience", "experience"],
] as const;
