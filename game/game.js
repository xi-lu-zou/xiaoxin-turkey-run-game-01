'use strict';
/* Turkey Run — main loop, rendering, HUD, screens and input. */
window.TR = window.TR || {};

(function () {
  const W = 960, H = 540;
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const S = TR.sprites;
  const world = TR.world.createWorld();

  const input = { left: false, right: false, duck: false, jumpPressed: false };
  const startButton = { x: W / 2 - 110, y: 356, w: 220, h: 58 };
  const restartButton = { x: W / 2 - 110, y: 372, w: 220, h: 58 };

  function startRun() {
    TR.audio.unlock();
    TR.audio.gobble();
    TR.world.resetRun(world);
  }

  /* ---------- rendering ---------- */

  function drawScene(timeMs) {
    const scroll = world.scroll;
    S.drawSky(ctx, W, H, TR.world.GROUND_Y);
    S.drawClouds(ctx, W, scroll * 0.12);
    S.drawMountains(ctx, W, TR.world.GROUND_Y, scroll * 0.3);
    S.drawTrees(ctx, W, TR.world.GROUND_Y, scroll * 0.5);
    S.drawFence(ctx, W, TR.world.GROUND_Y, scroll * 0.75);
    S.drawGround(ctx, W, H, TR.world.GROUND_Y, scroll);

    for (let i = 0; i < world.pickups.length; i++) {
      const p = world.pickups[i];
      if (p.kind === 'corn') S.drawCorn(ctx, p, timeMs); else S.drawPepper(ctx, p, timeMs);
    }
    for (let i = 0; i < world.obstacles.length; i++) {
      const o = world.obstacles[i];
      if (o.kind === 'oven') S.drawOven(ctx, o);
      else if (o.kind === 'knife') S.drawKnife(ctx, o, timeMs);
      else S.drawHay(ctx, o);
    }

    const farmer = { x: world.turkey.x - world.farmerGap, groundY: TR.world.GROUND_Y };
    S.drawFarmer(ctx, farmer, timeMs);
    const t = world.turkey;
    S.drawTurkey(ctx, {
      x: t.x, y: t.y, ducking: t.ducking, onGround: t.onGround,
      invincible: world.state === 'play' && timeMs < t.invincibleUntil
    }, timeMs);

    if (timeMs < world.flashUntil) {
      ctx.fillStyle = 'rgba(210, 59, 46, 0.18)';
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawHUD() {
    // top bar
    ctx.fillStyle = 'rgba(43, 26, 16, 0.72)';
    S.roundRect(ctx, 12, 10, W - 24, 52, 12, 'rgba(43, 26, 16, 0.72)');
    ctx.fillStyle = '#ffe9bd';
    ctx.font = 'bold 22px Georgia';
    ctx.textAlign = 'left';
    ctx.fillText('Score: ' + TR.world.finalScore(world), 28, 44);
    ctx.textAlign = 'center';
    const metres = TR.world.distanceMetres(world);
    ctx.fillText('Distance: ' + metres + ' m / ' + TR.world.ESCAPE_DISTANCE + ' m', W / 2 + 30, 44);
    // hearts
    for (let i = 0; i < 3; i++) {
      S.drawHeart(ctx, W - 118 + i * 36, 30, i < world.lives);
    }
    // escape progress bar
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(28, 70, W - 56, 8);
    ctx.fillStyle = '#7ec850';
    ctx.fillRect(28, 70, (W - 56) * Math.min(1, metres / TR.world.ESCAPE_DISTANCE), 8);
    // danger warning when the farmer is close
    if (world.state === 'play' && world.farmerGap < 80 && Math.floor(world.timeMs / 240) % 2 === 0) {
      ctx.fillStyle = '#d23b2e';
      ctx.font = 'bold 26px Georgia';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ THE FARMER IS RIGHT BEHIND YOU! ⚠', W / 2, 116);
    }
    if (world.timeMs < world.turkey.boostUntil) {
      ctx.fillStyle = '#d23b2e';
      ctx.font = 'bold 18px Georgia';
      ctx.textAlign = 'left';
      ctx.fillText('🌶 PEPPER POWER!', 28, 108);
    }
  }

  function drawButton(rect, label, color) {
    S.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14, color);
    ctx.strokeStyle = '#5a3410';
    ctx.lineWidth = 3;
    ctx.strokeRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4);
    ctx.fillStyle = '#fff7e0';
    ctx.font = 'bold 26px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + 38);
  }

  function drawTitleScreen() {
    ctx.fillStyle = 'rgba(43, 26, 16, 0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 74px Georgia';
    ctx.fillText('TURKEY RUN', W / 2, 128);
    ctx.fillStyle = '#ffe9bd';
    ctx.font = 'italic 26px Georgia';
    ctx.fillText('The Great Thanksgiving Escape', W / 2, 168);
    ctx.font = '20px Georgia';
    ctx.fillText('You are the turkey. Dinner is at six. The farmer wants YOU on the table!', W / 2, 222);
    ctx.fillText('Jump the ovens and hay bales, duck the flying carving knives,', W / 2, 252);
    ctx.fillText('grab corn for points and peppers for speed. Reach 1000 m to escape!', W / 2, 280);
    ctx.font = 'bold 19px Georgia';
    ctx.fillText('SPACE / ↑ jump · ↓ duck · ← → shuffle · click to jump', W / 2, 318);
    drawButton(startButton, '▶  START RUN', '#c94f2e');
    ctx.font = '16px Georgia';
    ctx.fillStyle = '#ffe9bd';
    ctx.fillText('Three stumbles and the farmer catches you. Do not become dinner!', W / 2, 452);
  }

  function drawEndScreen(escaped) {
    ctx.fillStyle = escaped ? 'rgba(30, 70, 25, 0.55)' : 'rgba(70, 20, 12, 0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = escaped ? '#aef29a' : '#ffb3a0';
    ctx.font = 'bold 68px Georgia';
    ctx.fillText(escaped ? 'YOU ESCAPED!' : 'Caught!', W / 2, 140);
    ctx.fillStyle = '#ffe9bd';
    ctx.font = 'italic 23px Georgia';
    ctx.fillText(escaped
      ? 'You outran the farmer and lived to gobble another day!'
      : 'The farmer finally grabbed you... Thanksgiving is saved (for him).', W / 2, 182);
    ctx.font = 'bold 26px Georgia';
    ctx.fillText('Final Score: ' + TR.world.finalScore(world), W / 2, 248);
    ctx.font = '22px Georgia';
    ctx.fillText('Distance: ' + TR.world.distanceMetres(world) + ' m of ' + TR.world.ESCAPE_DISTANCE + ' m', W / 2, 286);
    ctx.fillText('Corn eaten: ' + world.cornEaten + ' 🌽', W / 2, 320);
    drawButton(restartButton, '↻  RUN AGAIN', '#c94f2e');
  }

  function render() {
    ctx.save();
    if (world.timeMs < world.shakeUntil) {
      ctx.translate((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 5);
    }
    const timeMs = world.state === 'title' ? performance.now() : world.timeMs;
    drawScene(timeMs);
    ctx.restore();
    if (world.state === 'play') drawHUD();
    if (world.state === 'title') { drawHUDPreview(); drawTitleScreen(); }
    if (world.state === 'caught') { drawHUD(); drawEndScreen(false); }
    if (world.state === 'escaped') { drawHUD(); drawEndScreen(true); }
  }

  function drawHUDPreview() {
    // on the title screen the HUD values are zeroed; draw the bar so players see it
    ctx.fillStyle = 'rgba(43, 26, 16, 0.72)';
    S.roundRect(ctx, 12, 10, W - 24, 52, 12, 'rgba(43, 26, 16, 0.72)');
    ctx.fillStyle = '#ffe9bd';
    ctx.font = 'bold 22px Georgia';
    ctx.textAlign = 'left';
    ctx.fillText('Score: 0', 28, 44);
    ctx.textAlign = 'center';
    ctx.fillText('Distance: 0 m / 1000 m', W / 2 + 30, 44);
    for (let i = 0; i < 3; i++) S.drawHeart(ctx, W - 118 + i * 36, 30, true);
  }

  /* ---------- input ---------- */

  function pointInRect(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

  function pressPrimary(x, y) {
    TR.audio.unlock();
    if (world.state === 'title') {
      if (x === null || pointInRect(x, y, startButton)) startRun();
    } else if (world.state === 'caught' || world.state === 'escaped') {
      if (x === null || pointInRect(x, y, restartButton)) startRun();
    } else if (world.state === 'play') {
      input.jumpPressed = true;
    }
  }

  canvas.addEventListener('pointerdown', function (ev) {
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * (W / rect.width);
    const y = (ev.clientY - rect.top) * (H / rect.height);
    pressPrimary(x, y);
  });

  window.addEventListener('keydown', function (ev) {
    if (ev.code === 'ArrowDown' || ev.code === 'KeyS') { input.duck = true; ev.preventDefault(); }
    if (ev.code === 'ArrowLeft' || ev.code === 'KeyA') input.left = true;
    if (ev.code === 'ArrowRight' || ev.code === 'KeyD') input.right = true;
    if (ev.code === 'Space' || ev.code === 'ArrowUp' || ev.code === 'KeyW') {
      ev.preventDefault();
      if (!ev.repeat) {
        if (world.state === 'play') input.jumpPressed = true;
        else pressPrimary(null, null);
      }
    }
    if (ev.code === 'Enter' && world.state !== 'play') pressPrimary(null, null);
  });

  window.addEventListener('keyup', function (ev) {
    if (ev.code === 'ArrowDown' || ev.code === 'KeyS') input.duck = false;
    if (ev.code === 'ArrowLeft' || ev.code === 'KeyA') input.left = false;
    if (ev.code === 'ArrowRight' || ev.code === 'KeyD') input.right = false;
  });

  /* ---------- screenshot staging (the game's own render, for screenshots/) ---------- */

  function stageShotScene(name) {
    if (name === 'play') {
      TR.world.resetRun(world);
      world.timeMs = 42000;
      world.distancePx = 342 * 46;
      world.score = 1155;
      world.cornEaten = 7;
      world.lives = 2;
      world.scroll = 5200;
      world.turkey.x = 330;
      world.farmerGap = 120;
      world.obstacles.push({ kind: 'oven', x: 640, y: TR.world.GROUND_Y });
      world.obstacles.push({ kind: 'knife', x: 830, y: TR.world.GROUND_Y - 62 });
      world.obstacles.push({ kind: 'hay', x: 90, y: TR.world.GROUND_Y });
      world.pickups.push({ kind: 'corn', x: 520, y: TR.world.GROUND_Y - 96 });
      world.pickups.push({ kind: 'pepper', x: 760, y: TR.world.GROUND_Y - 30 });
      world.state = 'play';
    } else if (name === 'caught') {
      stageShotScene('play');
      world.state = 'caught';
      world.score = 1610;
      world.distancePx = 486 * 46;
      world.cornEaten = 11;
      world.lives = 0;
      world.farmerGap = 40;
    } else if (name === 'escaped') {
      stageShotScene('play');
      world.state = 'escaped';
      world.score = 3240;
      world.distancePx = 1000 * 46;
      world.cornEaten = 23;
      world.lives = 2;
      world.farmerGap = 190;
    }
  }

  const shotName = new URLSearchParams(window.location.search).get('shot');
  if (shotName) stageShotScene(shotName);

  /* ---------- main loop ---------- */

  let lastTs = null;
  function frame(ts) {
    if (lastTs === null) lastTs = ts;
    let dt = (ts - lastTs) / 1000;
    lastTs = ts;
    if (dt > 0.05) dt = 0.05;
    if (!shotName) {
      if (world.state === 'title') world.timeMs += dt * 1000;
      TR.world.update(world, dt, input);
    }
    input.jumpPressed = false;
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
