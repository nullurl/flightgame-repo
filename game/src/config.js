// Cirrus Run — tuning constants and mission definitions.
// One clear job: every number the game balances on lives here.
'use strict';

const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 720,
  groundBase: 620,          // sea-level ground line in px from the top
  planeScreenX: 320,        // plane stays near the left third of the screen
  maxSpeed: 320,            // px per second at full throttle
  minSpeed: 60,
  climbRate: 150,           // px/s gained while pitching up at speed
  diveRate: 190,
  gravity: 26,              // gentle sink when the throttle is idle
  fuelDrain: 2.6,           // fuel units per second at full throttle
  fuelTank: 100,
  maxDamage: 100,
  ringRadius: 46,
  starRadius: 14,
  birdSpeed: 140,
  cloudDamage: 9,           // damage per second inside a storm cloud
  startLives: 3,
  skyTop: '#2f7fc9',
  skyMid: '#7ec8f7',
  skyLow: '#cfeefb',
};

// Three sorties, three different jobs for the pilot.
const MISSIONS = [
  {
    id: 'rings',
    name: 'SORTIE 1 — RING RUN',
    brief: 'Thread all 8 sky rings over the bay, then land on the far strip.',
    length: 6400,
    fuel: 100,
    rings: 8,
    stars: 10,
    birds: 4,
    storms: 2,
    cans: 3,
    runways: [{ at: 6200, len: 420 }],
  },
  {
    id: 'islands',
    name: 'SORTIE 2 — ISLAND HOP',
    brief: 'Two short island strips. Land on both, gentle as you like.',
    length: 7200,
    fuel: 110,
    rings: 5,
    stars: 8,
    birds: 6,
    storms: 3,
    cans: 4,
    runways: [{ at: 2600, len: 380 }, { at: 6900, len: 420 }],
  },
  {
    id: 'storm',
    name: 'SORTIE 3 — STORM FRONT',
    brief: 'A squall line over the ridge. Six rings, heavy weather, no excuses.',
    length: 6800,
    fuel: 120,
    rings: 6,
    stars: 12,
    birds: 8,
    storms: 6,
    cans: 5,
    runways: [{ at: 6600, len: 420 }],
  },
];
