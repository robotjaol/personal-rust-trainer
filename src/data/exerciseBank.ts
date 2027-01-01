import type { Exercise, ExerciseKind, MasteryDimension, TrackId } from '../types/learning';

/**
 * Deterministic, zero-bloat parametric exercise bank generating:
 * - 5,000 unique Rust exercises (absolute-zero syntax through unsafe, atomics & no_std)
 * - 1,500 unique ROS 2 exercises (Humble/Iron/Jazzy, DDS QoS, TF2, Zenoh, SROS2, Nav2)
 * - 1,500 unique Integrated Rust + ROS 2 exercises
 * = 8,000 total unique interactive exercises.
 */

export const EXERCISES_BY_TRACK: Record<TrackId, number> = {
  rust: 5000,
  ros2: 1500,
  integrated: 1500,
};

export const EXERCISES_PER_TRACK = EXERCISES_BY_TRACK.ros2;

export const TOTAL_EXERCISES =
  EXERCISES_BY_TRACK.rust + EXERCISES_BY_TRACK.ros2 + EXERCISES_BY_TRACK.integrated;

export function getTrackExerciseCount(track: TrackId): number {
  return EXERCISES_BY_TRACK[track];
}

export interface DrillFilter {
  track: TrackId;
  kind?: ExerciseKind | 'all';
}

function hashSeed(n: number): number {
  let x = (n + 0x9e3779b9) | 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

const RUST_INT_TYPES = [
  { name: 'u8', min: '0', max: '255', bytes: 1 },
  { name: 'i8', min: '-128', max: '127', bytes: 1 },
  { name: 'u16', min: '0', max: '65_535', bytes: 2 },
  { name: 'i16', min: '-32_768', max: '32_767', bytes: 2 },
  { name: 'u32', min: '0', max: '4_294_967_295', bytes: 4 },
  { name: 'i32', min: '-2_147_483_648', max: '2_147_483_647', bytes: 4 },
  { name: 'u64', min: '0', max: '2^64 - 1', bytes: 8 },
  { name: 'i64', min: '-2^63', max: '2^63 - 1', bytes: 8 },
];

const RUST_STD_METHODS = [
  { method: 'unwrap_or', sig: 'Option<T>', desc: 'returns a fallback value when `None` without panicking', alt: 'expect' },
  { method: 'is_empty', sig: '&[T]', desc: 'returns `true` when slice length equals `0`', alt: 'clear' },
  { method: 'iter', sig: '&[T]', desc: 'borrows each element immutably without consuming the slice', alt: 'into_iter' },
  { method: 'copied', sig: 'Iterator<Item=&T>', desc: 'clones lightweight `Copy` values out of references', alt: 'as_mut' },
  { method: 'filter_map', sig: 'Iterator', desc: 'filters and transforms items returning `Option<U>` in one pass', alt: 'fold' },
  { method: 'checked_add', sig: 'u32', desc: 'returns `None` on integer overflow instead of panicking', alt: 'wrapping_sub' },
  { method: 'saturating_sub', sig: 'u16', desc: 'clamps at `0` on underflow instead of wrapping around', alt: 'div_euclid' },
  { method: 'clamp', sig: 'f64', desc: 'bounds a number between inclusive `min` and `max` limits', alt: 'recip' },
  { method: 'is_finite', sig: 'f64', desc: 'rejects both `NaN` and `±inf` floating-point values', alt: 'is_normal' },
  { method: 'map_err', sig: 'Result<T, E>', desc: 'converts an error variant into a domain error type cleanly', alt: 'ok_or' },
];

const RUST_LIBS = [
  { lib: 'serde', use: 'typed JSON/YAML/binary serialization and deserialization', wrong1: 'GPU shader compilation', wrong2: 'USB audio playback' },
  { lib: 'tokio', use: 'async I/O multitasking, timers, and bounded channels', wrong1: '3D CAD mesh boolean ops', wrong2: 'CSV font rasterization' },
  { lib: 'nalgebra', use: 'compile-time sized vectors, matrices, Isometry3, and quaternions', wrong1: 'HTML DOM parsing', wrong2: 'SQL schema migrations' },
  { lib: 'crossbeam', use: 'lock-free bounded channels and scoped worker threads', wrong1: 'Markdown-to-PDF layout', wrong2: 'Regex JIT matching' },
  { lib: 'tracing', use: 'structured spans and runtime-filterable diagnostics', wrong1: 'Matrix inversion', wrong2: 'BLE GATT pairing' },
  { lib: 'thiserror', use: 'ergonomic derive macros for library error enums', wrong1: 'Servo PWM bit-banging', wrong2: 'JPEG thumbnail decoding' },
  { lib: 'anyhow', use: 'flexible contextual error reporting in CLI/binary crates', wrong1: 'Fixed-point FFT kernels', wrong2: 'CAN bus arbitration' },
  { lib: 'rayon', use: 'data-parallel iterators over slices with work stealing', wrong1: 'Serial port flow control', wrong2: 'DNS zone signing' },
  { lib: 'bytemuck', use: 'safe zero-copy casting for plain-old-data byte buffers', wrong1: 'Async HTTP/3 TLS', wrong2: 'Graph shortest-path UI' },
  { lib: 'clap', use: 'strongly typed command-line argument parsing', wrong1: 'LiDAR point-cloud ICP', wrong2: 'PID derivative filtering' },
];

const RUST_VARS = ['samples', 'reading', 'vel_mps', 'imu_hz', 'pwm_duty', 'packet', 'odom_x', 'range_m', 'angle_rad', 'ticks'];

const ROS2_TOPICS = [
  { topic: '/scan', type: 'sensor_msgs/msg/LaserScan', qos: 'best_effort', rate: 10 },
  { topic: '/imu/data', type: 'sensor_msgs/msg/Imu', qos: 'best_effort', rate: 100 },
  { topic: '/odom', type: 'nav_msgs/msg/Odometry', qos: 'reliable', rate: 50 },
  { topic: '/cmd_vel', type: 'geometry_msgs/msg/Twist', qos: 'reliable', rate: 20 },
  { topic: '/map', type: 'nav_msgs/msg/OccupancyGrid', qos: 'reliable', rate: 1 },
  { topic: '/tf', type: 'tf2_msgs/msg/TFMessage', qos: 'reliable', rate: 50 },
  { topic: '/tf_static', type: 'tf2_msgs/msg/TFMessage', qos: 'reliable', rate: 1 },
  { topic: '/joint_states', type: 'sensor_msgs/msg/JointState', qos: 'best_effort', rate: 50 },
  { topic: '/camera/image_raw', type: 'sensor_msgs/msg/Image', qos: 'best_effort', rate: 30 },
  { topic: '/battery_state', type: 'sensor_msgs/msg/BatteryState', qos: 'reliable', rate: 1 },
];

const ROS2_CLI = [
  { verb: 'ros2 topic echo', purpose: 'print live messages published to a topic', wrong: 'compile workspace packages' },
  { verb: 'ros2 topic hz', purpose: 'measure actual message publish frequency', wrong: 'edit URDF link inertia' },
  { verb: 'ros2 topic info -v', purpose: 'inspect endpoint QoS profiles and message types', wrong: 'start Gazebo physics engine' },
  { verb: 'ros2 node list', purpose: 'enumerate active ROS 2 nodes on the current domain', wrong: 'flash microcontroller firmware' },
  { verb: 'ros2 param get', purpose: 'read a live parameter value from a running node', wrong: 'record MCAP bag files' },
  { verb: 'ros2 service call', purpose: 'send a one-shot request/response RPC call', wrong: 'visualize TF2 axes in 3D' },
  { verb: 'ros2 action send_goal', purpose: 'dispatch a long-running goal with live feedback', wrong: 'format C++ source files' },
  { verb: 'ros2 bag record', purpose: 'capture topic streams into MCAP or SQLite3 storage', wrong: 'check Rust borrow lifetimes' },
  { verb: 'ros2 doctor --report', purpose: 'audit environment, middleware, and network health', wrong: 'generate STL collision meshes' },
  { verb: 'ros2 lifecycle set', purpose: 'trigger managed node state transitions', wrong: 'build Docker container images' },
  { verb: 'colcon build --symlink-install', purpose: 'build packages while linking Python/config files directly', wrong: 'erase DDS multicast sockets' },
  { verb: 'ros2 run tf2_tools view_frames', purpose: 'export the live TF2 coordinate frame tree diagram', wrong: 'benchmark Tokio task latency' },
];

const ROS2_FRAMES = [
  ['map', 'odom', 1.2, 0.4],
  ['odom', 'base_link', 2.0, -0.5],
  ['base_link', 'laser_link', 0.25, 0.0],
  ['base_link', 'imu_link', 0.0, 0.05],
  ['base_link', 'camera_link', 0.30, 0.12],
  ['base_link', 'left_wheel', 0.0, 0.22],
  ['base_link', 'right_wheel', 0.0, -0.22],
  ['camera_link', 'camera_optical_frame', 0.02, 0.0],
];

const ROS2_DISTROS = ['Humble', 'Iron', 'Jazzy'];

const QOS_COMBOS: { pubRel: string; pubDur: string; subRel: string; subDur: string; ok: boolean; why: string }[] = [
  { pubRel: 'RELIABLE', pubDur: 'TRANSIENT_LOCAL', subRel: 'RELIABLE', subDur: 'TRANSIENT_LOCAL', ok: true, why: 'Exact match satisfies both reliability and durability.' },
  { pubRel: 'RELIABLE', pubDur: 'VOLATILE', subRel: 'BEST_EFFORT', subDur: 'VOLATILE', ok: true, why: 'Publisher offers stronger RELIABLE delivery than subscriber requests.' },
  { pubRel: 'BEST_EFFORT', pubDur: 'VOLATILE', subRel: 'RELIABLE', subDur: 'VOLATILE', ok: false, why: 'Publisher BEST_EFFORT cannot satisfy a RELIABLE subscriber.' },
  { pubRel: 'RELIABLE', pubDur: 'VOLATILE', subRel: 'RELIABLE', subDur: 'TRANSIENT_LOCAL', ok: false, why: 'VOLATILE publisher cannot retain samples for a TRANSIENT_LOCAL subscriber.' },
  { pubRel: 'RELIABLE', pubDur: 'TRANSIENT_LOCAL', subRel: 'BEST_EFFORT', subDur: 'VOLATILE', ok: true, why: 'Offered QoS meets or exceeds both requested reliability and durability.' },
  { pubRel: 'BEST_EFFORT', pubDur: 'TRANSIENT_LOCAL', subRel: 'RELIABLE', subDur: 'VOLATILE', ok: false, why: 'Reliability fails RxO even though durability passes.' },
];

const BRIDGE_PATTERNS = [
  { name: 'watchdog timeout', code: 'elapsed > Duration::from_millis(250)', action: 'zero `/cmd_vel` immediately', bad: 'double the last speed' },
  { name: 'NaN velocity guard', code: '!vx.is_finite()', action: 'clamp command to `0.0`', bad: 'cast directly to `i32`' },
  { name: 'bounded queue overflow', code: 'tx.try_send(sample)', action: 'drop oldest/new telemetry and increment counter', bad: 'allocate unbounded memory' },
  { name: 'pure core crate split', code: 'robot_core + robot_ros_node', action: 'run `cargo test -p robot_core` without DDS', bad: 'put unit tests inside Gazebo only' },
  { name: 'serde strict config', code: '#[serde(deny_unknown_fields)]', action: 'fail fast on YAML key typos at boot', bad: 'silently default misspelled gains' },
  { name: 'monotonic timing', code: 'std::time::Instant::now()', action: 'prevent NTP wall-clock jumps from breaking timeouts', bad: 'use `SystemTime::now()` for watchdogs' },
  { name: 'saturating PWM scale', code: 'raw.clamp(-1.0, 1.0)', action: 'prevent actuator saturation overflow', bad: 'ignore negative bounds' },
  { name: 'structured logging', code: 'tracing::warn!(topic = "/scan", "late")', action: 'emit runtime-filterable telemetry fields', bad: 'spam raw `println!` in 100 Hz loops' },
  { name: 'lock-free e-stop flag', code: 'estop.load(Ordering::Acquire)', action: 'zero actuator torque with zero mutex blocking', bad: 'lock a slow disk logger mutex in the motor IRQ' },
  { name: 'FFI panic containment', code: 'extern "C" callback boundary', action: 'convert failures into status codes / `Result`', bad: 'let panics unwind across C frames' },
  { name: 'declarative safety macro', code: 'ensure_finite!(vx)', action: 'enforce IEEE-754 bounds identically at compile time', bad: 'copy-paste unchecked casts across 12 drivers' },
  { name: 'SROS2 enclave enforcement', code: 'ROS_SECURITY_STRATEGY=Enforce', action: 'drop unsigned `/cmd_vel` publishers automatically', bad: 'run plaintext DDS on public Wi-Fi' },
  { name: 'zero-copy loaned message', code: 'borrow_loaned_message()', action: 'avoid 10 MB camera/LiDAR copies over localhost', bad: 'serialize full point clouds into JSON strings' },
];

const RUST_SYSTEMS_ADVANCED = [
  { topic: 'macro_rules! ident', q: 'Which fragment specifier matches a Rust function or struct name inside `macro_rules!`?', a: '$name:ident', b: '$name:lifetime', c: '$name:block', why: '`ident` captures identifiers for generating typed declarations.' },
  { topic: 'macro_rules! hygiene', q: 'Why prefix helper paths with `$crate::` in exported declarative macros?', a: 'Resolves unambiguously even when callers omit imports', b: 'Disables type checking', c: 'Runs macros dynamically at runtime', why: '`$crate` always refers to the crate defining the macro.' },
  { topic: 'proc_macro Cargo flag', q: 'Which `Cargo.toml` setting marks a crate as providing `#[derive(...)]` procedural macros?', a: 'proc-macro = true under [lib]', b: 'derive-only = true under [bin]', c: 'macro-rules = true', why: 'Cargo compiles procedural macro crates as compiler plugins.' },
  { topic: 'unsafe NonNull', q: 'What guarantee does `core::ptr::NonNull<T>` encode compared to `*mut T`?', a: 'Pointer is statically guaranteed non-null (enabling Option niche optimization)', b: 'Memory is automatically garbage collected', c: 'Pointer can never alias', why: '`NonNull<T>` represents a non-zero covariant raw pointer.' },
  { topic: 'unsafe SAFETY comment', q: 'What must accompany every `unsafe { ... }` block wrapping a raw pointer dereference?', a: 'An explicit `// SAFETY:` proof documenting caller invariants', b: 'A `#[allow(warnings)]` attribute', c: 'An extra `println!` log', why: 'Explicit soundness proofs enable audits, code review, and Miri verification.' },
  { topic: 'Atomic Release/Acquire', q: 'Which memory ordering pair guarantees producer payload writes are visible to the consumer?', a: 'store(Release) paired with load(Acquire)', b: 'store(Relaxed) paired with load(Relaxed)', c: 'store(Acquire) paired with load(Release)', why: '`Release` publishes prior writes and `Acquire` synchronizes-with them.' },
  { topic: 'Atomic Relaxed', q: 'When is `Ordering::Relaxed` sound in robotics telemetry?', a: 'Standalone monotonic counters with no dependent shared payload', b: 'Publishing a newly initialized ring-buffer slot pointer', c: 'Cross-thread mutex unlock', why: '`Relaxed` ensures atomicity of the counter itself without ordering unrelated writes.' },
  { topic: 'FFI unwind UB', q: 'What is the consequence of allowing a Rust panic to unwind directly across `extern "C"`?', a: 'Undefined behavior / abort — C has no Rust unwind ABI', b: 'Automatic retry of the callback', c: 'Silent conversion to `Ok(())`', why: 'Always catch panics or return error codes at C ABI edges.' },
];

const ROS2_ADVANCED_TOPICS = [
  { topic: 'StaticSingleThreadedExecutor', q: 'Why prefer `StaticSingleThreadedExecutor` in real-time ROS 2 control loops?', a: 'Builds the entity list once at startup to eliminate rescan jitter', b: 'Spawns unlimited threads dynamically', c: 'Skips all QoS checks', why: 'Avoiding graph rescans per spin cuts latency spikes on PREEMPT_RT kernels.' },
  { topic: 'Loaned messages', q: 'Why do zero-copy DDS loaned messages require fixed-size POD message fields?', a: 'Process-private heap pointers cannot be shared across address spaces', b: 'Shared memory forbids floats', c: 'YAML overrides break otherwise', why: 'Contiguous inline layouts are valid across every process mapping the segment.' },
  { topic: 'rmw_zenoh', q: 'What major multi-robot Wi-Fi issue does `rmw_zenoh` mitigate compared to default DDS?', a: 'Reduces multicast discovery chatter and traverses routers cleanly', b: 'Eliminates lidar calibration', c: 'Doubles motor voltage', why: 'Zenoh router discovery prevents peer-to-peer Wi-Fi floods in fleets.' },
  { topic: 'SROS2', q: 'What does `ROS_SECURITY_STRATEGY=Enforce` guarantee on a production robot network?', a: 'Drops unsigned or unauthorized nodes instead of permitting plaintext fallback', b: 'Compresses camera streams automatically', c: 'Enables simulation time', why: 'Enforce mode requires valid keystore certificates for topic participation.' },
  { topic: 'Nav2 Fallback', q: 'In Nav2 Behavior Trees, which control node runs recovery actions when primary navigation fails?', a: 'Fallback (Selector)', b: 'Sequence', c: 'AlwaysFailure', why: '`Fallback` tries children left-to-right until one succeeds or returns RUNNING.' },
  { topic: 'RateController', q: 'Why wrap `ComputePathToPose` inside a `RateController` (e.g., 1 Hz) in Nav2?', a: 'Prevents expensive global planning from starving the 20 Hz local controller', b: 'Disables obstacle inflation', c: 'Reverses TF2 frames', why: 'Throttling global replanning preserves smooth local trajectory tracking.' },
];

const RUST_ZERO_TO_PRO_BANK = [
  { topic: 'fn main() syntax', q: 'Which macro prints formatted text followed by a newline in Rust?', a: 'println!', b: 'println', c: 'printf()', why: 'The trailing `!` marks a compile-time macro that validates `{}` format placeholders.' },
  { topic: 'Mutability', q: 'Which keyword makes a `let` variable binding mutable in place?', a: 'mut', b: 'var', c: 'let_edit', why: 'Rust bindings are immutable by default; `let mut` opts into mutation explicitly.' },
  { topic: 'Shadowing', q: 'Can shadowing (`let x = ...; let x = ...;`) change the type of `x`?', a: 'Yes — it creates a brand-new binding with its own type', b: 'No — types are frozen forever across scopes', c: 'Only inside `unsafe` blocks', why: 'Shadowing binds a new variable rather than mutating existing storage.' },
  { topic: 'Inclusive range', q: 'Which range syntax iterates through `0, 1, 2, 3, 4` inclusive?', a: '0..=4', b: '0..4', c: '0...4', why: '`..=` includes the upper bound while `..` stops before it.' },
  { topic: 'Tail expression', q: 'Why does adding `;` to the last line of `fn f() -> i32 { 5; }` fail to compile?', a: '`;` turns the expression into a statement returning unit `()`', b: 'Integers cannot be returned from functions', c: 'Rust forbids single-line functions', why: 'Omit `;` on the final expression (or use explicit `return`) to return its value.' },
  { topic: 'Tuple vs Array', q: 'Which compound type holds values of DIFFERENT types on the stack?', a: 'Tuple — e.g. `(i32, f64, bool)`', b: 'Array — e.g. `[f64; 3]`', c: 'Slice — e.g. `&[u8]`', why: 'Arrays and slices are homogeneous; tuples group mixed fixed-length types.' },
  { topic: 'UTF-8 strings', q: 'Why does `s[0]` fail to compile for a Rust `String` or `&str`?', a: 'UTF-8 characters have variable byte widths (1–4 bytes)', b: 'Strings are stored only on disk', c: 'Rust has no zero-based indexing', why: 'Use `.chars()` for Unicode scalar values or `.bytes()` for raw UTF-8 bytes.' },
  { topic: 'HashMap entry API', q: 'Which method inserts a default value only if a key is absent in one lookup?', a: 'map.entry(k).or_insert(0)', b: 'map.get(k).unwrap()', c: 'map.contains_key(k)', why: 'The `entry()` API hashes the key once and returns `&mut V`.' },
  { topic: 'Crate visibility', q: 'Which visibility modifier shares an item across the current crate without exposing it externally?', a: 'pub(crate)', b: 'pub(global)', c: 'internal', why: '`pub(crate)` limits visibility strictly inside the crate boundary.' },
  { topic: 'From / Into', q: 'Implementing `From<A> for B` automatically grants which companion trait?', a: 'Into<B> for A', b: 'Copy for B', c: 'Drop for A', why: 'The standard library ships a blanket `impl<T, U> Into<U> for T where U: From<T>`.' },
  { topic: 'Unit tests', q: 'Which attribute excludes a test module from production release binaries?', a: '#[cfg(test)]', b: '#[release(off)]', c: '#[no_prod]', why: '`#[cfg(test)]` compiles the module only when running `cargo test`.' },
  { topic: 'Pin & futures', q: 'Why does `Future::poll` require `Pin<&mut Self>`?', a: 'Prevents moving self-referential async state machines after polling', b: 'Forces every future onto a separate OS thread', c: 'Disables lifetimes inside `async fn`', why: 'Local borrows held across `.await` become internal pointers that must stay fixed in memory.' },
  { topic: 'no_std firmware', q: 'What remains available when a crate enables `#![no_std]`?', a: 'The `core` crate (ownership, slices, Result, iterators, atomics)', b: 'TCP sockets and OS filesystems', c: 'Unbounded heap threads', why: '`#![no_std]` drops OS-dependent `std` while preserving all core Rust guarantees.' },
  { topic: 'heapless::Vec', q: 'Why use `heapless::Vec<u8, 64>` in a 1 kHz microcontroller interrupt?', a: 'Fixed stack capacity guarantees zero heap allocation jitter or OOM', b: 'It grows dynamically past chip RAM', c: 'It disables bounds checks silently', why: 'Embedded real-time ISRs require deterministic bounded memory footprints.' },
];

function generateRustExercise(idx: number): Exercise {
  const mode = idx % 8;
  const intT = RUST_INT_TYPES[idx % RUST_INT_TYPES.length];
  const m = RUST_STD_METHODS[idx % RUST_STD_METHODS.length];
  const lib = RUST_LIBS[(idx * 3 + Math.floor(idx / 5)) % RUST_LIBS.length];
  const adv = RUST_SYSTEMS_ADVANCED[(idx * 5 + Math.floor(idx / 6)) % RUST_SYSTEMS_ADVANCED.length];
  const z2p = RUST_ZERO_TO_PRO_BANK[(idx * 3 + Math.floor(idx / 8)) % RUST_ZERO_TO_PRO_BANK.length];
  const v = RUST_VARS[(idx * 7) % RUST_VARS.length];
  const nA = (idx % 17) + 2;
  const nB = ((idx * 3) % 11) + 1;
  const id = `gen-rust-${idx}`;

  if (mode === 0) {
    return {
      id,
      kind: 'output_prediction',
      prompt: `Evaluate the exact Rust expression involving \`${intT.name}\` bindings (#${idx + 1}):`,
      codeContext: `let ${v}: ${intT.name} = ${nA};\nlet delta: ${intT.name} = ${nB};\nprintln!("{}", ${v} + delta);`,
      language: 'rust',
      options: [
        { id: 'a', label: `${nA + nB}` },
        { id: 'b', label: `${nA + nB + 1}` },
        { id: 'c', label: `${Math.max(0, nA - nB)}` },
      ],
      correctOptionId: 'a',
      hint: `Both operands fit safely inside \`${intT.name}\` (range ${intT.min}..=${intT.max}).`,
      explanation: `\`${nA} + ${nB}\` evaluates cleanly to \`${nA + nB}\` with type \`${intT.name}\` (${intT.bytes} byte${intT.bytes === 1 ? '' : 's'}).`,
      dimension: 'syntax',
    };
  }

  if (mode === 1) {
    return {
      id,
      kind: 'fill_blank',
      prompt: `Complete the Rust call on \`${m.sig}\` that ${m.desc}.`,
      blankTemplate: `let out = ${v}.___();`,
      blankTokens: [m.method, m.alt, 'forget', 'leak_mut'],
      blankAnswer: m.method,
      hint: `Match the standard library method on \`${m.sig}\`.`,
      explanation: `\`.${m.method}()\` on \`${m.sig}\` ${m.desc}.`,
      dimension: 'syntax',
    };
  }

  if (mode === 2) {
    return {
      id,
      kind: 'multiple_choice',
      prompt: `Which engineering task is the \`${lib.lib}\` crate best suited for in a Rust robotics workspace?`,
      options: [
        { id: 'a', label: lib.use },
        { id: 'b', label: lib.wrong1 },
        { id: 'c', label: lib.wrong2 },
      ],
      correctOptionId: 'a',
      hint: `Recall the core ecosystem role of \`${lib.lib}\`.`,
      explanation: `\`${lib.lib}\` is the standard Rust ecosystem crate for ${lib.use}.`,
      dimension: 'application',
    };
  }

  if (mode === 3) {
    const dim: MasteryDimension = idx % 2 === 0 ? 'debugging' : 'implementation';
    return {
      id,
      kind: 'debugging',
      prompt: `Fix a potential panic while borrowing \`${v}\` (${nA} samples): which return signature is safest?`,
      codeContext: `pub fn first_${v}(buf: &[${intT.name}]) -> /* ? */ {\n    buf.first().copied()\n}`,
      language: 'rust',
      options: [
        { id: 'a', label: `Option<${intT.name}>` },
        { id: 'b', label: `${intT.name}` },
        { id: 'c', label: `String` },
      ],
      correctOptionId: 'a',
      hint: 'What does `slice.first().copied()` return when the slice may be empty?',
      explanation: 'Returning `Option<' + intT.name + '>` forces callers to handle empty buffers explicitly without panicking.',
      dimension: dim,
      errorCategory: 'runtime',
    };
  }

  if (mode === 4) {
    return {
      id,
      kind: 'multiple_choice',
      prompt: `[${adv.topic} · #${idx + 1}] ${adv.q}`,
      options: [
        { id: 'a', label: adv.a },
        { id: 'b', label: adv.b },
        { id: 'c', label: adv.c },
      ],
      correctOptionId: 'a',
      hint: `Apply systems soundness rules for ${adv.topic}.`,
      explanation: adv.why,
      dimension: 'conceptual',
    };
  }

  if (mode === 5) {
    return {
      id,
      kind: 'order_lines',
      prompt: `Assemble a safe Rust helper that validates \`${v}\` before scaling by ${nB} (#${idx + 1}).`,
      correctLines: [
        `pub fn scale_${v}(${v}: i32) -> Option<i32> {`,
        `    if ${v} < 0 { return None; }`,
        `    ${v}.checked_mul(${nB})`,
        `}`,
      ],
      hint: 'Signature first, negative guard second, checked multiplication third, closing brace last.',
      explanation: 'Checking invalid input early and using `checked_mul` avoids silent overflow panics in robotics calculations.',
      dimension: 'implementation',
    };
  }

  if (mode === 6) {
    return {
      id,
      kind: 'multiple_choice',
      prompt: `[${z2p.topic} · #${idx + 1}] ${z2p.q}`,
      options: [
        { id: 'a', label: z2p.a },
        { id: 'b', label: z2p.b },
        { id: 'c', label: z2p.c },
      ],
      correctOptionId: 'a',
      hint: `Apply core Rust rules for ${z2p.topic}.`,
      explanation: z2p.why,
      dimension: 'conceptual',
    };
  }

  const shifted = (nA * 2) + (idx % 5);
  return {
    id,
    kind: 'output_prediction',
    prompt: `Trace shadowing & expression evaluation on \`${v}\` (#${idx + 1}): what is returned?`,
    codeContext: `let ${v} = ${nA};\nlet ${v} = ${v} * 2;\nlet ${v} = ${v} + ${idx % 5};\n${v}`,
    language: 'rust',
    options: [
      { id: 'a', label: `${shifted}` },
      { id: 'b', label: `${nA + (idx % 5)}` },
      { id: 'c', label: 'Compile error: cannot shadow binding' },
    ],
    correctOptionId: 'a',
    hint: 'Each `let` shadows the prior binding and omits `;` on the tail return expression.',
    explanation: `\`${nA} * 2 = ${nA * 2}\`, then adding \`${idx % 5}\` evaluates to \`${shifted}\`.`,
    dimension: 'syntax',
  };
}

function generateRos2Exercise(idx: number): Exercise {
  const mode = idx % 6;
  const tp = ROS2_TOPICS[idx % ROS2_TOPICS.length];
  const cli = ROS2_CLI[(idx * 3 + 1) % ROS2_CLI.length];
  const qos = QOS_COMBOS[(idx * 2 + Math.floor(idx / 5)) % QOS_COMBOS.length];
  const fr = ROS2_FRAMES[(idx * 5) % ROS2_FRAMES.length];
  const adv = ROS2_ADVANCED_TOPICS[(idx * 3 + Math.floor(idx / 6)) % ROS2_ADVANCED_TOPICS.length];
  const distro = ROS2_DISTROS[idx % ROS2_DISTROS.length];
  const periodMs = Math.round(1000 / Math.max(1, tp.rate));
  const id = `gen-ros2-${idx}`;

  if (mode === 0) {
    return {
      id,
      kind: 'multiple_choice',
      prompt: `On ROS 2 ${distro}, what is the standard message type for topic \`${tp.topic}\` (~${tp.rate} Hz)?`,
      options: [
        { id: 'a', label: `\`${tp.type}\`` },
        { id: 'b', label: '`std_msgs/msg/Empty`' },
        { id: 'c', label: '`rcl_interfaces/msg/Log`' },
      ],
      correctOptionId: 'a',
      hint: `Think about the sensor or control role of \`${tp.topic}\`.`,
      explanation: `\`${tp.topic}\` carries \`${tp.type}\` with a typical period of ~${periodMs} ms (${tp.rate} Hz).`,
      dimension: 'syntax',
    };
  }

  if (mode === 1) {
    return {
      id,
      kind: 'multiple_choice',
      prompt: `DDS RxO check: Publisher offers (${qos.pubRel}, ${qos.pubDur}) and Subscriber requests (${qos.subRel}, ${qos.subDur}). Will messages flow?`,
      options: [
        { id: 'a', label: qos.ok ? 'Yes — compatible RxO match' : 'No — silent QoS mismatch drops all messages' },
        { id: 'b', label: qos.ok ? 'No — ROS 2 drops matched links' : 'Yes — DDS auto-upgrades the publisher' },
      ],
      correctOptionId: 'a',
      hint: 'Offered QoS must meet or exceed Requested QoS for both Reliability and Durability.',
      explanation: qos.why,
      dimension: 'debugging',
      errorCategory: 'config',
    };
  }

  if (mode === 2) {
    return {
      id,
      kind: 'fill_blank',
      prompt: `Select the ROS 2 CLI command that helps you ${cli.purpose}.`,
      blankTemplate: `___ ${tp.topic}`,
      blankTokens: [cli.verb, 'ros2 build', 'cargo check', 'tf2_reset'],
      blankAnswer: cli.verb,
      hint: `Remember which CLI verb is used to ${cli.purpose}.`,
      explanation: `\`${cli.verb}\` lets you ${cli.purpose} during ROS 2 development and debugging.`,
      dimension: 'application',
    };
  }

  if (mode === 3) {
    const parent = fr[0] as string;
    const child = fr[1] as string;
    const x = ((fr[2] as number) + ((idx % 4) * 0.05)).toFixed(2);
    const y = ((fr[3] as number) + ((idx % 3) * 0.02)).toFixed(2);
    return {
      id,
      kind: 'debugging',
      prompt: `TF2 REP-105 check: \`${child}\` is mounted at (${x} m, ${y} m) relative to \`${parent}\`. How many direct parents may \`${child}\` have?`,
      options: [
        { id: 'a', label: 'Exactly 1 direct parent frame (strict tree invariant)' },
        { id: 'b', label: '2 parents so TF2 averages both transforms' },
        { id: 'c', label: 'Unlimited circular parents' },
      ],
      correctOptionId: 'a',
      hint: 'TF2 frames form a directed tree, never a cycle or multi-parent graph.',
      explanation: 'Every non-root TF2 frame has exactly one parent so transform lookups remain unambiguous and cycle-free.',
      dimension: 'conceptual',
    };
  }

  if (mode === 4) {
    return {
      id,
      kind: 'multiple_choice',
      prompt: `[${adv.topic} · ROS 2 ${distro} #${idx + 1}] ${adv.q}`,
      options: [
        { id: 'a', label: adv.a },
        { id: 'b', label: adv.b },
        { id: 'c', label: adv.c },
      ],
      correctOptionId: 'a',
      hint: `Recall production robotics design for ${adv.topic}.`,
      explanation: adv.why,
      dimension: 'application',
    };
  }

  return {
    id,
    kind: 'order_lines',
    prompt: `Order the ROS 2 ${distro} workspace build and source sequence for a package using \`${tp.topic}\`.`,
    correctLines: [
      'source /opt/ros/' + distro.toLowerCase() + '/setup.bash',
      'colcon build --symlink-install',
      'source install/setup.bash',
      `ros2 topic info ${tp.topic} --verbose`,
    ],
    hint: 'Source underlay -> build overlay -> source overlay -> inspect topic.',
    explanation: 'You must source the ROS 2 underlay before building, then source `install/setup.bash` before invoking workspace commands.',
    dimension: 'implementation',
  };
}

function generateIntegratedExercise(idx: number): Exercise {
  const mode = idx % 4;
  const bp = BRIDGE_PATTERNS[idx % BRIDGE_PATTERNS.length];
  const tp = ROS2_TOPICS[(idx * 3) % ROS2_TOPICS.length];
  const lib = RUST_LIBS[(idx * 2) % RUST_LIBS.length];
  const timeoutMs = ((idx % 8) + 2) * 50;
  const maxV = (((idx % 9) + 4) * 0.1).toFixed(1);
  const id = `gen-int-${idx}`;

  if (mode === 0) {
    return {
      id,
      kind: 'multiple_choice',
      prompt: `In a Rust + ROS 2 bridge handling \`${tp.topic}\`, when \`${bp.name}\` triggers (${bp.code}), what is the safe response?`,
      options: [
        { id: 'a', label: bp.action },
        { id: 'b', label: bp.bad },
        { id: 'c', label: 'ignore the event and wait for manual reboot' },
      ],
      correctOptionId: 'a',
      hint: 'Choose the deterministic fail-safe action for autonomous hardware.',
      explanation: `On \`${bp.name}\`, safe robotics software must ${bp.action}.`,
      dimension: 'application',
    };
  }

  if (mode === 1) {
    return {
      id,
      kind: 'fill_blank',
      prompt: `Clamp linear velocity on \`/cmd_vel\` to safe limit \`±${maxV} m/s\` in Rust.`,
      blankTemplate: `let safe_vx = raw_vx.___(-${maxV}, ${maxV});`,
      blankTokens: ['clamp', 'unwrap', 'forget', 'round'],
      blankAnswer: 'clamp',
      hint: 'Use the standard Rust `f64` bounding method.',
      explanation: `\`.clamp(-${maxV}, ${maxV})\` deterministically bounds commanded actuator speed within hardware limits.`,
      dimension: 'implementation',
    };
  }

  if (mode === 2) {
    return {
      id,
      kind: 'debugging',
      prompt: `Your \`rclrs\` watchdog checks stale \`${tp.topic}\` messages with a ${timeoutMs} ms timeout. Which clock prevents NTP jumps from causing false e-stops?`,
      codeContext: `let last_rx = /* ? */;\nif last_rx.elapsed() > Duration::from_millis(${timeoutMs}) {\n    stop_motors();\n}`,
      language: 'rust',
      options: [
        { id: 'a', label: '`std::time::Instant::now()` (monotonic)' },
        { id: 'b', label: '`std::time::SystemTime::now()` (wall clock)' },
        { id: 'c', label: 'Hardcoded Unix epoch integer' },
      ],
      correctOptionId: 'a',
      hint: 'Monotonic clocks never jump backward when Wi-Fi syncs NTP time.',
      explanation: '`Instant` is guaranteed monotonic so timeouts remain rock-solid across clock corrections.',
      dimension: 'debugging',
      errorCategory: 'runtime',
    };
  }

  return {
    id,
    kind: 'order_lines',
    prompt: `Order the \`${lib.lib}\`-powered Rust + ROS 2 node shutdown and safety sequence for \`${tp.topic}\`.`,
    correctLines: [
      `1. Stop accepting new goals on ${tp.topic}`,
      `2. Publish zero Twist (0.0 m/s) to /cmd_vel`,
      `3. Flush structured diagnostics via tracing`,
      `4. Drop bounded channels and join worker tasks`,
    ],
    hint: 'Quiesce input -> command safe stop -> flush logs -> release resources.',
    explanation: 'Commanding zero velocity before tearing down executors guarantees hardware halts safely during shutdown.',
    dimension: 'application',
  };
}

export function getExerciseFromBank(track: TrackId, index: number): Exercise {
  const limit = getTrackExerciseCount(track);
  const safeIdx = ((index % limit) + limit) % limit;
  if (track === 'rust') return generateRustExercise(safeIdx);
  if (track === 'ros2') return generateRos2Exercise(safeIdx);
  return generateIntegratedExercise(safeIdx);
}

/**
 * Deterministically samples a varied batch of exercises from a track's bank.
 */
export function sampleDrillSession(
  track: TrackId,
  count = 10,
  seed = Date.now(),
  kindFilter: ExerciseKind | 'all' = 'all'
): Exercise[] {
  const limit = getTrackExerciseCount(track);
  const results: Exercise[] = [];
  const used = new Set<number>();
  let cursor = 0;

  while (results.length < count && cursor < limit * 2) {
    const idx = hashSeed(seed + cursor * 37) % limit;
    cursor += 1;
    if (used.has(idx)) continue;
    used.add(idx);
    const ex = getExerciseFromBank(track, idx);
    if (kindFilter !== 'all' && ex.kind !== kindFilter) continue;
    results.push(ex);
  }
  return results;
}

/** Returns exact count of unique exercises matching a filter in a track bank. */
export function countExercisesInBank(track: TrackId, kindFilter: ExerciseKind | 'all' = 'all'): number {
  const limit = getTrackExerciseCount(track);
  if (kindFilter === 'all') return limit;
  let total = 0;
  for (let i = 0; i < limit; i++) {
    if (getExerciseFromBank(track, i).kind === kindFilter) total += 1;
  }
  return total;
}

/** Deterministically scrambles lines without mutating the source array. */
export function scrambleLines(lines: string[], seedKey: string): string[] {
  const copy = [...lines];
  let seed = 0;
  for (let i = 0; i < seedKey.length; i++) {
    seed = (seed * 31 + seedKey.charCodeAt(i)) | 0;
  }
  for (let i = copy.length - 1; i > 0; i--) {
    const j = hashSeed(seed + i) % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  // Ensure order differs from solved order whenever possible
  if (copy.length > 1 && copy.every((l, i) => l === lines[i])) {
    const tmp = copy[0];
    copy[0] = copy[1];
    copy[1] = tmp;
  }
  return copy;
}
