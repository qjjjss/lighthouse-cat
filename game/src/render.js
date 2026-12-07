// The painter: a hand-painted scene on canvas. Static shapes are drawn with a fresh seeded
// random each frame, so the brush jitter is identical every frame (no shimmer) and the same
// seed always paints the same picture. Animated things (rain, waves, beam, tail) run on time.
import { FIELD, SEA_Y, GROUND_Y, DIALOGUE, INVENTORY, HOTSPOTS, PALETTE, FONT, FONT_HAND, SHIP_TIME } from './config.js';
import { createRandom } from './random.js';
import { SCREEN_TITLE, SCREEN_WON, SCREEN_LOST } from './world.js';

const ART_SEED = 20261207;

function lerp(a, b, t) { return a + (b - a) * t; }

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = FIELD.width;
  const H = FIELD.height;

  // Paper grain, painted once and reused.
  const grain = document.createElement('canvas');
  grain.width = 256;
  grain.height = 256;
  {
    const g = grain.getContext('2d');
    const grng = createRandom(99);
    const img = g.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 118 + Math.floor(grng() * 40);
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }
  const grainPattern = ctx.createPattern(grain, 'repeat');

  // ---- brush helpers (all take the frame's rng for stable jitter) ----
  function strokeWobbly(points, color, width, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
    ctx.stroke();
    ctx.restore();
  }

  function blob(cx, cy, rx, ry, color, rng, wobble = 4) {
    const pts = [];
    const n = 14;
    for (let i = 0; i <= n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      const jx = (rng() - 0.5) * wobble * 2;
      const jy = (rng() - 0.5) * wobble * 2;
      pts.push([cx + Math.cos(a) * rx + jx, cy + Math.sin(a) * ry + jy]);
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fill();
  }

  function brushRect(x, y, w, h, color, rng, rough = 3) {
    // A rectangle painted with two jittered passes, so edges look brushed, not ruled.
    ctx.fillStyle = color;
    ctx.beginPath();
    const j = () => (rng() - 0.5) * rough * 2;
    ctx.moveTo(x + j(), y + j());
    ctx.lineTo(x + w + j(), y + j());
    ctx.lineTo(x + w + j(), y + h + j());
    ctx.lineTo(x + j(), y + h + j());
    ctx.closePath();
    ctx.fill();
  }

  function text(str, x, y, font, color, align = 'left', alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
    ctx.restore();
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---- scene pieces ----
  function paintSky(rng, t) {
    const g = ctx.createLinearGradient(0, 0, 0, SEA_Y);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, SEA_Y + 2);
    // Moon with a soft halo, half-hidden by cloud.
    const halo = ctx.createRadialGradient(1060, 92, 10, 1060, 92, 90);
    halo.addColorStop(0, 'rgba(244,234,208,0.35)');
    halo.addColorStop(1, 'rgba(244,234,208,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(950, 0, 220, 200);
    blob(1060, 92, 34, 34, '#f4ead0', rng, 2);
    blob(1052, 86, 30, 30, '#faf3dd', rng, 2);
    // Drifting storm clouds.
    for (let i = 0; i < 3; i += 1) {
      const cx = ((240 + i * 420 + t * (4 + i * 2)) % 1500) - 120;
      const cy = 60 + i * 48;
      ctx.fillStyle = 'rgba(10,24,38,0.75)';
      blob(cx, cy, 130, 26, 'rgba(10,24,38,0.75)', rng, 6);
      blob(cx + 60, cy + 12, 90, 20, 'rgba(10,24,38,0.7)', rng, 6);
    }
    // A few stars between the clouds.
    ctx.fillStyle = 'rgba(240,240,220,0.8)';
    for (let i = 0; i < 24; i += 1) {
      const sx = (rng() * W) | 0;
      const sy = (rng() * 180) | 0;
      ctx.globalAlpha = 0.25 + rng() * 0.5;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  function paintSea(rng, t, lampLit) {
    const g = ctx.createLinearGradient(0, SEA_Y, 0, GROUND_Y);
    g.addColorStop(0, PALETTE.sea);
    g.addColorStop(1, PALETTE.seaDeep);
    ctx.fillStyle = g;
    ctx.fillRect(0, SEA_Y, W, GROUND_Y - SEA_Y);
    // Moonlight path on the water.
    ctx.fillStyle = 'rgba(244,234,208,0.10)';
    for (let i = 0; i < 7; i += 1) {
      const y = SEA_Y + 14 + i * 14;
      const w = 120 - i * 8 + Math.sin(t * 1.3 + i) * 14;
      ctx.fillRect(1060 - w / 2, y, w, 3);
    }
    // Lamp reflection when lit.
    if (lampLit) {
      ctx.fillStyle = 'rgba(255,217,138,0.16)';
      for (let i = 0; i < 6; i += 1) {
        const y = SEA_Y + 10 + i * 16;
        const w = 60 + i * 10 + Math.sin(t * 2 + i * 2) * 10;
        ctx.fillRect(255 - w / 2, y, w, 3);
      }
    }
    // Rolling whitecaps.
    ctx.strokeStyle = PALETTE.seaFoam;
    ctx.lineWidth = 2;
    for (let row = 0; row < 3; row += 1) {
      const y = SEA_Y + 26 + row * 34;
      ctx.globalAlpha = 0.35 - row * 0.08;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 24) {
        const yy = y + Math.sin(x * 0.02 + t * 1.6 + row * 2) * 4;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Rocks the ship must avoid.
    ctx.fillStyle = '#1c1a18';
    ctx.beginPath();
    ctx.moveTo(655, SEA_Y + 118);
    ctx.lineTo(682, SEA_Y + 62);
    ctx.lineTo(706, SEA_Y + 92);
    ctx.lineTo(730, SEA_Y + 58);
    ctx.lineTo(758, SEA_Y + 96);
    ctx.lineTo(782, SEA_Y + 118);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(191,227,216,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(648, SEA_Y + 116);
    ctx.quadraticCurveTo(715, SEA_Y + 104 + Math.sin(t * 2) * 3, 788, SEA_Y + 116);
    ctx.stroke();
  }

  function paintShip(state, t) {
    const x = state.shipX;
    const y = SEA_Y + 52;
    const bob = Math.sin(t * 1.4) * 2;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.fillStyle = '#101c26';
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(34, 0);
    ctx.lineTo(24, 12);
    ctx.lineTo(-24, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#101c26';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -34);
    ctx.stroke();
    ctx.fillStyle = '#22384a';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(0, -6);
    ctx.lineTo(24, -6);
    ctx.closePath();
    ctx.fill();
    // The ship's own lantern.
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(0, -38, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function paintGround(rng) {
    const g = ctx.createLinearGradient(0, GROUND_Y, 0, DIALOGUE.y);
    g.addColorStop(0, PALETTE.cliffTop);
    g.addColorStop(1, PALETTE.cliff);
    ctx.fillStyle = g;
    ctx.fillRect(0, GROUND_Y, W, DIALOGUE.y - GROUND_Y);
    // Grass tufts and pebbles, brushed in.
    for (let i = 0; i < 46; i += 1) {
      const x = rng() * W;
      const y = GROUND_Y + 6 + rng() * (DIALOGUE.y - GROUND_Y - 14);
      const h = 6 + rng() * 10;
      strokeWobbly([[x, y], [x + (rng() - 0.5) * 6, y - h]], i % 3 ? '#6d8a4a' : '#54683a', 2, 0.8);
    }
    for (let i = 0; i < 18; i += 1) {
      const x = rng() * W;
      const y = GROUND_Y + 8 + rng() * (DIALOGUE.y - GROUND_Y - 16);
      blob(x, y, 4 + rng() * 5, 3 + rng() * 3, '#2c2118', rng, 2);
    }
    // A worn stone path from the door to the cat.
    ctx.fillStyle = 'rgba(214,196,164,0.28)';
    for (let i = 0; i < 6; i += 1) {
      blob(330 + i * 52, 600 + (i % 2) * 6, 26, 9, 'rgba(214,196,164,0.28)', rng, 3);
    }
  }

  function towerXAt(y) {
    // The tower tapers: x edges lerp from the base (185..325 at y=620) to the top (215..295 at y=150).
    const t = (620 - y) / (620 - 150);
    return { left: lerp(185, 215, t), right: lerp(325, 295, t) };
  }

  function paintLighthouse(rng, state, t) {
    // Tower body.
    ctx.fillStyle = PALETTE.tower;
    ctx.beginPath();
    ctx.moveTo(185, 620);
    ctx.lineTo(215, 150);
    ctx.lineTo(295, 150);
    ctx.lineTo(325, 620);
    ctx.closePath();
    ctx.fill();
    // Red bands, following the taper.
    for (const [y0, y1] of [[300, 340], [430, 470]]) {
      const a = towerXAt(y0);
      const b = towerXAt(y1);
      ctx.fillStyle = PALETTE.towerRed;
      ctx.beginPath();
      ctx.moveTo(a.left, y0);
      ctx.lineTo(a.right, y0);
      ctx.lineTo(b.right, y1);
      ctx.lineTo(b.left, y1);
      ctx.closePath();
      ctx.fill();
    }
    // Brushed shading on the tower's right edge and a few weather streaks.
    ctx.fillStyle = 'rgba(120,90,50,0.18)';
    ctx.beginPath();
    ctx.moveTo(300, 150);
    ctx.lineTo(325, 620);
    ctx.lineTo(305, 620);
    ctx.lineTo(288, 150);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 8; i += 1) {
      const x = 210 + rng() * 90;
      strokeWobbly([[x, 170 + rng() * 120], [x + (rng() - 0.5) * 8, 300 + rng() * 280]], 'rgba(120,90,50,0.15)', 3, 0.8);
    }
    // Gallery platform and railing.
    brushRect(196, 148, 118, 14, '#3a2c1e', rng);
    ctx.strokeStyle = '#2a1f14';
    ctx.lineWidth = 3;
    for (let x = 202; x <= 308; x += 13) {
      ctx.beginPath();
      ctx.moveTo(x, 148);
      ctx.lineTo(x, 132);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(198, 132);
    ctx.lineTo(312, 132);
    ctx.stroke();
    // Lamp room: glass panes, dark when out, warm when lit.
    const lit = state.lampLit;
    if (lit) {
      const glow = ctx.createRadialGradient(255, 118, 4, 255, 118, 120);
      glow.addColorStop(0, 'rgba(255,217,138,0.85)');
      glow.addColorStop(1, 'rgba(255,217,138,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(120, 0, 270, 260);
    }
    brushRect(206, 88, 98, 46, lit ? '#ffe9b0' : PALETTE.lampGlass, rng);
    ctx.fillStyle = lit ? '#fff3cf' : '#3a2f22';
    ctx.fillRect(222, 96, 66, 30);
    ctx.strokeStyle = '#1c130c';
    ctx.lineWidth = 4;
    ctx.strokeRect(206, 88, 98, 46);
    ctx.beginPath();
    ctx.moveTo(255, 88);
    ctx.lineTo(255, 134);
    ctx.moveTo(206, 111);
    ctx.lineTo(304, 111);
    ctx.stroke();
    // Roof cone and finial.
    ctx.fillStyle = '#8a3a30';
    ctx.beginPath();
    ctx.moveTo(196, 88);
    ctx.lineTo(314, 88);
    ctx.lineTo(255, 52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(255, 48, 4, 0, Math.PI * 2);
    ctx.fill();
    // The beam, sweeping the sea once lit.
    if (lit) {
      const ang = Math.sin(state.beamAngle) * 0.45 - 0.15;
      const bx = 255;
      const by = 112;
      const len = 900;
      const spread = 0.16;
      const grad = ctx.createLinearGradient(bx, by, bx + Math.cos(ang) * len, by + Math.sin(ang) * len);
      grad.addColorStop(0, 'rgba(255,233,176,0.55)');
      grad.addColorStop(1, 'rgba(255,233,176,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(ang - spread) * len, by + Math.sin(ang - spread) * len);
      ctx.lineTo(bx + Math.cos(ang + spread) * len, by + Math.sin(ang + spread) * len);
      ctx.closePath();
      ctx.fill();
    }
    // Door: arched, wooden, brass knob.
    ctx.fillStyle = PALETTE.wood;
    ctx.beginPath();
    ctx.moveTo(240, 620);
    ctx.lineTo(240, 545);
    ctx.quadraticCurveTo(262, 518, 285, 545);
    ctx.lineTo(285, 620);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 2;
    for (const x of [252, 262, 272]) {
      ctx.beginPath();
      ctx.moveTo(x, 530);
      ctx.lineTo(x, 620);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(278, 578, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function paintChest(rng, state) {
    const x = 386;
    const y = 548;
    const w = 104;
    const h = 72;
    // Body.
    brushRect(x, y + 22, w, h - 22, PALETTE.wood, rng);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 2;
    for (const lx of [x + 26, x + 52, x + 78]) {
      ctx.beginPath();
      ctx.moveTo(lx, y + 24);
      ctx.lineTo(lx, y + h);
      ctx.stroke();
    }
    // Brass bands.
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(x + 8, y + 22, 6, h - 22);
    ctx.fillRect(x + w - 14, y + 22, 6, h - 22);
    if (!state.chestOpen) {
      // Closed arched lid + lock.
      ctx.fillStyle = PALETTE.woodDark;
      ctx.beginPath();
      ctx.moveTo(x, y + 24);
      ctx.lineTo(x, y + 12);
      ctx.quadraticCurveTo(x + w / 2, y - 8, x + w, y + 12);
      ctx.lineTo(x + w, y + 24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.brass;
      ctx.fillRect(x + w / 2 - 7, y + 14, 14, 16);
      ctx.beginPath();
      ctx.arc(x + w / 2, y + 26, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#1c130c';
      ctx.fill();
    } else {
      // Open lid, swung back; inside, the matches (or an empty dark hollow).
      ctx.fillStyle = '#241708';
      ctx.fillRect(x + 6, y + 22, w - 12, 12);
      ctx.save();
      ctx.translate(x + 4, y + 22);
      ctx.rotate(-1.1);
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(0, -26, w - 4, 26);
      ctx.restore();
      if (!state.matchesTaken) {
        ctx.fillStyle = '#b03a2e';
        ctx.fillRect(x + 34, y + 8, 36, 16);
        ctx.fillStyle = '#f7ead0';
        for (let i = 0; i < 4; i += 1) ctx.fillRect(x + 38 + i * 8, y + 4, 3, 8);
      }
    }
  }

  function paintMat(rng, state) {
    const x = 216;
    const y = 598;
    ctx.save();
    if (state.matLifted) {
      ctx.translate(x + 48, y + 22);
      ctx.rotate(-0.5);
      ctx.translate(-48, -22);
    }
    for (let i = 0; i < 6; i += 1) {
      ctx.fillStyle = i % 2 ? '#8a6a42' : '#6d4f2c';
      ctx.fillRect(x, y + i * 4, 96, 4);
    }
    ctx.strokeStyle = '#4a3018';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, 96, 24);
    ctx.restore();
    if (state.matLifted && !state.keyFound) {
      // The brass key, half-hidden where the mat was.
      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath();
      ctx.arc(258, 610, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(264, 607, 22, 5);
      ctx.fillRect(282, 607, 4, 9);
      ctx.fillRect(276, 607, 4, 7);
    }
  }

  function paintCat(state, t) {
    const sway = Math.sin(t * 2.1) * 5;
    const bob = Math.sin(t * 2.1) * 1.5;
    ctx.save();
    ctx.translate(0, bob);
    // Tail, swaying.
    ctx.strokeStyle = PALETTE.cat;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(648, 588);
    ctx.quadraticCurveTo(682, 570, 688 + sway, 538 + sway * 0.4);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.catDark;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(676, 552);
    ctx.quadraticCurveTo(684, 546, 688 + sway, 538 + sway * 0.4);
    ctx.stroke();
    // Body and haunch.
    ctx.fillStyle = PALETTE.cat;
    ctx.beginPath();
    ctx.ellipse(612, 588, 42, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(640, 596, 24, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cream belly.
    ctx.fillStyle = PALETTE.catCream;
    ctx.beginPath();
    ctx.ellipse(606, 596, 20, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Stripes.
    ctx.strokeStyle = PALETTE.catDark;
    ctx.lineWidth = 3;
    for (const [sx, sy] of [[596, 566], [612, 562], [628, 566]]) {
      ctx.beginPath();
      ctx.moveTo(sx - 4, sy - 6);
      ctx.lineTo(sx + 4, sy + 6);
      ctx.stroke();
    }
    // Legs.
    ctx.fillStyle = PALETTE.cat;
    ctx.fillRect(584, 606, 12, 12);
    ctx.fillRect(624, 606, 12, 12);
    // Head.
    ctx.fillStyle = PALETTE.cat;
    ctx.beginPath();
    ctx.arc(574, 556, 26, 0, Math.PI * 2);
    ctx.fill();
    // Ears.
    ctx.beginPath();
    ctx.moveTo(556, 540);
    ctx.lineTo(550, 514);
    ctx.lineTo(572, 534);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(584, 534);
    ctx.lineTo(596, 512);
    ctx.lineTo(596, 540);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e88ca0';
    ctx.beginPath();
    ctx.moveTo(559, 536);
    ctx.lineTo(556, 520);
    ctx.lineTo(567, 531);
    ctx.closePath();
    ctx.fill();
    // Face.
    ctx.fillStyle = '#2f7a4a';
    ctx.beginPath();
    ctx.arc(566, 552, 3.5, 0, Math.PI * 2);
    ctx.arc(584, 552, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c130c';
    ctx.beginPath();
    ctx.arc(566, 552, 1.6, 0, Math.PI * 2);
    ctx.arc(584, 552, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d97b8f';
    ctx.beginPath();
    ctx.moveTo(572, 564);
    ctx.lineTo(578, 564);
    ctx.lineTo(575, 569);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(247,227,192,0.9)';
    ctx.lineWidth = 1.5;
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(575 + dir * 12, 566 + i * 3);
        ctx.lineTo(575 + dir * 30, 562 + i * 5);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function paintRain(state) {
    ctx.strokeStyle = 'rgba(190,220,235,0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const drop of state.rain) {
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - drop.len * 0.18, drop.y + drop.len);
    }
    ctx.stroke();
  }

  function paintMarkers(state, t) {
    // Golden sparkles over each usable hotspot, so they read as clickable.
    const pulse = 0.6 + Math.sin(t * 3) * 0.4;
    const spots = [
      [255, 66, 'lamp'],
      [438, 532, 'chest'],
      [264, 584, 'mat'],
      [611, 500, 'cat'],
    ];
    for (const [x, y, id] of spots) {
      if (id === 'mat' && state.matLifted) continue;
      if (id === 'chest' && state.chestOpen && state.matchesTaken) continue;
      ctx.save();
      ctx.globalAlpha = 0.55 + pulse * 0.45;
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = (0.25 + pulse * 0.3);
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 9 + pulse * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // Hover: outline the hotspot and name it by the cursor.
    if (state.hover && state.hover !== 'key' && state.hover !== 'matches') {
      const h = HOTSPOTS[state.hover];
      if (h) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,207,92,0.9)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        roundRect(h.x - 4, h.y - 4, h.w + 8, h.h + 8, 8);
        ctx.stroke();
        ctx.setLineDash([]);
        const label = h.label;
        ctx.font = `bold 15px ${FONT}`;
        const tw = ctx.measureText(label).width;
        const lx = Math.min(Math.max(state.hoverPos.x + 14, 8), W - tw - 28);
        const ly = Math.max(state.hoverPos.y - 34, 8);
        ctx.fillStyle = 'rgba(20,14,8,0.9)';
        roundRect(lx, ly, tw + 16, 26, 6);
        ctx.fill();
        ctx.fillStyle = PALETTE.gold;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, lx + 8, ly + 14);
        ctx.restore();
      }
    }
  }

  function paintTopBar(state) {
    const remaining = state.lampLit ? 0 : Math.max(0, Math.ceil(((state.shipX - 700) / 560) * SHIP_TIME));
    const mm = Math.floor(remaining / 60);
    const ss = String(remaining % 60).padStart(2, '0');
    ctx.fillStyle = 'rgba(10,18,28,0.72)';
    roundRect(300, 10, 680, 30, 15);
    ctx.fill();
    text(
      state.lampLit ? 'The lamp is lit — the ship is safe!' : 'Relight the lamp before the ship reaches the rocks!',
      640, 26, `bold 16px ${FONT}`, PALETTE.text, 'center',
    );
    if (!state.lampLit && state.phase === 'play') {
      text(`Ship: ${mm}:${ss}`, 1150, 26, `bold 16px ${FONT}`, remaining < 30 ? '#ff9a7a' : PALETTE.muted, 'right');
    }
    text(state.muted ? '♪ ✕' : '♪', 1230, 26, `16px ${FONT}`, PALETTE.muted, 'right');
  }

  function paintDialogue(state) {
    roundRect(DIALOGUE.x, DIALOGUE.y, DIALOGUE.w, DIALOGUE.h, 10);
    ctx.fillStyle = 'rgba(28,19,12,0.92)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (state.dialogue) {
      text(`${state.dialogue.who}:`, DIALOGUE.x + 18, DIALOGUE.y + 16, `bold 17px ${FONT_HAND}`, PALETTE.gold);
      text(state.dialogue.text, DIALOGUE.x + 92, DIALOGUE.y + 17, `16px ${FONT}`, PALETTE.text);
      text('click ▸', DIALOGUE.x + DIALOGUE.w - 16, DIALOGUE.y + 38, `13px ${FONT}`, PALETTE.muted, 'right');
    } else {
      text('Click the glowing spots. Pick up what you find — press 1 / 2 to choose an item, then click where it belongs.', DIALOGUE.x + 18, DIALOGUE.y + 26, `italic 15px ${FONT}`, PALETTE.muted);
    }
  }

  function paintInventory(state) {
    roundRect(INVENTORY.x, INVENTORY.y, INVENTORY.w, INVENTORY.h, 10);
    ctx.fillStyle = '#241a10';
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text('Inventory', INVENTORY.x + 16, INVENTORY.y + 21, `bold 15px ${FONT}`, PALETTE.muted);
    const slotW = 150;
    for (let i = 0; i < 2; i += 1) {
      const sx = INVENTORY.x + 96 + i * (slotW + 10);
      const sy = INVENTORY.y + 5;
      const item = state.inventory[i];
      const selected = item && state.selected === item.id;
      roundRect(sx, sy, slotW, 30, 7);
      ctx.fillStyle = selected ? 'rgba(255,207,92,0.25)' : 'rgba(247,234,208,0.07)';
      ctx.fill();
      ctx.strokeStyle = selected ? PALETTE.gold : 'rgba(138,106,66,0.7)';
      ctx.lineWidth = selected ? 2.5 : 1.5;
      ctx.stroke();
      if (item) {
        if (item.id === 'key') {
          ctx.fillStyle = PALETTE.brass;
          ctx.beginPath();
          ctx.arc(sx + 16, sy + 15, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(sx + 21, sy + 13, 16, 4);
          ctx.fillRect(sx + 33, sy + 13, 3, 7);
          ctx.fillRect(sx + 28, sy + 13, 3, 5);
        } else {
          ctx.fillStyle = '#b03a2e';
          ctx.fillRect(sx + 8, sy + 9, 20, 12);
          ctx.fillStyle = '#f7ead0';
          for (let k = 0; k < 3; k += 1) ctx.fillRect(sx + 11 + k * 6, sy + 5, 2, 6);
        }
        text(item.name, sx + 42, sy + 16, `bold 14px ${FONT}`, PALETTE.text);
        text(`[${i + 1}]`, sx + slotW - 10, sy + 16, `12px ${FONT}`, PALETTE.muted, 'right');
      } else {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(138,106,66,0.5)';
        ctx.lineWidth = 1;
        roundRect(sx + 4, sy + 4, slotW - 8, 22, 5);
        ctx.stroke();
        ctx.restore();
        text('empty', sx + slotW / 2, sy + 16, `italic 13px ${FONT}`, PALETTE.muted, 'center');
      }
    }
    if (state.selected) {
      text('Selected — click a hotspot to use it', INVENTORY.x + 440, INVENTORY.y + 21, `13px ${FONT}`, PALETTE.gold);
    }
  }

  function paintCard(title, lines, button) {
    ctx.fillStyle = 'rgba(6,12,20,0.55)';
    ctx.fillRect(0, 0, W, H);
    const cx = 340;
    const cy = 150;
    const cw = 600;
    const ch = 380;
    roundRect(cx, cy, cw, ch, 16);
    ctx.fillStyle = '#f3e6c8';
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    text(title, 640, cy + 56, `bold 40px ${FONT_HAND}`, '#5a3a20', 'center');
    let y = cy + 116;
    for (const line of lines) {
      text(line, 640, y, `17px ${FONT}`, '#4a3520', 'center');
      y += 30;
    }
    if (button) {
      roundRect(490, 500, 300, 48, 12);
      ctx.fillStyle = '#c65a4a';
      ctx.fill();
      ctx.strokeStyle = '#8a3a30';
      ctx.lineWidth = 2;
      ctx.stroke();
      text(button, 640, 525, `bold 20px ${FONT}`, '#fff3e0', 'center');
    }
  }

  function draw(state, screen) {
    const rng = createRandom(ART_SEED);
    const t = state.time;
    ctx.clearRect(0, 0, W, H);
    paintSky(rng, t);
    paintSea(rng, t, state.lampLit);
    paintShip(state, t);
    paintGround(rng);
    paintLighthouse(rng, state, t);
    paintChest(rng, state);
    paintMat(rng, state);
    paintCat(state, t);
    paintRain(state);
    if (screen === 'play') paintMarkers(state, t);
    // Grain + vignette over the painted scene.
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = grainPattern;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    const vg = ctx.createRadialGradient(640, 360, 260, 640, 360, 780);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    paintTopBar(state);
    paintDialogue(state);
    paintInventory(state);
    if (screen === SCREEN_TITLE) {
      paintCard('The Lighthouse Cat', [
        'A tiny point-and-click adventure on Gull Rock.',
        'The lamp has gone out in a storm — and a ship is coming.',
        'Find the key, open the chest, light the lamp.',
        '',
        'Click the glowing spots. Keys 1 / 2 choose an item. M mutes.',
      ], null);
      text('Click to start', 640, 500, `bold 22px ${FONT}`, '#5a3a20', 'center');
    } else if (screen === SCREEN_WON) {
      paintCard('The light is back!', [
        'The ship sees the beam and turns to safe water.',
        `Momo did it in ${Math.round(state.playSeconds)} seconds.`,
        'Gull Rock is safe tonight — and so is the ship.',
      ], 'Play again');
    } else if (screen === SCREEN_LOST) {
      paintCard('Too late…', [
        'The ship reached the rocks before the lamp was lit.',
        'Momo shakes the rain off and tries again —',
        'faster this time!',
      ], 'Try again');
    }
  }

  return { draw };
}
