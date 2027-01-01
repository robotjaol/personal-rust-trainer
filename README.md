# robotjaol-rust

An open-source, local-first interactive learning studio for **Rust systems programming** and **ROS 2 robotics engineering** — built from absolute zero syntax (`fn main()`, variables, control flow) all the way to `unsafe` FFI, lock-free atomics, `no_std` embedded firmware, and production ROS 2 Humble / Iron / Jazzy architectures.

> **100% browser-local & zero accounts.** No backend, no telemetry, no API keys, and no paywalls or heart limits — progress, bookmarks, spaced-repetition schedules, and project checklists live locally in `localStorage`.

---

## Features

- **50-Lesson Zero-to-Pro Curriculum (Acyclic Progression Map)**
  - **Rust Systems (8 units, 31 lessons):**
    1. *Foundations & Tooling* — Hello World & syntax, bindings/mutability/shadowing, compound types & bitwise operators, functions & expressions, control flow (`if`, `loop`, `while`, `for`), Cargo & crate layout.
    2. *Ownership, Borrowing & Lifetimes* — move semantics, `Copy`, references & slices, UTF-8 `String` vs `&str`, explicit lifetimes.
    3. *Data Modeling, Collections & Modules* — structs/enums/exhaustive `match`, `Vec`/`VecDeque`/`HashMap`/`BTreeMap`, `mod`/`pub(crate)` & workspaces.
    4. *Traits, Generics & Error Handling* — static vs `dyn Trait` dispatch, `where`/associated types/newtypes, `Result` & `?`.
    5. *Iterators, Smart Pointers & Testing* — lazy pipelines, `Box`/`Rc`/`Arc`/`Mutex`, unit/integration/doc tests & deterministic clocks.
    6. *Concurrency, Async & Memory Internals* — `Send`/`Sync`, channels, `Pin`/`Unpin`, wakers, cancellation safety, testing & perf.
    7. *Production Libraries & Debugging* — `serde`, `tokio`, `nalgebra`, `crossbeam`, `tracing`, Clippy & Miri triage.
    8. *Macros, Unsafe, Atomics & `no_std` Pro* — `macro_rules!`, `proc_macro_derive`, `unsafe`/C FFI contracts, lock-free `Ordering`, `#![no_std]` & `heapless`.
  - **ROS 2 Robotics (14 lessons · Humble · Iron · Jazzy):** Workspaces, executors, DDS QoS, services/actions, lifecycle nodes, TF2, URDF, Nav2, `robot_localization`, `ros2_control`, `rmw_zenoh`, SROS2, and Behavior Trees.
  - **Integrated Engineering Capstones (5 lessons):** Pure `robot_core` + thin `rclrs`/`r2r` hexagonal splits and lock-free real-time hardware bridges.
- **8,000+ Interactive Practice Drills (5,000+ Rust · 1,500+ ROS 2 · 1,500+ Integrated)** — Unlimited combo & XP drills across concept checks, output tracing, debugging, fill-in-the-blank syntax, and line ordering (zero heart limits).
- **W3Schools-Style Interactive Rust Syntax Lab** — 18 searchable chapters grouped from *Basics* to *Systems & Concurrency* with editable "Try It Yourself" verification.
- **36 Mini Projects with End-to-End Guidelines** — 12 Rust, 12 ROS 2, and 12 Integrated builds, each with objective, scaffold commands, file tree, phased implementation spec, starter blueprint, verification commands, binary acceptance criteria, pitfalls, and persistent checklists.
- **Interactive Code Lab & ROS 2 Simulation Lab** — Deterministic Rust rule diagnostics, live DDS QoS compatibility inspector, animated pub/sub topology graph, action lifecycle state machine, and 2D TF2 rigid-body transform playground.
- **Reference Hub** — Searchable glossary, copyable cheat sheets, keyboard-navigable flashcard slide deck, and SM-2 spaced repetition review queue.
- **Spotlight Guided Tour & Accessibility** — Full keyboard navigation (`/` or `⌘K` search, `?` shortcuts, arrow keys), light/dark themes, and reduced-motion support.

---

## Tech Stack

- **UI:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Build & Dev:** Vite 8
- **Testing:** Node.js built-in test runner (`node:test`) via `tsx`
- **Persistence:** Client-side `localStorage` (schema-versioned state + exportable/resettable in Settings)

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 20+
- `npm` (bundled with Node.js)

### Local Development

```bash
# 1. Clone the repository
git clone https://github.com/robotjaol/robotjaol-rust.git
cd robotjaol-rust

# 2. Install dependencies
npm install

# 3. Start the dev server on http://localhost:3000
npm run dev
```

### Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite development server on port `3000` |
| `npm run build` | Build production static bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript typechecking (`tsc --noEmit`) |
| `npx tsx --test src/data/exerciseBank.test.ts src/engine/*.test.ts` | Run curriculum integrity, QoS, TF2, SM-2, search, and Rust rule engine unit tests |

---

## Project Structure

```text
src/
├── components/       # UI primitives, Layout, GuidedTour, AnswerOverlay, RustSyntaxLib, CodeBlock
├── data/             # Curricula, 8,000+ exercise generator, 36 project guidelines, syntax lab, glossary
├── engine/           # Pure logic: progression, SM-2 spaced repetition, DDS QoS, TF2 math, Rust checks, search
├── pages/            # Overview, Paths, Lesson, Practice, Projects, Review, CodeLab, Ros2Lab, Reference, Settings
├── state/            # Local-first AppContext & hash router
└── types/            # Shared TypeScript interfaces
```

---

## Contributing

Contributions are warmly welcome! Whether you are fixing a Rust compiler diagnostic explanation, adding a new ROS 2 Jazzy note, improving exercise accuracy, or refining UI accessibility:

1. **Fork** the repository and create a feature branch (`git checkout -b feat/my-improvement`).
2. **Keep pure logic decoupled** inside `src/engine/` or `src/data/` and add deterministic assertions to `*.test.ts`.
3. **Verify before opening a PR:**
   ```bash
   npm run lint
   npm run build
   npx tsx --test src/data/exerciseBank.test.ts src/engine/*.test.ts
   ```
4. **Open a Pull Request** describing what you changed and why it helps learners.

### Curriculum Authoring Guidelines

- Every lesson must have a unique `id`, valid acyclic `prerequisites`, clear learning `objective`, concise runnable example, and at least one deterministic exercise.
- Avoid silently breaking existing `lesson.id` values so learners keep their saved progress and spaced-repetition history.
- Keep ROS 2 compatibility notes accurate across Humble, Iron, and Jazzy.

---

## Roadmap

- Expanded `no_std` Embassy async microcontroller labs
- Additional `ros2_control` and `rmw_zenoh` deployment scenarios
- Multi-language UI localization (English / Bahasa Indonesia)
- Optional WebAssembly-backed local Rust formatting & linting checks

---

## License

This project is open source and available under the [MIT License](LICENSE).
