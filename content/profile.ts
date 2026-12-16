// Single source of truth for ALL text content (2D view, 3D panels, SEO).
// Facts come only from Aryan's brief / resume. Do not extend.

export type Link = { label: string; href: string };
export type Metric = { from?: string; to: string; label: string };

export type Bullet = {
  text: string;
  /** Short mono-font metric highlight, taken verbatim from the bullet. */
  metric?: string;
};

export type Project = {
  id: "jobhunter" | "logistics" | "mongobolt" | "ehm" | "fittrackme";
  name: string;
  tagline: string;
  description: string[];
  stack: string[];
  stats?: { value: string; label: string }[];
  links: Link[];
};

/**
 * TODO(aryan): the current PDF contains your phone number. Flip this to true once
 * public/Aryan_Mankame_Resume.pdf is a phone-free version (or you approve publishing it).
 */
export const RESUME_PUBLISHABLE = false;

export const profile = {
  name: "Aryan Mankame",
  title: "Software Development Engineer",
  employer: "Deutsche Bank",
  location: "Pune, India",
  oneLiner:
    "Backend & full-stack engineer at Deutsche Bank, building fast, reliable data systems and AI automation that developers actually use.",
  links: {
    resume: "/Aryan_Mankame_Resume.pdf",
    github: "https://github.com/AryanMankame",
    linkedin: "https://www.linkedin.com/in/aryan-mankame",
    email: "mailto:aryan672002@gmail.com",
    emailAddress: "aryan672002@gmail.com",
  },
  // TODO(aryan): confirm production domain.
  siteUrl: "https://aryanmankame.vercel.app",
};

export const experience = {
  company: "Deutsche Bank",
  role: "Software Development Engineer",
  dates: "Jul 2024 – Present",
  location: "Pune",
  bullets: [
    {
      text: "Reduced outage recovery time from 30 mins to under 1 min by merging 5 database-dependent services into one shared service (removing duplicate failure points) and setting up full Oracle backups with hourly mirroring for fast restores.",
      metric: "30 min → <1 min",
    },
    {
      text: "Implemented string-function support in DQL, an internal query language that fetches data from HDFS, Oracle and PostgreSQL through one abstraction layer. The Houston analytics dashboard's table widgets now serve 100k+ records/sec combined.",
      metric: "100k+ records/sec",
    },
    {
      text: "Migrated GCloud authentication from long-lived access keys to short-lived OAuth 2.0 tokens across 10+ services, so no credential lives forever.",
      metric: "10+ services",
    },
    {
      text: "Engineered a Copilot agent for container-based development, used across all services. It copies generated code into the container, restarts services, and verifies the change (previously manual).",
      metric: "all services",
    },
    {
      text: "Built a Scala data-connection management module with a web UI, cutting credential updates from 10–15 mins to 10–30 secs.",
      metric: "10–15 min → 10–30 s",
    },
    {
      text: "Established CI/CD pipelines for all services (overnight builds, disk cleanups, Artifactory retrieval); raised unit test coverage of a Python build-deployment package from 60% to 90%.",
      metric: "60% → 90%",
    },
    {
      text: "Launched an FAQ chatbot that cut support tickets by ~90% (about 10/day to 1).",
      metric: "~90% fewer tickets",
    },
  ] satisfies Bullet[],
};

export const projects: Project[] = [
  {
    id: "jobhunter",
    name: "JobHunter",
    tagline: "AI job-matching and resume customization",
    description: [
      "Microservices with a single-writer design.",
      "Ingests and parses 500+ job postings daily via a GitHub Actions cron and an LLM pipeline (LangChain + OpenRouter) with Pydantic validation.",
      "Job-matching engine with 50+ skill normalizations and weighted scoring.",
      "Resume customization with a strict no-fabrication rule via a two-call LLM design.",
      "API latency cut from 26s to under 3s.",
    ],
    stack: ["Next.js", "TypeScript", "FastAPI", "MongoDB", "AWS Lambda", "LangChain", "OpenRouter", "Supabase"],
    stats: [
      { value: "500+", label: "job posts / day" },
      { value: "26s → <3s", label: "API latency" },
      { value: "50+", label: "skill normalizations" },
    ],
    links: [
      { label: "Live demo", href: "https://jobhunter-one-mu.vercel.app" },
      { label: "Code", href: "https://github.com/AryanMankame/job-hunter-services" },
    ],
  },
  {
    id: "logistics",
    name: "City-Scale Logistics Simulation Engine",
    tagline: "30 days of last-mile delivery, simulated",
    description: [
      "30 days of last-mile delivery across 10,000 locations and 30,000 roads, with dynamic demand and road disruptions.",
      "Dijkstra, centroid-based clustering, greedy nearest-neighbor routing, and deadline priority queues, all built from scratch.",
      "Event-driven SQLite layer (12 tables, WAL); analytics engine answering 15 business questions with a Chart.js dashboard; delivery-fee calculator; Spring Boot scenario UI.",
      "58 JUnit 5 + MockMvc tests.",
    ],
    stack: ["Java", "Spring Boot", "SQLite (WAL)", "JUnit 5", "MockMvc", "Chart.js"],
    stats: [
      { value: "10,000", label: "locations" },
      { value: "30,000", label: "roads" },
      { value: "58", label: "tests" },
    ],
    links: [{ label: "Code", href: "https://github.com/AryanMankame/logistics-optimization-engine" }],
  },
  {
    id: "mongobolt",
    name: "Mongo-Bolt",
    tagline: "A lighter way to use MongoDB",
    description: [
      "Lightweight npm package simplifying MongoDB: intuitive API, built-in caching, simplified joins, fluent aggregation builder.",
    ],
    stack: ["TypeScript", "Node.js", "MongoDB"],
    stats: [{ value: "200+", label: "weekly downloads" }],
    links: [
      { label: "npm", href: "https://www.npmjs.com/package/mongo-bolt" },
      { label: "Code", href: "https://github.com/AryanMankame/mongo-bolt" },
    ],
  },
  {
    id: "ehm",
    name: "EHM-Cervix",
    tagline: "Ensemble CNNs for cervical cancer classification",
    description: [
      "Ensemble of 3 hybrid CNN architectures for cervical cancer classification; 95.10% accuracy on the SIPaKMeD dataset.",
    ],
    stack: ["Python", "TensorFlow"],
    stats: [{ value: "95.10%", label: "accuracy (SIPaKMeD)" }],
    links: [],
  },
  {
    id: "fittrackme",
    name: "FitTrackMe",
    tagline: "Fitness platform with a GPT-3 health assistant",
    description: ["Fitness platform with meal planner, exercise tracker and a GPT-3 health assistant."],
    stack: ["React", "Express", "Redux", "OpenAI API"],
    stats: [
      { value: "99", label: "Performance" },
      { value: "94", label: "Accessibility" },
      { value: "100", label: "Best Practices" },
      { value: "100", label: "SEO" },
    ],
    links: [],
  },
];

export const skills: { group: string; items: string[] }[] = [
  { group: "Languages", items: ["Java", "TypeScript", "JavaScript", "Scala", "Python", "SQL", "C++", "Bash"] },
  { group: "Backend & data", items: ["Spring Boot", "Node.js", "Express", "Oracle", "PostgreSQL", "MongoDB"] },
  { group: "Frontend", items: ["React", "Next.js", "Three.js", "Redux", "Tailwind"] },
  { group: "AI/ML", items: ["LLM pipelines", "RAG", "TensorFlow"] },
  { group: "DevOps", items: ["Docker", "Git", "TeamCity", "CI/CD", "Linux"] },
];

export const education = {
  degree: "BTech Computer Science",
  school: "MANIT Bhopal",
  dates: "2020–2024",
  cgpa: "8.98/10",
};

export const achievements: string[] = [
  "JEE Main 2020: 99.45 percentile (top 0.5% of 1.1M candidates)",
  "2nd Runner-up, Witty Hacks 3.0",
  "Top 15, Postman Bits Hackathon",
];
