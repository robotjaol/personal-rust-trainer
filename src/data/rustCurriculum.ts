import type { Lesson } from '../types/learning';

export const RUST_LESSONS: Lesson[] = [
  {
    id: 'rs-cargo-structure',
    track: 'rust',
    unitId: 'rs-u1',
    unitTitle: 'Foundations & Tooling',
    unitOrder: 1,
    order: 6,
    title: 'Cargo, Packages, and Crate Layout',
    summary: 'Understand how Cargo organizes manifests, binary targets, libraries, and reproducible builds.',
    objective: 'Distinguish packages from crates, configure Cargo.toml dependencies, and run check/build/test workflows.',
    prerequisites: ['rs-control-flow'],
    estimatedMinutes: 8,
    xpReward: 50,
    isCheckpoint: true,
    level: 'Foundations',
    concepts: ['cargo', 'crate', 'Cargo.toml', 'Cargo.lock', 'edition', 'binary', 'library'],
    sections: [
      {
        heading: 'Packages vs. Crates',
        body: 'A crate is the smallest compilation unit in Rust—either a binary crate (with a `main` function) or a library crate (exposing items from `src/lib.rs`). A Cargo package bundles one `Cargo.toml` manifest with zero or one library crate and any number of binary crates placed in `src/bin/`.',
      },
      {
        heading: 'Reproducible Builds',
        body: 'Semantic version constraints live in `Cargo.toml`. When Cargo resolves dependencies, it writes exact versions and checksums into `Cargo.lock`. Commit `Cargo.lock` for binary applications and robotics executables; libraries traditionally ignore it so downstream consumers resolve compatible versions.',
      },
    ],
    example: {
      title: 'Minimal robotics package manifest',
      language: 'yaml',
      code: `[package]
name = "imu_filter"
version = "0.1.0"
edition = "2021"

[dependencies]
serde = { version = "1.0", features = ["derive"] }
thiserror = "1.0"`,
      annotation: 'Declaring `edition = "2021"` enables modern disjoint closure capture and Cargo feature resolver v2 without breaking older crates.',
    },
    errorDistinctions: [
      {
        category: 'compiler',
        symptom: 'error[E0601]: `main` function not found in crate',
        cause: 'Binary target `src/main.rs` lacks `fn main()`.',
        resolution: 'Add `fn main()` or move reusable code into `src/lib.rs`.',
      },
      {
        category: 'config',
        symptom: 'failed to select a version for dependency',
        cause: 'Conflicting SemVer requirements across workspace crates.',
        resolution: 'Inspect the dependency graph with `cargo tree` and align versions.',
      },
    ],
    completionCriteria: 'Correctly identify Cargo crate boundaries and fix a package manifest check.',
    exercises: [
      {
        id: 'rs-cargo-ex1',
        kind: 'multiple_choice',
        prompt: 'Which file should generally be committed to version control for a standalone robot telemetry executable?',
        options: [
          { id: 'a', label: 'target/release/ artifacts', detail: 'Compiled binaries vary by host architecture.' },
          { id: 'b', label: 'Cargo.lock', detail: 'Pins exact dependency versions for reproducible builds.' },
          { id: 'c', label: '~/.cargo/config.toml', detail: 'User-local toolchain configuration.' },
        ],
        correctOptionId: 'b',
        hint: 'Think about reproducible dependency resolution across build machines.',
        explanation: 'Binary packages commit `Cargo.lock` so every developer and CI runner compiles against identical resolved crate versions.',
        dimension: 'conceptual',
      },
      {
        id: 'rs-cargo-ex2',
        kind: 'multiple_choice',
        prompt: 'How many library crates can a single Cargo package contain?',
        options: [
          { id: 'a', label: 'At most one (`src/lib.rs`)', detail: 'Use a Cargo workspace for multiple libraries.' },
          { id: 'b', label: 'Unlimited library crates in `src/libs/`' },
          { id: 'c', label: 'Exactly one binary and one library are required' },
        ],
        correctOptionId: 'a',
        hint: 'Cargo maps one library target per package manifest.',
        explanation: 'A package may contain zero or one library crate (`src/lib.rs`) alongside any number of binary crates in `src/bin/`.',
        dimension: 'syntax',
      },
    ],
  },
  {
    id: 'rs-variables-types',
    track: 'rust',
    unitId: 'rs-u1',
    unitTitle: 'Foundations & Tooling',
    unitOrder: 1,
    order: 2,
    title: 'Bindings, Mutability, and Scalar Types',
    summary: 'Master immutable-by-default bindings, shadowing, fixed-width integers, and strict numeric conversions.',
    objective: 'Choose between `let`, `let mut`, `const`, and shadowing while avoiding implicit numeric loss.',
    prerequisites: ['rs-hello-syntax'],
    estimatedMinutes: 9,
    xpReward: 45,
    level: 'Foundations',
    concepts: ['let', 'mut', 'shadowing', 'const', 'i32', 'f64', 'usize'],
    sections: [
      {
        heading: 'Immutability as a Design Signal',
        body: 'Rust bindings are immutable by default. Marking a binding `mut` signals to both the compiler and future readers that the value changes in place. Unlike mutation, shadowing (`let x = ...; let x = ...;`) creates a new binding that can even change type without mutating the original storage.',
      },
      {
        heading: 'Explicit Widths and No Implicit Coercion',
        body: 'Hardware interfaces and binary protocols demand predictable widths (`u8`, `u16`, `i32`, `f64`, `usize`). Rust refuses to silently widen an `i32` into an `f64`—use explicit `as` casts only when loss/wrapping is intentional, or `From::from` / `TryFrom::try_from` for safe conversions.',
      },
    ],
    example: {
      title: 'Shadowing to transform raw encoder counts',
      language: 'rust',
      code: `fn ticks_to_radians(raw: &str) -> Result<f64, std::num::ParseIntError> {
    let ticks: i32 = raw.trim().parse()?;
    let ticks_per_rev: f64 = 4096.0;
    Ok((f64::from(ticks) / ticks_per_rev) * std::f64::consts::TAU)
}`,
      annotation: '`f64::from(ticks)` guarantees lossless conversion from `i32` to `f64` at compile time.',
    },
    errorDistinctions: [
      {
        category: 'compiler',
        symptom: 'error[E0384]: cannot assign twice to immutable variable',
        cause: 'Reassigning a `let` binding without `mut`.',
        resolution: 'Add `mut` if in-place update is required, or shadow with a new `let`.',
      },
      {
        category: 'runtime',
        symptom: 'attempt to add with overflow (debug) / wrapping (release)',
        cause: 'Integer arithmetic exceeded the fixed bit width.',
        resolution: 'Use `checked_add`, `saturating_add`, or a wider integer type.',
      },
    ],
    completionCriteria: 'Fix a mutability compiler error and predict shadowing behavior.',
    exercises: [
      {
        id: 'rs-var-ex1',
        kind: 'debugging',
        prompt: 'Fix the binding so the wheel pulse counter can be incremented safely without using `unsafe` or `.unwrap()`.',
        language: 'rust',
        starterCode: `fn count_pulses(n: u32) -> u32 {\n    let total = 0u32;\n    for _ in 0..n {\n        total += 1;\n    }\n    total\n}`,
        solutionCode: `fn count_pulses(n: u32) -> u32 {\n    let mut total = 0u32;\n    for _ in 0..n {\n        total += 1;\n    }\n    total\n}`,
        evaluationRules: [
          {
            id: 'has-mut',
            label: 'Declare `total` as mutable with `let mut total`',
            pattern: 'let\\s+mut\\s+total\\b',
            mustMatch: true,
            diagnostic: 'Binding `total` is still immutable; `total += 1` will trigger E0384.',
            category: 'compiler',
          },
          {
            id: 'returns-total',
            label: 'Return `total` from the function',
            pattern: 'total\\s*\\}?\\s*$',
            mustMatch: true,
            diagnostic: 'Keep `total` as the final return expression.',
            category: 'logical',
          },
        ],
        hint: 'Only one keyword is missing on the line declaring `total`.',
        explanation: 'Adding `mut` to `let mut total = 0u32;` allows in-place increments inside the loop.',
        dimension: 'debugging',
        errorCategory: 'compiler',
      },
      {
        id: 'rs-var-ex2',
        kind: 'output_prediction',
        prompt: 'What does this function return?',
        codeContext: `fn compute() -> usize {\n    let reading = "  42  ";\n    let reading = reading.trim();\n    let reading = reading.len();\n    reading * 2\n}`,
        language: 'rust',
        options: [
          { id: 'a', label: 'Compile error: cannot change type of `reading`' },
          { id: 'b', label: '4', detail: 'Trimmed string `"42"` has length 2; doubled is 4.' },
          { id: 'c', label: '84', detail: 'Shadowing does not parse integers automatically.' },
        ],
        correctOptionId: 'b',
        hint: 'Shadowing creates a brand-new binding with its own type.',
        explanation: 'Each `let reading` shadows the previous one: `&str` -> trimmed `&str` (`"42"`) -> `usize` (`2`), then returns `4`.',
        dimension: 'syntax',
      },
    ],
  },
  {
    id: 'rs-ownership-moves',
    track: 'rust',
    unitId: 'rs-u2',
    unitTitle: 'Ownership, Borrowing & Lifetimes',
    unitOrder: 2,
    order: 1,
    title: 'Ownership and Move Semantics',
    summary: 'Internalize the three ownership rules and distinguish heap moves from stack `Copy` types.',
    objective: 'Predict when values move versus copy and resolve use-after-move compiler errors without excessive cloning.',
    prerequisites: ['rs-cargo-structure'],
    estimatedMinutes: 11,
    xpReward: 55,
    level: 'Core',
    concepts: ['ownership', 'move', 'copy', 'drop', 'stack', 'heap', 'RAII'],
    sections: [
      {
        heading: 'Three Invariants',
        body: 'Every value in Rust has a single owner. Only one owner can exist at any time. When the owner goes out of scope, the value is dropped deterministically—freeing heap memory, closing sockets, or releasing hardware file descriptors with zero garbage collector pause.',
      },
      {
        heading: 'Move vs. Copy',
        body: 'Types owning heap allocations (like `String`, `Vec<T>`, or `Box<T>`) transfer ownership on assignment or function call—a move. Plain fixed-size stack types (`i32`, `f64`, `bool`, tuples of `Copy` types) implement the `Copy` marker trait and duplicate their bits cheaply.',
      },
    ],
    example: {
      title: 'Ownership transfer into a telemetry packet',
      language: 'rust',
      code: `struct Packet {
    frame_id: String,
    payload: Vec<u8>,
}

fn send(p: Packet) {
    // \`p\` is owned here and dropped at the closing brace.
    println!("{} bytes on {}", p.payload.len(), p.frame_id);
}

fn main() {
    let pkt = Packet {
        frame_id: String::from("laser_link"),
        payload: vec![1, 2, 3],
    };
    send(pkt); // Ownership moved into \`send\`.
}`,
      annotation: 'After `send(pkt)`, reading `pkt.frame_id` in `main` is rejected at compile time with E0382.',
    },
    errorDistinctions: [
      {
        category: 'compiler',
        symptom: 'error[E0382]: borrow of moved value',
        cause: 'Value ownership transferred to another binding or function before being reused.',
        resolution: 'Borrow via `&T`, return ownership, or explicitly `.clone()` only when a separate heap copy is justified.',
      },
    ],
    completionCriteria: 'Analyze ownership transfer correctly and explain E0382.',
    exercises: [
      {
        id: 'rs-own-ex1',
        kind: 'ownership_analysis',
        prompt: 'What happens when the following code is compiled?',
        codeContext: `fn log_frame(name: String) {\n    println!("{name}");\n}\n\nfn main() {\n    let frame = String::from("base_link");\n    log_frame(frame);\n    println!("{frame}");\n}`,
        language: 'rust',
        options: [
          { id: 'a', label: 'Prints `base_link` twice' },
          { id: 'b', label: 'Compiler error E0382: borrow of moved value `frame`', detail: '`String` does not implement `Copy`.' },
          { id: 'c', label: 'Runtime null pointer panic' },
        ],
        correctOptionId: 'b',
        hint: '`log_frame` takes `String` by value, not `&str` or `&String`.',
        explanation: 'Passing `frame` by value moves ownership into `log_frame`, where it is dropped when the function returns. Reusing it in `main` fails at compile time.',
        dimension: 'debugging',
        errorCategory: 'compiler',
      },
      {
        id: 'rs-own-ex2',
        kind: 'multiple_choice',
        prompt: 'Which type below implements `Copy` by default?',
        options: [
          { id: 'a', label: '`String`' },
          { id: 'b', label: '`Vec<f64>`' },
          { id: 'c', label: '`(f64, f64)`', detail: 'Tuples are `Copy` when all elements are `Copy`.' },
        ],
        correctOptionId: 'c',
        hint: 'Types with heap allocations cannot be trivially bitwise copied.',
        explanation: '`(f64, f64)` lives purely on the stack and holds no heap pointer, so Rust implements `Copy` for it.',
        dimension: 'conceptual',
      },
    ],
  },
  {
    id: 'rs-borrowing-slices',
    track: 'rust',
    unitId: 'rs-u2',
    unitTitle: 'Ownership, Borrowing & Lifetimes',
    unitOrder: 2,
    order: 2,
    title: 'Borrowing, References, and Slices',
    summary: 'Apply the aliasing XOR mutability rule and write flexible APIs using `&str` and `&[T]` slices.',
    objective: 'Fix simultaneous mutable and immutable borrow conflicts and prefer slice parameters over owned collections.',
    prerequisites: ['rs-ownership-moves'],
    estimatedMinutes: 12,
    xpReward: 60,
    level: 'Core',
    concepts: ['reference', 'borrowing', '&mut', 'slice', '&str', 'aliasing', 'NLL'],
    sections: [
      {
        heading: 'Shared Reads or Exclusive Write',
        body: 'At any point in a program, a value may have either any number of immutable references (`&T`) or exactly one mutable reference (`&mut T`), never both simultaneously. This eliminates data races and iterator invalidation statically at compile time.',
      },
      {
        heading: 'Slices Avoid Unnecessary Allocations',
        body: 'Functions that only inspect text or sequences should accept `&str` instead of `&String`, and `&[T]` instead of `&Vec<T>`. A slice is a fat pointer `(data_ptr, len)` borrowing any contiguous region—heap, stack array, or static literal.',
      },
    ],
    example: {
      title: 'Zero-copy moving average over a sensor slice',
      language: 'rust',
      code: `fn mean_range(samples: &[f32]) -> Option<f32> {
    if samples.is_empty() {
        return None;
    }
    let sum: f32 = samples.iter().sum();
    Some(sum / samples.len() as f32)
}`,
      annotation: 'Accepting `&[f32]` works seamlessly for `&Vec<f32>`, fixed arrays `&[f32; 8]`, and sub-slices `&buf[2..6]`.',
    },
    errorDistinctions: [
      {
        category: 'compiler',
        symptom: 'error[E0502]: cannot borrow as mutable because it is also borrowed as immutable',
        cause: 'An immutable reference is still live when `&mut` is requested.',
        resolution: 'Finish reading through the immutable reference before acquiring `&mut`, or copy out the needed scalar.',
      },
    ],
    completionCriteria: 'Refactor an owned parameter to a borrow and pass borrow-checker reasoning.',
    exercises: [
      {
        id: 'rs-bor-ex1',
        kind: 'code_completion',
        prompt: 'Update `header_bytes` so it borrows the buffer as a byte slice without taking ownership.',
        language: 'rust',
        starterCode: `fn header_bytes(buf: Vec<u8>) -> bool {\n    buf.len() >= 4\n}`,
        solutionCode: `fn header_bytes(buf: &[u8]) -> bool {\n    buf.len() >= 4\n}`,
        evaluationRules: [
          {
            id: 'uses-slice',
            label: 'Accept `buf: &[u8]` as parameter type',
            pattern: 'fn\\s+header_bytes\\s*\\(\\s*buf\\s*:\\s*&\\[u8\\]\\s*\\)',
            mustMatch: true,
            diagnostic: 'Parameter `buf` should have slice reference type `&[u8]`.',
            category: 'compiler',
          },
        ],
        hint: 'Replace `Vec<u8>` with `&[u8]`.',
        explanation: 'Taking `&[u8]` lets callers keep ownership and works for arrays, vectors, and sub-slices alike.',
        dimension: 'implementation',
      },
      {
        id: 'rs-bor-ex2',
        kind: 'ownership_analysis',
        prompt: 'With Non-Lexical Lifetimes (NLL), why does this compile cleanly in Rust 2021?',
        codeContext: `let mut readings = vec![1.0, 2.0];\nlet first = &readings[0];\nprintln!("{first}");\nreadings.push(3.0);`,
        language: 'rust',
        options: [
          { id: 'a', label: '`first` is last used inside `println!`, ending its borrow before `push`.', detail: 'Borrows end at last use, not always at the closing brace.' },
          { id: 'b', label: '`Vec::push` ignores immutable borrows.' },
          { id: 'c', label: 'It actually fails to compile with E0502.' },
        ],
        correctOptionId: 'a',
        hint: 'Compare lexical scope vs. last use of `first`.',
        explanation: 'NLL ends the immutable borrow right after `println!("{first}")`, so the mutable borrow required by `push` does not overlap.',
        dimension: 'conceptual',
      },
    ],
  },
  {
    id: 'rs-lifetimes',
    track: 'rust',
    unitId: 'rs-u2',
    unitTitle: 'Ownership, Borrowing & Lifetimes',
    unitOrder: 2,
    order: 4,
    title: 'Lifetimes and Reference Validity',
    summary: 'Relate input and output reference scopes explicitly without changing how long data lives.',
    objective: "Read and write `'a` lifetime annotations on functions and structs, and recognize dangling references.",
    prerequisites: ['rs-strings-utf8'],
    estimatedMinutes: 12,
    xpReward: 65,
    isCheckpoint: true,
    level: 'Core',
    concepts: ['lifetimes', "'a", 'elision', "'static", 'dangling reference'],
    sections: [
      {
        heading: 'Lifetimes Describe Constraints, Not Extensions',
        body: 'Lifetime annotations never extend how long a value lives. They tell the borrow checker how the validity of returned references relates to input references so it can prove no reference ever outlives its referent.',
      },
      {
        heading: 'Elision Rules',
        body: 'Most functions do not require explicit lifetimes because the compiler infers them when there is a single input reference or a `&self`/`&mut self` receiver. Explicit `\'a` is required when multiple input references could feed the returned reference.',
      },
    ],
    example: {
      title: 'Selecting the longer-named frame without allocating',
      language: 'rust',
      code: `fn pick_longer<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}`,
      annotation: 'The returned `&str` is valid only for the intersection (shorter) of the two input borrows.',
    },
    completionCriteria: 'Annotate a multi-input reference signature and diagnose a dangling return.',
    exercises: [
      {
        id: 'rs-life-ex1',
        kind: 'code_completion',
        prompt: 'Add explicit lifetime parameter `\'a` linking both input references and the return reference.',
        language: 'rust',
        starterCode: `fn first_nonempty(a: &str, b: &str) -> &str {\n    if !a.is_empty() { a } else { b }\n}`,
        solutionCode: `fn first_nonempty<'a>(a: &'a str, b: &'a str) -> &'a str {\n    if !a.is_empty() { a } else { b }\n}`,
        evaluationRules: [
          {
            id: 'generic-lt',
            label: 'Declare `<\'a>` on `first_nonempty`',
            pattern: "fn\\s+first_nonempty\\s*<\\s*'a\\s*>",
            mustMatch: true,
            diagnostic: 'Missing lifetime parameter `<\'a>` in the function signature.',
            category: 'compiler',
          },
          {
            id: 'annotated-params',
            label: 'Annotate inputs and return type with `&\'a str`',
            pattern: "a\\s*:\\s*&'a\\s+str\\s*,\\s*b\\s*:\\s*&'a\\s+str\\s*\\)\\s*->\\s*&'a\\s+str",
            mustMatch: true,
            diagnostic: 'Both parameters and the return type must carry `&\'a str`.',
            category: 'compiler',
          },
        ],
        hint: 'Match the signature pattern `fn name<\'a>(a: &\'a str, b: &\'a str) -> &\'a str`.',
        explanation: 'Explicit `\'a` ties the returned borrow to the shorter of `a` and `b`.',
        dimension: 'syntax',
      },
      {
        id: 'rs-life-ex2',
        kind: 'error_diagnosis',
        prompt: 'Why is returning `&local_string` from a function rejected by the compiler?',
        options: [
          { id: 'a', label: '`local_string` is dropped at function exit, which would leave a dangling pointer.' },
          { id: 'b', label: 'References cannot point to heap data.' },
          { id: 'c', label: 'You only need to add `<\'static>` to make it compile.' },
        ],
        correctOptionId: 'a',
        hint: 'Return the owned `String` instead of a reference to it.',
        explanation: 'Lifetimes cannot keep a local variable alive past the end of its scope. Return owned data (`String`) instead.',
        dimension: 'debugging',
        errorCategory: 'compiler',
      },
    ],
  },
  {
    id: 'rs-structs-enums-match',
    track: 'rust',
    unitId: 'rs-u3',
    unitTitle: 'Data Modeling, Collections & Modules',
    unitOrder: 3,
    order: 1,
    title: 'Structs, Enums, and Exhaustive Matching',
    summary: 'Model domain states cleanly so invalid robot states become unrepresentable at compile time.',
    objective: 'Combine structs, tagged enums, and exhaustive `match` expressions.',
    prerequisites: ['rs-lifetimes'],
    estimatedMinutes: 10,
    xpReward: 50,
    level: 'Core',
    concepts: ['struct', 'enum', 'match', 'Option', 'exhaustiveness'],
    sections: [
      {
        heading: 'Algebraic Data Types',
        body: 'Unlike C enums that are just integers, Rust enum variants can carry distinct typed payloads. This lets a robot state machine store target coordinates strictly inside `NavState::Navigating { x, y }`, eliminating orphan nullable fields.',
      },
      {
        heading: 'Exhaustive Pattern Matching',
        body: 'Every `match` must cover all possible variants. When a new enum variant is added later, the compiler flags every unhandled site across the workspace—turning potential field bugs into immediate compile-time tasks.',
      },
    ],
    example: {
      title: 'Explicit navigation state machine',
      language: 'rust',
      code: `enum NavState {
    Idle,
    Moving { vx: f64, wz: f64 },
    Fault(u16),
}

fn describe(state: &NavState) -> &'static str {
    match state {
        NavState::Idle => "standing by",
        NavState::Moving { vx, .. } if *vx > 0.0 => "driving forward",
        NavState::Moving { .. } => "maneuvering",
        NavState::Fault(_) => "fault active",
    }
}`,
      annotation: 'Match guards (`if *vx > 0.0`) refine patterns while keeping exhaustive fallthrough coverage.',
    },
    completionCriteria: 'Model a state enum and handle variants exhaustively.',
    exercises: [
      {
        id: 'rs-enum-ex1',
        kind: 'multiple_choice',
        prompt: 'What is the main safety advantage of Rust `Option<T>` over null pointers?',
        options: [
          { id: 'a', label: 'It forces callers to explicitly handle the `None` case at compile time.' },
          { id: 'b', label: 'It allocates the value on the heap for safety.' },
          { id: 'c', label: 'It converts missing values to zero automatically.' },
        ],
        correctOptionId: 'a',
        hint: 'Consider how `match`, `if let`, and `?` interact with `Option<T>`.',
        explanation: '`Option<T>` encodes presence in the type system so you cannot accidentally dereference an absent value.',
        dimension: 'conceptual',
      },
    ],
  },
  {
    id: 'rs-traits-generics',
    track: 'rust',
    unitId: 'rs-u4',
    unitTitle: 'Traits, Generics & Error Handling',
    unitOrder: 4,
    order: 1,
    title: 'Generics, Traits, and Static Dispatch',
    summary: 'Express shared capabilities across hardware drivers using traits and zero-cost monomorphization.',
    objective: 'Compare static dispatch (`impl Trait` / `T: Trait`) with dynamic dispatch (`dyn Trait`).',
    prerequisites: ['rs-modules-visibility'],
    estimatedMinutes: 11,
    xpReward: 55,
    level: 'Core',
    concepts: ['trait', 'generic', 'impl Trait', 'dyn Trait', 'monomorphization'],
    sections: [
      {
        heading: 'Zero-Cost Abstractions via Static Dispatch',
        body: 'Generic functions constrained by trait bounds (`fn read<S: ImuSensor>(s: &S)`) are monomorphized at compile time—generating specialized machine code with inlining opportunities and no vtable indirection.',
      },
      {
        heading: 'Heterogeneous Collections with `dyn Trait`',
        body: 'When a plugin list or diagnostics vector holds different concrete types decided at runtime, use trait objects (`Vec<Box<dyn DiagnosticCheck>>`). That incurs one pointer indirection per call while keeping interfaces clean.',
      },
    ],
    example: {
      title: 'Hardware-agnostic sensor trait',
      language: 'rust',
      code: `pub trait RangeSensor {
    fn sample_meters(&mut self) -> Option<f32>;
}

pub fn read_avg<S: RangeSensor>(sensor: &mut S, count: usize) -> Option<f32> {
    let mut sum = 0.0;
    let mut valid = 0usize;
    for _ in 0..count {
        if let Some(d) = sensor.sample_meters() {
            sum += d;
            valid += 1;
        }
    }
    (valid > 0).then_some(sum / valid as f32)
}`,
      annotation: 'Swapping a real UART sensor for a deterministic mock in unit tests requires zero changes to `read_avg`.',
    },
    completionCriteria: 'Choose the right dispatch model for a robotics driver interface.',
    exercises: [
      {
        id: 'rs-trait-ex1',
        kind: 'multiple_choice',
        prompt: 'You need a single `Vec` storing three different sensor driver structs implementing `HealthCheck`. Which type works?',
        options: [
          { id: 'a', label: '`Vec<HealthCheck>`' },
          { id: 'b', label: '`Vec<Box<dyn HealthCheck>>`', detail: 'Heap-allocated trait objects have uniform pointer size.' },
          { id: 'c', label: '`Vec<impl HealthCheck>`' },
        ],
        correctOptionId: 'b',
        hint: 'All elements inside a `Vec` must have the exact same compile-time size.',
        explanation: 'Trait objects behind `Box<dyn HealthCheck>` give every heterogeneous element a uniform fat-pointer size.',
        dimension: 'application',
      },
    ],
  },
  {
    id: 'rs-error-handling',
    track: 'rust',
    unitId: 'rs-u4',
    unitTitle: 'Traits, Generics & Error Handling',
    unitOrder: 4,
    order: 3,
    title: 'Recoverable Errors with Result and `?`',
    summary: 'Replace brittle panics with typed errors propagated cleanly via the `?` operator.',
    objective: 'Distinguish recoverable `Result<T, E>` from unrecoverable `panic!`, and refactor `.unwrap()`.',
    prerequisites: ['rs-trait-bounds-assoc'],
    estimatedMinutes: 10,
    xpReward: 55,
    isCheckpoint: true,
    level: 'Core',
    concepts: ['Result', '?', 'panic!', 'unwrap', 'thiserror', 'From'],
    sections: [
      {
        heading: 'Explicit Failure Channels',
        body: 'In robotics software, serial ports disconnect and frames drop routinely. Calling `.unwrap()` crashes the node process abruptly. Returning `Result<T, E>` documents failure paths in the function signature so callers must retry, degrade gracefully, or escalate.',
      },
    ],
    example: {
      title: 'Propagating parse errors with `?`',
      language: 'rust',
      code: `fn parse_speed(raw: &str) -> Result<f64, std::num::ParseFloatError> {
    let v: f64 = raw.trim().parse()?;
    Ok(v.clamp(-2.0, 2.0))
}`,
      annotation: 'The `?` operator returns early on `Err(e)` after applying `From::from(e)` if error types differ.',
    },
    completionCriteria: 'Refactor an `.unwrap()` call to safe error propagation.',
    exercises: [
      {
        id: 'rs-err-ex1',
        kind: 'debugging',
        prompt: 'Remove `.unwrap()` and propagate the parse error safely using the `?` operator.',
        language: 'rust',
        starterCode: `fn parse_port(raw: &str) -> Result<u16, std::num::ParseIntError> {\n    let port = raw.trim().parse::<u16>().unwrap();\n    Ok(port)\n}`,
        solutionCode: `fn parse_port(raw: &str) -> Result<u16, std::num::ParseIntError> {\n    let port = raw.trim().parse::<u16>()?;\n    Ok(port)\n}`,
        evaluationRules: [
          {
            id: 'no-unwrap',
            label: 'Remove `.unwrap()`',
            pattern: '\\.unwrap\\s*\\(',
            mustMatch: false,
            diagnostic: 'Found `.unwrap()`, which panics at runtime on malformed input.',
            category: 'runtime',
          },
          {
            id: 'uses-q',
            label: 'Use the `?` operator on `parse`',
            pattern: 'parse::<u16>\\(\\)\\?',
            mustMatch: true,
            diagnostic: 'Apply `?` after `.parse::<u16>()` to propagate `ParseIntError`.',
            category: 'compiler',
          },
        ],
        hint: 'Replace `.unwrap()` with `?`.',
        explanation: 'Using `?` returns `Err(ParseIntError)` cleanly instead of unwinding or aborting the process.',
        dimension: 'debugging',
        errorCategory: 'runtime',
      },
    ],
  },
  {
    id: 'rs-iterators-closures',
    track: 'rust',
    unitId: 'rs-u5',
    unitTitle: 'Iterators, Smart Pointers & Testing',
    unitOrder: 5,
    order: 1,
    title: 'Closures, Iterators, and Smart Pointers',
    summary: 'Chain lazy zero-allocation iterator pipelines and share state safely with `Box`, `Rc`, and `Arc`.',
    objective: 'Select the right smart pointer for single-threaded vs. multi-threaded ownership graphs.',
    prerequisites: ['rs-error-handling'],
    estimatedMinutes: 12,
    xpReward: 60,
    level: 'Systems',
    concepts: ['iterator', 'closure', 'Box', 'Rc', 'Arc', 'RefCell', 'Mutex'],
    sections: [
      {
        heading: 'Lazy Pipelines',
        body: 'Iterator adapters like `.filter()`, `.map()`, and `.take()` are lazy: they perform zero work and allocate no intermediate `Vec` until consumed by `.collect()`, `.sum()`, or a `for` loop.',
      },
      {
        heading: 'Pointer Selection Guide',
        body: 'Use `Box<T>` for unique heap ownership (recursive trees, trait objects). Use `Rc<T>` only on a single thread. Across OS threads or async tasks, use `Arc<T>` (atomic reference count) paired with `Mutex<T>` or `RwLock<T>` for synchronized interior mutability.',
      },
    ],
    example: {
      title: 'Filtering valid LiDAR range returns',
      language: 'rust',
      code: `fn nearest_valid(ranges: &[f32], min_m: f32, max_m: f32) -> Option<f32> {
    ranges
        .iter()
        .copied()
        .filter(|r| r.is_finite() && *r >= min_m && *r <= max_m)
        .reduce(f32::min)
}`,
      annotation: 'Zero intermediate heap allocations; NaN and Inf returns are discarded safely.',
    },
    completionCriteria: 'Choose thread-safe shared ownership correctly.',
    exercises: [
      {
        id: 'rs-ptr-ex1',
        kind: 'multiple_choice',
        prompt: 'Which combination safely shares mutable configuration between two OS threads?',
        options: [
          { id: 'a', label: '`Rc<RefCell<Config>>`', detail: '`Rc` is not `Send` or `Sync`.' },
          { id: 'b', label: '`Arc<Mutex<Config>>`', detail: 'Atomic refcount + mutual exclusion.' },
          { id: 'c', label: '`Box<Config>`', detail: 'Single owner only.' },
        ],
        correctOptionId: 'b',
        hint: 'Look for atomic reference counting and thread-safe locking.',
        explanation: '`Arc<Mutex<T>>` implements `Send` and `Sync` when `T: Send`, enforcing synchronized access across threads.',
        dimension: 'implementation',
      },
    ],
  },
  {
    id: 'rs-concurrency-async',
    track: 'rust',
    unitId: 'rs-u6',
    unitTitle: 'Concurrency, Async & Memory Internals',
    unitOrder: 6,
    order: 1,
    title: 'Fearless Concurrency and Async Fundamentals',
    summary: 'Understand `Send`/`Sync`, message-passing channels, and cooperative `async`/`await` futures.',
    objective: 'Prevent blocking calls inside async executors and understand how `Send` + `Sync` guard thread safety.',
    prerequisites: ['rs-testing-bench-docs'],
    estimatedMinutes: 13,
    xpReward: 65,
    level: 'Systems',
    concepts: ['Send', 'Sync', 'channel', 'async', 'await', 'Future', 'tokio'],
    sections: [
      {
        heading: 'Marker Traits: Send and Sync',
        body: '`Send` means ownership of a value can cross thread boundaries. `Sync` means immutable references (`&T`) can safely be shared across threads simultaneously. Most types derive these automatically; types like `Rc<T>` deliberately opt out.',
      },
      {
        heading: 'Futures Are Lazy',
        body: 'Calling an `async fn` returns a state-machine `Future` that performs no work until polled by an executor (such as `tokio`). Never hold blocking sleeps (`std::thread::sleep`) or heavy synchronous I/O directly on an async worker thread—offload them with `spawn_blocking`.',
      },
    ],
    example: {
      title: 'Bounded channel decoupling producer and logger',
      language: 'rust',
      code: `use std::sync::mpsc::sync_channel;
use std::thread;

fn main() {
    let (tx, rx) = sync_channel::<f64>(16);
    let handle = thread::spawn(move || {
        tx.send(1.25).expect("receiver dropped");
    });
    if let Ok(voltage) = rx.recv() {
        println!("battery: {voltage:.2} V");
    }
    let _ = handle.join();
}`,
      annotation: 'A bounded `sync_channel` prevents unbounded memory growth when a consumer falls behind.',
    },
    completionCriteria: 'Diagnose executor starvation and select appropriate concurrency primitives.',
    exercises: [
      {
        id: 'rs-async-ex1',
        kind: 'error_diagnosis',
        prompt: 'A Tokio task calls `std::thread::sleep(Duration::from_secs(5))` inside an async loop handling heartbeats. What happens?',
        options: [
          { id: 'a', label: 'The executor thread blocks, stalling other tasks scheduled on it.', detail: 'Logical/runtime concurrency defect.' },
          { id: 'b', label: 'The compiler rejects `std::thread::sleep` inside `async fn`.' },
          { id: 'c', label: 'Tokio silently turns it into a non-blocking timer.' },
        ],
        correctOptionId: 'a',
        hint: 'Cooperative async runtimes rely on `.await` yield points.',
        explanation: 'Use `tokio::time::sleep(...).await` so the worker thread remains free to poll other futures while waiting.',
        dimension: 'debugging',
        errorCategory: 'runtime',
      },
    ],
  },
  {
    id: 'rs-macros-unsafe-testing',
    track: 'rust',
    unitId: 'rs-u6',
    unitTitle: 'Concurrency, Async & Memory Internals',
    unitOrder: 6,
    order: 3,
    title: 'Macros, Unsafe Invariants, Testing & Performance',
    summary: 'Wrap minimal `unsafe` hardware FFI safely, write unit/integration tests, and profile before optimizing.',
    objective: 'Identify the five superpowers granted by `unsafe` and document `SAFETY` invariants properly.',
    prerequisites: ['rs-pin-async-internals'],
    estimatedMinutes: 14,
    xpReward: 75,
    isCheckpoint: true,
    level: 'Systems',
    concepts: ['macro_rules!', 'unsafe', 'FFI', 'cargo test', 'SAFETY'],
    sections: [
      {
        heading: 'What `unsafe` Actually Enables',
        body: 'An `unsafe` block does not turn off the borrow checker. It unlocks five specific operations: dereferencing raw pointers, calling unsafe functions/FFI, accessing mutable statics, implementing unsafe traits, and accessing union fields. Always isolate unsafe code inside a small, safe public wrapper with a `// SAFETY:` comment justifying every invariant.',
      },
      {
        heading: 'Testing & Systems Networking',
        body: 'Unit tests live alongside code inside `#[cfg(test)] mod tests`. Integration tests live in `tests/` and exercise only the public crate API. Combined with `std::net::{TcpStream, UdpSocket}` and release profiling (`cargo build --release`), Rust delivers deterministic latency for embedded and robotics workloads.',
      },
    ],
    example: {
      title: 'Unit testing a velocity limiter',
      language: 'rust',
      code: `pub fn clamp_cmd(v: f64, limit: f64) -> f64 {
    v.clamp(-limit.abs(), limit.abs())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn clamps_excessive_forward_speed() {
        assert_eq!(clamp_cmd(3.5, 1.2), 1.2);
        assert_eq!(clamp_cmd(-2.0, 1.2), -1.2);
    }
}`,
      annotation: '`#[cfg(test)]` ensures test code is excluded from production release builds.',
    },
    completionCriteria: 'Distinguish what `unsafe` does and does not disable.',
    exercises: [
      {
        id: 'rs-unsafe-ex1',
        kind: 'multiple_choice',
        prompt: 'Which statement about `unsafe { ... }` blocks in Rust is accurate?',
        options: [
          { id: 'a', label: 'The borrow checker and type checker remain active inside `unsafe`.' },
          { id: 'b', label: '`unsafe` disables lifetime checking for the entire module.' },
          { id: 'c', label: '`unsafe` disables integer overflow checks in debug builds.' },
        ],
        correctOptionId: 'a',
        hint: 'Only five explicit low-level operations are unlocked inside `unsafe`.',
        explanation: 'Rust still enforces lifetimes, borrowing, and types inside `unsafe`—you are only taking responsibility for upholding invariants on the five unlocked operations.',
        dimension: 'conceptual',
      },
    ],
  },
];
