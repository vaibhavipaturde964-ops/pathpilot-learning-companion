/* ==========================================================================
   PathPilot – Interactive Vanilla JavaScript Application
   100% client-side, deterministic rule-based logic with localStorage state.
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Storage Keys & Helpers
     ------------------------------------------------------------------------ */
  const STORAGE_KEYS = {
    theme: 'pathpilot_theme',
    milestones: 'pathpilot_milestones',
    quizResult: 'pathpilot_quiz_result',
    plannerTasks: 'pathpilot_planner_tasks',
    plannerInit: 'pathpilot_planner_initialized',
    savedProjects: 'pathpilot_saved_projects',
    savedResources: 'pathpilot_saved_resources',
    completedLessons: 'pathpilot_completed_lessons',
    lessonQuizAnswers: 'pathpilot_lesson_quiz_answers'
  };

  function safeReadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function safeWriteJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      // Ignore storage quota or privacy-mode restrictions gracefully.
    }
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uid() {
    return 't_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  /* ------------------------------------------------------------------------
     SVG Icon Library (Crisp 2px stroke icons)
     ------------------------------------------------------------------------ */
  const ICONS = {
    'ai-ml':
      '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/></svg>',
    'web-dev':
      '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/><line x1="14" y1="4" x2="10" y2="20"/></svg>',
    'data-science':
      '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/></svg>',
    'ui-ux':
      '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/><circle cx="11" cy="11" r="2"/></svg>',
    cybersecurity:
      '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>',
    check:
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
    plus:
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    edit:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    trash:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6m5 0V4h4v2"/></svg>',
    bookmark:
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
    external:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>'
  };

  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const DAY_NAMES = {
    Mon: 'Monday',
    Tue: 'Tuesday',
    Wed: 'Wednesday',
    Thu: 'Thursday',
    Fri: 'Friday',
    Sat: 'Saturday',
    Sun: 'Sunday'
  };

  /* ------------------------------------------------------------------------
     1. Learning Paths Data Bank (5 Complete Roadmaps)
     ------------------------------------------------------------------------ */
  const PATHS = [
    {
      id: 'ai-ml',
      name: 'AI & ML',
      shortName: 'AI & ML',
      accentClass: 'accent-ai',
      stage: 'Foundations → Applied',
      summary: 'Learn how machines find patterns, evaluate predictions, and power intelligent applications using Python and modern ML libraries.',
      highlights: [
        'Python programming & math intuition',
        'Supervised & unsupervised modeling',
        'Neural networks & evaluation metrics'
      ],
      tools: ['Python', 'NumPy', 'scikit-learn', 'PyTorch', 'Jupyter'],
      starterProject: 'Spam Classifier Notebook',
      previewBars: [60, 45, 75, 40, 80, 90, 35],
      quizSummary: 'You gravitate toward algorithmic thinking, experimentation, and training systems that learn patterns from data.',
      phases: [
        {
          title: 'Phase 1: Foundations',
          items: [
            'Write clean Python scripts, functions, and list comprehensions',
            'Review linear algebra basics: vectors, matrices, and dot products',
            'Understand probability, mean/variance, and distributions',
            'Work comfortably inside Jupyter Notebooks with NumPy & Pandas'
          ]
        },
        {
          title: 'Phase 2: Core Machine Learning',
          items: [
            'Split train/validation/test sets and prevent data leakage',
            'Implement regression, logistic regression, and decision trees',
            'Compare precision, recall, F1-score, and confusion matrices',
            'Apply feature scaling, encoding, and cross-validation'
          ]
        },
        {
          title: 'Phase 3: Applied AI & Deep Learning',
          items: [
            'Train a basic neural network using PyTorch tensors & autograd',
            'Explore NLP text classification or image classification baselines',
            'Document experiments clearly with reproducible notebooks'
          ]
        }
      ],
      sampleWeek: [
        { day: 'Mon', dayNumber: 1, lessonId: 'sm-ai-1', title: 'How ML works: data, features & labels', duration: 60, priority: 'Core', note: 'Practice identifying features (X) vs labels (y).' },
        { day: 'Tue', dayNumber: 2, lessonId: 'sm-ai-1', title: 'Refresh train/test split & probability intuition', duration: 45, priority: 'Review', note: 'Write down 3 real-world supervised examples.' },
        { day: 'Thu', dayNumber: 3, lessonId: 'sm-ai-2', title: 'Evaluate classifiers beyond accuracy', duration: 90, priority: 'Core', note: 'Inspect confusion matrix, precision, recall & F1.' },
        { day: 'Sat', dayNumber: 4, lessonId: 'sm-ai-3', title: 'Mini-lab: Spot overfitting vs underfitting', duration: 120, priority: 'Project', note: 'Compare decision tree depths on train vs validation.' },
        { day: 'Sun', dayNumber: 5, lessonId: 'sm-ai-2', title: 'Document model errors & evaluation notes', duration: 45, priority: 'Review', note: 'Summarize precision/recall trade-offs clearly.' }
      ]
    },
    {
      id: 'web-dev',
      name: 'Web Development',
      shortName: 'Web Dev',
      accentClass: 'accent-web',
      stage: 'Foundations → Full-Stack',
      summary: 'Design, build, and ship responsive, accessible websites and interactive web applications from semantic HTML to APIs.',
      highlights: [
        'Semantic HTML5 & responsive CSS layouts',
        'Modern JavaScript, DOM & async flows',
        'Accessibility, Git & deployment habits'
      ],
      tools: ['HTML5', 'CSS3', 'JavaScript', 'Git', 'REST APIs'],
      starterProject: 'Responsive Habit Tracker App',
      previewBars: [70, 55, 65, 80, 50, 95, 30],
      quizSummary: 'You enjoy turning ideas into interactive products people can open, click, and use immediately in the browser.',
      phases: [
        {
          title: 'Phase 1: Web Foundations',
          items: [
            'Author semantic HTML5 landmarks, forms, and accessible labels',
            'Master Flexbox, CSS Grid, custom properties, and media queries',
            'Learn Git basics: branching, commits, and pull requests'
          ]
        },
        {
          title: 'Phase 2: Interactive JavaScript',
          items: [
            'Manipulate the DOM safely with event delegation and state',
            'Use ES6+ arrays, destructuring, modules, and closures',
            'Fetch data cleanly with async/await and handle error states',
            'Persist client state in localStorage with defensive parsing'
          ]
        },
        {
          title: 'Phase 3: Production Craft',
          items: [
            'Audit keyboard navigation, focus states, and color contrast',
            'Optimize images, layout shifts, and responsive breakpoints',
            'Deploy portfolio projects with crisp README documentation'
          ]
        }
      ],
      sampleWeek: [
        { day: 'Mon', dayNumber: 1, lessonId: 'sm-web-1', title: 'Day 1: Semantic HTML5 & accessible labels', duration: 60, priority: 'Core', note: 'Use landmarks, headings, and linked form labels.' },
        { day: 'Tue', dayNumber: 2, lessonId: 'sm-web-2', title: 'Day 2: CSS layout fundamentals (Flexbox)', duration: 60, priority: 'Core', note: 'Align navbars, icons, and toolbars with Flexbox.' },
        { day: 'Wed', dayNumber: 3, lessonId: 'sm-web-2', title: 'Day 3: Responsive card layouts with CSS Grid', duration: 45, priority: 'Review', note: 'Test at 375px, 768px, and 1280px breakpoints.' },
        { day: 'Fri', dayNumber: 4, lessonId: 'sm-web-3', title: 'Day 4: JavaScript DOM events & safe updates', duration: 60, priority: 'Core', note: 'Practice addEventListener and event delegation.' },
        { day: 'Sat', dayNumber: 5, lessonId: 'sm-web-3', title: 'Day 5: Mini project — interactive list', duration: 120, priority: 'Project', note: 'Combine semantic HTML, Grid/Flex, and JS safely.' }
      ]
    },
    {
      id: 'data-science',
      name: 'Data Science',
      shortName: 'Data Science',
      accentClass: 'accent-data',
      stage: 'Foundations → Insights',
      summary: 'Clean messy datasets, query relational databases, run statistical tests, and communicate findings through clear visual stories.',
      highlights: [
        'SQL querying & exploratory analysis',
        'Data cleaning with Pandas & visualization',
        'Statistical thinking & executive storytelling'
      ],
      tools: ['Python', 'SQL', 'Pandas', 'Seaborn', 'Tableau/Looker'],
      starterProject: 'City Transit Delay Explorer',
      previewBars: [55, 70, 50, 65, 60, 85, 40],
      quizSummary: 'You like uncovering meaningful patterns inside messy real-world records and explaining what the numbers actually show.',
      phases: [
        {
          title: 'Phase 1: Data Foundations',
          items: [
            'Write SQL SELECT, JOIN, GROUP BY, and window queries',
            'Load, filter, merge, and aggregate tables with Pandas',
            'Handle missing values, duplicates, and inconsistent types'
          ]
        },
        {
          title: 'Phase 2: Analysis & Statistics',
          items: [
            'Summarize distributions, medians, outliers, and correlations',
            'Understand confidence intervals and hypothesis testing basics',
            'Design clear bar, line, scatter, and box plots with Seaborn'
          ]
        },
        {
          title: 'Phase 3: Insight Storytelling',
          items: [
            'Build an interactive exploratory notebook or dashboard',
            'Separate correlation from causation in written conclusions',
            'Present actionable recommendations concisely for non-technical readers'
          ]
        }
      ],
      sampleWeek: [
        { day: 'Mon', dayNumber: 1, lessonId: 'sm-ds-2', title: 'Practice SQL JOIN and GROUP BY exercises', duration: 60, priority: 'Core', note: 'Solve 8 query prompts using WHERE & HAVING.' },
        { day: 'Wed', dayNumber: 2, lessonId: 'sm-ds-1', title: 'Clean missing values on a sample CSV in Pandas', duration: 75, priority: 'Core', note: 'Log every cleaning & type-conversion step.' },
        { day: 'Thu', dayNumber: 3, lessonId: 'sm-ds-3', title: 'Create 3 clear exploratory charts in Seaborn', duration: 60, priority: 'Review', note: 'Keep zero baselines and clear unit labels.' },
        { day: 'Sat', dayNumber: 4, lessonId: 'sm-ds-3', title: 'Exploratory analysis case study write-up', duration: 120, priority: 'Project', note: 'Pair medians with histograms & key takeaways.' }
      ]
    },
    {
      id: 'ui-ux',
      name: 'UI/UX',
      shortName: 'UI/UX',
      accentClass: 'accent-ux',
      stage: 'Foundations → Systems',
      summary: 'Research user needs, map intuitive flows, craft accessible interfaces, and validate prototypes with structured feedback.',
      highlights: [
        'User research, flows & wireframing',
        'Visual hierarchy, typography & spacing',
        'Figma components & usability testing'
      ],
      tools: ['Figma', 'Auto Layout', 'Prototyping', 'WCAG', 'Miro'],
      starterProject: 'Study App Onboarding Redesign',
      previewBars: [50, 80, 45, 70, 65, 75, 45],
      quizSummary: 'You notice friction where others shrug and love crafting clear, thoughtful interfaces grounded in human empathy.',
      phases: [
        {
          title: 'Phase 1: UX Foundations',
          items: [
            'Write clear problem statements and lightweight user personas',
            'Map end-to-end user flows and information architecture',
            'Sketch low-fidelity wireframes before jumping to visual polish'
          ]
        },
        {
          title: 'Phase 2: UI Craft & Systems',
          items: [
            'Establish type scale, spacing rhythm, and accessible contrast',
            'Build reusable Figma components with Auto Layout & variants',
            'Apply core usability laws: hierarchy, proximity, and feedback'
          ]
        },
        {
          title: 'Phase 3: Testing & Case Studies',
          items: [
            'Wire clickable prototypes for a realistic task scenario',
            'Run a 5-minute moderated usability walkthrough & note friction',
            'Structure a portfolio case study around decisions and trade-offs'
          ]
        }
      ],
      sampleWeek: [
        { day: 'Mon', dayNumber: 1, lessonId: 'sm-ux-2', title: 'Audit a familiar app flow for friction points', duration: 45, priority: 'Review', note: 'Note 5 flow improvements and empty-state gaps.' },
        { day: 'Tue', dayNumber: 2, lessonId: 'sm-ux-2', title: 'Sketch low-fidelity wireframes for a mobile flow', duration: 60, priority: 'Core', note: 'Keep it grayscale—focus on structure first.' },
        { day: 'Thu', dayNumber: 3, lessonId: 'sm-ux-1', title: 'Build hierarchy, typography & 8px spacing in Figma', duration: 90, priority: 'Core', note: 'Apply type scale and Law of Proximity.' },
        { day: 'Sat', dayNumber: 4, lessonId: 'sm-ux-3', title: 'Verify WCAG color contrast & focus states', duration: 90, priority: 'Project', note: 'Pair colors with icons/labels and 4.5:1 contrast.' }
      ]
    },
    {
      id: 'cybersecurity',
      name: 'Cybersecurity',
      shortName: 'Cybersecurity',
      accentClass: 'accent-cyber',
      stage: 'Foundations → Defense',
      summary: 'Understand networking, Linux systems, common web vulnerabilities, and practical defensive habits used to protect modern software.',
      highlights: [
        'Networking protocols & Linux command line',
        'OWASP Top 10 web security concepts',
        'Threat modeling & defensive hardening'
      ],
      tools: ['Linux', 'Wireshark', 'Nmap', 'OWASP', 'Burp Suite'],
      starterProject: 'Web Security Checklist Lab',
      previewBars: [65, 50, 75, 55, 65, 90, 35],
      quizSummary: 'You think like a careful detective—spotting weak links, understanding how systems break, and making them resilient.',
      phases: [
        {
          title: 'Phase 1: Systems & Networking',
          items: [
            'Navigate the Linux filesystem, permissions, and shell commands',
            'Understand IP addressing, DNS, HTTP/HTTPS, TCP/UDP, and ports',
            'Inspect sample packets safely to see how requests travel'
          ]
        },
        {
          title: 'Phase 2: Web & Application Security',
          items: [
            'Study OWASP Top 10 risks: XSS, SQLi, broken access control, CSRF',
            'Practice recognizing auth flaws, weak headers, and secrets leaks',
            'Learn password hashing, MFA, and least-privilege principles'
          ]
        },
        {
          title: 'Phase 3: Practical Defense Labs',
          items: [
            'Complete beginner-friendly legal labs on PortSwigger or OverTheWire',
            'Write clear vulnerability remediation notes and severity summaries',
            'Build a basic threat model for a small personal web app'
          ]
        }
      ],
      sampleWeek: [
        { day: 'Mon', dayNumber: 1, lessonId: 'sm-sec-1', title: 'Networking basics: DNS, HTTP/HTTPS & ports', duration: 60, priority: 'Core', note: 'Trace port 80, 443, 22, and 53 roles.' },
        { day: 'Wed', dayNumber: 2, lessonId: 'sm-sec-1', title: 'Inspect HTTPS headers & TLS response flow', duration: 45, priority: 'Review', note: 'Check headers safely in browser DevTools.' },
        { day: 'Thu', dayNumber: 3, lessonId: 'sm-sec-2', title: 'Password hashing, salting & MFA hygiene', duration: 60, priority: 'Core', note: 'Compare hashing vs encryption and salted digests.' },
        { day: 'Fri', dayNumber: 4, lessonId: 'sm-sec-3', title: 'Study XSS and SQL Injection defenses (OWASP)', duration: 60, priority: 'Core', note: 'Write down escaping & parameterized query rules.' },
        { day: 'Sat', dayNumber: 5, lessonId: 'sm-sec-3', title: 'Complete beginner web security labs safely', duration: 120, priority: 'Project', note: 'Log root cause and exact fix for each issue.' }
      ]
    }
  ];

  const PATH_MAP = Object.fromEntries(PATHS.map((p) => [p.id, p]));

  /* ------------------------------------------------------------------------
     2. Career Discovery Quiz (6 Questions, Deterministic Weighted Scoring)
     ------------------------------------------------------------------------ */
  const QUIZ_QUESTIONS = [
    {
      id: 'q1',
      question: 'When you start a new project, what excites you most?',
      hint: 'Pick the activity that feels most energizing—not what sounds hardest.',
      options: [
        { label: 'Building interactive screens & apps', desc: 'Seeing features work live in a browser right away', scores: { 'web-dev': 3, 'ui-ux': 2 } },
        { label: 'Uncovering insights inside data', desc: 'Spotting trends, patterns, and surprising answers', scores: { 'data-science': 3, 'ai-ml': 2 } },
        { label: 'Training smart predictive models', desc: 'Teaching code to classify, rank, or forecast', scores: { 'ai-ml': 3, 'data-science': 1 } },
        { label: 'Finding flaws & securing systems', desc: 'Testing edge cases, networks, and protections', scores: { cybersecurity: 3, 'web-dev': 1 } }
      ]
    },
    {
      id: 'q2',
      question: 'Which deliverable would you feel proudest sharing in a portfolio?',
      hint: 'Think about what you would enjoy presenting to a mentor or interviewer.',
      options: [
        { label: 'A polished interactive web app', desc: 'Responsive layouts, clean code, and smooth UX', scores: { 'web-dev': 3, 'ui-ux': 1 } },
        { label: 'A crisp UX case study & prototype', desc: 'User flows, wireframes, and tested design decisions', scores: { 'ui-ux': 3, 'web-dev': 1 } },
        { label: 'An analytical story or dashboard', desc: 'Clean datasets, SQL queries, and clear visual takeaways', scores: { 'data-science': 3, 'ai-ml': 1 } },
        { label: 'A security lab report or ML benchmark', desc: 'Technical write-up comparing experiments or fixes', scores: { cybersecurity: 2, 'ai-ml': 2 } }
      ]
    },
    {
      id: 'q3',
      question: 'How do you feel about math, probability, and statistics?',
      hint: 'Be honest—every path uses a different balance of math and creativity.',
      options: [
        { label: 'I enjoy math & algorithmic logic', desc: 'Matrices, probability, and metrics sound fun', scores: { 'ai-ml': 3, 'data-science': 2 } },
        { label: 'Practical stats & charts are great', desc: 'I prefer averages, trends, and interpreting results', scores: { 'data-science': 3, 'ai-ml': 1 } },
        { label: 'I prefer logic without heavy math', desc: 'Structured rules, code, or system architecture', scores: { 'web-dev': 2, cybersecurity: 3 } },
        { label: 'I lean toward visual & human thinking', desc: 'Layout, empathy, readability, and user behavior', scores: { 'ui-ux': 3, 'web-dev': 1 } }
      ]
    },
    {
      id: 'q4',
      question: 'Which toolset sounds most interesting to explore first?',
      hint: 'Choose the workspace where you can imagine spending a focused Saturday.',
      options: [
        { label: 'Figma, color grids & wireframes', desc: 'Crafting component systems and clickable prototypes', scores: { 'ui-ux': 3, 'web-dev': 1 } },
        { label: 'VS Code, HTML/CSS & JavaScript', desc: 'Building layouts, state, and responsive web UIs', scores: { 'web-dev': 3, 'ui-ux': 1 } },
        { label: 'Jupyter, Python & SQL tables', desc: 'Analyzing CSVs, plotting trends, training models', scores: { 'data-science': 2, 'ai-ml': 3 } },
        { label: 'Linux terminal & network tools', desc: 'Inspecting packets, permissions, and OWASP labs', scores: { cybersecurity: 3, 'web-dev': 1 } }
      ]
    },
    {
      id: 'q5',
      question: 'A product is broken. What is your first instinct?',
      hint: 'Your troubleshooting reflex reveals a lot about your best-fit track.',
      options: [
        { label: 'Check the layout & user journey', desc: 'Is the button confusing, hidden, or inconsistent?', scores: { 'ui-ux': 3, 'web-dev': 1 } },
        { label: 'Inspect the code & browser console', desc: 'Trace the event handler, DOM state, or API call', scores: { 'web-dev': 3, cybersecurity: 1 } },
        { label: 'Audit the data & assumptions', desc: 'Are outliers, missing fields, or bias skewing results?', scores: { 'data-science': 3, 'ai-ml': 2 } },
        { label: 'Test boundaries & security gaps', desc: 'Could bad input or misconfiguration cause failure?', scores: { cybersecurity: 3, 'ai-ml': 1 } }
      ]
    },
    {
      id: 'q6',
      question: 'What kind of impact motivates you long term?',
      hint: 'Imagine your ideal role a few years after graduation or switching tracks.',
      options: [
        { label: 'Automating complex tasks intelligently', desc: 'Building adaptive models and helpful AI features', scores: { 'ai-ml': 3, 'data-science': 1 } },
        { label: 'Shipping fast, reliable web experiences', desc: 'Turning product specs into accessible software', scores: { 'web-dev': 3, 'ui-ux': 1 } },
        { label: 'Making products effortless to use', desc: 'Reducing friction and advocating for real users', scores: { 'ui-ux': 3, 'data-science': 1 } },
        { label: 'Protecting users, systems & privacy', desc: 'Defending infrastructure and spotting threats early', scores: { cybersecurity: 3, 'data-science': 1 } }
      ]
    }
  ];

  /* ------------------------------------------------------------------------
     3. Project Idea Generator Bank (30 Ideas — 6 per Learning Path)
     ------------------------------------------------------------------------ */
  const PROJECTS = [
    // AI & ML (6)
    {
      id: 'p-ai-1',
      path: 'ai-ml',
      level: 'Beginner',
      scope: 'Weekend',
      title: 'Email & SMS Spam Classifier',
      summary: 'Train a baseline text classifier using public SMS spam datasets to compare how simple ML models separate legitimate messages from spam.',
      features: [
        'Text cleaning pipeline (lowercasing, punctuation, stopwords)',
        'TF-IDF vectorization compared against Bag of Words',
        'Evaluation dashboard printing precision, recall, and confusion matrix',
        'Interactive CLI prompt to test custom sample messages'
      ],
      stack: ['Python', 'scikit-learn', 'Pandas', 'Jupyter'],
      outcome: 'Teaches end-to-end supervised text classification and why accuracy alone can mislead on imbalanced datasets.',
      stretch: 'Inspect the top 15 most predictive words for spam and explain false positives.'
    },
    {
      id: 'p-ai-2',
      path: 'ai-ml',
      level: 'Beginner',
      scope: '1–2 Weeks',
      title: 'Student Study Score Regression Lab',
      summary: 'Predict practice exam scores from study habits and compare linear regression against decision trees with clear error diagnostics.',
      features: [
        'Exploratory plots showing correlations and outliers',
        'Clean train/test split with feature scaling pipeline',
        'Side-by-side MAE and RMSE comparison table',
        'Residual plot highlighting where predictions miss most'
      ],
      stack: ['Python', 'NumPy', 'scikit-learn', 'Matplotlib'],
      outcome: 'Builds intuition for overfitting, baseline benchmarking, and interpreting regression errors.',
      stretch: 'Add k-fold cross-validation and document feature importance clearly.'
    },
    {
      id: 'p-ai-3',
      path: 'ai-ml',
      level: 'Intermediate',
      scope: '1–2 Weeks',
      title: 'Movie & Book Content Recommender',
      summary: 'Build a transparent content-based recommendation system using genre tags, descriptions, and cosine similarity without black-box APIs.',
      features: [
        'Metadata parser combining genres, keywords, and summaries',
        'Cosine similarity ranking returning top 5 matching titles',
        'Short explanation showing shared keywords for each match',
        'Simple web or notebook interface for interactive search'
      ],
      stack: ['Python', 'scikit-learn', 'Pandas', 'Streamlit'],
      outcome: 'Strengthens vector similarity intuition and how real recommendation engines handle cold-start items.',
      stretch: 'Add a genre diversity toggle so results are not overly repetitive.'
    },
    {
      id: 'p-ai-4',
      path: 'ai-ml',
      level: 'Intermediate',
      scope: 'Capstone',
      title: 'Handwritten Digit & Sketch Recognizer',
      summary: 'Train a compact convolutional neural network on grayscale digits and inspect misclassified examples to diagnose model weaknesses.',
      features: [
        'Modular PyTorch Dataset, DataLoader, and training loop',
        'Validation loss and accuracy curves per epoch',
        'Gallery plotting top misclassified samples with confidence scores',
        'Saved model checkpoint with single-image inference script'
      ],
      stack: ['Python', 'PyTorch', 'Torchvision', 'Matplotlib'],
      outcome: 'Demystifies CNN architectures, learning rates, batching, and error-driven iteration.',
      stretch: 'Experiment with data augmentation (small rotations/shifts) and compare results.'
    },
    {
      id: 'p-ai-5',
      path: 'ai-ml',
      level: 'Advanced',
      scope: 'Capstone',
      title: 'Document Semantic Search Engine',
      summary: 'Index a folder of local Markdown study notes using open-source sentence embeddings so users can query concepts by meaning instead of exact keywords.',
      features: [
        'Chunking utility preserving heading context per note',
        'Local embedding generation & cosine similarity index',
        'Hybrid keyword + semantic scoring comparison mode',
        'Evaluation test set measuring top-3 retrieval hits'
      ],
      stack: ['Python', 'Sentence-Transformers', 'FAISS', 'FastAPI'],
      outcome: 'Teaches modern retrieval pipelines, chunk sizing trade-offs, and retrieval evaluation.',
      stretch: 'Highlight the exact matching passage snippet and source filename in results.'
    },
    {
      id: 'p-ai-6',
      path: 'ai-ml',
      level: 'Advanced',
      scope: '1–2 Weeks',
      title: 'Imbalanced Fraud Detection Benchmark',
      summary: 'Compare sampling strategies and threshold tuning on a heavily imbalanced tabular dataset where naive models hide behind high accuracy.',
      features: [
        'PR-AUC and ROC-AUC evaluation harness',
        'Comparison of class weights vs oversampling baselines',
        'Interactive decision-threshold slider report showing false alarms',
        'Model card documenting assumptions and limitations'
      ],
      stack: ['Python', 'scikit-learn', 'XGBoost', 'Jupyter'],
      outcome: 'Builds real-world judgment around cost-sensitive thresholds and honest model reporting.',
      stretch: 'Add SHAP summary plots explaining individual high-risk predictions.'
    },

    // Web Development (6)
    {
      id: 'p-web-1',
      path: 'web-dev',
      level: 'Beginner',
      scope: 'Weekend',
      title: 'Pomodoro Focus Timer & Session Log',
      summary: 'Craft a clean, keyboard-friendly focus timer with customizable study/break intervals and a persisted daily session log.',
      features: [
        'Start, pause, reset, and mode switching (Focus / Short / Long Break)',
        'Editable interval durations with inline validation',
        'Visual progress ring built with pure CSS or SVG',
        'Completed session history saved in localStorage'
      ],
      stack: ['HTML5', 'CSS3', 'Vanilla JS', 'localStorage'],
      outcome: 'Practices timers, state synchronization, SVG progress strokes, and accessible status updates.',
      stretch: 'Add optional browser title countdown and subtle Web Audio completion chime.'
    },
    {
      id: 'p-web-2',
      path: 'web-dev',
      level: 'Beginner',
      scope: '1–2 Weeks',
      title: 'Personal Expense & Budget Tracker',
      summary: 'Build a responsive client-side tracker to log daily expenses, filter by category, and visualize monthly spending splits.',
      features: [
        'Add, edit, and delete entries with input validation',
        'Category filter pills and month selector',
        'Live net balance, income, and expense summary cards',
        'CSV export generated directly in the browser'
      ],
      stack: ['HTML5', 'CSS Grid', 'Vanilla JS', 'SVG Charts'],
      outcome: 'Reinforces CRUD state management, array reductions, number formatting, and responsive tables.',
      stretch: 'Include a Light/Dark theme switch and monthly budget alert threshold.'
    },
    {
      id: 'p-web-3',
      path: 'web-dev',
      level: 'Intermediate',
      scope: '1–2 Weeks',
      title: 'Kanban Task Board With Drag & Drop',
      summary: 'Create a three-column project board supporting drag-and-drop reordering, priority tags, live search, and local persistence.',
      features: [
        'Todo, In Progress, and Done columns with task counters',
        'HTML5 drag-and-drop plus accessible keyboard move controls',
        'Modal editor for descriptions, due dates, and labels',
        'Instant search filtering across titles and tags'
      ],
      stack: ['HTML5', 'CSS3', 'JavaScript', 'Drag & Drop API'],
      outcome: 'Develops robust client-side state updates, accessible alternatives to drag interactions, and clean DOM rendering.',
      stretch: 'Add an undo toast whenever a task is deleted or moved.'
    },
    {
      id: 'p-web-4',
      path: 'web-dev',
      level: 'Intermediate',
      scope: 'Weekend',
      title: 'Markdown Notes Workspace With Live Preview',
      summary: 'Build a split-pane note editor where students write lightweight Markdown on the left and see sanitized formatted output on the right.',
      features: [
        'Split editor/preview toggle that adapts smoothly on mobile',
        'Safe parser supporting headings, lists, code blocks, and links',
        'Folder/tag sidebar with quick search',
        'Download current note as a `.md` file'
      ],
      stack: ['HTML5', 'CSS3', 'ES6 Modules', 'Blob API'],
      outcome: 'Sharpens string parsing, XSS sanitization habits, and layout ergonomics.',
      stretch: 'Persist cursor/scroll sync and add keyboard shortcuts for bold and code.'
    },
    {
      id: 'p-web-5',
      path: 'web-dev',
      level: 'Advanced',
      scope: 'Capstone',
      title: 'Accessible Recipe & Meal Planner App',
      summary: 'Develop a multi-view SPA-style app using client-side routing to browse recipes, adjust serving sizes dynamically, and build grocery lists.',
      features: [
        'Dynamic serving-size calculator scaling ingredient fractions',
        'Weekly meal calendar merging duplicate grocery items automatically',
        'Faceted filtering by prep time, diet tag, and pantry ingredients',
        'Full keyboard navigation and Lighthouse accessibility audit'
      ],
      stack: ['HTML5', 'CSS3', 'JavaScript', 'History/Hash Router'],
      outcome: 'Demonstrates clean modular architecture, data normalization, and accessibility polish.',
      stretch: 'Add print-ready recipe cards and offline caching with a service worker.'
    },
    {
      id: 'p-web-6',
      path: 'web-dev',
      level: 'Advanced',
      scope: 'Capstone',
      title: 'Interactive Algorithm Visualizer',
      summary: 'Animate sorting and pathfinding algorithms step-by-step with play/pause, speed controls, and side-by-side comparison metrics.',
      features: [
        'Step-by-step animations for Bubble, Merge, Quick Sort & BFS/A*',
        'Adjustable array size, grid obstacles, and playback speed',
        'Live comparison and swap counters tied directly to execution',
        'Short pseudocode panel highlighting the active line'
      ],
      stack: ['HTML5', 'CSS3', 'JavaScript', 'Canvas/DOM'],
      outcome: 'Unites CS fundamentals with async animation control and high-clarity educational UI.',
      stretch: 'Support custom seeded arrays so users can replay identical test runs.'
    },

    // Data Science (6)
    {
      id: 'p-ds-1',
      path: 'data-science',
      level: 'Beginner',
      scope: 'Weekend',
      title: 'Personal Reading & Media Log EDA',
      summary: 'Analyze a CSV of books or movies watched over a year to uncover genre habits, monthly pacing, and rating distributions.',
      features: [
        'Data cleaning step normalizing dates, genres, and missing ratings',
        'Summary table highlighting medians, counts, and top categories',
        '3 clean visualizations with concise insight headlines',
        'One-page Markdown summary explaining key findings'
      ],
      stack: ['Python', 'Pandas', 'Seaborn', 'Jupyter'],
      outcome: 'Makes data cleaning and storytelling approachable using relatable data.',
      stretch: 'Compare average rating by release decade and note small-sample caveats.'
    },
    {
      id: 'p-ds-2',
      path: 'data-science',
      level: 'Beginner',
      scope: '1–2 Weeks',
      title: 'Public Library Circulation Trends Study',
      summary: 'Query an open municipal library dataset with SQL to discover seasonal borrowing peaks and branch-level demand.',
      features: [
        'SQL script creating summary tables using JOIN and GROUP BY',
        'Monthly trend line revealing seasonality spikes',
        'Category breakdown comparing print vs digital checkouts',
        'Brief memo suggesting practical staffing takeaways'
      ],
      stack: ['SQL', 'SQLite', 'Pandas', 'Matplotlib'],
      outcome: 'Connects foundational SQL querying directly to practical decision-making.',
      stretch: 'Add a year-over-year percentage change query using SQL window functions.'
    },
    {
      id: 'p-ds-3',
      path: 'data-science',
      level: 'Intermediate',
      scope: '1–2 Weeks',
      title: 'City Bike-Share Usage & Weather Analysis',
      summary: 'Merge hourly bike-share trip logs with weather observations to examine how rain, temperature, and commute hours shift ridership.',
      features: [
        'Timestamp parsing and weather table join pipeline',
        'Heatmap of rides by weekday vs hour of day',
        'Statistical comparison of sunny vs rainy trip durations',
        'Annotated charts calling out holidays and extreme events'
      ],
      stack: ['Python', 'Pandas', 'SciPy', 'Seaborn'],
      outcome: 'Builds skills in time-series grouping, joins, and hypothesis-testing hygiene.',
      stretch: 'Flag top 5 station imbalances suitable for rebalancing alerts.'
    },
    {
      id: 'p-ds-4',
      path: 'data-science',
      level: 'Intermediate',
      scope: 'Capstone',
      title: 'E-Commerce Cohort Retention Explorer',
      summary: 'Calculate monthly customer retention cohorts from anonymized order records to show repeat-purchase behavior cleanly.',
      features: [
        'Order deduplication and cohort month assignment in SQL/Pandas',
        'Triangle retention heatmap color-coded for quick scanning',
        'Average order value comparison across first-purchase channels',
        'Caveat notes on observation windows and churn definitions'
      ],
      stack: ['SQL', 'Python', 'Pandas', 'Plotly'],
      outcome: 'Covers one of the most practical business analytics patterns used across SaaS and retail.',
      stretch: 'Add RFM (Recency, Frequency, Monetary) segment summaries.'
    },
    {
      id: 'p-ds-5',
      path: 'data-science',
      level: 'Advanced',
      scope: 'Capstone',
      title: 'Open Energy Grid Demand Dashboard',
      summary: 'Ingest open regional electricity demand records, detect unusual load spikes, and publish an interactive comparative dashboard.',
      features: [
        'Reproducible ETL script handling timezone alignment and gaps',
        'Rolling averages & z-score anomaly annotations',
        'Renewable vs fossil share stacked area comparison',
        'Documentation detailing data licensing and quality limits'
      ],
      stack: ['Python', 'Pandas', 'Plotly', 'Streamlit'],
      outcome: 'Showcases end-to-end analytical engineering, time-series hygiene, and public communication.',
      stretch: 'Include a simple seasonal naive baseline forecast for next-day demand.'
    },
    {
      id: 'p-ds-6',
      path: 'data-science',
      level: 'Advanced',
      scope: '1–2 Weeks',
      title: 'A/B Test Simulation & Power Workbench',
      summary: 'Create an interactive statistical notebook demonstrating sample-size calculation, peeking pitfalls, and false-positive rates.',
      features: [
        'Monte Carlo simulation comparing valid vs stopped-early tests',
        'Confidence interval visualizer across repeated trials',
        'Adjustable baseline rate, effect size, and power inputs',
        'Plain-English guide summarizing common testing mistakes'
      ],
      stack: ['Python', 'NumPy', 'SciPy', 'Streamlit'],
      outcome: 'Deepens statistical intuition far beyond memorizing p-value rules.',
      stretch: 'Add a sequential-testing correction comparison mode.'
    },

    // UI/UX (6)
    {
      id: 'p-ux-1',
      path: 'ui-ux',
      level: 'Beginner',
      scope: 'Weekend',
      title: 'Transit Pass App Flow Teardown & Redesign',
      summary: 'Audit a confusing ticket-purchase flow and craft three cleaner, more accessible screens explaining every hierarchy decision.',
      features: [
        'Annotated before/after critique spotting 5 friction points',
        'Low-fidelity wireframe sketch focusing on thumb reach',
        'High-fidelity mobile redesign with clear visual hierarchy',
        'Contrast-checked typography and button states'
      ],
      stack: ['Figma', 'WCAG Contrast', 'Wireframing'],
      outcome: 'Builds analytical critique skills and justifies design choices beyond aesthetics.',
      stretch: 'Prototype the confirmation state with an offline QR-code pass layout.'
    },
    {
      id: 'p-ux-2',
      path: 'ui-ux',
      level: 'Beginner',
      scope: '1–2 Weeks',
      title: 'Accessible Form Component Micro-Kit',
      summary: 'Design a cohesive library of inputs, dropdowns, checkboxes, and validation banners covering every real interaction state.',
      features: [
        'Default, hover, focus, filled, disabled, and error variants',
        'Consistent 4px/8px spacing tokens and label placement rules',
        'Clear helper-text & error-recovery guidelines',
        'Responsive desktop and mobile field specs'
      ],
      stack: ['Figma', 'Auto Layout', 'Design Tokens'],
      outcome: 'Teaches detail-oriented interface craft and how designers hand off usable specs to devs.',
      stretch: 'Include a matching Dark Mode token collection.'
    },
    {
      id: 'p-ux-3',
      path: 'ui-ux',
      level: 'Intermediate',
      scope: '1–2 Weeks',
      title: 'Campus Event Discovery Mobile Prototype',
      summary: 'Map the student journey from hearing about a club event to RSVPing, saving reminders, and finding the venue smoothly.',
      features: [
        'Lightweight personas and end-to-end user journey map',
        'Information architecture sorting filters cleanly',
        'Clickable Figma prototype covering browse → filter → RSVP',
        'Notes from 3 short peer usability walkthroughs'
      ],
      stack: ['Figma', 'Miro', 'Prototyping', 'Usability Notes'],
      outcome: 'Walks through the complete research → wireframe → prototype → iteration loop.',
      stretch: 'Design thoughtful empty states when no events match active filters.'
    },
    {
      id: 'p-ux-4',
      path: 'ui-ux',
      level: 'Intermediate',
      scope: 'Capstone',
      title: 'Beginner Study Dashboard Design System',
      summary: 'Create a mini SaaS design system tailored for EdTech learners, complete with reusable cards, navigation, badges, and empty states.',
      features: [
        'Color, typography, radius, and elevation documentation sheet',
        '15+ Auto Layout components with clean naming conventions',
        'Sample desktop & mobile dashboard screens assembled from tokens',
        'Light & Dark theme preview frames'
      ],
      stack: ['Figma Variables', 'Auto Layout', 'WCAG'],
      outcome: 'Demonstrates scalable systems thinking prized in product design internships.',
      stretch: 'Write short "Do / Don\'t" usage examples beside core components.'
    },
    {
      id: 'p-ux-5',
      path: 'ui-ux',
      level: 'Advanced',
      scope: 'Capstone',
      title: 'Multi-Step Checkout Accessibility Overhaul',
      summary: 'Re-architect a complex booking checkout into a forgiving, screen-reader-friendly progressive flow with clear error prevention.',
      features: [
        'Task-analysis chart minimizing cognitive load per step',
        'Keyboard focus order & ARIA landmark annotation layer',
        'Editable summary rail keeping pricing transparent throughout',
        'Before/after usability task checklist documenting trade-offs'
      ],
      stack: ['Figma', 'A11y Annotation Kit', 'Prototyping'],
      outcome: 'Highlights senior-level empathy, inclusive design rigor, and developer collaboration.',
      stretch: 'Prototype reduced-motion alternatives for step transitions.'
    },
    {
      id: 'p-ux-6',
      path: 'ui-ux',
      level: 'Advanced',
      scope: '1–2 Weeks',
      title: 'Data-Dense Analytics Table UX Spec',
      summary: 'Design an intuitive table experience for filtering, sorting, comparing, and bulk-editing large records without visual overload.',
      features: [
        'Column priority rules for desktop, tablet, and narrow mobile views',
        'Interactive filter drawer, saved view chips, and bulk action bar',
        'Clear loading skeletons, zero-result guidance, and inline edits',
        'Typography alignment rules for numeric vs textual columns'
      ],
      stack: ['Figma', 'Design Systems', 'UX Spec'],
      outcome: 'Builds rare confidence designing complex B2B/SaaS workflows cleanly.',
      stretch: 'Document keyboard shortcuts for power users moving across rows.'
    },

    // Cybersecurity (6)
    {
      id: 'p-sec-1',
      path: 'cybersecurity',
      level: 'Beginner',
      scope: 'Weekend',
      title: 'Password Strength & Breach-Hygiene Auditor',
      summary: 'Build an offline educational web tool explaining why length, unpredictability, and passphrases matter—never transmitting input anywhere.',
      features: [
        'Local entropy estimator displaying character pool & length feedback',
        'Checklist flagging repeated characters, years, and common patterns',
        'Random Diceware-style passphrase generator using crypto.getRandomValues',
        'Clear privacy banner explaining 100% offline processing'
      ],
      stack: ['HTML5', 'CSS3', 'JavaScript', 'Web Crypto API'],
      outcome: 'Combines practical security UX with cryptographically sound browser randomness.',
      stretch: 'Explain password manager & MFA basics via a compact interactive guide.'
    },
    {
      id: 'p-sec-2',
      path: 'cybersecurity',
      level: 'Beginner',
      scope: 'Weekend',
      title: 'HTTP Security Headers Checklist & Lab',
      summary: 'Inspect sample response headers from local demo sites and document what each protective header mitigates.',
      features: [
        'Annotated guide to CSP, HSTS, X-Content-Type-Options, Referrer-Policy',
        'Interactive parser pasting raw headers to flag missing basics',
        'Plain-English severity note & recommended safe baseline',
        'Zero external scanning—purely text-based educational analysis'
      ],
      stack: ['JavaScript', 'HTTP/TLS', 'OWASP Docs'],
      outcome: 'Turns abstract security headers into memorable, concrete browser defenses.',
      stretch: 'Include a sample Nginx/Netlify header snippet generator.'
    },
    {
      id: 'p-sec-3',
      path: 'cybersecurity',
      level: 'Intermediate',
      scope: '1–2 Weeks',
      title: 'OWASP Top 10 Remediation Write-Up Kit',
      summary: 'Complete legal beginner labs in PortSwigger Academy and compile a crisp engineer-focused report contrasting vulnerable vs fixed code.',
      features: [
        '5 documented lab walkthroughs (XSS, SQLi, IDOR, CSRF, Auth)',
        'Side-by-side vulnerable vs parameterized/escaped snippets',
        'Clear impact summary and reproduction steps inside sandbox',
        'Reusable Markdown checklist for code reviews'
      ],
      stack: ['OWASP', 'PortSwigger Labs', 'Markdown', 'Git'],
      outcome: 'Builds the clear technical writing and remediation mindset hiring teams value.',
      stretch: 'Add unit-test ideas that catch each flaw automatically in CI.'
    },
    {
      id: 'p-sec-4',
      path: 'cybersecurity',
      level: 'Intermediate',
      scope: '1–2 Weeks',
      title: 'Linux Log Analyzer & Brute-Force Detector',
      summary: 'Write a Python CLI script that parses sample SSH auth logs, summarizes failed login bursts, and flags suspicious IP patterns.',
      features: [
        'Regex parser extracting timestamps, users, statuses, and source IPs',
        'Sliding-window detector alerting on repeated failed attempts',
        'Clean terminal summary table and optional JSON report',
        'Synthetic sample log generator so anyone can test safely'
      ],
      stack: ['Python', 'Regex', 'Linux Logs', 'CLI'],
      outcome: 'Introduces blue-team log triage, alert thresholds, and noise-reduction thinking.',
      stretch: 'Allow configurable threshold flags and IP allow-listing.'
    },
    {
      id: 'p-sec-5',
      path: 'cybersecurity',
      level: 'Advanced',
      scope: 'Capstone',
      title: 'Threat Model & Security Review of a Demo App',
      summary: 'Pick an open-source sample web app and produce a structured STRIDE threat model, data-flow diagram, and prioritized hardening plan.',
      features: [
        'Architecture & trust-boundary diagram (auth, API, database, browser)',
        'STRIDE matrix identifying spoofing, tampering, and leakage risks',
        'Risk-ranked mitigation backlog with effort vs impact notes',
        'Executive summary written for non-security stakeholders'
      ],
      stack: ['STRIDE', 'Mermaid Diagrams', 'OWASP ASVS'],
      outcome: 'Moves from isolated bugs to holistic systems-level security architecture.',
      stretch: 'Propose concrete security regression tests for the top 5 threats.'
    },
    {
      id: 'p-sec-6',
      path: 'cybersecurity',
      level: 'Advanced',
      scope: 'Capstone',
      title: 'File Integrity Monitor (Hash Watchdog)',
      summary: 'Build a lightweight cross-platform utility that creates SHA-256 baseline manifests of a directory and reports unexpected edits or additions.',
      features: [
        'Baseline generator saving normalized paths & SHA-256 hashes',
        'Verification scan categorizing modified, added, and deleted files',
        'Ignore-pattern support (e.g., `.git`, temp files)',
        'Timestamped audit log output with clear exit codes'
      ],
      stack: ['Python', 'hashlib', 'JSON', 'CLI'],
      outcome: 'Applies cryptographic hashing and change-detection workflows used in incident response.',
      stretch: 'Add unit tests simulating accidental corruption and silent swaps.'
    }
  ];

  /* ------------------------------------------------------------------------
     4. Learning Resources Hub (25 Verified Free & Official Resources)
     ------------------------------------------------------------------------ */
  const RESOURCES = [
    // AI & ML
    { id: 'r-ai-1', path: 'ai-ml', type: 'Course', title: 'Google Machine Learning Crash Course', url: 'https://developers.google.com/machine-learning/crash-course', description: 'Self-paced interactive introduction covering core ML concepts, loss, generalization, and neural nets.' },
    { id: 'r-ai-2', path: 'ai-ml', type: 'Documentation', title: 'scikit-learn User Guide', url: 'https://scikit-learn.org/stable/user_guide.html', description: 'Official Python reference with clear mathematical intuition and runnable modeling examples.' },
    { id: 'r-ai-3', path: 'ai-ml', type: 'Course', title: 'PyTorch Official Tutorials', url: 'https://pytorch.org/tutorials/', description: 'Hands-on deep learning walkthroughs from basic tensors to vision and NLP pipelines.' },
    { id: 'r-ai-4', path: 'ai-ml', type: 'Course', title: 'Hugging Face NLP Course', url: 'https://huggingface.co/learn', description: 'Free practical courses on transformers, embeddings, fine-tuning, and open-source ML workflows.' },
    { id: 'r-ai-5', path: 'ai-ml', type: 'Reference', title: 'Official Python Documentation', url: 'https://docs.python.org/3/tutorial/', description: 'Authoritative tutorial covering syntax, data structures, modules, and the standard library.' },

    // Web Development
    { id: 'r-web-1', path: 'web-dev', type: 'Documentation', title: 'MDN Web Docs', url: 'https://developer.mozilla.org/', description: 'The gold-standard reference for HTML5, CSS3, JavaScript, accessibility, and Web APIs.' },
    { id: 'r-web-2', path: 'web-dev', type: 'Course', title: 'freeCodeCamp Curriculum', url: 'https://www.freecodecamp.org/learn/', description: 'Interactive project-based tracks for Responsive Web Design, JavaScript, and frontend fundamentals.' },
    { id: 'r-web-3', path: 'web-dev', type: 'Documentation', title: 'The Modern JavaScript Tutorial', url: 'https://javascript.info/', description: 'Structured, readable deep-dives from core language basics to DOM events and async promises.' },
    { id: 'r-web-4', path: 'web-dev', type: 'Reference', title: 'web.dev Learn Guides', url: 'https://web.dev/learn/', description: 'Free guides from Google covering modern CSS, responsive design, accessibility, and performance.' },
    { id: 'r-web-5', path: 'web-dev', type: 'Reference', title: 'roadmap.sh Developer Roadmaps', url: 'https://roadmap.sh/', description: 'Community-maintained visual skill maps helping learners check topic prerequisites clearly.' },

    // Data Science
    { id: 'r-ds-1', path: 'data-science', type: 'Course', title: 'Kaggle Learn Micro-Courses', url: 'https://www.kaggle.com/learn', description: 'Concise hands-on browser lessons covering Pandas, SQL, data visualization, and intro ML.' },
    { id: 'r-ds-2', path: 'data-science', type: 'Documentation', title: 'Pandas User Guide', url: 'https://pandas.pydata.org/docs/user_guide/index.html', description: 'Official documentation for tabular data wrangling, grouping, merging, and time series.' },
    { id: 'r-ds-3', path: 'data-science', type: 'Practice', title: 'SQLBolt Interactive Lessons', url: 'https://sqlbolt.com/', description: 'Short browser exercises practicing SELECT, JOIN, filtering, and aggregation step by step.' },
    { id: 'r-ds-4', path: 'data-science', type: 'Documentation', title: 'Seaborn Statistical Visualization', url: 'https://seaborn.pydata.org/tutorial.html', description: 'Practical gallery and tutorials for building clear statistical charts in Python.' },
    { id: 'r-ds-5', path: 'data-science', type: 'Reference', title: 'R for Data Science (2e)', url: 'https://r4ds.hadley.nz/', description: 'Free online textbook teaching exploratory data analysis, tidying, and visual storytelling.' },

    // UI/UX
    { id: 'r-ux-1', path: 'ui-ux', type: 'Course', title: 'Figma Learn Help Center', url: 'https://help.figma.com/hc/en-us', description: 'Official guides covering frames, Auto Layout, components, variables, and prototyping.' },
    { id: 'r-ux-2', path: 'ui-ux', type: 'Reference', title: 'Laws of UX', url: 'https://lawsofux.com/', description: 'Visual collection of key psychology principles and heuristics behind intuitive interfaces.' },
    { id: 'r-ux-3', path: 'ui-ux', type: 'Reference', title: 'Nielsen Norman Group Articles', url: 'https://www.nngroup.com/articles/', description: 'Research-backed UX articles on usability testing, navigation, forms, and visual hierarchy.' },
    { id: 'r-ux-4', path: 'ui-ux', type: 'Documentation', title: 'Material Design 3 Guidelines', url: 'https://m3.material.io/', description: 'Comprehensive open design system detailing color tokens, typography scales, and components.' },
    { id: 'r-ux-5', path: 'ui-ux', type: 'Practice', title: 'WebAIM Contrast Checker', url: 'https://webaim.org/resources/contrastchecker/', description: 'Essential tool verifying accessible foreground/background contrast ratios for WCAG AA/AAA.' },

    // Cybersecurity
    { id: 'r-sec-1', path: 'cybersecurity', type: 'Reference', title: 'OWASP Top 10 Project', url: 'https://owasp.org/www-project-top-ten/', description: 'Industry-standard awareness guide detailing the most critical web application security risks.' },
    { id: 'r-sec-2', path: 'cybersecurity', type: 'Practice', title: 'PortSwigger Web Security Academy', url: 'https://portswigger.net/web-security', description: 'Free interactive web security labs covering XSS, SQL injection, authentication, and more.' },
    { id: 'r-sec-3', path: 'cybersecurity', type: 'Practice', title: 'TryHackMe Learning Paths', url: 'https://tryhackme.com/', description: 'Guided, browser-based cybersecurity rooms and beginner-friendly practical exercises.' },
    { id: 'r-sec-4', path: 'cybersecurity', type: 'Course', title: 'Linux Journey', url: 'https://linuxjourney.com/', description: 'Clean, structured lessons on the command line, filesystem, permissions, and networking.' },
    { id: 'r-sec-5', path: 'cybersecurity', type: 'Practice', title: 'OverTheWire: Bandit Wargame', url: 'https://overthewire.org/wargames/bandit/', description: 'Classic progressive terminal puzzle game building confidence with Linux security basics.' }
  ];

  /* ------------------------------------------------------------------------
     4b. Study Materials & Learning Library (15 Original Beginner Modules)
     3 modules per category × 5 categories, 4 practice questions per module.
     ------------------------------------------------------------------------ */
  const STUDY_MODULES = [
    // === Artificial Intelligence & Machine Learning (3) ===
    {
      id: 'sm-ai-1',
      category: 'ai-ml',
      categoryLabel: 'AI & ML',
      moduleNumber: 1,
      readTime: '6 min read',
      title: 'How Machine Learning Works: Data, Features & Labels',
      overview: 'Understand how a computer learns predictive rules from examples instead of following hand-written if-else statements.',
      explanation: [
        'In traditional programming, a developer writes explicit rules and feeds in data to get an answer. In machine learning, we flip that workflow: we feed historical examples and known answers into an algorithm so it discovers reusable patterns on its own.',
        'Most beginner projects start with supervised learning, where every row in your dataset has input clues called features and a target outcome called a label. For example, predicting whether an email is spam uses features such as word counts or suspicious links, while the label is simply "spam" or "not spam".',
        'Before trusting any model, always split your data into a training set (used to learn patterns) and a separate test set (kept hidden until evaluation). Testing on examples the model already saw hides mistakes and gives a misleading impression of how well it performs on new data.'
      ],
      concepts: [
        { term: 'Features (X)', def: 'The input columns or measurements given to a model to make a prediction.' },
        { term: 'Label (y)', def: 'The ground-truth output the model tries to learn, such as a price or category.' },
        { term: 'Supervised Learning', def: 'Training with labeled examples for tasks like classification or regression.' },
        { term: 'Train / Test Split', def: 'Holding back unseen rows so evaluation reflects real-world generalization.' }
      ],
      example: 'Suppose you want to predict house prices in your city. Each past sale is one row: square footage, number of bedrooms, and neighborhood act as features (X), while the final sale price is the label (y). You train on 80% of the sales and hold out 20% to measure how close the model predictions are on homes it has never seen.',
      code: {
        lang: 'python',
        label: 'Basic Train / Test Split With scikit-learn',
        content: `from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression

# X holds input features: [square_feet, bedrooms]
X = [[800, 1], [1200, 2], [1500, 3], [2000, 3], [2400, 4]]
# y holds the target label: sale price in thousands
y = [150, 220, 275, 340, 410]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

model = LinearRegression()
model.fit(X_train, y_train)
print("Predicted:", model.predict(X_test))`
      },
      summary: 'Machine learning discovers patterns from labeled examples. Separate your inputs (features) from your target (label), and always evaluate on a held-out test set.',
      questions: [
        {
          q: 'In a table of past house sales, what is the "label" when predicting sale price?',
          options: ['Square footage', 'Number of bedrooms', 'The final sale price', 'The train/test ratio'],
          answer: 2,
          explanation: 'The label (y) is the outcome the model is trying to predict—in this case, the sale price.'
        },
        {
          q: 'Why do we split data into training and testing sets?',
          options: ['To make the file smaller on disk', 'To test how well the model performs on unseen examples', 'To remove missing values automatically', 'To eliminate the need for features'],
          answer: 1,
          explanation: 'Evaluating on unseen rows measures true generalization instead of memorization.'
        },
        {
          q: 'Predicting a continuous number like temperature tomorrow is an example of:',
          options: ['Regression', 'Classification', 'Clustering', 'File compression'],
          answer: 0,
          explanation: 'Regression predicts numeric quantities, while classification predicts discrete categories.'
        },
        {
          q: 'What does passing random_state=42 to train_test_split do?',
          options: ['Improves accuracy by 42%', 'Splits the data into 42 parts', 'Makes the random shuffle reproducible across runs', 'Trains the model 42 times'],
          answer: 2,
          explanation: 'A fixed seed ensures you get the exact same split every time you re-run your experiment.'
        }
      ],
      exercise: 'Create a mini dataset table of 10 study sessions on paper or in Python with 3 features (minutes studied, topic difficulty 1–5, time of day) and 1 label (quiz score). Identify which rows you would place in training vs testing.',
      supplement: { label: 'Google ML Crash Course', url: 'https://developers.google.com/machine-learning/crash-course' }
    },
    {
      id: 'sm-ai-2',
      category: 'ai-ml',
      categoryLabel: 'AI & ML',
      moduleNumber: 2,
      readTime: '7 min read',
      title: 'Evaluating Models Beyond Accuracy',
      overview: 'Discover why high accuracy can hide serious errors on imbalanced data and how precision, recall, and F1 tell the fuller story.',
      explanation: [
        'Accuracy measures the fraction of total predictions a model got right. While intuitive, accuracy fails dramatically when one class is rare. If only 2 out of 100 transactions are fraudulent, a lazy model that always guesses "not fraud" still scores 98% accuracy while catching zero real fraud.',
        'To see what kind of mistakes a classifier makes, use a confusion matrix. It splits predictions into True Positives (caught fraud), False Positives (false alarms), True Negatives (correctly cleared), and False Negatives (missed fraud).',
        'Precision asks: "When the model raises an alarm, how often is it actually right?" Recall asks: "Out of all real positive cases, how many did the model catch?" The F1-score balances both into a single harmonic mean—helpful when you care about avoiding both false alarms and missed cases.'
      ],
      concepts: [
        { term: 'Confusion Matrix', def: 'A 2×2 grid comparing actual labels against predicted labels.' },
        { term: 'Precision', def: 'TP / (TP + FP) — measures how trustworthy positive alarms are.' },
        { term: 'Recall', def: 'TP / (TP + FN) — measures how many actual positives were caught.' },
        { term: 'F1-Score', def: 'Harmonic mean of precision and recall, punishing extreme imbalance.' }
      ],
      example: 'In a spam filter, a False Positive moves an important internship email into Junk (very annoying), so you prioritize high precision. In a medical screening tool, a False Negative misses a serious condition, so high recall is critical.',
      code: {
        lang: 'python',
        label: 'Checking Confusion Matrix, Precision & Recall',
        content: `from sklearn.metrics import confusion_matrix, precision_score, recall_score, f1_score

y_true = [1, 0, 1, 1, 0, 0, 0, 1, 0, 0]
y_pred = [1, 0, 1, 0, 0, 1, 0, 1, 0, 0]

print("Matrix:\\n", confusion_matrix(y_true, y_pred))
print("Precision:", round(precision_score(y_true, y_pred), 2))
print("Recall:", round(recall_score(y_true, y_pred), 2))
print("F1:", round(f1_score(y_true, y_pred), 2))`
      },
      summary: 'Always inspect the confusion matrix alongside accuracy. Choose precision when false alarms are costly and recall when missing a real positive case is risky.',
      questions: [
        {
          q: 'A dataset has 99 normal emails and 1 spam email. A model guesses "normal" every time. What is its accuracy?',
          options: ['1%', '50%', '99%', '0%'],
          answer: 2,
          explanation: 'It gets 99 out of 100 right (99%), yet its recall on spam is 0%—proving why accuracy alone misleads.'
        },
        {
          q: 'Which error occurs when a legitimate email is wrongly sent to the spam folder?',
          options: ['True Positive', 'False Positive', 'True Negative', 'False Negative'],
          answer: 1,
          explanation: 'The model predicted positive (spam), but the email was actually negative (not spam)—a False Positive.'
        },
        {
          q: 'Which metric specifically answers "Of all real fraud cases, what share did we catch?"',
          options: ['Recall', 'Precision', 'MAE', 'Learning rate'],
          answer: 0,
          explanation: 'Recall divides True Positives by all actual positives (TP + FN).'
        },
        {
          q: 'Why does F1-score use the harmonic mean instead of a plain average?',
          options: ['It is easier to type', 'It penalizes models where either precision or recall is very low', 'It only works for images', 'It ignores False Negatives'],
          answer: 1,
          explanation: 'A model with 1.00 precision and 0.02 recall gets an F1 near 0.04 instead of a misleading 0.51.'
        }
      ],
      exercise: 'Suppose a model predicts 8 True Positives, 2 False Positives, 5 False Negatives, and 85 True Negatives. Calculate Accuracy, Precision, and Recall by hand, then write one sentence describing the model trade-off.',
      supplement: { label: 'scikit-learn Classification Metrics', url: 'https://scikit-learn.org/stable/user_guide.html' }
    },
    {
      id: 'sm-ai-3',
      category: 'ai-ml',
      categoryLabel: 'AI & ML',
      moduleNumber: 3,
      readTime: '6 min read',
      title: 'Overfitting, Underfitting & Generalization',
      overview: 'Learn how to spot when a model is too simple to learn real trends or too complex and merely memorizing noise.',
      explanation: [
        'The goal of machine learning is generalization—performing reliably on data you have not seen yet. Two common failure modes block generalization: underfitting and overfitting.',
        'Underfitting happens when a model is too simple for the problem, like drawing a straight line through curved temperature data. Both training error and validation error remain high because the model misses the underlying pattern.',
        'Overfitting is the opposite: a complex model memorizes quirks and noise in the training set. Training accuracy may climb near 100%, yet validation accuracy drops sharply. Comparing training and validation scores side by side is your fastest early-warning check.'
      ],
      concepts: [
        { term: 'Underfitting', def: 'Model is too rigid; struggles on both training and unseen validation data.' },
        { term: 'Overfitting', def: 'Model memorizes noise; scores very high on training data but poorly on new data.' },
        { term: 'Generalization Gap', def: 'The drop between training performance and validation performance.' },
        { term: 'Cross-Validation', def: 'Rotating the validation fold across multiple splits for steadier estimates.' }
      ],
      example: 'Imagine studying for a math exam by memorizing only the exact answers to 5 practice problems instead of learning the formula. On those 5 problems you score 100% (training), but on new exam numbers your score drops (overfitting).',
      code: {
        lang: 'python',
        label: 'Checking Tree Depth for Overfitting',
        content: `from sklearn.tree import DecisionTreeClassifier

for depth in [1, 3, 12]:
    clf = DecisionTreeClassifier(max_depth=depth, random_state=42)
    clf.fit(X_train, y_train)
    train_acc = clf.score(X_train, y_train)
    val_acc = clf.score(X_val, y_val)
    print(f"depth={depth:>2} | train={train_acc:.2f} | val={val_acc:.2f}")`
      },
      summary: 'Watch the gap between training and validation scores. If both are poor, add capacity or better features; if only validation lags, simplify or regularize.',
      questions: [
        {
          q: 'A model gets 99% accuracy on training data and 61% on validation data. What is happening?',
          options: ['Underfitting', 'Overfitting', 'Perfect generalization', 'Too few features'],
          answer: 1,
          explanation: 'The large gap between training and validation scores is the classic signature of overfitting.'
        },
        {
          q: 'If a model gets 52% on training data and 51% on validation data (for a clear pattern), it is likely:',
          options: ['Overfitting', 'Underfitting', 'Data leakage', 'Well-calibrated'],
          answer: 1,
          explanation: 'Poor scores on both splits usually mean the model is too simple to capture the trend.'
        },
        {
          q: 'Which adjustment usually REDUCES overfitting in a decision tree?',
          options: ['Increasing max_depth to unlimited', 'Limiting max_depth to a smaller value', 'Evaluating on the training set', 'Removing the validation set'],
          answer: 1,
          explanation: 'Capping max_depth stops the tree from memorizing individual noisy examples.'
        },
        {
          q: 'Why is k-fold cross-validation useful on small datasets?',
          options: ['It creates brand-new real-world data', 'It reduces luck from a single split by averaging multiple folds', 'It replaces labels automatically', 'It guarantees zero overfitting'],
          answer: 1,
          explanation: 'Testing across several rotated folds yields a more reliable estimate of unseen performance.'
        }
      ],
      exercise: 'Sketch two simple curve graphs on paper: one showing a straight line underfitting curved points, and one showing a wiggly curve overfitting noise. Beneath each, list one fix you would try first.',
      supplement: { label: 'PyTorch Official Tutorials', url: 'https://pytorch.org/tutorials/' }
    },

    // === Web Development (3) ===
    {
      id: 'sm-web-1',
      category: 'web-dev',
      categoryLabel: 'Web Dev',
      moduleNumber: 1,
      readTime: '6 min read',
      title: 'Semantic HTML5 & Accessible Document Structure',
      overview: 'Build pages that both browsers and screen readers understand effortlessly using landmarks, logical headings, and proper controls.',
      explanation: [
        'Semantic HTML means picking tags that describe what content IS rather than how it looks. Using <header>, <nav>, <main>, <article>, and <footer> creates a clear outline that assistive technologies, search engines, and fellow developers can navigate instantly.',
        'Always follow a logical heading hierarchy: start with one <h1> describing the page topic, then nest <h2> sections and <h3> subsections without skipping levels just to shrink text size. Use CSS for visual sizing instead.',
        'Interactive controls matter too. Use <button> for actions like opening a modal and <a> for navigation to a URL. Real buttons automatically respond to keyboard Enter and Space keys, focus cleanly, and announce themselves properly to screen readers.'
      ],
      concepts: [
        { term: 'Landmark Elements', def: 'Regions like <header>, <nav>, <main>, and <footer> that structure page layout.' },
        { term: 'Heading Outline', def: 'Ordered <h1> → <h2> → <h3> structure that communicates content hierarchy.' },
        { term: 'Explicit Form Labels', def: 'Connecting <label for="id"> to inputs so users can click labels and screen readers announce purpose.' },
        { term: 'Button vs Div', def: 'Native <button> provides built-in keyboard focus, activation, and role semantics.' }
      ],
      example: 'A login form wrapped in a <main> landmark, using linked <label> elements and a real <button type="submit">, lets users submit with the Enter key and hear exact field names when using VoiceOver or NVDA.',
      code: {
        lang: 'html',
        label: 'Semantic & Accessible Card Form',
        content: `<main>
  <article aria-labelledby="signup-title">
    <h1 id="signup-title">Create Study Account</h1>
    <form>
      <label for="email">Email address</label>
      <input id="email" type="email" name="email" required />
      <button type="submit">Get Started</button>
    </form>
  </article>
</main>`
      },
      summary: 'Choose tags for meaning, keep headings sequential, link every form label, and always prefer native buttons and links over clickable divs.',
      questions: [
        {
          q: 'Which element should you use to trigger a JavaScript action like "Open Modal"?',
          options: ['<div onclick="...">', '<button type="button">', '<span class="btn">', '<p>'],
          answer: 1,
          explanation: 'Native <button> elements support keyboard focus, Enter/Space activation, and screen reader roles automatically.'
        },
        {
          q: 'Why should you connect <label for="userEmail"> to <input id="userEmail">?',
          options: ['To make the input wider', 'To give the input a blue border', 'So clicking the label focuses the input and screen readers announce it', 'Because HTML refuses to render inputs without labels'],
          answer: 2,
          explanation: 'Linked labels improve both usability (larger click target) and assistive technology clarity.'
        },
        {
          q: 'What is the best practice when styling a smaller subsection heading?',
          options: ['Use <h6> right under <h1> for smaller text', 'Keep semantic order (e.g., <h2>) and adjust size in CSS', 'Use bold <p> tags everywhere', 'Remove all heading tags'],
          answer: 1,
          explanation: 'Keep heading levels meaningful and control visual font sizes using CSS.'
        },
        {
          q: 'Which attribute should decorative icons carry when adjacent text already names the action?',
          options: ['role="alert"', 'aria-hidden="true"', 'tabindex="1"', 'required'],
          answer: 1,
          explanation: 'Marking purely decorative SVGs with aria-hidden="true" stops screen readers from announcing noisy icon shapes.'
        }
      ],
      exercise: 'Audit one simple webpage or snippet you wrote previously. Replace generic wrapper divs with semantic landmarks (<header>, <main>, <section>, <footer>) and verify every form input has a matching label.',
      supplement: { label: 'MDN Web Docs: HTML', url: 'https://developer.mozilla.org/' }
    },
    {
      id: 'sm-web-2',
      category: 'web-dev',
      categoryLabel: 'Web Dev',
      moduleNumber: 2,
      readTime: '6 min read',
      title: 'Modern CSS Layouts: Flexbox & CSS Grid',
      overview: 'Know exactly when to reach for Flexbox versus Grid to build crisp, responsive interfaces without brittle hacks.',
      explanation: [
        'Flexbox and CSS Grid are complementary layout tools. Think of Flexbox as one-dimensional: it excels at aligning items along a single row or column, such as navigation links, button groups, or vertically centering text beside an icon.',
        'CSS Grid is two-dimensional: it controls rows and columns simultaneously. Use Grid for page layouts, card galleries, calendars, and dashboards where tracks line up neatly both horizontally and vertically.',
        'Combining repeat(auto-fit, minmax(240px, 1fr)) with gap lets card grids automatically wrap from 4 columns on desktop to 2 on tablet and 1 on mobile—often with zero extra media queries!'
      ],
      concepts: [
        { term: 'Flexbox (1D)', def: 'Ideal for distributing space across one axis (row or column).' },
        { term: 'CSS Grid (2D)', def: 'Defines explicit row and column tracks simultaneously.' },
        { term: 'gap Property', def: 'Adds consistent spacing between tracks without messy negative margins.' },
        { term: 'minmax() + auto-fit', def: 'Creates fluid responsive columns that adapt cleanly to viewport width.' }
      ],
      example: 'In PathPilot itself, the top header bar uses Flexbox (`justify-content: space-between; align-items: center`) while the Learning Paths and Resources galleries use CSS Grid to keep card heights aligned across rows.',
      code: {
        lang: 'css',
        label: 'Responsive Card Grid + Flex Toolbar',
        content: `.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 20px;
}`
      },
      summary: 'Use Flexbox for single-axis rows/columns (navbars, toolbars, buttons) and CSS Grid for multi-row card layouts and dashboards.',
      questions: [
        {
          q: 'Which layout system is best for aligning a logo on the left and buttons on the right inside a navbar?',
          options: ['CSS Grid with 12 columns', 'Flexbox', 'Float left/right', 'HTML table'],
          answer: 1,
          explanation: 'A navbar is a classic single-row (1D) alignment task—Flexbox handles it cleanly.'
        },
        {
          q: 'What does 1fr mean inside grid-template-columns?',
          options: ['1 pixel fixed width', '1 font rem unit', '1 fraction of available free space', '1% of screen height'],
          answer: 2,
          explanation: 'The fr unit divides remaining space proportionally among flexible grid tracks.'
        },
        {
          q: 'Which CSS property cleanly adds equal space BETWEEN flex or grid children?',
          options: ['border-spacing', 'gap', 'text-indent', 'vertical-align'],
          answer: 1,
          explanation: 'gap inserts space strictly between items without adding awkward outer margins.'
        },
        {
          q: 'What happens when a Grid container uses repeat(auto-fit, minmax(240px, 1fr)) on a narrow phone?',
          options: ['Cards overflow sideways forever', 'Cards automatically wrap into a single full-width column', 'All cards disappear', 'Font sizes shrink to 6px'],
          answer: 1,
          explanation: 'When only one 240px track fits, CSS Grid stacks the cards cleanly into 1 column.'
        }
      ],
      exercise: 'Build a small 3-card feature row with a CSS Grid container and align each card’s icon + title horizontally using Flexbox. Resize your browser from 1200px down to 375px and watch it adapt.',
      supplement: { label: 'web.dev Learn CSS', url: 'https://web.dev/learn/' }
    },
    {
      id: 'sm-web-3',
      category: 'web-dev',
      categoryLabel: 'Web Dev',
      moduleNumber: 3,
      readTime: '7 min read',
      title: 'JavaScript DOM Manipulation & Safe Events',
      overview: 'Connect user clicks and form input directly to live UI updates using event listeners, delegation, and XSS-safe rendering.',
      explanation: [
        'The Document Object Model (DOM) is the live tree of elements JavaScript can read and modify. Instead of sprinkling inline onclick="..." attributes across HTML, attach behavior cleanly using addEventListener().',
        'When rendering user-entered text (such as a study task title or note), prefer element.textContent over innerHTML. Using innerHTML on untrusted strings lets accidental or malicious <script> tags execute inside your page.',
        'For lists whose items are added or deleted dynamically, event delegation is a superpower: attach ONE listener to the parent container and inspect e.target.closest(...) to handle every item—including newly added ones—without leaking extra listeners.'
      ],
      concepts: [
        { term: 'querySelector / getElementById', def: 'Modern DOM lookup methods returning matching HTML elements.' },
        { term: 'addEventListener', def: 'Cleanly binds click, input, or submit handlers without polluting HTML.' },
        { term: 'textContent vs innerHTML', def: 'textContent inserts plain text safely, preventing script injection.' },
        { term: 'Event Delegation', def: 'Handling child clicks through one listener on a shared parent container.' }
      ],
      example: 'A task board with 50 items only needs a single click listener on the board container. When someone clicks a delete button, e.target.closest("[data-delete]") identifies the exact item ID immediately.',
      code: {
        lang: 'javascript',
        label: 'Safe Task Append + Event Delegation',
        content: `const list = document.getElementById('taskList');

function addTaskItem(label) {
  const li = document.createElement('li');
  li.textContent = label; // Safe: treats input as plain text
  const btn = document.createElement('button');
  btn.textContent = 'Done';
  btn.dataset.action = 'complete';
  li.appendChild(btn);
  list.appendChild(li);
}

list.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action="complete"]');
  if (!btn) return;
  btn.closest('li').classList.toggle('is-done');
});`
      },
      summary: 'Select elements cleanly, update user text with textContent, and delegate dynamic list events to a single parent listener.',
      questions: [
        {
          q: 'Why is textContent safer than innerHTML when displaying user-typed notes?',
          options: ['textContent runs faster only on Safari', 'textContent treats input as plain text so HTML/script tags do not execute', 'innerHTML cannot display spaces', 'textContent translates languages automatically'],
          answer: 1,
          explanation: 'Using textContent avoids accidental or malicious HTML injection (XSS).'
        },
        {
          q: 'What does e.target.closest(".card") return when clicking an icon inside a .card element?',
          options: ['Only the SVG icon', 'The nearest ancestor matching .card (or null)', 'Every .card on the page', 'The window object'],
          answer: 1,
          explanation: 'closest() walks up the DOM tree from the clicked element until it finds a match.'
        },
        {
          q: 'What is the main benefit of event delegation on a dynamic task list?',
          options: ['It hides buttons from users', 'One parent listener handles existing and newly added items cleanly', 'It removes the need for CSS', 'It disables keyboard input'],
          answer: 1,
          explanation: 'Delegation avoids re-binding listeners every time you re-render list items.'
        },
        {
          q: 'Inside a form submit event listener, what does e.preventDefault() stop?',
          options: ['JavaScript execution', 'The browser’s default full-page reload on form submit', 'CSS animations', 'Validation errors'],
          answer: 1,
          explanation: 'Preventing the default submit lets JavaScript validate fields and update the UI in place.'
        }
      ],
      exercise: 'Write a tiny counter widget with "+1", "−1", and "Reset" buttons using one delegated click listener and textContent to update the displayed count.',
      supplement: { label: 'Modern JavaScript Tutorial', url: 'https://javascript.info/' }
    },

    // === Data Science (3) ===
    {
      id: 'sm-ds-1',
      category: 'data-science',
      categoryLabel: 'Data Science',
      moduleNumber: 1,
      readTime: '6 min read',
      title: 'Data Cleaning Essentials With Pandas',
      overview: 'Turn messy raw spreadsheets into reliable analysis tables by inspecting types, removing duplicates, and handling missing values thoughtfully.',
      explanation: [
        'Real-world datasets rarely arrive ready for charts. Dates are stored as text, duplicate rows inflate totals, and missing entries silently break calculations. Data cleaning is the foundational habit that separates accurate analysis from misleading graphs.',
        'Start every notebook with a quick inspection: df.shape shows row/column counts, df.info() reveals column data types and missing counts, and df.duplicated().sum() exposes repeated rows.',
        'Avoid blindly deleting every missing row—if 30% of survey respondents skipped an optional field, dropping them biases your conclusions. Decide whether to fill with a sensible median, label as "Unknown", or exclude only broken rows, and always document why.'
      ],
      concepts: [
        { term: 'df.info() / df.describe()', def: 'Fast sanity checks showing column types, nulls, and numeric summaries.' },
        { term: 'Missing Values (NaN)', def: 'Gaps that should be inspected before dropping or imputing.' },
        { term: 'Duplicate Rows', def: 'Repeated entries that double-count sums and skew averages.' },
        { term: 'Type Conversion', def: 'Parsing string dates or currency text into real datetime/numeric types.' }
      ],
      example: 'A café sales CSV logs "$4.50" as text and repeats 12 rows from a double export. Cleaning strips the "$" sign to float, removes duplicate transaction IDs, and parses timestamps before computing daily revenue.',
      code: {
        lang: 'python',
        label: 'Inspecting & Cleaning a Sample DataFrame',
        content: `import pandas as pd

df = pd.read_csv('sales.csv')
print("Initial shape:", df.shape)
print("Missing per column:\\n", df.isna().sum())

df = df.drop_duplicates(subset=['order_id'])
df['amount'] = pd.to_numeric(df['amount'], errors='coerce')
df['category'] = df['category'].fillna('Uncategorized')
df['order_date'] = pd.to_datetime(df['order_date'])
print("Clean shape:", df.shape)`
      },
      summary: 'Inspect shapes, types, nulls, and duplicates before plotting. Every cleaning decision changes your story—keep transformations explicit and reproducible.',
      questions: [
        {
          q: 'Which Pandas call quickly tells you each column’s data type and non-null count?',
          options: ['df.info()', 'df.sort_values()', 'df.plot()', 'df.tail(1)'],
          answer: 0,
          explanation: 'df.info() summarizes column names, non-null counts, data types, and memory usage.'
        },
        {
          q: 'Why can blindly dropping every row with a missing value bias an analysis?',
          options: ['Pandas deletes the CSV file', 'Missingness might affect specific groups more heavily than others', 'It converts numbers to strings', 'It makes charts colorful'],
          answer: 1,
          explanation: 'If certain users systematically skip a field, deleting those rows distorts the remaining sample.'
        },
        {
          q: 'What does errors="coerce" do inside pd.to_numeric()?',
          options: ['Stops the script immediately', 'Turns unparseable text into NaN so you can inspect it safely', 'Replaces strings with 999', 'Rounds floats to integers'],
          answer: 1,
          explanation: 'Coercing bad entries to NaN lets you count and fix corrupt records without crashing.'
        },
        {
          q: 'Why remove duplicate order_id rows before summing revenue?',
          options: ['To shorten column names', 'Because duplicates double-count the same sale and inflate totals', 'To enable pie charts', 'Because SQL requires it'],
          answer: 1,
          explanation: 'Duplicate transaction records artificially exaggerate counts and total revenue.'
        }
      ],
      exercise: 'Create a 6-row CSV with one duplicate ID, one blank category, and one numeric string like "45". Load it in Pandas, clean each flaw, and print the before/after shapes.',
      supplement: { label: 'Pandas Official User Guide', url: 'https://pandas.pydata.org/docs/user_guide/index.html' }
    },
    {
      id: 'sm-ds-2',
      category: 'data-science',
      categoryLabel: 'Data Science',
      moduleNumber: 2,
      readTime: '6 min read',
      title: 'SQL Fundamentals: Filtering, Grouping & Joins',
      overview: 'Query relational databases with confidence using SELECT, WHERE, GROUP BY, HAVING, and INNER JOIN.',
      explanation: [
        'SQL is the everyday language of analytics. Most company records live split across related tables—for example, a customers table and an orders table—so data stays tidy without repeating addresses on every purchase row.',
        'Use WHERE to filter individual rows BEFORE grouping, and GROUP BY to collapse rows into summaries like total revenue per category. When you need to filter those summarized totals (such as "only categories with more than 5 orders"), use HAVING.',
        'To reconnect separate tables, use JOIN with a shared key such as customer_id. An INNER JOIN keeps only rows that match in both tables, while a LEFT JOIN preserves every row from the left table—even customers who have placed zero orders so far.'
      ],
      concepts: [
        { term: 'WHERE vs HAVING', def: 'WHERE filters raw rows; HAVING filters aggregated groups after GROUP BY.' },
        { term: 'GROUP BY', def: 'Aggregates rows sharing the same category or date using SUM, COUNT, or AVG.' },
        { term: 'INNER JOIN', def: 'Returns only rows with matching keys in both joined tables.' },
        { term: 'LEFT JOIN', def: 'Keeps all rows from the left table and attaches matching right-table data.' }
      ],
      example: 'A course platform stores enrolled learners in users and completions in lessons. A LEFT JOIN from users to lessons reveals inactive learners with 0 completed lessons—something an INNER JOIN would accidentally hide.',
      code: {
        lang: 'sql',
        label: 'Category Revenue Summary With JOIN & HAVING',
        content: `SELECT
  c.category_name,
  COUNT(o.order_id) AS order_count,
  ROUND(SUM(o.amount), 2) AS total_revenue
FROM orders o
INNER JOIN categories c ON o.category_id = c.category_id
WHERE o.status = 'completed'
GROUP BY c.category_name
HAVING COUNT(o.order_id) >= 5
ORDER BY total_revenue DESC;`
      },
      summary: 'Filter raw rows with WHERE, combine tables with JOIN, aggregate with GROUP BY, and filter group results with HAVING.',
      questions: [
        {
          q: 'Which clause filters aggregated groups such as "SUM(sales) > 1000"?',
          options: ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'],
          answer: 1,
          explanation: 'HAVING runs after GROUP BY so it can filter aggregate calculations like SUM or COUNT.'
        },
        {
          q: 'Which JOIN keeps customers who have NOT placed any orders yet?',
          options: ['INNER JOIN', 'CROSS JOIN', 'LEFT JOIN (from customers to orders)', 'SELF JOIN'],
          answer: 2,
          explanation: 'A LEFT JOIN retains every row from the left table even when no matching order exists.'
        },
        {
          q: 'In what logical order does SQL evaluate WHERE and GROUP BY?',
          options: ['GROUP BY first, then WHERE', 'WHERE filters rows first, then GROUP BY aggregates them', 'They run randomly', 'ORDER BY runs before both'],
          answer: 1,
          explanation: 'Filtering out unwanted rows before grouping ensures accurate aggregates and faster queries.'
        },
        {
          q: 'What does COUNT(order_id) measure inside a GROUP BY category query?',
          options: ['Total unique categories', 'Average price', 'Number of non-null order IDs in each category', 'Maximum order amount'],
          answer: 2,
          explanation: 'COUNT(column) counts non-null entries inside each group.'
        }
      ],
      exercise: 'Sketch two tiny tables: students(id, name) and scores(id, student_id, points). Write a query that lists each student’s name and average score, ordered from highest to lowest.',
      supplement: { label: 'SQLBolt Interactive Practice', url: 'https://sqlbolt.com/' }
    },
    {
      id: 'sm-ds-3',
      category: 'data-science',
      categoryLabel: 'Data Science',
      moduleNumber: 3,
      readTime: '6 min read',
      title: 'Choosing Clear Charts & Exploratory Analysis',
      overview: 'Match the right chart type to the question you are asking and avoid visual traps like truncated bar axes or misleading averages.',
      explanation: [
        'Good charts answer one clear question quickly. Use bar charts to compare distinct categories, line charts for trends over time, histograms to inspect how a single numeric value is distributed, and scatter plots to explore relationships between two numbers.',
        'Always check summary statistics carefully: one extreme outlier can drag the arithmetic mean far above a typical user. Showing the median alongside a histogram or box plot immediately reveals skewed distributions.',
        'Finally, respect visual honesty: bar charts must start at zero so bar lengths match true proportions, axes need clear units, and chart titles should state the takeaway instead of vague labels like "Chart 1".'
      ],
      concepts: [
        { term: 'Bar vs Line Chart', def: 'Bars compare categories; lines trace continuous progression over time.' },
        { term: 'Mean vs Median', def: 'Median resists extreme outliers better than the arithmetic mean.' },
        { term: 'Histogram / Box Plot', def: 'Shows spread, clusters, skew, and outliers in numeric data.' },
        { term: 'Zero Baseline Rule', def: 'Bar lengths represent magnitude from zero; truncating exaggerates gaps.' }
      ],
      example: 'Suppose 9 teammates earn 50k and 1 executive earns 500k. The mean salary looks like 95k—almost double what 90% of the team actually makes! Reporting the 50k median gives an honest picture.',
      code: {
        lang: 'python',
        label: 'Clear Category Comparison Plot in Seaborn',
        content: `import seaborn as sns
import matplotlib.pyplot as plt

sns.set_theme(style="whitegrid")
ax = sns.barplot(data=df, x="track", y="study_hours", estimator="median", errorbar=None)
ax.set_title("Median Weekly Study Hours by Track")
ax.set_xlabel("Learning Path")
ax.set_ylabel("Hours per Week")
plt.ylim(0, None)  # Keep honest zero baseline
plt.tight_layout()`
      },
      summary: 'Pick the chart that fits your question, pair means with medians on skewed data, start bar axes at zero, and label units clearly.',
      questions: [
        {
          q: 'Which chart best visualizes monthly active learners recorded over 12 consecutive months?',
          options: ['Line chart', 'Pie chart with 12 slices', 'Word cloud', 'Single KPI badge'],
          answer: 0,
          explanation: 'Line charts naturally show continuity, direction, and pace over time.'
        },
        {
          q: 'Why must a standard bar chart start its y-axis at zero?',
          options: ['Matplotlib crashes otherwise', 'Readers judge bar height proportionally; starting higher exaggerates small differences', 'Colors look brighter', 'It hides labels'],
          answer: 1,
          explanation: 'Truncating a bar chart distorts visual ratios and misleads readers.'
        },
        {
          q: 'When a dataset contains one huge outlier, which center measure is more representative of a typical row?',
          options: ['Mean', 'Median', 'Range', 'Sum'],
          answer: 1,
          explanation: 'The median depends on middle rank rather than magnitude, so extremes do not distort it.'
        },
        {
          q: 'Which plot is ideal for checking if study hours correlate with quiz score?',
          options: ['Scatter plot', 'Donut chart', 'Stacked bar with 1 bar', 'Calendar heatmap'],
          answer: 0,
          explanation: 'Scatter plots display paired numeric variables directly, revealing trends and outliers.'
        }
      ],
      exercise: 'Take 10 numbers representing daily commute times (include one 90-minute traffic outlier). Compute the mean and median, then explain which single number better describes a typical day.',
      supplement: { label: 'Seaborn Tutorials', url: 'https://seaborn.pydata.org/tutorial.html' }
    },

    // === UI/UX Design (3) ===
    {
      id: 'sm-ux-1',
      category: 'ui-ux',
      categoryLabel: 'UI/UX Design',
      moduleNumber: 1,
      readTime: '6 min read',
      title: 'Visual Hierarchy, Typography & Spacing Systems',
      overview: 'Guide a reader’s eyes effortlessly across a screen using deliberate type scale, weight contrast, proximity, and 4px/8px spacing.',
      explanation: [
        'People rarely read an interface word for word—they scan for anchors first. Visual hierarchy controls what stands out first (headings and primary actions), second (supporting subheadings), and third (quiet metadata and helper notes).',
        'A simple, disciplined type scale keeps screens calm. Instead of inventing 12 random font sizes, choose 4–5 distinct roles paired with consistent font weights and generous 1.5–1.7 line height for body paragraphs.',
        'Whitespace is an active design tool, not empty waste. Using an 8px spacing rhythm (4, 8, 12, 16, 24, 32, 48px) and placing related elements closer together than unrelated groups instantly makes layouts feel intentional and trustworthy.'
      ],
      concepts: [
        { term: 'Visual Hierarchy', def: 'Ordering size, weight, and contrast so users spot priority information first.' },
        { term: 'Law of Proximity', def: 'Items grouped closely feel logically connected; gaps separate sections.' },
        { term: '8px Spacing Scale', def: 'Using multiples of 4px/8px creates clean rhythm across cards and forms.' },
        { term: 'Readable Line Length', def: 'Keeping body prose around 55–75 characters per line avoids eye fatigue.' }
      ],
      example: 'Compare a dense wall of identical 14px text against a structured card: bold 20px title, crisp 14px muted date, 16px body paragraph with breathing room, and one high-contrast primary button aligned below.',
      code: {
        lang: 'css',
        label: 'Starter Spacing & Typography Tokens',
        content: `:root {
  --space-1: 4px;
  --space-2: 8px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;

  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-xl: 1.35rem;
}

.article-body {
  max-width: 65ch;
  line-height: 1.65;
  margin-top: var(--space-4);
}`
      },
      summary: 'Strong hierarchy pairs clear type roles, generous line height, and consistent 4px/8px spacing so users scan without effort.',
      questions: [
        {
          q: 'Roughly what line length makes multi-line body paragraphs most comfortable to read?',
          options: ['15–25 characters', '55–75 characters', '140–180 characters', 'Full 4K screen width'],
          answer: 1,
          explanation: 'Around 55–75 characters keeps eye travel short when jumping from line to line.'
        },
        {
          q: 'According to the Law of Proximity, how should a form label relate spatially to its input?',
          options: ['Closer to its own input than to the previous field', 'Centered between two unrelated inputs', 'Placed at the bottom of the page', 'Equal distance from everything'],
          answer: 0,
          explanation: 'Tighter spacing pairs each label unmistakably with the field it describes.'
        },
        {
          q: 'What is the main advantage of an 8px spacing token system?',
          options: ['It eliminates the need for contrast', 'It creates repeatable visual rhythm and speeds up developer handoff', 'It forces identical font sizes', 'It disables mobile wrapping'],
          answer: 1,
          explanation: 'Shared spacing steps remove guesswork and keep components cohesive across screens.'
        },
        {
          q: 'If every element on a screen is bold, huge, and bright neon, what happens to hierarchy?',
          options: ['Everything feels urgent and nothing stands out', 'Users read twice as fast', 'Contrast automatically improves', 'Spacing becomes irrelevant'],
          answer: 0,
          explanation: 'Hierarchy depends on contrast—if everything shouts, nothing captures clear priority.'
        }
      ],
      exercise: 'Take a screenshot or sketch of a cluttered card layout. Redesign it using only 3 font sizes, 2 weights, and spacing chosen strictly from 8px, 16px, and 24px.',
      supplement: { label: 'Laws of UX Reference', url: 'https://lawsofux.com/' }
    },
    {
      id: 'sm-ux-2',
      category: 'ui-ux',
      categoryLabel: 'UI/UX Design',
      moduleNumber: 2,
      readTime: '6 min read',
      title: 'User Flows, Wireframes & Usability Testing',
      overview: 'Map journeys before pushing pixels, sketch low-fidelity screens rapidly, and uncover real friction with quick usability checks.',
      explanation: [
        'Jumping straight into colors and shadows hides structural flaws. Start with a plain user flow: every step a learner takes from entry screen to completed goal—including edge cases like empty search results, invalid inputs, or cancellation.',
        'Next, draw low-fidelity wireframes using simple gray boxes and real labels. Wireframes keep feedback focused on clarity, button placement, and missing steps instead of distracting stakeholders with color preferences.',
        'When your flow feels solid, run a quick usability check: ask 3 peers to complete one realistic task ("Find a beginner Web Dev project and save it") while thinking aloud. Watch silently where they hesitate—where users struggle is a flow clue, never user error.'
      ],
      concepts: [
        { term: 'User Flow', def: 'Step-by-step diagram of screens, decisions, and error paths toward a goal.' },
        { term: 'Low-Fi Wireframe', def: 'Unstyled sketch emphasizing structure, priority, and navigation first.' },
        { term: 'Empty & Error States', def: 'Helpful screens guiding users when no results exist or validation fails.' },
        { term: 'Think-Aloud Testing', def: 'Observing real users narrate expectations while attempting concrete tasks.' }
      ],
      example: 'In a study planner wireframe, mapping the "no tasks yet" state early reveals a great opportunity to add a friendly "Load Sample Week" CTA instead of leaving learners staring at a blank grid.',
      code: {
        lang: 'text',
        label: 'Compact User Flow Outline (Text Format)',
        content: `[Browse Courses] -> (Select "UI/UX")
   ├─ Results found -> [Open Module] -> [Read Lesson] -> [Mark Completed]
   └─ Zero matches  -> [Empty State] -> (Click "Clear Filters") -> [Browse Courses]`
      },
      summary: 'Map happy paths and edge cases in flows, validate layout cheaply with wireframes, and test with realistic think-aloud tasks.',
      questions: [
        {
          q: 'Why keep early wireframes grayscale with minimal visual polish?',
          options: ['Because gray ink costs less', 'To keep critique focused on structure, flow, and missing steps', 'Because browsers prefer gray', 'To avoid writing labels'],
          answer: 1,
          explanation: 'Low-fi sketches prevent debates over shade or shadows before the layout works.'
        },
        {
          q: 'Which edge-case screen is MOST commonly forgotten in beginner designs?',
          options: ['Hero banner', 'Footer copyright', 'Empty state & validation error recovery', 'Logo placement'],
          answer: 2,
          explanation: 'Designing zero-result and error states prevents dead ends in real usage.'
        },
        {
          q: 'During a usability walkthrough, what should the facilitator do when a participant pauses?',
          options: ['Immediately click the right button for them', 'Defend why the design is clever', 'Stay quiet briefly and ask what they expected to happen', 'Skip the task entirely'],
          answer: 2,
          explanation: 'Silent observation reveals honest mental models without biasing the tester.'
        },
        {
          q: 'What makes a strong usability test prompt?',
          options: ['"Click the blue Save button at top right"', '"Show me how you would keep this lesson to read later"', '"Do you like this page?"', '"Rate this font 1–10"'],
          answer: 1,
          explanation: 'Scenario prompts describe the goal without giving away the UI label or location.'
        }
      ],
      exercise: 'Write a 5-step user flow for booking a study slot with a mentor, including one failure branch (e.g., chosen slot unavailable), and list two realistic think-aloud test tasks.',
      supplement: { label: 'Nielsen Norman Group Articles', url: 'https://www.nngroup.com/articles/' }
    },
    {
      id: 'sm-ux-3',
      category: 'ui-ux',
      categoryLabel: 'UI/UX Design',
      moduleNumber: 3,
      readTime: '6 min read',
      title: 'Color Contrast & Accessible Interface States',
      overview: 'Design inclusive palettes and interactive controls that stay readable for everyone across light mode, dark mode, and keyboard use.',
      explanation: [
        'Accessible design is great design for everyone—whether someone has low vision, color-vision deficiency, or is reading on a dim phone outdoors. Under WCAG AA guidelines, normal text should maintain at least a 4.5:1 contrast ratio against its background (3:1 for large text and essential UI icons).',
        'Never rely on color alone to convey meaning. An invalid input should combine a red border with a clear text message explaining how to fix it; a completed task should pair green accenting with a visible checkmark or label.',
        'Every interactive element also needs unmistakable states: default, hover, active, disabled, and especially :focus-visible so keyboard users always know which button or link holds focus.'
      ],
      concepts: [
        { term: 'WCAG AA (4.5:1)', def: 'Minimum foreground-to-background contrast ratio for comfortable normal text.' },
        { term: 'Color + Cue Pairing', def: 'Backing colors up with icons, patterns, or clear helper text.' },
        { term: ':focus-visible Ring', def: 'Crisp keyboard focus indicator shown without cluttering mouse clicks.' },
        { term: 'Touch Target Size', def: 'Keeping interactive controls generous (around 40–44px) for thumbs.' }
      ],
      example: 'A password validation banner that only turns an outline red leaves colorblind users guessing. Adding an alert icon plus "Use at least 8 characters" solves the problem for every single user.',
      code: {
        lang: 'css',
        label: 'Accessible Focus Ring & Error State Styles',
        content: `button:focus-visible,
input:focus-visible {
  outline: 3px solid #06b6d4;
  outline-offset: 2px;
}

input[aria-invalid='true'] {
  border-color: #dc2626;
  background-color: #fef2f2;
}`
      },
      summary: 'Meet 4.5:1 text contrast, pair status colors with icons or text, size touch targets generously, and never remove keyboard focus outlines without replacing them.',
      questions: [
        {
          q: 'What is the WCAG AA minimum contrast ratio for normal-sized body text?',
          options: ['1.5:1', '3.0:1', '4.5:1', '12:1'],
          answer: 2,
          explanation: 'WCAG 2.x AA requires at least 4.5:1 contrast for normal body text.'
        },
        {
          q: 'Why is turning an input border red NOT enough for an error state?',
          options: ['Red borders break CSS Grid', 'Users with color-vision deficiency or screen readers may miss the error', 'Browsers ignore border-color', 'It increases page weight'],
          answer: 1,
          explanation: 'Always pair color changes with concise text instructions or icons.'
        },
        {
          q: 'Why should you avoid writing outline: none globally without a replacement?',
          options: ['It hides shadows', 'Keyboard-only users lose track of where focus currently is', 'It breaks Google Fonts', 'It removes dark mode'],
          answer: 1,
          explanation: 'Removing focus rings breaks keyboard navigation accessibility.'
        },
        {
          q: 'Which CSS pseudo-class targets keyboard focus without flashing outlines on every mouse click?',
          options: [':hover', ':focus-visible', ':visited', ':first-child'],
          answer: 1,
          explanation: ':focus-visible shows clear focus indicators specifically when keyboard navigation needs them.'
        }
      ],
      exercise: 'Pick 2 text-and-background color pairs from a favorite site and test them in the WebAIM Contrast Checker. If either falls below 4.5:1, adjust the lightness until it passes AA.',
      supplement: { label: 'WebAIM Contrast Checker', url: 'https://webaim.org/resources/contrastchecker/' }
    },

    // === Cybersecurity (3) ===
    {
      id: 'sm-sec-1',
      category: 'cybersecurity',
      categoryLabel: 'Cybersecurity',
      moduleNumber: 1,
      readTime: '6 min read',
      title: 'Networking Basics: DNS, HTTP/HTTPS & Ports',
      overview: 'Trace what actually happens when you open a URL in a browser—and learn why ports, DNS, and TLS matter for security.',
      explanation: [
        'Every time you type a domain name like example.com, your device first asks DNS (the Domain Name System) to translate that human-friendly name into a numeric IP address. Think of DNS as the internet’s phonebook.',
        'Once your device finds the server IP, it connects to a specific port representing a service: port 80 for plain HTTP, port 443 for encrypted HTTPS, port 22 for SSH remote login, and port 53 for DNS lookups. Firewalls protect systems by allowing only the ports a server actually needs.',
        'Plain HTTP sends requests and responses as readable text anyone on the network path could inspect or alter. HTTPS wraps HTTP inside TLS encryption, verifying the server’s certificate and protecting passwords, cookies, and data in transit.'
      ],
      concepts: [
        { term: 'DNS', def: 'Translates domain names (example.com) into routable IP addresses.' },
        { term: 'Ports', def: 'Logical endpoints identifying which service handles incoming traffic (e.g., 443).' },
        { term: 'HTTP vs HTTPS', def: 'HTTPS adds TLS encryption and server identity verification over HTTP.' },
        { term: 'Response Headers', def: 'Metadata returned by servers (such as HSTS or CSP) controlling security behavior.' }
      ],
      example: 'Connecting to public café Wi-Fi over plain HTTP exposes login forms to local eavesdroppers. Over HTTPS (port 443), the same traffic travels encrypted via TLS so snooping devices only see scrambled ciphertext.',
      code: {
        lang: 'bash',
        label: 'Inspecting HTTPS Response Headers Safely',
        content: `# Fetch ONLY headers (-I) from a site you own or public docs
curl -I https://developer.mozilla.org

# Look for protective headers in the response:
# strict-transport-security: max-age=63072000
# x-content-type-options: nosniff
# content-security-policy: ...`
      },
      summary: 'DNS resolves names to IPs, ports route traffic to services, and HTTPS/TLS encrypts and authenticates web communication in transit.',
      questions: [
        {
          q: 'Which standard port serves encrypted HTTPS web traffic?',
          options: ['22', '53', '80', '443'],
          answer: 3,
          explanation: 'Port 443 is the standard port for HTTPS (HTTP over TLS); port 80 is unencrypted HTTP.'
        },
        {
          q: 'What is the main role of DNS when you visit a website?',
          options: ['Encrypting form passwords', 'Translating domain names into IP addresses', 'Blocking spam emails', 'Compressing images'],
          answer: 1,
          explanation: 'DNS maps readable domain names to numeric IP addresses needed for routing.'
        },
        {
          q: 'What protection does HTTPS add beyond plain HTTP?',
          options: ['Guarantees the site has zero bugs', 'Encrypts traffic in transit and verifies server identity via TLS certificates', 'Makes HTML load without CSS', 'Replaces firewalls completely'],
          answer: 1,
          explanation: 'TLS provides confidentiality, integrity, and server authentication during transit.'
        },
        {
          q: 'Why do administrators close unused server ports in a firewall?',
          options: ['To save font storage', 'To reduce the attack surface exposed to untrusted networks', 'To speed up DNS typos', 'To disable HTTPS'],
          answer: 1,
          explanation: 'Every open port exposes a running service—closing unneeded ports limits possible entry points.'
        }
      ],
      exercise: 'Open your browser DevTools → Network tab on any website, click the main document request, and identify its Status Code, Remote Address, and at least one security header (like Strict-Transport-Security or Content-Security-Policy).',
      supplement: { label: 'Linux Journey Networking', url: 'https://linuxjourney.com/' }
    },
    {
      id: 'sm-sec-2',
      category: 'cybersecurity',
      categoryLabel: 'Cybersecurity',
      moduleNumber: 2,
      readTime: '6 min read',
      title: 'Authentication, Hashing & Password Hygiene',
      overview: 'Understand why secure apps never store plain-text passwords, how salting slows attackers down, and why MFA blocks account takeovers.',
      explanation: [
        'Storing raw passwords in a database is a catastrophic mistake: a single database leak instantly compromises every user—often across other sites too when people reuse passwords. Secure systems store a one-way cryptographic hash instead.',
        'Encryption is two-way (meant to be decrypted later with a key), whereas hashing is one-way. Even with hashing, attackers can precompute guesses for common passwords—so apps add a unique random salt per user and use intentionally slow algorithms like Argon2, bcrypt, or scrypt.',
        'On the user side, long unique passphrases paired with a password manager and multi-factor authentication (MFA) stop the vast majority of credential-stuffing and phishing attempts.'
      ],
      concepts: [
        { term: 'Hashing vs Encryption', def: 'Hashes are one-way digests for verification; encryption is reversible with a key.' },
        { term: 'Salt', def: 'A unique random value combined with each password before hashing so identical passwords yield different hashes.' },
        { term: 'Slow Password Hashes', def: 'Algorithms like Argon2/scrypt/PBKDF2 intentionally slow down brute-force guessing.' },
        { term: 'MFA', def: 'Requiring a second proof (like an authenticator app or passkey) beyond a password.' }
      ],
      example: 'If two learners both pick the same password, a per-user random salt ensures their stored password digests look completely different—defeating precomputed rainbow tables.',
      code: {
        lang: 'python',
        label: 'Salted Password Hashing With Python stdlib',
        content: `import hashlib, hmac, os

def hash_password(password: str) -> tuple[bytes, bytes]:
    salt = os.urandom(16)  # Unique salt per user
    digest = hashlib.pbkdf2_hmac('sha256', password.encode(), salt, 310_000)
    return salt, digest

def verify_password(password: str, salt: bytes, expected: bytes) -> bool:
    check = hashlib.pbkdf2_hmac('sha256', password.encode(), salt, 310_000)
    return hmac.compare_digest(check, expected)  # Constant-time compare`
      },
      summary: 'Hash passwords with unique per-user salts and slow algorithms—never plain text or fast bare hashes—and protect logins with unique passphrases plus MFA.',
      questions: [
        {
          q: 'How does hashing differ fundamentally from encryption?',
          options: ['Hashing is two-way; encryption is one-way', 'Hashing is designed to be one-way; encryption is reversible with a key', 'They are identical terms', 'Hashing only works on numbers'],
          answer: 1,
          explanation: 'Passwords are verified by re-hashing the login attempt and comparing digests, never decrypting.'
        },
        {
          q: 'Why do secure apps attach a unique random salt to every user’s password?',
          options: ['To make passwords easier to remember', 'So identical passwords produce completely different hashes, thwarting precomputed tables', 'To shorten the hash length', 'To skip HTTPS'],
          answer: 1,
          explanation: 'Salts ensure attackers cannot reuse one precomputed lookup table across accounts.'
        },
        {
          q: 'Why is hmac.compare_digest preferred over == when comparing password digests?',
          options: ['It runs in constant time, reducing timing side-channel leaks', 'It accepts empty passwords', 'It deletes old salts', 'It prints debugging output'],
          answer: 0,
          explanation: 'Constant-time comparison avoids leaking how many leading bytes matched.'
        },
        {
          q: 'Which habit most strongly defends against password reuse breaches?',
          options: ['Adding "123" to one favorite password', 'Writing the same password backwards', 'Using unique long passwords in a manager plus MFA', 'Changing fonts on the login page'],
          answer: 2,
          explanation: 'Unique passwords prevent one site leak from unlocking your other accounts, and MFA adds another layer.'
        }
      ],
      exercise: 'Sketch the 4 steps of a safe login verification flow: (1) user submits credentials over HTTPS, (2) server fetches salt + stored hash, (3) server computes salted hash, (4) server verifies in constant time.',
      supplement: { label: 'OWASP Top 10 Guide', url: 'https://owasp.org/www-project-top-ten/' }
    },
    {
      id: 'sm-sec-3',
      category: 'cybersecurity',
      categoryLabel: 'Cybersecurity',
      moduleNumber: 3,
      readTime: '7 min read',
      title: 'Common Web Risks: XSS & SQL Injection',
      overview: 'See how untrusted user input turns into executable code in browsers or databases—and practice the exact fixes that stop both bugs.',
      explanation: [
        'Cross-Site Scripting (XSS) and SQL Injection (SQLi) share the same root mistake: mixing untrusted user input directly into code interpreted by a browser (HTML/JS) or a database (SQL).',
        'In XSS, an attacker submits something like a <script> tag into a comment box. If the app injects that raw string into innerHTML, other visitors’ browsers execute the script. Defend by escaping HTML output or using textContent alongside a strict Content Security Policy (CSP).',
        'In SQL Injection, concatenating user input into a SQL query string lets attackers alter the query logic (for example, bypassing a WHERE clause). The rock-solid fix is parameterized queries (prepared statements), which separate SQL structure from user-supplied data.'
      ],
      concepts: [
        { term: 'XSS (Cross-Site Scripting)', def: 'Injecting malicious script into web pages viewed by other users.' },
        { term: 'Output Encoding / textContent', def: 'Ensures browsers display special characters (<, >) as plain text, not tags.' },
        { term: 'SQL Injection', def: 'Manipulating database queries by inserting untrusted input directly as SQL syntax.' },
        { term: 'Parameterized Queries', def: 'Bind user input safely as data placeholders (?) so it can never alter query syntax.' }
      ],
      example: 'In PathPilot’s own Contact confirmation card and Weekly Planner, user-typed names and study notes are inserted via textContent or escaped HTML so pasting `<b>hello</b>` simply displays literally instead of executing markup.',
      code: {
        lang: 'javascript',
        label: 'Unsafe Concatenation vs Safe Separation',
        content: `// ❌ UNSAFE: mixing untrusted input directly into HTML
// commentEl.innerHTML = userComment;

// ✅ SAFE: browser treats input purely as text
commentEl.textContent = userComment;

// ❌ UNSAFE SQL: string concatenation invites SQL Injection
// const query = "SELECT * FROM users WHERE email = '" + email + "'";

// ✅ SAFE SQL: parameterized query keeps data separate from SQL
const query = "SELECT id, name FROM users WHERE email = ?";
db.execute(query, [email]);`
      },
      summary: 'Never concatenate untrusted input into HTML or SQL. Use textContent/escaping to prevent XSS and parameterized queries to stop SQL injection.',
      questions: [
        {
          q: 'What core mistake causes both XSS and SQL Injection?',
          options: ['Using dark mode', 'Mixing untrusted user input directly into executable markup or query code', 'Adding too many comments', 'Using HTTPS'],
          answer: 1,
          explanation: 'Both occur when browsers or databases interpret user data as instructions.'
        },
        {
          q: 'What is the most reliable primary defense against SQL Injection?',
          options: ['Hiding the login URL', 'Parameterized queries (prepared statements)', 'Renaming the database table', 'Changing button colors'],
          answer: 1,
          explanation: 'Parameterized queries ensure user values are always bound as data, never executable SQL.'
        },
        {
          q: 'Which DOM property prevents user-supplied text from executing as HTML tags?',
          options: ['innerHTML', 'outerHTML', 'textContent', 'document.write'],
          answer: 2,
          explanation: 'textContent renders characters literally without parsing HTML or scripts.'
        },
        {
          q: 'Why should security validation also run on the backend server when one exists?',
          options: ['Because CSS disables JS', 'Client-side checks improve UX but can be bypassed by direct HTTP requests', 'Browsers do not support forms', 'Servers cannot parse JSON'],
          answer: 1,
          explanation: 'Frontend validation helps honest users immediately; servers must still enforce trust boundaries.'
        }
      ],
      exercise: 'Write down one vulnerable snippet (either innerHTML or string-concatenated SQL) and rewrite it safely underneath, adding a 1-sentence comment explaining why the fix works.',
      supplement: { label: 'PortSwigger Web Security Academy', url: 'https://portswigger.net/web-security' }
    }
  ];

  const STUDY_MAP = Object.fromEntries(STUDY_MODULES.map((m) => [m.id, m]));

  /* ------------------------------------------------------------------------
     Global Application State
     ------------------------------------------------------------------------ */
  const state = {
    heroPath: 'ai-ml',
    milestones: safeReadJSON(STORAGE_KEYS.milestones, {}),
    quizStep: 0,
    quizAnswers: {},
    quizView: 'questions', // 'questions' | 'result'
    lastQuizResult: safeReadJSON(STORAGE_KEYS.quizResult, null),
    plannerTasks: initPlannerTasks(),
    plannerStatusFilter: 'all',
    plannerPathFilter: 'all',
    savedProjects: safeReadJSON(STORAGE_KEYS.savedProjects, []),
    currentProjectId: null,
    savedResources: safeReadJSON(STORAGE_KEYS.savedResources, []),
    resourcePathFilter: 'all',
    resourceTypeFilter: 'all',
    resourceSearch: '',
    resourceSavedOnly: false,
    completedLessons: safeReadJSON(STORAGE_KEYS.completedLessons, []),
    lessonQuizAnswers: safeReadJSON(STORAGE_KEYS.lessonQuizAnswers, {}),
    studyCategoryFilter: 'all',
    studyStatusFilter: 'all',
    studySearch: '',
    expandedModules: {},
    activeLessonId: null,
    activeDrawerLessonId: null,
    activeDrawerTask: null,
    activeModalPath: null,
    lastFocusedEl: null,
    confirmCallback: null
  };

  function initPlannerTasks() {
    const initialized = localStorage.getItem(STORAGE_KEYS.plannerInit);
    if (!initialized) {
      // Friendly editable starter week for first-time visitors (never fakes user stats).
      const starter = PATH_MAP['web-dev'].sampleWeek.map((item) => ({
        id: uid(),
        day: item.day,
        dayNumber: item.dayNumber || null,
        lessonId: item.lessonId || null,
        title: item.title,
        path: 'web-dev',
        duration: item.duration,
        priority: item.priority,
        note: item.note,
        done: false
      }));
      safeWriteJSON(STORAGE_KEYS.plannerTasks, starter);
      try {
        localStorage.setItem(STORAGE_KEYS.plannerInit, 'true');
      } catch (err) {}
      return starter;
    }
    const stored = safeReadJSON(STORAGE_KEYS.plannerTasks, []);
    return Array.isArray(stored) ? stored : [];
  }

  /* ------------------------------------------------------------------------
     Toast Notification Helper
     ------------------------------------------------------------------------ */
  const toastRegion = document.getElementById('toastRegion');

  function showToast(message, actionLabel, actionHandler) {
    const toast = document.createElement('div');
    toast.className = 'toast';

    const textSpan = document.createElement('span');
    textSpan.textContent = message;
    toast.appendChild(textSpan);

    if (actionLabel && typeof actionHandler === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-action';
      btn.textContent = actionLabel;
      btn.addEventListener('click', () => {
        actionHandler();
        toast.remove();
      });
      toast.appendChild(btn);
    }

    toastRegion.appendChild(toast);
    window.setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 4200);
  }

  /* ------------------------------------------------------------------------
     Custom Accessible Confirmation Modal
     ------------------------------------------------------------------------ */
  const confirmModal = document.getElementById('confirmModal');
  const confirmTitle = document.getElementById('confirmTitle');
  const confirmMessage = document.getElementById('confirmMessage');
  const confirmCancelBtn = document.getElementById('confirmCancelBtn');
  const confirmOkBtn = document.getElementById('confirmOkBtn');
  const confirmBackdrop = document.getElementById('confirmModalBackdrop');

  function openConfirm({ title, message, okLabel = 'Confirm', onConfirm }) {
    state.lastFocusedEl = document.activeElement;
    state.confirmCallback = onConfirm;
    confirmTitle.textContent = title;
    confirmMessage.textContent = message;
    confirmOkBtn.textContent = okLabel;
    confirmModal.hidden = false;
    document.body.style.overflow = 'hidden';
    confirmOkBtn.focus();
  }

  function closeConfirm() {
    confirmModal.hidden = true;
    state.confirmCallback = null;
    if (roadmapModal.hidden && (!lessonDrawer || lessonDrawer.hidden)) {
      document.body.style.overflow = '';
    }
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
    }
  }

  confirmCancelBtn.addEventListener('click', closeConfirm);
  confirmBackdrop.addEventListener('click', closeConfirm);
  confirmOkBtn.addEventListener('click', () => {
    const fn = state.confirmCallback;
    closeConfirm();
    if (typeof fn === 'function') fn();
  });

  /* ------------------------------------------------------------------------
     Theme Toggle (Light-First Default + Persisted Dark Mode)
     ------------------------------------------------------------------------ */
  const themeToggle = document.getElementById('themeToggle');

  function applyTheme(theme) {
    const normalized = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', normalized);
    themeToggle.setAttribute('aria-pressed', normalized === 'dark' ? 'true' : 'false');
    themeToggle.setAttribute(
      'aria-label',
      normalized === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
    );
    try {
      localStorage.setItem(STORAGE_KEYS.theme, normalized);
    } catch (err) {}
  }

  applyTheme(document.documentElement.getAttribute('data-theme') || 'light');

  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    showToast(next === 'dark' ? 'Dark mode enabled' : 'Light mode enabled');
  });

  /* ------------------------------------------------------------------------
     Header Scroll State, Mobile Nav & Active Section Highlight
     ------------------------------------------------------------------------ */
  const siteHeader = document.getElementById('siteHeader');
  const navToggle = document.getElementById('navToggle');
  const mobileMenu = document.getElementById('mobileMenu');

  function setMobileMenuOpen(isOpen) {
    navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    mobileMenu.hidden = !isOpen;
  }

  navToggle.addEventListener('click', () => {
    const expanded = navToggle.getAttribute('aria-expanded') === 'true';
    setMobileMenuOpen(!expanded);
  });

  mobileMenu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMobileMenuOpen(false));
  });

  window.addEventListener('scroll', () => {
    siteHeader.classList.toggle('scrolled', window.scrollY > 12);
  }, { passive: true });

  // Active nav link observer
  const navLinks = Array.from(document.querySelectorAll('.desktop-nav .nav-link'));
  const observedSections = navLinks
    .map((a) => document.querySelector(a.getAttribute('href')))
    .filter(Boolean);

  if ('IntersectionObserver' in window && observedSections.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = '#' + entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle('active', link.getAttribute('href') === id);
            });
          }
        });
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );
    observedSections.forEach((sec) => navObserver.observe(sec));
  }

  /* ------------------------------------------------------------------------
     Scroll-Reveal Animation Observer
     ------------------------------------------------------------------------ */
  function initScrollReveal() {
    const revealEls = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    revealEls.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------------------
     Hero Interactive Dashboard Preview
     ------------------------------------------------------------------------ */
  const heroPreviewTabs = document.getElementById('heroPreviewTabs');
  const heroPreviewBody = document.getElementById('heroPreviewBody');

  function renderHeroPreview() {
    heroPreviewTabs.innerHTML = PATHS.map(
      (path) => `
      <button
        type="button"
        role="tab"
        aria-selected="${path.id === state.heroPath}"
        class="preview-tab ${path.id === state.heroPath ? 'active' : ''}"
        data-hero-path="${path.id}"
      >${escapeHTML(path.shortName)}</button>
    `
    ).join('');

    const active = PATH_MAP[state.heroPath] || PATHS[0];
    const barHeights = active.previewBars
      .map((pct, i) => `<span style="height: ${Math.max(22, Math.round((pct / 100) * 44))}%" title="${DAYS[i]}"></span>`)
      .join('');

    heroPreviewBody.innerHTML = `
      <div class="preview-head">
        <div class="preview-track-info">
          <div class="preview-track-icon" style="background: var(--gradient-brand);">
            ${ICONS[active.id]}
          </div>
          <div>
            <h3>${escapeHTML(active.name)}</h3>
            <span>${escapeHTML(active.tools.slice(0, 4).join(' • '))}</span>
          </div>
        </div>
        <span class="preview-stage-pill">${escapeHTML(active.stage)}</span>
      </div>

      <div class="preview-roadmap-list">
        ${active.phases
          .map(
            (phase, idx) => `
          <div class="preview-milestone">
            <span class="preview-phase-tag">Phase ${idx + 1}</span>
            <span class="preview-milestone-title">${escapeHTML(phase.items[0])}</span>
          </div>`
          )
          .join('')}
      </div>

      <div class="preview-project-box">
        <div>
          <span class="preview-project-label">Starter Project Idea</span>
          <strong class="preview-project-title">${escapeHTML(active.starterProject)}</strong>
        </div>
        <div class="preview-week-mini" aria-label="Sample weekly rhythm">
          ${barHeights}
        </div>
      </div>
    `;
  }

  heroPreviewTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-hero-path]');
    if (!btn) return;
    state.heroPath = btn.getAttribute('data-hero-path');
    renderHeroPreview();
  });

  /* ------------------------------------------------------------------------
     Five Learning Paths Cards & Roadmap Modal
     ------------------------------------------------------------------------ */
  const pathsGrid = document.getElementById('pathsGrid');
  const roadmapModal = document.getElementById('roadmapModal');
  const roadmapModalBody = document.getElementById('roadmapModalBody');
  const roadmapModalBackdrop = document.getElementById('roadmapModalBackdrop');
  const roadmapCloseBtn = document.getElementById('roadmapCloseBtn');

  function getMilestoneProgress(path) {
    let total = 0;
    let checked = 0;
    path.phases.forEach((phase, pIdx) => {
      phase.items.forEach((_, iIdx) => {
        total += 1;
        const key = `${path.id}_${pIdx}_${iIdx}`;
        if (state.milestones[key]) checked += 1;
      });
    });
    const pct = total ? Math.round((checked / total) * 100) : 0;
    return { total, checked, pct };
  }

  function renderPathsGrid() {
    const pathCards = PATHS.map((path) => {
      const prog = getMilestoneProgress(path);
      return `
        <article class="path-card ${path.accentClass}">
          <div class="path-card-top">
            <div class="path-icon-badge">${ICONS[path.id]}</div>
            <span class="path-stage-badge">${escapeHTML(path.stage)}</span>
          </div>
          <div>
            <h3>${escapeHTML(path.name)}</h3>
            <p class="path-card-summary">${escapeHTML(path.summary)}</p>
          </div>
          <ul class="path-topics">
            ${path.highlights
              .map((h) => `<li>${ICONS.check}<span>${escapeHTML(h)}</span></li>`)
              .join('')}
          </ul>
          <div class="tool-pills">
            ${path.tools.map((t) => `<span class="tool-pill">${escapeHTML(t)}</span>`).join('')}
          </div>
          <div class="path-progress-mini">
            <div class="path-progress-meta">
              <span>Roadmap checklist</span>
              <span>${prog.checked} / ${prog.total} done</span>
            </div>
            <div class="mini-progress-track">
              <div class="mini-progress-fill" style="width:${prog.pct}%"></div>
            </div>
          </div>
          <div class="path-card-actions">
            <button type="button" class="btn btn-primary btn-sm" data-open-roadmap="${path.id}">
              View Roadmap
            </button>
            <button type="button" class="btn btn-secondary btn-sm" data-quick-plan="${path.id}">
              Plan Week
            </button>
            <button type="button" class="btn btn-ghost btn-sm btn-study-link" data-quick-study="${path.id}">
              Study 3 Beginner Lessons &rarr;
            </button>
          </div>
        </article>
      `;
    }).join('');

    const quizCtaCard = `
      <article class="path-cta-card">
        <div>
          <span class="section-eyebrow eyebrow-light">Not Sure Yet?</span>
          <h3>Let your interests guide the first step.</h3>
          <p>
            Compare all five learning tracks in under two minutes with our transparent,
            six-question career discovery quiz.
          </p>
        </div>
        <div>
          <a href="#quiz" class="btn btn-cta-light btn-block">
            Take the Discovery Quiz &rarr;
          </a>
        </div>
      </article>
    `;

    pathsGrid.innerHTML = pathCards + quizCtaCard;
  }

  function renderRoadmapModalContent(pathId) {
    const path = PATH_MAP[pathId];
    if (!path) return;
    const prog = getMilestoneProgress(path);

    roadmapModalBody.innerHTML = `
      <div class="roadmap-header">
        <div class="path-icon-badge" style="background: var(--gradient-brand);">${ICONS[path.id]}</div>
        <div>
          <h2 id="roadmapModalTitle">${escapeHTML(path.name)} Roadmap</h2>
          <p>${escapeHTML(path.summary)}</p>
        </div>
      </div>

      <div class="roadmap-progress-box">
        <div class="roadmap-progress-head">
          <span>Your Milestone Checklist Progress</span>
          <span id="modalProgressText">${prog.checked} of ${prog.total} completed (${prog.pct}%)</span>
        </div>
        <div class="mini-progress-track">
          <div class="mini-progress-fill" id="modalProgressBar" style="width:${prog.pct}%"></div>
        </div>
      </div>

      ${path.phases
        .map(
          (phase, pIdx) => `
        <div class="roadmap-phase">
          <h3>${escapeHTML(phase.title)}</h3>
          <div class="milestone-check-list">
            ${phase.items
              .map((item, iIdx) => {
                const key = `${path.id}_${pIdx}_${iIdx}`;
                const checked = Boolean(state.milestones[key]);
                return `
                  <label class="milestone-check-item ${checked ? 'checked' : ''}">
                    <input
                      type="checkbox"
                      class="task-checkbox"
                      data-milestone-key="${key}"
                      ${checked ? 'checked' : ''}
                    />
                    <span>${escapeHTML(item)}</span>
                  </label>
                `;
              })
              .join('')}
          </div>
        </div>`
        )
        .join('')}

      <div class="roadmap-tools-row">
        <h4>Core Toolset</h4>
        <div class="tool-pills">
          ${path.tools.map((t) => `<span class="tool-pill">${escapeHTML(t)}</span>`).join('')}
        </div>
      </div>

      <div class="roadmap-modal-actions">
        <button type="button" class="btn btn-primary btn-sm" data-modal-action="study" data-path="${path.id}">
          Study Lessons
        </button>
        <button type="button" class="btn btn-secondary btn-sm" data-modal-action="plan" data-path="${path.id}">
          Load Starter Week in Planner
        </button>
        <button type="button" class="btn btn-secondary btn-sm" data-modal-action="projects" data-path="${path.id}">
          Explore Project Ideas
        </button>
        <button type="button" class="btn btn-secondary btn-sm" data-modal-action="resources" data-path="${path.id}">
          Browse Free Resources
        </button>
      </div>
    `;
  }

  function openRoadmapModal(pathId) {
    if (!PATH_MAP[pathId]) return;
    state.lastFocusedEl = document.activeElement;
    state.activeModalPath = pathId;
    renderRoadmapModalContent(pathId);
    roadmapModal.hidden = false;
    document.body.style.overflow = 'hidden';
    roadmapCloseBtn.focus();
  }

  function closeRoadmapModal() {
    roadmapModal.hidden = true;
    state.activeModalPath = null;
    document.body.style.overflow = '';
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
    }
  }

  roadmapCloseBtn.addEventListener('click', closeRoadmapModal);
  roadmapModalBackdrop.addEventListener('click', closeRoadmapModal);

  roadmapModalBody.addEventListener('change', (e) => {
    const cb = e.target.closest('[data-milestone-key]');
    if (!cb || !state.activeModalPath) return;
    const key = cb.getAttribute('data-milestone-key');
    if (cb.checked) {
      state.milestones[key] = true;
    } else {
      delete state.milestones[key];
    }
    safeWriteJSON(STORAGE_KEYS.milestones, state.milestones);
    cb.closest('.milestone-check-item').classList.toggle('checked', cb.checked);

    const prog = getMilestoneProgress(PATH_MAP[state.activeModalPath]);
    const textEl = document.getElementById('modalProgressText');
    const barEl = document.getElementById('modalProgressBar');
    if (textEl) textEl.textContent = `${prog.checked} of ${prog.total} completed (${prog.pct}%)`;
    if (barEl) barEl.style.width = `${prog.pct}%`;
    renderPathsGrid();
  });

  roadmapModalBody.addEventListener('click', (e) => {
    const actionBtn = e.target.closest('[data-modal-action]');
    if (!actionBtn) return;
    const action = actionBtn.getAttribute('data-modal-action');
    const pathId = actionBtn.getAttribute('data-path');
    closeRoadmapModal();
    if (action === 'study') {
      jumpToStudyForPath(pathId);
    } else if (action === 'plan') {
      requestLoadPreset(pathId);
    } else if (action === 'projects') {
      jumpToProjectsForPath(pathId);
    } else if (action === 'resources') {
      jumpToResourcesForPath(pathId);
    }
  });

  pathsGrid.addEventListener('click', (e) => {
    const openBtn = e.target.closest('[data-open-roadmap]');
    if (openBtn) {
      openRoadmapModal(openBtn.getAttribute('data-open-roadmap'));
      return;
    }
    const studyBtn = e.target.closest('[data-quick-study]');
    if (studyBtn) {
      jumpToStudyForPath(studyBtn.getAttribute('data-quick-study'));
      return;
    }
    const planBtn = e.target.closest('[data-quick-plan]');
    if (planBtn) {
      requestLoadPreset(planBtn.getAttribute('data-quick-plan'));
    }
  });

  // Footer path buttons open the corresponding roadmap modal
  document.querySelectorAll('[data-open-path]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openRoadmapModal(btn.getAttribute('data-open-path'));
    });
  });

  // Global Escape handler for modals, drawer & mobile nav
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!confirmModal.hidden) {
      closeConfirm();
    } else if (lessonDrawer && !lessonDrawer.hidden) {
      closeLessonDrawer();
    } else if (!roadmapModal.hidden) {
      closeRoadmapModal();
    } else if (navToggle.getAttribute('aria-expanded') === 'true') {
      setMobileMenuOpen(false);
    }
  });

  /* ------------------------------------------------------------------------
     Cross-Feature Navigation Helpers
     ------------------------------------------------------------------------ */
  function jumpToSection(id) {
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function jumpToProjectsForPath(pathId) {
    projectPathFilter.value = pathId;
    projectLevelFilter.value = 'all';
    projectScopeFilter.value = 'all';
    generateProjectIdea(true);
    jumpToSection('projects');
    showToast(`Filtered project ideas for ${PATH_MAP[pathId].name}`);
  }

  function jumpToResourcesForPath(pathId) {
    state.resourcePathFilter = pathId;
    state.resourceSavedOnly = false;
    state.resourceTypeFilter = 'all';
    resourceTypeFilter.value = 'all';
    resourceSavedToggle.setAttribute('aria-pressed', 'false');
    renderResourcePathPills();
    renderResources();
    jumpToSection('resources');
    showToast(`Showing free resources for ${PATH_MAP[pathId].name}`);
  }

  function jumpToStudyForPath(pathId) {
    state.studyCategoryFilter = pathId;
    state.studyStatusFilter = 'all';
    state.studySearch = '';
    state.activeLessonId = null;
    if (studySearch) studySearch.value = '';
    if (clearStudySearch) clearStudySearch.hidden = true;
    document.querySelectorAll('.study-status-tab').forEach((btn) => {
      const active = btn.getAttribute('data-study-status') === 'all';
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    renderStudySection();
    jumpToSection('study-materials');
    showToast(`Showing beginner study lessons for ${PATH_MAP[pathId].name}`);
  }

  /* ------------------------------------------------------------------------
     Interactive Career Discovery Quiz
     ------------------------------------------------------------------------ */
  const quizContainer = document.getElementById('quizContainer');

  function computeQuizResult(answers) {
    const totals = {};
    PATHS.forEach((p) => {
      totals[p.id] = 0;
    });
    QUIZ_QUESTIONS.forEach((q, qIdx) => {
      const optIdx = answers[qIdx];
      if (optIdx === undefined) return;
      const opt = q.options[optIdx];
      Object.entries(opt.scores).forEach(([pathId, weight]) => {
        totals[pathId] = (totals[pathId] || 0) + weight;
      });
    });

    const grandTotal = Object.values(totals).reduce((sum, n) => sum + n, 0) || 1;
    const ranked = PATHS.map((path) => ({
      id: path.id,
      name: path.name,
      score: totals[path.id],
      percent: Math.round((totals[path.id] / grandTotal) * 100)
    })).sort((a, b) => b.score - a.score);

    return {
      topId: ranked[0].id,
      runnerUpId: ranked[1].id,
      ranked,
      completedAt: new Date().toISOString()
    };
  }

  function renderQuiz() {
    if (state.quizView === 'result' && state.lastQuizResult) {
      const res = state.lastQuizResult;
      const top = PATH_MAP[res.topId] || PATHS[0];
      const runner = PATH_MAP[res.runnerUpId] || PATHS[1];
      const topEntry = res.ranked.find((r) => r.id === top.id) || res.ranked[0];

      quizContainer.innerHTML = `
        <div class="quiz-result-banner">
          <div class="quiz-result-left">
            <div class="path-icon-badge" style="background: var(--gradient-brand);">
              ${ICONS[top.id]}
            </div>
            <div>
              <span class="quiz-result-badge">Top Quiz Alignment</span>
              <h3 class="quiz-result-title">${escapeHTML(top.name)}</h3>
              <p class="quiz-hint" style="margin:0;">${escapeHTML(top.stage)}</p>
            </div>
          </div>
          <div class="quiz-result-score">
            <strong>${topEntry.percent}%</strong>
            <span>Score Share</span>
          </div>
        </div>

        <p class="quiz-result-desc">${escapeHTML(top.quizSummary)}</p>

        <h4 class="breakdown-title">Your Answer Alignment Breakdown</h4>
        <div class="breakdown-list">
          ${res.ranked
            .map(
              (item) => `
            <div class="breakdown-row">
              <span class="breakdown-label">${escapeHTML(item.name)}</span>
              <div class="breakdown-track">
                <div class="breakdown-fill" style="width: ${item.percent}%"></div>
              </div>
              <span class="breakdown-pct">${item.percent}%</span>
            </div>`
            )
            .join('')}
        </div>

        <p class="runner-up-note">
          <strong>Runner-up fit:</strong> Based on your answers,
          <strong>${escapeHTML(runner.name)}</strong> is also worth exploring alongside ${escapeHTML(top.name)}.
        </p>

        <div class="quiz-result-actions">
          <button type="button" class="btn btn-primary btn-sm" data-quiz-action="roadmap" data-path="${top.id}">
            Open ${escapeHTML(top.name)} Roadmap
          </button>
          <button type="button" class="btn btn-secondary btn-sm" data-quiz-action="plan" data-path="${top.id}">
            Load Starter Week
          </button>
          <button type="button" class="btn btn-secondary btn-sm" data-quiz-action="projects" data-path="${top.id}">
            Explore Projects
          </button>
          <button type="button" class="btn btn-secondary btn-sm" data-quiz-action="study" data-path="${top.id}">
            Study Lessons
          </button>
          <button type="button" class="btn btn-secondary btn-sm" data-quiz-action="resources" data-path="${top.id}">
            Browse Resources
          </button>
          <button type="button" class="btn btn-ghost btn-sm" data-quiz-action="retake">
            Retake Quiz
          </button>
        </div>
      `;
      return;
    }

    const q = QUIZ_QUESTIONS[state.quizStep];
    const selectedIdx = state.quizAnswers[state.quizStep];
    const progressPct = Math.round(((state.quizStep + (selectedIdx !== undefined ? 1 : 0)) / QUIZ_QUESTIONS.length) * 100);
    const isLast = state.quizStep === QUIZ_QUESTIONS.length - 1;
    const letters = ['A', 'B', 'C', 'D'];

    quizContainer.innerHTML = `
      <div class="quiz-top-bar">
        <span class="quiz-step-label">Question ${state.quizStep + 1} of ${QUIZ_QUESTIONS.length}</span>
        <div class="quiz-dots" aria-hidden="true">
          ${QUIZ_QUESTIONS.map((_, idx) => {
            const cls = idx === state.quizStep ? 'active' : state.quizAnswers[idx] !== undefined ? 'done' : '';
            return `<span class="quiz-dot ${cls}"></span>`;
          }).join('')}
        </div>
      </div>

      <div class="quiz-progress-track" aria-hidden="true">
        <div class="quiz-progress-fill" style="width:${progressPct}%"></div>
      </div>

      <h3 class="quiz-question">${escapeHTML(q.question)}</h3>
      <p class="quiz-hint">${escapeHTML(q.hint)}</p>

      <div class="quiz-options" role="radiogroup" aria-label="${escapeHTML(q.question)}">
        ${q.options
          .map(
            (opt, idx) => `
          <button
            type="button"
            role="radio"
            aria-checked="${selectedIdx === idx}"
            class="quiz-option ${selectedIdx === idx ? 'selected' : ''}"
            data-option-idx="${idx}"
          >
            <span class="option-letter">${letters[idx]}</span>
            <span class="option-text">
              <strong>${escapeHTML(opt.label)}</strong>
              <span>${escapeHTML(opt.desc)}</span>
            </span>
          </button>`
          )
          .join('')}
      </div>

      <div class="quiz-nav">
        <button type="button" class="btn btn-secondary btn-sm" data-quiz-nav="prev" ${state.quizStep === 0 ? 'disabled' : ''}>
          &larr; Previous
        </button>
        <div class="quiz-nav-right">
          ${state.lastQuizResult ? '<button type="button" class="btn btn-ghost btn-sm" data-quiz-action="show-last">View Last Result</button>' : ''}
          <button type="button" class="btn btn-primary btn-sm" data-quiz-nav="next" ${selectedIdx === undefined ? 'disabled' : ''}>
            ${isLast ? 'See My Match' : 'Next Question →'}
          </button>
        </div>
      </div>
    `;
  }

  quizContainer.addEventListener('click', (e) => {
    const optBtn = e.target.closest('[data-option-idx]');
    if (optBtn) {
      state.quizAnswers[state.quizStep] = Number(optBtn.getAttribute('data-option-idx'));
      renderQuiz();
      return;
    }

    const navBtn = e.target.closest('[data-quiz-nav]');
    if (navBtn) {
      const dir = navBtn.getAttribute('data-quiz-nav');
      if (dir === 'prev' && state.quizStep > 0) {
        state.quizStep -= 1;
        renderQuiz();
      } else if (dir === 'next' && state.quizAnswers[state.quizStep] !== undefined) {
        if (state.quizStep < QUIZ_QUESTIONS.length - 1) {
          state.quizStep += 1;
          renderQuiz();
        } else {
          state.lastQuizResult = computeQuizResult(state.quizAnswers);
          safeWriteJSON(STORAGE_KEYS.quizResult, state.lastQuizResult);
          state.quizView = 'result';
          renderQuiz();
          showToast(`Top match calculated: ${PATH_MAP[state.lastQuizResult.topId].name}`);
        }
      }
      return;
    }

    const actionBtn = e.target.closest('[data-quiz-action]');
    if (!actionBtn) return;
    const action = actionBtn.getAttribute('data-quiz-action');
    const pathId = actionBtn.getAttribute('data-path');

    if (action === 'retake') {
      state.quizStep = 0;
      state.quizAnswers = {};
      state.quizView = 'questions';
      renderQuiz();
    } else if (action === 'show-last') {
      state.quizView = 'result';
      renderQuiz();
    } else if (action === 'roadmap') {
      openRoadmapModal(pathId);
    } else if (action === 'plan') {
      requestLoadPreset(pathId);
    } else if (action === 'projects') {
      jumpToProjectsForPath(pathId);
    } else if (action === 'study') {
      jumpToStudyForPath(pathId);
    } else if (action === 'resources') {
      jumpToResourcesForPath(pathId);
    }
  });

  /* ------------------------------------------------------------------------
     Weekly Study Planner
     ------------------------------------------------------------------------ */
  const presetPathSelect = document.getElementById('presetPathSelect');
  const loadPresetBtn = document.getElementById('loadPresetBtn');
  const toggleTaskFormBtn = document.getElementById('toggleTaskFormBtn');
  const printPlannerBtn = document.getElementById('printPlannerBtn');
  const clearPlannerBtn = document.getElementById('clearPlannerBtn');

  const taskFormPanel = document.getElementById('taskFormPanel');
  const taskForm = document.getElementById('taskForm');
  const taskFormHeading = document.getElementById('taskFormHeading');
  const taskEditId = document.getElementById('taskEditId');
  const taskTitle = document.getElementById('taskTitle');
  const taskPath = document.getElementById('taskPath');
  const taskDay = document.getElementById('taskDay');
  const taskDuration = document.getElementById('taskDuration');
  const taskPriority = document.getElementById('taskPriority');
  const taskNotes = document.getElementById('taskNotes');
  const taskLessonId = document.getElementById('taskLessonId');
  const taskCloseBtn = document.getElementById('taskCloseBtn');
  const taskCancelBtn = document.getElementById('taskCancelBtn');
  const taskSubmitBtn = document.getElementById('taskSubmitBtn');
  const taskFormError = document.getElementById('taskFormError');

  const plannerFilterPath = document.getElementById('plannerFilterPath');
  const plannerFilterCount = document.getElementById('plannerFilterCount');
  const plannerGrid = document.getElementById('plannerGrid');

  const statTotalHours = document.getElementById('statTotalHours');
  const statTotalSessions = document.getElementById('statTotalSessions');
  const statTasksDone = document.getElementById('statTasksDone');
  const statDoneMinutes = document.getElementById('statDoneMinutes');
  const statCompletion = document.getElementById('statCompletion');
  const statCompletionBar = document.getElementById('statCompletionBar');
  const dailyMixChart = document.getElementById('dailyMixChart');

  function populateTaskLessonSelect(pathId, selectedVal = 'auto') {
    if (!taskLessonId) return;
    const mods = STUDY_MODULES.filter((m) => m.category === pathId);
    taskLessonId.innerHTML =
      `<option value="auto">Auto-match by topic</option>` +
      `<option value="none">None (Browse Library)</option>` +
      mods
        .map(
          (m) => `<option value="${m.id}">Module ${m.moduleNumber}: ${escapeHTML(m.title)}</option>`
        )
        .join('');
    const valid = ['auto', 'none', ...mods.map((m) => m.id)];
    taskLessonId.value = valid.includes(selectedVal) ? selectedVal : 'auto';
  }

  taskPath.addEventListener('change', () => {
    populateTaskLessonSelect(taskPath.value, 'auto');
  });

  function savePlannerTasks() {
    safeWriteJSON(STORAGE_KEYS.plannerTasks, state.plannerTasks);
  }

  function openTaskForm({ day = 'Mon', task = null } = {}) {
    taskFormError.hidden = true;
    taskFormError.textContent = '';

    if (task) {
      taskFormHeading.textContent = 'Edit Study Session';
      taskSubmitBtn.textContent = 'Update Session';
      taskEditId.value = task.id;
      taskTitle.value = task.title;
      taskPath.value = task.path;
      taskDay.value = task.day;
      taskDuration.value = String(task.duration);
      taskPriority.value = task.priority;
      taskNotes.value = task.note || '';
      populateTaskLessonSelect(task.path, task.lessonId || 'auto');
    } else {
      taskFormHeading.textContent = 'Add Study Session';
      taskSubmitBtn.textContent = 'Save Session';
      taskEditId.value = '';
      taskTitle.value = '';
      const defaultPath = state.plannerPathFilter !== 'all' ? state.plannerPathFilter : presetPathSelect.value;
      taskPath.value = defaultPath;
      taskDay.value = day;
      taskDuration.value = '60';
      taskPriority.value = 'Core';
      taskNotes.value = '';
      populateTaskLessonSelect(defaultPath, 'auto');
    }

    taskFormPanel.hidden = false;
    toggleTaskFormBtn.setAttribute('aria-expanded', 'true');
    taskFormPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    taskTitle.focus();
  }

  function closeTaskForm() {
    taskFormPanel.hidden = true;
    toggleTaskFormBtn.setAttribute('aria-expanded', 'false');
    taskEditId.value = '';
  }

  function renderPlannerStats() {
    const allTasks = state.plannerTasks;
    const totalMin = allTasks.reduce((sum, t) => sum + Number(t.duration || 0), 0);
    const doneTasks = allTasks.filter((t) => t.done);
    const doneMin = doneTasks.reduce((sum, t) => sum + Number(t.duration || 0), 0);
    const rate = allTasks.length ? Math.round((doneTasks.length / allTasks.length) * 100) : 0;

    statTotalHours.textContent = `${(totalMin / 60).toFixed(1)} hrs`;
    statTotalSessions.textContent = `${allTasks.length} session${allTasks.length === 1 ? '' : 's'} scheduled`;
    statTasksDone.textContent = `${doneTasks.length} / ${allTasks.length}`;
    statDoneMinutes.textContent = `${doneMin} min completed`;
    statCompletion.textContent = `${rate}%`;
    statCompletionBar.style.width = `${rate}%`;

    const dayMinutes = DAYS.map((d) =>
      allTasks.filter((t) => t.day === d).reduce((sum, t) => sum + Number(t.duration || 0), 0)
    );
    const maxMin = Math.max(...dayMinutes, 60);

    dailyMixChart.innerHTML = DAYS.map((day, idx) => {
      const mins = dayMinutes[idx];
      const heightPct = mins > 0 ? Math.max(14, Math.round((mins / maxMin) * 100)) : 8;
      return `
        <div class="mix-col" title="${DAY_NAMES[day]}: ${mins} min">
          <span class="mix-bar ${mins === 0 ? 'empty' : ''}" style="height: ${heightPct}%"></span>
          <span class="mix-day">${day[0]}</span>
        </div>
      `;
    }).join('');
  }

  /* Match a planner task strictly to a shared STUDY_MODULES entry.
     Returns null when a custom task has no relevant lesson so we never
     display unrelated content. */
  const LESSON_KEYWORD_RULES = [
    { id: 'sm-ai-1', path: 'ai-ml', keywords: ['feature', 'label', 'supervised', 'numpy', 'bayes', 'train/test', 'linear regression', 'how ml'] },
    { id: 'sm-ai-2', path: 'ai-ml', keywords: ['accuracy', 'precision', 'recall', 'f1', 'confusion', 'spam', 'metric', 'evaluat', 'model error'] },
    { id: 'sm-ai-3', path: 'ai-ml', keywords: ['overfit', 'underfit', 'generaliz', 'cross-validation', 'tree depth', 'bias'] },
    { id: 'sm-web-1', path: 'web-dev', keywords: ['html', 'semantic', 'aria', 'keyboard focus', 'accessible', 'landmark', 'label'] },
    { id: 'sm-web-2', path: 'web-dev', keywords: ['css', 'flexbox', 'flex', 'grid', 'layout', 'responsive card', 'spacing'] },
    { id: 'sm-web-3', path: 'web-dev', keywords: ['javascript', 'dom', 'event', 'validation', 'localstorage', 'map/filter', 'mini project'] },
    { id: 'sm-ds-1', path: 'data-science', keywords: ['pandas', 'clean', 'missing value', 'csv', 'duplicate', 'nan', 'wrangl'] },
    { id: 'sm-ds-2', path: 'data-science', keywords: ['sql', 'join', 'group by', 'having', 'where', 'query'] },
    { id: 'sm-ds-3', path: 'data-science', keywords: ['chart', 'seaborn', 'exploratory', 'histogram', 'median', 'visual', 'case study'] },
    { id: 'sm-ux-1', path: 'ui-ux', keywords: ['hierarchy', 'typography', 'spacing', 'type scale', 'proximity', '8px', 'button & input'] },
    { id: 'sm-ux-2', path: 'ui-ux', keywords: ['wireframe', 'user flow', 'friction', 'usability', 'audit', 'app flow'] },
    { id: 'sm-ux-3', path: 'ui-ux', keywords: ['contrast', 'wcag', 'color', 'focus state', 'accessib', 'a11y'] },
    { id: 'sm-sec-1', path: 'cybersecurity', keywords: ['dns', 'http', 'https', 'tls', 'port', 'header', 'network', 'linux'] },
    { id: 'sm-sec-2', path: 'cybersecurity', keywords: ['password', 'hash', 'salt', 'mfa', 'auth', 'encryption'] },
    { id: 'sm-sec-3', path: 'cybersecurity', keywords: ['xss', 'sql injection', 'sqli', 'owasp', 'portswigger', 'vulnerability', 'web security'] }
  ];

  function resolveLessonForTask(task) {
    if (!task) return null;
    if (task.lessonId === 'none') return null;
    if (task.lessonId && STUDY_MAP[task.lessonId]) {
      return STUDY_MAP[task.lessonId];
    }
    const text = `${task.title || ''} ${task.note || ''}`.toLowerCase();
    for (const rule of LESSON_KEYWORD_RULES) {
      if (rule.path !== task.path) continue;
      if (rule.keywords.some((kw) => text.includes(kw))) {
        return STUDY_MAP[rule.id] || null;
      }
    }
    return null;
  }

  function renderPlanner() {
    renderPlannerStats();

    const filtered = state.plannerTasks.filter((task) => {
      const pathOk = state.plannerPathFilter === 'all' || task.path === state.plannerPathFilter;
      const statusOk =
        state.plannerStatusFilter === 'all' ||
        (state.plannerStatusFilter === 'done' && task.done) ||
        (state.plannerStatusFilter === 'pending' && !task.done);
      return pathOk && statusOk;
    });

    plannerFilterCount.textContent = `Showing ${filtered.length} session${filtered.length === 1 ? '' : 's'}`;

    const dayCols = DAYS.map((day) => {
      const tasksForDay = filtered.filter((t) => t.day === day);
      const dayMins = tasksForDay.reduce((sum, t) => sum + Number(t.duration || 0), 0);

      const tasksHTML = tasksForDay.length
        ? tasksForDay
            .map((task) => {
              const pName = PATH_MAP[task.path] ? PATH_MAP[task.path].shortName : task.path;
              const priClass = `badge-priority-${task.priority.toLowerCase()}`;
              const matchedLesson = resolveLessonForTask(task);
              const lessonDone = matchedLesson ? isLessonCompleted(matchedLesson.id) : false;

              const studyControlHTML = matchedLesson
                ? `
                  <div class="task-study-row">
                    <button
                      type="button"
                      class="task-study-btn"
                      data-open-task-lesson="${task.id}"
                      aria-label="Open study material: ${escapeHTML(matchedLesson.title)}"
                    >
                      <span aria-hidden="true">📖</span>
                      <span>Study Material</span>
                    </button>
                    ${lessonDone ? `<span class="task-lesson-done" title="Linked lesson completed in Study Materials">${ICONS.check} Lesson Done</span>` : ''}
                  </div>
                `
                : `
                  <div class="task-study-row">
                    <button
                      type="button"
                      class="task-study-btn is-browse"
                      data-browse-study-path="${escapeHTML(task.path)}"
                      aria-label="Browse Study Materials library for ${escapeHTML(pName)}"
                    >
                      <span aria-hidden="true">📖</span>
                      <span>Browse Study Materials</span>
                    </button>
                  </div>
                `;

              return `
                <article class="task-card ${task.done ? 'completed' : ''}" data-task-id="${task.id}">
                  <div class="task-card-top">
                    <input
                      type="checkbox"
                      class="task-checkbox"
                      data-toggle-task="${task.id}"
                      aria-label="Mark '${escapeHTML(task.title)}' as ${task.done ? 'pending' : 'completed'}"
                      ${task.done ? 'checked' : ''}
                    />
                    <span class="task-card-title">${escapeHTML(task.title)}</span>
                  </div>
                  ${task.note ? `<p class="task-card-note">${escapeHTML(task.note)}</p>` : ''}
                  <div class="task-card-meta">
                    <div class="task-badges">
                      <span class="mini-badge badge-path">${escapeHTML(pName)}</span>
                      <span class="mini-badge badge-duration">${task.duration}m</span>
                      <span class="mini-badge ${priClass}">${escapeHTML(task.priority)}</span>
                    </div>
                    <div class="task-actions">
                      <button type="button" class="task-icon-btn" data-edit-task="${task.id}" aria-label="Edit session">${ICONS.edit}</button>
                      <button type="button" class="task-icon-btn delete" data-delete-task="${task.id}" aria-label="Delete session">${ICONS.trash}</button>
                    </div>
                  </div>
                  ${studyControlHTML}
                </article>
              `;
            })
            .join('')
        : `<div class="empty-day">No matching sessions</div>`;

      return `
        <section class="day-column" aria-label="${DAY_NAMES[day]} schedule">
          <div class="day-header">
            <h3 class="day-title">${DAY_NAMES[day]}</h3>
            <div class="day-meta">
              <span class="day-minutes">${dayMins}m</span>
              <button type="button" class="day-add-btn" data-add-day="${day}" aria-label="Add session on ${DAY_NAMES[day]}">
                ${ICONS.plus}
              </button>
            </div>
          </div>
          <div class="day-tasks">${tasksHTML}</div>
        </section>
      `;
    }).join('');

    const tipCard = `
      <aside class="planner-tip-card">
        <h3>Weekly Planning Tip</h3>
        <p>
          Click <strong>📖 Study Material</strong> on any task card to open its linked lesson
          right beside your schedule. Task checkmarks and lesson completion stay tracked separately.
        </p>
        <a href="#study-materials" class="step-link">Browse full Study Library &rarr;</a>
      </aside>
    `;

    plannerGrid.innerHTML = dayCols + tipCard;
  }

  function applyPresetWeek(pathId) {
    const path = PATH_MAP[pathId];
    if (!path) return;
    state.plannerTasks = path.sampleWeek.map((item) => ({
      id: uid(),
      day: item.day,
      dayNumber: item.dayNumber || null,
      lessonId: item.lessonId || null,
      title: item.title,
      path: path.id,
      duration: item.duration,
      priority: item.priority,
      note: item.note,
      done: false
    }));
    state.plannerPathFilter = 'all';
    state.plannerStatusFilter = 'all';
    plannerFilterPath.value = 'all';
    presetPathSelect.value = pathId;
    document.querySelectorAll('.filter-tab').forEach((btn) => {
      const active = btn.getAttribute('data-status') === 'all';
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    savePlannerTasks();
    renderPlanner();
    jumpToSection('planner');
    showToast(`Loaded starter week for ${path.name}`);
  }

  function requestLoadPreset(pathId) {
    const path = PATH_MAP[pathId];
    if (!path) return;
    if (state.plannerTasks.length === 0) {
      applyPresetWeek(pathId);
      return;
    }
    openConfirm({
      title: `Load ${path.name} starter week?`,
      message: 'This will replace your current weekly planner sessions with the predefined template for this path.',
      okLabel: 'Replace Schedule',
      onConfirm: () => applyPresetWeek(pathId)
    });
  }

  toggleTaskFormBtn.addEventListener('click', () => {
    if (taskFormPanel.hidden) {
      openTaskForm();
    } else {
      closeTaskForm();
    }
  });

  taskCloseBtn.addEventListener('click', closeTaskForm);
  taskCancelBtn.addEventListener('click', closeTaskForm);

  loadPresetBtn.addEventListener('click', () => {
    requestLoadPreset(presetPathSelect.value);
  });

  printPlannerBtn.addEventListener('click', () => {
    window.print();
  });

  clearPlannerBtn.addEventListener('click', () => {
    if (state.plannerTasks.length === 0) {
      showToast('Your weekly planner is already empty.');
      return;
    }
    openConfirm({
      title: 'Clear all study sessions?',
      message: 'All scheduled tasks in your Mon–Sun planner will be removed from local storage.',
      okLabel: 'Clear Week',
      onConfirm: () => {
        state.plannerTasks = [];
        savePlannerTasks();
        renderPlanner();
        showToast('Weekly planner cleared');
      }
    });
  });

  taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const titleVal = taskTitle.value.trim();
    if (titleVal.length < 3) {
      taskFormError.textContent = 'Please enter a session title of at least 3 characters.';
      taskFormError.hidden = false;
      taskTitle.focus();
      return;
    }
    taskFormError.hidden = true;

    const editId = taskEditId.value;
    const selectedLesson = taskLessonId ? taskLessonId.value : 'auto';
    const payload = {
      title: titleVal,
      path: taskPath.value,
      day: taskDay.value,
      duration: Number(taskDuration.value),
      priority: taskPriority.value,
      note: taskNotes.value.trim(),
      lessonId: selectedLesson === 'auto' ? null : selectedLesson
    };

    if (editId) {
      const idx = state.plannerTasks.findIndex((t) => t.id === editId);
      if (idx !== -1) {
        state.plannerTasks[idx] = { ...state.plannerTasks[idx], ...payload };
        showToast('Study session updated');
      }
    } else {
      state.plannerTasks.push({ id: uid(), ...payload, done: false });
      showToast(`Added session to ${DAY_NAMES[payload.day]}`);
    }

    savePlannerTasks();
    renderPlanner();
    closeTaskForm();
  });

  document.querySelectorAll('.filter-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.plannerStatusFilter = btn.getAttribute('data-status');
      document.querySelectorAll('.filter-tab').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      renderPlanner();
    });
  });

  plannerFilterPath.addEventListener('change', () => {
    state.plannerPathFilter = plannerFilterPath.value;
    renderPlanner();
  });

  plannerGrid.addEventListener('change', (e) => {
    const cb = e.target.closest('[data-toggle-task]');
    if (!cb) return;
    const id = cb.getAttribute('data-toggle-task');
    const task = state.plannerTasks.find((t) => t.id === id);
    if (!task) return;
    task.done = cb.checked;
    savePlannerTasks();
    renderPlanner();
  });

  plannerGrid.addEventListener('click', (e) => {
    const lessonBtn = e.target.closest('[data-open-task-lesson]');
    if (lessonBtn) {
      const task = state.plannerTasks.find((t) => t.id === lessonBtn.getAttribute('data-open-task-lesson'));
      if (!task) return;
      const lesson = resolveLessonForTask(task);
      if (lesson) {
        openLessonDrawer(lesson.id, task);
      } else {
        jumpToStudyForPath(task.path);
      }
      return;
    }
    const browseBtn = e.target.closest('[data-browse-study-path]');
    if (browseBtn) {
      jumpToStudyForPath(browseBtn.getAttribute('data-browse-study-path'));
      return;
    }
    const addBtn = e.target.closest('[data-add-day]');
    if (addBtn) {
      openTaskForm({ day: addBtn.getAttribute('data-add-day') });
      return;
    }
    const editBtn = e.target.closest('[data-edit-task]');
    if (editBtn) {
      const task = state.plannerTasks.find((t) => t.id === editBtn.getAttribute('data-edit-task'));
      if (task) openTaskForm({ task });
      return;
    }
    const delBtn = e.target.closest('[data-delete-task]');
    if (delBtn) {
      const id = delBtn.getAttribute('data-delete-task');
      state.plannerTasks = state.plannerTasks.filter((t) => t.id !== id);
      savePlannerTasks();
      renderPlanner();
      showToast('Study session removed');
    }
  });

  /* ------------------------------------------------------------------------
     Project Idea Generator
     ------------------------------------------------------------------------ */
  const projectPathFilter = document.getElementById('projectPathFilter');
  const projectLevelFilter = document.getElementById('projectLevelFilter');
  const projectScopeFilter = document.getElementById('projectScopeFilter');
  const generateProjectBtn = document.getElementById('generateProjectBtn');
  const toggleSavedProjectsBtn = document.getElementById('toggleSavedProjectsBtn');
  const savedProjectsCount = document.getElementById('savedProjectsCount');
  const projectCardOutput = document.getElementById('projectCardOutput');
  const savedProjectsPanel = document.getElementById('savedProjectsPanel');
  const closeSavedProjectsBtn = document.getElementById('closeSavedProjectsBtn');
  const savedProjectsList = document.getElementById('savedProjectsList');

  function getFilteredProjects() {
    const pathVal = projectPathFilter.value;
    const levelVal = projectLevelFilter.value;
    const scopeVal = projectScopeFilter.value;
    return PROJECTS.filter(
      (p) =>
        (pathVal === 'all' || p.path === pathVal) &&
        (levelVal === 'all' || p.level === levelVal) &&
        (scopeVal === 'all' || p.scope === scopeVal)
    );
  }

  function renderProjectCard(project, poolSize, animate = false) {
    if (!project) {
      projectCardOutput.innerHTML = `
        <div class="empty-state">
          <h3>No exact match for that filter combination</h3>
          <p>Try broadening the skill level or project scope to see matching ideas from our 30-project bank.</p>
          <button type="button" class="btn btn-primary btn-sm" id="resetProjectFiltersBtn">Reset Filters</button>
        </div>
      `;
      return;
    }

    const pInfo = PATH_MAP[project.path];
    const isSaved = state.savedProjects.includes(project.id);
    const levelClass = `badge-level-${project.level.toLowerCase()}`;

    projectCardOutput.innerHTML = `
      <article class="project-card ${animate ? 'shuffle-anim' : ''}">
        <div class="project-meta-row">
          <div class="project-badges">
            <span class="badge-lg badge-path">${escapeHTML(pInfo.name)}</span>
            <span class="badge-lg ${levelClass}">${escapeHTML(project.level)}</span>
            <span class="badge-lg badge-scope">${escapeHTML(project.scope)}</span>
          </div>
          <span class="project-pool-note">${poolSize} matching idea${poolSize === 1 ? '' : 's'}</span>
        </div>

        <h3 class="project-title">${escapeHTML(project.title)}</h3>
        <p class="project-summary">${escapeHTML(project.summary)}</p>

        <div class="project-detail-grid">
          <div class="project-detail-box">
            <h4>Core Features Checklist</h4>
            <ul class="feature-list">
              ${project.features.map((f) => `<li>${ICONS.check}<span>${escapeHTML(f)}</span></li>`).join('')}
            </ul>
          </div>

          <div class="project-detail-box">
            <h4>Suggested Stack &amp; Outcome</h4>
            <div class="tool-pills">
              ${project.stack.map((s) => `<span class="tool-pill">${escapeHTML(s)}</span>`).join('')}
            </div>
            <p class="outcome-text">${escapeHTML(project.outcome)}</p>
            <div class="stretch-box">
              <strong>Stretch goal:</strong> ${escapeHTML(project.stretch)}
            </div>
          </div>
        </div>

        <div class="project-actions-row">
          <button type="button" class="btn btn-primary btn-sm" data-proj-action="shuffle">
            Another Matching Idea
          </button>
          <button type="button" class="btn btn-secondary btn-sm" data-proj-action="save" data-proj-id="${project.id}">
            ${ICONS.bookmark}
            <span>${isSaved ? 'Saved Idea' : 'Save Idea'}</span>
          </button>
          <button type="button" class="btn btn-secondary btn-sm" data-proj-action="plan" data-proj-id="${project.id}">
            ${ICONS.plus}
            <span>Add Starter Task to Planner</span>
          </button>
        </div>
      </article>
    `;
  }

  function generateProjectIdea(animate = true) {
    const pool = getFilteredProjects();
    if (pool.length === 0) {
      state.currentProjectId = null;
      renderProjectCard(null, 0, false);
      return;
    }

    let candidates = pool;
    if (pool.length > 1 && state.currentProjectId) {
      candidates = pool.filter((p) => p.id !== state.currentProjectId);
    }
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    state.currentProjectId = chosen.id;
    renderProjectCard(chosen, pool.length, animate);
  }

  function renderSavedProjects() {
    savedProjectsCount.textContent = String(state.savedProjects.length);
    const items = state.savedProjects.map((id) => PROJECTS.find((p) => p.id === id)).filter(Boolean);

    if (items.length === 0) {
      savedProjectsList.innerHTML = `<p style="color: var(--text-muted); font-size:0.9rem;">No saved project ideas yet. Click "Save Idea" on any generated project to keep it here.</p>`;
      return;
    }

    savedProjectsList.innerHTML = items
      .map(
        (proj) => `
      <div class="saved-item-card">
        <div class="task-badges">
          <span class="mini-badge badge-path">${escapeHTML(PATH_MAP[proj.path].shortName)}</span>
          <span class="mini-badge badge-duration">${escapeHTML(proj.level)}</span>
          <span class="mini-badge badge-priority-project">${escapeHTML(proj.scope)}</span>
        </div>
        <h4>${escapeHTML(proj.title)}</h4>
        <p>${escapeHTML(proj.summary)}</p>
        <div class="saved-item-actions">
          <button type="button" class="btn btn-secondary btn-sm" data-saved-view="${proj.id}">View</button>
          <button type="button" class="btn btn-ghost btn-sm" data-saved-plan="${proj.id}">+ Planner</button>
          <button type="button" class="btn btn-ghost btn-sm btn-danger-ghost" data-saved-remove="${proj.id}">Remove</button>
        </div>
      </div>
    `
      )
      .join('');
  }

  function toggleSaveProject(projectId) {
    const idx = state.savedProjects.indexOf(projectId);
    if (idx === -1) {
      state.savedProjects.push(projectId);
      showToast('Project idea saved locally');
    } else {
      state.savedProjects.splice(idx, 1);
      showToast('Removed from saved ideas');
    }
    safeWriteJSON(STORAGE_KEYS.savedProjects, state.savedProjects);
    renderSavedProjects();
    const current = PROJECTS.find((p) => p.id === state.currentProjectId);
    if (current) renderProjectCard(current, getFilteredProjects().length, false);
  }

  function addProjectToPlanner(projectId) {
    const project = PROJECTS.find((p) => p.id === projectId);
    if (!project) return;
    state.plannerTasks.push({
      id: uid(),
      day: 'Sat',
      title: `Start project: ${project.title}`,
      path: project.path,
      duration: 90,
      priority: 'Project',
      note: project.features[0],
      done: false
    });
    savePlannerTasks();
    renderPlanner();
    showToast('Added starter project task to Saturday', 'View Planner', () => {
      jumpToSection('planner');
    });
  }

  generateProjectBtn.addEventListener('click', () => generateProjectIdea(true));
  projectPathFilter.addEventListener('change', () => generateProjectIdea(true));
  projectLevelFilter.addEventListener('change', () => generateProjectIdea(true));
  projectScopeFilter.addEventListener('change', () => generateProjectIdea(true));

  toggleSavedProjectsBtn.addEventListener('click', () => {
    const isHidden = savedProjectsPanel.hidden;
    savedProjectsPanel.hidden = !isHidden;
    toggleSavedProjectsBtn.setAttribute('aria-expanded', isHidden ? 'true' : 'false');
  });

  closeSavedProjectsBtn.addEventListener('click', () => {
    savedProjectsPanel.hidden = true;
    toggleSavedProjectsBtn.setAttribute('aria-expanded', 'false');
  });

  projectCardOutput.addEventListener('click', (e) => {
    if (e.target.closest('#resetProjectFiltersBtn')) {
      projectPathFilter.value = 'all';
      projectLevelFilter.value = 'all';
      projectScopeFilter.value = 'all';
      generateProjectIdea(true);
      return;
    }
    const btn = e.target.closest('[data-proj-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-proj-action');
    const id = btn.getAttribute('data-proj-id');
    if (action === 'shuffle') generateProjectIdea(true);
    if (action === 'save') toggleSaveProject(id);
    if (action === 'plan') addProjectToPlanner(id);
  });

  savedProjectsList.addEventListener('click', (e) => {
    const viewBtn = e.target.closest('[data-saved-view]');
    if (viewBtn) {
      const proj = PROJECTS.find((p) => p.id === viewBtn.getAttribute('data-saved-view'));
      if (proj) {
        state.currentProjectId = proj.id;
        renderProjectCard(proj, getFilteredProjects().length || 1, true);
        projectCardOutput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }
    const planBtn = e.target.closest('[data-saved-plan]');
    if (planBtn) {
      addProjectToPlanner(planBtn.getAttribute('data-saved-plan'));
      return;
    }
    const rmBtn = e.target.closest('[data-saved-remove]');
    if (rmBtn) {
      toggleSaveProject(rmBtn.getAttribute('data-saved-remove'));
    }
  });

  /* ------------------------------------------------------------------------
     Study Materials & Learning Library (15 Interactive Beginner Modules)
     ------------------------------------------------------------------------ */
  const studyCompletedCount = document.getElementById('studyCompletedCount');
  const studyTotalCount = document.getElementById('studyTotalCount');
  const studyProgressPercent = document.getElementById('studyProgressPercent');
  const studyProgressBar = document.getElementById('studyProgressBar');
  const studyProgressFill = document.getElementById('studyProgressFill');
  const studyCategoryProgress = document.getElementById('studyCategoryProgress');
  const lessonReaderPanel = document.getElementById('lessonReaderPanel');
  const studyLibraryControls = document.getElementById('studyLibraryControls');
  const studySearch = document.getElementById('studySearch');
  const clearStudySearch = document.getElementById('clearStudySearch');
  const studyCategoryPills = document.getElementById('studyCategoryPills');
  const studyResultCount = document.getElementById('studyResultCount');
  const studyModulesGrid = document.getElementById('studyModulesGrid');

  function isLessonCompleted(lessonId) {
    return state.completedLessons.includes(lessonId);
  }

  function saveStudyProgress() {
    safeWriteJSON(STORAGE_KEYS.completedLessons, state.completedLessons);
  }

  function saveLessonQuizState() {
    safeWriteJSON(STORAGE_KEYS.lessonQuizAnswers, state.lessonQuizAnswers);
  }

  function toggleLessonCompleted(lessonId) {
    const idx = state.completedLessons.indexOf(lessonId);
    const mod = STUDY_MAP[lessonId];
    if (idx === -1) {
      state.completedLessons.push(lessonId);
      if (mod) showToast(`Completed: ${mod.title}`);
    } else {
      state.completedLessons.splice(idx, 1);
      if (mod) showToast(`Marked as not completed: ${mod.title}`);
    }
    saveStudyProgress();
    renderStudyProgress();
    renderStudyModules();
    renderPlanner();
    if (state.activeLessonId === lessonId) {
      renderLessonReader(lessonId);
    }
    if (state.activeDrawerLessonId === lessonId && !lessonDrawer.hidden) {
      renderLessonDrawer(lessonId);
    }
  }

  function addStudyItemToPlanner(lessonId, kind = 'lesson') {
    const mod = STUDY_MAP[lessonId];
    if (!mod) return;
    const isExercise = kind === 'exercise';
    state.plannerTasks.push({
      id: uid(),
      day: isExercise ? 'Fri' : 'Wed',
      lessonId: mod.id,
      title: isExercise ? `Exercise: ${mod.title}` : `Study: ${mod.title}`,
      path: mod.category,
      duration: isExercise ? 45 : 30,
      priority: isExercise ? 'Project' : 'Core',
      note: isExercise ? mod.exercise.slice(0, 110) : `${mod.categoryLabel} • Module ${mod.moduleNumber} (${mod.readTime})`,
      done: false
    });
    savePlannerTasks();
    renderPlanner();
    showToast(
      `Added ${isExercise ? 'exercise' : 'lesson'} to Weekly Planner`,
      'View Planner',
      () => jumpToSection('planner')
    );
  }

  function renderStudyProgress() {
    const total = STUDY_MODULES.length;
    const doneCount = STUDY_MODULES.filter((m) => isLessonCompleted(m.id)).length;
    const pct = total ? Math.round((doneCount / total) * 100) : 0;

    studyCompletedCount.textContent = String(doneCount);
    studyTotalCount.textContent = String(total);
    studyProgressPercent.textContent = `${pct}%`;
    studyProgressBar.setAttribute('aria-valuenow', String(pct));
    studyProgressFill.style.width = `${pct}%`;

    studyCategoryProgress.innerHTML = PATHS.map((path) => {
      const mods = STUDY_MODULES.filter((m) => m.category === path.id);
      const done = mods.filter((m) => isLessonCompleted(m.id)).length;
      const cPct = mods.length ? Math.round((done / mods.length) * 100) : 0;
      const isActive = state.studyCategoryFilter === path.id;
      return `
        <button
          type="button"
          class="cat-prog-pill ${isActive ? 'active' : ''}"
          data-study-cat-jump="${path.id}"
          aria-pressed="${isActive}"
        >
          <div class="cat-prog-head">
            <span>${escapeHTML(path.shortName)}</span>
            <span class="cat-prog-count">${done}/${mods.length}</span>
          </div>
          <div class="cat-prog-bar" aria-hidden="true">
            <span style="width:${cPct}%"></span>
          </div>
        </button>
      `;
    }).join('');
  }

  function renderStudyCategoryPills() {
    const categories = [
      { id: 'all', label: 'All Categories' },
      { id: 'ai-ml', label: 'AI & ML' },
      { id: 'web-dev', label: 'Web Development' },
      { id: 'data-science', label: 'Data Science' },
      { id: 'ui-ux', label: 'UI/UX Design' },
      { id: 'cybersecurity', label: 'Cybersecurity' }
    ];
    studyCategoryPills.innerHTML = categories
      .map(
        (cat) => `
      <button
        type="button"
        role="tab"
        aria-selected="${state.studyCategoryFilter === cat.id}"
        class="path-pill-btn ${state.studyCategoryFilter === cat.id ? 'active' : ''}"
        data-study-cat="${cat.id}"
      >${escapeHTML(cat.label)}</button>`
      )
      .join('');
  }

  function getFilteredStudyModules() {
    const q = state.studySearch.trim().toLowerCase();
    return STUDY_MODULES.filter((mod) => {
      const catOk = state.studyCategoryFilter === 'all' || mod.category === state.studyCategoryFilter;
      const done = isLessonCompleted(mod.id);
      const statusOk =
        state.studyStatusFilter === 'all' ||
        (state.studyStatusFilter === 'completed' && done) ||
        (state.studyStatusFilter === 'todo' && !done);
      const searchOk =
        !q ||
        mod.title.toLowerCase().includes(q) ||
        mod.overview.toLowerCase().includes(q) ||
        mod.summary.toLowerCase().includes(q) ||
        mod.categoryLabel.toLowerCase().includes(q) ||
        mod.exercise.toLowerCase().includes(q) ||
        mod.concepts.some(
          (c) => c.term.toLowerCase().includes(q) || c.def.toLowerCase().includes(q)
        );
      return catOk && statusOk && searchOk;
    });
  }

  function renderStudyModules() {
    const matches = getFilteredStudyModules();
    studyResultCount.textContent = `Showing ${matches.length} of ${STUDY_MODULES.length} modules`;

    if (matches.length === 0) {
      studyModulesGrid.innerHTML = `
        <div class="empty-state">
          <h3>No matching study modules found</h3>
          <p>Try clearing your search term or switching category and completion filters.</p>
          <button type="button" class="btn btn-primary btn-sm" id="resetStudyFiltersBtn">Clear Filters</button>
        </div>
      `;
      return;
    }

    studyModulesGrid.innerHTML = matches
      .map((mod) => {
        const pathInfo = PATH_MAP[mod.category];
        const done = isLessonCompleted(mod.id);
        const expanded = Boolean(state.expandedModules[mod.id]);
        const qAnswers = state.lessonQuizAnswers[mod.id] || {};
        const answeredCount = Object.keys(qAnswers).length;

        return `
          <article class="module-card ${pathInfo.accentClass} ${done ? 'is-completed' : ''}" data-module-id="${mod.id}">
            <div class="module-card-top">
              <div class="module-badges">
                <span class="mini-badge badge-path">${escapeHTML(mod.categoryLabel)}</span>
                <span class="mini-badge badge-duration">Module ${mod.moduleNumber}</span>
                ${done ? `<span class="module-done-badge">${ICONS.check} Done</span>` : ''}
              </div>
              <span class="module-read-time">${escapeHTML(mod.readTime)}</span>
            </div>

            <h3>${escapeHTML(mod.title)}</h3>
            <p class="module-overview">${escapeHTML(mod.overview)}</p>

            <div class="module-preview-meta">
              <span>${mod.concepts.length} key concepts</span>
              <span>•</span>
              <span>${mod.questions.length} practice Qs${answeredCount ? ` (${answeredCount} answered)` : ''}</span>
            </div>

            <div class="module-expand-body" id="expand-${mod.id}" ${expanded ? '' : 'hidden'}>
              <div>
                <h4>Important Concepts</h4>
                <ul class="module-mini-list">
                  ${mod.concepts
                    .map((c) => `<li>${ICONS.check}<span><strong>${escapeHTML(c.term)}:</strong> ${escapeHTML(c.def)}</span></li>`)
                    .join('')}
                </ul>
              </div>
              <div>
                <h4>Quick Summary</h4>
                <p>${escapeHTML(mod.summary)}</p>
              </div>
              <div class="module-exercise-snip">
                <strong>Mini-Exercise:</strong> ${escapeHTML(mod.exercise)}
              </div>
            </div>

            <div class="module-card-actions">
              <button type="button" class="btn btn-primary btn-sm" data-read-lesson="${mod.id}">
                ${done ? 'Review Lesson' : 'Read Lesson'}
              </button>
              <button
                type="button"
                class="btn btn-secondary btn-sm module-expand-toggle"
                data-expand-lesson="${mod.id}"
                aria-expanded="${expanded}"
                aria-controls="expand-${mod.id}"
              >
                <span>${expanded ? 'Hide Details' : 'Preview'}</span>
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M6 9l6 6 6-6"></path>
                </svg>
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-sm"
                data-quick-toggle-lesson="${mod.id}"
                title="${done ? 'Mark lesson incomplete' : 'Mark lesson completed'}"
                aria-label="${done ? 'Mark lesson incomplete' : 'Mark lesson completed'}"
              >
                ${ICONS.check}
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderLessonReader(lessonId) {
    const mod = STUDY_MAP[lessonId];
    if (!mod) return;

    const index = STUDY_MODULES.findIndex((m) => m.id === lessonId);
    const prevMod = index > 0 ? STUDY_MODULES[index - 1] : null;
    const nextMod = index < STUDY_MODULES.length - 1 ? STUDY_MODULES[index + 1] : null;
    const done = isLessonCompleted(lessonId);
    const answers = state.lessonQuizAnswers[lessonId] || {};

    let correctCount = 0;
    let answeredCount = 0;
    mod.questions.forEach((q, qIdx) => {
      if (answers[qIdx] !== undefined) {
        answeredCount += 1;
        if (answers[qIdx] === q.answer) correctCount += 1;
      }
    });

    const codeHTML = mod.code
      ? `
        <div class="reader-section">
          <h3 class="reader-section-title">Code Example</h3>
          <div class="code-block-wrap">
            <div class="code-block-header">
              <span>${escapeHTML(mod.code.label)} (${escapeHTML(mod.code.lang)})</span>
              <button type="button" class="copy-code-btn" data-copy-code="${mod.id}">Copy code</button>
            </div>
            <pre><code>${escapeHTML(mod.code.content)}</code></pre>
          </div>
        </div>`
      : '';

    const supplementHTML = mod.supplement
      ? `
        <div class="reader-supplement">
          <span><strong>Want to go deeper?</strong> Official supplemental reference: ${escapeHTML(mod.supplement.label)}</span>
          <a href="${mod.supplement.url}" target="_blank" rel="noopener noreferrer" class="resource-link">
            <span>Open Guide</span>
            ${ICONS.external}
          </a>
        </div>`
      : '';

    lessonReaderPanel.innerHTML = `
      <div class="reader-topbar">
        <div class="reader-breadcrumb">
          <button type="button" class="btn btn-secondary btn-sm" data-reader-close>&larr; All Modules</button>
          <span>/</span>
          <span>${escapeHTML(mod.categoryLabel)}</span>
          <span>/</span>
          <strong>Module ${mod.moduleNumber}</strong>
        </div>
        <div class="reader-nav-pair">
          <button type="button" class="btn btn-secondary btn-sm" data-reader-plan="${mod.id}">
            ${ICONS.plus}
            <span>Add to Planner</span>
          </button>
          <button type="button" class="btn btn-sm ${done ? 'btn-completed-state' : 'btn-primary'}" data-reader-complete="${mod.id}">
            ${ICONS.check}
            <span>${done ? 'Completed' : 'Mark as Completed'}</span>
          </button>
        </div>
      </div>

      <div class="reader-body">
        <header class="reader-header">
          <div class="reader-header-meta">
            <span class="badge-lg badge-path">${escapeHTML(mod.categoryLabel)}</span>
            <span class="badge-lg badge-scope">Module ${mod.moduleNumber} of 3</span>
            <span class="module-read-time">${escapeHTML(mod.readTime)}</span>
            ${done ? `<span class="module-done-badge">${ICONS.check} Lesson Completed</span>` : ''}
          </div>
          <h2 class="reader-title">${escapeHTML(mod.title)}</h2>
          <p class="reader-lead">${escapeHTML(mod.overview)}</p>
        </header>

        <div class="reader-section reader-prose">
          <h3 class="reader-section-title">Concept Explanation</h3>
          ${mod.explanation.map((p) => `<p>${escapeHTML(p)}</p>`).join('')}
        </div>

        <div class="reader-section">
          <h3 class="reader-section-title">Important Concepts</h3>
          <div class="reader-concepts-grid">
            ${mod.concepts
              .map(
                (c) => `
              <div class="concept-tile">
                <strong>${escapeHTML(c.term)}</strong>
                <span>${escapeHTML(c.def)}</span>
              </div>`
              )
              .join('')}
          </div>
        </div>

        <div class="reader-section">
          <h3 class="reader-section-title">Practical Example</h3>
          <div class="reader-example-box">${escapeHTML(mod.example)}</div>
        </div>

        ${codeHTML}

        <div class="reader-section">
          <h3 class="reader-section-title">Key Summary</h3>
          <div class="reader-summary-box">${escapeHTML(mod.summary)}</div>
        </div>

        <div class="reader-section">
          <div class="practice-header-row">
            <h3 class="reader-section-title" style="margin-bottom:0;">Practice Questions</h3>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="practice-score-pill">Score: ${correctCount} / ${mod.questions.length} (${answeredCount} answered)</span>
              ${answeredCount > 0 ? `<button type="button" class="btn btn-ghost btn-sm" data-reset-lesson-quiz="${mod.id}">Retry Check</button>` : ''}
            </div>
          </div>

          <div class="practice-list">
            ${mod.questions
              .map((q, qIdx) => {
                const picked = answers[qIdx];
                const isAnswered = picked !== undefined;
                const isRight = picked === q.answer;
                return `
                  <div class="practice-card">
                    <p class="practice-q-text">${qIdx + 1}. ${escapeHTML(q.q)}</p>
                    <div class="practice-options">
                      ${q.options
                        .map((opt, optIdx) => {
                          let cls = 'practice-opt-btn';
                          if (isAnswered) {
                            if (optIdx === picked && optIdx === q.answer) cls += ' is-correct';
                            else if (optIdx === picked && optIdx !== q.answer) cls += ' is-wrong';
                            else if (optIdx === q.answer) cls += ' is-revealed';
                          }
                          return `
                            <button
                              type="button"
                              class="${cls}"
                              data-lesson-q="${qIdx}"
                              data-lesson-opt="${optIdx}"
                              data-lesson-id="${mod.id}"
                              ${isAnswered ? 'disabled' : ''}
                            >${escapeHTML(opt)}</button>`;
                        })
                        .join('')}
                    </div>
                    ${
                      isAnswered
                        ? `<div class="practice-explanation"><strong>${isRight ? 'Correct!' : 'Not quite.'}</strong> ${escapeHTML(q.explanation)}</div>`
                        : ''
                    }
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="reader-section">
          <h3 class="reader-section-title">Hands-On Mini Exercise</h3>
          <div class="reader-exercise-box">
            <p>${escapeHTML(mod.exercise)}</p>
            <div class="reader-exercise-actions">
              <button type="button" class="btn btn-primary btn-sm" data-reader-exercise="${mod.id}">
                ${ICONS.plus}
                <span>Add Exercise to Study Planner</span>
              </button>
              <button type="button" class="btn btn-secondary btn-sm" data-reader-complete="${mod.id}">
                ${done ? 'Completed ✓' : 'Mark Lesson Completed'}
              </button>
            </div>
          </div>
        </div>

        ${supplementHTML}
      </div>

      <div class="reader-footer-nav">
        <div class="reader-nav-pair">
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            ${prevMod ? `data-reader-jump="${prevMod.id}"` : 'disabled'}
          >
            &larr; ${prevMod ? escapeHTML(prevMod.moduleNumber === 3 ? `Prev: ${prevMod.categoryLabel}` : 'Previous Lesson') : 'First Lesson'}
          </button>
          <button
            type="button"
            class="btn btn-primary btn-sm"
            ${nextMod ? `data-reader-jump="${nextMod.id}"` : 'disabled'}
          >
            ${nextMod ? escapeHTML(nextMod.moduleNumber === 1 ? `Next: ${nextMod.categoryLabel}` : 'Next Lesson') : 'Last Lesson'} &rarr;
          </button>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-reader-close>Back to Library</button>
      </div>
    `;
  }

  function openLessonReader(lessonId) {
    if (!STUDY_MAP[lessonId]) return;
    state.activeLessonId = lessonId;
    renderLessonReader(lessonId);
    lessonReaderPanel.hidden = false;
    studyLibraryControls.hidden = true;
    lessonReaderPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function closeLessonReader() {
    state.activeLessonId = null;
    lessonReaderPanel.hidden = true;
    studyLibraryControls.hidden = false;
    renderStudyModules();
  }

  function renderStudySection() {
    renderStudyProgress();
    renderStudyCategoryPills();
    if (state.activeLessonId && STUDY_MAP[state.activeLessonId]) {
      renderLessonReader(state.activeLessonId);
      lessonReaderPanel.hidden = false;
      studyLibraryControls.hidden = true;
    } else {
      lessonReaderPanel.hidden = true;
      studyLibraryControls.hidden = false;
      renderStudyModules();
    }
  }

  studyCategoryProgress.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-study-cat-jump]');
    if (!btn) return;
    const cat = btn.getAttribute('data-study-cat-jump');
    state.studyCategoryFilter = state.studyCategoryFilter === cat ? 'all' : cat;
    if (state.activeLessonId) closeLessonReader();
    renderStudyProgress();
    renderStudyCategoryPills();
    renderStudyModules();
  });

  studyCategoryPills.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-study-cat]');
    if (!btn) return;
    state.studyCategoryFilter = btn.getAttribute('data-study-cat');
    renderStudyProgress();
    renderStudyCategoryPills();
    renderStudyModules();
  });

  studySearch.addEventListener('input', () => {
    state.studySearch = studySearch.value;
    clearStudySearch.hidden = state.studySearch.length === 0;
    renderStudyModules();
  });

  clearStudySearch.addEventListener('click', () => {
    studySearch.value = '';
    state.studySearch = '';
    clearStudySearch.hidden = true;
    renderStudyModules();
    studySearch.focus();
  });

  document.querySelectorAll('.study-status-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.studyStatusFilter = btn.getAttribute('data-study-status');
      document.querySelectorAll('.study-status-tab').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      renderStudyModules();
    });
  });

  studyModulesGrid.addEventListener('click', (e) => {
    if (e.target.closest('#resetStudyFiltersBtn')) {
      state.studyCategoryFilter = 'all';
      state.studyStatusFilter = 'all';
      state.studySearch = '';
      studySearch.value = '';
      clearStudySearch.hidden = true;
      document.querySelectorAll('.study-status-tab').forEach((b) => {
        const active = b.getAttribute('data-study-status') === 'all';
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      renderStudySection();
      return;
    }

    const readBtn = e.target.closest('[data-read-lesson]');
    if (readBtn) {
      openLessonReader(readBtn.getAttribute('data-read-lesson'));
      return;
    }

    const expandBtn = e.target.closest('[data-expand-lesson]');
    if (expandBtn) {
      const id = expandBtn.getAttribute('data-expand-lesson');
      state.expandedModules[id] = !state.expandedModules[id];
      renderStudyModules();
      return;
    }

    const quickToggle = e.target.closest('[data-quick-toggle-lesson]');
    if (quickToggle) {
      toggleLessonCompleted(quickToggle.getAttribute('data-quick-toggle-lesson'));
    }
  });

  lessonReaderPanel.addEventListener('click', (e) => {
    if (e.target.closest('[data-reader-close]')) {
      closeLessonReader();
      return;
    }

    const jumpBtn = e.target.closest('[data-reader-jump]');
    if (jumpBtn) {
      openLessonReader(jumpBtn.getAttribute('data-reader-jump'));
      return;
    }

    const completeBtn = e.target.closest('[data-reader-complete]');
    if (completeBtn) {
      toggleLessonCompleted(completeBtn.getAttribute('data-reader-complete'));
      return;
    }

    const planBtn = e.target.closest('[data-reader-plan]');
    if (planBtn) {
      addStudyItemToPlanner(planBtn.getAttribute('data-reader-plan'), 'lesson');
      return;
    }

    const exBtn = e.target.closest('[data-reader-exercise]');
    if (exBtn) {
      addStudyItemToPlanner(exBtn.getAttribute('data-reader-exercise'), 'exercise');
      return;
    }

    const copyBtn = e.target.closest('[data-copy-code]');
    if (copyBtn) {
      const mod = STUDY_MAP[copyBtn.getAttribute('data-copy-code')];
      if (!mod || !mod.code) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(mod.code.content).then(
          () => {
            copyBtn.textContent = 'Copied!';
            showToast('Code snippet copied to clipboard');
            window.setTimeout(() => { copyBtn.textContent = 'Copy code'; }, 1800);
          },
          () => showToast('Copy unavailable in this browser context')
        );
      } else {
        showToast('Select and copy the snippet manually');
      }
      return;
    }

    const optBtn = e.target.closest('[data-lesson-opt]');
    if (optBtn) {
      const lessonId = optBtn.getAttribute('data-lesson-id');
      const qIdx = Number(optBtn.getAttribute('data-lesson-q'));
      const optIdx = Number(optBtn.getAttribute('data-lesson-opt'));
      if (!state.lessonQuizAnswers[lessonId]) state.lessonQuizAnswers[lessonId] = {};
      state.lessonQuizAnswers[lessonId][qIdx] = optIdx;
      saveLessonQuizState();
      renderLessonReader(lessonId);
      return;
    }

    const resetQuizBtn = e.target.closest('[data-reset-lesson-quiz]');
    if (resetQuizBtn) {
      const lessonId = resetQuizBtn.getAttribute('data-reset-lesson-quiz');
      delete state.lessonQuizAnswers[lessonId];
      saveLessonQuizState();
      renderLessonReader(lessonId);
      showToast('Practice questions reset');
    }
  });

  /* ------------------------------------------------------------------------
     Planner Lesson Slide-Over Side Panel (Shared STUDY_MODULES Data)
     Opens directly over the Weekly Study Planner without redirecting away.
     ------------------------------------------------------------------------ */
  const lessonDrawer = document.getElementById('lessonDrawer');
  const lessonDrawerBackdrop = document.getElementById('lessonDrawerBackdrop');
  const lessonDrawerPanel = document.getElementById('lessonDrawerPanel');

  function renderLessonDrawer(lessonId) {
    const mod = STUDY_MAP[lessonId];
    if (!mod) return;

    const idx = STUDY_MODULES.findIndex((m) => m.id === lessonId);
    const prevMod = idx > 0 ? STUDY_MODULES[idx - 1] : null;
    const nextMod = idx < STUDY_MODULES.length - 1 ? STUDY_MODULES[idx + 1] : null;
    const done = isLessonCompleted(lessonId);
    const answers = state.lessonQuizAnswers[lessonId] || {};

    let correctCount = 0;
    let answeredCount = 0;
    mod.questions.forEach((q, qIdx) => {
      if (answers[qIdx] !== undefined) {
        answeredCount += 1;
        if (answers[qIdx] === q.answer) correctCount += 1;
      }
    });

    const taskCtx = state.activeDrawerTask;
    const contextBanner = taskCtx
      ? `
        <div class="drawer-task-context">
          <strong>Planner Task:</strong>
          <span>${escapeHTML(DAY_NAMES[taskCtx.day] || taskCtx.day)}${taskCtx.dayNumber ? ` (Day ${taskCtx.dayNumber})` : ''} — ${escapeHTML(taskCtx.title)}</span>
        </div>`
      : '';

    const codeHTML = mod.code
      ? `
        <div class="reader-section">
          <h3 class="reader-section-title">Code Example</h3>
          <div class="code-block-wrap">
            <div class="code-block-header">
              <span>${escapeHTML(mod.code.label)} (${escapeHTML(mod.code.lang)})</span>
              <button type="button" class="copy-code-btn" data-drawer-copy="${mod.id}">Copy code</button>
            </div>
            <pre><code>${escapeHTML(mod.code.content)}</code></pre>
          </div>
        </div>`
      : '';

    const supplementHTML = mod.supplement
      ? `
        <div class="reader-supplement">
          <span><strong>Supplemental guide:</strong> ${escapeHTML(mod.supplement.label)}</span>
          <a href="${mod.supplement.url}" target="_blank" rel="noopener noreferrer" class="resource-link">
            <span>Open Guide</span>
            ${ICONS.external}
          </a>
        </div>`
      : '';

    lessonDrawerPanel.innerHTML = `
      <div class="drawer-header-bar">
        <button type="button" class="btn btn-secondary btn-sm" data-drawer-close>
          &larr; Back to Planner
        </button>
        <div class="drawer-nav-group">
          <button type="button" class="btn btn-ghost btn-sm" data-drawer-open-library="${mod.id}">
            Open in Library
          </button>
          <button type="button" class="btn btn-sm ${done ? 'btn-completed-state' : 'btn-primary'}" data-drawer-complete="${mod.id}">
            ${ICONS.check}
            <span>${done ? 'Completed' : 'Mark as Completed'}</span>
          </button>
        </div>
      </div>

      <div class="drawer-scroll-body" id="drawerScrollBody">
        ${contextBanner}

        <header class="reader-header">
          <div class="reader-header-meta">
            <span class="badge-lg badge-path">${escapeHTML(mod.categoryLabel)}</span>
            <span class="badge-lg badge-scope">Module ${mod.moduleNumber} of 3</span>
            <span class="module-read-time">${escapeHTML(mod.readTime)}</span>
            ${done ? `<span class="module-done-badge">${ICONS.check} Lesson Completed</span>` : ''}
          </div>
          <h2 id="drawerLessonTitle" class="reader-title">${escapeHTML(mod.title)}</h2>
          <p class="reader-lead">${escapeHTML(mod.overview)}</p>
        </header>

        <div class="drawer-objectives-box">
          <h4>Learning Objectives</h4>
          <ul class="module-mini-list">
            ${mod.concepts
              .map((c) => `<li>${ICONS.check}<span>Understand <strong>${escapeHTML(c.term)}</strong>: ${escapeHTML(c.def)}</span></li>`)
              .join('')}
          </ul>
        </div>

        <div class="reader-section reader-prose">
          <h3 class="reader-section-title">Explanation</h3>
          ${mod.explanation.map((p) => `<p>${escapeHTML(p)}</p>`).join('')}
        </div>

        <div class="reader-section">
          <h3 class="reader-section-title">Important Concepts</h3>
          <div class="reader-concepts-grid">
            ${mod.concepts
              .map(
                (c) => `
              <div class="concept-tile">
                <strong>${escapeHTML(c.term)}</strong>
                <span>${escapeHTML(c.def)}</span>
              </div>`
              )
              .join('')}
          </div>
        </div>

        <div class="reader-section">
          <h3 class="reader-section-title">Practical Example</h3>
          <div class="reader-example-box">${escapeHTML(mod.example)}</div>
        </div>

        ${codeHTML}

        <div class="reader-section">
          <h3 class="reader-section-title">Key Summary</h3>
          <div class="reader-summary-box">${escapeHTML(mod.summary)}</div>
        </div>

        <div class="reader-section">
          <div class="practice-header-row">
            <h3 class="reader-section-title" style="margin-bottom:0;">Practice Questions</h3>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="practice-score-pill">Score: ${correctCount} / ${mod.questions.length} (${answeredCount} answered)</span>
              ${answeredCount > 0 ? `<button type="button" class="btn btn-ghost btn-sm" data-drawer-reset-quiz="${mod.id}">Retry Check</button>` : ''}
            </div>
          </div>

          <div class="practice-list">
            ${mod.questions
              .map((q, qIdx) => {
                const picked = answers[qIdx];
                const isAnswered = picked !== undefined;
                const isRight = picked === q.answer;
                return `
                  <div class="practice-card">
                    <p class="practice-q-text">${qIdx + 1}. ${escapeHTML(q.q)}</p>
                    <div class="practice-options">
                      ${q.options
                        .map((opt, optIdx) => {
                          let cls = 'practice-opt-btn';
                          if (isAnswered) {
                            if (optIdx === picked && optIdx === q.answer) cls += ' is-correct';
                            else if (optIdx === picked && optIdx !== q.answer) cls += ' is-wrong';
                            else if (optIdx === q.answer) cls += ' is-revealed';
                          }
                          return `
                            <button
                              type="button"
                              class="${cls}"
                              data-drawer-q="${qIdx}"
                              data-drawer-opt="${optIdx}"
                              data-drawer-lesson-id="${mod.id}"
                              ${isAnswered ? 'disabled' : ''}
                            >${escapeHTML(opt)}</button>`;
                        })
                        .join('')}
                    </div>
                    ${
                      isAnswered
                        ? `<div class="practice-explanation"><strong>${isRight ? 'Correct!' : 'Not quite.'}</strong> ${escapeHTML(q.explanation)}</div>`
                        : ''
                    }
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="reader-section">
          <h3 class="reader-section-title">Mini Exercise</h3>
          <div class="reader-exercise-box">
            <p>${escapeHTML(mod.exercise)}</p>
            <button type="button" class="btn btn-sm ${done ? 'btn-completed-state' : 'btn-primary'}" data-drawer-complete="${mod.id}">
              ${done ? 'Lesson Completed ✓' : 'Mark Lesson as Completed'}
            </button>
          </div>
        </div>

        ${supplementHTML}
      </div>

      <div class="drawer-footer-bar">
        <div class="drawer-nav-group">
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            ${prevMod ? `data-drawer-jump="${prevMod.id}"` : 'disabled'}
          >
            &larr; ${prevMod ? 'Previous Lesson' : 'First Lesson'}
          </button>
          <button
            type="button"
            class="btn btn-primary btn-sm"
            ${nextMod ? `data-drawer-jump="${nextMod.id}"` : 'disabled'}
          >
            ${nextMod ? 'Next Lesson' : 'Last Lesson'} &rarr;
          </button>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-drawer-close>Back to Planner</button>
      </div>
    `;
  }

  function openLessonDrawer(lessonId, task = null) {
    if (!STUDY_MAP[lessonId]) return;
    if (lessonDrawer.hidden) {
      state.lastFocusedEl = document.activeElement;
    }
    state.activeDrawerLessonId = lessonId;
    state.activeDrawerTask = task || null;
    renderLessonDrawer(lessonId);
    lessonDrawer.hidden = false;
    document.body.style.overflow = 'hidden';
    const scrollBody = document.getElementById('drawerScrollBody');
    if (scrollBody) scrollBody.scrollTop = 0;
    const closeBtn = lessonDrawerPanel.querySelector('[data-drawer-close]');
    if (closeBtn) closeBtn.focus();
  }

  function closeLessonDrawer() {
    lessonDrawer.hidden = true;
    state.activeDrawerLessonId = null;
    state.activeDrawerTask = null;
    if (roadmapModal.hidden && confirmModal.hidden) {
      document.body.style.overflow = '';
    }
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
    }
  }

  lessonDrawerBackdrop.addEventListener('click', closeLessonDrawer);

  lessonDrawerPanel.addEventListener('click', (e) => {
    if (e.target.closest('[data-drawer-close]')) {
      closeLessonDrawer();
      return;
    }

    const jumpBtn = e.target.closest('[data-drawer-jump]');
    if (jumpBtn) {
      // Navigating prev/next leaves planner open behind drawer
      const nextId = jumpBtn.getAttribute('data-drawer-jump');
      state.activeDrawerTask = null;
      openLessonDrawer(nextId, null);
      return;
    }

    const completeBtn = e.target.closest('[data-drawer-complete]');
    if (completeBtn) {
      toggleLessonCompleted(completeBtn.getAttribute('data-drawer-complete'));
      return;
    }

    const openLibBtn = e.target.closest('[data-drawer-open-library]');
    if (openLibBtn) {
      const lessonId = openLibBtn.getAttribute('data-drawer-open-library');
      closeLessonDrawer();
      const mod = STUDY_MAP[lessonId];
      if (mod) {
        state.studyCategoryFilter = mod.category;
        renderStudySection();
        openLessonReader(lessonId);
      }
      return;
    }

    const copyBtn = e.target.closest('[data-drawer-copy]');
    if (copyBtn) {
      const mod = STUDY_MAP[copyBtn.getAttribute('data-drawer-copy')];
      if (!mod || !mod.code) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(mod.code.content).then(
          () => {
            copyBtn.textContent = 'Copied!';
            showToast('Code snippet copied to clipboard');
            window.setTimeout(() => { copyBtn.textContent = 'Copy code'; }, 1800);
          },
          () => showToast('Copy unavailable in this browser context')
        );
      } else {
        showToast('Select and copy the snippet manually');
      }
      return;
    }

    const optBtn = e.target.closest('[data-drawer-opt]');
    if (optBtn) {
      const lessonId = optBtn.getAttribute('data-drawer-lesson-id');
      const qIdx = Number(optBtn.getAttribute('data-drawer-q'));
      const optIdx = Number(optBtn.getAttribute('data-drawer-opt'));
      if (!state.lessonQuizAnswers[lessonId]) state.lessonQuizAnswers[lessonId] = {};
      state.lessonQuizAnswers[lessonId][qIdx] = optIdx;
      saveLessonQuizState();
      renderLessonDrawer(lessonId);
      renderStudyModules();
      if (state.activeLessonId === lessonId) {
        renderLessonReader(lessonId);
      }
      return;
    }

    const resetBtn = e.target.closest('[data-drawer-reset-quiz]');
    if (resetBtn) {
      const lessonId = resetBtn.getAttribute('data-drawer-reset-quiz');
      delete state.lessonQuizAnswers[lessonId];
      saveLessonQuizState();
      renderLessonDrawer(lessonId);
      renderStudyModules();
      if (state.activeLessonId === lessonId) {
        renderLessonReader(lessonId);
      }
      showToast('Practice questions reset');
    }
  });

  /* ------------------------------------------------------------------------
     Learning Resources Hub
     ------------------------------------------------------------------------ */
  const resourceSearch = document.getElementById('resourceSearch');
  const clearResourceSearch = document.getElementById('clearResourceSearch');
  const resourcePathPills = document.getElementById('resourcePathPills');
  const resourceTypeFilter = document.getElementById('resourceTypeFilter');
  const resourceSavedToggle = document.getElementById('resourceSavedToggle');
  const resourceBookmarkCount = document.getElementById('resourceBookmarkCount');
  const resourceResultCount = document.getElementById('resourceResultCount');
  const resourcesGrid = document.getElementById('resourcesGrid');

  function renderResourcePathPills() {
    const options = [{ id: 'all', label: 'All Paths' }, ...PATHS.map((p) => ({ id: p.id, label: p.name }))];
    resourcePathPills.innerHTML = options
      .map(
        (opt) => `
      <button
        type="button"
        role="tab"
        aria-selected="${state.resourcePathFilter === opt.id}"
        class="path-pill-btn ${state.resourcePathFilter === opt.id ? 'active' : ''}"
        data-res-path="${opt.id}"
      >${escapeHTML(opt.label)}</button>`
      )
      .join('');
  }

  function renderResources() {
    resourceBookmarkCount.textContent = String(state.savedResources.length);
    const q = state.resourceSearch.trim().toLowerCase();

    const matches = RESOURCES.filter((res) => {
      const pathOk = state.resourcePathFilter === 'all' || res.path === state.resourcePathFilter;
      const typeOk = state.resourceTypeFilter === 'all' || res.type === state.resourceTypeFilter;
      const savedOk = !state.resourceSavedOnly || state.savedResources.includes(res.id);
      const searchOk =
        !q ||
        res.title.toLowerCase().includes(q) ||
        res.description.toLowerCase().includes(q) ||
        res.type.toLowerCase().includes(q) ||
        PATH_MAP[res.path].name.toLowerCase().includes(q);
      return pathOk && typeOk && savedOk && searchOk;
    });

    resourceResultCount.textContent = `Showing ${matches.length} of ${RESOURCES.length} resources`;

    if (matches.length === 0) {
      resourcesGrid.innerHTML = `
        <div class="empty-state">
          <h3>No matching resources found</h3>
          <p>Try adjusting your search keywords, resource type, or saved filter.</p>
          <button type="button" class="btn btn-primary btn-sm" id="resetResourceFiltersBtn">Clear Filters</button>
        </div>
      `;
      return;
    }

    resourcesGrid.innerHTML = matches
      .map((res) => {
        const isSaved = state.savedResources.includes(res.id);
        return `
          <article class="resource-card">
            <div class="resource-card-top">
              <div class="resource-tags-top">
                <span class="mini-badge badge-path">${escapeHTML(PATH_MAP[res.path].shortName)}</span>
                <span class="mini-badge badge-duration">${escapeHTML(res.type)}</span>
              </div>
              <button
                type="button"
                class="bookmark-btn ${isSaved ? 'saved' : ''}"
                data-bookmark-res="${res.id}"
                aria-label="${isSaved ? 'Remove bookmark for' : 'Bookmark'} ${escapeHTML(res.title)}"
                aria-pressed="${isSaved}"
              >
                ${ICONS.bookmark}
              </button>
            </div>
            <h3>${escapeHTML(res.title)}</h3>
            <p>${escapeHTML(res.description)}</p>
            <div class="resource-footer">
              <span class="resource-free">Free Access</span>
              <a
                href="${res.url}"
                target="_blank"
                rel="noopener noreferrer"
                class="resource-link"
              >
                <span>Visit Resource</span>
                ${ICONS.external}
              </a>
            </div>
          </article>
        `;
      })
      .join('');
  }

  resourcePathPills.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-res-path]');
    if (!btn) return;
    state.resourcePathFilter = btn.getAttribute('data-res-path');
    renderResourcePathPills();
    renderResources();
  });

  resourceSearch.addEventListener('input', () => {
    state.resourceSearch = resourceSearch.value;
    clearResourceSearch.hidden = state.resourceSearch.length === 0;
    renderResources();
  });

  clearResourceSearch.addEventListener('click', () => {
    resourceSearch.value = '';
    state.resourceSearch = '';
    clearResourceSearch.hidden = true;
    renderResources();
    resourceSearch.focus();
  });

  resourceTypeFilter.addEventListener('change', () => {
    state.resourceTypeFilter = resourceTypeFilter.value;
    renderResources();
  });

  resourceSavedToggle.addEventListener('click', () => {
    state.resourceSavedOnly = !state.resourceSavedOnly;
    resourceSavedToggle.setAttribute('aria-pressed', state.resourceSavedOnly ? 'true' : 'false');
    renderResources();
  });

  resourcesGrid.addEventListener('click', (e) => {
    if (e.target.closest('#resetResourceFiltersBtn')) {
      state.resourcePathFilter = 'all';
      state.resourceTypeFilter = 'all';
      state.resourceSearch = '';
      state.resourceSavedOnly = false;
      resourceSearch.value = '';
      resourceTypeFilter.value = 'all';
      clearResourceSearch.hidden = true;
      resourceSavedToggle.setAttribute('aria-pressed', 'false');
      renderResourcePathPills();
      renderResources();
      return;
    }

    const bmBtn = e.target.closest('[data-bookmark-res]');
    if (!bmBtn) return;
    const id = bmBtn.getAttribute('data-bookmark-res');
    const idx = state.savedResources.indexOf(id);
    if (idx === -1) {
      state.savedResources.push(id);
      showToast('Resource bookmarked');
    } else {
      state.savedResources.splice(idx, 1);
      showToast('Bookmark removed');
    }
    safeWriteJSON(STORAGE_KEYS.savedResources, state.savedResources);
    renderResources();
  });

  /* ------------------------------------------------------------------------
     Interactive FAQ Accordion
     ------------------------------------------------------------------------ */
  const faqAccordion = document.getElementById('faqAccordion');

  faqAccordion.addEventListener('click', (e) => {
    const trigger = e.target.closest('.accordion-trigger');
    if (!trigger) return;
    const isExpanded = trigger.getAttribute('aria-expanded') === 'true';
    const panelId = trigger.getAttribute('aria-controls');
    const panel = document.getElementById(panelId);
    const item = trigger.closest('.accordion-item');

    // Close sibling items for clean single-open behavior
    faqAccordion.querySelectorAll('.accordion-trigger').forEach((other) => {
      if (other !== trigger) {
        other.setAttribute('aria-expanded', 'false');
        const otherPanel = document.getElementById(other.getAttribute('aria-controls'));
        if (otherPanel) otherPanel.hidden = true;
        other.closest('.accordion-item').classList.remove('open');
      }
    });

    trigger.setAttribute('aria-expanded', isExpanded ? 'false' : 'true');
    if (panel) panel.hidden = isExpanded;
    item.classList.toggle('open', !isExpanded);
  });

  /* ------------------------------------------------------------------------
     Contact Form With Real-Time Frontend Validation & Success Card
     ------------------------------------------------------------------------ */
  const contactForm = document.getElementById('contactForm');
  const contactSuccessCard = document.getElementById('contactSuccessCard');
  const successSummary = document.getElementById('successSummary');
  const sendAnotherBtn = document.getElementById('sendAnotherBtn');

  const contactName = document.getElementById('contactName');
  const contactEmail = document.getElementById('contactEmail');
  const contactTopic = document.getElementById('contactTopic');
  const contactMessage = document.getElementById('contactMessage');
  const messageCharCount = document.getElementById('messageCharCount');

  const validators = {
    contactName(val) {
      const trimmed = val.trim();
      if (!trimmed) return 'Please enter your full name.';
      if (trimmed.length < 2) return 'Name must be at least 2 characters.';
      if (!/^[a-zA-Z\s.'-]+$/.test(trimmed)) return 'Please use letters and standard name characters only.';
      return '';
    },
    contactEmail(val) {
      const trimmed = val.trim();
      if (!trimmed) return 'Please enter your email address.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) return 'Please enter a valid email address.';
      return '';
    },
    contactTopic(val) {
      if (!val.trim()) return 'Please select a topic or learning path.';
      return '';
    },
    contactMessage(val) {
      const trimmed = val.trim();
      if (!trimmed) return 'Please enter a message.';
      if (trimmed.length < 15) return `Please write at least 15 characters (${15 - trimmed.length} more needed).`;
      return '';
    }
  };

  function validateField(input) {
    const errEl = document.getElementById(input.id + 'Error');
    const rule = validators[input.id];
    if (!rule || !errEl) return true;
    const message = rule(input.value);
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      errEl.textContent = message;
      return false;
    }
    input.removeAttribute('aria-invalid');
    errEl.textContent = '';
    return true;
  }

  [contactName, contactEmail, contactTopic, contactMessage].forEach((field) => {
    field.addEventListener('blur', () => validateField(field));
    field.addEventListener('input', () => {
      if (field.getAttribute('aria-invalid') === 'true') {
        validateField(field);
      }
      if (field === contactMessage) {
        messageCharCount.textContent = `${contactMessage.value.length} / 600`;
      }
    });
  });

  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const fields = [contactName, contactEmail, contactTopic, contactMessage];
    const invalidFields = fields.filter((f) => !validateField(f));
    if (invalidFields.length > 0) {
      invalidFields[0].focus();
      showToast('Please fix the highlighted form fields.');
      return;
    }

    // Build clean, XSS-safe confirmation summary
    successSummary.innerHTML = '';
    const rows = [
      ['Name', contactName.value.trim()],
      ['Email', contactEmail.value.trim()],
      ['Topic', contactTopic.value],
      ['Message', contactMessage.value.trim()]
    ];
    rows.forEach(([label, value]) => {
      const row = document.createElement('div');
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = label;
      dd.textContent = value;
      row.append(dt, dd);
      successSummary.appendChild(row);
    });

    contactForm.hidden = true;
    contactSuccessCard.hidden = false;
    showToast('Message validated successfully');
  });

  sendAnotherBtn.addEventListener('click', () => {
    contactForm.reset();
    messageCharCount.textContent = '0 / 600';
    [contactName, contactEmail, contactTopic, contactMessage].forEach((f) => {
      f.removeAttribute('aria-invalid');
      const errEl = document.getElementById(f.id + 'Error');
      if (errEl) errEl.textContent = '';
    });
    contactSuccessCard.hidden = true;
    contactForm.hidden = false;
    contactName.focus();
  });

  /* ------------------------------------------------------------------------
     Reset All Local Data (FAQ & Footer Controls)
     ------------------------------------------------------------------------ */
  function promptResetAllData() {
    openConfirm({
      title: 'Reset all PathPilot local data?',
      message: 'This clears your saved roadmap checkmarks, quiz result, weekly study sessions, saved projects, study lesson progress, and bookmarked resources.',
      okLabel: 'Reset Everything',
      onConfirm: () => {
        Object.values(STORAGE_KEYS).forEach((key) => {
          try {
            localStorage.removeItem(key);
          } catch (err) {}
        });
        state.milestones = {};
        state.lastQuizResult = null;
        state.quizStep = 0;
        state.quizAnswers = {};
        state.quizView = 'questions';
        state.plannerTasks = [];
        try {
          localStorage.setItem(STORAGE_KEYS.plannerInit, 'true');
        } catch (err) {}
        state.savedProjects = [];
        state.savedResources = [];
        state.completedLessons = [];
        state.lessonQuizAnswers = {};
        state.studyCategoryFilter = 'all';
        state.studyStatusFilter = 'all';
        state.studySearch = '';
        state.expandedModules = {};
        state.activeLessonId = null;
        if (!lessonDrawer.hidden) closeLessonDrawer();
        studySearch.value = '';
        clearStudySearch.hidden = true;
        document.querySelectorAll('.study-status-tab').forEach((b) => {
          const active = b.getAttribute('data-study-status') === 'all';
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        state.resourcePathFilter = 'all';
        state.resourceTypeFilter = 'all';
        state.resourceSearch = '';
        state.resourceSavedOnly = false;
        resourceSearch.value = '';
        resourceTypeFilter.value = 'all';
        clearResourceSearch.hidden = true;
        resourceSavedToggle.setAttribute('aria-pressed', 'false');
        applyTheme('light');

        renderPathsGrid();
        renderQuiz();
        renderPlanner();
        renderSavedProjects();
        renderStudySection();
        renderResourcePathPills();
        renderResources();
        generateProjectIdea(false);
        showToast('All local data has been reset');
      }
    });
  }

  document.getElementById('resetAllDataFaq').addEventListener('click', promptResetAllData);
  document.getElementById('resetAllDataFooter').addEventListener('click', promptResetAllData);

  /* ------------------------------------------------------------------------
     Initial App Boot
     ------------------------------------------------------------------------ */
  renderHeroPreview();
  renderPathsGrid();
  renderQuiz();
  renderPlanner();
  generateProjectIdea(false);
  renderSavedProjects();
  renderStudySection();
  renderResourcePathPills();
  renderResources();
  initScrollReveal();
})();
