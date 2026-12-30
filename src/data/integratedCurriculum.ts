import type { Lesson } from '../types/learning';

export const INTEGRATED_LESSONS: Lesson[] = [
  {
    id: 'int-telemetry-pipeline',
    track: 'integrated',
    unitId: 'int-u1',
    unitTitle: 'Rust + ROS 2 Systems Integration',
    unitOrder: 1,
    order: 1,
    title: 'Zero-Allocation Telemetry Processing Node',
    summary: 'Bridge high-frequency ROS 2 sensor streams into typed Rust structs using `r2r` or `rclrs` patterns.',
    objective: 'Design a bounded telemetry aggregation stage separating pure Rust signal math from ROS middleware bindings.',
    prerequisites: ['rs-error-handling', 'ros-qos-dds'],
    estimatedMinutes: 14,
    xpReward: 75,
    level: 'Applied',
    ros2Compatibility: {
      humble: 'community',
      iron: 'experimental',
      jazzy: 'community',
      note: 'Rust ROS 2 client libraries (`rclrs` in ros2_rust, `r2r`) are community-maintained rather than Tier-1 official core packages.',
    },
    concepts: ['rclrs', 'r2r', 'telemetry', 'ring buffer', 'QoS', 'pure core'],
    sections: [
      {
        heading: 'Functional Core, Middleware Shell',
        body: 'Decouple pure Rust signal processing (filtering, checksum verification, anomaly thresholds) into a library crate with zero ROS dependencies. Keep the `rclrs` or `r2r` executable thin so 90% of logic runs instantaneously under `cargo test` without DDS or a Linux robot.',
      },
      {
        heading: 'Bounded Buffers & Backpressure',
        body: 'High-rate IMU data (200–1000 Hz) should enter a fixed-capacity ring buffer or bounded async channel (`Best Effort` QoS). When downstream disk logging stalls, overwrite oldest telemetry rather than exhausting robot RAM.',
      },
    ],
    example: {
      title: 'Pure Rust telemetry accumulator decoupled from middleware',
      language: 'rust',
      code: `pub struct BatteryStats {
    min_v: f32,
    samples: u64,
    sum_v: f64,
}

impl BatteryStats {
    pub fn push(&mut self, voltage: f32) -> Result<(), &'static str> {
        if !voltage.is_finite() || voltage <= 0.0 {
            return Err("invalid voltage sample");
        }
        self.min_v = self.min_v.min(voltage);
        self.sum_v += f64::from(voltage);
        self.samples += 1;
        Ok(())
    }
}`,
      annotation: 'Validate every incoming message at the boundary before updating statistics; test edge values (`NaN`, `0.0`, negative) with standard `cargo test`.',
    },
    completionCriteria: 'Design a clean boundary between pure Rust domain logic and ROS 2 bindings.',
    exercises: [
      {
        id: 'int-tel-ex1',
        kind: 'multiple_choice',
        prompt: 'What is the status of Rust client libraries (`rclrs` / `r2r`) inside the official ROS 2 distribution tiers?',
        options: [
          { id: 'a', label: 'Community-maintained libraries, not Tier-1 official core alongside `rclcpp`/`rclpy`.' },
          { id: 'b', label: 'Default built-in replacement for `rclcpp` in Humble.' },
          { id: 'c', label: 'Unsupported by DDS middleware.' },
        ],
        correctOptionId: 'a',
        hint: 'Be precise about official ROS 2 REP-2000 support tiers.',
        explanation: 'Both `ros2_rust` (`rclrs`) and `r2r` are active community efforts binding to the C `rcl` layer—production teams should verify distro compatibility explicitly.',
        dimension: 'conceptual',
      },
    ],
  },
  {
    id: 'int-fault-monitor',
    track: 'integrated',
    unitId: 'int-u1',
    unitTitle: 'Rust + ROS 2 Systems Integration',
    unitOrder: 1,
    order: 2,
    title: 'Robot Diagnostics & Fault Monitoring State Machine',
    summary: 'Combine Rust exhaustive enums with ROS 2 `/diagnostics` publishing and watchdog timers.',
    objective: 'Build a deterministic watchdog that escalates stale sensor topics into explicit safe-stop states.',
    prerequisites: ['int-telemetry-pipeline', 'ros-launch-params-lifecycle'],
    estimatedMinutes: 15,
    xpReward: 85,
    level: 'Applied',
    ros2Compatibility: {
      humble: 'core',
      iron: 'core',
      jazzy: 'core',
      note: '`diagnostic_msgs/msg/DiagnosticArray` is a standard core interface across all releases.',
    },
    concepts: ['diagnostics', 'watchdog', 'fail-safe', 'state machine', 'monotonic clock'],
    sections: [
      {
        heading: 'Engineering Objective & Architecture',
        body: 'A reliable autonomous mobile robot monitors sensor freshness continuously using a monotonic clock (`std::time::Instant`, never wall-clock time which can jump via NTP). If `/scan` or `/imu` exceeds its timeout window, the monitor emits a `DiagnosticStatus::ERROR` and signals the safety gate to zero velocity commands.',
      },
      {
        heading: 'Implementation Stages',
        body: '1. Define `HealthLevel` enum (`Nominal`, `Warn`, `Stale`, `Fault`). 2. Track `last_seen: Instant` per topic. 3. Evaluate transitions on a fixed timer callback. 4. Unit test timeout boundaries with injected clock durations.',
      },
    ],
    example: {
      title: 'Monotonic watchdog evaluation in Rust',
      language: 'rust',
      code: `use std::time::Duration;

#[derive(Debug, PartialEq, Eq)]
pub enum WatchdogState {
    Nominal,
    Warning,
    Fault,
}

pub fn evaluate_age(age: Duration, warn_at: Duration, fault_at: Duration) -> WatchdogState {
    if age >= fault_at {
        WatchdogState::Fault
    } else if age >= warn_at {
        WatchdogState::Warning
    } else {
        WatchdogState::Nominal
    }
}`,
      annotation: 'Pure function taking `Duration` directly—trivial to unit test with deterministic values and zero real sleeps.',
    },
    completionCriteria: 'Select monotonic timing over wall-clock timing for watchdog logic.',
    exercises: [
      {
        id: 'int-diag-ex1',
        kind: 'multiple_choice',
        prompt: 'Why must a robot watchdog compare `std::time::Instant` rather than `std::time::SystemTime`?',
        options: [
          { id: 'a', label: '`Instant` is monotonic and unaffected by NTP clock jumps or timezone changes.' },
          { id: 'b', label: '`SystemTime` cannot measure milliseconds.' },
          { id: 'c', label: '`Instant` automatically synchronizes across multiple robots over Wi-Fi.' },
        ],
        correctOptionId: 'a',
        hint: 'What happens if NTP shifts the OS clock backward by 2 seconds during navigation?',
        explanation: 'A monotonic clock guarantees elapsed intervals never jump backward or leap artificially forward.',
        dimension: 'application',
      },
    ],
  },
  {
    id: 'int-amr-architecture',
    track: 'integrated',
    unitId: 'int-u2',
    unitTitle: 'Autonomous Mobile Robot Capstone',
    unitOrder: 2,
    order: 1,
    title: 'AMR End-to-End Architecture & Verification',
    summary: 'Trace a complete Autonomous Mobile Robot pipeline from raw LiDAR packets to wheel velocity commands.',
    objective: 'Map every subsystem—driver, TF2, SLAM/Nav2, safety monitor, and DDS QoS—into a verifiable architecture.',
    prerequisites: ['int-fault-monitor', 'ros-tf2-urdf', 'ros-nav2-slam-sim'],
    estimatedMinutes: 18,
    xpReward: 100,
    isCheckpoint: true,
    level: 'Applied',
    ros2Compatibility: {
      humble: 'community',
      iron: 'experimental',
      jazzy: 'community',
      note: 'Combines core ROS 2 interfaces, Nav2 ecosystem stack, and optional community Rust driver/monitor nodes.',
    },
    concepts: ['AMR', 'TF2', 'Nav2', 'DDS', 'QoS', 'distributed robotics', 'safety gate'],
    sections: [
      {
        heading: 'Data Flow Across Subsystems',
        body: 'Rust `lidar_driver` parses UDP frames -> publishes `/scan` (`Best Effort`, `Volatile`) -> `slam_mapper` fuses `/scan` + `odom -> base_link` -> publishes `/map` (`Reliable`, `Transient Local`) + `map -> odom` -> Nav2 plans path -> emits `/cmd_vel` -> Rust `safety_gate` applies watchdog & acceleration limits before writing motor controller CAN frames.',
      },
      {
        heading: 'Assessment Criteria',
        body: 'Verify zero QoS mismatches via `ros2 topic info --verbose`, confirm a valid single-parent TF2 tree (`map -> odom -> base_link -> laser_link`), and validate emergency-stop behavior by simulating dropped `/scan` messages inside the ROS 2 Laboratory.',
      },
    ],
    example: {
      title: 'Safety velocity limiter gate',
      language: 'rust',
      code: `pub struct CmdVel {
    pub linear_x: f64,
    pub angular_z: f64,
}

pub fn gate_velocity(cmd: CmdVel, fault_active: bool, max_v: f64) -> CmdVel {
    if fault_active || !cmd.linear_x.is_finite() || !cmd.angular_z.is_finite() {
        return CmdVel { linear_x: 0.0, angular_z: 0.0 };
    }
    CmdVel {
        linear_x: cmd.linear_x.clamp(-max_v, max_v),
        angular_z: cmd.angular_z.clamp(-1.5, 1.5),
    }
}`,
      annotation: 'Guarding against `NaN`/`Inf` before motor actuation protects hardware even when upstream planners fail.',
    },
    completionCriteria: 'Verify end-to-end QoS, TF2, and fault-gate integrity.',
    exercises: [
      {
        id: 'int-amr-ex1',
        kind: 'debugging',
        prompt: 'Complete the safety gate so any `fault_active` condition zeroes `linear_x` and `angular_z` and rejects non-finite values.',
        language: 'rust',
        starterCode: `pub fn apply_gate(vx: f64, fault_active: bool, max_v: f64) -> f64 {\n    vx.clamp(-max_v, max_v)\n}`,
        solutionCode: `pub fn apply_gate(vx: f64, fault_active: bool, max_v: f64) -> f64 {\n    if fault_active || !vx.is_finite() {\n        return 0.0;\n    }\n    vx.clamp(-max_v, max_v)\n}`,
        evaluationRules: [
          {
            id: 'checks-fault',
            label: 'Return `0.0` when `fault_active` is true',
            pattern: 'if\\s+.*fault_active',
            mustMatch: true,
            diagnostic: 'Check `fault_active` before issuing any non-zero velocity command.',
            category: 'logical',
          },
          {
            id: 'checks-finite',
            label: 'Guard against NaN/Inf with `is_finite()`',
            pattern: 'is_finite\\s*\\(',
            mustMatch: true,
            diagnostic: 'Add `!vx.is_finite()` so NaN velocity commands cannot propagate to actuators.',
            category: 'runtime',
          },
        ],
        hint: 'Add an early `if fault_active || !vx.is_finite() { return 0.0; }` guard.',
        explanation: 'Fail-safe gates explicitly verify health flags and finite IEEE-754 bounds before commanding hardware.',
        dimension: 'implementation',
      },
    ],
  },
];
