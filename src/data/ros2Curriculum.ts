import type { Lesson } from '../types/learning';

export const ROS2_LESSONS: Lesson[] = [
  {
    id: 'ros-workspaces-packages',
    track: 'ros2',
    unitId: 'ros-u1',
    unitTitle: 'Workspaces, Packages & Nodes',
    unitOrder: 1,
    order: 1,
    title: 'Workspaces, `colcon`, and Package Structure',
    summary: 'Organize overlays safely with `colcon build`, `ament_cmake`, `ament_python`, and environment sourcing.',
    objective: 'Differentiate underlay vs. overlay workspaces and diagnose missing environment sourcing errors.',
    prerequisites: [],
    estimatedMinutes: 8,
    xpReward: 40,
    level: 'Foundations',
    ros2Compatibility: {
      humble: 'core',
      iron: 'core',
      jazzy: 'core',
      note: 'Supported consistently across Humble (Ubuntu 22.04 LTS), Iron (EOL Dec 2024), and Jazzy (Ubuntu 24.04 LTS).',
    },
    concepts: ['colcon', 'ament_cmake', 'ament_python', 'overlay', 'underlay', 'package.xml'],
    sections: [
      {
        heading: 'Underlay and Overlay Model',
        body: 'The installed ROS 2 distribution (e.g., `/opt/ros/jazzy/setup.bash`) is your underlay. Your workspace (`~/ros2_ws/install/setup.bash`) is an overlay that shadows matching packages while inheriting everything else from the underlay. Always source the underlay before building your overlay.',
      },
      {
        heading: 'Package Anatomy',
        body: 'Every ROS 2 package declares dependencies and build type in `package.xml`. C++ packages use `CMakeLists.txt` with `ament_cmake`; Python packages use `setup.py` / `setup.cfg` with `ament_python`. Note that custom message/interface packages require `ament_cmake` with `rosidl_default_generators`.',
      },
    ],
    example: {
      title: 'Standard overlay build and source sequence',
      language: 'bash',
      code: `source /opt/ros/jazzy/setup.bash
cd ~/ros2_ws
colcon build --symlink-install --packages-select lidar_bringup
source install/setup.bash`,
      annotation: '`--symlink-install` lets Python and launch/YAML edits take effect without rebuilding every time.',
    },
    errorDistinctions: [
      {
        category: 'config',
        symptom: 'Package not found when running `ros2 run`',
        cause: 'Forgot to source `install/setup.bash` in the current shell.',
        resolution: 'Run `source install/setup.bash` from the workspace root.',
      },
    ],
    completionCriteria: 'Explain overlay sourcing and package build type constraints.',
    exercises: [
      {
        id: 'ros-ws-ex1',
        kind: 'multiple_choice',
        prompt: 'Which build type is required for a package that generates custom `.msg`, `.srv`, or `.action` interfaces?',
        options: [
          { id: 'a', label: '`ament_cmake` (with `rosidl_default_generators`)' },
          { id: 'b', label: '`ament_python` only' },
          { id: 'c', label: 'No `package.xml` is needed' },
        ],
        correctOptionId: 'a',
        hint: 'ROS 2 interface code generation runs through CMake macros even when nodes are written in Python or Rust.',
        explanation: 'Custom interfaces must live in an `ament_cmake` package so `rosidl` generates language bindings for C++, Python, and downstream generators.',
        dimension: 'conceptual',
      },
    ],
  },
  {
    id: 'ros-nodes-executors',
    track: 'ros2',
    unitId: 'ros-u1',
    unitTitle: 'Workspaces, Packages & Nodes',
    unitOrder: 1,
    order: 2,
    title: 'Nodes, Callbacks, and Executors',
    summary: 'Learn how `rclcpp` / `rclpy` schedule timers, subscriptions, and service callbacks across threads.',
    objective: 'Prevent callback deadlocks by pairing callback groups with `MultiThreadedExecutor`.',
    prerequisites: ['ros-workspaces-packages'],
    estimatedMinutes: 10,
    xpReward: 45,
    level: 'Foundations',
    ros2Compatibility: {
      humble: 'core',
      iron: 'core',
      jazzy: 'core',
      note: 'Jazzy introduces EventsExecutor improvements; SingleThreadedExecutor and MultiThreadedExecutor remain standard.',
    },
    concepts: ['node', 'executor', 'callback group', 'Reentrant', 'MutuallyExclusive'],
    sections: [
      {
        heading: 'Single vs. Multi-Threaded Execution',
        body: 'By default, `SingleThreadedExecutor` runs one callback at a time. Calling a synchronous service client inside a subscription callback on the same single thread deadlocks because the executor can never dispatch the service response.',
      },
      {
        heading: 'Callback Groups',
        body: '`MutuallyExclusiveCallbackGroup` prevents parallel execution of callbacks inside the same group (reducing lock needs). `ReentrantCallbackGroup` permits concurrent callbacks on a `MultiThreadedExecutor`—essential when a callback awaits another ROS call.',
      },
    ],
    example: {
      title: 'Inspecting running nodes and parameters',
      language: 'bash',
      code: `ros2 node list
ros2 node info /slam_mapper
ros2 param list /slam_mapper`,
      annotation: 'Introspect active endpoints directly via the ROS 2 CLI before debugging code.',
    },
    completionCriteria: 'Diagnose a single-threaded executor deadlock accurately.',
    exercises: [
      {
        id: 'ros-exec-ex1',
        kind: 'error_diagnosis',
        prompt: 'A node using `SingleThreadedExecutor` hangs forever after calling `client.call()` inside a timer callback. Why?',
        options: [
          { id: 'a', label: 'The timer callback blocks the only thread, so the response callback can never execute.' },
          { id: 'b', label: 'Timers cannot call services in DDS.' },
          { id: 'c', label: 'Topics must be used instead of services for all responses.' },
        ],
        correctOptionId: 'a',
        hint: 'Consider which thread would process the incoming reply.',
        explanation: 'Use asynchronous calls (`call_async` + done callback) or place the client in a separate `CallbackGroup` with a `MultiThreadedExecutor`.',
        dimension: 'debugging',
        errorCategory: 'runtime',
      },
    ],
  },
  {
    id: 'ros-topics-services-actions',
    track: 'ros2',
    unitId: 'ros-u2',
    unitTitle: 'Communication & Interfaces',
    unitOrder: 2,
    order: 1,
    title: 'Topics, Services, and Actions',
    summary: 'Select the right communication primitive for continuous streams, quick RPCs, and long-running goals.',
    objective: 'Match streaming, request/response, and preemptable feedback workflows to Topics, Services, and Actions.',
    prerequisites: ['ros-nodes-executors'],
    estimatedMinutes: 11,
    xpReward: 55,
    level: 'Core',
    ros2Compatibility: {
      humble: 'core',
      iron: 'core',
      jazzy: 'core',
      note: 'Core communication primitives are Tier-1 stable across all supported distributions.',
    },
    concepts: ['topic', 'publisher', 'subscriber', 'service', 'client', 'action', 'feedback'],
    sections: [
      {
        heading: 'Three Distinct Patterns',
        body: 'Topics are many-to-many asynchronous streams ideal for sensor data (`/scan`, `/imu`, `/odom`). Services are synchronous/async request-reply RPCs for short operations (`/set_mode`, `/reset_odom`). Actions wrap goal/feedback/result topics and services for long-running, cancelable tasks (`/navigate_to_pose`).',
      },
    ],
    example: {
      title: 'CLI inspection for topics, services, and actions',
      language: 'bash',
      code: `ros2 topic hz /scan
ros2 interface show nav_msgs/msg/OccupancyGrid
ros2 action list -t`,
      annotation: 'Always inspect the exact interface definition and publish rate before wiring downstream consumers.',
    },
    completionCriteria: 'Choose the proper primitive for three robotics scenarios.',
    exercises: [
      {
        id: 'ros-comm-ex1',
        kind: 'multiple_choice',
        prompt: 'An autonomous robot needs to drive 15 meters to a loading dock while reporting remaining distance and supporting emergency cancellation. Which primitive fits best?',
        options: [
          { id: 'a', label: 'Action', detail: 'Supports goal acceptance, continuous feedback, cancellation, and final result.' },
          { id: 'b', label: 'Service', detail: 'Blocks without native feedback or cancellation semantics.' },
          { id: 'c', label: 'Static parameter', detail: 'Intended for node configuration, not motion execution.' },
        ],
        correctOptionId: 'a',
        hint: 'Long-running + periodic feedback + cancelability.',
        explanation: 'ROS 2 Actions are specifically built for preemptable, long-running tasks with continuous progress feedback.',
        dimension: 'application',
      },
    ],
  },
  {
    id: 'ros-qos-dds',
    track: 'ros2',
    unitId: 'ros-u2',
    unitTitle: 'Communication & Interfaces',
    unitOrder: 2,
    order: 2,
    title: 'DDS Discovery and QoS Compatibility',
    summary: 'Prevent silent topic disconnects by mastering Reliability, Durability, History, and Liveliness policies.',
    objective: 'Apply Request-Offered (RxO) QoS matching rules to sensor streams and latched maps.',
    prerequisites: ['ros-topics-services-actions'],
    estimatedMinutes: 12,
    xpReward: 60,
    isCheckpoint: true,
    level: 'Core',
    ros2Compatibility: {
      humble: 'core',
      iron: 'core',
      jazzy: 'core',
      note: 'Fast DDS is default in Humble/Iron/Jazzy; Cyclone DDS (`rmw_cyclonedds_cpp`) is a widely used Tier-1 alternative.',
    },
    concepts: ['QoS', 'DDS', 'Reliable', 'Best Effort', 'Transient Local', 'Volatile', 'RxO'],
    sections: [
      {
        heading: 'Why Subscribers Receive Zero Messages',
        body: 'In DDS, a publisher and subscriber with identical topic name and message type will silently fail to exchange data if their QoS policies are incompatible. For example, a `Best Effort` sensor publisher cannot satisfy a `Reliable` subscriber.',
      },
      {
        heading: 'Typical Profiles',
        body: 'High-rate LiDAR/camera streams use `SensorDataQoS` (`Best Effort`, `Volatile`, small depth) to avoid retransmission head-of-line blocking. Static maps (`/map`) use `Reliable` + `Transient Local` so late-joining navigation nodes receive the latest map immediately.',
      },
    ],
    example: {
      title: 'Checking QoS mismatches with the CLI',
      language: 'bash',
      code: `ros2 topic info /scan --verbose`,
      annotation: 'Verbose topic info prints the exact Reliability, Durability, History, and Liveliness profile for every publisher and subscriber.',
    },
    completionCriteria: 'Diagnose a QoS mismatch and identify the correct profile for `/map`.',
    exercises: [
      {
        id: 'ros-qos-ex1',
        kind: 'multiple_choice',
        prompt: 'A publisher offers `Best Effort` + `Volatile`. A subscriber requests `Reliable` + `Volatile`. What happens?',
        options: [
          { id: 'a', label: 'No messages are delivered due to an RxO Reliability mismatch.' },
          { id: 'b', label: 'Messages arrive with automatic TCP retries.' },
          { id: 'c', label: 'DDS downgrades the subscriber automatically.' },
        ],
        correctOptionId: 'a',
        hint: 'Publishers must offer at least what subscribers request.',
        explanation: 'A `Best Effort` offer cannot satisfy a `Reliable` request under DDS RxO rules. Switch the subscriber to `Best Effort` (or the publisher to `Reliable`).',
        dimension: 'debugging',
        errorCategory: 'config',
      },
      {
        id: 'ros-qos-ex2',
        kind: 'multiple_choice',
        prompt: 'Which Durability policy ensures a late-joining Nav2 node still receives the already-published `/map`?',
        options: [
          { id: 'a', label: '`Volatile`' },
          { id: 'b', label: '`Transient Local`', detail: 'Publisher retains recent samples for late subscribers.' },
        ],
        correctOptionId: 'b',
        hint: 'This is the ROS 2 equivalent of ROS 1 latching.',
        explanation: '`Transient Local` durability instructs the publisher to cache samples according to its History depth and send them to late-joining compatible subscribers.',
        dimension: 'conceptual',
      },
    ],
  },
  {
    id: 'ros-launch-params-lifecycle',
    track: 'ros2',
    unitId: 'ros-u3',
    unitTitle: 'System Architecture & Operations',
    unitOrder: 3,
    order: 1,
    title: 'Launch Files, Parameters, and Lifecycle Nodes',
    summary: 'Orchestrate multi-node bringup cleanly and manage deterministic startup/shutdown transitions.',
    objective: 'Map the managed lifecycle states (`Unconfigured`, `Inactive`, `Active`, `Finalized`).',
    prerequisites: ['ros-qos-dds'],
    estimatedMinutes: 11,
    xpReward: 55,
    level: 'Systems',
    ros2Compatibility: {
      humble: 'core',
      iron: 'core',
      jazzy: 'core',
      note: 'Managed lifecycle nodes power Nav2 servers across Humble, Iron, and Jazzy.',
    },
    concepts: ['launch', 'parameters', 'lifecycle', 'configure', 'activate', 'deactivate'],
    sections: [
      {
        heading: 'Deterministic Bringup with Lifecycle Nodes',
        body: 'Normal nodes begin publishing immediately on startup before hardware or peer nodes are ready. Lifecycle (managed) nodes separate creation from execution via explicit transitions: `configure` -> `Inactive`, `activate` -> `Active`, `deactivate`, `cleanup`, and `shutdown`.',
      },
    ],
    example: {
      title: 'Minimal Python launch description',
      language: 'python',
      code: `from launch import LaunchDescription
from launch_ros.actions import Node

def generate_launch_description():
    return LaunchDescription([
        Node(
            package='my_lidar',
            executable='lidar_driver',
            name='lidar_driver',
            parameters=[{'frame_id': 'laser_link', 'scan_hz': 10.0}],
            output='screen',
        )
    ])`,
      annotation: 'Python launch files allow conditional arguments, remappings, and lifecycle event handlers.',
    },
    completionCriteria: 'Identify the correct lifecycle transition sequence.',
    exercises: [
      {
        id: 'ros-lc-ex1',
        kind: 'multiple_choice',
        prompt: 'Which transition moves a freshly created `Unconfigured` lifecycle node into `Inactive`?',
        options: [
          { id: 'a', label: '`configure`' },
          { id: 'b', label: '`activate`' },
          { id: 'c', label: '`cleanup`' },
        ],
        correctOptionId: 'a',
        hint: 'Resources and publishers are created before they start transmitting.',
        explanation: 'Calling `configure` allocates memory, declares parameters, and transitions `Unconfigured` -> `Inactive`. `activate` then moves `Inactive` -> `Active`.',
        dimension: 'conceptual',
      },
    ],
  },
  {
    id: 'ros-tf2-urdf',
    track: 'ros2',
    unitId: 'ros-u3',
    unitTitle: 'System Architecture & Operations',
    unitOrder: 3,
    order: 2,
    title: 'TF2 Coordinate Frames, URDF, and Xacro',
    summary: 'Maintain mathematically valid rigid-body transform trees from `map` down to every sensor frame.',
    objective: 'Apply REP-105 conventions (`map -> odom -> base_link`) and recognize static vs. dynamic transforms.',
    prerequisites: ['ros-launch-params-lifecycle'],
    estimatedMinutes: 12,
    xpReward: 60,
    level: 'Systems',
    ros2Compatibility: {
      humble: 'core',
      iron: 'core',
      jazzy: 'core',
      note: 'REP-105 frame conventions and `robot_state_publisher` are standard across all ROS 2 releases.',
    },
    concepts: ['TF2', 'URDF', 'Xacro', 'REP-105', 'map', 'odom', 'base_link'],
    sections: [
      {
        heading: 'The REP-105 Transform Hierarchy',
        body: 'In a mobile robot, `odom` is continuous and drift-prone (wheel encoders/IMU). `map` is globally accurate but may jump when SLAM corrects loop closures. Every frame in TF2 has exactly one parent—cycles or dual parents break tree lookup.',
      },
      {
        heading: 'URDF & Xacro',
        body: 'URDF defines rigid links and joints in XML. Xacro extends URDF with macros and math expressions to avoid duplicated wheel or arm definitions. `robot_state_publisher` reads the URDF and broadcasts static transforms to `/tf_static`.',
      },
    ],
    example: {
      title: 'Inspecting frame relationships from the CLI',
      language: 'bash',
      code: `ros2 run tf2_ros tf2_echo map laser_link
ros2 run tf2_tools view_frames`,
      annotation: 'Use `tf2_echo` to verify real-time translation and rotation between any two connected frames.',
    },
    completionCriteria: 'Explain the single-parent invariant and REP-105 roles.',
    exercises: [
      {
        id: 'ros-tf-ex1',
        kind: 'multiple_choice',
        prompt: 'Under REP-105, which transform is responsible for correcting accumulated odometry drift (potentially with discrete jumps)?',
        options: [
          { id: 'a', label: '`map -> odom`' },
          { id: 'b', label: '`base_link -> laser_link`' },
          { id: 'c', label: '`odom -> base_link` static broadcaster' },
        ],
        correctOptionId: 'a',
        hint: 'Odometry itself must remain locally smooth for controllers.',
        explanation: 'Localization nodes publish `map -> odom` so `odom -> base_link` stays smooth while global pose stays drift-free.',
        dimension: 'application',
      },
    ],
  },
  {
    id: 'ros-nav2-slam-sim',
    track: 'ros2',
    unitId: 'ros-u4',
    unitTitle: 'Navigation, Tooling & Deployment',
    unitOrder: 4,
    order: 1,
    title: 'Nav2, SLAM, Gazebo, RViz2, and rosbag2',
    summary: 'Connect mapping, localization, simulation, visualization, and deterministic bag replay.',
    objective: 'Distinguish Tier-1 core ROS 2 tools from ecosystem packages and debug playback using `/clock`.',
    prerequisites: ['ros-tf2-urdf'],
    estimatedMinutes: 13,
    xpReward: 70,
    isCheckpoint: true,
    level: 'Applied',
    ros2Compatibility: {
      humble: 'core',
      iron: 'community',
      jazzy: 'core',
      note: 'Gazebo Harmonic pairs officially with Jazzy; Fortress pairs with Humble. Nav2 and slam_toolbox are widely deployed community/ecosystem stacks.',
    },
    concepts: ['Nav2', 'SLAM', 'rosbag2', 'RViz2', 'Gazebo', 'use_sim_time'],
    sections: [
      {
        heading: 'Visualization vs. Simulation',
        body: 'RViz2 visualizes live topics, point clouds, and TF trees—it does not run physics. Gazebo simulates rigid-body physics, collisions, and synthetic sensors. During bag replay or Gazebo runs, set `use_sim_time: true` so every node reads timestamps from `/clock`.',
      },
      {
        heading: 'Deployment & Reproducibility',
        body: 'Use `rosbag2` (SQLite3 in Humble, MCAP default in Jazzy/Iron) to capture field runs for regression testing. Containerize runtime environments and pin DDS XML profiles (`CYCLONEDDS_URI` / `FASTRTPS_DEFAULT_PROFILES_FILE`) when deploying across multi-robot networks.',
      },
    ],
    example: {
      title: 'Recording and replaying sensor data with simulated clock',
      language: 'bash',
      code: `ros2 bag record -s mcap /scan /odom /tf /tf_static
ros2 bag play my_run --clock`,
      annotation: 'MCAP is the default storage plugin in ROS 2 Jazzy, supporting indexed fast seeking and embedded schemas.',
    },
    completionCriteria: 'Correctly configure simulation time and distinguish RViz2 from Gazebo.',
    exercises: [
      {
        id: 'ros-nav-ex1',
        kind: 'multiple_choice',
        prompt: 'You replay a recorded bag with `--clock`, but TF lookups report "extrapolation into the future/past" against wall time. What parameter is missing on your node?',
        options: [
          { id: 'a', label: '`use_sim_time: true`' },
          { id: 'b', label: '`enable_wall_clock: true`' },
          { id: 'c', label: '`durability: transient_local`' },
        ],
        correctOptionId: 'a',
        hint: 'Nodes default to system wall time unless told to subscribe to `/clock`.',
        explanation: 'Setting `use_sim_time: true` synchronizes ROS timers and TF2 buffers with the `/clock` topic emitted by Gazebo or `ros2 bag play --clock`.',
        dimension: 'debugging',
        errorCategory: 'config',
      },
    ],
  },
];
