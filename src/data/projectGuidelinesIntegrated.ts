import type { ProjectGuideline } from './projectGuidelines';

export const INTEGRATED_PROJECT_GUIDELINES: Record<string, ProjectGuideline> = {
  'prj-int-watchdog': {
    objective: 'Build a monotonic Rust + ROS 2 safety watchdog that timestamps every `/scan` via `std::time::Instant`, runs at 20 Hz, and forces zero `/cmd_vel` output whenever data ages beyond 250 ms.',
    setupCommands: [
      'cargo new safety_watchdog --lib && cd safety_watchdog',
      'cargo test',
    ],
    architectureTree: `safety_watchdog/
├── Cargo.toml
├── src/
│   ├── lib.rs           # pure Watchdog struct (injectable clock/Instant)
│   └── bin/node.rs      # rclrs / r2r topic adapter publishing /cmd_vel
└── tests/
    └── estop.rs         # deterministic stale/fresh state transitions`,
    implementationSteps: [
      {
        phase: 'Isolate pure watchdog core',
        detail: 'Write `pub struct Watchdog { timeout: Duration, last_seen: Option<Instant> }` with `feed(now)` and `is_tripped(now) -> bool`. Starting state (`None`) MUST return `true` (fail-closed e-stop until first healthy scan arrives).',
      },
      {
        phase: 'Use monotonic clock exclusively',
        detail: 'Never call `SystemTime::now()` for timeout math. Use `std::time::Instant` so NTP jumps cannot mask a dead LiDAR node.',
      },
      {
        phase: 'Publish fail-safe zero Twist',
        detail: 'At 20 Hz (50 ms timer), if `is_tripped(now)` is true, publish `Twist { linear: 0, angular: 0 }` with `RELIABLE` QoS and latch a `WARN` log once per trip transition (avoid log spam).',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test -- --nocapture',
    ],
    acceptanceCriteria: [
      'Boots fail-closed (commands zero velocity before first scan arrives).',
      'Trips strictly within `250 ms` to `300 ms` after `/scan` pauses.',
      'Recovers cleanly when fresh `/scan` stream resumes.',
    ],
    pitfalls: [
      'Initializing `last_seen = Instant::now()` at startup grants a dangerous 250 ms blind window before any sensor connects.',
      'Logging `error!` on every 20 Hz tick fills disk storage quickly during a fault.',
    ],
  },
  'prj-int-vel-gate': {
    objective: 'Build an IEEE-754 velocity sanitizer sitting between Nav2 and motor drivers that zeroes `NaN`/`Inf`, clamps linear/angular speeds, limits acceleration slew rate, and emits structured clamp logs.',
    setupCommands: [
      'cargo new vel_gate --lib && cd vel_gate',
      'cargo add tracing',
      'cargo test',
    ],
    architectureTree: `vel_gate/
├── Cargo.toml
└── src/
    └── lib.rs           # Limits, sanitize_scalar(), sanitize_twist(), slew clamp`,
    implementationSteps: [
      {
        phase: 'Sanitize non-finite values first',
        detail: 'Write `if !v.is_finite() { return (0.0, true); }` BEFORE calling `.clamp()`. Note that `f64::NAN.clamp(-1.0, 1.0)` returns `NaN` in Rust, NOT a safe bound!',
      },
      {
        phase: 'Apply symmetric limits & slew rate',
        detail: 'Clamp `linear.x` to `[-max_lin, max_lin]` and `angular.z` to `[-max_ang, max_ang]`. Optional slew limiter caps `|dv / dt| <= max_accel` to prevent wheel slip.',
      },
      {
        phase: 'Test adversarial inputs',
        detail: 'Assert `NaN`, `+INFINITY`, `-INFINITY`, `-99.0`, and `12.5` produce safe bounded finite outputs and set `was_clamped = true`.',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test -- --nocapture',
    ],
    acceptanceCriteria: [
      '`NaN` input NEVER passes through as `NaN` (outputs `0.0`).',
      'Every out-of-range command triggers `was_clamped` flag and emits `tracing::warn!`.',
      'Zero heap allocations on the hot command path.',
    ],
    pitfalls: [
      'Relying on `val.clamp(-limit, limit)` alone passes `NaN` straight to the motor controller.',
      'Checking only `linear.x` while letting `angular.z = 50 rad/s` spin the robot violently.',
    ],
  },
  'prj-int-lidar-filter': {
    objective: 'Implement a zero-allocation `LaserScan` front-sector obstacle detector over `&[f32]` slices classifying `Clear`, `Caution (< 0.6 m)`, and `EStop (< 0.3 m)` with benchmarked performance on 1,080 beams.',
    setupCommands: [
      'cargo new lidar_filter --lib && cd lidar_filter',
      'cargo test --release',
    ],
    architectureTree: `lidar_filter/
├── Cargo.toml
└── src/
    └── lib.rs           # Zone enum, front_sector_min(), classify(), bench test`,
    implementationSteps: [
      {
        phase: 'Slice front sector without copying',
        detail: 'Compute `(start, end)` indices from `angle_min`, `angle_increment`, and `±half_fov_rad`, clamped safely to `0..ranges.len()`. Operate strictly on `&ranges[start..end]`.',
      },
      {
        phase: 'Filter hardware sentinel readings',
        detail: 'Reject `!r.is_finite()`, `r <= 0.0`, `r < range_min`, and `r > range_max` so missed laser returns (`inf`/`0.0`) do not cause phantom e-stops or blind spots.',
      },
      {
        phase: 'Classify safety zone',
        detail: 'Return `Zone::EStop` if `min < 0.30`, `Zone::Caution` if `min < 0.60`, `Zone::NoData` if zero valid beams exist (fail-safe slow/stop), else `Zone::Clear`.',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test --release -- --nocapture',
    ],
    acceptanceCriteria: [
      'Zero `Vec` allocations inside `front_sector_min()`.',
      'All-`NaN` or empty scan slice returns `Zone::NoData` (never silently `Clear`).',
      'Processes 1,080 beams in `< 50 µs` under `--release`.',
    ],
    pitfalls: [
      'Treating `None` (all beams invalid/occluded) as `Clear` drives blindly into black/glass obstacles.',
      'Assuming `angle_min == -π` instead of reading `angle_min` and `angle_increment` dynamically.',
    ],
  },
  'prj-int-serial-bridge': {
    objective: 'Build a CRC-validated binary framing protocol crate (`robot_proto`) connecting an STM32 motor MCU over UART to ROS 2 velocity commands and encoder/battery topics.',
    setupCommands: [
      'cargo new --lib robot_proto && cd robot_proto',
      'cargo test',
    ],
    architectureTree: `robot_bridge/
├── Cargo.toml           # workspace
├── robot_proto/
│   └── src/lib.rs       # SYNC byte, FrameEncoder, FrameDecoder, CRC8
└── robot_uart/
    └── src/main.rs      # serialport reader loop -> ROS 2 topics`,
    implementationSteps: [
      {
        phase: 'Design binary wire format',
        detail: 'Frame packets as `[0xAA, 0x55, msg_type, len, payload[..len], crc8]`. Use explicit little-endian encoding (`to_le_bytes` / `from_le_bytes`) so ARM STM32 and x86 host agree.',
      },
      {
        phase: 'Build streaming resync decoder',
        detail: 'Feed arbitrary 1-byte or chunked reads into `FrameDecoder::push(byte)`. Drop bytes until sync `0xAA 0x55` matches; discard frames failing CRC-8 without losing subsequent valid packets.',
      },
      {
        phase: 'Isolate hardware I/O in `robot_uart`',
        detail: 'Test framing, bit-flips, truncation, and split reads 100% deterministically in `robot_proto` before plugging in real serial hardware.',
      },
    ],
    verificationCommands: [
      'cargo clippy --workspace --all-targets -- -D warnings',
      'cargo test --workspace',
    ],
    acceptanceCriteria: [
      'Single-byte corrupted frame increments `crc_errors` and resyncs cleanly on the next packet.',
      'Handles fragmented reads arriving 1 byte at a time identically to full-frame reads.',
      'Rejects oversized `len` fields (> `MAX_PAYLOAD`) before buffering.',
    ],
    pitfalls: [
      'Calling `read()` once and assuming it returns one complete frame breaks immediately on real UART drivers.',
      'Casting raw structs via `transmute` introduces alignment UB and endian bugs.',
    ],
  },
  'prj-int-ws-dash': {
    objective: 'Build a decoupled Rust telemetry relay bridging ROS 2 `/odom` and `/battery_state` callbacks across a bounded channel to WebSocket clients at 10 Hz so slow browsers never stall DDS.',
    setupCommands: [
      'cargo new ws_relay --bin && cd ws_relay',
      'cargo add tokio --features full',
      'cargo add serde --features derive',
      'cargo add serde_json tracing tracing-subscriber',
    ],
    architectureTree: `ws_relay/
├── Cargo.toml
└── src/
    ├── schema.rs        # TelemetrySnapshot JSON contract
    ├── bridge.rs        # bounded(16) try_send adapter
    └── main.rs          # 10 Hz broadcast loop + WS server`,
    implementationSteps: [
      {
        phase: 'Decouple DDS callbacks from network I/O',
        detail: 'Push latest pose/battery into a `watch` or `bounded(16)` channel using `try_send`. DDS callbacks never await network sockets.',
      },
      {
        phase: 'Throttle client output to 10 Hz',
        detail: 'Tick a `tokio::time::interval(Duration::from_millis(100))` with `MissedTickBehavior::Skip`, serialize compact JSON once, and fan out to connected clients.',
      },
      {
        phase: 'Track disconnects & slow consumers',
        detail: 'Log client connect/disconnect and lagged drops via `tracing`, freeing dead client tasks immediately.',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test',
    ],
    acceptanceCriteria: [
      'Zero backpressure from disconnected or paused browser tabs onto ROS 2 callbacks.',
      'Output cadence stays capped at `<= 10 Hz` even if `/odom` publishes at `100 Hz`.',
      'JSON payloads omit `NaN`/`null` numeric crashes.',
    ],
    pitfalls: [
      'Forwarding raw 100 Hz LiDAR scans directly to browsers saturates Wi-Fi and crashes tab rendering.',
      'Awaiting WebSocket send directly inside the ROS 2 subscription callback stalls the entire executor.',
    ],
  },
  'prj-int-odom-crate': {
    objective: 'Structure a reusable Rust workspace sharing one tested `robot_core` differential-drive kinematics crate across CLI tools, unit tests, and the ROS 2 node binary.',
    setupCommands: [
      'mkdir diffdrive_ws && cd diffdrive_ws',
      'cargo new --lib robot_core && cargo new --bin robot_cli',
      'cargo test --workspace',
    ],
    architectureTree: `diffdrive_ws/
├── Cargo.toml           # [workspace] members = ["robot_core", "robot_cli"]
├── robot_core/
│   └── src/lib.rs       # forward(), inverse(), KinematicsParams
└── robot_cli/
    └── src/main.rs      # imports robot_core via path dependency`,
    implementationSteps: [
      {
        phase: 'Implement inverse & forward kinematics',
        detail: 'Inverse: `vl = v - w * track_w / 2`, `vr = v + w * track_w / 2`. Forward: `v = (vr + vl) / 2`, `w = (vr - vl) / track_w`. Guard `track_w > 0.0` in `KinematicsParams::new()`.',
      },
      {
        phase: 'Add wheel saturation scaling',
        detail: 'If either wheel exceeds `max_wheel_vel`, scale BOTH `vl` and `vr` proportionally by the same factor so robot curvature `v/w` is preserved instead of drifting.',
      },
      {
        phase: 'Verify round-trip invariants',
        detail: 'Test 100 `(v, w)` pairs through `forward(inverse(v, w))` asserting residuals `< 1e-12`.',
      },
    ],
    verificationCommands: [
      'cargo clippy --workspace --all-targets -- -D warnings',
      'cargo test --workspace -- --nocapture',
    ],
    acceptanceCriteria: [
      'Round-trip `(v, w) -> (vl, vr) -> (v, w)` matches within `1e-12`.',
      'Proportional saturation preserves turn radius.',
      '`robot_core` contains zero ROS 2 imports so it tests natively anywhere.',
    ],
    pitfalls: [
      'Clamping `vl` and `vr` independently distorts the requested turn curvature during fast maneuvers.',
      'Duplicating kinematics formulas in Python and Rust causes silent drift between sim and hardware.',
    ],
  },
  'prj-int-bag-audit': {
    objective: 'Build a CLI auditor scanning exported `rosbag2` JSONL/CSV logs for topic jitter (`p50`/`p95`/`max dt_ms`), dropped frames > 2x nominal period, `NaN` values, and battery voltage sag.',
    setupCommands: [
      'cargo new bag_audit --bin && cd bag_audit',
      'cargo add serde --features derive',
      'cargo add serde_json',
      'cargo test',
    ],
    architectureTree: `bag_audit/
├── Cargo.toml
├── fixtures/
│   └── sample.jsonl
└── src/
    ├── lib.rs           # Sample, TopicStats, audit_reader()
    └── main.rs          # CLI summary table sorted by worst jitter`,
    implementationSteps: [
      {
        phase: 'Stream lines with bounded memory',
        detail: 'Read JSONL via `BufReader::lines()`. Deserialize into a typed struct rejecting missing timestamps and counting corrupt JSON lines explicitly.',
      },
      {
        phase: 'Compute exact latency percentiles',
        detail: 'Track per-topic `dt_ms = ts - prev_ts`, flag gaps exceeding `2 * expected_period_ms`, sort durations, and report `p50`, `p95`, and `max`.',
      },
      {
        phase: 'Exit non-zero on hard anomalies',
        detail: 'Return exit code `1` when any `NaN` field, backward timestamp, or critical topic dropout is detected so CI pipelines catch regressions automatically.',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test',
      'cargo run --quiet -- fixtures/sample.jsonl',
    ],
    acceptanceCriteria: [
      'Detects injected 300 ms gap on a 10 Hz topic and flags exact line number.',
      'Prints sorted summary table showing `topic | count | p50 | p95 | max | drops`.',
      'Exits `0` on clean run and `1` on anomalous run.',
    ],
    pitfalls: [
      'Computing average `dt` hides dangerous single-frame stalls — always report `p95` and `max`.',
      'Loading multi-GB exports entirely into a `String` causes unnecessary OOM failures.',
    ],
  },
  'prj-int-qos-guard': {
    objective: 'Author a CI preflight CLI parsing robot YAML topic contracts and rejecting incompatible DDS Reliability/Durability RxO pairings before launch.',
    setupCommands: [
      'cargo new qos_guard --bin && cd qos_guard',
      'cargo add serde --features derive',
      'cargo add serde_yaml',
      'cargo test',
    ],
    architectureTree: `qos_guard/
├── Cargo.toml
├── fixtures/
│   ├── ok.yaml
│   └── bad_qos.yaml
└── src/
    ├── lib.rs           # QosProfile, check_rxo(), audit_manifest()
    └── main.rs          # exits 0 (clean) or 1 (mismatch report)`,
    implementationSteps: [
      {
        phase: 'Encode exact DDS RxO truth table',
        detail: 'Reliability fails ONLY when `pub == BestEffort && sub == Reliable`. Durability fails ONLY when `pub == Volatile && sub == TransientLocal`.',
      },
      {
        phase: 'Group endpoints by topic name',
        detail: 'Check every `(publisher, subscriber)` pair sharing a topic name AND warn if message types disagree across nodes.',
      },
      {
        phase: 'Test full combination matrix',
        detail: 'Unit-test all 4 Reliability pairs, all 4 Durability pairs, and multi-subscriber fanout fixtures.',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test',
      'cargo run --quiet -- fixtures/bad_qos.yaml',
    ],
    acceptanceCriteria: [
      'Passes `RELIABLE -> BEST_EFFORT` and `TRANSIENT_LOCAL -> VOLATILE`.',
      'Fails `BEST_EFFORT -> RELIABLE` and `VOLATILE -> TRANSIENT_LOCAL` with exact topic + node names.',
      'Returns exit code `1` on any mismatch.',
    ],
    pitfalls: [
      'Incorrectly requiring exact string equality rejects valid downward-compatible RxO pairings.',
      'Checking only the first subscriber misses a third late-joining node requesting `TRANSIENT_LOCAL`.',
    ],
  },
  'prj-int-tf-verify': {
    objective: 'Build a `nalgebra`-backed TF2 transform-chain verifier that detects parent cycles, composes `map -> odom -> base_link -> laser_link`, and fails when residual error exceeds `1e-3 m`.',
    setupCommands: [
      'cargo new tf_verify --lib && cd tf_verify',
      'cargo add nalgebra',
      'cargo test',
    ],
    architectureTree: `tf_verify/
├── Cargo.toml
└── src/
    └── lib.rs           # Edge, resolve_world_pose(), cycle detection, residual check`,
    implementationSteps: [
      {
        phase: 'Detect cycles & missing roots',
        detail: 'Walk parent pointers while maintaining a `HashSet<&str>` of visited frames. Return `Err(TfError::Cycle)` on repeat or `Err(TfError::MissingParent)` if chain terminates unexpectedly.',
      },
      {
        phase: 'Compose chain in exact root-to-leaf order',
        detail: 'Multiply `T_map_odom * T_odom_base * T_base_laser` so sensor coordinates map accurately into `map` world frame.',
      },
      {
        phase: 'Verify against ground-truth fixtures',
        detail: 'Compute Euclidean distance `||(x, y) - truth||` and wrapped yaw difference; assert failure if residual `> 1e-3 m`.',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test -- --nocapture',
    ],
    acceptanceCriteria: [
      'Catches 2-node (`a -> b -> a`) and 3-node cycles immediately without stack overflow.',
      'Composes rotated multi-hop transforms within `< 1e-9 m` precision.',
      'Reports failing link name and exact residual on mismatch.',
    ],
    pitfalls: [
      'Recursive traversal without a visited set overflows the stack on corrupted TF graphs.',
      'Reversing multiplication order produces subtly wrong positions whenever yaw != 0.',
    ],
  },
  'prj-int-battery-fsm': {
    objective: 'Implement a hysteresis-guarded auto-docking battery supervisor that filters transient motor-load voltage sags, requests dock return at `<= 20%`, and resumes mission only at `>= 80%`.',
    setupCommands: [
      'cargo new battery_sup --lib && cd battery_sup',
      'cargo test',
    ],
    architectureTree: `battery_sup/
├── Cargo.toml
└── src/
    └── lib.rs           # BatterySupervisor, moving average filter, hysteresis FSM`,
    implementationSteps: [
      {
        phase: 'Smooth transient voltage sag',
        detail: 'Maintain a fixed-size moving average window (e.g. last 8 valid finite percentage samples inside `[0.0, 100.0]`) so sudden acceleration dips do not trigger false dock trips.',
      },
      {
        phase: 'Apply strict dual-threshold hysteresis',
        detail: 'Transition `Mission -> ReturnToDock` when smoothed charge `<= 20.0%`. Transition `Charging -> Mission` ONLY when smoothed charge `>= 80.0%`.',
      },
      {
        phase: 'Simulate noisy discharge & recharge',
        detail: 'Feed a 200-tick curve fluctuating around `20%` (`19..22%`) and verify state flips exactly ONCE (zero chatter).',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test -- --nocapture',
    ],
    acceptanceCriteria: [
      'Zero oscillation around the 20% or 80% thresholds under ±3% sensor noise.',
      'Rejects impossible values (`-5%`, `140%`, `NaN`).',
      'Never commands mission resume directly while voltage is falling.',
    ],
    pitfalls: [
      'Using a single threshold (`<= 20% dock, > 20% resume`) causes endless dock-undock thrashing.',
      'Not filtering motor acceleration sag aborts heavy turns prematurely.',
    ],
  },
  'prj-int-zenoh-gw': {
    objective: 'Build a multi-robot fleet telemetry gateway tracking per-`robot_id` heartbeats with `Instant` timestamps, flagging robots offline after 2.0 s silence, and emitting structured state-change logs.',
    setupCommands: [
      'cargo new fleet_gw --bin && cd fleet_gw',
      'cargo add tokio --features full',
      'cargo add serde --features derive',
      'cargo add serde_json tracing tracing-subscriber',
      'cargo test',
    ],
    architectureTree: `fleet_gw/
├── Cargo.toml
└── src/
    ├── lib.rs           # FleetRegistry, RobotStatus, tick(now)
    └── main.rs          # simulated 3-robot ingest + timeout sweep`,
    implementationSteps: [
      {
        phase: 'Namespace fleet registry cleanly',
        detail: 'Store `HashMap<String, RobotEntry>` keyed strictly by validated `robot_id`. Ignore empty IDs and cap max registry entries to prevent unbounded memory growth.',
      },
      {
        phase: 'Sweep liveness monotonically',
        detail: 'On every 250 ms tick, compare `now.duration_since(entry.last_seen) > Duration::from_secs(2)`. Emit `tracing::warn!` strictly on `Online -> Offline` edge transitions.',
      },
      {
        phase: 'Expose snapshot JSON API',
        detail: 'Return a sorted list of robot health statuses (`robot_id`, `status`, `age_ms`) so dashboards render deterministically.',
      },
    ],
    verificationCommands: [
      'cargo clippy --all-targets -- -D warnings',
      'cargo test -- --nocapture',
    ],
    acceptanceCriteria: [
      'Pausing `amr-02` marks strictly `amr-02` offline after 2.0 s while `amr-01` and `amr-03` stay online.',
      'Resuming heartbeats transitions `amr-02` back to `Online` and logs recovery.',
      'Output ordering is deterministic across runs.',
    ],
    pitfalls: [
      'Iterating raw `HashMap` emits shuffled robot lists on every dashboard frame.',
      'Logging offline status on every 250 ms sweep floods logs instead of logging edge transitions only.',
    ],
  },
  'prj-int-amr-capstone': {
    objective: 'Integrate every core subsystem into one production-grade workspace combining `robot_core` (kinematics/PID/safety), `robot_proto` (CRC framing), `robot_ros_node` (`rclrs` adapter), and launch/QoS preflight verification.',
    setupCommands: [
      'mkdir -p amr_capstone/{robot_core,robot_proto,robot_ros_node,bringup}',
      'cargo test --workspace',
      'cargo clippy --workspace --all-targets -- -D warnings',
    ],
    architectureTree: `amr_capstone/
├── Cargo.toml           # workspace root
├── robot_core/          # no_std kinematics, anti-windup PID, vel_gate, watchdog
├── robot_proto/         # CRC8 binary framing & resync decoder
├── robot_ros_node/      # rclrs adapter: /scan, /odom, /cmd_vel_safe
└── bringup/
    ├── params.yaml      # validated QoS, limits, EKF masks
    └── robot.launch.py  # single TF2 owner + use_sim_time`,
    implementationSteps: [
      {
        phase: 'Wire pure core with zero ROS dependencies',
        detail: 'Keep PID, velocity sanitizer, LaserScan zone filter, and watchdog 100% pure Rust inside `robot_core` so every safety invariant runs natively under `cargo test` in milliseconds.',
      },
      {
        phase: 'Connect thin ROS 2 adapter node',
        detail: 'Inside `robot_ros_node`, subscribe `/scan` (`BEST_EFFORT`) and `/cmd_vel`, run `vel_gate` + `watchdog` + `lidar_filter` on every command, and publish `/cmd_vel_safe` to hardware.',
      },
      {
        phase: 'Run full preflight gate',
        detail: 'Verify `cargo clippy -- -D warnings`, all unit tests, QoS RxO preflight checker, and single-owner REP-105 TF2 tree (`map -> odom -> base_link -> laser_link`).',
      },
      {
        phase: 'Inject live fault & confirm fail-safe stop',
        detail: 'Pause `/scan`, inject `NaN` on `/cmd_vel`, and flip a CRC byte in `robot_proto`. Confirm robot commands zero velocity cleanly with zero panics or dropped diagnostics.',
      },
    ],
    verificationCommands: [
      'cargo clippy --workspace --all-targets -- -D warnings',
      'cargo test --workspace -- --nocapture',
      'ros2 topic info /scan --verbose',
      'ros2 run tf2_tools view_frames',
    ],
    acceptanceCriteria: [
      'Workspace compiles cleanly with zero warnings and 100% passing unit + integration tests.',
      'Stale `/scan` (> 250 ms) OR `NaN` `/cmd_vel` OR obstacle `< 0.30 m` forces zero `/cmd_vel_safe`.',
      'Zero duplicate TF2 parents and zero QoS RxO mismatches across the entire graph.',
      'Corrupt UART frames are rejected cleanly without corrupting odometry.',
    ],
    pitfalls: [
      'Coupling business/safety math tightly inside ROS 2 callbacks prevents fast deterministic CI testing.',
      'Skipping fault-injection testing hides silent `NaN` passthrough or deadlocked executors until real hardware crashes.',
    ],
  },
};
