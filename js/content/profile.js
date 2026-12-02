// Horn, as data. Every line traces to his CV (Desktop/Resume/Horn_Saerens_CV_AI_Adoption_Lead.pdf,
// November 2026), to figures Horn confirmed himself on 2026-10-13, or to a note in the Obsidian vault.
// Claims dropped as unsupported stay dropped: FreeScout "sole designer & developer",
// "Perseus AI Platform", "promoted four times". Nothing here is rounded up.
//
// The résumé window reads this in the CV's own voice; the assistant in the chat
// talks about Horn in the third person from js/content/dialogue.js.

export const profile = {
  name: "Horn Saerens",
  title: "AI Solutions Consultant",
  focus: "Knowledge engineering, retrieval quality & AI governance",
  location: "Amsterdam",
  availability: "Based in Amsterdam · EU citizen · one-month notice",
  email: "saerenshorn@gmail.com",
  links: {
    linkedin: "https://www.linkedin.com/in/horn-saerens-7426b022b",
    github: "https://github.com/hsaerens-lgtm",
  },
  resumePdf: "assets/Horn_Saerens_CV_AI_Knowledge_Engineer.pdf",

  summary:
    "Turns business documents into governed knowledge that people and AI tools can rely on, at Spotzer Digital " +
    "(around 150 employees): owns a knowledge platform used by 30 team leaders and executives, where every answer " +
    "cites its source and every document has an owner, a version and an approval. Works with subject-matter " +
    "experts to find the authoritative sources, tests prompts and models on real samples before trusting them, and " +
    "keeps improving after launch from evidence and user feedback. Comes from sales leadership: led an " +
    "international team of 11 before moving into a dedicated AI role in 2025. Also behind an AI support workspace " +
    "used by 100+ people, saving each 30 min to 2 h a day, and the training of 150+ employees in generative AI.",

  // The delivery cycle, shown under the summary and walked through in the chat.
  method: ["Identify", "Decide", "Prototype", "Build", "Deploy & feedback", "Train & adopt", "Improve"],

  company: "Spotzer Digital, Amsterdam — four roles in four years",
  companyNote:
    "Spotzer Digital sells its own digital services and those of partners such as IONOS and Orange to the " +
    "partners' customer bases. Around 150 employees, based in Amsterdam with offices in Manila and Melbourne.",
  experience: [
    {
      role: "AI Solutions Consultant",
      dates: "Aug 2025 – Present",
      bullets: [
        "**Discovery and prioritisation:** map how sales, support and operations work with their stakeholders, and turn friction points into prioritised AI and automation use cases with a clear build / no-build decision.",
        "**Delivery:** own solutions from prototype to production (requirements, specs, architecture choices, user validation, rollout), directing AI coding agents (Claude Code, Codex) for the build.",
        "**Adoption and change management:** designed and ran company-wide generative AI training (150+ participants), wrote the training materials and user documentation, and launched a private AI platform on which teams built 30+ agents.",
        "**Model and data governance:** select models per use case — frontier APIs where capability drives value, self-hosted models where customer data must stay in-house.",
        "**Continuous improvement:** turn user feedback into release batches to adjust each rollout, and run an AI watch and newsletter that keeps teams up to date on new AI tools and grounds tool choices in tests.",
      ],
    },
    {
      role: "Sales Operations Manager",
      dates: "Jul 2024 – Aug 2025",
      bullets: [
        "Partner-facing role with channel partners IONOS and Orange: reported results in regular business reviews (QBR-style) and delivered product demos and solution presentations to their teams.",
        "Owned forecasting, market performance and strategy analysis for the French, English-speaking, Spanish and US markets.",
        "Introduced the company's first AI-assisted processes into sales operations, which led to the move into the AI role.",
      ],
    },
    {
      role: "Team Leader Sales",
      dates: "Sep 2023 – Jul 2024",
      bullets: [
        "Led and coached an international sales team of 11 across Europe and the USA.",
        "Team set sales records: over one year, beat forecast by 20% and grew sales by more than 30% year on year.",
        "**CEO Award** for taking over the team and bringing it to target quickly.",
        "Streamlined sales-to-delivery handovers.",
      ],
    },
    {
      role: "Sales Market Leader — French market",
      dates: "Apr 2022 – Sep 2023",
      bullets: ["Customer-facing role: owned French-market sales through direct client engagement and tailored offers."],
    },
    {
      role: "Earlier experience",
      dates: "2015 – 2022",
      bullets: ["Customer-facing retail sales roles in store, including Napapijri, Chamonix-Mont-Blanc."],
    },
  ],

  skills: [
    {
      group: "AI adoption & change",
      items: ["AI literacy & enablement programmes", "Training design & delivery", "Training materials & user documentation", "Change management", "Stakeholder management", "Discovery workshops", "Process mapping", "Use-case prioritisation", "Responsible AI, governance & data security"],
    },
    {
      group: "AI solutions",
      items: ["Generative AI, LLMs", "AI agents", "RAG", "MCP", "Prompt engineering & evaluation", "Guardrails", "Automation (n8n)", "LibreChat", "Claude, GPT, Gemini", "Self-hosted models (Ollama, vLLM, LM Studio)"],
    },
    {
      group: "Delivery",
      items: ["Requirements & specs", "Architecture choices", "Test strategy", "Directing AI coding agents (Claude Code, Codex)"],
    },
    {
      group: "Business",
      items: ["Sales leadership", "Channel partner management", "Product demos", "Business reviews (QBR)", "Forecasting", "Salesforce", "Power BI", "Tableau", "Google Workspace"],
    },
  ],

  projects: [
    {
      id: "freescout",
      name: "FreeScout AI Copilot",
      kind: "AI support workspace",
      status: "In production · 100+ users",
      stack: ["React", "TypeScript", "Node / Express", "Docker", "Caddy", "Playwright"],
      problem:
        "Support agents juggled tickets, call transcripts and AI tools across separate systems, with no single customer view and customer data at risk of third-party exposure.",
      built:
        "One workspace, designed by Horn and built with AI coding agents, unifying FreeScout tickets and call transcripts with contextual AI search, draft replies, per-mailbox templates and business instructions, scheduled sends with a team calendar and Cortex customer briefs. Google sign-in, per-operator identity, strict customer-context isolation before any model call, and a human review before every send.",
      result:
        "In production for 100+ users, saving each of them 30 minutes to 2 hours a day, with a clearer view and tighter control of customer data. User feedback set what was built next: e-mail translation, internal notes, shareable ticket links, assignee and waiting-time columns, attachments. A versioned API with a published contract now lets the internal CRM read conversations and send an e-mail from a person's own mailbox, with a key that guarantees nothing is sent twice; it is tested and not yet switched on.",
    },
    {
      id: "platform",
      name: "Private AI platform",
      kind: "ChatGPT-style platform on LibreChat",
      status: "In use · 30+ agents built by teams",
      stack: ["LibreChat", "Docker Compose", "MongoDB", "Meilisearch", "pgvector", "MCP", "LM Studio"],
      problem:
        "Teams used AI ad hoc through personal accounts, with no shared practice and no control over company data.",
      built:
        "LibreChat rebuilt from its sources into a private platform: a container stack with MongoDB, Meilisearch, a RAG API and pgvector; a local model endpoint through LM Studio; Google Workspace, Atlassian and Gmail connected over MCP; an agent catalogue with search, indexing and access rules. Plus a transportable backup-and-restore bundle, and a reusable skill that installs and verifies a new MCP server.",
      result:
        "Teams practise AI ethically on their real work: they have built 30+ agents of their own, adopt new tools faster and collaborate more easily.",
    },
    {
      id: "enablement",
      name: "AI Day & AI Explorer",
      kind: "Company-wide AI training",
      status: "Delivered · 150+ participants",
      stack: ["Workshop", "Training materials", "Training site"],
      problem:
        "Before teams could use AI well, they needed the same footing: what it does, where it fails, and what must never be pasted into it.",
      built:
        "A company-wide workshop — prompting, data security, hallucinations, RAG, MCP, hands-on agent building — with its training materials and user documentation, extended into a self-serve site: foundations, mindset, a prompting lab and a five-step agent-architect builder (purpose, knowledge, boundaries, persona, review).",
      result:
        "150+ participants in total, and the practice continues on the private AI platform, where the teams build their own agents.",
    },
    {
      id: "academy",
      name: "Athena Prompt Academy",
      kind: "Interactive prompt-training site",
      status: "Built · three parts complete",
      stack: ["React / Vite", "TypeScript", "Three.js", "Vitest", "Playwright", "GitHub Pages"],
      problem:
        "A workshop happens once. Sales, support and technical staff needed a way to learn prompting at their own pace, practise it, and prove what they had learned.",
      built:
        "A training site in three parts, built with AI coding agents: a 3D office where a robot guide explains generative AI in 13 topics, from “What is AI?” to “Using AI safely at work”; a workshop with six missions where prompts are built in blocks, then in free text, then repaired; and a dungeon that checks each topic and ends with a PDF certificate generated in the browser. Missions are scored offline; an optional corrector sends a prompt to a real model through a small proxy that keeps the key.",
      result:
        "All three parts are finished and the site deploys as static files. It is covered by 4,101 unit and content tests plus end-to-end runs, with a check that no key reaches the build.",
    },
    {
      id: "docflow",
      name: "Docflow",
      kind: "Document governance & knowledge platform",
      status: "Deployed · team leaders & executive team",
      stack: ["Node.js", "React", "SQLite", "Google Drive API", "Render"],
      problem:
        "The company's documents were spread between Google Drive, Confluence and personal files: nobody knew which one was current, owned or approved, and AI tools had no governed corpus to read from.",
      built:
        "A platform, specified by Horn and built with AI coding agents, that brings those documents together as living, AI-ready documentation, validated by a person and checked again over time. Google Drive is the single source of truth: it segments documents into passages, gives precise, access-aware search with cited sources, and tracks versions, ownership and approval in a registry with an audit log. Three roles — admin, approver, user — with approvers assigned per partner, tag or domain; documents browsed as a partner-then-tag tree; a review date chosen when a document is added, with a reminder when it falls due. An approved document follows its Drive file: a change is re-read and served, and its owner is told. A file the platform cannot read is refused, with a one-click fix for the sharing. Optional model-written answers never alter the retrieved passages.",
      result:
        "In production since October 2026: a living knowledge base for all team leaders and the executive team (30 people), kept current and approved by a dedicated owner. The company's internal AI agents read it, so they work from current and correct documentation, and it is used to check whether documents agree with each other and what should change. The registry was benchmarked at 1,000 and 3,000 documents.",
    },
    {
      id: "athena",
      name: "Athena",
      kind: "The company's AI ecosystem",
      status: "Cortex, AI Coach, Recall…",
      stack: ["Prompt engineering", "Model selection", "Gemma 4 E4B", "Benchmarking"],
      summary:
        "Active contributor to the ecosystem's structure, its prompting and its model choices, and to putting those models in place. He inventoried and unified the prompts of the Cortex conversation-intelligence pipeline for a small self-hosted model, with a benchmark harness comparing prompt versions on real samples, and connected Cortex customer briefs to the support copilot.",
    },
    {
      id: "briefing",
      name: "AI watch & newsletter",
      kind: "Keeping teams on current tools",
      status: "Recurring",
      stack: ["Newsletter", "Tool testing"],
      summary:
        "A recurring watch on new AI tools, models and repositories, shared as a newsletter: it keeps the teams up to date, feeds new experiments, and keeps tool choices grounded in tests rather than hype.",
    },
    {
      id: "local",
      name: "Local models, end to end",
      kind: "Keeping customer data in-house",
      status: "Ongoing line of work",
      stack: ["LM Studio", "vLLM", "Ollama", "Docker"],
      summary:
        "A local model endpoint (LM Studio) wired into the platform's containers; a self-hosted vLLM or Ollama endpoint chosen for the support copilot so customer data never leaves; a local-first AI workspace explored on local hardware with an open model. And one agent installed and then deliberately paused: too powerful to run unsupervised on a work machine with sensitive data.",
    },
    {
      id: "crm",
      name: "Internal CRM",
      kind: "Replacing Salesforce, built from scratch",
      status: "In development · not yet in production",
      stack: ["TypeScript", "Node.js / Fastify", "PostgreSQL", "React / Vite", "MCP", "Vitest", "Playwright", "Docker"],
      problem:
        "Sellers and client managers needed one system built around how they actually work, and one that the company's AI tools and agents could operate, instead of a generic CRM with AI bolted on.",
      built:
        "A CRM specified by Horn and built from scratch with AI coding agents; it began in September 2026 on an open-source base and was restarted in October as a platform of the company's own. Sales, client-management, prospecting, insights and admin apps, for several partners whose data never mixes. Every business action is available through the API and as an MCP tool, so AI agents can drive it within an explicit scope: the built-in reference lists 269 actions. Added since November: automation templates, lead import from a file with preview and history, an order-workflow editor per company with drafts and versions, a history tab on every lead, client and order, and an e-mail window that sends through the support copilot, where an AI assistant may draft but never send.",
      result:
        "Designed for 100+ users and not yet in production. Its last full check passed 1,688 unit tests, 1,954 database tests and 29 browser scenarios. In December it read the company's real conversation-intelligence service for the first time, on a test environment; telephony and sign-in are still tested against stand-in services.",
    },
    {
      id: "toolbox",
      name: "horn-dev",
      kind: "Claude Code plugin",
      status: "Public on GitHub · in use",
      stack: ["Claude Code", "Vitest", "Playwright", "GitHub Actions"],
      problem:
        "Every project with a coding agent started from zero: which checks to run, how big a change is, what counts as proof.",
      built:
        "A plugin with one entry point that classifies the request (implement, fix, analyse, review, verify), sizes the work and picks the checks from what was touched; nine specialised commands; explicit approval before anything runs; verification reports tied to a fingerprint of the exact code they checked.",
      result:
        "Installed once and shared by all his projects, each keeping only its own configuration, status and reports. Public on GitHub, with its own tests and CI.",
    },
    {
      id: "vault",
      name: "Obsidian working vault",
      kind: "Knowledge base for people and agents",
      status: "In use",
      stack: ["Obsidian", "Claude Code", "Codex"],
      summary:
        "Every project, decision, stack note and lesson in one vault, fed by the coding agents themselves through a sync skill and read by them before they touch a project — what was built, how and why, without moving the code out of its repositories.",
    },
    {
      id: "salesops",
      name: "Sales & ops tooling",
      kind: "Smaller internal tools",
      status: "Internal tools",
      stack: ["React / Vite", "Python", "WebMCP"],
      summary:
        "A quote calculator for sellers (60-service catalogue, tolerant search, WebMCP tools), a client-export filter in daily use with a QA report, and AI lead-enrichment workflows: deduplication, profiling, product matching, scoring.",
    },
  ],

  education: [
    "Self-taught in AI solution design and AI-assisted delivery — the projects are the proof of work.",
    "Architecture studies, ENSAG, Grenoble — 2013–2015.",
  ],
  languages: "French (native) · English (fluent)",
};
