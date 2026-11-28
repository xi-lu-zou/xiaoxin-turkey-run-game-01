'use strict';
/* Turkey Run — every sprite is drawn with Canvas paths. No image files. */
window.TR = window.TR || {};

TR.sprites = (function () {
  function ellipse(ctx, x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function roundRect(ctx, x, y, w, h, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fill();
  }

  /* ---- background layers (drawn with parallax offsets in game.js) ---- */

  function drawSky(ctx, w, h, groundY) {
    const grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, '#7ec3e8');
    grad.addColorStop(0.55, '#bfe3f2');
    grad.addColorStop(1, '#ffe9bd');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, groundY + 2);
    // low autumn sun
    ellipse(ctx, w - 130, 84, 40, 40, '#ffd94d');
    ellipse(ctx, w - 130, 84, 52, 52, 'rgba(255, 217, 77, 0.25)');
  }

  function drawClouds(ctx, w, offset) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    const span = 340;
    for (let i = -1; i < 5; i++) {
      const cx = i * span - (offset % span) + 60;
      const cy = 52 + (i % 3) * 34;
      ellipse(ctx, cx, cy, 42, 17, 'rgba(255,255,255,0.92)');
      ellipse(ctx, cx + 30, cy + 5, 32, 13, 'rgba(255,255,255,0.92)');
      ellipse(ctx, cx - 32, cy + 6, 28, 12, 'rgba(255,255,255,0.92)');
    }
  }

  function drawMountains(ctx, w, groundY, offset) {
    ctx.fillStyle = '#9db38a';
    const span = 420;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    for (let i = -1; i < 5; i++) {
      const bx = i * span - (offset % span);
      ctx.lineTo(bx + 110, groundY - 150);
      ctx.lineTo(bx + 220, groundY - 40);
      ctx.lineTo(bx + 320, groundY - 120);
      ctx.lineTo(bx + span, groundY);
    }
    ctx.lineTo(w, groundY);
    ctx.closePath();
    ctx.fill();
    // red barn silhouette on the hills
    const barnX = 620 - (offset * 0.9 % 1400);
    ctx.fillStyle = '#b3402a';
    ctx.fillRect(barnX, groundY - 118, 74, 52);
    ctx.beginPath();
    ctx.moveTo(barnX - 6, groundY - 118);
    ctx.lineTo(barnX + 37, groundY - 148);
    ctx.lineTo(barnX + 80, groundY - 118);
    ctx.closePath();
    ctx.fillStyle = '#7e2a1a';
    ctx.fill();
  }

  function drawTrees(ctx, w, groundY, offset) {
    const span = 260;
    for (let i = -1; i < 6; i++) {
      const tx = i * span - (offset % span) + 40;
      const autumn = ['#d97c2b', '#c94f2e', '#e0a52e', '#a8542a'][(i + 40) % 4];
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(tx - 4, groundY - 58, 8, 58);
      ellipse(ctx, tx, groundY - 84, 30, 30, autumn);
      ellipse(ctx, tx - 22, groundY - 64, 20, 20, autumn);
      ellipse(ctx, tx + 22, groundY - 64, 20, 20, autumn);
    }
  }

  function drawFence(ctx, w, groundY, offset) {
    ctx.fillStyle = '#a9743a';
    const span = 74;
    for (let i = -1; i < Math.ceil(w / span) + 1; i++) {
      const fx = i * span - (offset % span);
      ctx.fillRect(fx, groundY - 46, 9, 46);
    }
    ctx.fillRect(0, groundY - 38, w, 7);
    ctx.fillRect(0, groundY - 18, w, 7);
  }

  function drawGround(ctx, w, h, groundY, offset) {
    ctx.fillStyle = '#c98d4b';
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.fillStyle = '#8f5e27';
    ctx.fillRect(0, groundY, w, 6);
    // dirt dashes scrolling at full speed
    ctx.fillStyle = 'rgba(120, 72, 28, 0.5)';
    const span = 90;
    for (let i = -1; i < Math.ceil(w / span) + 1; i++) {
      const dx = i * span - (offset % span);
      ctx.fillRect(dx, groundY + 26 + (i % 3) * 18, 34, 5);
    }
    // scattered fallen leaves
    const leafColors = ['#d97c2b', '#c94f2e', '#e0a52e'];
    for (let i = 0; i < 14; i++) {
      const lx = ((i * 173 - offset) % (w + 40) + w + 40) % (w + 40) - 20;
      const ly = groundY + 14 + (i * 37) % (h - groundY - 24);
      ellipse(ctx, lx, ly, 6, 3, leafColors[i % 3]);
    }
    // pumpkins resting by the track
    const pumpkinSpan = 520;
    for (let i = -1; i < 4; i++) {
      const px = i * pumpkinSpan - (offset % pumpkinSpan) + 300;
      ellipse(ctx, px, groundY + 52, 15, 11, '#d97c2b');
      ellipse(ctx, px, groundY + 52, 8, 11, '#c96a1e');
      ctx.fillStyle = '#4d7a2e';
      ctx.fillRect(px - 2, groundY + 38, 4, 6);
    }
  }

  /* ---- characters ---- */

  function drawTurkey(ctx, t, timeMs) {
    const run = t.onGround && !t.ducking;
    const legSwing = run ? Math.sin(timeMs / 70) * 10 : 0;
    const wingFlap = t.onGround ? Math.sin(timeMs / 90) * 0.25 : -0.5 + Math.sin(timeMs / 60) * 0.3;
    const bodyY = t.y - (t.ducking ? 16 : 34);
    ctx.save();
    ctx.translate(t.x, 0);
    if (t.invincible && Math.floor(timeMs / 90) % 2 === 0) ctx.globalAlpha = 0.45;
    // legs
    ctx.strokeStyle = '#e8a020';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, bodyY + 22);
    ctx.lineTo(-6 + legSwing, t.y + 2);
    ctx.moveTo(10, bodyY + 22);
    ctx.lineTo(10 - legSwing, t.y + 2);
    ctx.stroke();
    // tail feathers fan
    const fan = ['#8a4b1d', '#b3402a', '#d97c2b', '#8a4b1d', '#c94f2e'];
    for (let i = 0; i < 5; i++) {
      const ang = -2.35 + i * 0.34;
      const fx = -26 + Math.cos(ang) * 6;
      const fy = bodyY + 2 + Math.sin(ang) * 6;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(ang + Math.PI / 2);
      ellipse(ctx, 0, -16, 7, 18, fan[i]);
      ctx.restore();
    }
    // body
    ellipse(ctx, 0, bodyY, 30, 23, '#9c5a24');
    ellipse(ctx, 4, bodyY + 4, 24, 17, '#b06c2e');
    // wing
    ctx.save();
    ctx.translate(-2, bodyY);
    ctx.rotate(wingFlap);
    ellipse(ctx, -4, 6, 16, 9, '#7e451a');
    ctx.restore();
    // neck and head
    const headX = 30;
    const headY = bodyY - (t.ducking ? 2 : 20);
    ctx.strokeStyle = '#5b84c4';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(20, bodyY - 6);
    ctx.lineTo(headX, headY + 6);
    ctx.stroke();
    ellipse(ctx, headX + 4, headY, 11, 10, '#6f9bd8');
    // beak, wattle, eye
    ctx.fillStyle = '#f2a81d';
    ctx.beginPath();
    ctx.moveTo(headX + 13, headY - 2);
    ctx.lineTo(headX + 25, headY + 2);
    ctx.lineTo(headX + 13, headY + 5);
    ctx.closePath();
    ctx.fill();
    ellipse(ctx, headX + 9, headY + 8, 4, 7, '#d23b2e');
    ellipse(ctx, headX + 7, headY - 3, 3, 3, '#1c1c1c');
    ctx.restore();
  }

  function drawFarmer(ctx, f, timeMs) {
    const legSwing = Math.sin(timeMs / 80) * 13;
    const bob = Math.abs(Math.sin(timeMs / 80)) * 4;
    const baseY = f.groundY - bob;
    ctx.save();
    ctx.translate(f.x, baseY);
    // legs in overalls
    ctx.strokeStyle = '#33549e';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -34);
    ctx.lineTo(-4 + legSwing, 0);
    ctx.moveTo(8, -34);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();
    // boots
    ctx.fillStyle = '#4a2c14';
    ctx.fillRect(-10 + legSwing, -4, 14, 6);
    ctx.fillRect(2 - legSwing, -4, 14, 6);
    // torso: plaid shirt + overalls bib
    roundRect(ctx, -17, -82, 38, 52, 8, '#33549e');
    roundRect(ctx, -17, -82, 38, 22, 8, '#c94f2e');
    // chasing arm reaching forward, holding a net
    ctx.strokeStyle = '#e8b08a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(16, -72);
    ctx.lineTo(38, -60 + Math.sin(timeMs / 90) * 4);
    ctx.stroke();
    ctx.strokeStyle = '#8a5a24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(38, -60 + Math.sin(timeMs / 90) * 4);
    ctx.lineTo(58, -50 + Math.sin(timeMs / 90) * 4);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240,240,240,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(66, -48 + Math.sin(timeMs / 90) * 4, 15, 19, 0.5, 0, Math.PI * 2);
    ctx.stroke();
    // head with straw hat and determined face
    ellipse(ctx, 2, -96, 14, 14, '#e8b08a');
    ctx.fillStyle = '#e8c832';
    ctx.fillRect(-16, -104, 36, 6);
    ctx.fillRect(-8, -116, 20, 10);
    ellipse(ctx, 7, -97, 2, 2, '#1c1c1c');
    ctx.strokeStyle = '#7e2a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, -88);
    ctx.lineTo(12, -88);
    ctx.stroke();
    ctx.restore();
  }

  /* ---- obstacles and pickups ---- */

  function drawOven(ctx, o) {
    const x = o.x, y = o.y; // y = ground line
    roundRect(ctx, x, y - 58, 64, 58, 6, '#5a5f6b');
    roundRect(ctx, x + 4, y - 54, 56, 50, 5, '#787e8c');
    roundRect(ctx, x + 12, y - 44, 40, 28, 4, '#2e3440');
    // fire glow inside the oven window
    const flicker = 0.75 + Math.random() * 0.25;
    ctx.fillStyle = 'rgba(255, 110, 30, ' + flicker.toFixed(2) + ')';
    ctx.beginPath();
    ctx.ellipse(x + 32, y - 28, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3c4048';
    ctx.fillRect(x + 8, y - 58, 48, 6);
    ellipse(ctx, x + 16, y - 62, 5, 5, '#2e3440');
    ellipse(ctx, x + 32, y - 62, 5, 5, '#2e3440');
    ellipse(ctx, x + 48, y - 62, 5, 5, '#2e3440');
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 10px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('HOT!', x + 32, y - 8);
  }

  function drawKnife(ctx, o, timeMs) {
    const bobY = Math.sin(timeMs / 160 + o.x / 40) * 4;
    const x = o.x, y = o.y + bobY;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(timeMs / 200 + o.x / 60) * 0.12);
    // blade
    ctx.fillStyle = '#d7dde6';
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(14, -3);
    ctx.quadraticCurveTo(30, 0, 14, 8);
    ctx.lineTo(-34, 8);
    ctx.quadraticCurveTo(-40, 4, -34, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#aeb6c2';
    ctx.fillRect(-34, 5, 48, 3);
    // handle
    roundRect(ctx, 14, -2, 22, 11, 4, '#7e2a1a');
    ellipse(ctx, 20, 3, 2, 2, '#e8c832');
    ellipse(ctx, 29, 3, 2, 2, '#e8c832');
    ctx.restore();
    // warning sparkle
    if (Math.floor(timeMs / 300) % 2 === 0) {
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 13px Georgia';
      ctx.textAlign = 'center';
      ctx.fillText('!', x, y - 14);
    }
  }

  function drawHay(ctx, o) {
    const x = o.x, y = o.y;
    roundRect(ctx, x, y - 40, 58, 40, 10, '#e0a52e');
    ctx.strokeStyle = '#b97e14';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 6, y - 32 + i * 9);
      ctx.quadraticCurveTo(x + 29, y - 38 + i * 9, x + 52, y - 32 + i * 9);
      ctx.stroke();
    }
    ctx.strokeStyle = '#8a5a24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 14, y - 40);
    ctx.lineTo(x + 14, y);
    ctx.moveTo(x + 44, y - 40);
    ctx.lineTo(x + 44, y);
    ctx.stroke();
  }

  function drawCorn(ctx, p, timeMs) {
    const bobY = Math.sin(timeMs / 240 + p.x / 30) * 3;
    ctx.save();
    ctx.translate(p.x, p.y + bobY);
    ctx.rotate(0.5);
    ellipse(ctx, 0, 0, 8, 15, '#ffd94d');
    ctx.fillStyle = '#e8a020';
    for (let r = -9; r <= 9; r += 6) {
      ctx.fillRect(-7, r, 14, 2);
    }
    ctx.fillStyle = '#4d8a3a';
    ctx.beginPath();
    ctx.ellipse(-8, 10, 8, 4, -0.7, 0, Math.PI * 2);
    ctx.ellipse(8, 10, 8, 4, 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPepper(ctx, p, timeMs) {
    const bobY = Math.sin(timeMs / 200 + p.x / 30) * 3;
    ctx.save();
    ctx.translate(p.x, p.y + bobY);
    ctx.rotate(-0.4 + Math.sin(timeMs / 300) * 0.1);
    ctx.fillStyle = '#d23b2e';
    ctx.beginPath();
    ctx.moveTo(-4, -12);
    ctx.quadraticCurveTo(14, -6, 10, 10);
    ctx.quadraticCurveTo(6, 20, -2, 14);
    ctx.quadraticCurveTo(-10, 4, -4, -12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-3, -12);
    ctx.quadraticCurveTo(0, -18, 5, -19);
    ctx.stroke();
    ctx.restore();
    if (Math.floor(timeMs / 350) % 2 === 0) {
      ellipse(ctx, p.x + 12, p.y - 16 + bobY, 3, 3, '#ffd94d');
    }
  }

  function drawHeart(ctx, x, y, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = filled ? '#d23b2e' : 'rgba(120, 40, 30, 0.35)';
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-13, -4, -6, -14, 0, -6);
    ctx.bezierCurveTo(6, -14, 13, -4, 0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  return {
    ellipse: ellipse,
    roundRect: roundRect,
    drawSky: drawSky,
    drawClouds: drawClouds,
    drawMountains: drawMountains,
    drawTrees: drawTrees,
    drawFence: drawFence,
    drawGround: drawGround,
    drawTurkey: drawTurkey,
    drawFarmer: drawFarmer,
    drawOven: drawOven,
    drawKnife: drawKnife,
    drawHay: drawHay,
    drawCorn: drawCorn,
    drawPepper: drawPepper,
    drawHeart: drawHeart
  };
})();
