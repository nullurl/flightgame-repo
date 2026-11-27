// Cirrus Run — world building: seeded terrain, rings, hazards, pickups.
// One clear job: turn a seed + mission into the world the plane flies through.
'use strict';

// Small deterministic RNG so a screenshot seed always draws the same ridge.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Rolling hills: a few sine layers plus seeded bumps. Flat where a runway sits.
function groundHeightAt(x, mission, rngBumps) {
  for (const r of mission.runways) {
    if (x >= r.at - 60 && x <= r.at + r.len + 60) return CONFIG.groundBase;
  }
  const hills = Math.sin(x * 0.0011) * 46 + Math.sin(x * 0.0029 + 1.7) * 26 + Math.sin(x * 0.0073 + 4.1) * 10;
  let bump = 0;
  for (const b of rngBumps) {
    const d = (x - b.x) / b.w;
    if (Math.abs(d) < 1) bump += b.h * (1 - d * d);
  }
  return CONFIG.groundBase - 60 + hills + bump;
}

function buildWorld(mission, seed) {
  const rng = mulberry32(seed);
  const bumps = [];
  for (let i = 0; i < 14; i++) {
    bumps.push({ x: 400 + rng() * (mission.length - 800), w: 220 + rng() * 320, h: -30 - rng() * 70 });
  }
  const groundAt = (x) => groundHeightAt(x, mission, bumps);

  const rings = [];
  const ringXs = [];
  for (let i = 0; i < mission.rings; i++) {
    ringXs.push(700 + (i * (mission.length - 1400)) / Math.max(1, mission.rings - 1));
  }
  for (const x of ringXs) {
    const gy = groundAt(x);
    rings.push({ x, y: gy - 150 - rng() * 220, done: false, r: CONFIG.ringRadius });
  }

  const stars = [];
  for (let i = 0; i < mission.stars; i++) {
    const x = 500 + rng() * (mission.length - 1000);
    stars.push({ x, y: groundAt(x) - 120 - rng() * 280, taken: false });
  }

  const cans = [];
  for (let i = 0; i < mission.cans; i++) {
    const x = 900 + rng() * (mission.length - 1600);
    cans.push({ x, y: groundAt(x) - 100 - rng() * 240, taken: false });
  }

  const birds = [];
  for (let i = 0; i < mission.birds; i++) {
    birds.push({
      x: 800 + rng() * (mission.length - 1200),
      y: 120 + rng() * 300,
      phase: rng() * 6.28,
      speed: CONFIG.birdSpeed * (0.8 + rng() * 0.5),
    });
  }

  const storms = [];
  for (let i = 0; i < mission.storms; i++) {
    storms.push({ x: 1000 + rng() * (mission.length - 1800), y: 90 + rng() * 160, w: 260 + rng() * 160, h: 90 + rng() * 60 });
  }

  const clouds = [];
  for (let i = 0; i < 26; i++) {
    clouds.push({ x: rng() * (mission.length + 800), y: 40 + rng() * 180, s: 0.6 + rng() * 1.1, drift: 6 + rng() * 10 });
  }

  return { mission, seed, bumps, groundAt, rings, stars, cans, birds, storms, clouds };
}
