import type { Lesson } from '../types/learning';

/**
 * Brutally detailed zero-to-pro Rust curriculum additions filling every gap
 * from absolute-beginner syntax (Unit 1) through UTF-8 strings, collections,
 * modules, advanced traits, automated testing, Pin/Unpin async internals, and
 * no_std embedded robotics firmware (Unit 8).
 */
export const RUST_ZERO_TO_PRO_EXTRA: Lesson[] = [
  // --- UNIT 1: FOUNDATIONS & TOOLING (ABSOLUTE ZERO) ---
  {
    id: 'rs-hello-syntax',
    track: 'rust',
    unitId: 'rs-u1',
    unitTitle: 'Foundations & Tooling',
    unitOrder: 1,
    order: 1,
    title: 'Hello World, Program Structure & Basic Syntax',
    summary: 'Write your first Rust program from scratch: `fn main()`, statements vs. semicolons, comments, and formatted printing with `println!`.',
    objective: 'Read and author valid Rust source syntax including the `main` entry point, macros ending in `!`, comments, and format placeholders.',
    prerequisites: [],
    estimatedMinutes: 7,
    xpReward: 35,
    level: 'Foundations',
    concepts: ['fn main()', 'println!', 'macros (!)', 'semicolon', '//', '///', '{}', '{:?}'],
    sections: [
      {
        heading: 'Anatomy of every Rust executable',
        body: 'Every runnable Rust binary begins at `fn main()`. Curly braces `{ ... }` delimit blocks, statements usually end with a semicolon `;`, and line comments start with `//` (while `///` writes documentation comments extracted by `cargo doc`). Unlike C or Python, indentation is strictly for readability—recommended style is 4 spaces enforced automatically by `cargo fmt`.',
      },
      {
        heading: 'Macros end with `!`, functions do not',
        body: '`println!("Robot ready")` has an exclamation mark `!` because it is a **macro**, not a regular function. Macros expand at compile time, which lets `println!` verify that every `{}` placeholder matches an argument count and implements `Display` (or `Debug` for `{:?}`) before your robot ever boots.',
      },
    ],
    example: {
      title: 'Minimal robot startup banner',
      language: 'rust',
      code: `/// Prints boot status for the mobile base controller.
fn main() {
    // \`{}\` uses Display; \`{:?}\` uses Debug formatting.
    println!("robotjaol-rust booting...");
    println!("Mode: {} | Max Hz: {}", "SAFE", 100);
}`,
      annotation: 'A missing semicolon or mismatched `{}` count fails immediately at compile time—never as a silent runtime formatting crash.',
    },
    errorDistinctions: [
      {
        category: 'compiler',
        symptom: 'error[E0423]: expected function, found macro `println`',
        cause: 'Forgot the trailing `!` when calling `println!`.',
        resolution: 'Call `println!("...")` with the exclamation mark.',
      },
      {
        category: 'compiler',
        symptom: 'error: 2 positional arguments in format string, but there is 1 argument',
        cause: 'More `{}` placeholders than arguments passed to `println!`.',
        resolution: 'Match every `{}` placeholder with a corresponding expression.',
      },
    ],
    completionCriteria: 'Identify valid `fn main()` syntax, macro invocation `!`, and format placeholders.',
    exercises: [
      {
        id: 'rs-hello-ex1',
        kind: 'fill_blank',
        prompt: 'Complete the statement so Rust invokes the formatted output macro correctly.',
        blankTemplate: 'fn main() {\n    ___("wheel ok");\n}',
        blankTokens: ['println!', 'println', 'print_line', 'console.log'],
        blankAnswer: 'println!',
        hint: 'Macros in Rust always end with an exclamation mark.',
        explanation: '`println!` is a compile-time macro that validates format placeholders before emitting code.',
        dimension: 'syntax',
      },
      {
        id: 'rs-hello-ex2',
        kind: 'multiple_choice',
        prompt: 'Which format specifier prints a struct or slice using its developer `Debug` representation?',
        options: [
          { id: 'a', label: '`{:?}`', detail: 'Requires `#[derive(Debug)]` or a manual `Debug` impl.' },
          { id: 'b', label: '`%s`', detail: 'C `printf` style is not used by Rust macros.' },
          { id: 'c', label: '`{}`', detail: 'Uses user-facing `Display`, not `Debug`.' },
        ],
        correctOptionId: 'a',
        hint: 'Look for the question mark inside the braces.',
        explanation: '`{:?}` selects `std::fmt::Debug`, making it essential when inspecting arrays, tuples, and structs.',
        dimension: 'syntax',
      },
      {
        id: 'rs-hello-ex3',
        kind: 'order_lines',
        prompt: 'Arrange a valid minimal Rust program with a doc comment and boot print.',
        correctLines: [
          '/// Entry point for the node binary.',
          'fn main() {',
          '    println!("ready");',
          '}',
        ],
        hint: 'Doc comment -> function header -> body statement -> closing brace.',
        explanation: 'Every binary crate starts execution in `fn main()` inside `src/main.rs`.',
        dimension: 'implementation',
      },
    ],
  },
  {
    id: 'rs-compound-types',
    track: 'rust',
    unitId: 'rs-u1',
    unitTitle: 'Foundations & Tooling',
    unitOrder: 1,
    order: 3,
    title: 'Compound Types: Tuples, Arrays & Operators',
    summary: 'Group multiple values with fixed-size tuples and `[T; N]` arrays, destructure cleanly, and master Rust arithmetic/bitwise operators.',
    objective: 'Choose between tuples and arrays, destructure values by pattern, and understand runtime bounds checking.',
    prerequisites: ['rs-variables-types'],
    estimatedMinutes: 9,
    xpReward: 45,
    level: 'Foundations',
    concepts: ['tuple', 'destructuring', 'array [T; N]', 'bounds check', 'bitwise', 'short-circuit'],
    sections: [
      {
        heading: 'Tuples (mixed types) vs. Arrays (same type)',
        body: 'A **tuple** bundles a fixed number of values that may have different types—e.g. `let pose: (f64, f64, f64) = (1.0, 2.5, 0.4);`. Access elements with dot indexing (`pose.0`) or destructure (`let (x, y, yaw) = pose;`). An **array** `[T; N]` stores `N` elements of the exact same type contiguously on the stack—e.g. `let wheels: [f32; 4] = [0.0; 4];`.',
      },
      {
        heading: 'Safe bounds checking and operators',
        body: 'Rust supports arithmetic (`+ - * / %`), comparison (`== != < <= > >=`), short-circuit boolean (`&& || !`), and bitwise operators (`& | ^ << >>`—vital for CAN frame flags and microcontroller registers). Indexing `arr[idx]` checks bounds at runtime and panics instead of silently reading adjacent memory like C.',
      },
    ],
    example: {
      title: 'Destructuring a robot pose and packing CAN flags',
      language: 'rust',
      code: `fn main() {
    let pose = (1.2_f64, -0.4_f64, 0.78_f64);
    let (x, y, _yaw) = pose;
    let sonar_cm: [u16; 3] = [120, 85, 240];
    let fault_mask: u8 = 0b0000_0101;
    let over_temp = (fault_mask & (1 << 2)) != 0;
    println!("({x}, {y}) front={} over_temp={over_temp}", sonar_cm[0]);
}`,
      annotation: 'Binary literals (`0b...`) with underscores make hardware bitmasks instantly readable with zero runtime cost.',
    },
    errorDistinctions: [
      {
        category: 'compiler',
        symptom: 'error[E0308]: mismatched types (`[u16; 3]` vs `[u16; 4]`)',
        cause: 'The array length `N` is part of the compile-time type in Rust.',
        resolution: 'Match the declared length or pass a slice `&[u16]` to accept any length.',
      },
      {
        category: 'runtime',
        symptom: 'index out of bounds: the len is 3 but the index is 3',
        cause: 'Array indexing is 0-based; valid indices for `[T; 3]` are `0..=2`.',
        resolution: 'Use `.get(idx)` returning `Option<&T>` when the index comes from runtime data.',
      },
    ],
    completionCriteria: 'Distinguish tuples from arrays and read bitwise expressions accurately.',
    exercises: [
      {
        id: 'rs-comp-ex1',
        kind: 'output_prediction',
        prompt: 'What does this expression evaluate to?',
        codeContext: `let flags: u8 = 0b0010_1000;\nlet mask: u8 = 1 << 3;\nlet active = (flags & mask) != 0;`,
        language: 'rust',
        options: [
          { id: 'a', label: '`true`', detail: '`1 << 3` is `0b0000_1000`, which overlaps bit 3 in `flags`.' },
          { id: 'b', label: '`false`', detail: 'Bit 3 is set in `flags`.' },
          { id: 'c', label: 'Compile error: cannot compare `u8` with `0`' },
        ],
        correctOptionId: 'a',
        hint: 'Write out `1 << 3` in binary (`0b0000_1000`).',
        explanation: 'Bitwise AND isolates bit 3, producing `0b0000_1000` (`!= 0`), so `active` is `true`.',
        dimension: 'syntax',
      },
      {
        id: 'rs-comp-ex2',
        kind: 'fill_blank',
        prompt: 'Initialize a 4-element stack array of `f32` wheel speeds all set to `0.0`.',
        blankTemplate: 'let speeds: [f32; 4] = ___;',
        blankTokens: ['[0.0; 4]', '{0.0, 4}', 'vec!(4, 0.0)', '(0.0; 4)'],
        blankAnswer: '[0.0; 4]',
        hint: 'Rust uses `[value; count]` repeat syntax for arrays.',
        explanation: '`[0.0; 4]` initializes all four `f32` slots to `0.0` cleanly on the stack.',
        dimension: 'syntax',
      },
      {
        id: 'rs-comp-ex3',
        kind: 'multiple_choice',
        prompt: 'Which indexing method avoids panicking if `i` might be past the end of an array?',
        options: [
          { id: 'a', label: '`sensors.get(i)` returning `Option<&T>`' },
          { id: 'b', label: '`sensors[i]` directly' },
          { id: 'c', label: '`unsafe { sensors.unchecked(i) }`' },
        ],
        correctOptionId: 'a',
        hint: 'Prefer explicit `Option` handling over unchecked indexing.',
        explanation: '`.get(i)` returns `None` cleanly when out of bounds instead of panicking your robot control loop.',
        dimension: 'implementation',
      },
    ],
  },
  {
    id: 'rs-functions-expressions',
    track: 'rust',
    unitId: 'rs-u1',
    unitTitle: 'Foundations & Tooling',
    unitOrder: 1,
    order: 4,
    title: 'Functions, Statements & Expressions',
    summary: 'Distinguish statements from value-producing expressions, write clean typed signatures, and avoid the classic trailing-semicolon return bug.',
    objective: 'Declare parameterized functions with explicit return types and use implicit tail expressions idiomatically.',
    prerequisites: ['rs-compound-types'],
    estimatedMinutes: 9,
    xpReward: 45,
    level: 'Foundations',
    concepts: ['fn', 'parameters', '->', 'expression', 'statement', 'unit ()', 'diverging !'],
    sections: [
      {
        heading: 'Everything that returns a value is an expression',
        body: 'In Rust, **statements** perform an action and return nothing (unit `()`); adding a semicolon `;` turns an expression into a statement. The **last expression** in a function body—written *without* a semicolon—is returned automatically. Use explicit `return` only for early exits.',
      },
      {
        heading: 'Explicit signatures and the unit / never types',
        body: 'Rust infers local variables, but **never** infers function parameter or return types so API boundaries stay crystal clear. Functions returning nothing implicitly return `()` (unit). Functions that never return (like `loop {}` or `panic!()`) have the diverging type `!`.',
      },
    ],
    example: {
      title: 'Block expressions and implicit return',
      language: 'rust',
      code: `fn scale_duty(rpm: f32, max_rpm: f32) -> f32 {
    if max_rpm <= 0.0 {
        return 0.0; // early exit
    }
    let ratio = (rpm / max_rpm).clamp(-1.0, 1.0);
    ratio * 100.0 // no semicolon => returned expression
}`,
      annotation: 'Putting `;` after `ratio * 100.0` turns it into a statement returning `()`, causing E0308 against `-> f32`.',
    },
    errorDistinctions: [
      {
        category: 'compiler',
        symptom: 'error[E0308]: mismatched types — expected `f32`, found `()`',
        cause: 'Accidentally added a semicolon `;` to the final return expression.',
        resolution: 'Remove the trailing `;` (or add `return`).',
      },
    ],
    completionCriteria: 'Fix a trailing semicolon return bug and predict expression values.',
    exercises: [
      {
        id: 'rs-fn-ex1',
        kind: 'debugging',
        prompt: 'Fix the function so it returns `deg * std::f64::consts::PI / 180.0` as `f64` instead of unit `()`.',
        language: 'rust',
        starterCode: `fn deg_to_rad(deg: f64) -> f64 {\n    deg * std::f64::consts::PI / 180.0;\n}`,
        solutionCode: `fn deg_to_rad(deg: f64) -> f64 {\n    deg * std::f64::consts::PI / 180.0\n}`,
        evaluationRules: [
          {
            id: 'no-trailing-semi',
            label: 'Remove the trailing semicolon on the return expression',
            pattern: '180\\.0\\s*\\}',
            mustMatch: true,
            diagnostic: 'Still ends with `;`, so the function returns `()` instead of `f64`.',
            category: 'compiler',
          },
        ],
        hint: 'Look at the very end of line 2.',
        explanation: 'Removing `;` turns the line into the tail return expression of `deg_to_rad`.',
        dimension: 'debugging',
        errorCategory: 'compiler',
      },
      {
        id: 'rs-fn-ex2',
        kind: 'output_prediction',
        prompt: 'What value is assigned to `duty`?',
        codeContext: `let duty = {\n    let base = 40;\n    base + 15\n};`,
        language: 'rust',
        options: [
          { id: 'a', label: '`55`' },
          { id: 'b', label: '`()`' },
          { id: 'c', label: 'Compile error: blocks cannot assign values' },
        ],
        correctOptionId: 'a',
        hint: 'A `{ ... }` block evaluates to its final expression without `;`.',
        explanation: 'Rust block expressions compute `base + 15` (`55`) and bind it directly to `duty`.',
        dimension: 'syntax',
      },
    ],
  },
  {
    id: 'rs-control-flow',
    track: 'rust',
    unitId: 'rs-u1',
    unitTitle: 'Foundations & Tooling',
    unitOrder: 1,
    order: 5,
    title: 'Control Flow: `if`, `loop`, `while` & `for`',
    summary: 'Branch strictly on `bool`, return values from `loop`, exit nested loops with labels, and iterate safely over ranges and slices.',
    objective: 'Replace index-heavy loops with `for x in iter`, use `if` as an expression, and apply loop labels cleanly.',
    prerequisites: ['rs-functions-expressions'],
    estimatedMinutes: 10,
    xpReward: 50,
    level: 'Foundations',
    concepts: ['if/else', 'loop', 'break value', 'loop label', 'while', 'for', '0..n', '0..=n'],
    sections: [
      {
        heading: '`if` requires a real `bool` and produces a value',
        body: 'Rust never treats `0` or non-empty strings as booleans (`if count` will not compile; write `if count > 0`). Because `if` is an expression, you can assign its result directly: `let dir = if speed >= 0.0 { 1 } else { -1 };`—both arms must return the same type.',
      },
      {
        heading: 'Three loops: `loop`, `while`, and `for`',
        body: 'Use `loop` for infinite daemon/control loops or retry logic that returns a result via `break val;`. Use loop labels (`\'outer: loop`) to break cleanly out of nested scans. Prefer `for item in 0..n` (exclusive) or `0..=n` (inclusive) over manual `while i < n` counters to eliminate off-by-one bugs.',
      },
    ],
    example: {
      title: 'Returning a retry value from `loop` and labeled exit',
      language: 'rust',
      code: `fn find_first_hit(grid: &[[u8; 2]; 2]) -> Option<(usize, usize)> {
    let mut found = None;
    'outer: for (r, row) in grid.iter().enumerate() {
        for (c, &cell) in row.iter().enumerate() {
            if cell > 0 {
                found = Some((r, c));
                break 'outer;
            }
        }
    }
    found
}`,
      annotation: 'Breaking `\'outer` exits both loops immediately with zero extra boolean flag variables.',
    },
    errorDistinctions: [
      {
        category: 'compiler',
        symptom: 'error[E0308]: `if` and `else` have incompatible types',
        cause: 'One branch yields an integer while the other yields `&str` or `()`.',
        resolution: 'Ensure every branch of an `if` expression evaluates to the exact same type.',
      },
    ],
    completionCriteria: 'Use `if` expressions, range syntax, and loop breaks accurately.',
    exercises: [
      {
        id: 'rs-cf-ex1',
        kind: 'fill_blank',
        prompt: 'Complete the inclusive range so the loop runs for ticks `0, 1, 2, 3, 4`.',
        blankTemplate: 'for tick in 0___4 {\n    println!("{tick}");\n}',
        blankTokens: ['..=', '..', '...', '=>'],
        blankAnswer: '..=',
        hint: 'Add `=` to include the upper bound.',
        explanation: '`0..=4` is an inclusive range yielding `0, 1, 2, 3, 4`; `0..4` stops at `3`.',
        dimension: 'syntax',
      },
      {
        id: 'rs-cf-ex2',
        kind: 'multiple_choice',
        prompt: 'How do you return a value `42` directly from a `loop { ... }` expression?',
        options: [
          { id: 'a', label: '`break 42;`', detail: '`break` accepts a return expression inside `loop`.' },
          { id: 'b', label: '`continue 42;`' },
          { id: 'c', label: '`yield 42;`' },
        ],
        correctOptionId: 'a',
        hint: 'Only `break` terminates the loop and hands back its value.',
        explanation: '`let x = loop { break 42; };` evaluates cleanly to `42`—ideal for hardware initialization retries.',
        dimension: 'syntax',
      },
      {
        id: 'rs-cf-ex3',
        kind: 'order_lines',
        prompt: 'Order a safe sensor retry loop that breaks once a positive reading arrives.',
        correctLines: [
          'let mut attempts = 0;',
          'let ok = loop {',
          '    attempts += 1;',
          '    if attempts >= 3 { break true; }',
          '};',
        ],
        hint: 'Declare counter -> open loop expression -> increment -> break with value -> close.',
        explanation: 'Using `loop` as an expression binds the break value directly into `ok`.',
        dimension: 'implementation',
      },
    ],
  },

  // --- UNIT 2: STRINGS & UTF-8 ---
  {
    id: 'rs-strings-utf8',
    track: 'rust',
    unitId: 'rs-u2',
    unitTitle: 'Ownership, Borrowing & Lifetimes',
    unitOrder: 2,
    order: 3,
    title: 'Strings, `&str`, `String` & UTF-8 Slicing',
    summary: 'Master owned growable `String` vs. borrowed `&str`, UTF-8 byte lengths, and safe character iteration without panic traps.',
    objective: 'Avoid invalid UTF-8 slice panics and build strings efficiently using `format!` and `String::with_capacity`.',
    prerequisites: ['rs-borrowing-slices'],
    estimatedMinutes: 10,
    xpReward: 55,
    level: 'Core',
    concepts: ['String', '&str', 'UTF-8', 'chars()', 'bytes()', 'format!'],
    sections: [
      {
        heading: 'Why you cannot index a Rust string with `s[0]`',
        body: 'Rust strings are guaranteed valid UTF-8 byte sequences. A single Unicode character can span 1 to 4 bytes, so `s[0]` would either return a meaningless partial byte or take `O(n)` time. Use `.chars()` for Unicode scalar values or `.bytes()` for raw wire bytes.',
      },
      {
        heading: '`String` owns heap bytes; `&str` borrows a view',
        body: 'String literals (`"cmd_vel"`) have type `&\'static str`. Growable logs and frame IDs use `String`. Accept `&str` in function signatures so callers can pass literals, `&String`, or sub-slices seamlessly without cloning.',
      },
    ],
    example: {
      title: 'Safe string building and UTF-8 inspection',
      language: 'rust',
      code: `fn topic_path(ns: &str, name: &str) -> String {
    let mut out = String::with_capacity(ns.len() + name.len() + 2);
    out.push('/');
    out.push_str(ns.trim_matches('/'));
    out.push('/');
    out.push_str(name.trim_matches('/'));
    out
}`,
      annotation: 'Pre-sizing with `with_capacity` avoids repeated reallocations when constructing ROS topic names.',
    },
    errorDistinctions: [
      {
        category: 'compiler',
        symptom: 'error[E0277]: the type `str` cannot be indexed by `{integer}`',
        cause: 'Attempted `s[0]` directly on a `&str` or `String`.',
        resolution: 'Use `s.chars().nth(0)` or `s.as_bytes().get(0)`.',
      },
    ],
    completionCriteria: 'Choose `&str` vs `String` and explain UTF-8 slicing safety.',
    exercises: [
      {
        id: 'rs-str-ex1',
        kind: 'multiple_choice',
        prompt: 'Which parameter type accepts BOTH `"base_link"` literals AND `&String` values without extra allocations?',
        options: [
          { id: 'a', label: '`frame: &str`' },
          { id: 'b', label: '`frame: String`' },
          { id: 'c', label: '`frame: &mut String`' },
        ],
        correctOptionId: 'a',
        hint: 'Deref coercion automatically converts `&String` into `&str`.',
        explanation: 'Taking `&str` lets callers pass literals, `&String`, or slices with zero heap allocation.',
        dimension: 'implementation',
      },
      {
        id: 'rs-str-ex2',
        kind: 'fill_blank',
        prompt: 'Safely iterate over Unicode characters in `label` without byte-boundary panics.',
        blankTemplate: 'for ch in label.___() { println!("{ch}"); }',
        blankTokens: ['chars', 'index', 'at_byte', 'split_u8'],
        blankAnswer: 'chars',
        hint: 'Returns an iterator yielding `char` values.',
        explanation: '`.chars()` decodes UTF-8 code points cleanly regardless of multi-byte character widths.',
        dimension: 'syntax',
      },
    ],
  },

  // --- UNIT 3: COLLECTIONS & MODULES ---
  {
    id: 'rs-collections-vec-map',
    track: 'rust',
    unitId: 'rs-u3',
    unitTitle: 'Data Modeling, Collections & Modules',
    unitOrder: 3,
    order: 2,
    title: 'Collections: `Vec<T>`, `VecDeque` & `HashMap`',
    summary: 'Manage dynamic heap buffers, fixed-capacity sliding windows, and O(1) lookup tables using Rust’s standard collections.',
    objective: 'Use `Vec::with_capacity`, `VecDeque` ring windows, and `HashMap::entry()` cleanly without double lookups.',
    prerequisites: ['rs-structs-enums-match'],
    estimatedMinutes: 11,
    xpReward: 55,
    level: 'Core',
    concepts: ['Vec<T>', 'VecDeque', 'HashMap', 'BTreeMap', 'entry()', 'or_insert'],
    sections: [
      {
        heading: 'Choosing the right collection for robotics data',
        body: 'Default to `Vec<T>` for contiguous caches and point clouds (best CPU cache locality). Use `VecDeque<T>` when pushing/popping both ends—ideal for rolling IMU or latency windows. Use `HashMap<K, V>` for O(1) ID lookups and `BTreeMap<K, V>` when keys must stay sorted (like timestamped TF history).',
      },
      {
        heading: 'Single-lookup mutations with `entry()`',
        body: 'Instead of checking `contains_key` and then inserting (two hashes), call `map.entry(topic).or_insert(0)` to update or initialize in a single hash lookup.',
      },
    ],
    example: {
      title: 'Counting topic drops with `HashMap::entry`',
      language: 'rust',
      code: `use std::collections::{HashMap, VecDeque};

fn record_drop(counts: &mut HashMap<String, u64>, topic: &str) {
    *counts.entry(topic.to_owned()).or_insert(0) += 1;
}

fn push_window(buf: &mut VecDeque<f32>, sample: f32, max_len: usize) {
    if buf.len() == max_len { buf.pop_front(); }
    buf.push_back(sample);
}`,
      annotation: 'Both `record_drop` and `push_window` stay predictable without unnecessary allocations or scans.',
    },
    completionCriteria: 'Apply `HashMap::entry` and select `VecDeque`/`BTreeMap` accurately.',
    exercises: [
      {
        id: 'rs-col-ex1',
        kind: 'fill_blank',
        prompt: 'Update a counter in a `HashMap` in a single lookup, initializing missing keys to `0`.',
        blankTemplate: '*drops.entry(topic).___(0) += 1;',
        blankTokens: ['or_insert', 'default_now', 'set_if_new', 'get_or_panic'],
        blankAnswer: 'or_insert',
        hint: 'Returns a mutable reference `&mut V` to the existing or inserted value.',
        explanation: '`.or_insert(0)` inserts `0` only if absent and returns `&mut u64` for immediate increment.',
        dimension: 'syntax',
      },
      {
        id: 'rs-col-ex2',
        kind: 'multiple_choice',
        prompt: 'Which standard collection maintains keys in sorted order (ideal for querying pose history by timestamp)?',
        options: [
          { id: 'a', label: '`BTreeMap<K, V>`' },
          { id: 'b', label: '`HashMap<K, V>`' },
          { id: 'c', label: '`HashSet<K>`' },
        ],
        correctOptionId: 'a',
        hint: 'Tree-backed map supports ordered range queries `.range(t0..=t1)`.',
        explanation: '`BTreeMap` stores entries sorted by `Ord`, enabling fast binary range queries over timestamps.',
        dimension: 'application',
      },
    ],
  },
  {
    id: 'rs-modules-visibility',
    track: 'rust',
    unitId: 'rs-u3',
    unitTitle: 'Data Modeling, Collections & Modules',
    unitOrder: 3,
    order: 3,
    title: 'Modules, Visibility & Multi-Crate Workspaces',
    summary: 'Structure growing robotics codebases cleanly with `mod`, `pub`, `pub(crate)`, `use`, and Cargo workspaces.',
    objective: 'Control encapsulation boundaries and split shared pure-Rust logic from hardware/ROS adapters cleanly.',
    prerequisites: ['rs-collections-vec-map'],
    estimatedMinutes: 11,
    xpReward: 55,
    level: 'Core',
    concepts: ['mod', 'pub', 'pub(crate)', 'use', 'super', 'workspace'],
    sections: [
      {
        heading: 'Everything is private by default',
        body: 'In Rust, module items and struct fields are private to the defining module and its children. Expose only the minimal public API via `pub`, keep crate-internal helpers at `pub(crate)`, and re-export ergonomic top-level types with `pub use driver::Lidar;`.',
      },
      {
        heading: 'Cargo Workspaces for serious robot repos',
        body: 'A root `Cargo.toml` with `[workspace] members = ["robot_core", "can_driver", "ros_bridge"]` shares a single `Cargo.lock` and compiled `target/` directory—cutting rebuild times dramatically while isolating hardware dependencies.',
      },
    ],
    example: {
      title: 'Clean encapsulation inside a sensor module',
      language: 'rust',
      code: `pub mod imu {
    pub struct Reading {
        pub ax: f32,
        calibrated: bool, // private invariant
    }

    pub(crate) fn mark_calibrated(r: &mut Reading) {
        r.calibrated = true;
    }
}`,
      annotation: '`pub(crate)` lets sibling modules calibrate readings while preventing external crates from forging the flag.',
    },
    completionCriteria: 'Apply `pub(crate)` visibility and workspace architecture rules.',
    exercises: [
      {
        id: 'rs-mod-ex1',
        kind: 'fill_blank',
        prompt: 'Expose a helper function to the whole current crate while keeping it hidden from external consumers.',
        blankTemplate: '___ fn parse_crc(frame: &[u8]) -> u16 { 0 }',
        blankTokens: ['pub(crate)', 'pub(global)', 'internal', 'private'],
        blankAnswer: 'pub(crate)',
        hint: 'Scoped visibility modifier referencing the current crate.',
        explanation: '`pub(crate)` restricts visibility strictly inside the crate boundary, keeping public APIs clean.',
        dimension: 'syntax',
      },
      {
        id: 'rs-mod-ex2',
        kind: 'multiple_choice',
        prompt: 'What is the main advantage of organizing multiple related Rust crates inside a Cargo `[workspace]`?',
        options: [
          { id: 'a', label: 'Single shared `Cargo.lock` and unified `target/` build cache' },
          { id: 'b', label: 'It automatically disables compiler warnings' },
          { id: 'c', label: 'It merges all structs into global scope without `use`' },
        ],
        correctOptionId: 'a',
        hint: 'Think about dependency resolution and incremental build speed.',
        explanation: 'Workspaces share dependency resolution and compiled artifacts across all member crates.',
        dimension: 'conceptual',
      },
    ],
  },

  // --- UNIT 4: ADVANCED TRAITS ---
  {
    id: 'rs-trait-bounds-assoc',
    track: 'rust',
    unitId: 'rs-u4',
    unitTitle: 'Traits, Generics & Error Handling',
    unitOrder: 4,
    order: 2,
    title: 'Advanced Traits: `where`, Associated Types & Derives',
    summary: 'Write readable generic bounds, choose associated types over extra type parameters, and implement `From`, `Default`, and `Display`.',
    objective: 'Read complex `where` clauses, avoid orphan-rule traps with newtypes, and pick associated types cleanly.',
    prerequisites: ['rs-traits-generics'],
    estimatedMinutes: 12,
    xpReward: 60,
    level: 'Systems',
    concepts: ['where', 'associated type', 'From/Into', 'Display', 'newtype', 'orphan rule'],
    sections: [
      {
        heading: 'Associated types vs. generic parameters',
        body: 'If each concrete driver produces exactly **one** output type (like `Iterator::Item`), declare an **associated type** (`type Sample;`) rather than a generic `trait Sensor<S>`. That eliminates redundant type annotations at every call site.',
      },
      {
        heading: 'The Orphan Rule & the Newtype Pattern',
        body: 'You may implement a trait for a type only if *either* the trait or the type is defined in your crate. To format or convert a foreign type cleanly, wrap it in a zero-cost tuple struct: `pub struct Meters(pub f64);`. Bonus: `Meters` cannot be accidentally added to `Radians`!',
      },
    ],
    example: {
      title: 'Zero-cost newtype unit safety with `From`',
      language: 'rust',
      code: `#[derive(Debug, Copy, Clone, PartialEq)]
pub struct Meters(pub f64);

#[derive(Debug, Copy, Clone, PartialEq)]
pub struct Millimeters(pub f64);

impl From<Millimeters> for Meters {
    fn from(mm: Millimeters) -> Self {
        Meters(mm.0 / 1000.0)
    }
}`,
      annotation: 'Implementing `From<A> for B` unlocks `.into()` automatically and prevents classic unit-mismatch crashes.',
    },
    completionCriteria: 'Apply associated types, `where` clauses, and the newtype pattern.',
    exercises: [
      {
        id: 'rs-at-ex1',
        kind: 'fill_blank',
        prompt: 'Implement the standard conversion trait so callers automatically get `.into()` as well.',
        blankTemplate: 'impl ___<u16> for WheelTicks { fn from(v: u16) -> Self { Self(v) } }',
        blankTokens: ['From', 'Cast', 'AsMut', 'Clone'],
        blankAnswer: 'From',
        hint: 'Standard library trait providing infallible conversion.',
        explanation: 'Implementing `From<T> for U` gives you `Into<U> for T` via Rust’s blanket implementation.',
        dimension: 'syntax',
      },
      {
        id: 'rs-at-ex2',
        kind: 'multiple_choice',
        prompt: 'Why is `struct Meters(f64)` useful beyond satisfying the orphan rule?',
        options: [
          { id: 'a', label: 'Prevents mixing incompatible physical units (meters vs radians) at compile time with zero overhead' },
          { id: 'b', label: 'Automatically allocates `f64` on the heap' },
          { id: 'c', label: 'Rounds floats to integers automatically' },
        ],
        correctOptionId: 'a',
        hint: 'Zero-cost type safety.',
        explanation: 'The newtype pattern compiles down to a bare `f64` in release builds while stopping unit bugs statically.',
        dimension: 'conceptual',
      },
    ],
  },

  // --- UNIT 5: TESTING & BENCHMARKING ---
  {
    id: 'rs-testing-bench-docs',
    track: 'rust',
    unitId: 'rs-u5',
    unitTitle: 'Iterators, Smart Pointers & Testing',
    unitOrder: 5,
    order: 2,
    title: 'Unit, Integration, Doc Tests & Determinism',
    summary: 'Build bulletproof robotics crates with `#[cfg(test)]`, `tests/`, runnable doc-tests, and mock hardware traits.',
    objective: 'Structure tests across unit/integration/doc layers and assert panics or error variants deterministically.',
    prerequisites: ['rs-iterators-closures'],
    estimatedMinutes: 10,
    xpReward: 60,
    level: 'Systems',
    concepts: ['#[test]', '#[cfg(test)]', 'integration test', 'doc test', 'should_panic', 'assert_eq!'],
    sections: [
      {
        heading: 'Three built-in testing tiers',
        body: '1. **Unit tests** live inside `#[cfg(test)] mod tests` and can inspect private helpers. 2. **Integration tests** live under `tests/*.rs` and exercise only your public API like a real downstream node. 3. **Doc tests** compile and execute fenced code blocks inside `///` comments so docs never drift out of date.',
      },
      {
        heading: 'Testing failure paths & deterministic clocks',
        body: 'Inject a clock or sensor trait instead of calling `Instant::now()` directly inside pure PID/watchdog logic. That lets tests advance time by exactly `501 ms` in microseconds with zero flaky `sleep()` calls.',
      },
    ],
    example: {
      title: 'Deterministic watchdog unit test returning `Result`',
      language: 'rust',
      code: `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn watchdog_trips_after_timeout() {
        assert!(!is_fresh(500, 200));
        assert!(is_fresh(120, 200));
    }
}`,
      annotation: 'Zero sleeps, zero hardware required—hundreds of safety checks run in milliseconds.',
    },
    completionCriteria: 'Distinguish unit, integration, and doc test layers.',
    exercises: [
      {
        id: 'rs-test-ex1',
        kind: 'fill_blank',
        prompt: 'Exclude a test module from normal `cargo build --release` artifacts.',
        blankTemplate: '#[___]\nmod tests { /* ... */ }',
        blankTokens: ['cfg(test)', 'release(off)', 'only_debug', 'no_prod'],
        blankAnswer: 'cfg(test)',
        hint: 'Conditional compilation attribute checked only during `cargo test`.',
        explanation: '`#[cfg(test)]` ensures test code and mock helpers are compiled strictly during test runs.',
        dimension: 'syntax',
      },
      {
        id: 'rs-test-ex2',
        kind: 'multiple_choice',
        prompt: 'Which items can a test file placed in `tests/api_flow.rs` access?',
        options: [
          { id: 'a', label: 'Only the crate’s public (`pub`) API' },
          { id: 'b', label: 'Every private function inside `src/`' },
          { id: 'c', label: 'Only `main()` binaries' },
        ],
        correctOptionId: 'a',
        hint: 'Integration tests compile as separate external crates.',
        explanation: 'Files inside `tests/` test the crate strictly from a consumer’s viewpoint using its public API.',
        dimension: 'conceptual',
      },
    ],
  },

  // --- UNIT 6: PIN, UNPIN & ASYNC INTERNALS ---
  {
    id: 'rs-pin-async-internals',
    track: 'rust',
    unitId: 'rs-u6',
    unitTitle: 'Concurrency, Async & Memory Internals',
    unitOrder: 6,
    order: 2,
    title: 'Pin, `Unpin`, Wakers & Cancellation Safety',
    summary: 'Look under the hood of `async`/`await`: self-referential futures, `Pin<&mut T>`, `Future::poll`, and cancel-safe `tokio::select!`.',
    objective: 'Explain why `Future::poll` requires `Pin<&mut Self>` and identify dropped-future cancellation hazards.',
    prerequisites: ['rs-concurrency-async'],
    estimatedMinutes: 14,
    xpReward: 70,
    level: 'Systems',
    concepts: ['Pin<&mut T>', 'Unpin', 'Poll::Pending', 'Waker', 'cancellation safety'],
    sections: [
      {
        heading: 'Why async state machines need `Pin`',
        body: 'When an `async fn` holds a reference to a local buffer across an `.await` point, the generated `Future` struct becomes **self-referential** (a field points to another field in the same struct). Moving that struct in memory would invalidate the internal pointer—so `Future::poll(self: Pin<&mut Self>, cx: &mut Context<\'_>)` guarantees the future stays pinned in place once polled.',
      },
      {
        heading: 'Cancellation safety in `tokio::select!`',
        body: 'When branch A of `tokio::select!` wins, branch B’s future is **dropped immediately**. Methods like `mpsc::Receiver::recv()` are cancel-safe (no data lost), whereas partially read multi-step framed readers can drop half-received robot packets unless carefully buffered.',
      },
    ],
    example: {
      title: 'Manual `Future` poll signature',
      language: 'rust',
      code: `use core::future::Future;
use core::pin::Pin;
use core::task::{Context, Poll};

struct ReadyNow(u32);

impl Future for ReadyNow {
    type Output = u32;
    fn poll(self: Pin<&mut Self>, _cx: &mut Context<'_>) -> Poll<u32> {
        Poll::Ready(self.0)
    }
}`,
      annotation: 'Most plain data types implement `Unpin`, meaning they can still move freely even when wrapped in `Pin`.',
    },
    completionCriteria: 'Explain self-referential pinning and cancellation safety.',
    exercises: [
      {
        id: 'rs-pin-ex1',
        kind: 'multiple_choice',
        prompt: 'Why does `Future::poll` take `self: Pin<&mut Self>` instead of `&mut Self`?',
        options: [
          { id: 'a', label: 'To prevent moving self-referential async state machines after internal pointers exist' },
          { id: 'b', label: 'To force every future onto a separate OS thread' },
          { id: 'c', label: 'To allow mutating globals without `unsafe`' },
        ],
        correctOptionId: 'a',
        hint: 'Think about local references held across `.await` points.',
        explanation: 'Pinning guarantees a future’s memory address will not shift once polled, keeping internal self-references valid.',
        dimension: 'conceptual',
      },
      {
        id: 'rs-pin-ex2',
        kind: 'fill_blank',
        prompt: 'What `Poll` variant does a future return when waiting on I/O or a timer?',
        blankTemplate: 'Poll::___',
        blankTokens: ['Pending', 'Waiting', 'Blocked', 'Yield'],
        blankAnswer: 'Pending',
        hint: 'Pairs with `Poll::Ready(value)`.',
        explanation: 'Returning `Poll::Pending` yields back to the executor until the registered `Waker` schedules a repoll.',
        dimension: 'syntax',
      },
    ],
  },

  // --- UNIT 8: NO_STD EMBEDDED & REAL-TIME PRO ---
  {
    id: 'rs-nostd-embedded-rt',
    track: 'rust',
    unitId: 'rust-u6',
    unitTitle: 'Macros, Unsafe, Atomics & no_std Pro',
    unitOrder: 8,
    order: 5,
    title: '`no_std`, Embedded HAL & Real-Time Firmware',
    summary: 'Compile deterministic zero-allocation Rust directly for STM32/ESP32 motor controllers using `#![no_std]` and `heapless`.',
    objective: 'Separate `core` from `std`, use bounded `heapless::Vec`, and write interrupt-safe deterministic firmware.',
    prerequisites: ['rs-atomics-lockfree'],
    estimatedMinutes: 15,
    xpReward: 95,
    isCheckpoint: true,
    level: 'Systems',
    concepts: ['#![no_std]', 'core', 'heapless::Vec', 'embedded-hal', 'DMA', 'CriticalSection'],
    sections: [
      {
        heading: '`core` vs. `alloc` vs. `std`',
        body: 'Microcontrollers lack an OS scheduler, filesystem, and TCP stack. Adding `#![no_std]` swaps `std` for `core` (ownership, slices, `Option`, `Result`, iterators, atomics—all still 100% available!). Swap heap-backed `Vec` for `heapless::Vec<T, N>` so OOM crashes become mathematically impossible.',
      },
      {
        heading: 'Deterministic motor control across MCUs',
        body: 'Writing drivers against `embedded-hal` traits (`SpiDevice`, `I2c`, `OutputPin`) makes your IMU driver portable across STM32, nRF52, RP2040, and Linux `/dev/spidev` mocks without rewriting protocol logic.',
      },
    ],
    example: {
      title: 'Zero-allocation `no_std` telemetry ring',
      language: 'rust',
      code: `#![no_std]
use heapless::Vec;

pub fn pack_samples(src: &[u16]) -> Vec<u16, 16> {
    let mut out: Vec<u16, 16> = Vec::new();
    for &s in src.iter().take(16) {
        let _ = out.push(s); // never allocates on the heap
    }
    out
}`,
      annotation: 'Fixed compile-time capacity (`16`) guarantees constant stack footprint and zero allocator jitter.',
    },
    completionCriteria: 'Pass the Zero-to-Pro Embedded Rust Capstone Checkpoint.',
    exercises: [
      {
        id: 'rs-nostd-ex1',
        kind: 'fill_blank',
        prompt: 'Opt a microcontroller firmware crate out of the OS-dependent standard library.',
        blankTemplate: '#![___]',
        blankTokens: ['no_std', 'no_core', 'embedded_only', 'no_borrow'],
        blankAnswer: 'no_std',
        hint: 'Inner crate-level attribute keeping `core` available.',
        explanation: '`#![no_std]` removes `std` dependencies while preserving all core Rust safety guarantees.',
        dimension: 'syntax',
      },
      {
        id: 'rs-nostd-ex2',
        kind: 'multiple_choice',
        prompt: 'Why is `heapless::Vec<u8, 64>` preferred over `std::vec::Vec<u8>` inside a 1 kHz motor interrupt?',
        options: [
          { id: 'a', label: 'Guaranteed bounded stack storage with zero dynamic heap allocation jitter or OOM' },
          { id: 'b', label: 'It expands infinitely beyond chip RAM' },
          { id: 'c', label: 'It skips type checking on pushed bytes' },
        ],
        correctOptionId: 'a',
        hint: 'Real-time interrupts cannot wait on global heap locks or risk allocation failure.',
        explanation: '`heapless` collections reserve fixed compile-time capacity, giving deterministic WCET latency.',
        dimension: 'application',
      },
    ],
  },
];
