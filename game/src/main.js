// Cirrus Run — game loop, input, physics and state machine.
// One clear job: advance the simulation and hand each frame to the renderer.
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = CONFIG.canvasWidth;
const H = CONFIG.canvasHeight;

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '7', 10) || 7;

function newState(missionIndex) {
  const mission = MISSIONS[missionIndex];
  const world = buildWorld(mission, seed);
  return {
    screen: 'title',
    missionIndex,
    mission,
    world,
    x: 0, y: 420, vy: 0,
    speed: 0, throttle: 0, pitch: 0,
    fuel: mission.fuel, damage: 0, score: 0,
    ringsDone: 0, lives: CONFIG.startLives,
    endKind: null, endReason: '',
    t: 0, paused: false,
    keys: {}, mouseDown: false,
    crashedAt: 0,
  };
}

let state = newState(0);
applyShot(state, params.get('shot'), seed);

function groundYAtScreen(sx) {
  return state.world.groundAt(state.x + sx);
}

function resetToMission(i) {
  state = newState(i);
  applyShot(state, params.get('shot'), seed);
}

function crash(reason) {
  state.lives -= 1;
  state.endReason = reason;
  if (state.lives <= 0) {
    state.screen = 'end';
    state.endKind = 'crashed';
  } else {
    // Bounce back to the last runway with a fresh plane, score kept.
    state.x = Math.max(0, state.x - 800);
    state.y = 320;
    state.vy = 0;
    state.speed = 120;
    state.damage = 0;
    state.fuel = Math.max(30, state.fuel);
    state.crashedAt = state.t;
  }
}

function update(dt) {
  const s = state;
  if (s.screen !== 'play' || s.paused) return;
  s.t += dt;

  // Throttle and pitch from keys or mouse.
  if (s.keys.ArrowUp || s.keys.KeyW) s.throttle = Math.min(1, s.throttle + dt * 0.9);
  if (s.keys.ArrowDown || s.keys.KeyS) s.throttle = Math.max(0, s.throttle - dt * 0.9);
  if (s.keys.ArrowLeft || s.keys.KeyA) s.pitch = Math.max(-0.5, s.pitch - dt * 1.4);
  if (s.keys.ArrowRight || s.keys.KeyD) s.pitch = Math.min(0.5, s.pitch + dt * 1.4);
  if (s.mouseDown) s.pitch = Math.max(-0.5, s.pitch - dt * 1.8);
  if (s.keys.Space) { s.pitch = Math.max(-0.12, Math.min(0.12, s.pitch * 0.9)); s.speed = Math.max(60, s.speed - dt * 40); }

  const targetSpeed = CONFIG.minSpeed + s.throttle * (CONFIG.maxSpeed - CONFIG.minSpeed);
  s.speed += (targetSpeed - s.speed) * Math.min(1, dt * 1.2);
  s.vy = -Math.sin(s.pitch) * s.speed * 0.55 + (1 - s.throttle) * CONFIG.gravity;
  s.y += s.vy * dt;
  s.x += s.speed * dt;

  // Fuel: throttle burns it, cans refill it.
  s.fuel = Math.max(0, s.fuel - s.throttle * CONFIG.fuelDrain * dt);
  if (s.fuel <= 0 && s.speed < 90) crash('Out of fuel over open water.');

  // Ceiling.
  if (s.y < 46) { s.y = 46; s.vy = 0; }

  // Rings, stars, cans.
  for (const r of s.world.rings) {
    if (!r.done && Math.abs(s.x + CONFIG.planeScreenX - r.x) < 26 && Math.abs(s.y - r.y) < r.r) {
      r.done = true; s.ringsDone += 1; s.score += 100;
    }
  }
  for (const st of s.world.stars) {
    if (!st.taken && Math.abs(s.x + CONFIG.planeScreenX - st.x) < 30 && Math.abs(s.y - st.y) < 30) {
      st.taken = true; s.score += 25;
    }
  }
  for (const c of s.world.cans) {
    if (!c.taken && Math.abs(s.x + CONFIG.planeScreenX - c.x) < 30 && Math.abs(s.y - c.y) < 30) {
      c.taken = true; s.fuel = Math.min(100, s.fuel + 30); s.score += 10;
    }
  }

  // Birds: moving hazards.
  for (const b of s.world.birds) {
    b.x -= b.speed * dt;
    if (b.x < s.x - 200) b.x = s.x + 1400 + Math.random() * 400;
    const bx = b.x - s.x;
    if (Math.abs(bx - CONFIG.planeScreenX) < 26 && Math.abs(b.y - s.y) < 22) {
      s.damage += 18; b.x = s.x + 1500;
      if (s.damage >= CONFIG.maxDamage) crash('A gull took out the prop.');
    }
  }

  // Storm cells: damage + turbulence inside.
  for (const st of s.world.storms) {
    const sx = st.x - s.x;
    if (sx > -40 && sx < 360 && Math.abs(s.y - st.y) < st.h) {
      s.damage += CONFIG.cloudDamage * dt;
      s.y += (Math.random() - 0.5) * 60 * dt;
      if (s.damage >= CONFIG.maxDamage) crash('The storm tore the wings off.');
    }
  }

  // Terrain: the ground is the final examiner.
  const gy = groundYAtScreen(CONFIG.planeScreenX);
  const onRunway = s.world.mission.runways.some((r) => s.x + CONFIG.planeScreenX >= r.at && s.x + CONFIG.planeScreenX <= r.at + r.len);
  if (s.y + 10 >= gy) {
    if (onRunway && Math.abs(s.vy) < 90 && s.speed < 200) {
      // Touchdown: mission complete when it is the final strip.
      const strip = s.world.mission.runways[s.world.mission.runways.length - 1];
      if (s.x + CONFIG.planeScreenX >= strip.at) {
        s.screen = 'end'; s.endKind = 'landed'; s.score += 200; s.speed = 0; s.throttle = 0;
      } else {
        s.score += 150; s.y = gy - 10; s.vy = 0; s.speed = Math.max(80, s.speed * 0.4);
      }
    } else {
      crash('Clipped the ridge at full tilt.');
    }
  }

  // Distance score trickles in.
  s.score += Math.round(s.speed * dt * 0.02);

  // End of the world: flew past the last runway without landing.
  if (s.x > s.world.mission.length + 400) crash('Overshot the strip and ran out of sky.');
}

function render() {
  const s = state;
  const camX = Math.max(0, s.x);
  drawSky(ctx, W, H, s.t);
  drawClouds(ctx, s.world, camX, W, s.t);
  drawTerrain(ctx, s.world, camX, W, H);
  for (const r of s.world.rings) if (!r.done || true) drawRing(ctx, r, camX);
  for (const st of s.world.stars) if (!st.taken) drawStar(ctx, st, camX, s.t);
  for (const c of s.world.cans) if (!c.taken) drawCan(ctx, c, camX, s.t);
  for (const b of s.world.birds) drawBird(ctx, b, camX, s.t);
  if (s.screen === 'play' || s.screen === 'end') {
    const px = s.screen === 'end' && s.endKind === 'landed' ? s.x + CONFIG.planeScreenX - camX : CONFIG.planeScreenX;
    drawPlane(ctx, px, s.y, s.pitch, s.throttle, s.t);
  } else {
    drawPlane(ctx, CONFIG.planeScreenX, 430, -0.06, 0.25, s.t);
  }
  if (s.screen === 'play') drawHud(ctx, s, W);
  if (s.screen === 'title') drawTitle(ctx, s, W, H, s.t);
  if (s.screen === 'end') drawEnd(ctx, s, W, H);
  if (s.paused) drawPaused(ctx, W, H);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

addEventListener('keydown', (e) => {
  const s = state;
  s.keys[e.code] = true;
  if (e.code === 'Space') e.preventDefault();
  if (s.screen === 'title') {
    if (e.code === 'Digit1') resetToMission(0);
    if (e.code === 'Digit2') resetToMission(1);
    if (e.code === 'Digit3') resetToMission(2);
    if (e.code === 'Enter' || e.code === 'Space') { s.screen = 'play'; s.speed = 120; s.throttle = 0.55; }
    return;
  }
  if (s.screen === 'end' && (e.code === 'KeyR' || e.code === 'Enter')) { resetToMission(s.missionIndex); state.screen = 'play'; state.speed = 120; state.throttle = 0.55; return; }
  if (s.screen === 'end' && e.code === 'KeyT') { resetToMission(s.missionIndex); return; }
  if (e.code === 'KeyP' && s.screen === 'play') s.paused = !s.paused;
  if (e.code === 'KeyR' && s.screen === 'play') { resetToMission(s.missionIndex); state.screen = 'play'; state.speed = 120; state.throttle = 0.55; }
});
addEventListener('keyup', (e) => { state.keys[e.code] = false; });
canvas.addEventListener('mousedown', () => { state.mouseDown = true; });
addEventListener('mouseup', () => { state.mouseDown = false; });
canvas.addEventListener('click', () => {
  const s = state;
  if (s.screen === 'title') { s.screen = 'play'; s.speed = 120; s.throttle = 0.55; }
});
requestAnimationFrame(frame);
