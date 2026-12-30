import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  Info,
  Network,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Send,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  computeGraphEdges,
  computeTfWorldTransforms,
  INITIAL_SIM_NODES,
  INITIAL_TF_FRAMES,
  transitionActionState,
} from '../engine/ros2Sim';
import type {
  ActionState,
  DurabilityPolicy,
  ReliabilityPolicy,
  SimMessageLog,
  SimNode,
  TfFrame,
} from '../types/learning';
import { useApp } from '../state/AppContext';
import { Button, PageHeader, SegmentedTabs } from '../components/ui';

type LabTab = 'graph' | 'services' | 'tf2';

export function Ros2LabPage({ initialTab }: { initialTab?: LabTab }) {
  const { incrementLabStat, pushToast } = useApp();
  const [tab, setTab] = useState<LabTab>(initialTab || 'graph');

  // --- Graph & QoS state ---
  const [nodes, setNodes] = useState<SimNode[]>(INITIAL_SIM_NODES);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(INITIAL_SIM_NODES[0].id);
  const [logs, setLogs] = useState<SimMessageLog[]>([]);
  const [payloadText, setPayloadText] = useState('range_min=0.12m, samples=360');
  const [newNodeName, setNewNodeName] = useState('');
  const [newNodeTopic, setNewNodeTopic] = useState('/scan');
  const [newNodeRole, setNewNodeRole] = useState<'sub' | 'pub'>('sub');
  const [pulseEdgeIds, setPulseEdgeIds] = useState<Set<string>>(new Set());
  const [liveStreaming, setLiveStreaming] = useState(false);
  const [deliveredCount, setDeliveredCount] = useState(0);
  const [droppedCount, setDroppedCount] = useState(0);
  const [activeFault, setActiveFault] = useState<{
    id: string;
    title: string;
    symptom: string;
    diagnosis: string;
  } | null>(null);

  const edges = useMemo(() => computeGraphEdges(nodes), [nodes]);
  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || nodes[0],
    [nodes, selectedNodeId]
  );

  // Live pub/sub telemetry emitter when stream is toggled on
  useEffect(() => {
    if (!liveStreaming || edges.length === 0) return;
    const timer = window.setInterval(() => {
      const activeIds = new Set<string>();
      let ok = 0;
      let drop = 0;
      const now = new Date().toLocaleTimeString();
      const batch: SimMessageLog[] = [];
      for (const edge of edges) {
        if (edge.compatible) {
          activeIds.add(edge.id);
          ok += 1;
        } else {
          drop += 1;
        }
        batch.push({
          id: `${Date.now()}-${edge.id}`,
          timestamp: now,
          topic: edge.topic,
          fromNode: edge.fromNodeName,
          toNode: edge.toNodeName,
          status: edge.compatible ? 'delivered' : 'dropped_qos',
          reason: edge.compatible ? undefined : edge.reasons.join(' '),
          payload: `seq=${Math.floor(Date.now() / 100) % 9999} hz=2.0`,
        });
      }
      setPulseEdgeIds(activeIds);
      setDeliveredCount((c) => c + ok);
      setDroppedCount((c) => c + drop);
      setLogs((prev) => [...batch, ...prev].slice(0, 18));
    }, 900);
    return () => window.clearInterval(timer);
  }, [liveStreaming, edges]);

  const injectFailure = (kind: 'qos_rel' | 'qos_dur' | 'tf2_extrap' | 'tf2_cycle') => {
    if (kind === 'qos_rel') {
      setTab('graph');
      setNodes((prev) =>
        prev.map((n) => ({
          ...n,
          publishers: n.publishers.map((p) =>
            p.topic === '/scan' ? { ...p, qos: { ...p.qos, reliability: 'best_effort' } } : p
          ),
          subscribers: n.subscribers.map((s) =>
            s.topic === '/scan' ? { ...s, qos: { ...s.qos, reliability: 'reliable' } } : s
          ),
        }))
      );
      setActiveFault({
        id: 'qos_rel',
        title: 'QoS Reliability Drop',
        symptom: 'Subscriber on /scan receives 0 messages despite publisher running.',
        diagnosis: 'Publisher offers BEST_EFFORT while subscriber requests RELIABLE. Match Reliability to fix.',
      });
      pushToast('Injected QoS Reliability mismatch on /scan.', 'warning');
      return;
    }
    if (kind === 'qos_dur') {
      setTab('graph');
      setNodes((prev) =>
        prev.map((n) => ({
          ...n,
          publishers: n.publishers.map((p) =>
            p.topic === '/map' ? { ...p, qos: { ...p.qos, durability: 'volatile' } } : p
          ),
          subscribers: n.subscribers.map((s) =>
            s.topic === '/map' ? { ...s, qos: { ...s.qos, durability: 'transient_local' } } : s
          ),
        }))
      );
      setActiveFault({
        id: 'qos_dur',
        title: 'Late-Joiner Durability Miss',
        symptom: 'Late-joining subscriber never receives latched /map OccupancyGrid.',
        diagnosis: 'VOLATILE publisher cannot retain historical samples for a TRANSIENT_LOCAL subscriber.',
      });
      pushToast('Injected Durability mismatch on /map.', 'warning');
      return;
    }
    if (kind === 'tf2_extrap') {
      setTab('tf2');
      setActiveFault({
        id: 'tf2_extrap',
        title: 'TF2 Extrapolation Error',
        symptom: 'Lookup would require extrapolation into the future during bag replay.',
        diagnosis: 'One node has use_sim_time: false and mixes wall-clock timestamps with /clock.',
      });
      pushToast('Simulated TF2 clock-skew extrapolation error.', 'warning');
      return;
    }
    setTab('tf2');
    setActiveFault({
      id: 'tf2_cycle',
      title: 'Broken TF2 Cycle',
      symptom: 'REP-105 tree violated: duplicate parent detected on odom -> base_link.',
      diagnosis: 'Disable raw TF publishing in wheel odometry when ekf_filter_node owns odom -> base_link.',
    });
    pushToast('Simulated TF2 duplicate parent cycle.', 'warning');
  };

  const fixActiveFault = () => {
    setNodes(INITIAL_SIM_NODES);
    setFrames(INITIAL_TF_FRAMES);
    setActiveFault(null);
    pushToast('Fault resolved — default compatible graph & TF2 tree restored.', 'success');
  };

  // --- Services & Actions state ---
  const [srvLinearLimit, setSrvLinearLimit] = useState('1.2');
  const [srvLog, setSrvLog] = useState<{ time: string; req: string; res: string; ok: boolean }[]>([]);
  const [actionGoal, setActionGoal] = useState('target_pose: (4.0m, 2.5m)');
  const [actionState, setActionState] = useState<ActionState>('idle');
  const [actionProgress, setActionProgress] = useState(0);
  const [actionHistory, setActionHistory] = useState<string[]>([]);

  // --- TF2 Frame Tree state ---
  const [frames, setFrames] = useState<TfFrame[]>(INITIAL_TF_FRAMES);
  const [selectedFrameId, setSelectedFrameId] = useState<string>('laser_link');
  const worldTransforms = useMemo(() => computeTfWorldTransforms(frames), [frames]);
  const selectedFrame = useMemo(
    () => frames.find((f) => f.id === selectedFrameId) || frames[0],
    [frames, selectedFrameId]
  );

  const updateEndpointQos = (
    nodeId: string,
    kind: 'pub' | 'sub',
    endpointId: string,
    patch: { reliability?: ReliabilityPolicy; durability?: DurabilityPolicy; depth?: number }
  ) => {
    setNodes((prev) =>
      prev.map((node) => {
        if (node.id !== nodeId) return node;
        const key = kind === 'pub' ? 'publishers' : 'subscribers';
        return {
          ...node,
          [key]: node[key].map((ep) =>
            ep.id === endpointId ? { ...ep, qos: { ...ep.qos, ...patch } } : ep
          ),
        };
      })
    );
  };

  const publishBurst = (fromNode: SimNode, topic: string) => {
    const outgoing = edges.filter((e) => e.fromNodeId === fromNode.id && e.topic === topic);
    const now = new Date().toLocaleTimeString();
    if (outgoing.length === 0) {
      setLogs((prev) => [
        {
          id: `${Date.now()}`,
          timestamp: now,
          topic,
          fromNode: fromNode.name,
          toNode: '(no subscribers)',
          status: 'dropped_qos',
          reason: 'No subscriber matched this topic name.',
          payload: payloadText,
        },
        ...prev.slice(0, 14),
      ]);
      return;
    }

    const newLogs: SimMessageLog[] = outgoing.map((edge, idx) => ({
      id: `${Date.now()}-${idx}`,
      timestamp: now,
      topic: edge.topic,
      fromNode: edge.fromNodeName,
      toNode: edge.toNodeName,
      status: edge.compatible ? 'delivered' : 'dropped_qos',
      reason: edge.compatible ? undefined : edge.reasons.join(' '),
      payload: payloadText,
    }));

    setLogs((prev) => [...newLogs, ...prev].slice(0, 16));
    setPulseEdgeIds(new Set(outgoing.filter((e) => e.compatible).map((e) => e.id)));
    window.setTimeout(() => setPulseEdgeIds(new Set()), 900);
    incrementLabStat('ros2MessagesSent');

    const dropped = newLogs.filter((l) => l.status === 'dropped_qos').length;
    if (dropped > 0) {
      pushToast(`Published on ${topic}: ${dropped} dropped due to QoS/type mismatch.`, 'warning');
    } else {
      pushToast(`Delivered ${newLogs.length} message${newLogs.length === 1 ? '' : 's'} on ${topic}.`, 'success');
    }
  };

  const addNode = () => {
    const cleaned = newNodeName.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    if (!cleaned) {
      pushToast('Enter a valid node name.', 'warning');
      return;
    }
    const id = `n-${Date.now()}`;
    const msgType =
      newNodeTopic === '/scan'
        ? 'sensor_msgs/msg/LaserScan'
        : newNodeTopic === '/map'
        ? 'nav_msgs/msg/OccupancyGrid'
        : 'geometry_msgs/msg/Twist';
    const nextNode: SimNode = {
      id,
      name: cleaned,
      namespace: '/custom',
      language: 'rust',
      x: 110 + ((nodes.length * 145) % 520),
      y: 255,
      publishers:
        newNodeRole === 'pub'
          ? [
              {
                id: `p-${Date.now()}`,
                topic: newNodeTopic,
                msgType,
                qos: {
                  reliability: 'reliable',
                  durability: 'volatile',
                  depth: 10,
                  liveliness: 'automatic',
                },
              },
            ]
          : [],
      subscribers:
        newNodeRole === 'sub'
          ? [
              {
                id: `s-${Date.now()}`,
                topic: newNodeTopic,
                msgType,
                qos: {
                  reliability: 'best_effort',
                  durability: 'volatile',
                  depth: 5,
                  liveliness: 'automatic',
                },
              },
            ]
          : [],
    };
    setNodes((prev) => [...prev, nextNode]);
    setSelectedNodeId(id);
    setNewNodeName('');
    pushToast(`Created simulated node /${cleaned}.`, 'success');
  };

  const removeNode = (id: string) => {
    if (nodes.length <= 1) return;
    setNodes((prev) => prev.filter((n) => n.id !== id));
    if (selectedNodeId === id) {
      const remaining = nodes.find((n) => n.id !== id);
      if (remaining) setSelectedNodeId(remaining.id);
    }
  };

  const callService = () => {
    const val = Number(srvLinearLimit);
    const time = new Date().toLocaleTimeString();
    incrementLabStat('ros2ServicesCalled');
    if (!Number.isFinite(val) || val <= 0 || val > 5) {
      setSrvLog((prev) => [
        {
          time,
          req: `max_linear_vel=${srvLinearLimit}`,
          res: 'Rejected: parameter must be within (0.0, 5.0] m/s.',
          ok: false,
        },
        ...prev.slice(0, 8),
      ]);
      return;
    }
    setSrvLog((prev) => [
      {
        time,
        req: `max_linear_vel=${val.toFixed(2)}`,
        res: `Accepted: velocity limit updated to ${val.toFixed(2)} m/s.`,
        ok: true,
      },
      ...prev.slice(0, 8),
    ]);
  };

  const dispatchAction = (event: 'send_goal' | 'start_exec' | 'cancel' | 'succeed' | 'abort' | 'reset') => {
    setActionState((prev) => {
      const next = transitionActionState(prev, event);
      if (next === prev) return prev;
      const t = new Date().toLocaleTimeString();
      setActionHistory((h) => [`${t} · ${prev} -> ${next} (${event})`, ...h.slice(0, 9)]);
      if (next === 'idle') setActionProgress(0);
      if (next === 'accepted') setActionProgress(10);
      if (next === 'executing') setActionProgress(55);
      if (next === 'canceling') setActionProgress(60);
      if (next === 'succeeded') {
        setActionProgress(100);
        incrementLabStat('ros2ActionsCompleted');
      }
      return next;
    });
  };

  const updateFrame = (id: string, patch: Partial<Pick<TfFrame, 'x' | 'y' | 'yawDeg'>>) => {
    setFrames((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
    incrementLabStat('tf2Adjustments');
  };

  const incompatibleCount = edges.filter((e) => !e.compatible).length;

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Browser educational simulation"
        title="ROS 2 Laboratory"
        description="Explore computation graphs, DDS Request-Offered QoS compatibility, action lifecycles, and TF2 coordinate-frame math."
      />

      <div className="p-4 border border-line rounded-[var(--radius-card)] bg-subtle/60 flex items-start gap-3 text-[13px] leading-[1.6] text-ink-secondary">
        <Info className="w-4 h-4 text-ink-muted mt-0.5 shrink-0" strokeWidth={1.75} />
        <div>
          <span className="font-medium text-ink">Simulation notice:</span> Calculations run purely
          in your browser using deterministic DDS QoS and 2D rigid-body math. This lab is not
          connected to live ROS 2 middleware, DDS discovery daemons, Gazebo physics, or physical robots.
        </div>
      </div>

      <SegmentedTabs<LabTab>
        ariaLabel="ROS 2 laboratory sections"
        activeId={tab}
        onChange={setTab}
        items={[
          {
            id: 'graph',
            label: 'Graph & QoS',
            icon: <Network className="w-4 h-4" strokeWidth={1.75} />,
            count: incompatibleCount > 0 ? incompatibleCount : undefined,
          },
          {
            id: 'services',
            label: 'Services & Actions',
            icon: <Activity className="w-4 h-4" strokeWidth={1.75} />,
          },
          {
            id: 'tf2',
            label: 'TF2 Frame Tree',
            icon: <GitBranch className="w-4 h-4" strokeWidth={1.75} />,
            count: frames.length,
          },
        ]}
      />

      {/* Compact Failure Injection Simulator strip */}
      <section data-tour="ros2-failures" className="p-4 border border-line rounded-[var(--radius-card)] bg-subtle/40 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[12.5px] font-medium text-ink">
            <AlertTriangle className="w-4 h-4 text-warning" strokeWidth={1.75} />
            <span>Failure injection simulator</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Button variant="secondary" size="sm" onClick={() => injectFailure('qos_rel')}>
              QoS Drop
            </Button>
            <Button variant="secondary" size="sm" onClick={() => injectFailure('qos_dur')}>
              Durability Miss
            </Button>
            <Button variant="secondary" size="sm" onClick={() => injectFailure('tf2_extrap')}>
              TF2 Extrapolation
            </Button>
            <Button variant="secondary" size="sm" onClick={() => injectFailure('tf2_cycle')}>
              TF2 Cycle
            </Button>
          </div>
        </div>
        {activeFault && (
          <div className="pt-2.5 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-reveal">
            <div className="space-y-0.5 text-[12.5px]">
              <p className="font-semibold text-danger">{activeFault.title}: <span className="font-normal text-ink">{activeFault.symptom}</span></p>
              <p className="text-ink-secondary">Diagnosis: {activeFault.diagnosis}</p>
            </div>
            <Button variant="primary" size="sm" onClick={fixActiveFault} className="shrink-0">
              <Wrench className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Apply fix</span>
            </Button>
          </div>
        )}
      </section>

      {/* TAB 1: GRAPH & QOS */}
      {tab === 'graph' && (
        <div key="tab-graph" className="space-y-6 animate-enter">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
            <div className="lg:col-span-3 space-y-4">
              <div className="border border-line rounded-[var(--radius-card)] bg-elevated overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-line bg-subtle/50 text-[12.5px]">
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-ink">Computation graph</span>
                    <span className="text-ink-muted tabular-nums text-[12px]">
                      {edges.length} links · {incompatibleCount} mismatch · {deliveredCount} ok / {droppedCount} drop
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLiveStreaming((s) => !s)}
                    className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[6px] border text-[12px] font-medium cursor-pointer transition-colors ${
                      liveStreaming
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-line bg-elevated text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {liveStreaming ? (
                      <Pause className="w-3 h-3" strokeWidth={2} />
                    ) : (
                      <Play className="w-3 h-3" strokeWidth={2} />
                    )}
                    <span>{liveStreaming ? 'Live telemetry (1.1 Hz)' : 'Stream telemetry'}</span>
                  </button>
                </div>

                <div className="overflow-x-auto bg-canvas">
                  <svg
                    viewBox="0 0 820 355"
                    className="w-full min-w-[620px] h-auto block"
                    role="img"
                    aria-label="Simulated ROS 2 node communication graph"
                  >
                    <defs>
                      <marker
                        id="arrow-ok"
                        markerWidth="8"
                        markerHeight="8"
                        refX="7"
                        refY="4"
                        orient="auto"
                      >
                        <path d="M0,1 L7,4 L0,7" fill="none" stroke="var(--accent-primary)" strokeWidth="1.5" />
                      </marker>
                      <marker
                        id="arrow-err"
                        markerWidth="8"
                        markerHeight="8"
                        refX="7"
                        refY="4"
                        orient="auto"
                      >
                        <path d="M0,1 L7,4 L0,7" fill="none" stroke="var(--status-danger)" strokeWidth="1.5" />
                      </marker>
                    </defs>

                    {/* Edges */}
                    {edges.map((edge) => {
                      const from = nodes.find((n) => n.id === edge.fromNodeId);
                      const to = nodes.find((n) => n.id === edge.toNodeId);
                      if (!from || !to) return null;
                      const mx = (from.x + to.x) / 2;
                      const my = (from.y + to.y) / 2 - 10;
                      const pulsing = pulseEdgeIds.has(edge.id);
                      return (
                        <g key={edge.id}>
                          <line
                            x1={from.x + 82}
                            y1={from.y}
                            x2={to.x - 86}
                            y2={to.y}
                            stroke={edge.compatible ? 'var(--accent-primary)' : 'var(--status-danger)'}
                            strokeWidth={pulsing || liveStreaming ? 2.4 : 1.6}
                            strokeDasharray={edge.compatible ? (pulsing || liveStreaming ? '6 4' : 'none') : '4 4'}
                            className={pulsing || (liveStreaming && edge.compatible) ? 'animate-flow-line' : ''}
                            markerEnd={edge.compatible ? 'url(#arrow-ok)' : 'url(#arrow-err)'}
                          />
                          {(pulsing || liveStreaming) && edge.compatible && (
                            <circle r="4" fill="var(--accent-primary)">
                              <animateMotion
                                dur="0.9s"
                                repeatCount="indefinite"
                                path={`M ${from.x + 82} ${from.y} L ${to.x - 86} ${to.y}`}
                              />
                            </circle>
                          )}
                          <rect
                            x={mx - 34}
                            y={my - 9}
                            width="68"
                            height="18"
                            rx="4"
                            fill="var(--surface-elevated)"
                            stroke="var(--border-line)"
                          />
                          <text
                            x={mx}
                            y={my + 4}
                            textAnchor="middle"
                            fontSize="10.5"
                            fontFamily="var(--font-mono)"
                            fill={edge.compatible ? 'var(--text-secondary)' : 'var(--status-danger)'}
                          >
                            {edge.topic}
                          </text>
                        </g>
                      );
                    })}

                    {/* Nodes */}
                    {nodes.map((node) => {
                      const isSel = node.id === selectedNode?.id;
                      return (
                        <g
                          key={node.id}
                          transform={`translate(${node.x - 82}, ${node.y - 28})`}
                          onClick={() => setSelectedNodeId(node.id)}
                          style={{ cursor: 'pointer' }}
                        >
                          <rect
                            width="164"
                            height="56"
                            rx="8"
                            fill={isSel ? 'var(--accent-soft)' : 'var(--surface-elevated)'}
                            stroke={isSel ? 'var(--accent-primary)' : 'var(--border-line-strong)'}
                            strokeWidth={isSel ? 1.8 : 1}
                          />
                          <text
                            x="12"
                            y="24"
                            fontSize="11.5"
                            fontWeight="600"
                            fontFamily="var(--font-mono)"
                            fill="var(--text-primary)"
                          >
                            /{node.name}
                          </text>
                          <text
                            x="12"
                            y="42"
                            fontSize="10.5"
                            fontFamily="var(--font-sans)"
                            fill="var(--text-muted)"
                          >
                            {node.language.toUpperCase()} · {node.publishers.length}p / {node.subscribers.length}s
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>

              {/* Add simulated node bar */}
              <div className="p-4 border border-line rounded-[var(--radius-card)] bg-elevated grid grid-cols-2 sm:flex sm:flex-wrap items-end gap-3 apple-card">
                <div className="col-span-2 sm:flex-1 sm:min-w-[140px]">
                  <label htmlFor="sim-node-name" className="block text-[12px] text-ink-muted mb-1">
                    New node name
                  </label>
                  <input
                    id="sim-node-name"
                    type="text"
                    value={newNodeName}
                    onChange={(e) => setNewNodeName(e.target.value)}
                    placeholder="e.g. bag_logger"
                    className="w-full h-10 sm:h-9 px-3 rounded-[var(--radius-control)] border border-line bg-canvas text-[13px] text-ink outline-none focus:border-accent transition-colors"
                  />
                </div>
                <div>
                  <label htmlFor="sim-node-topic" className="block text-[12px] text-ink-muted mb-1">
                    Topic
                  </label>
                  <select
                    id="sim-node-topic"
                    value={newNodeTopic}
                    onChange={(e) => setNewNodeTopic(e.target.value)}
                    className="w-full h-10 sm:h-9 px-3 rounded-[var(--radius-control)] border border-line bg-canvas text-[13px] text-ink"
                  >
                    <option value="/scan">/scan</option>
                    <option value="/map">/map</option>
                    <option value="/cmd_vel">/cmd_vel</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="sim-node-role" className="block text-[12px] text-ink-muted mb-1">
                    Role
                  </label>
                  <select
                    id="sim-node-role"
                    value={newNodeRole}
                    onChange={(e) => setNewNodeRole(e.target.value as 'sub' | 'pub')}
                    className="w-full h-10 sm:h-9 px-3 rounded-[var(--radius-control)] border border-line bg-canvas text-[13px] text-ink"
                  >
                    <option value="sub">Subscriber</option>
                    <option value="pub">Publisher</option>
                  </select>
                </div>
                <Button variant="secondary" className="col-span-2 sm:col-span-1 min-h-[40px] sm:min-h-0" onClick={addNode}>
                  <Plus className="w-4 h-4" strokeWidth={1.75} />
                  <span>Add node</span>
                </Button>
              </div>
            </div>

            {/* Selected Node Inspector */}
            <aside className="lg:col-span-2 border border-line rounded-[var(--radius-card)] bg-elevated overflow-hidden">
              <div className="flex items-center justify-between px-4 h-10 border-b border-line bg-subtle/50">
                <span className="font-mono-code text-[12.5px] font-medium text-ink truncate">
                  /{selectedNode.name}
                </span>
                {nodes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeNode(selectedNode.id)}
                    aria-label={`Remove node ${selectedNode.name}`}
                    className="p-1 text-ink-muted hover:text-danger rounded cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                )}
              </div>

              <div className="p-4 space-y-5">
                {selectedNode.publishers.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-[12px] font-medium text-ink-muted">Publishers</p>
                    {selectedNode.publishers.map((pub) => (
                      <div key={pub.id} className="p-3 rounded-[var(--radius-control)] border border-line bg-canvas space-y-2.5">
                        <div className="font-mono-code text-[12.5px] font-medium text-ink">
                          {pub.topic}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="text-[11.5px] text-ink-muted">
                            Reliability
                            <select
                              value={pub.qos.reliability}
                              onChange={(e) =>
                                updateEndpointQos(selectedNode.id, 'pub', pub.id, {
                                  reliability: e.target.value as ReliabilityPolicy,
                                })
                              }
                              className="mt-1 w-full h-8 px-2 rounded border border-line bg-elevated text-[12px] text-ink"
                            >
                              <option value="best_effort">Best Effort</option>
                              <option value="reliable">Reliable</option>
                            </select>
                          </label>
                          <label className="text-[11.5px] text-ink-muted">
                            Durability
                            <select
                              value={pub.qos.durability}
                              onChange={(e) =>
                                updateEndpointQos(selectedNode.id, 'pub', pub.id, {
                                  durability: e.target.value as DurabilityPolicy,
                                })
                              }
                              className="mt-1 w-full h-8 px-2 rounded border border-line bg-elevated text-[12px] text-ink"
                            >
                              <option value="volatile">Volatile</option>
                              <option value="transient_local">Transient Local</option>
                            </select>
                          </label>
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            aria-label="Message payload"
                            value={payloadText}
                            onChange={(e) => setPayloadText(e.target.value)}
                            className="flex-1 min-w-0 h-8 px-2.5 rounded border border-line bg-elevated font-mono-code text-[11.5px] text-ink"
                          />
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => publishBurst(selectedNode, pub.topic)}
                          >
                            <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
                            <span>Publish</span>
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {selectedNode.subscribers.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-[12px] font-medium text-ink-muted">Subscribers</p>
                    {selectedNode.subscribers.map((sub) => (
                      <div key={sub.id} className="p-3 rounded-[var(--radius-control)] border border-line bg-canvas space-y-2.5">
                        <div className="font-mono-code text-[12.5px] font-medium text-ink">
                          {sub.topic}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="text-[11.5px] text-ink-muted">
                            Reliability
                            <select
                              value={sub.qos.reliability}
                              onChange={(e) =>
                                updateEndpointQos(selectedNode.id, 'sub', sub.id, {
                                  reliability: e.target.value as ReliabilityPolicy,
                                })
                              }
                              className="mt-1 w-full h-8 px-2 rounded border border-line bg-elevated text-[12px] text-ink"
                            >
                              <option value="best_effort">Best Effort</option>
                              <option value="reliable">Reliable</option>
                            </select>
                          </label>
                          <label className="text-[11.5px] text-ink-muted">
                            Durability
                            <select
                              value={sub.qos.durability}
                              onChange={(e) =>
                                updateEndpointQos(selectedNode.id, 'sub', sub.id, {
                                  durability: e.target.value as DurabilityPolicy,
                                })
                              }
                              className="mt-1 w-full h-8 px-2 rounded border border-line bg-elevated text-[12px] text-ink"
                            >
                              <option value="volatile">Volatile</option>
                              <option value="transient_local">Transient Local</option>
                            </select>
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Compatibility diagnostics for edges */}
                <div className="space-y-2 pt-3 border-t border-line">
                  <p className="text-[12px] font-medium text-ink-muted">RxO compatibility</p>
                  {edges.map((e) => (
                    <div
                      key={e.id}
                      className="text-[12px] flex items-start gap-2 leading-[1.45]"
                    >
                      {e.compatible ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-success mt-0.5 shrink-0" strokeWidth={1.75} />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-danger mt-0.5 shrink-0" strokeWidth={1.75} />
                      )}
                      <div className="min-w-0">
                        <span className="font-mono-code text-ink">
                          {e.fromNodeName} → {e.toNodeName} ({e.topic})
                        </span>
                        {!e.compatible && (
                          <p className="text-danger mt-0.5">{e.reasons.join(' ')}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          </div>

          {logs.length > 0 && (
            <div className="border border-line rounded-[var(--radius-card)] bg-elevated overflow-x-auto">
              <div className="px-4 py-2.5 border-b border-line bg-subtle/50 flex items-center justify-between">
                <span className="text-[12.5px] font-medium text-ink">Message trace</span>
                <button
                  type="button"
                  onClick={() => setLogs([])}
                  className="text-[12px] text-ink-muted hover:text-ink cursor-pointer"
                >
                  Clear log
                </button>
              </div>
              <table className="w-full text-left border-collapse min-w-[560px]">
                <thead>
                  <tr className="border-b border-line text-[11.5px] font-medium text-ink-muted">
                    <th className="py-2 px-4">Time</th>
                    <th className="py-2 px-4">Route</th>
                    <th className="py-2 px-4">Status</th>
                    <th className="py-2 px-4">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-[12.5px]">
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2.5 px-4 tabular-nums text-ink-muted whitespace-nowrap">
                        {l.timestamp}
                      </td>
                      <td className="py-2.5 px-4 font-mono-code text-ink whitespace-nowrap">
                        {l.fromNode} → {l.toNode} ({l.topic})
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span
                          className={
                            l.status === 'delivered' ? 'text-success font-medium' : 'text-danger font-medium'
                          }
                        >
                          {l.status === 'delivered' ? 'Delivered' : 'Dropped (QoS)'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-ink-secondary truncate max-w-xs">
                        {l.reason || l.payload}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SERVICES & ACTIONS */}
      {tab === 'services' && (
        <div key="tab-services" className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-enter">
          <section className="p-6 border border-line rounded-[var(--radius-card)] bg-elevated space-y-5">
            <div>
              <h2 className="text-[16px] font-semibold text-ink">Service RPC simulator</h2>
              <p className="mt-1 text-[13px] text-ink-secondary font-mono-code">
                /nav_controller/set_max_velocity
              </p>
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label htmlFor="srv-limit" className="block text-[12px] text-ink-muted mb-1">
                  max_linear_vel (m/s, range 0.1–5.0)
                </label>
                <input
                  id="srv-limit"
                  type="number"
                  step="0.1"
                  value={srvLinearLimit}
                  onChange={(e) => setSrvLinearLimit(e.target.value)}
                  className="w-full h-9 px-3 rounded-[var(--radius-control)] border border-line bg-canvas text-[13.5px] tabular-nums text-ink"
                />
              </div>
              <Button variant="primary" onClick={callService}>
                Send request
              </Button>
            </div>
            <div className="space-y-2 border-t border-line pt-4">
              {srvLog.length === 0 ? (
                <p className="text-[13px] text-ink-muted">No service calls sent yet.</p>
              ) : (
                srvLog.map((entry, idx) => (
                  <div key={idx} className="p-3 rounded-[var(--radius-control)] border border-line bg-canvas text-[12.5px]">
                    <div className="flex justify-between text-ink-muted tabular-nums mb-1">
                      <span className="font-mono-code">{entry.req}</span>
                      <span>{entry.time}</span>
                    </div>
                    <p className={entry.ok ? 'text-success font-medium' : 'text-danger font-medium'}>
                      {entry.res}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="p-6 border border-line rounded-[var(--radius-card)] bg-elevated space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-semibold text-ink">Action lifecycle machine</h2>
                <p className="mt-1 text-[13px] text-ink-secondary font-mono-code">
                  /navigate_to_pose
                </p>
              </div>
              <span className="text-[12.5px] font-mono-code font-semibold uppercase text-accent">
                {actionState}
              </span>
            </div>

            <div>
              <label htmlFor="action-goal" className="block text-[12px] text-ink-muted mb-1">
                Goal payload
              </label>
              <input
                id="action-goal"
                type="text"
                value={actionGoal}
                onChange={(e) => setActionGoal(e.target.value)}
                className="w-full h-9 px-3 rounded-[var(--radius-control)] border border-line bg-canvas font-mono-code text-[13px] text-ink"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[12px] text-ink-muted tabular-nums">
                <span>Feedback progress</span>
                <span>{actionProgress}%</span>
              </div>
              <div className="h-2 rounded-full bg-hover overflow-hidden">
                <div
                  className="h-full bg-accent apple-progress-fill"
                  style={{ width: `${actionProgress}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="primary" size="sm" disabled={actionState !== 'idle'} onClick={() => dispatchAction('send_goal')}>
                Send goal
              </Button>
              <Button variant="secondary" size="sm" disabled={actionState !== 'accepted'} onClick={() => dispatchAction('start_exec')}>
                Execute
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={actionState !== 'accepted' && actionState !== 'executing' && actionState !== 'canceling'}
                onClick={() => dispatchAction('cancel')}
              >
                Cancel
              </Button>
              <Button variant="secondary" size="sm" disabled={actionState !== 'executing'} onClick={() => dispatchAction('succeed')}>
                Succeed
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={actionState === 'idle'}
                onClick={() => dispatchAction('reset')}
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Reset</span>
              </Button>
            </div>

            <div className="border-t border-line pt-4 space-y-1.5 font-mono-code text-[12px] text-ink-secondary">
              {actionHistory.length === 0 ? (
                <p className="font-sans text-[13px] text-ink-muted">
                  Step through Send goal → Execute → Cancel or Succeed to inspect transitions.
                </p>
              ) : (
                actionHistory.map((h, i) => <div key={i}>{h}</div>)
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: TF2 FRAME TREE */}
      {tab === 'tf2' && (
        <div key="tab-tf2" className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start animate-enter">
          <div className="lg:col-span-3 space-y-4">
            <div className="border border-line rounded-[var(--radius-card)] bg-elevated overflow-hidden">
              <div className="flex items-center justify-between px-4 h-10 border-b border-line bg-subtle/50 text-[12.5px]">
                <span className="font-medium text-ink">2D orthographic frame projection</span>
                <button
                  type="button"
                  onClick={() => setFrames(INITIAL_TF_FRAMES)}
                  className="text-[12px] text-ink-muted hover:text-ink cursor-pointer"
                >
                  Reset frames
                </button>
              </div>
              <div className="bg-canvas overflow-x-auto">
                <svg
                  viewBox="-60 -60 560 360"
                  className="w-full min-w-[460px] h-auto block"
                  role="img"
                  aria-label="TF2 robot coordinate frames projection"
                >
                  {/* Grid lines */}
                  {[0, 80, 160, 240, 320, 400].map((gx) => (
                    <line
                      key={`vx-${gx}`}
                      x1={gx}
                      y1={-40}
                      x2={gx}
                      y2={280}
                      stroke="var(--border-line)"
                      strokeWidth="0.7"
                    />
                  ))}
                  {[-40, 40, 120, 200, 280].map((gy) => (
                    <line
                      key={`hy-${gy}`}
                      x1={-40}
                      y1={gy}
                      x2={460}
                      y2={gy}
                      stroke="var(--border-line)"
                      strokeWidth="0.7"
                    />
                  ))}

                  {/* Parent-child transform vectors */}
                  {worldTransforms.map((t) => {
                    if (!t.parentId) return null;
                    const p = worldTransforms.find((x) => x.frameId === t.parentId);
                    if (!p) return null;
                    const px = p.worldX * 140 + 40;
                    const py = 200 - p.worldY * 140;
                    const cx = t.worldX * 140 + 40;
                    const cy = 200 - t.worldY * 140;
                    return (
                      <line
                        key={`edge-${t.frameId}`}
                        x1={px}
                        y1={py}
                        x2={cx}
                        y2={cy}
                        stroke="var(--border-line-strong)"
                        strokeWidth="1.5"
                        strokeDasharray="4 3"
                      />
                    );
                  })}

                  {/* Coordinate axes */}
                  {worldTransforms.map((t) => {
                    const cx = t.worldX * 140 + 40;
                    const cy = 200 - t.worldY * 140;
                    const rad = (-t.worldYawDeg * Math.PI) / 180;
                    const xEndX = cx + Math.cos(rad) * 26;
                    const xEndY = cy + Math.sin(rad) * 26;
                    const yEndX = cx + Math.sin(rad) * 26;
                    const yEndY = cy - Math.cos(rad) * 26;
                    const isSel = t.frameId === selectedFrameId;
                    const labelOffsets: Record<string, { dx: number; dy: number; anchor: 'start' | 'end' }> = {
                      map: { dx: 10, dy: 16, anchor: 'start' },
                      odom: { dx: 10, dy: 16, anchor: 'start' },
                      base_link: { dx: -10, dy: 20, anchor: 'end' },
                      imu_link: { dx: -14, dy: -6, anchor: 'end' },
                      camera_link: { dx: 10, dy: -16, anchor: 'start' },
                      laser_link: { dx: 12, dy: 10, anchor: 'start' },
                    };
                    const off = labelOffsets[t.frameId] || { dx: 10, dy: 14, anchor: 'start' };
                    return (
                      <g
                        key={t.frameId}
                        onClick={() => setSelectedFrameId(t.frameId)}
                        style={{ cursor: 'pointer' }}
                      >
                        <line x1={cx} y1={cy} x2={xEndX} y2={xEndY} stroke="#b4233c" strokeWidth="2" />
                        <line x1={cx} y1={cy} x2={yEndX} y2={yEndY} stroke="#0d7a5f" strokeWidth="2" />
                        <circle
                          cx={cx}
                          cy={cy}
                          r={isSel ? 6 : 4}
                          fill={isSel ? 'var(--accent-primary)' : 'var(--text-primary)'}
                        />
                        <text
                          x={cx + off.dx}
                          y={cy + off.dy}
                          textAnchor={off.anchor}
                          fontSize="11"
                          fontFamily="var(--font-mono)"
                          fontWeight={isSel ? '600' : '400'}
                          fill={isSel ? 'var(--accent-primary)' : 'var(--text-primary)'}
                        >
                          {t.name}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            <div className="border border-line rounded-[var(--radius-card)] bg-elevated overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[460px]">
                <thead>
                  <tr className="border-b border-line bg-subtle/50 text-[12px] font-medium text-ink-muted">
                    <th className="py-2.5 px-4">Frame</th>
                    <th className="py-2.5 px-4">Parent</th>
                    <th className="py-2.5 px-4 text-right">World X (m)</th>
                    <th className="py-2.5 px-4 text-right">World Y (m)</th>
                    <th className="py-2.5 px-4 text-right">Yaw (°)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-[12.5px]">
                  {worldTransforms.map((t) => (
                    <tr
                      key={t.frameId}
                      onClick={() => setSelectedFrameId(t.frameId)}
                      className={`cursor-pointer ${
                        t.frameId === selectedFrameId ? 'bg-accent-soft/60' : 'hover:bg-hover/40'
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono-code font-medium text-ink">{t.name}</td>
                      <td className="py-2.5 px-4 font-mono-code text-ink-muted">
                        {t.parentId || '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-code tabular-nums text-ink">
                        {t.worldX.toFixed(3)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-code tabular-nums text-ink">
                        {t.worldY.toFixed(3)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-code tabular-nums text-ink">
                        {t.worldYawDeg.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <aside className="lg:col-span-2 p-5 border border-line rounded-[var(--radius-card)] bg-elevated space-y-5">
            <div>
              <p className="text-[12px] text-ink-muted">Selected frame (parent-relative)</p>
              <h2 className="mt-1 font-mono-code text-[17px] font-semibold text-ink">
                {selectedFrame.name}
              </h2>
              <p className="mt-1 text-[13px] text-ink-secondary">{selectedFrame.description}</p>
            </div>

            <div className="space-y-4 pt-2 border-t border-line">
              <label className="block space-y-1.5">
                <div className="flex justify-between text-[12.5px]">
                  <span className="text-ink-secondary">Offset X</span>
                  <span className="font-mono-code tabular-nums text-ink">
                    {selectedFrame.x.toFixed(2)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={-1.5}
                  max={2.5}
                  step={0.05}
                  value={selectedFrame.x}
                  disabled={!selectedFrame.parentId}
                  onChange={(e) => updateFrame(selectedFrame.id, { x: Number(e.target.value) })}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex justify-between text-[12.5px]">
                  <span className="text-ink-secondary">Offset Y</span>
                  <span className="font-mono-code tabular-nums text-ink">
                    {selectedFrame.y.toFixed(2)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={-1.5}
                  max={1.5}
                  step={0.05}
                  value={selectedFrame.y}
                  disabled={!selectedFrame.parentId}
                  onChange={(e) => updateFrame(selectedFrame.id, { y: Number(e.target.value) })}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex justify-between text-[12.5px]">
                  <span className="text-ink-secondary">Yaw rotation</span>
                  <span className="font-mono-code tabular-nums text-ink">
                    {selectedFrame.yawDeg.toFixed(0)}°
                  </span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={selectedFrame.yawDeg}
                  disabled={!selectedFrame.parentId}
                  onChange={(e) =>
                    updateFrame(selectedFrame.id, { yawDeg: Number(e.target.value) })
                  }
                  className="w-full accent-[var(--accent-primary)]"
                />
              </label>

              {!selectedFrame.parentId && (
                <p className="text-[12px] text-ink-muted">
                  The root `map` frame defines the fixed global origin (0, 0, 0°). Select a child
                  frame such as `odom`, `base_link`, or `laser_link` to edit offsets.
                </p>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
