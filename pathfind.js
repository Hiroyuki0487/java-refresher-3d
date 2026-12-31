// Pure tap-to-move routing for JVM Odyssey.
// DOM-free and engine-free so it is unit-testable in Node.
//
// The world is a chain of circular islands, each connected to the next by
// one straight bridge, so routing is a waypoint walk, not a search:
// island -> bridge entrance -> bridge centerline -> next island -> ...
// Every waypoint and segment stays on walkable ground (island disc or
// bridge strip), and planRoute re-verifies each segment against groundAt
// before returning, so a route can never cross the ocean.

const ISLAND_EDGE = 0.15;      // matches sampleGround in game.js
const ISLAND_SAFE_RIM = 1.7;   // start/destination pull-in from the rim
const ISLAND_DEST_RIM = 0.85;  // destination stops this far inside the rim
const BRIDGE_SAFE_LATERAL = 0.65; // keep this far inside the bridge width

function dist2d(ax, az, bx, bz) {
  return Math.hypot(ax - bx, az - bz);
}

// Ground height/kind at (x, z), or null over the ocean.
// Mirrors game.js sampleGround, plus which bridge (if any) is underfoot.
export function groundAt(x, z, islands, bridges) {
  let best = null;
  for (const isl of islands) {
    const d = dist2d(x, z, isl.center[0], isl.center[2]);
    if (d <= isl.radius - ISLAND_EDGE) {
      if (!best || isl.center[1] > best.y) {
        best = { y: isl.center[1], kind: 'island', islandId: isl.id, bridgeIndex: -1 };
      }
    }
  }
  bridges.forEach((b, i) => {
    const proj = projectOnBridge(x, z, b);
    if (proj.lateral <= b.width) {
      const y = b.start[1] + (b.end[1] - b.start[1]) * proj.t;
      if (!best || y > best.y) {
        // On a bridge the "island" is whichever end is nearer; the bridge
        // index is what routing actually keys on.
        best = { y, kind: 'bridge', islandId: proj.t < 0.5 ? b.from : b.to, bridgeIndex: i };
      }
    }
  });
  return best;
}

// Project (x, z) onto a bridge's centerline segment.
export function projectOnBridge(x, z, b) {
  const bx = b.end[0] - b.start[0];
  const bz = b.end[2] - b.start[2];
  const lenSq = bx * bx + bz * bz || 1;
  const tRaw = ((x - b.start[0]) * bx + (z - b.start[2]) * bz) / lenSq;
  const t = Math.max(0, Math.min(1, tRaw));
  const cx = b.start[0] + bx * t;
  const cz = b.start[2] + bz * t;
  return { t, tRaw, cx, cz, lateral: dist2d(x, z, cx, cz) };
}

function islandById(islands, id) {
  return islands.find(i => i.id === id) || islands[id];
}

// Pull a point inside an island to at most `rim` from the edge.
function clampToIsland(x, z, isl, rim) {
  const dx = x - isl.center[0];
  const dz = z - isl.center[2];
  const d = Math.hypot(dx, dz);
  const maxD = Math.max(0, isl.radius - rim);
  if (d <= maxD || d === 0) return { x, z };
  return { x: isl.center[0] + (dx / d) * maxD, z: isl.center[2] + (dz / d) * maxD };
}

// Clamp a point onto a bridge strip, keeping a safe margin from the sides.
function clampToBridge(x, z, b) {
  const proj = projectOnBridge(x, z, b);
  const maxLat = Math.max(0, b.width - BRIDGE_SAFE_LATERAL);
  if (proj.lateral <= maxLat || proj.lateral === 0) return { x, z, t: proj.t };
  const k = maxLat / proj.lateral;
  return { x: proj.cx + (x - proj.cx) * k, z: proj.cz + (z - proj.cz) * k, t: proj.t };
}

// Point just inside an island on the line toward a bridge, used as the
// doorway waypoint so crossings never cut the rim corner.
function bridgeDoorway(islands, bridge, islandId) {
  const isl = islandById(islands, islandId);
  const other = islandById(islands, islandId === bridge.from ? bridge.to : bridge.from);
  const dx = other.center[0] - isl.center[0];
  const dz = other.center[2] - isl.center[2];
  const len = Math.hypot(dx, dz) || 1;
  const r = isl.radius - 2.2;
  return { x: isl.center[0] + (dx / len) * r, z: isl.center[2] + (dz / len) * r };
}

function bridgeCenterPoint(bridge, t) {
  return {
    x: bridge.start[0] + (bridge.end[0] - bridge.start[0]) * t,
    z: bridge.start[2] + (bridge.end[2] - bridge.start[2]) * t,
  };
}

// Classify a position for routing. Bridge wins when the point is on a
// bridge strip but outside the deep interior of an island, so standing
// at a bridge mouth still routes as "on the bridge".
function locate(x, z, islands, bridges, { forTarget = false } = {}) {
  let islandHit = null;
  for (const isl of islands) {
    const d = dist2d(x, z, isl.center[0], isl.center[2]);
    if (d <= isl.radius - (forTarget ? 0 : ISLAND_EDGE)) islandHit = { isl, d };
  }
  let bridgeHit = null;
  bridges.forEach((b, i) => {
    const proj = projectOnBridge(x, z, b);
    if (proj.lateral <= b.width && proj.tRaw > -0.05 && proj.tRaw < 1.05) {
      if (!bridgeHit || proj.lateral < bridgeHit.proj.lateral) {
        bridgeHit = { bridge: b, index: i, proj };
      }
    }
  });
  if (bridgeHit && (!islandHit || islandHit.d > islandHit.isl.radius - 2.4)) {
    return { kind: 'bridge', ...bridgeHit };
  }
  if (islandHit) return { kind: 'island', isl: islandHit.isl, d: islandHit.d };
  if (bridgeHit) return { kind: 'bridge', ...bridgeHit };
  return null;
}

// Waypoints to cross from island `fromId` to island `toId` (chain order),
// not including the final destination. Assumes the walker is already on
// island fromId at a safe point.
function islandChainWaypoints(fromId, toId, islands, bridges, out) {
  let cur = fromId;
  while (cur !== toId) {
    const step = toId > cur ? 1 : -1;
    const bridge = bridges[Math.min(cur, cur + step)];
    out.push(bridgeDoorway(islands, bridge, cur));
    out.push(bridgeCenterPoint(bridge, step > 0 ? 0 : 1));
    out.push(bridgeCenterPoint(bridge, step > 0 ? 1 : 0));
    cur += step;
    out.push(bridgeDoorway(islands, bridge, cur));
  }
  return cur;
}

// Plan a tap-to-move route.
// start/target: {x, z}. Returns { waypoints: [{x,z}...], destination }
// where waypoints excludes the start and ends at the destination, or
// null when the target (or start) is not on walkable ground.
export function planRoute(start, target, islands, bridges) {
  if (!start || !target) return null;
  if (![start.x, start.z, target.x, target.z].every(Number.isFinite)) return null;

  const startLoc = locate(start.x, start.z, islands, bridges);
  const targetLoc = locate(target.x, target.z, islands, bridges, { forTarget: true });
  if (!startLoc || !targetLoc) return null; // ocean/sky tap, or airborne start

  // Destination, clamped to safe ground.
  let destination;
  if (targetLoc.kind === 'island') {
    destination = clampToIsland(target.x, target.z, targetLoc.isl, ISLAND_DEST_RIM);
  } else {
    const c = clampToBridge(target.x, target.z, targetLoc.bridge);
    destination = { x: c.x, z: c.z };
  }

  const waypoints = [];

  // 1. Get to a safe starting posture first: teetering on a rim or a
  //    bridge edge routes inward before anything else.
  let atIsland = null; // island id once the walker is "on" an island
  if (startLoc.kind === 'island') {
    atIsland = startLoc.isl.id;
    if (startLoc.d > startLoc.isl.radius - ISLAND_SAFE_RIM) {
      waypoints.push(clampToIsland(start.x, start.z, startLoc.isl, ISLAND_SAFE_RIM));
    }
  } else {
    // On a bridge: first step back to the centerline.
    const b = startLoc.bridge;
    if (startLoc.proj.lateral > 0.25) {
      waypoints.push({ x: startLoc.proj.cx, z: startLoc.proj.cz });
    }
    if (targetLoc.kind === 'bridge' && targetLoc.index === startLoc.index) {
      // Same bridge: just walk along it to the tapped spot.
      waypoints.push(destination);
      return finish(start, waypoints, destination, islands, bridges);
    }
    // Leave the bridge toward whichever side the target is on.
    const targetIslandId = targetLoc.kind === 'island'
      ? targetLoc.isl.id
      : (targetLoc.index > startLoc.index ? targetLoc.bridge.from : targetLoc.bridge.to);
    const exitTo = targetIslandId >= b.to ? b.to : b.from;
    waypoints.push(bridgeCenterPoint(b, exitTo === b.to ? 1 : 0));
    waypoints.push(bridgeDoorway(islands, b, exitTo));
    atIsland = exitTo;
  }

  // 2. Cross the island chain to the target's island (or the approach
  //    island for a bridge target).
  if (targetLoc.kind === 'island') {
    islandChainWaypoints(atIsland, targetLoc.isl.id, islands, bridges, waypoints);
  } else {
    const b = targetLoc.bridge;
    const approach = atIsland <= b.from ? b.from : b.to;
    islandChainWaypoints(atIsland, approach, islands, bridges, waypoints);
    waypoints.push(bridgeDoorway(islands, b, approach));
    // Onto the bridge centerline, then along it to the tapped spot.
    const c = clampToBridge(target.x, target.z, b);
    waypoints.push(bridgeCenterPoint(b, c.t));
  }

  waypoints.push(destination);
  return finish(start, waypoints, destination, islands, bridges);
}

function finish(start, waypoints, destination, islands, bridges) {
  // Drop near-duplicate waypoints.
  const cleaned = [];
  let prev = start;
  for (const w of waypoints) {
    if (dist2d(w.x, w.z, prev.x, prev.z) > 0.3) {
      cleaned.push(w);
      prev = w;
    }
  }
  if (cleaned.length === 0) cleaned.push(destination);
  if (cleaned[cleaned.length - 1] !== destination) {
    // Destination may have been deduped as "already there"; keep it last
    // only if it adds distance, otherwise arrival is immediate.
    if (dist2d(destination.x, destination.z, prev.x, prev.z) > 0.3) cleaned.push(destination);
  }

  // Safety proof: sample every segment; all of it must be walkable.
  let from = start;
  for (const w of cleaned) {
    const segLen = dist2d(from.x, from.z, w.x, w.z);
    const steps = Math.max(1, Math.ceil(segLen / 0.35));
    for (let s = 0; s <= steps; s++) {
      const x = from.x + (w.x - from.x) * (s / steps);
      const z = from.z + (w.z - from.z) * (s / steps);
      if (!groundAt(x, z, islands, bridges)) return null;
    }
    from = w;
  }
  return { waypoints: cleaned, destination };
}
