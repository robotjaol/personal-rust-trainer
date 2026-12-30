import type { ProjectGuideline } from './projectGuidelines';

export const ROS2_PROJECT_GUIDELINES: Record<string, ProjectGuideline> = {
  'prj-ros-heartbeat': {
    objective: 'Ship a clean two-node ROS 2 package exchanging timestamped `/heartbeat` messages at 2 Hz with gap detection > 1.0 s and CLI verification via `ros2 topic hz`.',
    setupCommands: [
      'mkdir -p ~/ros2_ws/src && cd ~/ros2_ws/src',
      'ros2 pkg create --build-type ament_python heartbeat_pkg --dependencies rclpy std_msgs',
      'cd ~/ros2_ws && colcon build --symlink-install && source install/setup.bash',
    ],
    architectureTree: `~/ros2_ws/src/heartbeat_pkg/
├── package.xml
├── setup.py
└── heartbeat_pkg/
    ├── __init__.py
    ├── pub_node.py      # 2 Hz wall timer publisher
    └── sub_node.py      # monotonic gap detector`,
    implementationSteps: [
      {
        phase: 'Implement 2 Hz publisher',
        detail: 'Create `HeartbeatPub(Node)` publishing `std_msgs/msg/Header` or `String` containing sequence counter on `/heartbeat` using `create_timer(0.5, self.on_tick)`. Keep queue depth `10`.',
      },
      {
        phase: 'Implement monotonic gap detector',
        detail: 'In `HeartbeatSub`, record `time.monotonic()` on every callback (not wall clock). Run a 5 Hz watchdog timer logging `WARN` whenever `now - last_seen > 1.0`.',
      },
      {
        phase: 'Register console entry points',
        detail: 'Expose `pub_node` and `sub_node` inside `setup.py` `entry_points.console_scripts` and verify clean `colcon build`.',
      },
    ],
    verificationCommands: [
      'ros2 run heartbeat_pkg pub_node',
      'ros2 run heartbeat_pkg sub_node',
      'ros2 topic hz /heartbeat --window 10',
    ],
    acceptanceCriteria: [
      '`ros2 topic hz /heartbeat` measures `2.0 Hz ± 0.05 Hz`.',
      'Stopping `pub_node` triggers subscriber gap warning within `1.2 s`.',
      'Zero missing imports or undeclared dependencies in `package.xml`.',
    ],
    pitfalls: [
      'Using `time.time()` instead of `time.monotonic()` causes false alarms during NTP clock jumps.',
      'Forgetting `source install/setup.bash` in each new terminal gives `Package not found`.',
    ],
  },
  'prj-ros-turtle': {
    objective: 'Implement a closed-loop proportional waypoint controller for `turtlesim` that wraps heading error to `[-π, π]`, clamps velocities, and halts cleanly within 0.1 m of any target `(x, y)`.',
    setupCommands: [
      'cd ~/ros2_ws/src',
      'ros2 pkg create --build-type ament_python turtle_goto --dependencies rclpy geometry_msgs turtlesim',
      'cd ~/ros2_ws && colcon build --symlink-install && source install/setup.bash',
    ],
    architectureTree: `turtle_goto/
├── package.xml
├── setup.py
└── turtle_goto/
    └── goto_node.py     # pose sub, cmd_vel pub, target params`,
    implementationSteps: [
      {
        phase: 'Declare target parameters',
        detail: 'Use `declare_parameter("goal_x", 8.0)` and `declare_parameter("goal_y", 8.0)` so goals can be passed via CLI without editing code.',
      },
      {
        phase: 'Wrap heading error & apply gains',
        detail: 'Compute `dist = hypot(dx, dy)` and `err = atan2(sin(desired - theta), cos(desired - theta))`. Set `linear.x = min(1.5, 0.8 * dist)` and `angular.z = clamp(2.5 * err, -2.0, 2.0)`.',
      },
      {
        phase: 'Enforce arrival stop',
        detail: 'When `dist < 0.1`, publish zero `Twist()` once, log arrival, and stay stopped instead of oscillating around the goal.',
      },
    ],
    verificationCommands: [
      'ros2 run turtlesim turtlesim_node',
      'ros2 run turtle_goto goto_node --ros-args -p goal_x:=9.0 -p goal_y:=2.0',
      'ros2 topic echo /turtle1/pose --once',
    ],
    acceptanceCriteria: [
      'Reaches `(9.0, 2.0)` within `< 0.1` units Euclidean distance.',
      'Turns shortest direction across the `+π / -π` seam without spinning 350°.',
      'Publishes zero velocity once goal tolerance is met.',
    ],
    pitfalls: [
      'Unwrapped `desired - theta` spins the robot almost a full circle when crossing ±180°.',
      'Publishing high `linear.x` while heading error is large drives wide spirals into the wall.',
    ],
  },
  'prj-ros-srv-cal': {
    objective: 'Expose a `/calibrate_imu` ROS 2 service (`std_srvs/srv/Trigger`) that averages 50 stationary IMU samples, rejects calibration if fewer than 10 samples arrive, and logs gyro biases cleanly.',
    setupCommands: [
      'cd ~/ros2_ws/src',
      'ros2 pkg create --build-type ament_python imu_cal --dependencies rclpy sensor_msgs std_srvs',
      'cd ~/ros2_ws && colcon build --symlink-install && source install/setup.bash',
    ],
    architectureTree: `imu_cal/
├── package.xml
├── setup.py
└── imu_cal/
    └── cal_node.py      # /imu/data sub (SENSOR_DATA QoS) + /calibrate_imu srv`,
    implementationSteps: [
      {
        phase: 'Match sensor QoS profile',
        detail: 'Subscribe to `/imu/data` using `qos_profile_sensor_data` (`BEST_EFFORT`, `VOLATILE`) so real IMU drivers are not silently dropped.',
      },
      {
        phase: 'Buffer bounded stationary window',
        detail: 'Store the latest 50 `(wx, wy, wz)` readings in `collections.deque(maxlen=50)`. Guard against non-finite samples before pushing.',
      },
      {
        phase: 'Return honest `Trigger` response',
        detail: 'If `len(buf) < 10`, set `res.success = False` and `res.message = "insufficient samples"`. Otherwise compute means, format offsets to 5 decimals, and return `res.success = True`.',
      },
    ],
    verificationCommands: [
      'ros2 run imu_cal cal_node',
      'ros2 service call /calibrate_imu std_srvs/srv/Trigger "{}"',
      'ros2 topic info /imu/data --verbose',
    ],
    acceptanceCriteria: [
      'Calling service with no IMU stream returns `success: False` immediately (no hang).',
      'After >= 10 messages arrive, returns `success: True` with mean `(bx, by, bz)`.',
      'Does not block incoming `/imu/data` callbacks.',
    ],
    pitfalls: [
      'Using default `RELIABLE` QoS drops every packet from `BEST_EFFORT` hardware IMU publishers.',
      'Sleeping inside a single-threaded service callback starves the subscription callback completely.',
    ],
  },
  'prj-ros-action-patrol': {
    objective: 'Build a cancelable ROS 2 action server emitting live progress feedback every 200 ms, supporting clean preemption on cancel, and avoiding deadlocks with `MultiThreadedExecutor`.',
    setupCommands: [
      'cd ~/ros2_ws/src',
      'ros2 pkg create --build-type ament_cmake patrol_action --dependencies rclcpp rclcpp_action nav2_msgs',
      'cd ~/ros2_ws && colcon build --symlink-install && source install/setup.bash',
    ],
    architectureTree: `patrol_action/
├── CMakeLists.txt
├── package.xml
└── src/
    └── patrol_server.cpp  # Reentrant callback group, execute thread`,
    implementationSteps: [
      {
        phase: 'Configure non-blocking execution',
        detail: 'In `handle_accepted`, detach or dispatch execution to a worker thread so the executor stays free to receive cancel requests immediately.',
      },
      {
        phase: 'Emit feedback & poll cancel flag',
        detail: 'Loop with `rclcpp::Rate(5)` (200 ms). Check `goal_handle->is_canceling()` EVERY tick; if true, command zero velocity, call `goal_handle->canceled(result)`, and return immediately.',
      },
      {
        phase: 'Validate goal acceptance',
        detail: 'Reject poses containing `NaN` or outside workspace bounds in `handle_goal` with `GoalResponse::REJECT`.',
      },
    ],
    verificationCommands: [
      'ros2 run patrol_action patrol_server',
      'ros2 action send_goal /patrol nav2_msgs/action/NavigateToPose "{}" --feedback',
      'ros2 action list -t',
    ],
    acceptanceCriteria: [
      'Emits feedback ~5 Hz until completion or cancel.',
      'Ctrl+C / cancel transitions server cleanly to `CANCELED` within `<= 250 ms`.',
      'Rejects invalid goals without crashing or hanging.',
    ],
    pitfalls: [
      'Blocking inside `handle_accepted` prevents `handle_cancel` from ever running on a single thread.',
      'Forgetting to return after calling `canceled(result)` causes a double terminal state exception.',
    ],
  },
  'prj-ros-tf-static': {
    objective: 'Publish a REP-105 compliant static sensor transform tree (`base_link -> laser_link`, `imu_link`, `camera_link`, `camera_optical_link`) and prove zero cycles or disconnected roots.',
    setupCommands: [
      'cd ~/ros2_ws/src',
      'ros2 pkg create --build-type ament_python sensor_tf --dependencies rclpy tf2_ros',
      'cd ~/ros2_ws && colcon build --symlink-install && source install/setup.bash',
    ],
    architectureTree: `sensor_tf/
├── package.xml
├── setup.py
├── launch/
│   └── static_tf.launch.py
└── config/
    └── mounts.yaml      # measured x,y,z,roll,pitch,yaw`,
    implementationSteps: [
      {
        phase: 'Follow REP-105 right-handed axes',
        detail: 'Ensure `base_link` has `+X` forward, `+Y` left, `+Z` up. Keep camera body link aligned with `base_link` and add child `camera_optical_link` rotated `rpy=(-π/2, 0, -π/2)` so `+Z` points forward.',
      },
      {
        phase: 'Use modern `--x --y --z` CLI flags',
        detail: 'In Jazzy/Iron/Humble, pass explicit named flags to `static_transform_publisher` (avoid deprecated positional args) inside `static_tf.launch.py`.',
      },
      {
        phase: 'Verify tree integrity',
        detail: 'Generate the PDF/dot graph with `ros2 run tf2_tools view_frames` and confirm a single rooted tree with zero duplicate parents.',
      },
    ],
    verificationCommands: [
      'ros2 launch sensor_tf static_tf.launch.py',
      'ros2 run tf2_tools view_frames',
      'ros2 run tf2_ros tf2_echo base_link camera_optical_link',
    ],
    acceptanceCriteria: [
      'All 4 child frames resolve cleanly from `base_link`.',
      '`camera_optical_link` maps forward `(0, 0, 1)` to robot `+X`.',
      'Uses `TRANSIENT_LOCAL` `/tf_static` so late-joining RViz2 sees transforms immediately.',
    ],
    pitfalls: [
      'Mixing degrees into URDF/TF2 transforms that expect radians.',
      'Publishing static offsets on `/tf` at high rate wastes bandwidth and causes unnecessary extrapolation issues.',
    ],
  },
  'prj-ros-launch': {
    objective: 'Author a reusable multi-node ROS 2 launch suite accepting `robot_ns`, `use_sim_time`, and `params_file` arguments with clean topic namespacing for multi-robot fleets.',
    setupCommands: [
      'cd ~/ros2_ws/src',
      'ros2 pkg create --build-type ament_python robot_bringup --dependencies launch launch_ros',
      'mkdir -p robot_bringup/launch robot_bringup/config',
      'cd ~/ros2_ws && colcon build --symlink-install && source install/setup.bash',
    ],
    architectureTree: `robot_bringup/
├── package.xml
├── setup.py             # installs launch/*.py & config/*.yaml
├── config/
│   └── robot.yaml       # /** wildcard or scoped ros__parameters
└── launch/
    └── bringup.launch.py`,
    implementationSteps: [
      {
        phase: 'Declare typed launch args',
        detail: 'Add `DeclareLaunchArgument` for `use_sim_time` (`false`), `robot_ns` (`""`), and `params_file` resolved safely via `PathJoinSubstitution([FindPackageShare("robot_bringup"), "config", "robot.yaml"])`.',
      },
      {
        phase: 'Wrap nodes in `PushRosNamespace`',
        detail: 'Place driver and safety nodes inside `GroupAction([PushRosNamespace(LaunchConfiguration("robot_ns")), ...])`. Avoid leading `/` on topic names so namespaces apply properly.',
      },
      {
        phase: 'Register data files in `setup.py`',
        detail: 'Ensure `data_files` copies both `launch/*.launch.py` and `config/*.yaml` into `share/robot_bringup/` so installed launch works outside source tree.',
      },
    ],
    verificationCommands: [
      'ros2 launch robot_bringup bringup.launch.py robot_ns:=amr1 use_sim_time:=true',
      'ros2 node list',
      'ros2 param get /amr1/robot_node max_linear_vel',
    ],
    acceptanceCriteria: [
      'Launching twice with `robot_ns:=amr1` and `robot_ns:=amr2` produces zero topic collisions.',
      '`use_sim_time` propagates to every launched node.',
      'No hardcoded `/home/...` paths anywhere in launch or YAML.',
    ],
    pitfalls: [
      'Using leading slashes (`/scan`) overrides `PushRosNamespace` completely.',
      'Omitting `data_files` entries causes `FileNotFoundError` after `colcon build`.',
    ],
  },
  'prj-ros-lifecycle': {
    objective: 'Build a managed `rclcpp_lifecycle` LiDAR node that opens hardware only in `on_configure`, emits `/scan` only in `on_activate`, silences output immediately on `on_deactivate`, and releases handles cleanly on `on_cleanup`.',
    setupCommands: [
      'cd ~/ros2_ws/src',
      'ros2 pkg create --build-type ament_cmake lidar_lc --dependencies rclcpp rclcpp_lifecycle sensor_msgs',
      'cd ~/ros2_ws && colcon build --symlink-install && source install/setup.bash',
    ],
    architectureTree: `lidar_lc/
├── CMakeLists.txt
├── package.xml
└── src/
    └── lidar_lc_node.cpp`,
    implementationSteps: [
      {
        phase: 'Allocate publisher lazily in `on_configure`',
        detail: 'Create `LifecyclePublisher<LaserScan>` inside `on_configure` (not constructor). Fail gracefully with `CallbackReturn::FAILURE` if serial/mock port fails to open.',
      },
      {
        phase: 'Gate publishing with `on_activate` / `on_deactivate`',
        detail: 'Call `pub_->on_activate()` in `on_activate` and check `pub_->is_activated()` inside the timer callback. Deactivating stops DDS transmission immediately without destroying the port.',
      },
      {
        phase: 'Release resources cleanly',
        detail: 'Reset timer, publisher, and mock/serial handle inside `on_cleanup` and `on_shutdown` so re-configuring works cleanly without port-busy errors.',
      },
    ],
    verificationCommands: [
      'ros2 run lidar_lc lidar_lc_node',
      'ros2 lifecycle set /lidar_driver configure && ros2 lifecycle set /lidar_driver activate',
      'ros2 lifecycle get /lidar_driver',
    ],
    acceptanceCriteria: [
      'Zero messages emitted while in `unconfigured` or `inactive` state.',
      'Full cycle `configure -> activate -> deactivate -> cleanup -> configure` succeeds cleanly.',
      'Zero resource leaks on `shutdown`.',
    ],
    pitfalls: [
      'Opening `/dev/ttyUSB0` in the constructor prevents safe retry or supervision.',
      'Leaving timers running during `inactive` wastes CPU or throws warnings publishing to inactive publishers.',
    ],
  },
  'prj-ros-qos-stress': {
    objective: 'Reproduce a real silent DDS RxO drop (`BEST_EFFORT -> RELIABLE` and `VOLATILE -> TRANSIENT_LOCAL`), inspect the exact mismatch with `ros2 topic info -v`, and restore full live delivery.',
    setupCommands: [
      'mkdir -p ~/ros2_ws/qos_lab && cd ~/ros2_ws/qos_lab',
      'ros2 topic info /scan --verbose',
    ],
    architectureTree: `qos_lab/
├── pub_be.py        # BEST_EFFORT + VOLATILE publisher
├── sub_rel.py       # RELIABLE subscriber (repro mismatch)
└── sub_fixed.py     # compatible BEST_EFFORT subscriber`,
    implementationSteps: [
      {
        phase: 'Reproduce silent Reliability drop',
        detail: 'Publish 10 Hz `LaserScan` with `ReliabilityPolicy.BEST_EFFORT` and subscribe with `ReliabilityPolicy.RELIABLE`. Confirm zero callbacks fire despite both endpoints appearing in `ros2 topic list`.',
      },
      {
        phase: 'Diagnose via CLI introspection',
        detail: 'Run `ros2 topic info /scan --verbose` and capture the incompatible QoS warning line (`RELIABILITY_QOS_POLICY`).',
      },
      {
        phase: 'Reproduce Durability miss',
        detail: 'Start a `VOLATILE` publisher emitting `/map` once, wait 2 s, then launch a `TRANSIENT_LOCAL` late-joiner subscriber. Confirm 0 messages received, then switch publisher to `TRANSIENT_LOCAL` and verify immediate delivery.',
      },
    ],
    verificationCommands: [
      'ros2 topic info /scan --verbose',
      'ros2 topic echo /scan --qos-reliability best_effort --once',
    ],
    acceptanceCriteria: [
      'Demonstrates both failure modes cleanly and logs exact RxO diagnostic.',
      'Restored subscriber receives 100% of ticks at expected rate.',
      'Late-joining `/map` subscriber receives latched map within `< 500 ms`.',
    ],
    pitfalls: [
      'Assuming `ros2 topic echo` default QoS matches sensor publishers — pass `--qos-reliability best_effort`.',
      'Remembering the rule backwards: `RELIABLE` pub CAN feed `BEST_EFFORT` sub, never the reverse.',
    ],
  },
  'prj-ros-bag-replay': {
    objective: 'Build a deterministic `rosbag2` MCAP recording and replay pipeline preserving `/tf_static`, driving consumers strictly from `/clock`, and confirming zero TF extrapolation errors.',
    setupCommands: [
      'sudo apt install -y ros-$ROS_DISTRO-rosbag2-storage-mcap',
      'ros2 bag record -s mcap -o run1 /scan /odom /tf /tf_static',
      'ros2 bag play run1 --clock',
    ],
    architectureTree: `bag_replay/
├── record.sh        # exact topic allowlist + mcap storage
├── play.sh          # --clock + optional --rate
└── verify_tf.py     # checks lookup errors during playback`,
    implementationSteps: [
      {
        phase: 'Record complete TF contract',
        detail: 'Always include `/tf_static` alongside `/tf`, `/scan`, and `/odom`. Missing `/tf_static` makes sensor poses unresolvable during replay.',
      },
      {
        phase: 'Enforce simulation clock globally',
        detail: 'Pass `-p use_sim_time:=true` to EVERY consumer node and RViz2 so `lookup_transform` aligns against `/clock` from the bag instead of current wall time.',
      },
      {
        phase: 'Audit bag metadata & dropouts',
        detail: 'Run `ros2 bag info run1` to verify message counts, storage format (`mcap`), and expected topic frequencies before closing the run.',
      },
    ],
    verificationCommands: [
      'ros2 bag info run1',
      'ros2 bag play run1 --clock --loop',
    ],
    acceptanceCriteria: [
      'Bag stores valid `mcap` format with `/tf_static` recorded.',
      'Zero `TF_OLD_DATA` or future-extrapolation warnings across 60 s of replay.',
      'Repeated replays produce deterministic sensor timestamps.',
    ],
    pitfalls: [
      'Forgetting `use_sim_time: true` on even one node triggers immediate extrapolation errors.',
      'Recording with SQLite3 instead of MCAP drops write throughput on high-bandwidth LiDAR/camera streams.',
    ],
  },
  'prj-ros-urdf': {
    objective: 'Author a parameterized differential-drive robot chassis in Xacro with accurate mass/inertia tensors, wheel/caster joints, LiDAR mount, and clean `check_urdf` + RViz2 verification.',
    setupCommands: [
      'cd ~/ros2_ws/src',
      'ros2 pkg create --build-type ament_cmake mybot_desc --dependencies xacro robot_state_publisher',
      'cd ~/ros2_ws && colcon build --symlink-install && source install/setup.bash',
    ],
    architectureTree: `mybot_desc/
├── CMakeLists.txt
├── package.xml
├── urdf/
│   ├── robot.urdf.xacro
│   └── inertials.xacro  # box & cylinder inertia macros
└── launch/
    └── view.launch.py`,
    implementationSteps: [
      {
        phase: 'Parameterize geometry in Xacro',
        detail: 'Define `<xacro:property>` constants for `chassis_len`, `chassis_w`, `wheel_radius`, `wheel_width`, and `track_width`. Compute wheel origin `y = ±track_width/2` from properties so dimensions stay consistent.',
      },
      {
        phase: 'Add physically valid inertial macros',
        detail: 'Write reusable macros for solid box and cylinder moments of inertia. Keep `mass > 0` and all diagonal inertia terms strictly positive so Gazebo/physics engines never explode.',
      },
      {
        phase: 'Validate generated URDF',
        detail: 'Pipe `xacro robot.urdf.xacro` straight into `check_urdf /dev/stdin` and fix any disconnected links, invalid joint types, or missing meshes.',
      },
    ],
    verificationCommands: [
      'ros2 run xacro xacro urdf/robot.urdf.xacro | check_urdf /dev/stdin',
      'ros2 launch mybot_desc view.launch.py',
    ],
    acceptanceCriteria: [
      '`check_urdf` exits `0` showing single root `base_footprint` -> `base_link` tree.',
      'Wheels use `continuous` joints rotating around the Y-axis (`axis xyz="0 1 0"`).',
      'Visual and collision geometries align flush with ground plane `z = 0`.',
    ],
    pitfalls: [
      'Using `fixed` joints for drive wheels or zero inertia tensors breaks physics simulation immediately.',
      'Forgetting `pi/2` roll on cylinder wheels makes wheels stand flat like dinner plates.',
    ],
  },
  'prj-ros-ekf': {
    objective: 'Configure `robot_localization` EKF in `two_d_mode` fusing wheel odometry linear velocity (`vx`) with IMU yaw rate (`vyaw`), with strictly one `odom -> base_link` TF broadcaster.',
    setupCommands: [
      'sudo apt install -y ros-$ROS_DISTRO-robot-localization',
      'cd ~/ros2_ws && colcon build --symlink-install && source install/setup.bash',
    ],
    architectureTree: `ekf_cfg/
├── config/
│   └── ekf.yaml         # 30 Hz, two_d_mode: true, strict 15-bool masks
└── launch/
    └── ekf.launch.py`,
    implementationSteps: [
      {
        phase: 'Eliminate duplicate TF ownership',
        detail: 'Disable `publish_odom_tf` in the raw wheel-odometry driver. Only `ekf_filter_node` may broadcast `odom -> base_link`.',
      },
      {
        phase: 'Craft exact 15-boolean sensor masks',
        detail: 'In `odom0_config`, fuse `vx` only (index 6) to avoid double-integrating wheel pose drift. In `imu0_config`, fuse `vyaw` (index 11) and optionally `ax` if IMU gravity removal is calibrated.',
      },
      {
        phase: 'Verify output continuity',
        detail: 'Drive a closed loop and compare raw `/wheel/odom` vs `/odometry/filtered` heading drift and covariance stability.',
      },
    ],
    verificationCommands: [
      'ros2 launch ekf_cfg ekf.launch.py',
      'ros2 topic hz /odometry/filtered',
      'ros2 run tf2_tools view_frames',
    ],
    acceptanceCriteria: [
      'Exactly ONE publisher broadcasts `odom -> base_link`.',
      '`/odometry/filtered` runs steadily at `30 Hz` with finite covariance diagonals.',
      'Zero jumping yaw when driving over slippery turns.',
    ],
    pitfalls: [
      'Both wheel driver and EKF broadcasting `odom -> base_link` makes the robot flicker wildly in RViz2.',
      'Fusing both absolute pose `x,y` and velocity `vx` from the same odometry source overcounts information.',
    ],
  },
  'prj-ros-nav2': {
    objective: 'Run an autonomous 3-waypoint Nav2 mission via `nav2_simple_commander`, tuned costmap inflation radius, and verified obstacle recovery behavior.',
    setupCommands: [
      'sudo apt install -y ros-$ROS_DISTRO-navigation2 ros-$ROS_DISTRO-nav2-bringup',
      'python3 patrol_waypoints.py',
    ],
    architectureTree: `nav2_mission/
├── config/
│   └── nav2_params.yaml  # inflation_radius > robot_radius, footprint
├── maps/
│   └── map.yaml
└── scripts/
    └── patrol_waypoints.py`,
    implementationSteps: [
      {
        phase: 'Tune robot footprint & inflation',
        detail: 'Set `robot_radius` (or polygon `footprint`) accurately, then set `inflation_radius >= robot_radius + 0.15 m` on both local and global costmaps so paths clear corners cleanly.',
      },
      {
        phase: 'Wait for Nav2 lifecycle active',
        detail: 'Call `navigator.waitUntilNav2Active()` before sending goals. Sending poses while AMCL/planner are `inactive` fails silently.',
      },
      {
        phase: 'Send sequential waypoints & monitor feedback',
        detail: 'Submit 3 `PoseStamped` goals in `map` frame using `goThroughPoses()`. Log `distance_remaining` feedback and test dynamic obstacle placement to confirm replanning/recovery.',
      },
    ],
    verificationCommands: [
      'ros2 launch nav2_bringup tb3_simulation_launch.py',
      'python3 scripts/patrol_waypoints.py',
      'ros2 action list | grep navigate',
    ],
    acceptanceCriteria: [
      'Completes all 3 waypoints with `TaskResult.SUCCEEDED`.',
      'Maintains safe clearance around walls and dynamic obstacle without clipping.',
      'Recovers or cleanly reports `FAILED` if goal is placed inside an obstacle.',
    ],
    pitfalls: [
      'Setting `inflation_radius` smaller than `robot_radius` causes paths to scrape straight through walls.',
      'Forgetting `pose.header.frame_id = "map"` or leaving stale timestamps drops goals immediately.',
    ],
  },
};
