export type Project = {
  title: string;
  description: string;
  problem: string;
  features: string[];
  technologies: string[];
  queries: string[];
  category: "Full Stack" | "Frontend" | "Java" | "AI/ML";
  github?: string;
  demo?: string;
  assistant?: boolean;
  accent: "blue" | "cyan" | "violet" | "emerald" | "amber" | "indigo" | "coral";
};

export type TimelineItem = {
  date: string;
  title: string;
  organization: string;
  description?: string;
  tags?: string[];
};
