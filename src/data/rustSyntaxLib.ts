export interface RustSyntaxTopic {
  id: string;
  group: 'Basics' | 'Memory & Types' | 'Collections & Traits' | 'Systems & Concurrency';
  title: string;
  syntax: string;
  summary: string;
  keyRules: string[];
  exampleCode: string;
  tryItStarter: string;
  tryItExpected: string;
  tryItCheckTokens: string[];
  tryItHint: string;
  sampleOutput: string;
}

export const RUST_SYNTAX_TOPICS: RustSyntaxTopic[] = [
  {
    id: 'syn-hello',
    group: 'Basics',
    title: 'Hello World & Macros',
    syntax: 'fn main() { println!("fmt {}", arg); }',
    summary: 'Every executable Rust binary starts at `fn main()`. Functions ending in `!` are macros expanded at compile time — `println!` performs format-string type checking before your binary ever runs.',
    keyRules: [
      'Statements end with `;`; macros invoke with `!` (`println!`, `eprintln!`, `format!`).',
      '`{}` formats via `Display`; `{:?}` formats via `Debug`; `{x}` captures local variables directly.',
      '`eprintln!` writes diagnostics to `stderr` so piped `stdout` stays clean.',
    ],
    exampleCode: `fn main() {
    let robot = "amr-01";
    let rate_hz = 20;
    println!("Node {robot} online at {rate_hz} Hz");
    eprintln!("debug: {:?}", (robot, rate_hz));
}`,
    tryItStarter: `fn main() {
    let id = "bot-7";
    // Print "ready: bot-7" using println!
    println!("ready: {}", id);
}`,
    tryItExpected: 'ready: bot-7',
    tryItCheckTokens: ['println!', 'id'],
    tryItHint: 'Keep `println!("ready: {}", id);` inside `fn main()`.',
    sampleOutput: 'ready: bot-7',
  },
  {
    id: 'syn-vars',
    group: 'Basics',
    title: 'Variables, mut & Shadowing',
    syntax: 'let x = 5;  let mut y = 5;  const MAX: f64 = 1.5;',
    summary: 'Bindings are immutable by default. Add `mut` to mutate in place, or re-declare with `let` (shadowing) to transform value or type safely without leaving mutable state behind.',
    keyRules: [
      '`const` requires an explicit type annotation and compile-time constant expression.',
      'Shadowing creates a brand-new binding (even with a different type like `&str -> usize`).',
      'Prefer immutability by default to eliminate accidental state mutation bugs.',
    ],
    exampleCode: `const MAX_VEL: f64 = 1.2;

fn main() {
    let raw = "42";
    let count: usize = raw.parse().unwrap(); // shadowing changes type
    let mut ticks = count;
    ticks += 1;
    println!("{ticks} (max {MAX_VEL} m/s)");
}`,
    tryItStarter: `fn main() {
    let mut speed = 0.5;
    speed += 0.3;
    println!("{speed:.1}");
}`,
    tryItExpected: '0.8',
    tryItCheckTokens: ['let mut', 'speed'],
    tryItHint: 'Use `let mut speed` so the value can be incremented.',
    sampleOutput: '0.8',
  },
  {
    id: 'syn-types',
    group: 'Basics',
    title: 'Scalar & Compound Types',
    syntax: 'i32, u64, f64, bool, char, (f64, f64), [f32; 4]',
    summary: 'Rust is statically typed with explicit bit widths (`i8`–`i128`, `u8`–`u128`, `usize`, `f32`, `f64`). Tuples group mixed types; arrays `[T; N]` live contiguously on the stack with compile-time length.',
    keyRules: [
      'Integer overflow panics in debug builds and wraps in release unless you use `checked_*`, `saturating_*`, or `wrapping_*`.',
      'No implicit numeric widening: convert explicitly with `as` or `From::from` / `try_into()`.',
      'Index arrays and slices strictly with `usize`.',
    ],
    exampleCode: `fn main() {
    let pose: (f64, f64, f64) = (1.2, -0.4, 0.78);
    let (x, y, yaw) = pose; // destructuring
    let beams: [f32; 4] = [0.8, 1.4, 2.1, 0.9];
    println!("({x}, {y}, {yaw}) front={}", beams[0]);
}`,
    tryItStarter: `fn main() {
    let wheel_ticks: [u32; 2] = [120, 124];
    let delta = wheel_ticks[1].saturating_sub(wheel_ticks[0]);
    println!("{delta}");
}`,
    tryItExpected: '4',
    tryItCheckTokens: ['[u32; 2]', 'saturating_sub'],
    tryItHint: 'Use `saturating_sub` on unsigned integers to avoid underflow panics.',
    sampleOutput: '4',
  },
  {
    id: 'syn-fn',
    group: 'Basics',
    title: 'Functions & Expressions',
    syntax: 'fn clamp_vel(v: f64, max: f64) -> f64 { v.clamp(-max, max) }',
    summary: 'Function signatures always annotate parameter and return types. The final expression without a trailing semicolon is returned implicitly — blocks `{ ... }` themselves evaluate to values.',
    keyRules: [
      'Adding a `;` to the last line turns it into a statement returning `()` (unit type).',
      'Use `return` only for early exits (guard clauses).',
      'Functions with no `-> T` implicitly return `()`.',
    ],
    exampleCode: `fn scale_pwm(duty: f32) -> u16 {
    if !duty.is_finite() {
        return 0; // early exit
    }
    let clamped = duty.clamp(0.0, 1.0);
    (clamped * 4095.0) as u16 // tail expression
}`,
    tryItStarter: `fn add_margin(dist: f64, pad: f64) -> f64 {
    dist + pad
}

fn main() {
    println!("{}", add_margin(0.5, 0.25));
}`,
    tryItExpected: '0.75',
    tryItCheckTokens: ['-> f64', 'dist + pad'],
    tryItHint: 'Omit the semicolon on `dist + pad` so it returns `f64`.',
    sampleOutput: '0.75',
  },
  {
    id: 'syn-flow',
    group: 'Basics',
    title: 'Control Flow',
    syntax: 'if cond { a } else { b }  |  for x in iter { }  |  loop { break v; }',
    summary: '`if` is an expression (no ternary `? :` needed). `loop` runs infinitely and can return a value via `break val;`. `for` iterates safely over ranges (`0..10`, `0..=10`) and collections without off-by-one indexing.',
    keyRules: [
      'Conditions must be strictly `bool` — Rust never coerces integers or strings to booleans.',
      'Both branches of an `if / else` expression must evaluate to the same type.',
      'Use labeled loops (`\'outer: loop`) to break cleanly out of nested loops.',
    ],
    exampleCode: `fn main() {
    let dist = 0.42;
    let mode = if dist < 0.3 { "STOP" } else if dist < 0.6 { "SLOW" } else { "CRUISE" };
    let mut sum = 0;
    for i in 1..=4 { sum += i; }
    println!("{mode} sum={sum}");
}`,
    tryItStarter: `fn main() {
    let battery = 18;
    let status = if battery <= 20 { "DOCK" } else { "RUN" };
    println!("{status}");
}`,
    tryItExpected: 'DOCK',
    tryItCheckTokens: ['if ', 'else '],
    tryItHint: 'Assign the `if / else` expression directly to `status`.',
    sampleOutput: 'DOCK',
  },
  {
    id: 'syn-ownership',
    group: 'Memory & Types',
    title: 'Ownership & Move Semantics',
    syntax: 'let b = a; // moves heap value (String, Vec<T>, Box<T>)',
    summary: 'Every value has a single owner and is dropped automatically when that owner goes out of scope. Assigning a heap-allocated type transfers ownership (move) instead of silently deep-copying or risking double-free.',
    keyRules: [
      'Stack-only scalars implement `Copy` (copied implicitly). Heap types move unless `.clone()` is explicit.',
      'Passing a `String` or `Vec` by value moves it into the callee.',
      'Zero garbage collector: deterministic destructor (`Drop`) runs at closing brace `}`.',
    ],
    exampleCode: `fn consume(buf: Vec<u8>) -> usize {
    buf.len()
}

fn main() {
    let packet = vec![0xAA, 0x55, 0x01];
    let n = consume(packet); // packet moved here
    println!("len={n}");
}`,
    tryItStarter: `fn main() {
    let s1 = String::from("lidar");
    let s2 = s1.clone();
    println!("{s1} {s2}");
}`,
    tryItExpected: 'lidar lidar',
    tryItCheckTokens: ['.clone()'],
    tryItHint: 'Call `.clone()` if both `s1` and `s2` must own independent heap buffers.',
    sampleOutput: 'lidar lidar',
  },
  {
    id: 'syn-borrow',
    group: 'Memory & Types',
    title: 'Borrowing & Lifetimes',
    syntax: 'fn longest<\'a>(x: &\'a str, y: &\'a str) -> &\'a str',
    summary: 'References (`&T`, `&mut T`) borrow data without taking ownership. At any instant you may hold either ANY number of shared `&T` readers OR strictly ONE exclusive `&mut T` writer — guaranteeing zero data races at compile time.',
    keyRules: [
      'References can never outlive the data they point to (no dangling pointers).',
      'Lifetime annotations (`\'a`) never change how long data lives; they tell the compiler how output references tie to inputs.',
      'Non-lexical lifetimes (NLL) end a borrow right after its last use, not at end of block.',
    ],
    exampleCode: `fn min_beam(ranges: &[f32]) -> Option<f32> {
    ranges.iter().copied().reduce(f32::min)
}

fn longer<\'a>(a: &\'a str, b: &\'a str) -> &\'a str {
    if a.len() >= b.len() { a } else { b }
}`,
    tryItStarter: `fn apply_gain(val: &mut f64, gain: f64) {
    *val *= gain;
}

fn main() {
    let mut cmd = 0.5;
    apply_gain(&mut cmd, 2.0);
    println!("{cmd:.1}");
}`,
    tryItExpected: '1.0',
    tryItCheckTokens: ['&mut', '*val'],
    tryItHint: 'Dereference `val` with `*val` to mutate through `&mut f64`.',
    sampleOutput: '1.0',
  },
  {
    id: 'syn-struct',
    group: 'Memory & Types',
    title: 'Structs & impl Blocks',
    syntax: 'struct Pose { x: f64, y: f64 }  impl Pose { fn norm(&self) -> f64 { ... } }',
    summary: 'Structs compose named domain fields cleanly. Associated functions (`Self::new`) and methods (`&self`, `&mut self`, `self`) live inside `impl` blocks. Tuple newtypes (`struct Rad(f64);`) encode units with zero runtime cost.',
    keyRules: [
      'Use `#[derive(Debug, Clone, Copy, PartialEq)]` to generate standard traits automatically.',
      'Keep fields private when enforcing invariants (e.g. finite floats, positive wheelbase).',
      'Field-init shorthand lets you write `Pose { x, y }` instead of `Pose { x: x, y: y }`.',
    ],
    exampleCode: `#[derive(Debug, Clone, Copy)]
pub struct Pose2D {
    pub x: f64,
    pub y: f64,
}

impl Pose2D {
    pub fn dist(&self) -> f64 { (self.x * self.x + self.y * self.y).sqrt() }
}`,
    tryItStarter: `struct Motor { pwm: u8 }
impl Motor {
    fn stop(&mut self) { self.pwm = 0; }
}
fn main() {
    let mut m = Motor { pwm: 180 };
    m.stop();
    println!("{}", m.pwm);
}`,
    tryItExpected: '0',
    tryItCheckTokens: ['impl Motor', '&mut self'],
    tryItHint: '`stop` must take `&mut self` to update `self.pwm`.',
    sampleOutput: '0',
  },
  {
    id: 'syn-enum',
    group: 'Memory & Types',
    title: 'Enums & Pattern match',
    syntax: 'match state { State::Idle => ..., State::Fault(code) => ... }',
    summary: 'Rust enums are tagged algebraic sum types — each variant can carry different data. `match` is exhaustive: the compiler refuses to build if you forget to handle any variant.',
    keyRules: [
      'Avoid catch-all `_ =>` on state machines so adding a new state forces explicit review everywhere.',
      'Use `if let Some(x) = opt { ... }` when you only care about one pattern.',
      'Guard arms with `if` (`Some(v) if v < 0.3 => ...`) for crisp rule dispatch.',
    ],
    exampleCode: `enum Cmd {
    Stop,
    Drive { vx: f64, wz: f64 },
}

fn describe(cmd: Cmd) -> &\'static str {
    match cmd {
        Cmd::Stop => "halted",
        Cmd::Drive { vx, .. } if vx > 0.0 => "forward",
        Cmd::Drive { .. } => "maneuver",
    }
}`,
    tryItStarter: `enum Mode { Idle, Nav, Fault(u16) }
fn label(m: Mode) -> &\'static str {
    match m {
        Mode::Idle => "idle",
        Mode::Nav => "nav",
        Mode::Fault(_) => "fault",
    }
}
fn main() { println!("{}", label(Mode::Fault(42))); }`,
    tryItExpected: 'fault',
    tryItCheckTokens: ['match m', 'Mode::Fault'],
    tryItHint: 'Handle all three `Mode` variants explicitly inside `match`.',
    sampleOutput: 'fault',
  },
  {
    id: 'syn-result',
    group: 'Memory & Types',
    title: 'Option, Result & ? Operator',
    syntax: 'fn parse() -> Result<f64, Err> { let x = raw.parse()?; Ok(x) }',
    summary: 'Rust has no `null` and no exceptions. Absence is modeled with `Option<T>` (`Some`/`None`), and recoverable failure uses `Result<T, E>` (`Ok`/`Err`). The `?` operator propagates errors cleanly up the call stack.',
    keyRules: [
      'Avoid `.unwrap()` in production robotics paths; prefer `?`, `.unwrap_or(default)`, or explicit `match`.',
      'Use `.ok_or("msg")?` to convert `Option<T>` into `Result<T, &str>`.',
      '`?` automatically converts error types via `From` trait.',
    ],
    exampleCode: `fn parse_speed(s: &str) -> Result<f64, String> {
    let v: f64 = s.trim().parse().map_err(|e| format!("bad float: {e}"))?;
    if !v.is_finite() { return Err("non-finite".into()); }
    Ok(v.clamp(-1.5, 1.5))
}`,
    tryItStarter: `fn safe_div(a: f64, b: f64) -> Option<f64> {
    if b == 0.0 { None } else { Some(a / b) }
}
fn main() {
    println!("{:?}", safe_div(10.0, 0.0));
}`,
    tryItExpected: 'None',
    tryItCheckTokens: ['Option<f64>', 'None', 'Some('],
    tryItHint: 'Return `None` when `b == 0.0` and `Some(a / b)` otherwise.',
    sampleOutput: 'None',
  },
  {
    id: 'syn-collections',
    group: 'Collections & Traits',
    title: 'Vec, Slices & HashMap',
    syntax: 'let mut v = Vec::new();  let m: HashMap<&str, f64> = HashMap::new();',
    summary: 'Operate on borrowed slices (`&[T]`) in APIs whenever possible — they accept arrays, `Vec<T>`, and sub-slices without cloning. `HashMap<K, V>` offers O(1) lookup with the expressive `.entry()` API.',
    keyRules: [
      'Pre-allocate with `Vec::with_capacity(n)` inside hot loops to eliminate reallocations.',
      'Use `.get(idx)` instead of `[idx]` on untrusted indices to avoid panics.',
      'Iteration order over `HashMap` is intentionally randomized (use `BTreeMap` when sorted keys matter).',
    ],
    exampleCode: `use std::collections::HashMap;

fn main() {
    let mut rates: HashMap<&str, u32> = HashMap::new();
    rates.entry("/scan").or_insert(20);
    rates.entry("/odom").or_insert(50);
    println!("scan={} Hz", rates.get("/scan").copied().unwrap_or(0));
}`,
    tryItStarter: `fn sum_slice(xs: &[i32]) -> i32 {
    xs.iter().sum()
}
fn main() {
    let data = vec![2, 4, 6];
    println!("{}", sum_slice(&data));
}`,
    tryItExpected: '12',
    tryItCheckTokens: ['&[i32]', '.iter().sum()'],
    tryItHint: 'Accept `&[i32]` so the function borrows both `Vec` and fixed arrays.',
    sampleOutput: '12',
  },
  {
    id: 'syn-strings',
    group: 'Collections & Traits',
    title: 'String vs &str',
    syntax: 'fn greet(name: &str) -> String { format!("hi {name}") }',
    summary: '`String` is an owned, growable UTF-8 heap buffer. `&str` is a lightweight immutable slice view (`ptr + len`) into any UTF-8 text. Functions should almost always accept `&str` rather than `&String`.',
    keyRules: [
      'UTF-8 strings cannot be indexed by byte position (`s[0]` fails to compile); iterate `.chars()` or `.bytes()`.',
      'String literals `"cmd_vel"` have type `&\'static str` (baked right into the binary).',
      'Use `format!` to build formatted `String` values cleanly.',
    ],
    exampleCode: `fn normalize_topic(raw: &str) -> String {
    let t = raw.trim();
    if t.starts_with('/') { t.to_string() } else { format!("/{t}") }
}`,
    tryItStarter: `fn full_topic(ns: &str, name: &str) -> String {
    format!("/{ns}/{name}")
}
fn main() { println!("{}", full_topic("amr1", "scan")); }`,
    tryItExpected: '/amr1/scan',
    tryItCheckTokens: ['&str', 'format!'],
    tryItHint: 'Take `&str` parameters and return `String` via `format!`.',
    sampleOutput: '/amr1/scan',
  },
  {
    id: 'syn-traits',
    group: 'Collections & Traits',
    title: 'Traits & Generics',
    syntax: 'trait Sensor { fn read(&self) -> f64; }  fn avg<T: Sensor>(s: &T) -> f64',
    summary: 'Traits define shared behavior contracts (similar to interfaces or typeclasses) with zero-cost monomorphization when used with generics (`T: Trait` / `impl Trait`), or dynamic dispatch via `dyn Trait` when heterogeneous collections are required.',
    keyRules: [
      'Prefer `T: Trait` / `where` bounds on hot control loops for static dispatch and inlining.',
      'Use `Box<dyn Trait>` when storing mixed sensor drivers inside one `Vec`.',
      'Trait implementations can be tested cleanly with lightweight fake/mock structs.',
    ],
    exampleCode: `pub trait RangeSensor {
    fn distance_m(&self) -> Option<f32>;
}

pub fn is_blocked<S: RangeSensor>(sensor: &S, limit: f32) -> bool {
    sensor.distance_m().map_or(true, |d| d < limit)
}`,
    tryItStarter: `trait Scale { fn twice(&self) -> i32; }
impl Scale for i32 {
    fn twice(&self) -> i32 { self * 2 }
}
fn main() { println!("{}", 7.twice()); }`,
    tryItExpected: '14',
    tryItCheckTokens: ['trait Scale', 'impl Scale for i32'],
    tryItHint: 'Implement `Scale` for `i32` and return `self * 2`.',
    sampleOutput: '14',
  },
  {
    id: 'syn-iter',
    group: 'Collections & Traits',
    title: 'Closures & Iterators',
    syntax: 'ranges.iter().copied().filter(|r| r.is_finite()).reduce(f32::min)',
    summary: 'Iterator chains compile down to tight loops with bounds-check elimination and zero intermediate `Vec` allocations — lazy until consumed by `.collect()`, `.sum()`, `.fold()`, or `.reduce()`.',
    keyRules: [
      'Closures infer types automatically and capture environment by `&T`, `&mut T`, or `move` (ownership).',
      'Nothing executes until a consuming adapter (`.collect()`, `.count()`, `.for_each()`) runs.',
      'Chain `.copied()` when iterating `&[f32]`/`&[i32]` to simplify arithmetic closures.',
    ],
    exampleCode: `pub fn min_valid_range(ranges: &[f32], min_r: f32, max_r: f32) -> Option<f32> {
    ranges.iter()
        .copied()
        .filter(|r| r.is_finite() && *r >= min_r && *r <= max_r)
        .reduce(f32::min)
}`,
    tryItStarter: `fn main() {
    let vals = [1, 2, 3, 4];
    let evens_sum: i32 = vals.iter().copied().filter(|x| x % 2 == 0).sum();
    println!("{evens_sum}");
}`,
    tryItExpected: '6',
    tryItCheckTokens: ['.filter(', '.sum()'],
    tryItHint: 'Chain `.filter(|x| x % 2 == 0).sum()` on the iterator.',
    sampleOutput: '6',
  },
  {
    id: 'syn-smartptr',
    group: 'Systems & Concurrency',
    title: 'Smart Pointers & Mutex',
    syntax: 'Arc<Mutex<T>> // thread-safe shared mutable state',
    summary: '`Box<T>` allocates uniquely on the heap (great for recursive trees or `dyn Trait`). `Rc<T>` shares within one thread; `Arc<T>` uses atomic ref-counting across threads, paired with `Mutex<T>` or `RwLock<T>` for interior mutability.',
    keyRules: [
      'Always drop `MutexGuard` promptly — never hold it across `.await` or blocking hardware I/O.',
      'Prefer message passing (`crossbeam_channel::bounded`) over shared `Arc<Mutex<T>>` where possible.',
      'Rust refuses to compile non-`Send`/`Sync` types moved across threads.',
    ],
    exampleCode: `use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let shared = Arc::new(Mutex::new(0u32));
    let c = Arc::clone(&shared);
    let h = thread::spawn(move || { *c.lock().unwrap() += 1; });
    h.join().unwrap();
    println!("{}", *shared.lock().unwrap());
}`,
    tryItStarter: `use std::sync::{Arc, Mutex};
fn main() {
    let state = Arc::new(Mutex::new(10));
    *state.lock().unwrap() += 5;
    println!("{}", *state.lock().unwrap());
}`,
    tryItExpected: '15',
    tryItCheckTokens: ['Arc::new', 'Mutex::new', '.lock()'],
    tryItHint: 'Lock the `Mutex` and mutate through the dereferenced guard.',
    sampleOutput: '15',
  },
  {
    id: 'syn-errors',
    group: 'Systems & Concurrency',
    title: 'thiserror & anyhow Patterns',
    syntax: '#[derive(thiserror::Error, Debug)] enum DriverErr { ... }',
    summary: 'In libraries (`robot_core`, `robot_proto`), expose strongly typed error enums via `thiserror` so callers can match exact failure variants. In binaries/CLIs, `anyhow::Result<T>` with `.context(...)` gives clean stackable diagnostics.',
    keyRules: [
      'Use `thiserror` inside library crates; never leak `anyhow::Error` across reusable robotics crate boundaries.',
      'Attach actionable context with `.with_context(|| format!("port {p}"))`.',
      'Design every error variant to tell the operator WHAT failed and WHICH input caused it.',
    ],
    exampleCode: `#[derive(Debug, PartialEq)]
pub enum CfgError {
    NegativeSpeed(f64),
    MissingPort,
}

impl std::fmt::Display for CfgError {
    fn fmt(&self, f: &mut std::fmt::Formatter<\'_>) -> std::fmt::Result {
        match self {
            Self::NegativeSpeed(v) => write!(f, "max_vel must be > 0, got {v}"),
            Self::MissingPort => write!(f, "serial port cannot be empty"),
        }
    }
}`,
    tryItStarter: `fn validate_limit(v: f64) -> Result<f64, &\'static str> {
    if v > 0.0 && v.is_finite() { Ok(v) } else { Err("invalid speed limit") }
}
fn main() { println!("{:?}", validate_limit(-1.0)); }`,
    tryItExpected: 'Err("invalid speed limit")',
    tryItCheckTokens: ['Result<f64', 'Err('],
    tryItHint: 'Return `Err("invalid speed limit")` when `v <= 0.0` or non-finite.',
    sampleOutput: 'Err("invalid speed limit")',
  },
  {
    id: 'syn-macros',
    group: 'Systems & Concurrency',
    title: 'macro_rules! & Derive Macros',
    syntax: 'macro_rules! clamp_cmd { ($v:expr, $lim:expr) => { ... }; }',
    summary: 'Declarative `macro_rules!` matches token trees (`expr`, `ident`, `ty`, `tt`) hygienically at compile time to eliminate boilerplate. Procedural derive macros (`syn` + `quote`) inspect ASTs to generate trait impls automatically.',
    keyRules: [
      'Always evaluate macro `$expr` arguments once into a `let` binding to avoid double side effects.',
      'Declarative macros are hygienic: internal variables never collide with caller bindings.',
      'Keep macros small; prefer plain functions or traits whenever normal generics suffice.',
    ],
    exampleCode: `macro_rules! safe_clamp {
    ($val:expr, $limit:expr) => {{
        let v: f64 = $val;
        if !v.is_finite() { 0.0 } else { v.clamp(-$limit, $limit) }
    }};
}

fn main() {
    println!("{}", safe_clamp!(f64::NAN, 1.0));
}`,
    tryItStarter: `macro_rules! deg_to_rad {
    ($deg:expr) => { ($deg as f64).to_radians() };
}
fn main() { println!("{:.2}", deg_to_rad!(180)); }`,
    tryItExpected: '3.14',
    tryItCheckTokens: ['macro_rules!', 'to_radians'],
    tryItHint: 'Match `($deg:expr)` inside `macro_rules! deg_to_rad`.',
    sampleOutput: '3.14',
  },
  {
    id: 'syn-unsafe',
    group: 'Systems & Concurrency',
    title: 'unsafe Soundness & Atomics',
    syntax: 'flag.store(true, Ordering::Release);  flag.load(Ordering::Acquire);',
    summary: '`unsafe` unlocks five operations (raw ptr deref, `unsafe fn`, FFI, mutable statics, unsafe traits) — it does NOT disable the borrow checker. Document every invariant in a `// SAFETY:` comment and pair lock-free flags with `Release`/`Acquire` atomics.',
    keyRules: [
      'Every `unsafe { ... }` block MUST carry a `// SAFETY:` comment proving preconditions hold.',
      'Never unwind (panic) across an `extern "C"` FFI boundary — it is instant Undefined Behavior.',
      'Use `Ordering::Relaxed` only for standalone counters; use `Release`/`Acquire` to publish shared payloads across threads.',
    ],
    exampleCode: `use std::sync::atomic::{AtomicBool, Ordering};

static ESTOP: AtomicBool = AtomicBool::new(false);

pub fn trip_estop() {
    ESTOP.store(true, Ordering::Release);
}

pub fn is_estopped() -> bool {
    ESTOP.load(Ordering::Acquire)
}`,
    tryItStarter: `use std::sync::atomic::{AtomicU64, Ordering};
fn main() {
    let drops = AtomicU64::new(0);
    drops.fetch_add(1, Ordering::Relaxed);
    println!("{}", drops.load(Ordering::Acquire));
}`,
    tryItExpected: '1',
    tryItCheckTokens: ['AtomicU64', 'Ordering::'],
    tryItHint: 'Use `Ordering::Relaxed` for counters and `Ordering::Acquire` when synchronizing.',
    sampleOutput: '1',
  },
];

export const RUST_SYNTAX_GROUPS: RustSyntaxTopic['group'][] = [
  'Basics',
  'Memory & Types',
  'Collections & Traits',
  'Systems & Concurrency',
];
