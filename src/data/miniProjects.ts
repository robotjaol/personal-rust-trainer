import type { TrackId } from '../types/learning';

export interface MiniProject {
  id: string;
  track: TrackId;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedMinutes: number;
  summary: string;
  libraries: string[];
  starterCode: string;
  language: 'rust' | 'yaml' | 'bash' | 'python';
  steps: string[];
}

export const MINI_PROJECTS: MiniProject[] = [
  // --- 12 RUST MINI PROJECTS ---
  {
    id: 'prj-rs-calc',
    track: 'rust',
    title: 'CLI Expression Calculator',
    difficulty: 'Beginner',
    estimatedMinutes: 25,
    summary: 'Parse arithmetic expressions (`+ - * /`) with explicit `Result` errors and zero panics on division by zero.',
    libraries: ['std'],
    language: 'rust',
    starterCode: `pub fn eval(a: f64, op: char, b: f64) -> Result<f64, &'static str> {
    match op {
        '+' => Ok(a + b),
        '-' => Ok(a - b),
        '*' => Ok(a * b),
        '/' if b != 0.0 => Ok(a / b),
        '/' => Err("division by zero"),
        _ => Err("unsupported operator"),
    }
}`,
    steps: [
      'Define an `enum Op { Add, Sub, Mul, Div }` instead of raw `char`.',
      'Return `Err` on malformed numbers and division by zero.',
      'Write 5 unit tests covering negative and decimal inputs.',
      'Add a REPL loop reading `stdin` lines until `quit`.',
    ],
  },
  {
    id: 'prj-rs-unitconv',
    track: 'rust',
    title: 'Robotics Unit Converter',
    difficulty: 'Beginner',
    estimatedMinutes: 20,
    summary: 'Convert degrees/radians, m/s to km/h, and RPM to rad/s using strongly typed newtype wrappers.',
    libraries: ['std'],
    language: 'rust',
    starterCode: `pub struct MetersPerSec(pub f64);
pub struct Radians(pub f64);

impl Radians {
    pub fn from_deg(deg: f64) -> Self { Self(deg.to_radians()) }
}`,
    steps: [
      'Create newtypes `Meters`, `Radians`, `Degrees`, `Rpm`, `RadPerSec`.',
      'Implement `From<Degrees> for Radians`.',
      'Reject `NaN` or `Inf` values during construction.',
    ],
  },
  {
    id: 'prj-rs-ringbuf',
    track: 'rust',
    title: 'Fixed-Capacity Sensor Ring Buffer',
    difficulty: 'Intermediate',
    estimatedMinutes: 35,
    summary: 'Store the latest N IMU readings in constant memory, overwriting the oldest sample on overflow.',
    libraries: ['std'],
    language: 'rust',
    starterCode: `pub struct RingBuf<T, const N: usize> {
    buf: [Option<T>; N],
    head: usize,
    len: usize,
}`,
    steps: [
      'Implement `push(&mut self, item: T)` wrapping modulo `N`.',
      'Return the newest element via `latest(&self) -> Option<&T>`.',
      'Compute sliding mean over numeric samples.',
    ],
  },
  {
    id: 'prj-rs-csvlog',
    track: 'rust',
    title: 'CSV Telemetry Logger',
    difficulty: 'Beginner',
    estimatedMinutes: 30,
    summary: 'Serialize timestamped battery voltage and velocity rows cleanly to disk with buffered writes.',
    libraries: ['std::io::BufWriter'],
    language: 'rust',
    starterCode: `use std::io::Write;
pub fn write_row<W: Write>(w: &mut W, ts_ms: u64, v_batt: f32) -> std::io::Result<()> {
    writeln!(w, "{ts_ms},{v_batt:.3}")
}`,
    steps: [
      'Write CSV header once at startup.',
      'Accept generic `W: Write` so tests write to `Vec<u8>`.',
      'Flush safely on `Drop` or shutdown signal.',
    ],
  },
  {
    id: 'prj-rs-pid',
    track: 'rust',
    title: 'Anti-Windup PID Controller Crate',
    difficulty: 'Intermediate',
    estimatedMinutes: 40,
    summary: 'Build a reusable `no_std`-friendly PID motor controller with output clamping and integral anti-windup.',
    libraries: ['core'],
    language: 'rust',
    starterCode: `pub struct Pid { pub kp: f64, pub ki: f64, pub kd: f64, integral: f64, prev_err: f64 }
impl Pid {
    pub fn step(&mut self, err: f64, dt: f64, limit: f64) -> f64 {
        if dt <= 0.0 || !err.is_finite() { return 0.0; }
        self.integral = (self.integral + err * dt).clamp(-limit, limit);
        let d = (err - self.prev_err) / dt;
        self.prev_err = err;
        (self.kp * err + self.ki * self.integral + self.kd * d).clamp(-limit, limit)
    }
}`,
    steps: [
      'Guard `dt <= 0.0` and non-finite inputs.',
      'Clamp integral accumulation to prevent windup.',
      'Simulate a step response in a unit test verifying convergence.',
    ],
  },
  {
    id: 'prj-rs-rpn',
    track: 'rust',
    title: 'RPN Stack Calculator',
    difficulty: 'Beginner',
    estimatedMinutes: 25,
    summary: 'Implement a Reverse Polish Notation evaluator using `Vec<f64>` as a deterministic stack.',
    libraries: ['std'],
    language: 'rust',
    starterCode: `pub fn eval_rpn(tokens: &[&str]) -> Result<f64, String> {
    let mut stack: Vec<f64> = Vec::new();
    for t in tokens { /* push number or pop two operands */ let _ = t; }
    stack.pop().ok_or_else(|| "empty expression".into())
}`,
    steps: [
      'Tokenize whitespace-separated input.',
      'Return descriptive error on stack underflow.',
      'Add `sqrt` and `abs` unary operations.',
    ],
  },
  {
    id: 'prj-rs-serde-cfg',
    track: 'rust',
    title: 'Strict JSON Robot Config Validator',
    difficulty: 'Intermediate',
    estimatedMinutes: 30,
    summary: 'Validate speed, wheelbase, and sensor ports from JSON using `serde` with `deny_unknown_fields`.',
    libraries: ['serde', 'serde_json'],
    language: 'rust',
    starterCode: `#[derive(serde::Deserialize)]
#[serde(deny_unknown_fields)]
pub struct RobotCfg { pub wheelbase_m: f64, pub max_vel_mps: f64 }`,
    steps: [
      'Reject unknown keys automatically via `serde`.',
      'Check positive numeric bounds after parsing.',
      'Test valid, missing-field, and typo-key fixtures.',
    ],
  },
  {
    id: 'prj-rs-imu-queue',
    track: 'rust',
    title: 'Bounded Multi-Producer IMU Queue',
    difficulty: 'Intermediate',
    estimatedMinutes: 35,
    summary: 'Pass IMU samples across sensor and fusion threads with `crossbeam_channel::bounded` and drop counters.',
    libraries: ['crossbeam'],
    language: 'rust',
    starterCode: `let (tx, rx) = crossbeam_channel::bounded::<f32>(64);
let _ = (tx, rx);`,
    steps: [
      'Spawn producer thread calling `try_send`.',
      'Track total dropped packets atomically with `AtomicU64`.',
      'Ensure clean thread shutdown when sender drops.',
    ],
  },
  {
    id: 'prj-rs-tokio-srv',
    track: 'rust',
    title: 'Async TCP Telemetry Streamer',
    difficulty: 'Advanced',
    estimatedMinutes: 50,
    summary: 'Broadcast JSON robot pose updates to connected diagnostics clients at 20 Hz via `tokio`.',
    libraries: ['tokio', 'serde_json', 'tracing'],
    language: 'rust',
    starterCode: `use tokio::time::{Duration, interval};
pub async fn heartbeat() {
    let mut t = interval(Duration::from_millis(50));
    t.tick().await;
}`,
    steps: [
      'Bind `TcpListener` on localhost.',
      'Use `tokio::select!` to race client writes and shutdown.',
      'Set `MissedTickBehavior::Skip` on the broadcast loop.',
    ],
  },
  {
    id: 'prj-rs-kalman1d',
    track: 'rust',
    title: '1D Kalman Filter for Rangefinders',
    difficulty: 'Advanced',
    estimatedMinutes: 45,
    summary: 'Smooth noisy ultrasonic or LiDAR range readings with scalar predict/update equations.',
    libraries: ['std'],
    language: 'rust',
    starterCode: `pub struct Kalman1d { pub x: f64, pub p: f64, pub q: f64, pub r: f64 }
impl Kalman1d {
    pub fn update(&mut self, z: f64) -> f64 {
        self.p += self.q;
        let k = self.p / (self.p + self.r);
        self.x += k * (z - self.x);
        self.p *= 1.0 - k;
        self.x
    }
}`,
    steps: [
      'Reject non-finite sensor measurements.',
      'Compare raw noise variance vs filtered variance in tests.',
      'Expose tuning parameters `q` (process) and `r` (measurement).',
    ],
  },
  {
    id: 'prj-rs-fsm',
    track: 'rust',
    title: 'Exhaustive Robot Mission State Machine',
    difficulty: 'Intermediate',
    estimatedMinutes: 30,
    summary: 'Model `Idle -> Navigating -> Docking -> Fault` transitions using Rust enums and `match`.',
    libraries: ['std'],
    language: 'rust',
    starterCode: `pub enum State { Idle, Navigating, Fault }
pub enum Event { Start, ObstacleFault, Reset }`,
    steps: [
      'Encode illegal transitions explicitly as `Err` or no-op.',
      'Ensure `Fault` can only leave via explicit `Reset`.',
      'Test every `(State, Event)` combination.',
    ],
  },
  {
    id: 'prj-rs-nalg-pose',
    track: 'rust',
    title: '2D Odometry Integrator with `nalgebra`',
    difficulty: 'Intermediate',
    estimatedMinutes: 35,
    summary: 'Integrate wheel encoder deltas `(ds, dtheta)` into an `Isometry2<f64>` pose estimate.',
    libraries: ['nalgebra'],
    language: 'rust',
    starterCode: `use nalgebra::{Isometry2, Vector2};
pub fn integrate(pose: Isometry2<f64>, ds: f64, dtheta: f64) -> Isometry2<f64> {
    pose * Isometry2::new(Vector2::new(ds, 0.0), dtheta)
}`,
    steps: [
      'Compose incremental body-frame deltas right-side.',
      'Verify full 360° square path returns near `(0, 0)`.',
      'Normalize heading angle within `[-π, π]`.',
    ],
  },

  // --- 12 ROS 2 MINI PROJECTS ---
  {
    id: 'prj-ros-heartbeat',
    track: 'ros2',
    title: 'Heartbeat Publisher & Subscriber',
    difficulty: 'Beginner',
    estimatedMinutes: 20,
    summary: 'Create a clean two-node package exchanging timestamped status messages at 2 Hz.',
    libraries: ['rclpy / rclcpp', 'std_msgs'],
    language: 'bash',
    starterCode: `ros2 pkg create --build-type ament_python heartbeat_pkg
colcon build --symlink-install
source install/setup.bash`,
    steps: [
      'Publish `/heartbeat` at 2 Hz using a wall timer.',
      'Log missed gaps greater than 1.0 s in the subscriber.',
      'Verify rate with `ros2 topic hz /heartbeat`.',
    ],
  },
  {
    id: 'prj-ros-turtle',
    track: 'ros2',
    title: 'Closed-Loop Turtlesim Waypoint Driver',
    difficulty: 'Beginner',
    estimatedMinutes: 30,
    summary: 'Drive `turtlesim` toward target `(x, y)` coordinates with proportional heading and distance control.',
    libraries: ['rclpy', 'geometry_msgs', 'turtlesim'],
    language: 'python',
    starterCode: `# Subscribe to /turtle1/pose, publish /turtle1/cmd_vel
# Stop when euclidean error < 0.1 m`,
    steps: [
      'Wrap heading error to `[-pi, pi]`.',
      'Clamp linear and angular velocities.',
      'Add goal arrival tolerance check.',
    ],
  },
  {
    id: 'prj-ros-srv-cal',
    track: 'ros2',
    title: 'IMU Zero-Bias Calibration Service',
    difficulty: 'Beginner',
    estimatedMinutes: 30,
    summary: 'Expose a `/calibrate_imu` service averaging 50 stationary samples and saving bias offsets.',
    libraries: ['rclpy / rclcpp', 'std_srvs'],
    language: 'bash',
    starterCode: `ros2 service call /calibrate_imu std_srvs/srv/Trigger "{}"`,
    steps: [
      'Average incoming `/imu/data` readings during trigger.',
      'Return `success: false` if fewer than 10 samples arrived.',
      'Log calibrated gyro bias offsets.',
    ],
  },
  {
    id: 'prj-ros-action-patrol',
    track: 'ros2',
    title: 'Cancelable Patrol Action Server',
    difficulty: 'Intermediate',
    estimatedMinutes: 45,
    summary: 'Implement goal acceptance, live feedback percentages, and clean preemption on cancel.',
    libraries: ['rclcpp_action', 'nav2_msgs'],
    language: 'bash',
    starterCode: `ros2 action send_goal /patrol nav2_msgs/action/NavigateToPose "{}" --feedback`,
    steps: [
      'Return feedback progress every 200 ms.',
      'Handle `is_cancel_requested()` by stopping immediately.',
      'Use `MultiThreadedExecutor` with reentrant callback group.',
    ],
  },
  {
    id: 'prj-ros-tf-static',
    track: 'ros2',
    title: 'Multi-Sensor Static TF2 Broadcaster',
    difficulty: 'Beginner',
    estimatedMinutes: 25,
    summary: 'Broadcast `base_link -> laser_link`, `imu_link`, and `camera_link` with REP-105 right-handed axes.',
    libraries: ['tf2_ros'],
    language: 'bash',
    starterCode: `ros2 run tf2_ros static_transform_publisher 0.25 0 0.12 0 0 0 base_link laser_link`,
    steps: [
      'Measure real mounting offsets in meters.',
      'Run `ros2 run tf2_tools view_frames` to confirm strict tree.',
      'Check optical camera Z-forward rotation.',
    ],
  },
  {
    id: 'prj-ros-launch',
    track: 'ros2',
    title: 'Parameterized Multi-Node Launch Suite',
    difficulty: 'Intermediate',
    estimatedMinutes: 35,
    summary: 'Compose driver, TF2, and RViz2 nodes with `use_sim_time` and YAML parameter overrides.',
    libraries: ['launch', 'launch_ros'],
    language: 'yaml',
    starterCode: `robot_bringup:
  ros__parameters:
    use_sim_time: false
    max_linear_vel: 0.8`,
    steps: [
      'Declare launch arguments for `use_sim_time` and `robot_ns`.',
      'Pass YAML path via `parameters=[config_path]`.',
      'Namespace topics cleanly for multi-robot scaling.',
    ],
  },
  {
    id: 'prj-ros-lifecycle',
    track: 'ros2',
    title: 'Managed Lifecycle LiDAR Node',
    difficulty: 'Intermediate',
    estimatedMinutes: 40,
    summary: 'Gate serial port opening inside `on_configure` and publishing inside `on_activate`.',
    libraries: ['rclcpp_lifecycle'],
    language: 'bash',
    starterCode: `ros2 lifecycle set /lidar_driver configure
ros2 lifecycle set /lidar_driver activate`,
    steps: [
      'Implement `on_configure`, `on_activate`, `on_deactivate`, `on_cleanup`.',
      'Ensure zero messages emit while `inactive`.',
      'Verify graceful release of hardware handle on cleanup.',
    ],
  },
  {
    id: 'prj-ros-qos-stress',
    track: 'ros2',
    title: 'QoS Reliability & Durability Tester',
    difficulty: 'Intermediate',
    estimatedMinutes: 30,
    summary: 'Demonstrate silent drops with `BEST_EFFORT -> RELIABLE` and recover delivery with matching profiles.',
    libraries: ['rclpy', 'ros2 topic info -v'],
    language: 'bash',
    starterCode: `ros2 topic info /scan --verbose`,
    steps: [
      'Start publisher with `BEST_EFFORT` and subscriber with `RELIABLE`.',
      'Observe 0 received messages and diagnose with `-v`.',
      'Fix subscriber QoS and verify live stream resumes.',
    ],
  },
  {
    id: 'prj-ros-bag-replay',
    track: 'ros2',
    title: 'Deterministic `rosbag2` MCAP Replay Pipeline',
    difficulty: 'Beginner',
    estimatedMinutes: 25,
    summary: 'Record sensor topics to MCAP and replay deterministically with `--clock` and `use_sim_time`.',
    libraries: ['rosbag2'],
    language: 'bash',
    starterCode: `ros2 bag record -s mcap -o run1 /scan /odom /tf /tf_static
ros2 bag play run1 --clock`,
    steps: [
      'Record `/tf_static` alongside `/scan` and `/odom`.',
      'Confirm all consumers set `use_sim_time: true`.',
      'Verify zero TF extrapolation errors during playback.',
    ],
  },
  {
    id: 'prj-ros-urdf',
    track: 'ros2',
    title: 'Differential Drive URDF + Xacro Model',
    difficulty: 'Intermediate',
    estimatedMinutes: 45,
    summary: 'Author a parameterized two-wheel robot chassis with caster, LiDAR link, and inertial tensors.',
    libraries: ['urdf', 'xacro', 'robot_state_publisher'],
    language: 'bash',
    starterCode: `ros2 run xacro xacro robot.urdf.xacro | check_urdf /dev/stdin`,
    steps: [
      'Define wheel radius and track width as Xacro properties.',
      'Validate kinematics and inertia with `check_urdf`.',
      'Inspect live model inside RViz2.',
    ],
  },
  {
    id: 'prj-ros-ekf',
    track: 'ros2',
    title: '`robot_localization` EKF Config',
    difficulty: 'Advanced',
    estimatedMinutes: 45,
    summary: 'Fuse wheel odometry `vx` and IMU `vyaw` in `two_d_mode` with a single `odom -> base_link` broadcaster.',
    libraries: ['robot_localization'],
    language: 'yaml',
    starterCode: `ekf_filter_node:
  ros__parameters:
    frequency: 30.0
    two_d_mode: true
    publish_tf: true`,
    steps: [
      'Disable duplicate TF output in raw wheel-odom driver.',
      'Set boolean masks for `odom0_config` and `imu0_config`.',
      'Compare filtered vs raw odometry drift during turns.',
    ],
  },
  {
    id: 'prj-ros-nav2',
    track: 'ros2',
    title: 'Nav2 Autonomous Waypoint Mission',
    difficulty: 'Advanced',
    estimatedMinutes: 60,
    summary: 'Send sequential pose goals through `NavigateThroughPoses` with costmap inflation tuning.',
    libraries: ['nav2_bringup', 'nav2_simple_commander'],
    language: 'python',
    starterCode: `# Launch Nav2 with your map.yaml and send 3 sequential PoseStamped goals`,
    steps: [
      'Configure inflation radius wider than robot footprint.',
      'Send 3 chained waypoints via action client.',
      'Verify obstacle recovery spin/backup behavior.',
    ],
  },

  // --- 12 INTEGRATED RUST + ROS 2 PROJECTS ---
  {
    id: 'prj-int-watchdog',
    track: 'integrated',
    title: 'Monotonic Safety Watchdog Node',
    difficulty: 'Intermediate',
    estimatedMinutes: 40,
    summary: 'Monitor `/scan` freshness with `std::time::Instant` and publish zero `/cmd_vel` if stale > 250 ms.',
    libraries: ['rclrs', 'std::time::Instant'],
    language: 'rust',
    starterCode: `pub fn should_estop(elapsed_ms: u128, timeout_ms: u128) -> bool {
    elapsed_ms > timeout_ms
}`,
    steps: [
      'Stamp every received `/scan` with `Instant::now()`.',
      'Run 20 Hz timer checking `elapsed()`.',
      'Verify zero Twist emits when publisher pauses.',
    ],
  },
  {
    id: 'prj-int-vel-gate',
    track: 'integrated',
    title: 'IEEE-754 Velocity Command Sanitizer',
    difficulty: 'Intermediate',
    estimatedMinutes: 35,
    summary: 'Filter `NaN`, `Inf`, and out-of-range `/cmd_vel` Twist commands before motor hardware sees them.',
    libraries: ['rclrs', 'geometry_msgs'],
    language: 'rust',
    starterCode: `pub fn sanitize(v: f64, limit: f64) -> f64 {
    if !v.is_finite() { 0.0 } else { v.clamp(-limit, limit) }
}`,
    steps: [
      'Check both `linear.x` and `angular.z` with `.is_finite()`.',
      'Log every clamped or rejected command via `tracing::warn!`.',
      'Unit-test with `NaN`, `+inf`, and `-99.0`.',
    ],
  },
  {
    id: 'prj-int-lidar-filter',
    track: 'integrated',
    title: 'Zero-Allocation LaserScan Sector Filter',
    difficulty: 'Intermediate',
    estimatedMinutes: 45,
    summary: 'Find minimum front-sector obstacle distance over `&[f32]` slices with zero heap allocations.',
    libraries: ['rclrs', 'sensor_msgs'],
    language: 'rust',
    starterCode: `pub fn min_valid_range(ranges: &[f32], min_r: f32, max_r: f32) -> Option<f32> {
    ranges.iter().copied()
        .filter(|r| r.is_finite() && *r >= min_r && *r <= max_r)
        .reduce(f32::min)
}`,
    steps: [
      'Ignore `NaN`, `Inf`, and readings outside `[min_r, max_r]`.',
      'Trigger slow-down warning below `0.6 m` and e-stop below `0.3 m`.',
      'Benchmark processing 1,080 beams per scan.',
    ],
  },
  {
    id: 'prj-int-serial-bridge',
    track: 'integrated',
    title: 'Rust UART Motor Controller Bridge',
    difficulty: 'Advanced',
    estimatedMinutes: 60,
    summary: 'Frame CRC-checked encoder/velocity packets between an STM32 board and ROS 2 topics.',
    libraries: ['serialport', 'serde', 'rclrs'],
    language: 'rust',
    starterCode: `pub fn crc8(bytes: &[u8]) -> u8 {
    bytes.iter().fold(0u8, |acc, b| acc.wrapping_add(*b))
}`,
    steps: [
      'Reject corrupt frames before updating odometry.',
      'Isolate framing logic in pure `robot_proto` crate.',
      'Expose wheel tick counts and battery voltage.',
    ],
  },
  {
    id: 'prj-int-ws-dash',
    track: 'integrated',
    title: 'Rust Async Topic-to-WebSocket Relay',
    difficulty: 'Advanced',
    estimatedMinutes: 55,
    summary: 'Stream downsampled `/odom` and `/battery_state` snapshots to a browser UI using `tokio`.',
    libraries: ['tokio', 'serde_json', 'r2r'],
    language: 'rust',
    starterCode: `// Sample ROS 2 callbacks via bounded channel, broadcast JSON at 10 Hz`,
    steps: [
      'Use `bounded(16)` channel so slow browsers never stall DDS.',
      'Throttle output to 10 Hz per client.',
      'Emit connection/drop logs with `tracing`.',
    ],
  },
  {
    id: 'prj-int-odom-crate',
    track: 'integrated',
    title: 'Shared `robot_core` Diff-Drive Kinematics Crate',
    difficulty: 'Intermediate',
    estimatedMinutes: 40,
    summary: 'Share one tested Rust kinematics library between CLI tools, unit tests, and the ROS 2 node.',
    libraries: ['nalgebra', 'rclrs'],
    language: 'rust',
    starterCode: `pub fn wheel_speeds(v: f64, w: f64, track_w: f64) -> (f64, f64) {
    (v - w * track_w * 0.5, v + w * track_w * 0.5)
}`,
    steps: [
      'Implement forward and inverse diff-drive equations.',
      'Test round-trip `(v, w) -> (vl, vr) -> (v, w)` accuracy.',
      'Import `robot_core` inside `robot_ros_node`.',
    ],
  },
  {
    id: 'prj-int-bag-audit',
    track: 'integrated',
    title: 'Automated Post-Run Telemetry Auditor',
    difficulty: 'Intermediate',
    estimatedMinutes: 40,
    summary: 'Scan exported CSV/JSON logs from `rosbag2` for latency spikes, NaNs, and battery sag.',
    libraries: ['serde_json', 'clap'],
    language: 'rust',
    starterCode: `// Read telemetry.jsonl and report p50 / p95 / max dt_ms`,
    steps: [
      'Parse lines strictly with `serde_json`.',
      'Flag frame gaps exceeding `2x` nominal period.',
      'Print summary table sorted by worst topic jitter.',
    ],
  },
  {
    id: 'prj-int-qos-guard',
    track: 'integrated',
    title: 'QoS Preflight Config Checker CLI',
    difficulty: 'Intermediate',
    estimatedMinutes: 35,
    summary: 'Parse robot YAML configs and verify RxO Reliability/Durability compatibility before launch.',
    libraries: ['serde', 'serde_yaml', 'clap'],
    language: 'rust',
    starterCode: `pub fn is_reliable_ok(pub_rel: &str, sub_rel: &str) -> bool {
    !(pub_rel == "best_effort" && sub_rel == "reliable")
}`,
    steps: [
      'Check both Reliability and Durability rules.',
      'Exit non-zero with clear message on mismatch.',
      'Add CI test suite covering all 6 combinations.',
    ],
  },
  {
    id: 'prj-int-tf-verify',
    track: 'integrated',
    title: 'TF2 Chain Offset Verifier in `nalgebra`',
    difficulty: 'Advanced',
    estimatedMinutes: 45,
    summary: 'Cross-check composed `map -> odom -> base_link -> laser_link` poses against ground truth.',
    libraries: ['nalgebra', 'serde'],
    language: 'rust',
    starterCode: `// Multiply chain of Isometry2<f64> and compare Euclidean error`,
    steps: [
      'Detect parent cycles before multiplying.',
      'Compute world pose `(x, y, yaw_deg)` for each link.',
      'Fail if transform residual exceeds `1e-3 m`.',
    ],
  },
  {
    id: 'prj-int-battery-fsm',
    track: 'integrated',
    title: 'Auto-Docking Battery Supervisor',
    difficulty: 'Intermediate',
    estimatedMinutes: 40,
    summary: 'Read `/battery_state`, apply hysteresis thresholds, and trigger dock return actions cleanly.',
    libraries: ['rclrs', 'sensor_msgs'],
    language: 'rust',
    starterCode: `// Hysteresis: dock at <= 20%, resume mission only at >= 80%`,
    steps: [
      'Apply moving average to filter transient voltage sag.',
      'Use hysteresis so battery never oscillates states.',
      'Unit-test simulated discharge and recharge curves.',
    ],
  },
  {
    id: 'prj-int-zenoh-gw',
    track: 'integrated',
    title: 'Fleet Telemetry Gateway (Multi-Robot)',
    difficulty: 'Advanced',
    estimatedMinutes: 60,
    summary: 'Aggregate heartbeats from multiple `ROS_DOMAIN_ID` robots into one structured Rust dashboard feed.',
    libraries: ['tokio', 'serde', 'tracing'],
    language: 'rust',
    starterCode: `// Track HashMap<String, Instant> of robot_id -> last_seen`,
    steps: [
      'Namespace each robot payload cleanly by `robot_id`.',
      'Flag robots offline after 2.0 s silence.',
      'Emit structured state transition logs.',
    ],
  },
  {
    id: 'prj-int-amr-capstone',
    track: 'integrated',
    title: 'End-to-End AMR Safety & Mission Stack',
    difficulty: 'Advanced',
    estimatedMinutes: 90,
    summary: 'Combine pure Rust PID/safety/kinematics, `rclrs` node bridge, EKF, and Nav2 watchdog into one capstone.',
    libraries: ['nalgebra', 'serde', 'tokio', 'tracing', 'rclrs'],
    language: 'rust',
    starterCode: `// Workspace: robot_core + robot_proto + robot_ros_node + bringup/`,
    steps: [
      'Run `cargo clippy -- -D warnings` and unit tests cleanly.',
      'Verify QoS profiles and TF2 tree with zero mismatches.',
      'Confirm emergency stop trips cleanly on stale LiDAR input.',
    ],
  },
];
