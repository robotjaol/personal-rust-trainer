import type { ProjectGuideline } from './projectGuidelines';

export const RUST_PROJECT_GUIDELINES: Record<string, ProjectGuideline> = {
  'prj-rs-calc': {
    objective: 'Build a zero-panic CLI expression calculator that parses binary arithmetic (`+`, `-`, `*`, `/`), rejects invalid tokens and division by zero via a typed `CalcError` enum, and passes unit + CLI integration tests.',
    setupCommands: [
      'cargo new cli_calc --bin && cd cli_calc',
      'mkdir -p tests',
      'cargo test',
    ],
    architectureTree: `cli_calc/
├── Cargo.toml
├── src/
│   ├── lib.rs       # Op, CalcError, parse_expr(), eval()
│   └── main.rs      # stdin REPL loop, exit codes
└── tests/
    └── cli.rs       # end-to-end evaluation & error cases`,
    implementationSteps: [
      {
        phase: 'Define domain types & errors',
        detail: 'In `src/lib.rs`, declare `pub enum Op { Add, Sub, Mul, Div }` and `pub enum CalcError { Empty, Arity(usize), BadNumber(String), BadOperator(String), DivByZero }`. Implement `Display` and `std::error::Error` for `CalcError` with zero `.unwrap()` calls.',
      },
      {
        phase: 'Implement strict parser',
        detail: 'Write `pub fn parse_expr(line: &str) -> Result<(f64, Op, f64), CalcError>`. Split on ASCII whitespace; reject empty input or token counts != 3. Parse operands with `str::parse::<f64>()` and reject non-finite inputs (`!n.is_finite()`).',
      },
      {
        phase: 'Implement checked evaluator',
        detail: 'Write `pub fn eval(a: f64, op: Op, b: f64) -> Result<f64, CalcError>`. Guard `b == 0.0` explicitly on `Op::Div` (also check `-0.0` since `-0.0 == 0.0` in IEEE-754) and reject overflowing results when `!out.is_finite()`.',
      },
      {
        phase: 'Wire stdin REPL',
        detail: 'In `src/main.rs`, lock `stdin` once, loop over `BufRead::lines()`, trim whitespace, exit with code 0 on `quit`/`exit` or EOF, print errors to `stderr` (`eprintln!`), and keep the loop running on malformed lines.',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test -- --nocapture',
      'printf "3.5 * 2\\n10 / 0\\nquit\\n" | cargo run --quiet',
    ],
    acceptanceCriteria: [
      'Returns `Err(CalcError::DivByZero)` for both `0.0` and `-0.0` divisors.',
      'Rejects `NaN`, `inf`, `1 +`, and `1 + 2 + 3` without panicking.',
      'Prints computed result to `stdout` and diagnostics to `stderr` separately.',
      'Zero `unwrap()`, `expect()`, or compiler warnings under `-D warnings`.',
    ],
    pitfalls: [
      'Forgetting `NaN`/`inf` are valid `str::parse::<f64>()` inputs in Rust — always validate `.is_finite()`.',
      'Treating `-0.0` differently or relying on IEEE-754 division returning `inf` instead of returning `Err`.',
      'Using `e.unwrap()` inside the REPL loop, which crashes the session on bad UTF-8 or broken pipe.',
    ],
  },
  'prj-rs-unitconv': {
    objective: 'Author a compile-time unit-safe robotics library using zero-cost newtype wrappers so degrees, radians, RPM, rad/s, m/s, and km/h cannot be accidentally added or swapped.',
    setupCommands: [
      'cargo new unitconv --lib && cd unitconv',
      'cargo test',
    ],
    architectureTree: `unitconv/
├── Cargo.toml
└── src/
    ├── lib.rs       # UnitError, Meters, Degrees, Radians, Rpm, RadPerSec, MetersPerSec, KmPerHour
    └── tests.rs     # round-trip tolerances & NaN/Inf rejection`,
    implementationSteps: [
      {
        phase: 'Create private-field newtypes',
        detail: 'Define `#[derive(Debug, Clone, Copy, PartialEq, PartialOrd)] pub struct Radians(f64);` (and peers) with a private inner `f64` so callers cannot bypass validation via tuple field access.',
      },
      {
        phase: 'Add checked constructors & getters',
        detail: 'Implement `try_new(v: f64) -> Result<Self, UnitError>` rejecting `!v.is_finite()`, plus `pub fn value(self) -> f64`. Keep `Degrees` and `Radians` distinct types.',
      },
      {
        phase: 'Implement explicit `From` conversions',
        detail: 'Implement `From<Degrees> for Radians`, `From<Radians> for Degrees`, `From<Rpm> for RadPerSec` (`rpm * 2π / 60`), and `From<MetersPerSec> for KmPerHour` (`mps * 3.6`), plus their inverses.',
      },
      {
        phase: 'Add angle normalization helper',
        detail: 'Add `Radians::normalize(self) -> Self` using `rem_euclid(TAU)` shifted into `[-π, π]` so closed-loop heading error never jumps across ±180°.',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test -- --nocapture',
    ],
    acceptanceCriteria: [
      'Passing `Degrees` where `Radians` is expected fails at compile time.',
      'Round-trip `deg -> rad -> deg` and `rpm -> rad/s -> rpm` drift is `< 1e-12`.',
      '`try_new(f64::NAN)` and `try_new(f64::INFINITY)` return `Err(UnitError::NonFinite)`.',
    ],
    pitfalls: [
      'Making tuple fields `pub` (`struct Radians(pub f64)`) lets callers inject `NaN` unchecked.',
      'Using `% TAU` instead of `rem_euclid(TAU)` leaves negative angles negative in Rust.',
      'Implementing `Add<Radians> for Degrees` implicitly blurs dimensional boundaries.',
    ],
  },
  'prj-rs-ringbuf': {
    objective: 'Implement a stack-allocated const-generic `RingBuf<T, const N: usize>` storing the newest `N` IMU/range samples with O(1) push, zero heap allocation, and deterministic overwrite semantics.',
    setupCommands: [
      'cargo new sensor_ringbuf --lib && cd sensor_ringbuf',
      'cargo test',
    ],
    architectureTree: `sensor_ringbuf/
├── Cargo.toml
└── src/
    ├── lib.rs       # RingBuf<T, N>, push, latest, iter_oldest_first, mean
    └── main.rs      # optional smoke check (remove for pure no_std)`,
    implementationSteps: [
      {
        phase: 'Model buffer layout with const generics',
        detail: 'Use `buf: [Option<T>; N]` initialized via `std::array::from_fn(|_| None)` (works even when `T` is not `Copy` or `Default`). Store `head: usize` (next write slot) and `len: usize` (`<= N`).',
      },
      {
        phase: 'Implement O(1) `push` & `latest`',
        detail: 'Guard `N == 0` with `assert!(N > 0)` in `new()`. On `push(item)`: write `self.buf[self.head] = Some(item)`, advance `self.head = (self.head + 1) % N`, increment `self.len = (self.len + 1).min(N)`. `latest()` reads `(self.head + N - 1) % N`.',
      },
      {
        phase: 'Implement chronological iterator',
        detail: 'Expose `iter(&self) -> impl Iterator<Item = &T>` starting at `(self.head + N - self.len) % N` and yielding `self.len` items in oldest-to-newest order.',
      },
      {
        phase: 'Add numeric sliding mean',
        detail: 'Implement `mean(&self) -> Option<f64>` on `RingBuf<f64, N>` returning `None` when empty and filtering out non-finite values if desired (document behavior explicitly).',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test -- --nocapture',
    ],
    acceptanceCriteria: [
      'Zero `Vec` or `Box` allocations anywhere in `RingBuf`.',
      'Pushing 10 items into `RingBuf<i32, 4>` yields exactly `[7, 8, 9, 10]` in order.',
      '`latest()` returns `None` when empty and `Some(&last)` immediately after push.',
    ],
    pitfalls: [
      'Integer underflow in `(self.head - 1) % N` when `self.head == 0` — always use `(self.head + N - 1) % N`.',
      'Allowing `N == 0` causes divide-by-zero panic on `% N`.',
      'Confusing `[None; N]` which fails to compile for non-`Copy` types instead of `array::from_fn`.',
    ],
  },
  'prj-rs-csvlog': {
    objective: 'Write a crash-safe, buffered CSV telemetry logger accepting any `std::io::Write` sink so unit tests run purely in memory and real runs flush deterministically on shutdown.',
    setupCommands: [
      'cargo new csv_logger --bin && cd csv_logger',
      'cargo test',
    ],
    architectureTree: `csv_logger/
├── Cargo.toml
└── src/
    ├── lib.rs       # TelemetryRow, CsvLogger<W: Write>, Drop flush
    └── main.rs      # file sink writing telemetry.csv`,
    implementationSteps: [
      {
        phase: 'Design generic writer wrapper',
        detail: 'Create `pub struct CsvLogger<W: Write> { writer: BufWriter<W>, header_written: bool, rows: u64 }`. Never hardcode `File` inside the formatter.',
      },
      {
        phase: 'Write schema header once',
        detail: 'Emit `ts_ms,v_batt,vx_mps,wz_rads\\n` lazily on first row or inside `new()`, rejecting non-finite floats before formatting to avoid corrupt downstream plots.',
      },
      {
        phase: 'Expose explicit `flush()` plus `Drop` safety',
        detail: 'Return `io::Result<()>` from `flush()` so callers handle disk-full errors. In `impl<W: Write> Drop`, call `let _ = self.writer.flush();` so partial buffers are not silently lost on early return.',
      },
      {
        phase: 'Unit test with `Vec<u8>`',
        detail: 'Instantiate `CsvLogger::new(Vec::new())`, log 3 known rows, call `into_inner()` to inspect exact UTF-8 output line by line including header and 3-decimal formatting.',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test',
      'cargo run --quiet && head -n 5 telemetry.csv',
    ],
    acceptanceCriteria: [
      'Header appears strictly once even across 1,000 logged rows.',
      'All unit tests run without creating files on disk.',
      'Rejects `NaN`/`Inf` telemetry rows with `io::ErrorKind::InvalidInput`.',
    ],
    pitfalls: [
      'Calling `writeln!` directly on an unbuffered `File` triggers a syscall per sample and causes jitter.',
      'Forgetting that `Drop` errors are silently swallowed — always expose explicit `finish(mut self) -> io::Result<()>`.',
      'Formatting floats with default precision bloats log size and creates variable row widths.',
    ],
  },
  'prj-rs-pid': {
    objective: 'Build a `no_std`-compatible anti-windup PID controller crate with derivative-on-measurement (no setpoint kick), output saturation clamping, and closed-loop step-response convergence tests.',
    setupCommands: [
      'cargo new pid_core --lib && cd pid_core',
      'cargo test',
    ],
    architectureTree: `pid_core/
├── Cargo.toml       # zero runtime deps, #![no_std]
└── src/
    └── lib.rs       # PidConfig, PidState, step(), reset(), tests`,
    implementationSteps: [
      {
        phase: 'Separate config and runtime state',
        detail: 'Add `#![no_std]` at crate root (`#[cfg(test)] extern crate std;`). Define `PidConfig { kp, ki, kd, out_min, out_max, integral_limit }` validated via `new()` (`out_min < out_max`, finite gains).',
      },
      {
        phase: 'Guard invalid timesteps & sensors',
        detail: 'In `step(setpoint, measurement, dt)`, return `0.0` (safe neutral output) and do NOT corrupt `integral`/`prev_meas` if `dt <= 0.0` or any input is `!is_finite()`.',
      },
      {
        phase: 'Implement anti-windup & derivative on measurement',
        detail: 'Use conditional integration (freeze integrator when output is already saturated in the same sign as `error`) and compute derivative as `-(measurement - prev_meas) / dt` to eliminate derivative kick on setpoint steps.',
      },
      {
        phase: 'Verify closed-loop plant simulation',
        detail: 'Simulate a first-order DC motor velocity plant (`v += (u - 0.5*v) * dt`) for 500 ticks at `dt = 0.01s`. Assert steady-state error `< 0.02`, no NaN, and bounded overshoot.',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test -- --nocapture',
    ],
    acceptanceCriteria: [
      'Compiles cleanly under `#![no_std]` without heap allocation.',
      'Step change from `0.0 -> 1.0` converges within `< 2%` error in simulated plant test.',
      'Saturated obstacle stall does not wind up integral term or cause delayed reverse runaway.',
    ],
    pitfalls: [
      'Computing `d = (err - prev_err) / dt` causes huge torque spikes whenever setpoint changes abruptly.',
      'Dividing by `dt = 0.0` on duplicate timestamps produces `NaN` that permanently poisons the integrator.',
      'Unclamped integral keeps growing while a motor is physically stalled against a wall.',
    ],
  },
  'prj-rs-rpn': {
    objective: 'Implement a deterministic Reverse Polish Notation (RPN) calculator using `Vec<f64>` supporting binary ops (`+ - * /`), unary ops (`sqrt abs neg`), clear stack underflow/leftover errors, and unit tests.',
    setupCommands: [
      'cargo new rpn_calc --bin && cd rpn_calc',
      'cargo test',
    ],
    architectureTree: `rpn_calc/
├── Cargo.toml
└── src/
    ├── lib.rs       # RpnError, eval_rpn(&str) -> Result<f64, RpnError>
    └── main.rs      # CLI args or stdin line evaluation`,
    implementationSteps: [
      {
        phase: 'Define typed errors',
        detail: 'Create `enum RpnError { Empty, Underflow(&\'static str), DivByZero, NegativeSqrt, UnknownToken(String), TrailingOperands(usize) }`.',
      },
      {
        phase: 'Respect operand pop order',
        detail: 'For binary tokens (`-`, `/`), pop `rhs` FIRST then `lhs` (`lhs - rhs`, `lhs / rhs`). Reversing them silently breaks subtraction and division.',
      },
      {
        phase: 'Add unary math guards',
        detail: 'For `sqrt`, reject `x < 0.0` with `Err(RpnError::NegativeSqrt)`. Reject `!val.is_finite()` on both parsed inputs and computed outputs.',
      },
      {
        phase: 'Enforce exact stack remainder',
        detail: 'After processing every token, require `stack.len() == 1`. If `> 1`, return `Err(RpnError::TrailingOperands(stack.len()))`.',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test',
      'cargo run --quiet -- "3 4 + 2 * 7 /"',
    ],
    acceptanceCriteria: [
      'Evaluates `"10 3 -"` to `7.0` and `"9 sqrt 4 *"` to `12.0`.',
      'Rejects `"1 2"`, `"+"`, `"4 0 /"`, and `"-1 sqrt"` with specific `RpnError` variants.',
      'Zero panics across fuzz/edge token sequences.',
    ],
    pitfalls: [
      'Popping `(a, b)` instead of `(rhs, lhs)` turns `10 3 -` into `-7`.',
      'Returning `stack.pop()` without checking `stack.is_empty()` silently ignores extra unconsumed operands.',
    ],
  },
  'prj-rs-serde-cfg': {
    objective: 'Build a strict JSON robot configuration loader using `serde` + `serde_json` that rejects unknown typo keys, enforces physical bounds, and returns actionable errors for CI preflight checks.',
    setupCommands: [
      'cargo new robot_cfg --lib && cd robot_cfg',
      'cargo add serde --features derive',
      'cargo add serde_json',
      'cargo test',
    ],
    architectureTree: `robot_cfg/
├── Cargo.toml
├── fixtures/
│   ├── valid.json
│   ├── typo_key.json
│   └── bad_bounds.json
└── src/
    └── lib.rs       # RobotCfg, SensorCfg, load_and_validate()`,
    implementationSteps: [
      {
        phase: 'Define strict schema structs',
        detail: 'Annotate `RobotCfg` and nested structs with `#[derive(Debug, Deserialize)]` and `#[serde(deny_unknown_fields)]`. Add `wheelbase_m: f64`, `max_vel_mps: f64`, `lidar_port: String`, and `watchdog_ms: u64`.',
      },
      {
        phase: 'Write post-parse semantic validator',
        detail: 'Implement `validate(&self) -> Result<(), String>`: require `0.1 <= wheelbase_m <= 5.0`, `0.05 <= max_vel_mps <= 10.0`, `50 <= watchdog_ms <= 2000`, non-empty `lidar_port`, and `.is_finite()` on all floats.',
      },
      {
        phase: 'Add fixture tests',
        detail: 'Test `valid.json` passes, `typo_key.json` (`max_vel_ms` typo) fails deserialization, missing required fields fail, and `bad_bounds.json` (`max_vel_mps: -2.0`) fails validation.',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test -- --nocapture',
    ],
    acceptanceCriteria: [
      'Unknown JSON keys fail hard instead of being silently ignored.',
      'Negative or zero `wheelbase_m`, `max_vel_mps`, or `watchdog_ms` fail validation.',
      'Missing fields produce error messages naming the exact field.',
    ],
    pitfalls: [
      'Omitting `#[serde(deny_unknown_fields)]` allows silent config typos like `max_vel` instead of `max_vel_mps`.',
      'JSON allows huge exponents (`1e400`) or negative speeds that deserialize as `f64` unless bounds are validated.',
    ],
  },
  'prj-rs-imu-queue': {
    objective: 'Build a lock-minimal, bounded multi-producer IMU ingestion queue using `crossbeam-channel` with atomic drop counting and graceful shutdown across sensor and fusion threads.',
    setupCommands: [
      'cargo new imu_queue --bin && cd imu_queue',
      'cargo add crossbeam-channel',
      'cargo test',
    ],
    architectureTree: `imu_queue/
├── Cargo.toml
└── src/
    ├── lib.rs       # ImuSample, ImuBus, dropped() counter
    └── main.rs      # 2 producers + 1 slow consumer backpressure test`,
    implementationSteps: [
      {
        phase: 'Define sample & bounded channel',
        detail: 'Create `#[derive(Clone, Copy, Debug)] pub struct ImuSample { pub ts_ns: u64, pub ax: f32, pub gz: f32 }`. Use `crossbeam_channel::bounded::<ImuSample>(64)` plus `Arc<AtomicU64>` for `dropped`.',
      },
      {
        phase: 'Non-blocking producer send',
        detail: 'Producers MUST call `tx.try_send(sample)` (never blocking `send()`). On `Err(TrySendError::Full(_))`, increment `dropped.fetch_add(1, Ordering::Relaxed)` so the real-time ISR/driver thread never stalls.',
      },
      {
        phase: 'Graceful shutdown contract',
        detail: 'Drop all producer `Sender` clones cleanly when stop flag flips. Consumer loops `while let Ok(sample) = rx.recv()` and exits deterministically with zero deadlocks.',
      },
      {
        phase: 'Test saturation & drain',
        detail: 'Push 200 samples with consumer paused on a capacity-64 channel; assert `dropped >= 136`, then drain and verify all retained samples are intact.',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test -- --nocapture',
      'cargo run --release',
    ],
    acceptanceCriteria: [
      'Unbounded memory growth is impossible even when consumer stalls.',
      'Exact accounting: `received + dropped == total_produced`.',
      'All worker threads join cleanly within 100 ms of shutdown.',
    ],
    pitfalls: [
      'Using `std::sync::mpsc::channel()` (unbounded) causes OOM crashes if the fusion loop freezes.',
      'Blocking producers with `tx.send()` propagates consumer hiccups straight into hardware reads.',
      'Keeping an unused `Sender` clone in `main()` hangs `rx.recv()` forever.',
    ],
  },
  'prj-rs-tokio-srv': {
    objective: 'Build an async TCP telemetry server with `tokio` broadcasting JSON robot pose updates at 20 Hz, skipping missed ticks, supporting multiple clients, and shutting down cleanly on Ctrl+C.',
    setupCommands: [
      'cargo new tcp_telemetry --bin && cd tcp_telemetry',
      'cargo add tokio --features full',
      'cargo add serde --features derive',
      'cargo add serde_json tracing tracing-subscriber',
      'cargo test',
    ],
    architectureTree: `tcp_telemetry/
├── Cargo.toml
└── src/
    ├── lib.rs       # PosePacket, encode_line()
    └── main.rs      # TcpListener, broadcast channel, select! shutdown`,
    implementationSteps: [
      {
        phase: 'Define broadcast telemetry loop',
        detail: 'Use `tokio::sync::broadcast::channel::<String>(32)` and a 50 ms `tokio::time::interval` with `set_missed_tick_behavior(MissedTickBehavior::Skip)` so stalled ticks do not fire catch-up bursts.',
      },
      {
        phase: 'Spawn per-client writer tasks',
        detail: 'For each `TcpListener::accept()`, subscribe to the broadcast channel and write newline-delimited JSON. On `RecvError::Lagged(n)`, log a warning via `tracing::warn!` and continue instead of disconnecting.',
      },
      {
        phase: 'Race I/O against Ctrl+C',
        detail: 'Wrap the accept loop in `tokio::select! { res = listener.accept() => ..., _ = tokio::signal::ctrl_c() => break }`. Notify tasks cleanly via `watch` or `CancellationToken`.',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test',
      'cargo run --quiet & sleep 0.5 && timeout 1 nc 127.0.0.1 9100 | head -n 5',
    ],
    acceptanceCriteria: [
      'Streams valid NDJSON lines at ~20 Hz to concurrent TCP clients.',
      'A slow/frozen client never delays updates to healthy clients.',
      'Cleanly exits on `Ctrl+C` without dangling sockets.',
    ],
    pitfalls: [
      'Calling `std::thread::sleep` inside an `async fn` blocks the Tokio worker pool.',
      'Holding a `MutexGuard` across `.await` breaks `Send` or deadlocks tasks.',
      'Leaving default `MissedTickBehavior::Burst` floods clients after a CPU spike.',
    ],
  },
  'prj-rs-kalman1d': {
    objective: 'Implement a scalar 1D Kalman filter smoothing noisy LiDAR/ultrasonic range measurements with finite-input guards, tunable process/measurement noise (`q`, `r`), and quantitative variance-reduction tests.',
    setupCommands: [
      'cargo new kalman1d --lib && cd kalman1d',
      'cargo test',
    ],
    architectureTree: `kalman1d/
├── Cargo.toml
└── src/
    └── lib.rs       # Kalman1d, predict(), update(), deterministic noise tests`,
    implementationSteps: [
      {
        phase: 'Validate noise parameters',
        detail: 'In `Kalman1d::new(x0, p0, q, r)`, require `p0 >= 0.0`, `q >= 0.0`, `r > 0.0`, and all finite. Division by `p + r == 0.0` becomes mathematically impossible.',
      },
      {
        phase: 'Separate `predict` and `update`',
        detail: 'Implement `predict(&mut self)` (`p += q`) and `update(&mut self, z: f64) -> Option<f64>` (ignore `!z.is_finite()`, compute gain `k = p / (p + r)`, update `x` and `p *= 1.0 - k`).',
      },
      {
        phase: 'Prove variance reduction',
        detail: 'Generate 200 deterministic pseudo-random noisy samples around `true_dist = 2.0 m` (e.g. LCG PRNG, zero extra deps). Assert filtered output variance is `< 0.25x` raw measurement variance after warmup.',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test -- --nocapture',
    ],
    acceptanceCriteria: [
      'Filtered variance is at least 4x lower than raw sensor variance on stationary target.',
      'Injecting `f64::NAN` leaves state `(x, p)` unchanged.',
      'Zero division panic is impossible because `r > 0.0` is enforced at construction.',
    ],
    pitfalls: [
      'Setting `r = 0.0` causes division by zero or instant overfitting to raw noise.',
      'Setting `q = 0.0` makes the filter eventually ignore real robot movement as `k -> 0`.',
    ],
  },
  'prj-rs-fsm': {
    objective: 'Model an exhaustive mission state machine (`Idle -> Navigating -> Docking -> Charging -> Fault`) using Rust enums and `match` so illegal transitions are impossible and every `(State, Event)` pair is tested.',
    setupCommands: [
      'cargo new mission_fsm --lib && cd mission_fsm',
      'cargo test',
    ],
    architectureTree: `mission_fsm/
├── Cargo.toml
└── src/
    └── lib.rs       # State, Event, TransitionError, step(), full matrix tests`,
    implementationSteps: [
      {
        phase: 'Enumerate states and events',
        detail: 'Define `#[derive(Debug, Clone, Copy, PartialEq, Eq)]` for `State` (`Idle`, `Navigating`, `Docking`, `Charging`, `Fault`) and `Event` (`StartNav`, `BatteryLow`, `Docked`, `Charged`, `ObstacleFault`, `Reset`).',
      },
      {
        phase: 'Encode exhaustive transition table',
        detail: 'Write `pub fn transition(state: State, event: Event) -> Result<State, TransitionError>`. Match `(state, event)` without wildcard `_ =>` so adding a new state or event triggers a compiler error until handled.',
      },
      {
        phase: 'Enforce safety latch on `Fault`',
        detail: 'From `Fault`, ONLY `Event::Reset` returns `Ok(State::Idle)`. Any other event MUST return `Err(TransitionError::Illegal { state, event })`.',
      },
      {
        phase: 'Test full Cartesian product',
        detail: 'Loop over all `5 x 6 = 30` `(State, Event)` pairs in a unit test and assert exact allowed vs rejected outcomes.',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test -- --nocapture',
    ],
    acceptanceCriteria: [
      'No wildcard `_` arm inside `transition()`.',
      'Cannot jump from `Fault` to `Navigating` or `Idle -> Charging` directly.',
      '100% of `(State, Event)` combinations covered by unit tests.',
    ],
    pitfalls: [
      'Adding a catch-all `_ => Ok(state)` silently hides unexpected transitions during robot faults.',
      'Allowing `StartNav` while `Fault` bypasses operator acknowledgment.',
    ],
  },
  'prj-rs-nalg-pose': {
    objective: 'Build a 2D differential-drive odometry integrator on top of `nalgebra::Isometry2<f64>` that composes body-frame motion deltas `(ds, dtheta)` accurately and verifies closed-loop closure error.',
    setupCommands: [
      'cargo new nalg_odom --lib && cd nalg_odom',
      'cargo add nalgebra',
      'cargo test',
    ],
    architectureTree: `nalg_odom/
├── Cargo.toml
└── src/
    └── lib.rs       # OdomTracker, integrate(), wrap_angle(), square-path test`,
    implementationSteps: [
      {
        phase: 'Compose rigid-body transforms right-side',
        detail: 'Use `pose * Isometry2::new(Vector2::new(ds, 0.0), dtheta)`. Right multiplication applies local body-frame displacement before transforming into world frame.',
      },
      {
        phase: 'Handle curved arc midpoint integration',
        detail: 'For non-zero `dtheta`, add optional arc integration `(dx = ds * cos(dtheta/2), dy = ds * sin(dtheta/2))` and compare accuracy against naive Euler step.',
      },
      {
        phase: 'Guard non-finite encoder deltas',
        detail: 'Return `Err("non-finite delta")` if `!ds.is_finite() || !dtheta.is_finite()` so a glitchy wheel tick never poisons pose permanently.',
      },
      {
        phase: 'Run closed 4-sided square test',
        detail: 'Drive 1.0 m forward + 90° left turn four times. Assert final position norm `< 1e-12 m` and heading angle wrapped within `[-π, π]` is `< 1e-12 rad`.',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test -- --nocapture',
    ],
    acceptanceCriteria: [
      '4x `(1.0m, +π/2)` returns to `(0.0, 0.0, 0.0)` within `1e-12` tolerance.',
      'Heading stays strictly inside `[-π, π]` across multiple full revolutions.',
    ],
    pitfalls: [
      'Left-multiplying (`delta * pose`) moves in the global frame instead of the robot body frame.',
      'Forgetting `nalgebra::UnitComplex` angle wrapping leads to diverging radians after long runs.',
    ],
  },
};
