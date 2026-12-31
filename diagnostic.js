// Adaptive Diagnostic Skill Check & Personalized Study Plan Engine
// 9 quick, high-signal questions spanning 6 topic pillars (with "Not sure yet" option so users never guess blindly).

export const SKILL_AREAS = [
  { key: 'basics',      label: 'Core Java Basics',       icon: '🧱', color: '#34d399' },
  { key: 'oop',         label: 'OOP & Design',           icon: '🏛', color: '#f59e0b' },
  { key: 'collections', label: 'Collections & Streams',  icon: '🌊', color: '#38bdf8' },
  { key: 'spring',      label: 'REST & Spring Boot',     icon: '🌐', color: '#60a5fa' },
  { key: 'data_auth',   label: 'SQL, Security & Testing',icon: '🛡', color: '#fb7185' },
  { key: 'jvm_conc',    label: 'Concurrency & JVM',      icon: '⚡', color: '#a78bfa' },
];

export const DIAGNOSTIC_QUESTIONS = [
  {
    id: 'q_basics_1',
    area: 'basics',
    level: 'beginner',
    prompt: 'Which line correctly declares a whole-number variable and compares a String safely?',
    code: `// Pick the valid, safe Java pair`,
    options: [
      'int lives = 3;  if ("yes".equals(input))',
      'integer lives = 3;  if (input == "yes")',
      'var lives = "3";  if (input = "yes")',
      'double lives = "3";  if (input.equals[yes])',
    ],
    answer: 0,
  },
  {
    id: 'q_basics_2',
    area: 'basics',
    level: 'beginner',
    prompt: 'What does `for (int i = 0; i < 3; i++) System.out.print(i);` print?',
    code: `for (int i = 0; i < 3; i++) {
    System.out.print(i);
}`,
    options: ['123', '012', '0123', '01'],
    answer: 1,
  },
  {
    id: 'q_oop_1',
    area: 'oop',
    level: 'beginner',
    prompt: 'You want `Dog` to reuse methods from class `Animal` AND promise to implement interface `Pet`. Which header is right?',
    code: `public class Dog ???`,
    options: [
      'extends Animal implements Pet',
      'implements Animal extends Pet',
      'inherits Animal uses Pet',
      'extends Animal, Pet',
    ],
    answer: 0,
  },
  {
    id: 'q_oop_2',
    area: 'oop',
    level: 'pro',
    prompt: 'What does a Java 16+ `record Point(int x, int y) {}` give you automatically?',
    code: `Point p = new Point(3, 4);`,
    options: [
      'Mutable fields and setX()/setY()',
      'Final fields, constructor, `x()`/`y()`, `equals`, `hashCode`, and `toString`',
      'Automatic database persistence',
      'A built-in HTTP controller',
    ],
    answer: 1,
  },
  {
    id: 'q_coll_1',
    area: 'collections',
    level: 'pro',
    prompt: 'What happens with `List.of("a", null)` and `opt.orElse(dbCall())` in Java?',
    code: `List.of("a", null);
opt.orElse(dbCall());`,
    options: [
      'Both handle null/lazy execution cleanly',
      '`List.of` throws NPE on null, and `orElse(dbCall())` ALWAYS runs `dbCall()` eagerly',
      '`List.of` ignores null, and `orElse` is lazy',
      'Neither compiles in Java 17+',
    ],
    answer: 1,
  },
  {
    id: 'q_spring_1',
    area: 'spring',
    level: 'fullstack',
    prompt: 'In Spring Boot, which combination creates a JSON endpoint reading `{id}` from `/api/users/{id}`?',
    code: `???
public class UserController {
    @GetMapping("/api/users/{id}")
    public User get(??? long id) { ... }
}`,
    options: [
      '@RestController  +  @PathVariable',
      '@Entity  +  @RequestBody',
      '@Repository  +  @Id',
      '@Service  +  @Valid',
    ],
    answer: 0,
  },
  {
    id: 'q_spring_2',
    area: 'spring',
    level: 'fullstack',
    prompt: 'Your React app (`:5173`) calls Spring Boot (`:8080`) with `fetch()`. What trips beginners up MOST often?',
    code: `const res = await fetch("http://localhost:8080/api/items");`,
    options: [
      '`fetch()` rejects automatically on HTTP 404/500',
      'Browser CORS blocks cross-origin calls unless allowed, AND `fetch()` does NOT throw on 404/500',
      'JSON cannot be parsed inside `async` functions',
      'Spring Boot only accepts XML from React',
    ],
    answer: 1,
  },
  {
    id: 'q_data_1',
    area: 'data_auth',
    level: 'fullstack',
    prompt: 'Which choice best protects login and database code in a full-stack app?',
    code: `// Login + DB safety check`,
    options: [
      'Concatenate user email into SQL string + Base64-encode passwords',
      'Parameterized SQL (`?`) + `BCryptPasswordEncoder` + `403` when logged in without role',
      'Store `passwordHash` inside a JWT claim + check roles only in React',
      'Hardcode DB password inside `application.yml`',
    ],
    answer: 1,
  },
  {
    id: 'q_jvm_1',
    area: 'jvm_conc',
    level: 'pro',
    prompt: 'Which statement about Java concurrency & Java 21 virtual threads is TRUE?',
    code: `private volatile int count = 0;
count++;`,
    options: [
      '`volatile` makes `count++` thread-safe and atomic',
      '`volatile` guarantees visibility only (not atomicity), and Java 21 virtual threads are ideal for blocking I/O (not pooling)',
      'Always pool virtual threads in a fixed pool of 8',
      '`synchronized` is faster than `AtomicInteger` for single counters',
    ],
    answer: 1,
  },
];

// Curated map linking each topic pillar -> fast-track essentials vs steady guided steps
// Each step references a real node ID in beginner / fullstack / pro tracks.
const PLAN_RECIPES = {
  basics: {
    fast: [
      { id: 'b0_c0', track: 'beginner', districtId: 0, title: 'Variables & Types', why: 'Core syntax refresh' },
      { id: 'b0_c3', track: 'beginner', districtId: 0, title: 'For Loops', why: 'Loop bounds mastery' },
      { id: 'b0_c4', track: 'beginner', districtId: 0, title: 'Array Index 0 Bug', why: 'Avoid off-by-one crashes' },
      { id: 'b0_boss', track: 'beginner', districtId: 0, title: 'Boss: Loop Goblin', why: 'Verify fundamentals', isBoss: true },
    ],
    steady: [
      { id: 'b0_c0', track: 'beginner', districtId: 0, title: 'Variables & Types', why: 'Start with core types' },
      { id: 'b0_c1', track: 'beginner', districtId: 0, title: 'Printing & Concat', why: 'Console output fluency' },
      { id: 'b0_c2', track: 'beginner', districtId: 0, title: 'If / Else Decisions', why: 'Branching logic' },
      { id: 'b0_c3', track: 'beginner', districtId: 0, title: 'For Loops', why: 'Counting loops' },
      { id: 'b0_c4', track: 'beginner', districtId: 0, title: 'Array Index 0 Bug', why: 'Spot common array bugs' },
      { id: 'b0_c5', track: 'beginner', districtId: 0, title: 'Methods & return', why: 'Write reusable methods' },
      { id: 'b0_boss', track: 'beginner', districtId: 0, title: 'Boss: Loop Goblin', why: 'Island I checkpoint', isBoss: true },
    ],
  },
  oop: {
    fast: [
      { id: 'b1_c0', track: 'beginner', districtId: 1, title: 'Creating Objects (new)', why: 'Class vs instance' },
      { id: 'b1_c3', track: 'beginner', districtId: 1, title: 'Inheritance (extends)', why: 'Reuse & hierarchy' },
      { id: 'd1_c0', track: 'pro', districtId: 1, title: 'Modern Java Records', why: 'Clean immutable DTOs' },
      { id: 'd1_c2', track: 'pro', districtId: 1, title: 'equals/hashCode Bug', why: 'Classic prod contract' },
    ],
    steady: [
      { id: 'b1_c0', track: 'beginner', districtId: 1, title: 'Creating Objects (new)', why: 'Blueprints vs objects' },
      { id: 'b1_c1', track: 'beginner', districtId: 1, title: 'Constructors & this', why: 'Initialize state cleanly' },
      { id: 'b1_c3', track: 'beginner', districtId: 1, title: 'Inheritance (extends)', why: 'IS-A relationships' },
      { id: 'b1_c4', track: 'beginner', districtId: 1, title: '@Override Polymorphism', why: 'Customize child behavior' },
      { id: 'b1_boss', track: 'beginner', districtId: 1, title: 'Boss: Buggy Blueprint', why: 'OOP checkpoint', isBoss: true },
      { id: 'd1_c0', track: 'pro', districtId: 1, title: 'Modern Java Records', why: 'Step into Java 16+' },
    ],
  },
  collections: {
    fast: [
      { id: 'd2_c0', track: 'pro', districtId: 2, title: 'Lazy Streams', why: 'Avoid stream surprises' },
      { id: 'd2_c2', track: 'pro', districtId: 2, title: 'Collectors.toMap Trap', why: 'Prevent dup-key crashes' },
      { id: 'd2_c5', track: 'pro', districtId: 2, title: 'Optional Trap', why: 'orElse vs orElseGet' },
    ],
    steady: [
      { id: 'b2_c0', track: 'beginner', districtId: 2, title: 'Compare Strings (.equals)', why: 'Avoid == bug' },
      { id: 'b2_c2', track: 'beginner', districtId: 2, title: 'ArrayList Basics', why: 'Dynamic lists' },
      { id: 'b2_c3', track: 'beginner', districtId: 2, title: 'HashMap Lookup', why: 'Key-value mastery' },
      { id: 'b3_c4', track: 'beginner', districtId: 3, title: 'Streams 101', why: 'filter + map + toList' },
      { id: 'd2_c5', track: 'pro', districtId: 2, title: 'Optional Trap', why: 'Level up Optional' },
    ],
  },
  spring: {
    fast: [
      { id: 'fs0_c2', track: 'fullstack', districtId: 0, title: '@RestController', why: 'JSON API entry point' },
      { id: 'fs0_c4', track: 'fullstack', districtId: 0, title: '@RequestBody Bug', why: 'Fix empty POST payloads' },
      { id: 'fs1_c0', track: 'fullstack', districtId: 1, title: 'Constructor DI', why: 'Clean testable services' },
      { id: 'fs3_c2', track: 'fullstack', districtId: 3, title: 'CORS Basics', why: 'Unblock React → Spring' },
    ],
    steady: [
      { id: 'fs0_c0', track: 'fullstack', districtId: 0, title: 'HTTP Verbs', why: 'GET/POST/PUT/DELETE' },
      { id: 'fs0_c1', track: 'fullstack', districtId: 0, title: 'Status Codes', why: '2xx / 4xx / 5xx' },
      { id: 'fs0_c2', track: 'fullstack', districtId: 0, title: '@RestController', why: 'Build JSON endpoints' },
      { id: 'fs0_c3', track: 'fullstack', districtId: 0, title: '@PathVariable', why: 'Read URL parameters' },
      { id: 'fs1_c1', track: 'fullstack', districtId: 1, title: 'Controller → Service', why: 'Spring layer roles' },
      { id: 'fs3_c0', track: 'fullstack', districtId: 3, title: 'fetch() POST Bug', why: 'Connect frontend safely' },
    ],
  },
  data_auth: {
    fast: [
      { id: 'fs2_c0', track: 'fullstack', districtId: 2, title: 'Stop SQL Injection', why: 'Critical security fix' },
      { id: 'fs2_c4', track: 'fullstack', districtId: 2, title: 'N+1 Query Problem', why: 'Fix slow JPA loops' },
      { id: 'fs4_c0', track: 'fullstack', districtId: 4, title: 'BCrypt Password Hash', why: 'Store passwords safely' },
      { id: 'fs4_c1', track: 'fullstack', districtId: 4, title: '401 vs 403 Auth', why: 'Enforce roles properly' },
    ],
    steady: [
      { id: 'fs2_c0', track: 'fullstack', districtId: 2, title: 'Stop SQL Injection', why: 'Parameterized SQL first' },
      { id: 'fs2_c1', track: 'fullstack', districtId: 2, title: 'INNER vs LEFT JOIN', why: 'Core SQL joins' },
      { id: 'fs2_c2', track: 'fullstack', districtId: 2, title: 'JPA @Entity & @Id', why: 'Map Java to DB' },
      { id: 'fs4_c0', track: 'fullstack', districtId: 4, title: 'BCrypt Password Hash', why: 'Secure password storage' },
      { id: 'fs4_c2', track: 'fullstack', districtId: 4, title: 'JUnit 5 @Test', why: 'Test your code' },
      { id: 'fs4_c3', track: 'fullstack', districtId: 4, title: 'Dockerfile Basics', why: 'Ship your JAR' },
    ],
  },
  jvm_conc: {
    fast: [
      { id: 'd3_c0', track: 'pro', districtId: 3, title: 'volatile ++ Bug', why: 'Visibility vs atomicity' },
      { id: 'd3_c1', track: 'pro', districtId: 3, title: 'Virtual Threads (21)', why: 'Modern I/O scaling' },
      { id: 'd4_c2', track: 'pro', districtId: 4, title: 'Static Memory Leak', why: 'Avoid prod OOMs' },
      { id: 'd4_boss', track: 'pro', districtId: 4, title: 'Boss: OOM Leviathan', why: 'Prod incident readiness', isBoss: true },
    ],
    steady: [
      { id: 'b4_c5', track: 'beginner', districtId: 4, title: 'Threads 101', why: 'Gentle thread intro' },
      { id: 'd3_c0', track: 'pro', districtId: 3, title: 'volatile ++ Bug', why: 'Why count++ races' },
      { id: 'd3_c2', track: 'pro', districtId: 3, title: 'Deadlock Fix', why: 'Lock ordering' },
      { id: 'd4_c1', track: 'pro', districtId: 4, title: 'Heap vs Metaspace', why: 'JVM memory regions' },
      { id: 'd4_c3', track: 'pro', districtId: 4, title: 'G1 vs Gen ZGC', why: 'Modern garbage collectors' },
    ],
  },
};

export function evaluateDiagnostic(answersById) {
  const scores = {};
  SKILL_AREAS.forEach(a => { scores[a.key] = { correct: 0, total: 0, pct: 0 }; });

  let totalCorrect = 0;
  for (const q of DIAGNOSTIC_QUESTIONS) {
    scores[q.area].total += 1;
    if (answersById[q.id] === q.answer) {
      scores[q.area].correct += 1;
      totalCorrect += 1;
    }
  }

  const weakAreas = [];
  const strongAreas = [];
  for (const a of SKILL_AREAS) {
    const s = scores[a.key];
    s.pct = s.total ? Math.round((s.correct / s.total) * 100) : 0;
    if (s.pct < 100) weakAreas.push(a.key);
    else strongAreas.push(a.key);
  }

  // Sort weakest first so the user always tackles highest-impact gaps first
  weakAreas.sort((a, b) => scores[a].pct - scores[b].pct);

  const strongLabels = strongAreas.map(k => SKILL_AREAS.find(a => a.key === k)?.label).filter(Boolean);
  const weakLabels = weakAreas.map(k => SKILL_AREAS.find(a => a.key === k)?.label).filter(Boolean);
  const somePartial = weakAreas.filter(k => scores[k].correct > 0)
    .map(k => SKILL_AREAS.find(a => a.key === k)?.label).filter(Boolean);

  const overallPct = Math.round((totalCorrect / DIAGNOSTIC_QUESTIONS.length) * 100);
  let profileLabel = 'Off to a Great Start';
  let summary = 'Every expert starts by warming up the basics — we built you a calm, bite-sized path so you can pick up momentum right away.';
  if (overallPct >= 85) {
    profileLabel = 'Super Sharp Instincts';
    summary = 'Whoa — you really know your stuff! We only picked out a few high-value polish spots and fun boss challenges to round things out.';
  } else if (overallPct >= 55) {
    profileLabel = 'Great Foundation';
    summary = 'It clearly clicks for you! Just a friendly tune-up on a couple of areas and you will feel completely back in the groove.';
  } else if (overallPct >= 30) {
    profileLabel = 'Nice Momentum';
    summary = 'Solid check-in! Showing up and finding your starting point is honestly the hardest step — now every challenge is tailored right to you.';
  }

  let strengthNote = 'Thanks for taking the check — skipping what felt fuzzy was super smart and helps tailor this just for you.';
  if (strongLabels.length > 0 && somePartial.length > 0) {
    strengthNote = `Really nice work — you already nailed ${strongLabels.join(', ')}, and you're partway there on ${somePartial.join(', ')}!`;
  } else if (strongLabels.length > 0) {
    strengthNote = `Really nice work — your instincts in ${strongLabels.join(', ')} are already sharp!`;
  } else if (somePartial.length > 0) {
    strengthNote = `Awesome start — you're already picking up ${somePartial.join(', ')}!`;
  }

  let growthNote = 'Since everything looks solid, we queued up a few fun stretch challenges if you want to keep exploring.';
  if (weakLabels.length > 0) {
    const preview = weakLabels.slice(0, 2).join(' and ');
    growthNote = `Whenever you're ready, we'll spend a little extra time on ${preview} — zero pressure, go at your own pace.`;
  }

  return {
    totalCorrect,
    totalQuestions: DIAGNOSTIC_QUESTIONS.length,
    overallPct,
    scores,
    weakAreas,
    strongAreas,
    profileLabel,
    summary,
    strengthNote,
    growthNote,
  };
}

export function buildPersonalizedPlan(evalResult, pace = 'fast') {
  const targetAreas = evalResult.weakAreas.length > 0
    ? evalResult.weakAreas
    : ['jvm_conc', 'spring', 'data_auth']; // even 100% scorers get a pro polish plan!

  // Deduplicate steps while keeping weakest-first priority
  const seen = new Set();
  const steps = [];
  const maxSteps = pace === 'fast' ? 8 : 12;

  for (const areaKey of targetAreas) {
    const recipe = PLAN_RECIPES[areaKey];
    if (!recipe) continue;
    const list = pace === 'fast' ? recipe.fast : recipe.steady;
    for (const s of list) {
      if (seen.has(s.id)) continue;
      seen.add(s.id);
      steps.push({ ...s, area: areaKey });
      if (steps.length >= maxSteps) break;
    }
    if (steps.length >= maxSteps) break;
  }

  // Decide best starting track from the very first recommended step
  const startTrack = steps[0]?.track || 'beginner';

  return {
    createdAt: Date.now(),
    pace, // 'fast' | 'steady'
    startTrack,
    profileLabel: evalResult.profileLabel,
    summary: evalResult.summary,
    strengthNote: evalResult.strengthNote,
    growthNote: evalResult.growthNote,
    overallPct: evalResult.overallPct,
    scores: evalResult.scores,
    weakAreas: evalResult.weakAreas,
    strongAreas: evalResult.strongAreas,
    steps,
    focusIds: steps.map(s => s.id),
    alwaysShowHints: pace === 'steady',
  };
}
