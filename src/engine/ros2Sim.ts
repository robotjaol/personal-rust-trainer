import type {
  ActionState,
  QosProfile,
  SimNode,
  TfFrame,
} from '../types/learning';

export interface QosCompatibility {
  compatible: boolean;
  reasons: string[];
}

/**
 * Evaluates ROS 2 / DDS Request-Offered (RxO) QoS compatibility rules.
 * Based on OMG DDS 1.4 & ROS 2 Humble/Iron/Jazzy rmw semantics:
 * - Reliability: Reliable pub matches Reliable or Best Effort sub; Best Effort pub cannot satisfy Reliable sub.
 * - Durability: Transient Local pub matches Transient Local or Volatile sub; Volatile pub cannot satisfy Transient Local sub.
 * - Liveliness: Manual-by-topic pub satisfies Automatic or Manual sub; Automatic pub cannot satisfy Manual-by-topic sub.
 */
export function checkQosCompatibility(pub: QosProfile, sub: QosProfile): QosCompatibility {
  const reasons: string[] = [];

  if (pub.reliability === 'best_effort' && sub.reliability === 'reliable') {
    reasons.push(
      'Reliability mismatch: Publisher offers Best Effort, but Subscriber requests Reliable.'
    );
  }
  if (pub.durability === 'volatile' && sub.durability === 'transient_local') {
    reasons.push(
      'Durability mismatch: Publisher offers Volatile, but Subscriber requests Transient Local.'
    );
  }
  if (pub.liveliness === 'automatic' && sub.liveliness === 'manual_by_topic') {
    reasons.push(
      'Liveliness mismatch: Publisher offers Automatic, but Subscriber requests Manual by Topic.'
    );
  }
  if (sub.depth <= 0 || pub.depth <= 0) {
    reasons.push('History depth must be at least 1 message.');
  }

  return {
    compatible: reasons.length === 0,
    reasons,
  };
}

export interface ComputedTopicEdge {
  id: string;
  topic: string;
  msgType: string;
  fromNodeId: string;
  fromNodeName: string;
  toNodeId: string;
  toNodeName: string;
  compatible: boolean;
  reasons: string[];
  typeMatch: boolean;
  pubQos: QosProfile;
  subQos: QosProfile;
}

export function computeGraphEdges(nodes: SimNode[]): ComputedTopicEdge[] {
  const edges: ComputedTopicEdge[] = [];
  for (const pubNode of nodes) {
    for (const pub of pubNode.publishers) {
      for (const subNode of nodes) {
        if (pubNode.id === subNode.id) continue;
        for (const sub of subNode.subscribers) {
          if (pub.topic !== sub.topic) continue;
          const typeMatch = pub.msgType === sub.msgType;
          const qos = checkQosCompatibility(pub.qos, sub.qos);
          const reasons = typeMatch
            ? qos.reasons
            : [
                `Message type mismatch: ${pub.msgType} vs ${sub.msgType}.`,
                ...qos.reasons,
              ];
          edges.push({
            id: `${pubNode.id}:${pub.id}->${subNode.id}:${sub.id}`,
            topic: pub.topic,
            msgType: pub.msgType,
            fromNodeId: pubNode.id,
            fromNodeName: pubNode.name,
            toNodeId: subNode.id,
            toNodeName: subNode.name,
            compatible: typeMatch && qos.compatible,
            reasons,
            typeMatch,
            pubQos: pub.qos,
            subQos: sub.qos,
          });
        }
      }
    }
  }
  return edges;
}

export interface ComputedTransform2D {
  frameId: string;
  name: string;
  parentId: string | null;
  worldX: number;
  worldY: number;
  worldYawDeg: number;
  depth: number;
}

export function normalizeDeg(deg: number): number {
  let d = deg % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return Number(d.toFixed(1));
}

/**
 * Composes 2D rigid-body transforms along the TF2 tree from root to leaves.
 */
export function computeTfWorldTransforms(frames: TfFrame[]): ComputedTransform2D[] {
  const byId = new Map(frames.map((f) => [f.id, f]));
  const memo = new Map<string, ComputedTransform2D>();

  function resolve(frame: TfFrame, visiting: Set<string>): ComputedTransform2D {
    const cached = memo.get(frame.id);
    if (cached) return cached;
    if (visiting.has(frame.id)) {
      return {
        frameId: frame.id,
        name: frame.name,
        parentId: frame.parentId,
        worldX: frame.x,
        worldY: frame.y,
        worldYawDeg: normalizeDeg(frame.yawDeg),
        depth: 0,
      };
    }

    visiting.add(frame.id);
    const parent = frame.parentId ? byId.get(frame.parentId) : undefined;
    if (!parent) {
      const rootResult: ComputedTransform2D = {
        frameId: frame.id,
        name: frame.name,
        parentId: null,
        worldX: Number(frame.x.toFixed(3)),
        worldY: Number(frame.y.toFixed(3)),
        worldYawDeg: normalizeDeg(frame.yawDeg),
        depth: 0,
      };
      memo.set(frame.id, rootResult);
      return rootResult;
    }

    const p = resolve(parent, visiting);
    const rad = (p.worldYawDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const worldX = p.worldX + frame.x * cos - frame.y * sin;
    const worldY = p.worldY + frame.x * sin + frame.y * cos;
    const result: ComputedTransform2D = {
      frameId: frame.id,
      name: frame.name,
      parentId: frame.parentId,
      worldX: Number(worldX.toFixed(3)),
      worldY: Number(worldY.toFixed(3)),
      worldYawDeg: normalizeDeg(p.worldYawDeg + frame.yawDeg),
      depth: p.depth + 1,
    };
    memo.set(frame.id, result);
    return result;
  }

  return frames.map((f) => resolve(f, new Set()));
}

export function transitionActionState(
  current: ActionState,
  event: 'send_goal' | 'start_exec' | 'cancel' | 'succeed' | 'abort' | 'reset'
): ActionState {
  if (event === 'reset') return 'idle';
  switch (current) {
    case 'idle':
      return event === 'send_goal' ? 'accepted' : current;
    case 'accepted':
      if (event === 'start_exec') return 'executing';
      if (event === 'cancel') return 'canceled';
      if (event === 'abort') return 'aborted';
      return current;
    case 'executing':
      if (event === 'cancel') return 'canceling';
      if (event === 'succeed') return 'succeeded';
      if (event === 'abort') return 'aborted';
      return current;
    case 'canceling':
      if (event === 'cancel' || event === 'succeed') return 'canceled';
      if (event === 'abort') return 'aborted';
      return current;
    default:
      return current;
  }
}

export const INITIAL_SIM_NODES: SimNode[] = [
  {
    id: 'n-lidar',
    name: 'lidar_driver',
    namespace: '/sensors',
    language: 'rust',
    x: 110,
    y: 95,
    publishers: [
      {
        id: 'p-scan',
        topic: '/scan',
        msgType: 'sensor_msgs/msg/LaserScan',
        qos: {
          reliability: 'best_effort',
          durability: 'volatile',
          depth: 5,
          liveliness: 'automatic',
        },
      },
    ],
    subscribers: [],
  },
  {
    id: 'n-slam',
    name: 'slam_mapper',
    namespace: '/navigation',
    language: 'cpp',
    x: 395,
    y: 95,
    publishers: [
      {
        id: 'p-map',
        topic: '/map',
        msgType: 'nav_msgs/msg/OccupancyGrid',
        qos: {
          reliability: 'reliable',
          durability: 'transient_local',
          depth: 1,
          liveliness: 'automatic',
        },
      },
    ],
    subscribers: [
      {
        id: 's-scan',
        topic: '/scan',
        msgType: 'sensor_msgs/msg/LaserScan',
        qos: {
          reliability: 'best_effort',
          durability: 'volatile',
          depth: 5,
          liveliness: 'automatic',
        },
      },
    ],
  },
  {
    id: 'n-monitor',
    name: 'telemetry_bridge',
    namespace: '/diagnostics',
    language: 'rust',
    x: 395,
    y: 255,
    publishers: [
      {
        id: 'p-diag',
        topic: '/diagnostics',
        msgType: 'diagnostic_msgs/msg/DiagnosticArray',
        qos: {
          reliability: 'reliable',
          durability: 'volatile',
          depth: 10,
          liveliness: 'automatic',
        },
      },
    ],
    subscribers: [
      {
        id: 's-scan-mon',
        topic: '/scan',
        msgType: 'sensor_msgs/msg/LaserScan',
        qos: {
          reliability: 'reliable',
          durability: 'volatile',
          depth: 10,
          liveliness: 'automatic',
        },
      },
    ],
  },
  {
    id: 'n-nav',
    name: 'nav_controller',
    namespace: '/navigation',
    language: 'cpp',
    x: 685,
    y: 175,
    publishers: [
      {
        id: 'p-cmd',
        topic: '/cmd_vel',
        msgType: 'geometry_msgs/msg/Twist',
        qos: {
          reliability: 'reliable',
          durability: 'volatile',
          depth: 10,
          liveliness: 'automatic',
        },
      },
    ],
    subscribers: [
      {
        id: 's-map',
        topic: '/map',
        msgType: 'nav_msgs/msg/OccupancyGrid',
        qos: {
          reliability: 'reliable',
          durability: 'transient_local',
          depth: 1,
          liveliness: 'automatic',
        },
      },
      {
        id: 's-diag',
        topic: '/diagnostics',
        msgType: 'diagnostic_msgs/msg/DiagnosticArray',
        qos: {
          reliability: 'reliable',
          durability: 'volatile',
          depth: 10,
          liveliness: 'automatic',
        },
      },
    ],
  },
];

export const INITIAL_TF_FRAMES: TfFrame[] = [
  {
    id: 'map',
    name: 'map',
    parentId: null,
    x: 0,
    y: 0,
    yawDeg: 0,
    description: 'Fixed global world reference frame.',
  },
  {
    id: 'odom',
    name: 'odom',
    parentId: 'map',
    x: 0.4,
    y: 0.2,
    yawDeg: 8,
    description: 'Continuous odometry frame correcting drift over time.',
  },
  {
    id: 'base_link',
    name: 'base_link',
    parentId: 'odom',
    x: 1.2,
    y: 0.5,
    yawDeg: 22,
    description: 'Rigid robot chassis center on the ground plane.',
  },
  {
    id: 'laser_link',
    name: 'laser_link',
    parentId: 'base_link',
    x: 0.28,
    y: 0,
    yawDeg: 0,
    description: 'Planar 2D LiDAR optical origin mounted at the front.',
  },
  {
    id: 'camera_link',
    name: 'camera_link',
    parentId: 'base_link',
    x: 0.18,
    y: 0.14,
    yawDeg: -15,
    description: 'Front depth camera slightly offset to port.',
  },
  {
    id: 'imu_link',
    name: 'imu_link',
    parentId: 'base_link',
    x: -0.05,
    y: 0,
    yawDeg: 0,
    description: 'Inertial measurement unit near the center of mass.',
  },
];
