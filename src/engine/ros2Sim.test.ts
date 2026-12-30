import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkQosCompatibility,
  computeGraphEdges,
  computeTfWorldTransforms,
  INITIAL_SIM_NODES,
  INITIAL_TF_FRAMES,
  transitionActionState,
} from './ros2Sim';

test('DDS QoS compatibility matrix follows Request-Offered rules', () => {
  const incompatible = checkQosCompatibility(
    { reliability: 'best_effort', durability: 'volatile', depth: 5, liveliness: 'automatic' },
    { reliability: 'reliable', durability: 'volatile', depth: 5, liveliness: 'automatic' }
  );
  assert.equal(incompatible.compatible, false);
  assert.ok(incompatible.reasons[0].includes('Reliability mismatch'));

  const compatible = checkQosCompatibility(
    { reliability: 'reliable', durability: 'transient_local', depth: 10, liveliness: 'automatic' },
    { reliability: 'best_effort', durability: 'volatile', depth: 10, liveliness: 'automatic' }
  );
  assert.equal(compatible.compatible, true);
  assert.equal(compatible.reasons.length, 0);
});

test('initial graph exposes expected QoS mismatch between lidar_driver and telemetry_bridge', () => {
  const edges = computeGraphEdges(INITIAL_SIM_NODES);
  const scanToSlam = edges.find((e) => e.topic === '/scan' && e.toNodeName === 'slam_mapper');
  const scanToMonitor = edges.find((e) => e.topic === '/scan' && e.toNodeName === 'telemetry_bridge');
  assert.ok(scanToSlam?.compatible);
  assert.equal(scanToMonitor?.compatible, false);
});

test('TF2 2D rigid-body transform chaining computes accurate world coordinates', () => {
  const transforms = computeTfWorldTransforms([
    { id: 'map', name: 'map', parentId: null, x: 0, y: 0, yawDeg: 0, description: '' },
    { id: 'base', name: 'base', parentId: 'map', x: 1, y: 0, yawDeg: 90, description: '' },
    { id: 'laser', name: 'laser', parentId: 'base', x: 0.5, y: 0, yawDeg: 0, description: '' },
  ]);
  const laser = transforms.find((t) => t.frameId === 'laser')!;
  assert.ok(Math.abs(laser.worldX - 1) < 0.001);
  assert.ok(Math.abs(laser.worldY - 0.5) < 0.001);
  assert.equal(laser.worldYawDeg, 90);

  const defaults = computeTfWorldTransforms(INITIAL_TF_FRAMES);
  assert.equal(defaults.length, INITIAL_TF_FRAMES.length);
});

test('action lifecycle transitions follow valid ROS 2 state machine paths', () => {
  let state = transitionActionState('idle', 'send_goal');
  assert.equal(state, 'accepted');
  state = transitionActionState(state, 'start_exec');
  assert.equal(state, 'executing');
  state = transitionActionState(state, 'cancel');
  assert.equal(state, 'canceling');
  state = transitionActionState(state, 'cancel');
  assert.equal(state, 'canceled');
  state = transitionActionState(state, 'reset');
  assert.equal(state, 'idle');
});
