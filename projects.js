// Set published:false to keep a draft out of both the gallery and the dialog.
const base = "https://github.com/anugrahyadav1594/";
export const projects = [
  {
    id: "insyte",
    artwork: "assets/projects/insyte.webp",
    name: "Quantrelic Analytics / Insyte",
    category: "Financial intelligence",
    status: "In development",
    role: "Co-founder & CTO",
    shortDescription: "AI-powered financial intelligence for investors.",
    description:
      "At Quantrelic, I’m building tools to help investors turn financial data into structured research. Insyte is the product in development, distinct from the two public prototypes.",
    technologies: ["TypeScript", "JavaScript", "CSS"],
    githubUrl: base + "QRA-insyte",
    accentColor: "#bc9aff",
  },
  {
    id: "equity",
    artwork: "assets/projects/equity.webp",
    name: "Equity Research Intelligence",
    category: "AI / FinTech",
    status: "Live demo",
    role: "Designer & developer",
    shortDescription:
      "An AI-powered research platform that structures financial data into clear, decision-ready insights.",
    description:
      "Review a company’s financial statements and ratios, ask follow-up questions in an AI chat, and gather the findings in a research note.",
    technologies: ["Python", "LLMs", "Financial Data", "Streamlit"],
    liveUrl: "https://ai-equity-research-demo.onrender.com/",
    githubUrl: base + "ai-equity-research-demo",
    accentColor: "#64e3ff",
  },
  {
    id: "copilot",
    artwork: "assets/projects/copilot.webp",
    name: "Quantrelic AI Copilot",
    category: "AI / FinTech",
    status: "Live demo",
    role: "Designer & developer",
    shortDescription:
      "A conversational investing copilot for complex market questions.",
    description:
      "Explore a company’s financial ratios, risk and technical indicators alongside AI interpretations of the underlying market data.",
    technologies: ["Python", "Streamlit", "yfinance", "Plotly", "LLMs"],
    liveUrl:
      "https://quantrelic-prototype-2-edyoaj2akimihhxp6trfup.streamlit.app/",
    githubUrl: base + "Quantrelic-Prototype-2",
    accentColor: "#76baff",
  },
  // Review: event responsibilities, game stack and roles have not been supplied.
  {
    id: "tournament",
    artwork: "assets/projects/tournament.webp",
    name: "Mumbai Trading Tournament",
    category: "FinTech / Events",
    status: "Event initiative",
    shortDescription: "A trading simulation event in Mumbai.",
    description:
      "The tournament brings trading decisions into a competitive simulation setting. This is an event initiative rather than a public trading platform.",
    accentColor: "#ffaaf2",
  },
  {
    id: "news",
    artwork: "assets/projects/news.webp",
    name: "News Trading Game",
    category: "Trading simulation",
    status: "Prototype",
    shortDescription: "A game about trading in response to news.",
    description:
      "The idea is to explore how headlines influence decisions in a simulated market, without putting real money at stake.",
    accentColor: "#6ef1ce",
  },
  {
    id: "portfolio",
    artwork: "assets/flux.jpg",
    name: "Personal Portfolio",
    category: "Web development",
    status: "Live",
    role: "Designer & developer",
    shortDescription: "My home on the web.",
    description:
      "This site pairs procedural WebGL graphics with accessible HTML controls. A single project registry powers the orbit and the detail view.",
    technologies: ["HTML", "CSS", "JavaScript", "Three.js"],
    liveUrl: "https://anugrahyadav.netlify.app/",
    githubUrl: base + "Portfolio",
    accentColor: "#9bafff",
  },
  // Review before publishing: verify descriptions, roles, status and URLs.
  {
    id: "aegis",
    name: "AEGIS Deepfake Intelligence System",
    category: "AI / ML / Digital forensics",
    status: "Needs review",
    published: false,
    accentColor: "#ffaaf2",
  },
  {
    id: "logs",
    name: "Universal Log Preprocessing",
    category: "Data infrastructure",
    status: "Needs review",
    published: false,
    accentColor: "#64e3ff",
  },
];
