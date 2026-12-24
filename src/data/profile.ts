export const introProfile = {
  fullName: "Muhammad Irfan",
  shortName: "Irfan",
  role: "Full-stack web developer",
  location: "Karachi, Pakistan",
  timezone: "Asia/Karachi",
  timezoneLabel: "KARACHI",
} as const;

interface AboutProfile {
  eyebrow: string;
  headline: string;
  headlineAccent: string;
  story: string;
  focusHeading: string;
  focus: { title: string; text: string; projects: string[] }[];
  pathHeading: string;
  path: { label: string; title: string; meta: string; period: string }[];
  stats: {
    projects: string;
    backendStacks: string;
    stripeFlows: string;
    backendStackNames: string[];
    paymentProvider: string;
  };
  openToWork: string;
  cardFocus: string;
  exploring: string;
  terminal: {
    fileName: string;
    prompt: string;
    command: string;
    keys: {
      name: string;
      role: string;
      location: string;
      stack: string;
      focus: string;
      exploring: string;
      status: string;
    };
    stackPriority: string[];
  };
  profileCardLabel: string;
  focusCardLabel: string;
  accessibility: {
    profileLinks: string;
    statistics: string;
    careerPath: string;
  };
  socialLabels: { github: string; linkedin: string; email: string };
  actions: { projects: string; email: string };
  photo?: string;
}

interface SiteProfile {
  title: string;
  resumeUrl?: string;
  links: { github: string; linkedin: string; email: string };
  about: AboutProfile;
}

export const siteProfile: SiteProfile = {
  title: "Full-Stack Developer",
  resumeUrl: "/Muhammad_Irfan_CV.pdf",
  links: {
    github: "https://github.com/irfansfdev",
    linkedin: "https://linkedin.com/in/muhammad-irfan99",
    email: "mailto:irfan.sfdev@gmail.com",
  },
  about: {
    eyebrow: "03 — About",
    headline: "I turn complicated workflows into simple web apps.",
    headlineAccent: "simple web apps",
    story:
      "I'm a computer science graduate from Karachi. I build full-stack web apps with Next.js, Supabase, Django and Laravel: marketplaces, booking systems and dashboards with several user roles that have to work together. Lately I've been exploring AI agents.",
    focusHeading: "What I focus on",
    focus: [
      {
        title: "Roles and permissions first",
        text: "Multi-role apps need rules before screens. I model who can see and change what, then build the interface around it.",
        projects: ["babulshops", "mediflow"],
      },
      {
        title: "Real-world flows",
        text: "Payments, seat holds, QR tickets and order tracking: features that have to work correctly when real users click.",
        projects: ["cinebook", "cartnest"],
      },
      {
        title: "End to end",
        text: "From the database schema to a deployed interface, using the stack that fits the job.",
        projects: ["chickbite"],
      },
    ],
    pathHeading: "Path",
    path: [
      {
        label: "Education",
        title: "BSc Computer Science",
        meta: "Iqra University",
        period: "Graduated Nov 2025",
      },
      {
        label: "Internship",
        title: "Intern / Trainee Software Engineer",
        meta: "IT services company, Karachi",
        period: "Jan - Mar 2026",
      },
      {
        label: "Now",
        title: "Building full-stack projects",
        meta: "Open to junior full-stack roles, Karachi or remote",
        period: "",
      },
    ],
    stats: {
      projects: "Projects",
      backendStacks: "Backend stacks",
      stripeFlows: "Stripe flows",
      backendStackNames: ["Supabase", "Django", "Laravel", "PHP"],
      paymentProvider: "Stripe",
    },
    openToWork: "Open to work",
    cardFocus: "multi-role web apps",
    exploring: "AI agents",
    terminal: {
      fileName: "profile.json",
      prompt: "~ %",
      command: "whoami",
      keys: {
        name: "name",
        role: "role",
        location: "location",
        stack: "stack",
        focus: "focus",
        exploring: "exploring",
        status: "status",
      },
      stackPriority: ["Next.js", "Supabase", "Django", "Laravel"],
    },
    profileCardLabel: "Profile",
    focusCardLabel: "Open project details for",
    accessibility: {
      profileLinks: "Profile links",
      statistics: "Profile statistics",
      careerPath: "Education and career path",
    },
    socialLabels: {
      github: "GitHub",
      linkedin: "LinkedIn",
      email: "Email",
    },
    actions: {
      projects: "View projects",
      email: "Email me",
    },
  },
} as const;
