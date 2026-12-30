import type { TrackId } from '../types/learning';

export interface CheatSheetSection {
  id: string;
  track: TrackId;
  title: string;
  summary: string;
  code: string;
  language: 'rust' | 'bash' | 'yaml';
}

export interface FlashcardItem {
  id: string;
  track: TrackId;
  category: string;
  front: string;
  syntax: string;
  back: string;
  useCase: string;
}

export const CHEAT_SHEETS: CheatSheetSection[] = [
  {
    id: 'cs-rust-own',
    track: 'rust',
    title: 'Ownership, Borrowing & Slices',
    summary: 'Core memory invariants checked statically at compile time.',
    language: 'rust',
    code: `let s = String::from("lidar");
let len = s.len();           // immutable borrow
let moved = s;               // ownership moves; s is invalid
let view: &str = &moved;     // borrowed string slice (zero copy)
let slice: &[f32] = &buf;    // prefer &[T] over &Vec<T>`,
  },
  {
    id: 'cs-rust-err',
    track: 'rust',
    title: 'Option, Result & Error Propagation',
    summary: 'Explicit failure handling with zero hidden exceptions.',
    language: 'rust',
    code: `fn parse_hz(raw: &str) -> Result<u32, std::num::ParseIntError> {
    let hz = raw.trim().parse::<u32>()?; // propagates Err
    Ok(hz)
}
let safe = opt.unwrap_or(0);             // never panics
let bounded = v.clamp(-1.0, 1.0);`,
  },
  {
    id: 'cs-rust-libs',
    track: 'rust',
    title: 'Production Robotics Crates',
    summary: 'High-signal Rust libraries for real-world robot software.',
    language: 'rust',
    code: `// Cargo.toml quick map:
// serde / serde_json  -> strict typed config & telemetry
// tokio               -> async I/O loops, timers, select!
// nalgebra            -> Isometry3, UnitQuaternion, matrices
// crossbeam-channel   -> bounded lock-free sensor queues
// tracing             -> structured logs filtered by RUST_LOG
// thiserror / anyhow  -> library enums & app error context`,
  },
  {
    id: 'cs-cargo',
    track: 'rust',
    title: 'Cargo Verification Commands',
    summary: 'Standard CI and local debugging workflow.',
    language: 'bash',
    code: `cargo check                       # fast type/borrow check
cargo fmt --all -- --check        # verify formatting
cargo clippy --all-targets -- -D warnings
cargo test --workspace            # run all unit tests
cargo miri test                   # check unsafe UB`,
  },
  {
    id: 'cs-ros2-cli',
    track: 'ros2',
    title: 'ROS 2 Essential Debugging CLI',
    summary: 'Fast commands for Humble, Iron, and Jazzy.',
    language: 'bash',
    code: `export ROS_DOMAIN_ID=42
ros2 node list
ros2 topic info /scan --verbose   # check QoS RxO match
ros2 topic hz /scan               # verify sensor cadence
ros2 run tf2_tools view_frames    # inspect TF2 tree
ros2 doctor --report              # audit DDS & network`,
  },
  {
    id: 'cs-ros2-bag',
    track: 'ros2',
    title: 'rosbag2 & Lifecycle Commands',
    summary: 'Deterministic recording, replay, and managed bringup.',
    language: 'bash',
    code: `ros2 bag record -s mcap -o test_run /scan /odom /tf /tf_static
ros2 bag play test_run --clock
ros2 lifecycle set /lidar_driver configure
ros2 lifecycle set /lidar_driver activate`,
  },
  {
    id: 'cs-ros2-qos',
    track: 'ros2',
    title: 'DDS QoS RxO Compatibility Matrix',
    summary: 'Offered (Publisher) must meet or exceed Requested (Subscriber).',
    language: 'yaml',
    code: `# RELIABLE pub       -> RELIABLE sub       (OK)
# RELIABLE pub       -> BEST_EFFORT sub    (OK)
# BEST_EFFORT pub    -> RELIABLE sub       (DROP - mismatch)
# TRANSIENT_LOCAL    -> VOLATILE sub       (OK)
# VOLATILE pub       -> TRANSIENT_LOCAL    (DROP - mismatch)`,
  },
  {
    id: 'cs-int-safety',
    track: 'integrated',
    title: 'Rust + ROS 2 Safety Gate Pattern',
    summary: 'Monotonic watchdog + IEEE-754 bounds check before actuation.',
    language: 'rust',
    code: `pub fn gate_cmd(vx: f64, age_ms: u128, max_v: f64) -> f64 {
    if age_ms > 250 || !vx.is_finite() {
        return 0.0;
    }
    vx.clamp(-max_v.abs(), max_v.abs())
}`,
  },
];

export const FLASHCARDS: FlashcardItem[] = [
  {
    id: 'fc-1',
    track: 'rust',
    category: 'Memory Model',
    front: 'Borrowing (&T vs &mut T)',
    syntax: 'fn inspect(scan: &[f32]) -> Option<f32>',
    back: 'Allows either many simultaneous immutable readers OR one exclusive mutable writer — never both at once.',
    useCase: 'Pass `&[f32]` laser scans to filters without cloning or allocating.',
  },
  {
    id: 'fc-2',
    track: 'rust',
    category: 'Error Handling',
    front: 'The `?` operator',
    syntax: 'let baud = raw.trim().parse::<u32>()?;',
    back: 'Unwraps `Ok(v)` or returns `Err(e)` early from the enclosing function (converting errors via `From`).',
    useCase: 'Parse serial configs cleanly without crashing robot bringup.',
  },
  {
    id: 'fc-3',
    track: 'rust',
    category: 'Safety',
    front: '`f64::is_finite()`',
    syntax: 'if !vx.is_finite() { return 0.0; }',
    back: 'Returns `true` only when a float is neither `NaN` nor `±infinity`.',
    useCase: 'Reject corrupted velocity or IMU readings before sending PWM commands.',
  },
  {
    id: 'fc-4',
    track: 'rust',
    category: 'Concurrency',
    front: '`Arc<Mutex<T>>`',
    syntax: 'let shared = Arc::clone(&state);',
    back: 'Atomic reference counting (`Arc`) paired with mutual exclusion (`Mutex`) for safe shared mutation across threads.',
    useCase: 'Share latest calibrated sensor bias between callback and worker threads.',
  },
  {
    id: 'fc-5',
    track: 'rust',
    category: 'Libraries',
    front: '`#[serde(deny_unknown_fields)]`',
    syntax: '#[derive(Deserialize)]\n#[serde(deny_unknown_fields)]',
    back: 'Makes deserialization fail loudly if any unexpected or misspelled key exists in JSON/YAML.',
    useCase: 'Catch `max_spped` typos immediately when launching robot configuration files.',
  },
  {
    id: 'fc-6',
    track: 'rust',
    category: 'Async',
    front: '`tokio::select!`',
    syntax: 'tokio::select! { msg = rx.recv() => {}, _ = tick.tick() => {} }',
    back: 'Races multiple async futures concurrently and handles whichever completes first on the task.',
    useCase: 'Multiplex lidar telemetry frames, heartbeat timers, and Ctrl-C shutdown.',
  },
  {
    id: 'fc-7',
    track: 'rust',
    category: 'Kinematics',
    front: '`nalgebra::Isometry3<f64>`',
    syntax: 'let t_map_laser = t_map_base * t_base_laser;',
    back: 'Combines a `UnitQuaternion` rotation and `Translation3` vector into one rigid-body SE(3) transform.',
    useCase: 'Compose 3D sensor frames cleanly without gimbal lock.',
  },
  {
    id: 'fc-8',
    track: 'rust',
    category: 'Real-Time',
    front: '`crossbeam_channel::bounded`',
    syntax: 'tx.try_send(sample)',
    back: 'Fixed-capacity channel preventing unbounded RAM growth; `try_send` returns immediately if full.',
    useCase: 'Decouple 100 Hz motor control from slower disk/network telemetry loggers.',
  },
  {
    id: 'fc-9',
    track: 'ros2',
    category: 'QoS',
    front: 'DDS RxO Matching',
    syntax: 'ros2 topic info /scan --verbose',
    back: 'Publisher (Offered) must be at least as strict as Subscriber (Requested) or messages drop silently.',
    useCase: 'Debug why RViz2 or Nav2 receives 0 messages despite both nodes running.',
  },
  {
    id: 'fc-10',
    track: 'ros2',
    category: 'Transforms',
    front: 'TF2 REP-105 Tree Rule',
    syntax: 'map -> odom -> base_link -> laser_link',
    back: 'Every non-root frame must have exactly one parent and zero cycles.',
    useCase: 'Avoid pose jumping when integrating wheel odometry with EKF.',
  },
  {
    id: 'fc-11',
    track: 'ros2',
    category: 'Simulation',
    front: '`use_sim_time: true`',
    syntax: 'ros2 bag play run1 --clock',
    back: 'Switches ROS 2 node clocks from system wall time to the simulated `/clock` topic.',
    useCase: 'Prevent TF2 extrapolation errors during Gazebo or rosbag2 replay.',
  },
  {
    id: 'fc-12',
    track: 'ros2',
    category: 'Architecture',
    front: 'Lifecycle Nodes',
    syntax: 'Unconfigured -> Inactive -> Active',
    back: 'Separates resource allocation (`configure`) from live publishing (`activate`) for deterministic bringup.',
    useCase: 'Start motor and LiDAR drivers safely before Nav2 begins planning.',
  },
  {
    id: 'fc-13',
    track: 'ros2',
    category: 'Networking',
    front: '`ROS_DOMAIN_ID`',
    syntax: 'export ROS_DOMAIN_ID=42',
    back: 'Assigns DDS UDP port offsets so groups of nodes on the same Wi-Fi stay isolated.',
    useCase: 'Prevent two lab robots from accidentally cross-commanding each other.',
  },
  {
    id: 'fc-14',
    track: 'ros2',
    category: 'Localization',
    front: '`ekf_filter_node` `two_d_mode`',
    syntax: 'two_d_mode: true',
    back: 'Constrains EKF state estimation to planar motion `(x, y, yaw)` ignoring Z/roll/pitch drift.',
    useCase: 'Indoor differential-drive mobile robots operating on flat floors.',
  },
  {
    id: 'fc-15',
    track: 'integrated',
    category: 'Safety',
    front: 'Monotonic Watchdog',
    syntax: 'last_rx.elapsed() > Duration::from_millis(250)',
    back: 'Tracks elapsed time using `std::time::Instant` so NTP wall-clock jumps cannot break safety timeouts.',
    useCase: 'Stop wheel motors immediately if LiDAR or telemetry freezes.',
  },
  {
    id: 'fc-16',
    track: 'integrated',
    category: 'Architecture',
    front: 'Two-Crate Bridge Split',
    syntax: 'robot_core  +  robot_ros_node',
    back: 'Keeps pure Rust control/math middleware-free inside `robot_core` with a thin `rclrs`/`r2r` adapter crate.',
    useCase: 'Run thousands of fast unit tests via `cargo test` without DDS or Gazebo.',
  },
];
