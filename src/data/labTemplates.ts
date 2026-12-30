import type { ExerciseEvaluationRule } from '../types/learning';

export interface CodeTemplate {
  id: string;
  title: string;
  track: 'rust' | 'ros2' | 'integrated';
  language: 'rust' | 'python' | 'yaml';
  description: string;
  code: string;
  rules: ExerciseEvaluationRule[];
}

export const CODE_LAB_TEMPLATES: CodeTemplate[] = [
  {
    id: 'ownership-fix',
    title: 'Safe Sensor Slice Average',
    track: 'rust',
    language: 'rust',
    description: 'Compute an average over a borrowed `&[f32]` slice while guarding against empty inputs and avoiding `.unwrap()`.',
    code: `pub fn safe_mean(samples: &[f32]) -> Option<f32> {
    if samples.is_empty() {
        return None;
    }
    let sum: f32 = samples.iter().sum();
    Some(sum / samples.len() as f32)
}`,
    rules: [
      {
        id: 'slice-param',
        label: 'Borrow input as slice `&[f32]`',
        pattern: 'samples\\s*:\\s*&\\[f32\\]',
        mustMatch: true,
        diagnostic: 'Accept `&[f32]` instead of taking ownership of a `Vec<f32>`.',
        category: 'compiler',
      },
      {
        id: 'empty-guard',
        label: 'Guard against empty slice division by zero',
        pattern: 'is_empty\\s*\\(',
        mustMatch: true,
        diagnostic: 'Check `samples.is_empty()` before dividing by `samples.len()`.',
        category: 'logical',
      },
      {
        id: 'no-unwrap',
        label: 'Avoid `.unwrap()`',
        pattern: '\\.unwrap\\s*\\(',
        mustMatch: false,
        diagnostic: 'Remove `.unwrap()` and return `Option<f32>` safely.',
        category: 'runtime',
      },
    ],
  },
  {
    id: 'error-propagation',
    title: 'Replace `.unwrap()` with `?`',
    track: 'rust',
    language: 'rust',
    description: 'Refactor a brittle baud-rate parser to propagate `ParseIntError` explicitly.',
    code: `pub fn parse_baud(raw: &str) -> Result<u32, std::num::ParseIntError> {
    // Try replacing .unwrap() with ?
    let baud = raw.trim().parse::<u32>().unwrap();
    Ok(baud)
}`,
    rules: [
      {
        id: 'no-unwrap',
        label: 'No `.unwrap()` panics',
        pattern: '\\.unwrap\\s*\\(',
        mustMatch: false,
        diagnostic: 'Found `.unwrap()`, which panics if `raw` is malformed.',
        category: 'runtime',
      },
      {
        id: 'uses-question',
        label: 'Propagate error with `?`',
        pattern: 'parse::<u32>\\(\\)\\?',
        mustMatch: true,
        diagnostic: 'Add `?` after `.parse::<u32>()` to propagate the error cleanly.',
        category: 'compiler',
      },
    ],
  },
  {
    id: 'safety-gate',
    title: 'AMR Velocity Safety Gate',
    track: 'integrated',
    language: 'rust',
    description: 'Enforce fault stop and finite IEEE-754 bounds before sending motor velocity commands.',
    code: `pub fn gate_linear_velocity(vx: f64, fault_active: bool, max_v: f64) -> f64 {
    if fault_active || !vx.is_finite() {
        return 0.0;
    }
    vx.clamp(-max_v.abs(), max_v.abs())
}`,
    rules: [
      {
        id: 'checks-fault',
        label: 'Check `fault_active` flag',
        pattern: 'if\\s+.*fault_active',
        mustMatch: true,
        diagnostic: 'Return `0.0` immediately when `fault_active` is set.',
        category: 'logical',
      },
      {
        id: 'checks-finite',
        label: 'Verify `vx.is_finite()`',
        pattern: 'is_finite\\s*\\(',
        mustMatch: true,
        diagnostic: 'Guard against `NaN` or `Inf` with `vx.is_finite()`.',
        category: 'runtime',
      },
      {
        id: 'clamps-output',
        label: 'Clamp output velocity',
        pattern: '\\.clamp\\s*\\(',
        mustMatch: true,
        diagnostic: 'Use `.clamp()` to enforce actuator limits.',
        category: 'logical',
      },
    ],
  },
  {
    id: 'ros2-qos-yaml',
    title: 'ROS 2 Node Parameter YAML',
    track: 'ros2',
    language: 'yaml',
    description: 'Inspect standard ROS 2 YAML parameter nesting including `use_sim_time` for simulation replay.',
    code: `slam_mapper:
  ros__parameters:
    use_sim_time: true
    map_frame: "map"
    odom_frame: "odom"
    base_frame: "base_link"
    resolution: 0.05`,
    rules: [
      {
        id: 'ros-params-key',
        label: 'Contains `ros__parameters:` section',
        pattern: 'ros__parameters\\s*:',
        mustMatch: true,
        diagnostic: 'ROS 2 parameter YAML files require the double-underscore `ros__parameters:` key.',
        category: 'config',
      },
      {
        id: 'sim-time',
        label: 'Configures `use_sim_time`',
        pattern: 'use_sim_time\\s*:\\s*(true|false)',
        mustMatch: true,
        diagnostic: 'Include boolean `use_sim_time` for explicit clock source configuration.',
        category: 'config',
      },
    ],
  },
  {
    id: 'serde-config',
    title: 'Strict serde Robot Config',
    track: 'rust',
    language: 'rust',
    description: 'Prevent silent YAML/JSON typo bugs by deriving Deserialize with `deny_unknown_fields`.',
    code: `use serde::Deserialize;

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct DriveLimits {
    pub max_linear_mps: f64,
    pub max_angular_rad: f64,
}`,
    rules: [
      {
        id: 'serde-derive',
        label: 'Derives `Deserialize`',
        pattern: 'derive\\(.*Deserialize',
        mustMatch: true,
        diagnostic: 'Derive `Deserialize` to parse configuration files safely.',
        category: 'compiler',
      },
      {
        id: 'deny-unknown',
        label: 'Rejects unknown fields',
        pattern: 'deny_unknown_fields',
        mustMatch: true,
        diagnostic: 'Add `#[serde(deny_unknown_fields)]` so typos fail loudly at startup.',
        category: 'config',
      },
    ],
  },
  {
    id: 'tokio-heartbeat',
    title: 'Async tokio Sensor Loop',
    track: 'rust',
    language: 'rust',
    description: 'Build a fixed-rate heartbeat loop using `MissedTickBehavior::Skip` without blocking threads.',
    code: `use tokio::time::{Duration, MissedTickBehavior, interval};

pub async fn heartbeat_loop() {
    let mut tick = interval(Duration::from_millis(50));
    tick.set_missed_tick_behavior(MissedTickBehavior::Skip);
    tick.tick().await;
}`,
    rules: [
      {
        id: 'no-std-sleep',
        label: 'No blocking `std::thread::sleep`',
        pattern: 'thread::sleep',
        mustMatch: false,
        diagnostic: 'Replace blocking `std::thread::sleep` with `tokio::time::interval` or `sleep`.',
        category: 'runtime',
      },
      {
        id: 'skip-missed',
        label: 'Uses `MissedTickBehavior::Skip`',
        pattern: 'MissedTickBehavior::Skip',
        mustMatch: true,
        diagnostic: 'Set `MissedTickBehavior::Skip` to avoid burst catch-up commands.',
        category: 'logical',
      },
    ],
  },
  {
    id: 'nalgebra-transform',
    title: 'nalgebra SE(2) Frame Composition',
    track: 'integrated',
    language: 'rust',
    description: 'Compose `map -> base_link -> laser_link` rigid transforms in the correct right-to-left order.',
    code: `use nalgebra::{Isometry2, Point2};

pub fn laser_hit_in_map(
    t_map_base: Isometry2<f64>,
    t_base_laser: Isometry2<f64>,
    p_laser: Point2<f64>,
) -> Point2<f64> {
    (t_map_base * t_base_laser) * p_laser
}`,
    rules: [
      {
        id: 'isometry-type',
        label: 'Uses `Isometry2<f64>`',
        pattern: 'Isometry2<f64>',
        mustMatch: true,
        diagnostic: 'Use `Isometry2<f64>` for rigid-body 2D robot pose transforms.',
        category: 'compiler',
      },
      {
        id: 'compose-order',
        label: 'Composes `t_map_base * t_base_laser`',
        pattern: 't_map_base\\s*\\*\\s*t_base_laser',
        mustMatch: true,
        diagnostic: 'Multiply `t_map_base * t_base_laser` so adjacent frame subscripts cancel.',
        category: 'logical',
      },
    ],
  },
];
