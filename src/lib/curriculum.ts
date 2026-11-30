export type CourseStage = "Beginner" | "Intermediate" | "Advanced";
export type CourseTrack = "core" | "automation" | "data" | "web";

export type CourseTopic = {
  id: string;
  title: string;
  stage: CourseStage;
  summary: string;
  goals: string[];
  example?: string;
};

export type CourseModule = {
  id: string;
  title: string;
  track: CourseTrack;
  stage: CourseStage;
  summary: string;
  topics: CourseTopic[];
};

export const courseTracks: { id: CourseTrack; label: string; description: string }[] = [
  {
    id: "core",
    label: "Core Python",
    description: "Python basics, language features, testing, and advanced concepts.",
  },
  {
    id: "automation",
    label: "Automation",
    description: "Build useful scripts for files, command lines, and repeated tasks.",
  },
  {
    id: "data",
    label: "Data",
    description: "Work with structured data and learn the common data workflow.",
  },
  {
    id: "web",
    label: "Web and APIs",
    description: "Understand HTTP, web APIs, and Python web application basics.",
  },
];

export const pythonModules: CourseModule[] = [
  {
    id: "getting-started",
    title: "1. Getting started",
    track: "core",
    stage: "Beginner",
    summary: "Learn what Python is and how to read and run a small program.",
    topics: [
      {
        id: "python-and-interpreter",
        title: "Python and the interpreter",
        stage: "Beginner",
        summary: "Understand what Python does and how the interpreter runs instructions.",
        goals: ["Describe source code and an interpreter.", "Run a simple Python statement."],
        example: 'print("Hello, Python!")',
      },
      {
        id: "scripts-and-repl",
        title: "Scripts and the interactive shell",
        stage: "Beginner",
        summary: "Compare running a saved .py file with trying code in the Python prompt.",
        goals: ["Recognize the Python prompt.", "Save and run a small script."],
      },
      {
        id: "syntax-and-indentation",
        title: "Syntax and indentation",
        stage: "Beginner",
        summary: "Learn how Python uses indentation and punctuation to organize code.",
        goals: ["Indent a code block consistently.", "Recognize a basic syntax error."],
      },
      {
        id: "comments-and-readable-code",
        title: "Comments and readable code",
        stage: "Beginner",
        summary: "Write simple comments and choose clear names for code.",
        goals: ["Use a comment to explain why code exists.", "Use readable variable names."],
      },
      {
        id: "print-and-input",
        title: "Printing and user input",
        stage: "Beginner",
        summary: "Show information and collect basic text from a user.",
        goals: ["Display text with print().", "Read text with input()."],
        example: 'name = input("Your name: ")\nprint("Hello,", name)',
      },
    ],
  },
  {
    id: "values-and-variables",
    title: "2. Values and variables",
    track: "core",
    stage: "Beginner",
    summary: "Store information and understand Python's common built-in types.",
    topics: [
      {
        id: "variables-and-assignment",
        title: "Variables and assignment",
        stage: "Beginner",
        summary: "Give a value a name so it can be used again.",
        goals: ["Create and update a variable.", "Follow basic naming conventions."],
        example: "score = 0\nscore = score + 1",
      },
      {
        id: "numbers-and-arithmetic",
        title: "Numbers and arithmetic",
        stage: "Beginner",
        summary: "Use integers, decimal numbers, and basic arithmetic operators.",
        goals: ["Tell integers and floats apart.", "Use +, -, *, /, //, %, and **."],
      },
      {
        id: "strings",
        title: "Text and strings",
        stage: "Beginner",
        summary: "Store, join, format, and inspect text.",
        goals: ["Create strings with quotes.", "Use f-strings to insert values."],
        example: 'name = "Ada"\nmessage = f"Hello, {name}"',
      },
      {
        id: "booleans-and-none",
        title: "Booleans and None",
        stage: "Beginner",
        summary: "Represent true/false values and the absence of a value.",
        goals: ["Use True and False.", "Explain when None is useful."],
      },
      {
        id: "type-conversion",
        title: "Checking and converting types",
        stage: "Beginner",
        summary: "Check a value's type and convert compatible values.",
        goals: ["Use type() for inspection.", "Convert input text to int or float safely."],
      },
    ],
  },
  {
    id: "expressions-and-decisions",
    title: "3. Expressions and decisions",
    track: "core",
    stage: "Beginner",
    summary: "Combine values and choose which instructions should run.",
    topics: [
      {
        id: "comparison-operators",
        title: "Comparisons",
        stage: "Beginner",
        summary: "Compare values and get a Boolean result.",
        goals: ["Use ==, !=, <, <=, >, and >=.", "Avoid confusing = with ==."],
      },
      {
        id: "boolean-logic",
        title: "Boolean logic",
        stage: "Beginner",
        summary: "Combine conditions with and, or, and not.",
        goals: ["Read a combined condition.", "Use parentheses to make logic clear."],
      },
      {
        id: "if-elif-else",
        title: "if, elif, and else",
        stage: "Beginner",
        summary: "Run different code for different conditions.",
        goals: ["Write a conditional block.", "Order conditions from specific to general."],
        example: 'if score >= 80:\n    result = "pass"\nelse:\n    result = "try again"',
      },
      {
        id: "truthiness",
        title: "Truth values and membership",
        stage: "Intermediate",
        summary: "Understand truthy values and check whether an item is in a collection.",
        goals: ["Use in and not in.", "Recognize common false-like values."],
      },
      {
        id: "operator-precedence",
        title: "Operator order",
        stage: "Intermediate",
        summary: "Understand which operations happen first in an expression.",
        goals: ["Use parentheses to make expressions clear.", "Read common precedence rules."],
      },
    ],
  },
  {
    id: "loops-and-iteration",
    title: "4. Loops and iteration",
    track: "core",
    stage: "Beginner",
    summary: "Repeat actions and follow how values change over time.",
    topics: [
      {
        id: "for-and-range",
        title: "for loops and range()",
        stage: "Beginner",
        summary: "Repeat instructions for each value in a sequence.",
        goals: ["Read range(start, stop, step).", "Predict how many times a loop runs."],
        example: "for number in range(3):\n    print(number)",
      },
      {
        id: "while-loops",
        title: "while loops",
        stage: "Beginner",
        summary: "Repeat while a condition remains true.",
        goals: ["Write a loop with a changing condition.", "Prevent an accidental infinite loop."],
      },
      {
        id: "break-and-continue",
        title: "break and continue",
        stage: "Intermediate",
        summary: "Stop a loop early or skip to its next iteration.",
        goals: ["Choose when to use break.", "Choose when to use continue."],
      },
      {
        id: "nested-loops",
        title: "Nested loops",
        stage: "Intermediate",
        summary: "Use one loop inside another and trace the total work.",
        goals: ["Trace two loop variables.", "Estimate how nested loops affect work."],
      },
      {
        id: "enumerate-and-zip",
        title: "enumerate() and zip()",
        stage: "Intermediate",
        summary: "Loop with an index or process matching items from several iterables.",
        goals: ["Use enumerate() instead of a manual counter.", "Pair items with zip()."],
      },
    ],
  },
  {
    id: "collections",
    title: "5. Collections",
    track: "core",
    stage: "Beginner",
    summary: "Store groups of values and choose a collection for the task.",
    topics: [
      {
        id: "lists",
        title: "Lists",
        stage: "Beginner",
        summary: "Create an ordered collection that can be changed.",
        goals: ["Read and update list items.", "Add and remove list values."],
        example: "colors = [\"blue\", \"green\"]\ncolors.append(\"red\")",
      },
      {
        id: "tuples",
        title: "Tuples",
        stage: "Beginner",
        summary: "Group ordered values that should usually stay unchanged.",
        goals: ["Create and unpack a tuple.", "Explain when a tuple is useful."],
      },
      {
        id: "dictionaries",
        title: "Dictionaries",
        stage: "Beginner",
        summary: "Store values under keys for named lookup.",
        goals: ["Create, read, and update key-value pairs.", "Use get() when a key may be missing."],
        example: 'person = {"name": "Ada", "active": True}',
      },
      {
        id: "sets",
        title: "Sets",
        stage: "Intermediate",
        summary: "Store unique values and perform set operations.",
        goals: ["Remove duplicates with a set.", "Use union, intersection, and difference."],
      },
      {
        id: "slicing-and-comprehensions",
        title: "Slicing and comprehensions",
        stage: "Intermediate",
        summary: "Select parts of sequences and build collections with short expressions.",
        goals: ["Read start:stop:step slices.", "Write a clear list or dictionary comprehension."],
      },
    ],
  },
  {
    id: "functions",
    title: "6. Functions",
    track: "core",
    stage: "Beginner",
    summary: "Name reusable steps and pass information between parts of a program.",
    topics: [
      {
        id: "define-and-call-functions",
        title: "Defining and calling functions",
        stage: "Beginner",
        summary: "Create a function to give a reusable task a clear name.",
        goals: ["Define a function with def.", "Call a function with arguments."],
        example: "def greet(name):\n    return f\"Hello, {name}\"",
      },
      {
        id: "parameters-and-arguments",
        title: "Parameters and arguments",
        stage: "Beginner",
        summary: "Pass information into a function using positional and named arguments.",
        goals: ["Tell a parameter from an argument.", "Use a simple default value."],
      },
      {
        id: "return-values",
        title: "Return values",
        stage: "Beginner",
        summary: "Send a result back to the code that called a function.",
        goals: ["Use return instead of printing a result.", "Handle a function that returns None."],
      },
      {
        id: "scope",
        title: "Scope and lifetime",
        stage: "Intermediate",
        summary: "Understand where a name can be used and when a value exists.",
        goals: ["Tell local and global names apart.", "Prefer passing data instead of changing globals."],
      },
      {
        id: "lambda-and-recursion",
        title: "lambda and recursion",
        stage: "Advanced",
        summary: "Learn small anonymous functions and functions that call themselves.",
        goals: ["Use lambda only for simple expressions.", "Identify a recursion base case."],
      },
    ],
  },
  {
    id: "errors-and-debugging",
    title: "7. Errors and debugging",
    track: "core",
    stage: "Intermediate",
    summary: "Read errors, handle expected failures, and find the cause of bugs.",
    topics: [
      {
        id: "reading-tracebacks",
        title: "Reading error messages",
        stage: "Beginner",
        summary: "Use the error type and traceback to find where a problem started.",
        goals: ["Find the final line of a traceback.", "Separate syntax, runtime, and logic errors."],
      },
      {
        id: "try-except-finally",
        title: "try, except, else, and finally",
        stage: "Intermediate",
        summary: "Handle errors that a program can reasonably recover from.",
        goals: ["Catch a specific exception.", "Keep the normal path clear."],
      },
      {
        id: "raise-and-custom-errors",
        title: "Raising and defining errors",
        stage: "Intermediate",
        summary: "Report invalid input or a failed operation with a clear exception.",
        goals: ["Raise a suitable built-in error.", "Create a small custom exception when useful."],
      },
      {
        id: "debugging-tools",
        title: "Debugging and logging",
        stage: "Intermediate",
        summary: "Inspect program state and record useful diagnostic information.",
        goals: ["Use a debugger or breakpoint.", "Use logging instead of permanent print statements."],
      },
    ],
  },
  {
    id: "files-and-modules",
    title: "8. Files and modules",
    track: "core",
    stage: "Intermediate",
    summary: "Organize code and safely read or write common file formats.",
    topics: [
      {
        id: "imports-and-modules",
        title: "Imports and modules",
        stage: "Beginner",
        summary: "Reuse code from Python's standard library and your own files.",
        goals: ["Import a module or selected function.", "Avoid naming a file after a standard library module."],
      },
      {
        id: "packages-and-main",
        title: "Packages and the main guard",
        stage: "Intermediate",
        summary: "Group modules and control code that should run only as a script.",
        goals: ["Recognize a Python package.", "Explain the if __name__ == \"__main__\" pattern."],
      },
      {
        id: "pathlib-and-files",
        title: "Paths and text files",
        stage: "Intermediate",
        summary: "Use pathlib and context managers to work with files.",
        goals: ["Build paths with pathlib.Path.", "Open files with a with block."],
      },
      {
        id: "json-and-csv",
        title: "JSON and CSV",
        stage: "Intermediate",
        summary: "Read and write two common formats for structured data.",
        goals: ["Load and save JSON.", "Read rows from a CSV file."],
      },
      {
        id: "configuration-and-environments",
        title: "Configuration and environment variables",
        stage: "Advanced",
        summary: "Keep settings separate from code and protect private values.",
        goals: ["Read a setting from the environment.", "Never commit API keys or passwords."],
      },
    ],
  },
  {
    id: "object-oriented-python",
    title: "9. Object-oriented Python",
    track: "core",
    stage: "Intermediate",
    summary: "Group related data and behaviour into classes when it improves the design.",
    topics: [
      {
        id: "classes-and-objects",
        title: "Classes and objects",
        stage: "Intermediate",
        summary: "Use a class as a pattern for creating objects with related behaviour.",
        goals: ["Define a small class.", "Create and use an instance."],
      },
      {
        id: "init-and-instance-data",
        title: "__init__ and instance data",
        stage: "Intermediate",
        summary: "Set up an object and store values on that object.",
        goals: ["Understand self.", "Initialize instance attributes."],
      },
      {
        id: "methods-and-properties",
        title: "Methods and properties",
        stage: "Intermediate",
        summary: "Define object behaviour and controlled attribute access.",
        goals: ["Write an instance method.", "Use a property only when it improves the interface."],
      },
      {
        id: "inheritance-and-composition",
        title: "Inheritance and composition",
        stage: "Advanced",
        summary: "Reuse behaviour with inheritance or combine objects with composition.",
        goals: ["Recognize an is-a relationship.", "Prefer composition when it keeps designs simpler."],
      },
      {
        id: "dataclasses",
        title: "Dataclasses",
        stage: "Intermediate",
        summary: "Create concise classes for storing structured values.",
        goals: ["Use dataclass for data-focused objects.", "Choose fields and defaults carefully."],
      },
    ],
  },
  {
    id: "advanced-language-tools",
    title: "10. Advanced language tools",
    track: "core",
    stage: "Advanced",
    summary: "Understand useful Python protocols and features behind common libraries.",
    topics: [
      {
        id: "iterables-and-iterators",
        title: "Iterables and iterators",
        stage: "Advanced",
        summary: "Understand how Python gets values one at a time from an object.",
        goals: ["Tell an iterable from an iterator.", "Recognize the iteration protocol."],
      },
      {
        id: "generators-and-yield",
        title: "Generators and yield",
        stage: "Advanced",
        summary: "Produce values lazily instead of building every result at once.",
        goals: ["Write a generator function.", "Explain when lazy values save memory."],
      },
      {
        id: "decorators",
        title: "Decorators",
        stage: "Advanced",
        summary: "Wrap a function to add behaviour while keeping its call interface.",
        goals: ["Read a simple decorator.", "Understand the role of functools.wraps."],
      },
      {
        id: "context-managers",
        title: "Context managers",
        stage: "Advanced",
        summary: "Use with blocks to reliably set up and clean up resources.",
        goals: ["Explain how with protects resource cleanup.", "Recognize __enter__ and __exit__."],
      },
      {
        id: "dunder-methods",
        title: "Special methods",
        stage: "Advanced",
        summary: "Learn how methods such as __len__ and __str__ connect objects to Python syntax.",
        goals: ["Recognize common double-underscore methods.", "Implement only the protocols an object needs."],
      },
    ],
  },
  {
    id: "typing-and-quality",
    title: "11. Types, testing, and code quality",
    track: "core",
    stage: "Intermediate",
    summary: "Make larger code easier to check, change, and trust.",
    topics: [
      {
        id: "type-hints",
        title: "Type hints",
        stage: "Intermediate",
        summary: "Describe expected inputs and outputs for people and static tools.",
        goals: ["Annotate a simple function.", "Know that type hints do not validate all runtime data."],
      },
      {
        id: "generics-and-protocols",
        title: "Generics and protocols",
        stage: "Advanced",
        summary: "Describe reusable containers and behaviour-based interfaces.",
        goals: ["Read a generic type.", "Understand structural typing with a protocol."],
      },
      {
        id: "unit-testing",
        title: "Unit testing",
        stage: "Intermediate",
        summary: "Check small pieces of behaviour with repeatable tests.",
        goals: ["Write an assertion-based test.", "Test normal cases and important edge cases."],
      },
      {
        id: "test-doubles-and-fixtures",
        title: "Fixtures and test doubles",
        stage: "Advanced",
        summary: "Prepare repeatable test data and replace external systems during tests.",
        goals: ["Share setup with a fixture.", "Use a fake or mock only when it improves the test."],
      },
      {
        id: "venvs-and-packages",
        title: "Virtual environments and packages",
        stage: "Beginner",
        summary: "Keep each project's Python packages separate.",
        goals: ["Create and activate a virtual environment.", "Install packages without changing system Python."],
      },
    ],
  },
  {
    id: "concurrency-and-performance",
    title: "12. Concurrency and performance",
    track: "core",
    stage: "Advanced",
    summary: "Choose an approach for slow work and measure performance before optimizing.",
    topics: [
      {
        id: "complexity-and-profiling",
        title: "Complexity and profiling",
        stage: "Advanced",
        summary: "Estimate how work grows and measure real bottlenecks.",
        goals: ["Compare linear and quadratic growth.", "Profile before changing code for speed."],
      },
      {
        id: "threading-and-processes",
        title: "Threads and processes",
        stage: "Advanced",
        summary: "Understand the difference between concurrent waiting and parallel CPU work.",
        goals: ["Identify I/O-bound work.", "Choose threads or processes with care."],
      },
      {
        id: "asyncio",
        title: "Asynchronous Python",
        stage: "Advanced",
        summary: "Use async and await for programs that handle many waiting operations.",
        goals: ["Read an async function.", "Understand that await yields control rather than running code in parallel."],
      },
      {
        id: "memory-and-resource-use",
        title: "Memory and resource use",
        stage: "Advanced",
        summary: "Notice large data copies and release resources reliably.",
        goals: ["Recognize when generators may help.", "Use context managers for managed resources."],
      },
    ],
  },
  {
    id: "automation-track",
    title: "13. Practical track: Automation",
    track: "automation",
    stage: "Intermediate",
    summary: "Use Python to reduce safe, repeatable computer tasks.",
    topics: [
      {
        id: "automation-planning",
        title: "Plan a safe automation",
        stage: "Beginner",
        summary: "Define inputs, expected results, and safety checks before automating a task.",
        goals: ["Break a task into steps.", "Add a preview or confirmation before changing files."],
      },
      {
        id: "batch-file-work",
        title: "Batch file work",
        stage: "Intermediate",
        summary: "Find and organize files with pathlib and clear filters.",
        goals: ["Search a chosen folder.", "Avoid changing files outside the intended folder."],
      },
      {
        id: "command-line-arguments",
        title: "Command-line arguments",
        stage: "Intermediate",
        summary: "Let a script accept options from a terminal.",
        goals: ["Read arguments with argparse.", "Show useful help and validation errors."],
      },
      {
        id: "logging-and-scheduled-tasks",
        title: "Logging and scheduled tasks",
        stage: "Advanced",
        summary: "Record what a script did and understand how scheduled runs differ from manual runs.",
        goals: ["Write useful logs.", "Handle missing permissions and unavailable files."],
      },
    ],
  },
  {
    id: "data-track",
    title: "14. Practical track: Data",
    track: "data",
    stage: "Intermediate",
    summary: "Load, inspect, clean, and summarize tabular data.",
    topics: [
      {
        id: "data-formats",
        title: "Data formats and schemas",
        stage: "Beginner",
        summary: "Choose between simple text, JSON, CSV, and table-shaped data.",
        goals: ["Recognize rows, columns, and fields.", "Check that input data has the expected shape."],
      },
      {
        id: "tabular-data",
        title: "Working with tabular data",
        stage: "Intermediate",
        summary: "Learn the common ideas behind data frames and column-based operations.",
        goals: ["Filter and select records.", "Handle missing or inconsistent values."],
      },
      {
        id: "summaries-and-visualization",
        title: "Summaries and visualization",
        stage: "Intermediate",
        summary: "Calculate simple summaries and choose a clear chart for a question.",
        goals: ["Use counts and averages carefully.", "Label charts and explain what they show."],
      },
      {
        id: "reproducible-data-work",
        title: "Reproducible data work",
        stage: "Advanced",
        summary: "Keep data steps repeatable and record where input data came from.",
        goals: ["Separate raw input from generated output.", "Record assumptions and transformations."],
      },
    ],
  },
  {
    id: "web-track",
    title: "15. Practical track: Web and APIs",
    track: "web",
    stage: "Intermediate",
    summary: "Understand how Python programs exchange data over the web.",
    topics: [
      {
        id: "http-basics",
        title: "HTTP basics",
        stage: "Beginner",
        summary: "Understand requests, responses, methods, status codes, and headers.",
        goals: ["Tell a request from a response.", "Recognize common status code groups."],
      },
      {
        id: "rest-and-json-apis",
        title: "REST-style APIs and JSON",
        stage: "Intermediate",
        summary: "Send and receive structured data using web API conventions.",
        goals: ["Read a JSON API response.", "Handle network errors and timeouts."],
      },
      {
        id: "python-web-routes",
        title: "Python web routes",
        stage: "Intermediate",
        summary: "Learn how a Python web framework maps a URL to a function.",
        goals: ["Describe a route handler.", "Validate incoming data before using it."],
      },
      {
        id: "web-security-basics",
        title: "Web security basics",
        stage: "Advanced",
        summary: "Protect credentials and validate data at the server boundary.",
        goals: ["Keep API keys on the server.", "Check input and avoid exposing private details in errors."],
      },
    ],
  },
];

const topicLookup = new Map(
  pythonModules.flatMap((module) =>
    module.topics.map((topic) => [topic.id, topic] as const),
  ),
);

export function getCourseTopic(topicId: string): CourseTopic | undefined {
  return topicLookup.get(topicId);
}
