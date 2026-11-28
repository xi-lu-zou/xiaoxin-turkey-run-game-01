'use strict';
/* Turkey Run — world simulation: physics, spawning, collisions, the chase. */
window.TR = window.TR || {};

TR.world = (function () {
  const GROUND_Y = 452;
  const ESCAPE_DISTANCE = 1000; // metres
  const PIXELS_PER_METRE = 46;

  function createWorld() {
    return {
      state: 'title', // title | play | caught | escaped
      timeMs: 0,
      distancePx: 0,
      score: 0,
      cornEaten: 0,
      lives: 3,
      speed: 265, // px per second, grows as you run
      scroll: 0,
      spawnTimer: 1.1,
      pickupTimer: 2.2,
      obstacles: [],
      pickups: [],
      turkey: {
        x: 250, y: GROUND_Y, vy: 0,
        onGround: true, ducking: false,
        invincibleUntil: 0, boostUntil: 0
      },
      farmerGap: 168, // px between farmer and turkey; small gap = danger
      farmer: { x: 82, groundY: GROUND_Y },
      shakeUntil: 0,
      flashUntil: 0
    };
  }

  function resetRun(w) {
    const fresh = createWorld();
    Object.keys(fresh).forEach(function (k) { w[k] = fresh[k]; });
    w.state = 'play';
  }

  function turkeyBox(w) {
    const t = w.turkey;
    if (t.ducking && t.onGround) {
      return { left: t.x - 30, right: t.x + 38, top: t.y - 34, bottom: t.y };
    }
    return { left: t.x - 26, right: t.x + 40, top: t.y - 74, bottom: t.y };
  }

  function obstacleBox(o) {
    if (o.kind === 'oven') return { left: o.x + 4, right: o.x + 60, top: o.y - 54, bottom: o.y };
    if (o.kind === 'hay') return { left: o.x + 4, right: o.x + 54, top: o.y - 36, bottom: o.y };
    // carving knife flies at standing-head height: duck to slip under it
    return { left: o.x - 34, right: o.x + 34, top: o.y - 10, bottom: o.y + 12 };
  }

  function boxesOverlap(a, b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }

  function spawnObstacle(w) {
    const roll = Math.random();
    const x = 1020;
    if (roll < 0.38) {
      w.obstacles.push({ kind: 'oven', x: x, y: GROUND_Y });
    } else if (roll < 0.68) {
      w.obstacles.push({ kind: 'knife', x: x, y: GROUND_Y - 62 });
    } else {
      w.obstacles.push({ kind: 'hay', x: x, y: GROUND_Y });
    }
  }

  function spawnPickup(w) {
    const pepper = Math.random() < 0.22;
    const flying = Math.random() < 0.4;
    w.pickups.push({
      kind: pepper ? 'pepper' : 'corn',
      x: 1020,
      y: flying ? GROUND_Y - 96 : GROUND_Y - 30,
      taken: false
    });
  }

  function stumble(w) {
    const t = w.turkey;
    w.lives -= 1;
    w.farmerGap = Math.max(26, w.farmerGap - 92); // the farmer lunges closer
    t.invincibleUntil = w.timeMs + 1400;
    w.shakeUntil = w.timeMs + 260;
    w.flashUntil = w.timeMs + 200;
    TR.audio.stumble();
    if (w.lives <= 0) {
      w.state = 'caught';
      TR.audio.caught();
    }
  }

  function update(w, dt, input) {
    w.timeMs += dt * 1000;
    if (w.state !== 'play') return;
    const t = w.turkey;

    // speed ramps up the longer the escape lasts
    const boosted = w.timeMs < t.boostUntil;
    w.speed = Math.min(560, w.speed + dt * 4.5);
    const runSpeed = w.speed * (boosted ? 1.55 : 1);
    w.scroll += runSpeed * dt;
    w.distancePx += runSpeed * dt;
    w.score += dt * 6;

    // horizontal shuffle
    if (input.left) t.x = Math.max(120, t.x - 170 * dt);
    if (input.right) t.x = Math.min(430, t.x + 170 * dt);

    // ducking and jumping
    t.ducking = !!input.duck && t.onGround;
    if (input.jumpPressed && t.onGround) {
      t.vy = -795;
      t.onGround = false;
      t.ducking = false;
      TR.audio.jump();
    }
    if (!t.onGround) {
      t.vy += (input.duck ? 3400 : 2050) * dt; // duck in air = fast fall
      t.y += t.vy * dt;
      if (t.y >= GROUND_Y) {
        t.y = GROUND_Y;
        t.vy = 0;
        t.onGround = true;
      }
    }

    // the farmer: falls behind while you run clean, surges when you stumble
    const targetGap = 168;
    if (w.farmerGap < targetGap) w.farmerGap = Math.min(targetGap, w.farmerGap + dt * 13);
    w.farmer.x = t.x - w.farmerGap;
    if (w.farmerGap <= 34) {
      w.state = 'caught';
      TR.audio.caught();
      return;
    }

    // spawning
    w.spawnTimer -= dt;
    if (w.spawnTimer <= 0) {
      spawnObstacle(w);
      const base = 1180 / runSpeed;
      w.spawnTimer = base * (0.82 + Math.random() * 0.65);
    }
    w.pickupTimer -= dt;
    if (w.pickupTimer <= 0) {
      spawnPickup(w);
      w.pickupTimer = 1.6 + Math.random() * 2.4;
    }

    // move and collide: obstacles
    const tBox = turkeyBox(w);
    const invincible = w.timeMs < t.invincibleUntil || boosted;
    for (let i = w.obstacles.length - 1; i >= 0; i--) {
      const o = w.obstacles[i];
      o.x -= runSpeed * dt;
      if (o.x < -90) { w.obstacles.splice(i, 1); continue; }
      if (!invincible && boxesOverlap(tBox, obstacleBox(o))) {
        w.obstacles.splice(i, 1);
        stumble(w);
        if (w.state !== 'play') return;
      }
    }

    // move and collect: pickups
    for (let i = w.pickups.length - 1; i >= 0; i--) {
      const p = w.pickups[i];
      p.x -= runSpeed * dt;
      if (p.x < -40) { w.pickups.splice(i, 1); continue; }
      const pBox = { left: p.x - 13, right: p.x + 13, top: p.y - 16, bottom: p.y + 16 };
      if (boxesOverlap(tBox, pBox)) {
        w.pickups.splice(i, 1);
        if (p.kind === 'corn') {
          w.cornEaten += 1;
          w.score += 25;
          // every 8th corn patches the turkey up: one heart back, up to full
          if (w.cornEaten % 8 === 0 && w.lives < 3) w.lives += 1;
          TR.audio.eatCorn();
        } else {
          w.score += 50;
          t.boostUntil = w.timeMs + 3000; // pepper power: fast and untouchable
          TR.audio.eatPepper();
        }
      }
    }

    if (distanceMetres(w) >= ESCAPE_DISTANCE) {
      w.state = 'escaped';
      w.score += 500;
      TR.audio.escaped();
    }
  }

  function distanceMetres(w) {
    return Math.floor(w.distancePx / PIXELS_PER_METRE);
  }

  function finalScore(w) {
    return Math.floor(w.score);
  }

  return {
    GROUND_Y: GROUND_Y,
    ESCAPE_DISTANCE: ESCAPE_DISTANCE,
    createWorld: createWorld,
    resetRun: resetRun,
    update: update,
    distanceMetres: distanceMetres,
    finalScore: finalScore
  };
})();
