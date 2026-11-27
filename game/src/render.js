// Cirrus Run — all drawing: sky, terrain, plane, HUD, screens.
// One clear job: turn game state into pixels. No logic lives here.
'use strict';

function drawSky(ctx, W, H, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, CONFIG.skyTop);
  g.addColorStop(0.55, CONFIG.skyMid);
  g.addColorStop(1, CONFIG.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Sun with a slow halo pulse.
  const sx = W - 180, sy = 96;
  ctx.save();
  ctx.globalAlpha = 0.25 + 0.05 * Math.sin(t * 0.8);
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath(); ctx.arc(sx, sy, 74, 0, 6.2832); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffdf6b';
  ctx.beginPath(); ctx.arc(sx, sy, 52, 0, 6.2832); ctx.fill();
}

function drawClouds(ctx, world, camX, W, t) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (const c of world.clouds) {
    const x = c.x - camX * 0.35 + ((t * c.drift) % 1400);
    const sx = ((x % 1800) + 1800) % 1800 - 260;
    if (sx < -220 || sx > W + 220) continue;
    ctx.beginPath();
    ctx.ellipse(sx, c.y, 62 * c.s, 22 * c.s, 0, 0, 6.2832);
    ctx.ellipse(sx + 44 * c.s, c.y + 8, 44 * c.s, 17 * c.s, 0, 0, 6.2832);
    ctx.ellipse(sx - 46 * c.s, c.y + 9, 40 * c.s, 15 * c.s, 0, 0, 6.2832);
    ctx.fill();
  }
  // Storm cells: dark, flat-bottomed, lit from within now and then.
  for (const s of world.storms) {
    const sx = s.x - camX;
    if (sx < -s.w || sx > W + s.w) continue;
    const flash = Math.sin(t * 2.1 + s.x) > 0.92;
    ctx.fillStyle = flash ? '#5a5f7a' : '#3d4257';
    ctx.beginPath();
    ctx.ellipse(sx, s.y, s.w / 2, s.h / 2, 0, 0, 6.2832);
    ctx.ellipse(sx - s.w * 0.28, s.y + 12, s.w * 0.28, s.h * 0.32, 0, 0, 6.2832);
    ctx.ellipse(sx + s.w * 0.3, s.y + 10, s.w * 0.3, s.h * 0.34, 0, 0, 6.2832);
    ctx.fill();
    if (flash) {
      ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sx - 10, s.y + s.h * 0.3);
      ctx.lineTo(sx + 4, s.y + s.h * 0.75); ctx.lineTo(sx - 4, s.y + s.h * 0.75);
      ctx.lineTo(sx + 12, s.y + s.h * 1.1); ctx.stroke();
    }
  }
}

function drawTerrain(ctx, world, camX, W, H) {
  // Sea band, then the ridge line, then grass on top.
  ctx.fillStyle = '#2e6da8';
  ctx.fillRect(0, CONFIG.groundBase + 40, W, H - CONFIG.groundBase - 40);
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let sx = 0; sx <= W; sx += 8) {
    ctx.lineTo(sx, world.groundAt(camX + sx));
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 300, 0, H);
  g.addColorStop(0, '#7fae5a');
  g.addColorStop(1, '#4c7a35');
  ctx.fillStyle = g;
  ctx.fill();
  // Runway strips.
  for (const r of world.mission.runways) {
    const sx = r.at - camX;
    if (sx + r.len < 0 || sx > W) continue;
    ctx.fillStyle = '#3a3f46';
    ctx.fillRect(sx, CONFIG.groundBase - 4, r.len, 10);
    ctx.fillStyle = '#f5f5f5';
    for (let i = 0; i < 6; i++) ctx.fillRect(sx + 20 + i * (r.len / 6), CONFIG.groundBase - 1, 26, 3);
  }
}

function drawRing(ctx, ring, camX) {
  const sx = ring.x - camX;
  ctx.save();
  ctx.lineWidth = 7;
  ctx.strokeStyle = ring.done ? '#37d67a' : '#ffb020';
  ctx.shadowColor = ring.done ? '#37d67a' : '#ffb020';
  ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.arc(sx, ring.y, ring.r, 0, 6.2832); ctx.stroke();
  ctx.restore();
}

function drawStar(ctx, star, camX, t) {
  const sx = star.x - camX;
  const tw = 0.75 + 0.25 * Math.sin(t * 4 + star.x);
  ctx.save();
  ctx.globalAlpha = tw;
  ctx.fillStyle = '#ffe14d';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? 15 : 7;
    ctx[i === 0 ? 'moveTo' : 'lineTo'](sx + Math.cos(a) * r, star.y + Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawBird(ctx, bird, camX, t) {
  const sx = bird.x - camX;
  const flap = Math.sin(t * 10 + bird.phase) * 8;
  ctx.strokeStyle = '#22242a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx - 12, bird.y - flap);
  ctx.quadraticCurveTo(sx, bird.y + 4, sx + 12, bird.y - flap);
  ctx.stroke();
}

function drawCan(ctx, can, camX, t) {
  const sx = can.x - camX;
  const bob = Math.sin(t * 2 + can.x) * 5;
  ctx.fillStyle = '#e23b3b';
  ctx.fillRect(sx - 9, can.y - 13 + bob, 18, 26);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('F', sx, can.y + 5 + bob);
}

function drawPlane(ctx, px, py, pitch, throttle, t) {
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(pitch);
  // Prop blur when the throttle is up.
  if (throttle > 0.05) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(34, 0, 4 + throttle * 10, 26, 0, 0, 6.2832); ctx.fill();
  }
  // Fuselage, wings, tail — a little red high-wing bush plane.
  ctx.fillStyle = '#d9382b';
  ctx.beginPath(); ctx.moveTo(-34, 2); ctx.quadraticCurveTo(-10, -12, 30, -2);
  ctx.lineTo(34, 0); ctx.lineTo(30, 6); ctx.quadraticCurveTo(-8, 12, -34, 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4f6f8';
  ctx.fillRect(-14, -16, 34, 7);           // wing
  ctx.fillStyle = '#8a1f16';
  ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-44, -14); ctx.lineTo(-38, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#bfe8ff';               // lit cockpit
  ctx.beginPath(); ctx.arc(12, -4, 6, 0, 6.2832); ctx.fill();
  ctx.restore();
}

function drawHud(ctx, s, W) {
  const altFt = Math.max(0, Math.round((CONFIG.groundBase - s.y) * 3));
  const spdKt = Math.round(s.speed * 0.9);
  const hdg = Math.round(((s.pitch * 57.3) + 90 + 360) % 360);
  ctx.fillStyle = 'rgba(6,24,44,0.72)';
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ALT  ' + altFt + ' ft', 18, 26);
  ctx.fillText('SPD  ' + spdKt + ' kt', 18, 50);
  ctx.fillText('HDG  ' + String(hdg).padStart(3, '0') + '°', 210, 26);
  ctx.fillText('FUEL', 210, 50);
  ctx.fillStyle = s.fuel > 25 ? '#37d67a' : '#ff5a4d';
  ctx.fillRect(268, 40, 120 * (s.fuel / 100), 12);
  ctx.strokeStyle = '#eaf6ff'; ctx.lineWidth = 1;
  ctx.strokeRect(268, 40, 120, 12);
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('SCORE ' + s.score, 440, 26);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(s.mission.name, 440, 50);
  ctx.fillText('RINGS ' + s.ringsDone + '/' + s.world.mission.rings, 700, 26);
  ctx.fillText('DIST ' + Math.round(s.x / 100) / 10 + ' km', 700, 50);
  ctx.fillStyle = '#ff8a7a';
  ctx.fillText('DMG ' + Math.round(s.damage) + '%', 900, 26);
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText('✈'.repeat(s.lives), 900, 50);
  // Throttle + attitude mini-gauges, bottom left.
  ctx.fillStyle = 'rgba(6,24,44,0.72)';
  ctx.beginPath(); ctx.arc(64, 656, 46, 0, 6.2832); ctx.fill();
  ctx.strokeStyle = '#7ec8f7'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(64, 656, 46, -Math.PI / 2, -Math.PI / 2 + s.throttle * 6.2832); ctx.stroke();
  ctx.fillStyle = '#eaf6ff'; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('THR ' + Math.round(s.throttle * 100) + '%', 64, 660);
  ctx.fillStyle = 'rgba(6,24,44,0.72)';
  ctx.fillRect(124, 622, 150, 68);
  ctx.strokeStyle = '#37d67a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(124, 656); ctx.lineTo(274, 656 - s.pitch * 260); ctx.stroke();
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText('ATTITUDE', 199, 640);
}

function drawTitle(ctx, s, W, H, t) {
  ctx.fillStyle = 'rgba(6,24,44,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('CIRRUS RUN', W / 2, 210);
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('a pocket flight game — throttle, pitch, rings, runways', W / 2, 258);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '20px system-ui, sans-serif';
  MISSIONS.forEach((m, i) => {
    const y = 330 + i * 62;
    ctx.fillStyle = i === s.missionIndex ? '#ffd34d' : '#eaf6ff';
    ctx.fillText((i + 1) + '  ' + m.name + '  —  ' + m.brief, W / 2, y);
  });
  const blink = 0.6 + 0.4 * Math.sin(t * 3);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press 1 / 2 / 3 to pick a sortie — or click to fly the highlighted one', W / 2, 560);
  ctx.globalAlpha = 1;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#9db8d2';
  ctx.fillText('↑/W throttle · ←/→ pitch · Space flare on landing · P pause · R restart', W / 2, 600);
}

function drawEnd(ctx, s, W, H) {
  ctx.fillStyle = 'rgba(6,24,44,0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  const won = s.endKind === 'landed';
  ctx.fillStyle = won ? '#37d67a' : '#ff5a4d';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(won ? 'MISSION COMPLETE' : 'DOWN IN THE FIELD', W / 2, 260);
  ctx.fillStyle = '#fff';
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText(won ? 'Wheels down, rings threaded, fuel to spare. The bay is yours.'
    : s.endReason, W / 2, 316);
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('SCORE ' + s.score + '   ·   RINGS ' + s.ringsDone + '/' + s.world.mission.rings +
    '   ·   DIST ' + Math.round(s.x / 100) / 10 + ' km', W / 2, 380);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Press R to fly again, or T for the title screen', W / 2, 440);
}

function drawPaused(ctx, W, H) {
  ctx.fillStyle = 'rgba(6,24,44,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', W / 2, H / 2);
}
