// Cirrus Run — screenshot states: ?shot=start|play|end&seed=N.
// One clear job: build the exact state each screenshot shows, deterministically.
'use strict';

function applyShot(state, shot, seed) {
  if (shot === 'play') {
    state.screen = 'play';
    state.x = 2600;
    state.y = 300;
    state.speed = 190;
    state.throttle = 0.62;
    state.pitch = -0.08;
    state.fuel = 62;
    state.score = 450;
    state.ringsDone = 3;
    state.damage = 12;
    state.lives = 3;
    state.world.rings[0].done = true;
    state.world.rings[1].done = true;
    state.world.rings[2].done = true;
    state.world.stars[0].taken = true;
    state.world.stars[1].taken = true;
    return;
  }
  if (shot === 'end') {
    state.screen = 'end';
    state.endKind = 'landed';
    state.x = 6200;
    state.y = CONFIG.groundBase - 8;
    state.speed = 0;
    state.throttle = 0;
    state.score = 1240;
    state.ringsDone = 8;
    state.fuel = 18;
    state.damage = 8;
    state.lives = 3;
    for (const r of state.world.rings) r.done = true;
    return;
  }
  // Default: title screen.
  state.screen = 'title';
}
