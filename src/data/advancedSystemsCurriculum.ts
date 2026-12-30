import type { Lesson } from '../types/learning';

/**
 * Advanced systems modules covering custom macros (declarative & procedural),
 * unsafe Rust soundness contracts & C FFI, lock-free atomics concurrency,
 * real-time ROS 2 zero-copy executors, Zenoh/SROS2 fleet security, and Nav2
 * Behavior Trees.
 */
export const ADVANCED_LESSONS: Lesson[] = [
  // --- RUST UNIT 6: MACROS, UNSAFE & LOCK-FREE CONCURRENCY ---
  {
    id: 'rs-macro-rules-dsl',
    track: 'rust',
    unitId: 'rust-u6',
    unitTitle: 'Macros, Unsafe, Atomics & no_std Pro',
    unitOrder: 8,
    order: 1,
    title: 'Declarative `macro_rules!` for Robotics DSLs',
    summary: 'Eliminate repetitive driver boilerplate with hygienic token-matching macros and compile-time assertions.',
    objective: 'Author hygienic `macro_rules!` patterns using `expr`, `ident`, `ty`, and repetition (`$(...)+`) safely.',
    prerequisites: ['rs-debugging-triage'],
    estimatedMinutes: 13,
    xpReward: 70,
    level: 'Systems',
    concepts: ['macro_rules!', 'fragment specifiers', 'hygiene', '$crate::'],
    sections: [
      {
        heading: 'Zero-overhead compile-time code generation',
        body: 'In robotics crates, dozens of CAN frames, PID register maps, and topic descriptors share identical validation structure. Declarative `macro_rules!` expands directly into typed Rust AST before borrow checking — catching malformed fields at compile time with zero runtime reflection.',
      },
      {
        heading: 'Hygiene and `$crate::` paths',
        body: 'Always qualify helper types and functions with `$crate::` inside exported macros so downstream crates do not fail when they omit an import. Prefer functions or traits first; reserve macros for repetition over syntax or compile-time invariants.',
      },
    ],
    example: {
      title: 'Bounded sensor register declaration macro',
      language: 'rust',
      code: `macro_rules! clamped_param {
    ($fn_name:ident, $min:expr, $max:expr) => {
        pub fn $fn_name(raw: f64) -> f64 {
            if !raw.is_finite() { return 0.0; }
            raw.clamp($min, $max)
        }
    };
}

clamped_param!(clamp_linear_mps, -1.2, 1.2);
clamped_param!(clamp_angular_rad, -2.5, 2.5);`,
      annotation: 'Each invocation expands into a regular `pub fn` with full IEEE-754 finite checking and zero runtime dispatch.',
    },
    completionCriteria: 'Build and inspect declarative macro fragment specifiers.',
    exercises: [
      {
        id: 'rs-mac-ex1',
        kind: 'fill_blank',
        prompt: 'Complete the fragment specifier that matches a valid Rust function or variable name in `macro_rules!`.',
        blankTemplate: 'macro_rules! sensor_reg { ($name:___, $id:expr) => {}; }',
        blankTokens: ['ident', 'str', 'lifetime', 'block'],
        blankAnswer: 'ident',
        hint: 'Identifiers such as function, struct, or field names use this fragment type.',
        explanation: '`$name:ident` captures an identifier token cleanly for defining generated functions or struct fields.',
        dimension: 'syntax',
      },
      {
        id: 'rs-mac-ex2',
        kind: 'multiple_choice',
        prompt: 'Why should an exported `macro_rules!` macro reference helper types via `$crate::MyType` instead of bare `MyType`?',
        options: [
          { id: 'a', label: 'It resolves paths unambiguously in callers even if `MyType` is not imported' },
          { id: 'b', label: 'It bypasses the Rust borrow checker inside macros' },
          { id: 'c', label: 'It compiles macros into dynamic shared libraries at runtime' },
        ],
        correctOptionId: 'a',
        hint: 'Think about module resolution when another crate invokes your macro.',
        explanation: '`$crate` always expands to the crate defining the macro, preventing broken imports in downstream workspaces.',
        dimension: 'conceptual',
      },
      {
        id: 'rs-mac-ex3',
        kind: 'order_lines',
        prompt: 'Order a hygienic `macro_rules!` assertion that guards finite actuator commands.',
        correctLines: [
          'macro_rules! ensure_finite {',
          '    ($val:expr) => {',
          '        if !$val.is_finite() { return 0.0; }',
          '    };',
          '}',
        ],
        hint: 'Macro header -> matcher arm -> guard body -> close arm -> close macro.',
        explanation: 'Proper delimiter nesting matches `$val:expr` and returns `0.0` immediately when `NaN` or `±inf` appears.',
        dimension: 'implementation',
      },
    ],
  },
  {
    id: 'rs-proc-macros-derive',
    track: 'rust',
    unitId: 'rust-u6',
    unitTitle: 'Macros, Unsafe, Atomics & no_std Pro',
    unitOrder: 8,
    order: 2,
    title: 'Procedural Derive Macros (`syn` & `quote`)',
    summary: 'Generate custom trait impls, CRC frame codecs, and topic metadata automatically with `#[derive(...)]`.',
    objective: 'Understand `proc-macro = true` crates, `TokenStream` parsing via `syn`, and error reporting with `syn::Error`.',
    prerequisites: ['rs-macro-rules-dsl'],
    estimatedMinutes: 14,
    xpReward: 75,
    level: 'Systems',
    concepts: ['proc_macro_derive', 'TokenStream', 'syn::DeriveInput', 'quote!'],
    sections: [
      {
        heading: 'How derive macros transform AST tokens',
        body: 'Procedural macros live in a dedicated crate with `proc-macro = true` in `Cargo.toml`. At compile time, `rustc` hands your function a `TokenStream`; `syn` parses it into a structured `DeriveInput`, and `quote!` emits clean Rust code with accurate source spans.',
      },
      {
        heading: 'Graceful diagnostics over `unwrap()`',
        body: 'Never panic inside a procedural macro when users pass an enum instead of a struct. Return `syn::Error::new_spanned(...).to_compile_error().into()` so editors underline the exact offending token.',
      },
    ],
    example: {
      title: 'Minimal derive macro skeleton',
      language: 'rust',
      code: `use proc_macro::TokenStream;
use quote::quote;
use syn::{DeriveInput, parse_macro_input};

#[proc_macro_derive(TopicMeta)]
pub fn derive_topic_meta(input: TokenStream) -> TokenStream {
    let ast = parse_macro_input!(input as DeriveInput);
    let name = &ast.ident;
    let out = quote! {
        impl #name {
            pub const TYPE_NAME: &'static str = stringify!(#name);
        }
    };
    out.into()
}`,
      annotation: 'Every struct annotated with `#[derive(TopicMeta)]` gains a compile-time `TYPE_NAME` constant.',
    },
    completionCriteria: 'Pass procedural macro architecture and error-span checks.',
    exercises: [
      {
        id: 'rs-pmac-ex1',
        kind: 'fill_blank',
        prompt: 'Enable procedural macro compilation inside the macro crate’s `Cargo.toml`.',
        blankTemplate: '[lib]\n___ = true',
        blankTokens: ['proc-macro', 'derive-only', 'macro-rules', 'unsafe-ast'],
        blankAnswer: 'proc-macro',
        hint: 'Hyphenated library flag required by Cargo for `#[proc_macro_derive]`.',
        explanation: 'Setting `proc-macro = true` under `[lib]` tells Cargo to compile the crate as a compiler plugin.',
        dimension: 'syntax',
      },
      {
        id: 'rs-pmac-ex2',
        kind: 'multiple_choice',
        prompt: 'Which approach gives users the clearest compiler underline when a `#[derive(...)]` macro receives unsupported syntax?',
        options: [
          { id: 'a', label: 'Return `syn::Error::new_spanned(tokens, msg).to_compile_error()`' },
          { id: 'b', label: 'Call `std::process::exit(1)`' },
          { id: 'c', label: 'Silently emit an empty `TokenStream`' },
        ],
        correctOptionId: 'a',
        hint: 'Preserve span metadata so `rustc` points directly to the bad field.',
        explanation: '`to_compile_error()` emits a spanned `compile_error!` keeping IDE diagnostics crisp and actionable.',
        dimension: 'debugging',
        errorCategory: 'compiler',
      },
    ],
  },
  {
    id: 'rs-unsafe-invariants-ffi',
    track: 'rust',
    unitId: 'rust-u6',
    unitTitle: 'Macros, Unsafe, Atomics & no_std Pro',
    unitOrder: 8,
    order: 3,
    title: '`unsafe` Rust, Soundness & C Driver FFI',
    summary: 'Wrap raw pointers, memory-mapped registers, and `extern "C"` SDKs inside tiny, auditable safe abstractions.',
    objective: 'Enforce strict `// SAFETY:` proofs, prevent unwind across FFI boundaries, and respect aliasing/alignment rules.',
    prerequisites: ['rs-proc-macros-derive'],
    estimatedMinutes: 15,
    xpReward: 85,
    level: 'Systems',
    concepts: ['unsafe fn', 'SAFETY contract', 'extern "C"', 'NonNull<T>', 'MaybeUninit'],
    sections: [
      {
        heading: 'What `unsafe` actually unlocks — and what it does NOT',
        body: '`unsafe` does not disable the borrow checker. It unlocks five exact superpowers: dereferencing raw pointers, calling `unsafe` functions/FFI, accessing mutable statics, implementing `unsafe` traits (`Send`/`Sync`), and reading union fields. Every `unsafe` block must document the exact proof invariant via a `// SAFETY:` comment.',
      },
      {
        heading: 'Zero unwinding across C boundaries',
        body: 'In robotics SDK wrappers (CAN adapters, IMU C libraries, `rcl`), unwinding a Rust panic across `extern "C"` is immediate undefined behavior. Wrap callbacks with `std::panic::catch_unwind` or return integer status codes converted into `Result<T, DriverError>`.',
      },
    ],
    example: {
      title: 'Safe wrapper over a raw C buffer callback',
      language: 'rust',
      code: `use core::slice;

/// # Safety
/// \`ptr\` must be non-null, properly aligned, and valid for \`len\` initialized \`u8\` bytes.
pub unsafe fn decode_can_frame(ptr: *const u8, len: usize) -> Option<u8> {
    if ptr.is_null() || len == 0 {
        return None;
    }
    // SAFETY: caller guarantees \`ptr\` is aligned and valid for \`len\` bytes.
    let bytes = unsafe { slice::from_raw_parts(ptr, len) };
    bytes.first().copied()
}`,
      annotation: 'Explicit null/length guards plus a documented `# Safety` contract make auditing and Miri testing straightforward.',
    },
    completionCriteria: 'Verify pointer validity, UB rules, and FFI panic safety.',
    exercises: [
      {
        id: 'rs-uns-ex1',
        kind: 'multiple_choice',
        prompt: 'Which invariant MUST hold before calling `slice::from_raw_parts(ptr, len)` inside an `unsafe` block?',
        options: [
          { id: 'a', label: '`ptr` is non-null, aligned, points to `len` initialized elements, and is not mutated concurrently' },
          { id: 'b', label: 'The slice only needs to be used on Linux' },
          { id: 'c', label: '`len` must be a power of two' },
        ],
        correctOptionId: 'a',
        hint: 'Check Rust’s aliasing, initialization, alignment, and nullability rules.',
        explanation: 'Violating alignment, initialization, nullability, or aliasing is immediate UB — even when `len` looks harmless.',
        dimension: 'debugging',
        errorCategory: 'runtime',
      },
      {
        id: 'rs-uns-ex2',
        kind: 'fill_blank',
        prompt: 'Use the standard Rust pointer wrapper that statically guarantees non-nullability (enabling niche optimization in `Option`).',
        blankTemplate: 'pub struct DmaBuf { ptr: core::ptr::___<u8>, len: usize }',
        blankTokens: ['NonNull', 'RawPtr', 'MaybeNull', 'UnsafeBox'],
        blankAnswer: 'NonNull',
        hint: 'Covariant non-null raw pointer inside `core::ptr`.',
        explanation: '`NonNull<T>` encodes non-nullness in the type system so `Option<NonNull<T>>` has zero size overhead.',
        dimension: 'syntax',
      },
      {
        id: 'rs-uns-ex3',
        kind: 'multiple_choice',
        prompt: 'What happens if a Rust panic unwinds directly across an `extern "C"` callback invoked by a C hardware driver?',
        options: [
          { id: 'a', label: 'Undefined behavior (typically aborts immediately in modern Rust)' },
          { id: 'b', label: 'The C caller automatically catches it as a `Result::Err`' },
          { id: 'c', label: 'The OS restarts the thread cleanly with saved state' },
        ],
        correctOptionId: 'a',
        hint: 'C ABI has no Rust unwinding semantics.',
        explanation: 'Unwinding past `extern "C"` is UB; always intercept panics or avoid panicking paths entirely at FFI edges.',
        dimension: 'conceptual',
      },
    ],
  },
  {
    id: 'rs-atomics-lockfree',
    track: 'rust',
    unitId: 'rust-u6',
    unitTitle: 'Macros, Unsafe, Atomics & no_std Pro',
    unitOrder: 8,
    order: 4,
    title: 'Lock-Free Concurrency: Atomics & Memory `Ordering`',
    summary: 'Eliminate mutex priority inversion in 1 kHz control loops using `AtomicBool`, `AtomicU64`, and acquire/release fences.',
    objective: 'Choose between `Relaxed`, `Acquire`/`Release`, and `SeqCst` orderings accurately for producer/consumer handoffs.',
    prerequisites: ['rs-unsafe-invariants-ffi'],
    estimatedMinutes: 15,
    xpReward: 90,
    isCheckpoint: true,
    level: 'Systems',
    concepts: ['Ordering::Relaxed', 'Ordering::Acquire', 'Ordering::Release', 'Ordering::SeqCst', 'compare_exchange'],
    sections: [
      {
        heading: 'Why real-time robotics avoids coarse mutexes',
        body: 'When a low-priority telemetry logger holds a `Mutex` preempted by the OS scheduler, a 1 kHz motor control thread can miss its deadline (priority inversion). Lock-free atomics let an interrupt/sensor thread publish an emergency-stop flag or sequence counter in nanoseconds with zero blocking.',
      },
      {
        heading: 'Matching `Release` stores with `Acquire` loads',
        body: 'Use `Relaxed` only for standalone counters (e.g., total dropped scans). Whenever one thread writes payload data and signals readiness via an atomic flag, store the flag with `Ordering::Release` and load it with `Ordering::Acquire` so prior writes become strictly visible.',
      },
    ],
    example: {
      title: 'Lock-free e-stop latch & telemetry drop counter',
      language: 'rust',
      code: `use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};

pub struct SafetyFlags {
    estop: AtomicBool,
    dropped_frames: AtomicU64,
}

impl SafetyFlags {
    pub fn trip_estop(&self) {
        self.estop.store(true, Ordering::Release);
    }
    pub fn is_estop(&self) -> bool {
        self.estop.load(Ordering::Acquire)
    }
    pub fn record_drop(&self) {
        self.dropped_frames.fetch_add(1, Ordering::Relaxed);
    }
}`,
      annotation: 'Monotonic drop metrics use `Relaxed`; state handoffs pair `Release` stores with `Acquire` loads.',
    },
    completionCriteria: 'Pass the Lock-Free Atomics Checkpoint.',
    exercises: [
      {
        id: 'rs-atm-ex1',
        kind: 'fill_blank',
        prompt: 'Select the atomic ordering for a standalone monotonic telemetry drop counter with no dependent data.',
        blankTemplate: 'dropped.fetch_add(1, Ordering::___);',
        blankTokens: ['Relaxed', 'Acquire', 'DropOnly', 'Local'],
        blankAnswer: 'Relaxed',
        hint: 'Weakest ordering guaranteeing atomicity without cross-variable happens-before edges.',
        explanation: '`Ordering::Relaxed` guarantees atomicity of the increment itself with minimal CPU barrier cost.',
        dimension: 'implementation',
      },
      {
        id: 'rs-atm-ex2',
        kind: 'multiple_choice',
        prompt: 'Producer writes sensor payload into a slot, then sets `ready = true`. Which ordering pair establishes happens-before visibility?',
        options: [
          { id: 'a', label: 'Producer `store(..., Release)` paired with Consumer `load(Acquire)`' },
          { id: 'b', label: 'Producer `store(..., Relaxed)` paired with Consumer `load(Relaxed)`' },
          { id: 'c', label: 'Producer `store(..., Acquire)` paired with Consumer `load(Release)`' },
        ],
        correctOptionId: 'a',
        hint: 'Release publishes prior writes; Acquire observes them.',
        explanation: 'A `Release` store synchronizes-with an `Acquire` load observing the stored value, guaranteeing payload visibility.',
        dimension: 'conceptual',
      },
      {
        id: 'rs-atm-ex3',
        kind: 'order_lines',
        prompt: 'Order a lock-free SPSC slot publish sequence.',
        correctLines: [
          '1. Write complete IMU sample into producer slot',
          '2. Advance write_idx with Ordering::Release',
          '3. Consumer loads write_idx with Ordering::Acquire',
          '4. Read finalized IMU sample safely',
        ],
        hint: 'Write payload -> Release index -> Acquire index -> Read payload.',
        explanation: 'Publishing the index only after payload writes complete ensures the consumer never observes torn data.',
        dimension: 'implementation',
      },
    ],
  },

  // --- ROS 2 UNIT 5: REAL-TIME, ZENOH, SROS2 & BEHAVIOR TREES ---
  {
    id: 'ros-rt-executors-dds',
    track: 'ros2',
    unitId: 'ros2-u5',
    unitTitle: 'Real-Time Robotics & Fleet Architecture',
    unitOrder: 5,
    order: 1,
    title: 'Real-Time Executors & Zero-Copy Loaned Messages',
    summary: 'Eliminate heap allocation jitter and serialization copies for high-bandwidth LiDAR and camera pipelines.',
    objective: 'Apply `MutuallyExclusive` callback groups, `StaticSingleThreadedExecutor`, and DDS loaned messages.',
    prerequisites: ['ros-production-checkpoint'],
    estimatedMinutes: 13,
    xpReward: 70,
    level: 'Applied',
    concepts: ['StaticSingleThreadedExecutor', 'loaned messages', 'zero-copy IPC', 'SCHED_FIFO'],
    ros2Compatibility: {
      humble: 'core',
      iron: 'core',
      jazzy: 'core',
      note: 'Loaned messages require fixed-size POD message types and supporting RMW (e.g., Iceoryx/CycloneDDS).',
    },
    sections: [
      {
        heading: 'Cutting out serialization copies on-robot',
        body: 'Copying 10 MB RGB-D frames over localhost UDP burns CPU and causes latency spikes. Intra-process zero-copy and DDS loaned messages (`borrow_loaned_message()`) pass a shared-memory handle straight from sensor driver to perception node.',
      },
      {
        heading: 'Deterministic callback scheduling',
        body: 'Default executors re-scan node graphs every spin cycle, adding unpredictable jitter. `StaticSingleThreadedExecutor` builds the entity table once at startup — critical when pairing ROS 2 with `PREEMPT_RT` Linux kernels.',
      },
    ],
    completionCriteria: 'Identify zero-copy constraints and deterministic executor choices.',
    exercises: [
      {
        id: 'ros-rt-ex1',
        kind: 'multiple_choice',
        prompt: 'Why do zero-copy DDS loaned messages require bounded/fixed-size plain-old-data message definitions?',
        options: [
          { id: 'a', label: 'Shared memory segments cannot safely pass heap pointers (`std::string`/`std::vector`) across processes' },
          { id: 'b', label: 'DDS forbids floating-point numbers in shared memory' },
          { id: 'c', label: 'YAML files cannot store integers' },
        ],
        correctOptionId: 'a',
        hint: 'Think about process-private virtual memory addresses.',
        explanation: 'Heap allocations point into a single process’s address space; shared-memory rings require contiguous inline layouts.',
        dimension: 'conceptual',
      },
      {
        id: 'ros-rt-ex2',
        kind: 'fill_blank',
        prompt: 'Select the executor variant that avoids rescanning nodes on every spin iteration.',
        blankTemplate: 'rclcpp::executors::___ exec;',
        blankTokens: ['StaticSingleThreadedExecutor', 'DynamicSlowExecutor', 'PollingLoop', 'HeapExecutor'],
        blankAnswer: 'StaticSingleThreadedExecutor',
        hint: 'Caches entities statically after initialization.',
        explanation: '`StaticSingleThreadedExecutor` minimizes per-tick lookup overhead for predictable real-time scheduling.',
        dimension: 'syntax',
      },
    ],
  },
  {
    id: 'ros-zenoh-fleet-security',
    track: 'ros2',
    unitId: 'ros2-u5',
    unitTitle: 'Real-Time Robotics & Fleet Architecture',
    unitOrder: 5,
    order: 2,
    title: 'Multi-Robot Fleets: `rmw_zenoh` & SROS2 Security',
    summary: 'Scale ROS 2 across lossy warehouse Wi-Fi and encrypt DDS topics with certificate-based enclaves.',
    objective: 'Understand DDS multicast limits over Wi-Fi, Zenoh router bridging, and `SROS2` enclave permissions.',
    prerequisites: ['ros-rt-executors-dds'],
    estimatedMinutes: 12,
    xpReward: 70,
    level: 'Applied',
    concepts: ['rmw_zenoh', 'SROS2', 'ROS_SECURITY_ENABLE', 'DDS Router'],
    ros2Compatibility: {
      humble: 'community',
      iron: 'community',
      jazzy: 'core',
      note: 'Jazzy promotes `rmw_zenoh` as an officially supported Tier-1 RMW alternative alongside FastDDS/CycloneDDS.',
    },
    sections: [
      {
        heading: 'Why raw DDS multicast struggles on warehouse Wi-Fi',
        body: 'In fleets of 15+ robots, DDS peer-to-peer discovery packets flood Wi-Fi multicast airtime. `rmw_zenoh` routes discovery cleanly through lightweight routers, drastically reducing discovery chatter and simplifying cross-subnet cloud bridges.',
      },
      {
        heading: 'Hardening production robots with SROS2',
        body: 'Plain DDS allows any laptop on the same subnet to publish `/cmd_vel`. Enabling `ROS_SECURITY_ENABLE=true` and `ROS_SECURITY_STRATEGY=Enforce` ensures only cryptographically signed enclaves can publish motor commands.',
      },
    ],
    completionCriteria: 'Configure SROS2 enforcement and fleet discovery safely.',
    exercises: [
      {
        id: 'ros-sec-ex1',
        kind: 'fill_blank',
        prompt: 'Set the SROS2 environment flag that drops unsigned nodes instead of allowing fallback access.',
        blankTemplate: 'export ROS_SECURITY_STRATEGY=___',
        blankTokens: ['Enforce', 'Permissive', 'Debug', 'Ignore'],
        blankAnswer: 'Enforce',
        hint: 'Strictly blocks unauthorized participants.',
        explanation: '`ROS_SECURITY_STRATEGY=Enforce` rejects any node lacking valid keystore certificates and permissions.',
        dimension: 'application',
      },
      {
        id: 'ros-sec-ex2',
        kind: 'multiple_choice',
        prompt: 'What key Wi-Fi fleet problem does `rmw_zenoh` solve compared to default peer-to-peer DDS discovery?',
        options: [
          { id: 'a', label: 'Dramatically reduces multicast discovery storms and works smoothly across NAT/routers' },
          { id: 'b', label: 'Increases physical battery capacity by 40%' },
          { id: 'c', label: 'Removes the need for message types' },
        ],
        correctOptionId: 'a',
        hint: 'Think about mesh discovery packet overhead on wireless networks.',
        explanation: 'Zenoh replaces heavy peer-to-peer multicast chatter with router-mediated discovery tailored to Wi-Fi and WAN links.',
        dimension: 'conceptual',
      },
    ],
  },
  {
    id: 'ros-behavior-trees-nav2',
    track: 'ros2',
    unitId: 'ros2-u5',
    unitTitle: 'Real-Time Robotics & Fleet Architecture',
    unitOrder: 5,
    order: 3,
    title: 'Nav2 Behavior Trees & Recovery Choreography',
    summary: 'Design reactive autonomy flows combining `Sequence`, `Fallback`, and rate-controlled replanning nodes.',
    objective: 'Read and assemble Nav2 XML behavior trees for reliable path recovery around dynamic obstacles.',
    prerequisites: ['ros-zenoh-fleet-security'],
    estimatedMinutes: 12,
    xpReward: 75,
    level: 'Applied',
    concepts: ['BehaviorTree.CPP', 'RecoveryNode', 'PipelineSequence', 'RateController'],
    ros2Compatibility: {
      humble: 'community',
      iron: 'community',
      jazzy: 'community',
      note: 'Core architecture of `nav2_bt_navigator` across Humble and Jazzy.',
    },
    sections: [
      {
        heading: 'Composable reactivity instead of tangled FSMs',
        body: 'Large autonomous robots outgrow flat state machines quickly. Behavior Trees tick left-to-right every cycle returning `SUCCESS`, `FAILURE`, or `RUNNING`. Wrapping planning and control inside a `Fallback` tree triggers backup/spin/wait recoveries automatically when corridors jam.',
      },
      {
        heading: 'Throttling expensive global planning',
        body: 'Always gate `ComputePathToPose` behind a `RateController` (e.g., `1.0 Hz`) so the planner never starves the high-rate local trajectory controller (20 Hz).',
      },
    ],
    completionCriteria: 'Assemble Nav2 behavior tree recovery logic.',
    exercises: [
      {
        id: 'ros-bt-ex1',
        kind: 'multiple_choice',
        prompt: 'In a Behavior Tree, which control node tries child 1, and ONLY if child 1 fails attempts recovery child 2?',
        options: [
          { id: 'a', label: '`Fallback` (Selector)' },
          { id: 'b', label: '`Sequence`' },
          { id: 'c', label: '`AlwaysSuccess`' },
        ],
        correctOptionId: 'a',
        hint: 'It falls back to the next option on failure.',
        explanation: '`Fallback` executes children in order until one succeeds or is running, making it ideal for recovery behaviors.',
        dimension: 'conceptual',
      },
      {
        id: 'ros-bt-ex2',
        kind: 'order_lines',
        prompt: 'Order a safe Nav2 autonomous recovery flow inside a `RecoveryNode`.',
        correctLines: [
          '1. ComputePathToPose (gated at 1 Hz via RateController)',
          '2. FollowPath along global trajectory',
          '3. On failure: ClearEntireCostmap & Wait',
          '4. Retry path planning up to number_of_retries',
        ],
        hint: 'Plan -> Follow -> Recover -> Retry.',
        explanation: 'Rate-limiting global planning while clearing stale obstacles on failure prevents thrashing in crowded aisles.',
        dimension: 'application',
      },
    ],
  },

  // --- INTEGRATED CAPSTONE: UNSAFE + LOCK-FREE HARDWARE BRIDGE ---
  {
    id: 'int-unsafe-rt-bridge',
    track: 'integrated',
    unitId: 'int-u3',
    unitTitle: 'Production Rust + ROS 2 Bridge',
    unitOrder: 3,
    order: 2,
    title: 'Capstone: Lock-Free Unsafe Hardware Bridge',
    summary: 'Combine `macro_rules!`, minimal `unsafe` FFI wrappers, atomic `Release`/`Acquire` flags, and `rclrs` safety watchdogs.',
    objective: 'Audit a full end-to-end Rust + ROS 2 real-time motor bridge ensuring zero UB, zero blocking locks, and deterministic e-stop.',
    prerequisites: ['int-rclrs-architecture'],
    estimatedMinutes: 16,
    xpReward: 100,
    isCheckpoint: true,
    level: 'Applied',
    concepts: ['macro_rules!', 'SAFETY contract', 'Ordering::Release', 'SROS2', 'monotonic watchdog'],
    sections: [
      {
        heading: 'Putting the entire systems stack together',
        body: 'In production robotics, the fastest, safest motor bridge keeps: (1) a `macro_rules!`-validated register schema, (2) a minimal `unsafe` `extern "C"` CAN wrapper verified with Miri, (3) lock-free `AtomicBool` e-stop flags using `Release`/`Acquire`, and (4) a thin `rclrs` adapter under SROS2 `Enforce` with a monotonic watchdog.',
      },
    ],
    completionCriteria: 'Pass the Final Systems Robotics Capstone.',
    exercises: [
      {
        id: 'int-rt-ex1',
        kind: 'order_lines',
        prompt: 'Order the defense-in-depth safety pipeline from raw C CAN IRQ to safe wheel torque.',
        correctLines: [
          '1. Validate raw pointer + length inside minimal unsafe FFI wrapper',
          '2. Publish decoded frame index with Ordering::Release',
          '3. Check AtomicBool e-stop flag (Acquire) & monotonic watchdog',
          '4. Clamp finite IEEE-754 torque command via macro-generated guard',
        ],
        hint: 'FFI boundary -> lock-free publish -> watchdog/e-stop gate -> bounded actuation.',
        explanation: 'Layering explicit safety checks at each boundary ensures neither corrupt pointers, stale sensors, nor NaNs can move hardware.',
        dimension: 'implementation',
      },
      {
        id: 'int-rt-ex2',
        kind: 'fill_blank',
        prompt: 'Complete the safe command check rejecting stale sensors and atomic emergency stops simultaneously.',
        blankTemplate: 'if age_ms > 200 || estop.load(Ordering::___) { return 0.0; }',
        blankTokens: ['Acquire', 'Drop', 'Unsync', 'Lazy'],
        blankAnswer: 'Acquire',
        hint: 'Pair with `Ordering::Release` on the thread that sets the emergency stop.',
        explanation: '`Ordering::Acquire` ensures any fault context written before tripping `estop` is visible before zeroing torque.',
        dimension: 'implementation',
      },
    ],
  },
];
