// Builds the 5 floating 3D JVM Odyssey islands, bridges, props, player Coffee-Bot,
// interactive monolith crystals, boss cores, and ambient memory sea.
import { Geometry } from './engine3d.js';

export const ISLAND_LAYOUT = [
  {
    id: 0,
    name: 'Syntax & Types Grove',
    shortName: 'I. Syntax & Types',
    center: [0, 0, 0],
    radius: 14.5,
    accentHex: '#34d399',
    accent: [0.20, 0.83, 0.60],
    topColor: [0.16, 0.30, 0.28],
    rimColor: [0.22, 0.44, 0.38],
    underColor: [0.17, 0.16, 0.24],
    propType: 'grove',
  },
  {
    id: 1,
    name: 'OOP & Design Citadel',
    shortName: 'II. OOP & Design',
    center: [32, 2.2, -16],
    radius: 14.5,
    accentHex: '#f59e0b',
    accent: [0.96, 0.62, 0.08],
    topColor: [0.25, 0.25, 0.31],
    rimColor: [0.46, 0.36, 0.24],
    underColor: [0.18, 0.15, 0.22],
    propType: 'citadel',
  },
  {
    id: 2,
    name: 'Collections & Streams Foundry',
    shortName: 'III. Collections',
    center: [64, 4.2, 2],
    radius: 14.5,
    accentHex: '#38bdf8',
    accent: [0.22, 0.74, 0.97],
    topColor: [0.15, 0.23, 0.34],
    rimColor: [0.24, 0.40, 0.56],
    underColor: [0.14, 0.15, 0.24],
    propType: 'foundry',
  },
  {
    id: 3,
    name: 'Concurrency & VThreads Spire',
    shortName: 'IV. Concurrency',
    center: [94, 6.2, -18],
    radius: 14.5,
    accentHex: '#a78bfa',
    accent: [0.65, 0.55, 0.98],
    topColor: [0.21, 0.17, 0.34],
    rimColor: [0.39, 0.30, 0.58],
    underColor: [0.14, 0.12, 0.22],
    propType: 'spire',
  },
  {
    id: 4,
    name: 'JVM, GC & Production Core',
    shortName: 'V. JVM & Prod',
    center: [126, 8.2, -2],
    radius: 15.5,
    accentHex: '#fb7185',
    accent: [0.98, 0.44, 0.52],
    topColor: [0.28, 0.16, 0.23],
    rimColor: [0.54, 0.26, 0.34],
    underColor: [0.16, 0.11, 0.19],
    propType: 'core',
  }
];

// Bridge geometry descriptors (no meshes) — single source of truth for
// both the rendered bridges below and tap-to-move routing (pathfind.js).
export function computeBridges(islands = ISLAND_LAYOUT) {
  const bridges = [];
  for (let idx = 0; idx < islands.length - 1; idx++) {
    const isl = islands[idx];
    const next = islands[idx + 1];
    const [cx, cy, cz] = isl.center;
    const dx = next.center[0] - cx;
    const dz = next.center[2] - cz;
    const totalLen = Math.hypot(dx, dz);
    const startOff = isl.radius - 0.5;
    const endOff = next.radius - 0.5;
    bridges.push({
      from: idx,
      to: idx + 1,
      start: [cx + (dx / totalLen) * startOff, cy, cz + (dz / totalLen) * startOff],
      end: [next.center[0] - (dx / totalLen) * endOff, next.center[1], next.center[2] - (dz / totalLen) * endOff],
      width: 2.3,
      color: isl.accent,
    });
  }
  return bridges;
}

export function buildWorld(engine, districts) {
  const geoBox = engine.getGeometry('box', () => Geometry.box(1, 1, 1));
  const geoOct = engine.getGeometry('oct', () => Geometry.octahedron(0.85));
  const geoSphere = engine.getGeometry('sphere', () => Geometry.sphere(0.5, 10, 14, false));
  const geoSphereFlat = engine.getGeometry('sphereFlat', () => Geometry.sphere(0.5, 6, 8, true));
  const geoCyl8 = engine.getGeometry('cyl8', () => Geometry.cylinder(0.5, 0.5, 1, 8, false));
  const geoCyl12 = engine.getGeometry('cyl12', () => Geometry.cylinder(0.5, 0.5, 1, 12, false));
  const geoCone = engine.getGeometry('cone', () => Geometry.cylinder(0.02, 0.65, 1, 7, false));
  const geoTorus = engine.getGeometry('torus', () => Geometry.torus(1.0, 0.1, 28, 8));
  const geoRing = engine.getGeometry('ring', () => Geometry.ring(0.78, 1.0, 28));
  const geoIslandRim = engine.getGeometry('islRim', () => Geometry.ring(0.94, 1.0, 36));
  const geoDisc = engine.getGeometry('disc', () => Geometry.disc(1.0, 24));

  // 1. Deep shimmering JVM Memory Ocean below the islands
  engine.addMesh({
    geo: geoDisc,
    pos: [64, -14, -8],
    scale: [240, 1, 240],
    color: [0.06, 0.12, 0.23],
    emissive: [0.01, 0.03, 0.06],
    shininess: 64,
    rim: 0.0,
    isSea: true,
  });

  // Floating decorative background bytecode cubes around the archipelago
  const decoBlocks = [];
  for (let i = 0; i < 36; i++) {
    const x = -22 + Math.random() * 176;
    const y = -8 + Math.random() * 34;
    const z = -54 + Math.random() * 88;
    // Keep clear of island centers
    const tooClose = ISLAND_LAYOUT.some(isl => Math.hypot(x - isl.center[0], z - isl.center[2]) < isl.radius + 6);
    if (tooClose) continue;
    const s = 0.6 + Math.random() * 1.4;
    const islRef = ISLAND_LAYOUT[i % ISLAND_LAYOUT.length];
    const m = engine.addMesh({
      geo: i % 3 === 0 ? geoOct : geoBox,
      pos: [x, y, z],
      rot: [Math.random()*3, Math.random()*3, 0],
      scale: [s, s, s],
      color: [0.18, 0.24, 0.36],
      emissive: [islRef.accent[0]*0.22, islRef.accent[1]*0.22, islRef.accent[2]*0.22],
      shininess: 32,
      rim: 0.55,
    });
    decoBlocks.push({ mesh: m, baseY: y, phase: Math.random() * Math.PI * 2, speed: 0.4 + Math.random() * 0.7 });
  }

  // 2. Build the 5 floating islands, props, monoliths, and boss portals
  const nodes = [];
  const bridges = [];
  const animatedProps = [];
  const islandLabels = [];

  ISLAND_LAYOUT.forEach((isl, idx) => {
    const [cx, cy, cz] = isl.center;
    const r = isl.radius;
    const districtData = districts[idx];

    // Main platform deck (thick octagonal slab)
    engine.addMesh({
      geo: engine.getGeometry(`islTop_${r}`, () => Geometry.cylinder(r, r * 0.94, 1.4, 12, false)),
      pos: [cx, cy - 0.7, cz],
      color: isl.topColor,
      shininess: 14,
      rim: 0.18,
    });

    // Stylized glowing edge trim ring
    engine.addMesh({
      geo: geoIslandRim,
      pos: [cx, cy + 0.03, cz],
      scale: [r * 0.99, 1, r * 0.99],
      color: isl.accent,
      emissive: [isl.accent[0]*0.55, isl.accent[1]*0.55, isl.accent[2]*0.55],
      alpha: 0.72,
      shininess: 8,
    });

    // Underside inverted tapered rock cone
    engine.addMesh({
      geo: engine.getGeometry(`islUnder_${r}`, () => Geometry.cylinder(r * 0.90, 2.2, 8.2, 10, false)),
      pos: [cx, cy - 5.5, cz],
      color: isl.underColor,
      shininess: 6,
      rim: 0.1,
    });

    // Underside glowing JVM energy core crystal
    const underCore = engine.addMesh({
      geo: geoOct,
      pos: [cx, cy - 10.2, cz],
      scale: [1.4, 2.2, 1.4],
      color: isl.accent,
      emissive: [isl.accent[0]*0.7, isl.accent[1]*0.7, isl.accent[2]*0.7],
      shininess: 80,
      rim: 0.8,
    });
    animatedProps.push({ mesh: underCore, type: 'spinY', speed: 0.6 });

    // Inner plaza circle
    engine.addMesh({
      geo: geoDisc,
      pos: [cx, cy + 0.025, cz],
      scale: [3.2, 1, 3.2],
      color: [isl.rimColor[0]*0.8, isl.rimColor[1]*0.8, isl.rimColor[2]*0.8],
      shininess: 22,
      rim: 0.1,
    });

    // Floating Island Signpost above center
    const islLabel = engine.addBillboard({
      pos: [cx, cy + 7.2, cz],
      size: [7.6, 1.85],
      text: districtData.shortName || isl.shortName,
      subtext: districtData.tagline,
      accent: isl.accentHex,
      alpha: 0.92,
    });
    islandLabels.push(islLabel);

    // Decorative thematic props around outer rim
    for (let p = 0; p < 5; p++) {
      const ang = (p / 5) * Math.PI * 2 + 0.55;
      const px = cx + Math.cos(ang) * (r - 2.3);
      const pz = cz + Math.sin(ang) * (r - 2.3);

      if (isl.propType === 'grove') {
        // Stylized low-poly pine/coffee-berry trees
        engine.addMesh({
          geo: geoCyl8, pos: [px, cy + 1.1, pz], scale: [0.55, 2.2, 0.55],
          color: [0.36, 0.24, 0.18], shininess: 6, rim: 0.08
        });
        engine.addMesh({
          geo: geoCone, pos: [px, cy + 3.0, pz], scale: [2.2, 2.6, 2.2],
          color: [0.16, 0.56, 0.44], emissive: [0.02, 0.08, 0.05], shininess: 10, rim: 0.35
        });
        engine.addMesh({
          geo: geoCone, pos: [px, cy + 4.3, pz], scale: [1.55, 2.0, 1.55],
          color: [0.22, 0.72, 0.54], emissive: [0.03, 0.10, 0.07], shininess: 10, rim: 0.4
        });
      } else if (isl.propType === 'citadel') {
        // Classical architectural pillars with gold caps
        engine.addMesh({
          geo: geoBox, pos: [px, cy + 0.3, pz], scale: [1.3, 0.6, 1.3],
          color: [0.46, 0.42, 0.38], shininess: 18
        });
        engine.addMesh({
          geo: geoCyl8, pos: [px, cy + 2.3, pz], scale: [0.75, 3.6, 0.75],
          color: [0.56, 0.52, 0.47], shininess: 22
        });
        engine.addMesh({
          geo: geoBox, pos: [px, cy + 4.2, pz], scale: [1.2, 0.45, 1.2],
          color: isl.accent, emissive: [0.22, 0.14, 0.02], shininess: 48
        });
      } else if (isl.propType === 'foundry') {
        // Data pipeline stacks & glowing fluid orbs
        engine.addMesh({
          geo: geoBox, pos: [px, cy + 1.4, pz], scale: [1.2, 2.8, 1.2],
          color: [0.20, 0.28, 0.42], shininess: 35, rim: 0.35
        });
        const orb = engine.addMesh({
          geo: geoSphere, pos: [px, cy + 3.5, pz], scale: [0.95, 0.95, 0.95],
          color: isl.accent, emissive: [0.08, 0.30, 0.50], shininess: 90, rim: 0.7
        });
        animatedProps.push({ mesh: orb, type: 'bob', baseY: cy + 3.5, phase: p * 1.1, amp: 0.28 });
      } else if (isl.propType === 'spire') {
        // Tall concurrency spires with orbiting thread rings
        const h = 3.8 + (p % 2) * 1.4;
        engine.addMesh({
          geo: geoCyl8, pos: [px, cy + h/2, pz], scale: [0.45, h, 0.45],
          color: [0.29, 0.24, 0.46], shininess: 40, rim: 0.45
        });
        const t = engine.addMesh({
          geo: geoTorus, pos: [px, cy + h + 0.3, pz], scale: [0.85, 0.85, 0.85],
          rot: [Math.PI * 0.25, 0, 0],
          color: isl.accent, emissive: [0.35, 0.22, 0.58], shininess: 80, rim: 0.8
        });
        animatedProps.push({ mesh: t, type: 'spinAll', speed: 0.9 + p * 0.2 });
      } else {
        // Production Core server monolith towers
        engine.addMesh({
          geo: geoBox, pos: [px, cy + 2.2, pz], scale: [1.3, 4.4, 0.9],
          color: [0.22, 0.16, 0.24], shininess: 50, rim: 0.45
        });
        engine.addMesh({
          geo: geoBox, pos: [px, cy + 2.4, pz + (pz > cz ? -0.46 : 0.46)], scale: [0.85, 0.25, 0.12],
          color: isl.accent, emissive: [isl.accent[0]*0.8, isl.accent[1]*0.8, isl.accent[2]*0.8], shininess: 10
        });
      }
    }

    // 6 Interactive Knowledge/Challenge Monoliths arranged in a generous ring around center
    districtData.challenges.forEach((ch, cIdx) => {
      const ang = (cIdx / 6) * Math.PI * 2 + 0.52;
      const dist = 8.4;
      const mx = cx + Math.cos(ang) * dist;
      const mz = cz + Math.sin(ang) * dist;

      // Pedestal base
      engine.addMesh({
        geo: geoCyl8,
        pos: [mx, cy + 0.35, mz],
        scale: [1.9, 0.7, 1.9],
        color: [0.22, 0.26, 0.36],
        shininess: 32,
        rim: 0.3,
      });

      // Glowing ground halo ring
      const ring = engine.addMesh({
        geo: geoRing,
        pos: [mx, cy + 0.05, mz],
        scale: [1.85, 1, 1.85],
        color: isl.accent,
        emissive: [isl.accent[0]*0.55, isl.accent[1]*0.55, isl.accent[2]*0.55],
        alpha: 0.75,
        shininess: 8,
      });

      // Floating crystal prism
      const crystal = engine.addMesh({
        geo: geoOct,
        pos: [mx, cy + 2.25, mz],
        scale: [0.82, 1.45, 0.82],
        color: isl.accent,
        emissive: [isl.accent[0]*0.5, isl.accent[1]*0.5, isl.accent[2]*0.5],
        shininess: 96,
        rim: 0.85,
        tag: ch.id,
      });

      // Thin orbiting halo torus
      const orbit = engine.addMesh({
        geo: geoTorus,
        pos: [mx, cy + 2.25, mz],
        scale: [1.05, 1.05, 1.05],
        rot: [0.55, 0, 0.2],
        color: [0.95, 0.98, 1.0],
        emissive: [isl.accent[0]*0.4, isl.accent[1]*0.4, isl.accent[2]*0.4],
        alpha: 0.65,
        shininess: 80,
      });

      // Floating label above monolith
      const label = engine.addBillboard({
        pos: [mx, cy + 4.35, mz],
        size: [4.2, 1.02],
        text: ch.shortTitle,
        subtext: ch.typeLabel,
        accent: isl.accentHex,
        alpha: 0.92,
      });

      nodes.push({
        id: ch.id,
        kind: 'challenge',
        districtId: idx,
        challenge: ch,
        pos: [mx, cy, mz],
        hitCenter: [mx, cy + 2.1, mz],
        hitRadius: 1.9,
        baseAccent: [...isl.accent],
        baseHex: isl.accentHex,
        crystal,
        ring,
        orbit,
        label,
        phase: cIdx * 0.95 + idx * 0.5,
      });
    });

    // 1 District Boss Portal Core (at north/center pedestal, visually epic!)
    const bx = cx;
    const bz = cz - 2.6;
    // Elevated dais
    engine.addMesh({
      geo: geoCyl12,
      pos: [bx, cy + 0.45, bz],
      scale: [3.2, 0.9, 3.2],
      color: [0.18, 0.14, 0.24],
      shininess: 30,
      rim: 0.35,
    });
    const bossRing = engine.addMesh({
      geo: geoRing,
      pos: [bx, cy + 0.08, bz],
      scale: [2.9, 1, 2.9],
      color: [0.98, 0.38, 0.35],
      emissive: [0.65, 0.16, 0.14],
      alpha: 0.8,
      shininess: 8,
    });
    const bossCore = engine.addMesh({
      geo: geoSphereFlat,
      pos: [bx, cy + 2.9, bz],
      scale: [1.9, 1.9, 1.9],
      color: [0.98, 0.35, 0.32],
      emissive: [0.52, 0.12, 0.12],
      shininess: 80,
      rim: 0.95,
      tag: districtData.boss.id,
    });
    const bossOrbit1 = engine.addMesh({
      geo: geoTorus,
      pos: [bx, cy + 2.9, bz],
      scale: [1.65, 1.65, 1.65],
      rot: [Math.PI * 0.38, 0.2, 0],
      color: [1.0, 0.78, 0.30],
      emissive: [0.65, 0.42, 0.10],
      shininess: 90,
      rim: 0.8,
    });
    const bossOrbit2 = engine.addMesh({
      geo: geoTorus,
      pos: [bx, cy + 2.9, bz],
      scale: [1.95, 1.95, 1.95],
      rot: [Math.PI * 0.15, 0.8, Math.PI * 0.4],
      color: isl.accent,
      emissive: [isl.accent[0]*0.55, isl.accent[1]*0.55, isl.accent[2]*0.55],
      alpha: 0.8,
      shininess: 90,
    });
    const bossLabel = engine.addBillboard({
      pos: [bx, cy + 5.75, bz],
      size: [5.1, 1.2],
      text: `BOSS: ${districtData.boss.shortName}`,
      subtext: '3-Stage Incident',
      accent: '#fb7185',
      alpha: 0.95,
    });

    nodes.push({
      id: districtData.boss.id,
      kind: 'boss',
      districtId: idx,
      boss: districtData.boss,
      pos: [bx, cy, bz],
      hitCenter: [bx, cy + 2.8, bz],
      hitRadius: 2.5,
      baseAccent: [0.98, 0.35, 0.32],
      baseHex: '#fb7185',
      crystal: bossCore,
      ring: bossRing,
      orbit: bossOrbit1,
      orbit2: bossOrbit2,
      label: bossLabel,
      phase: idx * 1.4,
    });

    // 3. Energy Bridge connecting this island to the next one
    if (idx < ISLAND_LAYOUT.length - 1) {
      const next = ISLAND_LAYOUT[idx + 1];
      const dx = next.center[0] - cx;
      const dy = next.center[1] - cy;
      const dz = next.center[2] - cz;
      const totalLen = Math.hypot(dx, dz);
      const yaw = Math.atan2(dx, dz);
      const startOff = r - 0.5;
      const endOff = next.radius - 0.5;
      const segLen = totalLen - startOff - endOff;
      const steps = 6;
      const bridgeMeshes = [];
      for (let s = 0; s < steps; s++) {
        const t = (s + 0.5) / steps;
        const along = startOff + segLen * t;
        const px = cx + (dx / totalLen) * along;
        const pz = cz + (dz / totalLen) * along;
        const py = cy + dy * t;
        const m = engine.addMesh({
          geo: geoBox,
          pos: [px, py - 0.12, pz],
          rot: [0, yaw, 0],
          scale: [3.2, 0.24, segLen / steps - 0.28],
          color: isl.accent,
          emissive: [isl.accent[0]*0.32, isl.accent[1]*0.32, isl.accent[2]*0.32],
          alpha: 0.72,
          shininess: 60,
          rim: 0.7,
        });
        bridgeMeshes.push(m);
      }
      bridges.push({
        ...computeBridges()[idx],
        meshes: bridgeMeshes,
      });
    }
  });

  // 4. Player Avatar: Hovering Ceramic Coffee-Mug Byte-Drone ("DukeBot")
  const playerParts = {
    body: engine.addMesh({
      geo: engine.getGeometry('mugBody', () => Geometry.cylinder(0.62, 0.52, 0.92, 16, true)),
      color: [0.95, 0.94, 0.91],
      shininess: 80,
      rim: 0.45,
    }),
    band: engine.addMesh({
      geo: engine.getGeometry('mugBand', () => Geometry.cylinder(0.635, 0.615, 0.2, 16, true)),
      color: [0.95, 0.55, 0.12],
      emissive: [0.30, 0.14, 0.02],
      shininess: 70,
    }),
    coffee: engine.addMesh({
      geo: geoDisc,
      scale: [0.56, 1, 0.56],
      color: [0.22, 0.11, 0.05],
      shininess: 96,
    }),
    handle: engine.addMesh({
      geo: geoTorus,
      scale: [0.28, 0.34, 0.28],
      color: [0.95, 0.94, 0.91],
      shininess: 80,
    }),
    visor: engine.addMesh({
      geo: geoBox,
      scale: [0.58, 0.22, 0.16],
      color: [0.18, 0.90, 0.98],
      emissive: [0.12, 0.68, 0.85],
      shininess: 96,
    }),
    halo: engine.addMesh({
      geo: geoTorus,
      scale: [0.92, 0.92, 0.92],
      color: [0.25, 0.88, 0.72],
      emissive: [0.15, 0.58, 0.48],
      alpha: 0.75,
      shininess: 90,
    }),
    shadow: engine.addMesh({
      geo: geoDisc,
      scale: [0.95, 1, 0.95],
      color: [0.02, 0.04, 0.08],
      alpha: 0.45,
      shininess: 0,
      rim: 0,
    }),
  };

  // Tap-to-move path markers: pooled dots + destination ring, hidden
  // until game.js lays out a route. Pooled so showing a path allocates
  // nothing per frame (phone-friendly).
  const pathDots = [];
  for (let i = 0; i < 56; i++) {
    const dot = engine.addMesh({
      geo: geoDisc,
      scale: [0.34, 1, 0.34],
      color: [0.45, 0.95, 1.0],
      emissive: [0.2, 0.55, 0.65],
      alpha: 0.85,
      shininess: 0,
      rim: 0,
    });
    dot.visible = false;
    pathDots.push(dot);
  }
  const destRing = engine.addMesh({
    geo: geoRing,
    scale: [1.1, 1, 1.1],
    color: [0.45, 0.95, 1.0],
    emissive: [0.25, 0.6, 0.7],
    alpha: 0.95,
    shininess: 0,
    rim: 0,
  });
  destRing.visible = false;

  return {
    islands: ISLAND_LAYOUT,
    pathDots,
    destRing,
    islandLabels,
    nodes,
    bridges,
    decoBlocks,
    animatedProps,
    playerParts,
  };
}
