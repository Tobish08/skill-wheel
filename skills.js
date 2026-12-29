const originalTopics = [
  "JavaScript", "Python", "HTML & CSS", "Algorithms", "SQL", "Git", "Debugging", "Testing",
];

export const legacyTopics = originalTopics.join("\n");

export const starterTopics = [
  ...originalTopics,

  // Programming fundamentals
  "Variables and types", "Conditionals", "Loops", "Functions",
  "Scope and closures", "Recursion", "Error handling", "Object-oriented programming",

  // JavaScript and the browser
  "DOM manipulation", "Browser events", "Promises", "Async and await",
  "Fetch API", "JavaScript modules", "TypeScript types", "TypeScript generics",

  // Python
  "Python lists", "Python dictionaries", "List comprehensions", "Python generators",
  "Python decorators", "Python dataclasses", "Python virtual environments", "Python package management",

  // Markup and layout
  "Semantic HTML", "HTML forms", "CSS selectors", "CSS box model",
  "Flexbox", "CSS Grid", "Responsive layouts", "CSS custom properties",

  // Frontend development
  "React components", "React state", "React hooks", "Client-side routing",
  "Form validation", "Keyboard accessibility", "Screen-reader labels", "Web performance",

  // Data structures
  "Arrays", "Linked lists", "Stacks", "Queues",
  "Hash maps", "Sets", "Binary trees", "Graphs",

  // Algorithm practice
  "Binary search", "Merge sort", "Big O notation", "Two pointers",
  "Sliding window", "Breadth-first search", "Depth-first search", "Dynamic programming",

  // Relational databases
  "SQL joins", "SQL aggregation", "SQL subqueries", "Window functions",
  "Database indexes", "Database normalization", "Transactions", "Database migrations",

  // Backend development
  "HTTP methods", "HTTP status codes", "REST APIs", "JSON serialization",
  "Request validation", "Pagination", "Caching", "Background jobs",

  // Testing and diagnostics
  "Unit tests", "Integration tests", "End-to-end tests", "Test fixtures",
  "Test doubles", "Boundary cases", "Reading stack traces", "Using a debugger",

  // Tooling and collaboration
  "Git branches", "Merge conflicts", "Git rebasing", "Reading diffs",
  "Code review", "Command-line arguments", "Shell scripting", "Continuous integration",

  // Data processing
  "CSV parsing", "JSON Lines", "Regular expressions", "Data cleaning",
  "Missing values", "Pandas grouping", "Plotting data", "Writing a data pipeline",

  // Other programming languages
  "C pointers", "C memory allocation", "C++ containers", "Java interfaces",
  "Kotlin null safety", "Swift optionals", "Go goroutines", "Rust ownership",

  // Application design
  "Refactoring", "API design", "Data modeling", "State machines",
  "Event-driven programming", "Designing a CLI", "Writing docstrings", "Modular code",

  // Runtime and operations
  "Environment variables", "Logging", "Docker basics", "Health checks",
  "Profiling", "Memory management", "Concurrency", "File I/O",
];

export const startingTopics = starterTopics.join("\n");
export const maxTopics = 256;
export const durations = [5, 10, 15, 25];
export const palette = ["#d8f36a", "#eee9da", "#c7d4f9", "#ffd0b5"];

export function parseTopics(value) {
  const unique = new Map();
  for (const line of value.split(/\r?\n/)) {
    const topic = line.trim();
    if (topic && !unique.has(topic.toLowerCase())) unique.set(topic.toLowerCase(), topic);
  }
  const topics = [...unique.values()];
  const error = topics.length > maxTopics ? `Use up to ${maxTopics} different topics.` :
    topics.some((topic) => [...topic].length > 64) ? "Keep each topic to 64 characters or fewer." : "";
  return { topics, error };
}
