import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { spawn } from 'child_process';
import fs from 'fs';

const W = 1080;
const H = 1920;
const FPS = 30;

GlobalFonts.registerFromPath('/System/Library/Fonts/Supplemental/Devanagari Sangam MN.ttc', 'DevanagariSangam');

const CLOUDS = Array.from({ length: 8 }, (_, i) => ({
  x: (i * 230) % (W + 300) - 150,
  y: 220 + (i * 78) % 360,
  r: 145 + (i * 37) % 110,
  speed: 12 + (i % 4) * 5,
  alpha: 0.14 + (i % 3) * 0.05
}));

const MOTES = Array.from({ length: 42 }, (_, i) => ({
  x: (i * 97) % W,
  y: (i * 151) % H,
  r: 1.8 + (i % 4) * 0.9,
  speedY: 16 + (i % 5) * 7,
  amp: 14 + (i % 4) * 7,
  phase: i * 0.7
}));

function lerp(a, b, t) {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

// Pre-generate subtle warm watercolor paper grain once
function createPaperGrain() {
  const c = createCanvas(256, 256);
  const gctx = c.getContext('2d');
  const img = gctx.createImageData(256, 256);
  let seed = 1337;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const v = 225 + (seed % 30);
    img.data[i] = v;
    img.data[i + 1] = v - 4;
    img.data[i + 2] = v - 10;
    img.data[i + 3] = 16; // subtle tactile warmth
  }
  gctx.putImageData(img, 0, 0);
  return c;
}

function drawSkyAndGodRays(ctx, time, palette) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, palette.top);
  g.addColorStop(0.48, palette.mid);
  g.addColorStop(1, palette.bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Sun / Moon bloom
  const sunX = W * 0.72 + Math.sin(time * 0.08) * 18;
  const sunY = palette.sunY;
  const sg = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 440);
  sg.addColorStop(0, palette.sunCore);
  sg.addColorStop(0.32, palette.sunMid);
  sg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 440, 0, Math.PI * 2);
  ctx.fill();

  // Diagonal volumetric god-rays
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const rayAlpha = 0.035 + 0.015 * Math.sin(time * 0.9 + i);
    const rg = ctx.createLinearGradient(sunX, sunY, 120 + i * 240, 1450);
    rg.addColorStop(0, `rgba(255, 245, 200, ${rayAlpha * 1.6})`);
    rg.addColorStop(1, 'rgba(255, 245, 200, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(sunX - 40, sunY);
    ctx.lineTo(sunX + 60, sunY);
    ctx.lineTo(220 + i * 250, 1480);
    ctx.lineTo(40 + i * 250, 1480);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Soft layered watercolor clouds
  for (const c of CLOUDS) {
    const cx = ((c.x + time * c.speed) % (W + 420)) - 210;
    const cg = ctx.createRadialGradient(cx, c.y, 12, cx, c.y, c.r);
    cg.addColorStop(0, `rgba(255, 250, 238, ${c.alpha})`);
    cg.addColorStop(1, 'rgba(255, 250, 238, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(cx, c.y, c.r * 1.55, c.r * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLayeredMountains(ctx, offsetX = 0, dark = false) {
  const layers = dark
    ? [
        { y: 880, amp: 140, color: '#273a4c', p: 0.12 },
        { y: 980, amp: 110, color: '#1f333b', p: 0.25 },
        { y: 1090, amp: 85, color: '#182b27', p: 0.4 }
      ]
    : [
        { y: 860, amp: 145, color: '#6b8f8c', p: 0.12 },
        { y: 965, amp: 110, color: '#4f7a6c', p: 0.25 },
        { y: 1075, amp: 80, color: '#396649', p: 0.42 }
      ];

  for (const l of layers) {
    ctx.fillStyle = l.color;
    ctx.beginPath();
    ctx.moveTo(-120, l.y + 40);
    ctx.bezierCurveTo(180 + offsetX * l.p, l.y - l.amp, 380 + offsetX * l.p, l.y + 30, 560 + offsetX * l.p, l.y - l.amp * 0.65);
    ctx.bezierCurveTo(760 + offsetX * l.p, l.y - l.amp * 1.1, 940 + offsetX * l.p, l.y + 20, W + 120, l.y - 35);
    ctx.lineTo(W + 120, H);
    ctx.lineTo(-120, H);
    ctx.closePath();
    ctx.fill();
  }

  // Atmospheric valley mist between mountains
  const mist = ctx.createLinearGradient(0, 950, 0, 1210);
  mist.addColorStop(0, 'rgba(255, 248, 232, 0)');
  mist.addColorStop(0.5, dark ? 'rgba(130, 160, 195, 0.16)' : 'rgba(255, 245, 220, 0.24)');
  mist.addColorStop(1, 'rgba(255, 248, 232, 0)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, 950, W, 260);
}

function drawOverhangingCanopy(ctx, time, dark = false) {
  ctx.save();
  // Left & Right ancient tree branches framing top of shot
  ctx.strokeStyle = dark ? '#1f1814' : '#3a281d';
  ctx.lineWidth = 28;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-40, 220);
  ctx.quadraticCurveTo(180, 180, 390, 265);
  ctx.moveTo(W + 40, 180);
  ctx.quadraticCurveTo(860, 150, 700, 240);
  ctx.stroke();

  // Layered lush leaf clusters
  const palette = dark
    ? ['#16291c', '#1e3825', '#27462d']
    : ['#244d28', '#336933', '#48823c'];

  const clusters = [
    [60, 120, 140], [210, 95, 130], [340, 165, 110], [110, 235, 105],
    [980, 90, 145], [840, 110, 125], [730, 175, 105], [960, 230, 110]
  ];
  clusters.forEach(([cx, cy, r], i) => {
    const sway = Math.sin(time * 1.1 + i) * 6;
    ctx.fillStyle = palette[i % 3];
    ctx.beginPath();
    ctx.arc(cx + sway, cy, r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Gentle hanging willow vines
  ctx.strokeStyle = dark ? 'rgba(30, 56, 37, 0.7)' : 'rgba(56, 105, 50, 0.72)';
  ctx.lineWidth = 5;
  for (const [vx, vh] of [[95, 420], [165, 360], [275, 310], [890, 390], [975, 460]]) {
    const sway = Math.sin(time * 1.6 + vx) * 14;
    ctx.beginPath();
    ctx.moveTo(vx, 140);
    ctx.quadraticCurveTo(vx + sway * 0.5, 140 + vh * 0.5, vx + sway, 140 + vh);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPondEnvironment(ctx, time, dryLevel = 0.4, dark = false) {
  drawLayeredMountains(ctx, Math.sin(time * 0.2) * 18, dark);

  // Foreground mossy bank with texture gradient
  const bankG = ctx.createLinearGradient(0, 1140, 0, H);
  bankG.addColorStop(0, dark ? '#3b4a2b' : '#657a3c');
  bankG.addColorStop(0.28, dark ? '#2a3320' : '#574b32');
  bankG.addColorStop(1, '#181912');
  ctx.fillStyle = bankG;
  ctx.fillRect(0, 1140, W, H - 1140);

  // Organic multi-curve irregular pond shoreline (NOT a flat oval!)
  const shrink = lerp(0, 85, dryLevel);
  const wg = ctx.createLinearGradient(0, 1240, 0, 1780);
  wg.addColorStop(0, dark ? '#1f495e' : '#3b8099');
  wg.addColorStop(0.55, dark ? '#163547' : '#245870');
  wg.addColorStop(1, '#0e2430');

  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.moveTo(110 + shrink, 1460);
  ctx.bezierCurveTo(180 + shrink, 1260, 480, 1230 + shrink * 0.4, 720 - shrink * 0.4, 1290);
  ctx.bezierCurveTo(960 - shrink, 1340, 1020 - shrink, 1520, 890 - shrink * 0.5, 1650);
  ctx.bezierCurveTo(680, 1770 - shrink * 0.3, 280, 1760 - shrink * 0.3, 130 + shrink, 1610);
  ctx.closePath();
  ctx.fill();

  // Shoreline mud rim highlight
  ctx.strokeStyle = dark ? 'rgba(90, 80, 60, 0.45)' : 'rgba(165, 138, 96, 0.55)';
  ctx.lineWidth = 10;
  ctx.stroke();

  // Sun/moon shimmer column on water
  const shimmerG = ctx.createLinearGradient(0, 1280, 0, 1680);
  shimmerG.addColorStop(0, dark ? 'rgba(210, 225, 255, 0.16)' : 'rgba(255, 235, 175, 0.24)');
  shimmerG.addColorStop(1, 'rgba(255, 235, 175, 0)');
  ctx.fillStyle = shimmerG;
  for (let i = 0; i < 6; i++) {
    const sy = 1320 + i * 48;
    const sw = 130 - i * 14 + Math.sin(time * 2.4 + i) * 18;
    ctx.beginPath();
    ctx.ellipse(W * 0.64 + Math.sin(time * 1.5 + i) * 12, sy, sw, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mossy shoreline boulders
  for (const [rx, ry, rw, rh] of [[155, 1350, 58, 34], [225, 1375, 36, 22], [875, 1335, 64, 38], [815, 1640, 48, 28]]) {
    const rg = ctx.createRadialGradient(rx - 10, ry - 10, 4, rx, ry, rw);
    rg.addColorStop(0, dark ? '#555c54' : '#858a7e');
    rg.addColorStop(1, dark ? '#2a2e2a' : '#4a4e46');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.ellipse(rx, ry, rw, rh, -0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Animated expanding water ripples
  ctx.strokeStyle = 'rgba(215, 245, 255, 0.24)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 4; i++) {
    const prog = ((time * 0.42 + i * 0.25) % 1);
    ctx.globalAlpha = (1 - prog) * 0.42;
    ctx.beginPath();
    ctx.ellipse(W * 0.56 + (i % 2) * 65, 1490 + (i % 2) * 35, 45 + prog * 230, 16 + prog * 68, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Lily pads + blooming lotus flowers
  for (const [lx, ly, lr, hasLotus] of [[280, 1520, 58, true], [790, 1440, 48, false], [690, 1625, 62, true]]) {
    const bob = Math.sin(time * 1.5 + lx) * 4;
    ctx.fillStyle = dark ? '#274d24' : '#3e7a37';
    ctx.beginPath();
    ctx.ellipse(lx, ly + bob, lr, lr * 0.46, 0, 0.25, Math.PI * 1.9);
    ctx.lineTo(lx, ly + bob);
    ctx.closePath();
    ctx.fill();

    if (hasLotus) {
      ctx.save();
      ctx.translate(lx - 8, ly + bob - 10);
      for (let p = -2; p <= 2; p++) {
        ctx.fillStyle = p === 0 ? '#ffd6e6' : '#f79ec1';
        ctx.beginPath();
        ctx.ellipse(p * 7, -6 + Math.abs(p) * 2, 10, 18, p * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Lush tapered reeds + brown cattails swaying in foreground corners
  for (let i = 0; i < 10; i++) {
    const rx = 38 + i * 26;
    const sway = Math.sin(time * 1.8 + i * 0.6) * 20;
    const topY = 1230 + (i % 3) * 55;
    ctx.fillStyle = dark ? '#1d361a' : '#2e5726';
    ctx.beginPath();
    ctx.moveTo(rx - 5, 1760);
    ctx.quadraticCurveTo(rx + sway * 0.5, 1480, rx + sway, topY);
    ctx.quadraticCurveTo(rx + sway * 0.5 + 7, 1480, rx + 5, 1760);
    ctx.fill();

    if (i % 3 === 1) {
      ctx.fillStyle = '#4f3320';
      ctx.beginPath();
      ctx.ellipse(rx + sway * 0.92, topY + 24, 8, 24, sway * 0.008, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFish(ctx, x, y, time, scale = 1, facing = 1, color = '#ff8c3a') {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 3.2 + x) * 5);
  ctx.scale(scale * facing, scale);
  const wag = Math.sin(time * 10 + x) * 8;

  // Underwater shadow
  ctx.fillStyle = 'rgba(0, 15, 25, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 18, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tail fin
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(-46, -16 + wag);
  ctx.quadraticCurveTo(-36, wag * 0.5, -46, 16 + wag);
  ctx.closePath();
  ctx.fill();

  // Dorsal fin
  ctx.fillStyle = '#ffab5e';
  ctx.beginPath();
  ctx.moveTo(-6, -12);
  ctx.lineTo(-16, -24);
  ctx.lineTo(6, -12);
  ctx.fill();

  // Body with sheen
  const fg = ctx.createLinearGradient(0, -14, 0, 14);
  fg.addColorStop(0, color);
  fg.addColorStop(1, '#ffd9a0');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.ellipse(0, 0, 28, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eye
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(16, -3, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(17, -3, 2.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawCrab(ctx, x, y, time, scale = 1, pinchIntensity = 0.3, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 26, 48, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Jointed legs
  ctx.strokeStyle = '#a62116';
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const legWave = Math.sin(time * 7.5 + i * 1.2 + side) * 6;
      ctx.beginPath();
      ctx.moveTo(side * 28, -4 + i * 9);
      ctx.lineTo(side * 56, -14 + i * 13 + legWave);
      ctx.lineTo(side * 70, 10 + i * 13 + legWave);
      ctx.stroke();
    }
  }

  // Pincer arms & claws
  const openAmt = 0.25 + Math.abs(Math.sin(time * (3.5 + pinchIntensity * 9))) * (0.45 * pinchIntensity + 0.15);
  for (let side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 34, -22);
    ctx.rotate(side * -0.38);
    ctx.strokeStyle = '#c42b1d';
    ctx.lineWidth = 9.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(side * 16, -26);
    ctx.stroke();

    ctx.translate(side * 16, -30);
    ctx.fillStyle = '#e63b2a';
    ctx.beginPath();
    ctx.arc(0, 0, 17, openAmt, Math.PI * 2 - openAmt);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Carapace shell with warm shading
  const sg = ctx.createRadialGradient(-10, -10, 6, 0, 0, 46);
  sg.addColorStop(0, '#ff6d59');
  sg.addColorStop(0.65, '#d62d1e');
  sg.addColorStop(1, '#8c140b');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.ellipse(0, 0, 44, 31, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shell pattern ridge
  ctx.strokeStyle = 'rgba(255, 195, 175, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 4, 26, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  // Expressive stalk eyes
  for (let side of [-1, 1]) {
    ctx.strokeStyle = '#9c1a10';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(side * 14, -22);
    ctx.lineTo(side * 18, -38);
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(side * 18, -40, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(side * 18, -40, 3.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawHeronStanding(ctx, x, y, time, mood = 'weeping', scale = 1.35) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Subtle reflection in water beneath legs
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.ellipse(-6, 175, 58, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.strokeStyle = '#d98c2b';
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, 40); ctx.lineTo(-14, 168);
  ctx.moveTo(12, 40); ctx.lineTo(20, 118); ctx.lineTo(3, 126);
  ctx.stroke();

  // Layered body plumage
  const bg = ctx.createLinearGradient(-50, -40, 50, 60);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(1, '#cfdce5');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.ellipse(0, 10, 70, 45, -0.18, 0, Math.PI * 2);
  ctx.fill();

  // Tail feather tips
  ctx.fillStyle = '#c5d4de';
  ctx.beginPath();
  ctx.moveTo(56, 4);
  ctx.lineTo(92, 22);
  ctx.lineTo(64, 34);
  ctx.closePath();
  ctx.fill();

  // Wing layer
  const wingLift = mood === 'offering' ? -0.42 + Math.sin(time * 2.5) * 0.12 : Math.sin(time * 1.8) * 0.04;
  ctx.save();
  ctx.translate(6, -2);
  ctx.rotate(wingLift);
  ctx.fillStyle = '#edf3f7';
  ctx.beginPath();
  ctx.ellipse(18, 6, 54, 24, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160, 180, 195, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Neck
  const neckNod = mood === 'weeping' ? Math.sin(time * 3.5) * 10 : Math.sin(time * 1.5) * 5;
  const headX = mood === 'weeping' ? -72 : -58;
  const headY = (mood === 'weeping' ? -75 : -135) + neckNod;

  ctx.strokeStyle = '#f8fbfc';
  ctx.lineWidth = 20;
  ctx.beginPath();
  ctx.moveTo(-36, -6);
  ctx.bezierCurveTo(-18, -58, -82, -62, headX, headY);
  ctx.stroke();

  // Head + elegant crest feather
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(headX, headY, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dce6ed';
  ctx.beginPath();
  ctx.moveTo(headX + 10, headY - 16);
  ctx.lineTo(headX + 36, headY - 26);
  ctx.lineTo(headX + 16, headY - 6);
  ctx.fill();

  // Beak
  const beakG = ctx.createLinearGradient(headX - 78, headY, headX - 18, headY);
  beakG.addColorStop(0, '#d97a16');
  beakG.addColorStop(1, '#f7a93b');
  ctx.fillStyle = beakG;
  ctx.beginPath();
  ctx.moveTo(headX - 18, headY - 6);
  ctx.lineTo(headX - 78, headY + 6);
  ctx.lineTo(headX - 18, headY + 9);
  ctx.closePath();
  ctx.fill();

  // Blinking eye + weeping tear
  const blink = (time % 4.2) > 4.05;
  if (blink) {
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(headX - 13, headY - 4); ctx.lineTo(headX - 3, headY - 4); ctx.stroke();
  } else {
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(headX - 8, headY - 4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(headX - 9, headY - 5, 1.5, 0, Math.PI * 2); ctx.fill();
  }

  if (mood === 'weeping') {
    const tearY = ((time * 45) % 34);
    ctx.fillStyle = 'rgba(130, 215, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(headX - 10, headY + 4 + tearY, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHeronFlying(ctx, x, y, time, scale = 1, facing = 1, panic = false, crabCling = false, carryingFish = false) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * (panic ? 8 : 3.2)) * (panic ? 14 : 18));
  ctx.scale(scale * facing, scale);

  const flapSpeed = panic ? 14 : 6.5;
  const flap = Math.sin(time * flapSpeed);

  // Back wing
  ctx.fillStyle = '#d4e0e8';
  ctx.beginPath();
  ctx.moveTo(-10, -8);
  ctx.quadraticCurveTo(-55, -135 * flap - 20, -145, -90 * flap);
  ctx.quadraticCurveTo(-60, -15, 20, 4);
  ctx.fill();

  // Legs
  ctx.strokeStyle = '#d98c2b';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-55, 16); ctx.lineTo(-145, 28 + Math.sin(time * 4) * 5);
  ctx.moveTo(-55, 22); ctx.lineTo(-140, 38 + Math.cos(time * 4) * 5);
  ctx.stroke();

  // Body
  const bg = ctx.createLinearGradient(0, -24, 0, 34);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(1, '#d3e0e8');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.ellipse(-10, 8, 66, 28, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // Neck
  const neckShake = panic ? Math.sin(time * 24) * 5 : 0;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 19;
  ctx.beginPath();
  ctx.moveTo(42, 4);
  ctx.quadraticCurveTo(95, -22 + neckShake, 138, -28 + neckShake);
  ctx.stroke();

  if (crabCling) {
    drawCrab(ctx, 96, -12 + neckShake, time, 0.74, panic ? 0.95 : 0.35, -0.4);
  }

  // Head + crest
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(146, -30 + neckShake, 20, 0, Math.PI * 2);
  ctx.fill();

  // Beak
  ctx.fillStyle = '#eb9324';
  ctx.beginPath();
  ctx.moveTo(162, -35 + neckShake);
  ctx.lineTo(222, -26 + neckShake);
  ctx.lineTo(162, -20 + neckShake);
  ctx.closePath();
  ctx.fill();

  if (carryingFish) {
    drawFish(ctx, 202, -22 + neckShake, time, 0.72, -1, '#ff7733');
  }

  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(152, -33 + neckShake, panic ? 5.5 : 3.8, 0, Math.PI * 2);
  ctx.fill();

  if (panic) {
    ctx.fillStyle = '#8ce3ff';
    for (let s = 0; s < 3; s++) {
      const drop = ((time * 60 + s * 14) % 36);
      ctx.beginPath();
      ctx.arc(135 - s * 12, -55 - drop, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Front wing with primary feather shadow
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-5, 0);
  ctx.quadraticCurveTo(-20, -160 * flap - 15, -125, -110 * flap);
  ctx.quadraticCurveTo(-45, -10, 28, 12);
  ctx.fill();

  ctx.restore();
}

function drawRockAndBones(ctx, yOffset = 0) {
  ctx.save();
  ctx.translate(0, yOffset);

  const hg = ctx.createLinearGradient(0, 1340, 0, H);
  hg.addColorStop(0, '#5a7838');
  hg.addColorStop(1, '#26381a');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.moveTo(0, 1440);
  ctx.quadraticCurveTo(540, 1310, W, 1460);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.fill();

  const rg = ctx.createLinearGradient(240, 1340, 820, 1620);
  rg.addColorStop(0, '#aba398');
  rg.addColorStop(1, '#58524b');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.ellipse(540, 1485, 325, 125, -0.04, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#f2ede4';
  ctx.lineWidth = 4.5;
  for (const [bx, by, rot] of [[420, 1450, 0.3], [600, 1480, -0.4], [505, 1525, 0.1]]) {
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(-34, 0); ctx.lineTo(34, 0);
    for (let rx = -20; rx <= 20; rx += 10) {
      ctx.moveTo(rx, -12); ctx.lineTo(rx, 12);
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function renderScene(ctx, sceneName, time, beatProgress) {
  const palettes = {
    morning: { top: '#4a83b0', mid: '#f2b87c', bot: '#fde4b2', sunY: 500, sunCore: 'rgba(255,252,225,0.92)', sunMid: 'rgba(255,210,120,0.38)' },
    midday:  { top: '#357eb8', mid: '#88c4e3', bot: '#dcf0f7', sunY: 360, sunCore: 'rgba(255,255,240,0.92)', sunMid: 'rgba(200,240,255,0.34)' },
    drama:   { top: '#24324f', mid: '#8a504b', bot: '#d9936a', sunY: 590, sunCore: 'rgba(255,215,150,0.88)', sunMid: 'rgba(220,100,60,0.32)' },
    twilight:{ top: '#141f36', mid: '#34476b', bot: '#996b6a', sunY: 720, sunCore: 'rgba(255,235,190,0.88)', sunMid: 'rgba(180,150,220,0.3)' }
  };

  if (sceneName === 'pond_weeping') {
    drawSkyAndGodRays(ctx, time, palettes.morning);
    drawPondEnvironment(ctx, time, 0.55, false);
    drawOverhangingCanopy(ctx, time, false);
    drawHeronStanding(ctx, 390, 1215, time, 'weeping', 1.42);
    drawFish(ctx, 645, 1465, time, 1.0, -1, '#ff8e3c');
    drawFish(ctx, 745, 1540, time, 0.85, -1, '#ffaa44');
  } else if (sceneName === 'fish_gather') {
    drawSkyAndGodRays(ctx, time, palettes.morning);
    drawPondEnvironment(ctx, time, 0.5, false);
    drawOverhangingCanopy(ctx, time, false);
    drawHeronStanding(ctx, 355, 1210, time, 'calm', 1.45);
    drawFish(ctx, 560, 1425, time, 1.15, -1, '#ff7f33');
    drawFish(ctx, 675, 1495, time, 1.0, -1, '#ffae42');
    drawFish(ctx, 775, 1455, time, 0.9, -1, '#ff6833');
  } else if (sceneName === 'false_offer') {
    drawSkyAndGodRays(ctx, time, palettes.morning);
    drawPondEnvironment(ctx, time, 0.45, false);
    drawOverhangingCanopy(ctx, time, false);
    drawHeronStanding(ctx, 430, 1200, time, 'offering', 1.48);
    drawFish(ctx, 675, 1485, time, 1.0, -1, '#ff8833');
    drawFish(ctx, 760, 1555, time, 0.85, -1, '#ffbb44');
  } else if (sceneName === 'flight_feast') {
    drawSkyAndGodRays(ctx, time, palettes.midday);
    drawLayeredMountains(ctx, -time * 55, false);
    drawRockAndBones(ctx, lerp(280, 0, beatProgress));
    drawHeronFlying(ctx, lerp(160, 620, beatProgress), lerp(520, 910, beatProgress), time, 1.5, 1, false, false, beatProgress < 0.7);
  } else if (sceneName === 'crab_suspicion') {
    drawSkyAndGodRays(ctx, time, palettes.midday);
    drawPondEnvironment(ctx, time, 0.45, false);
    drawOverhangingCanopy(ctx, time, false);
    drawHeronStanding(ctx, 315, 1210, time, 'calm', 1.42);
    drawCrab(ctx, lerp(830, 625, beatProgress), 1515, time, 1.48, 0.45);
  } else if (sceneName === 'crab_flight') {
    drawSkyAndGodRays(ctx, time, palettes.midday);
    drawLayeredMountains(ctx, -time * 80, false);
    drawHeronFlying(ctx, W * 0.46 + Math.sin(time * 0.8) * 35, 760, time, 1.68, 1, false, true, false);
  } else if (sceneName === 'bones_snap') {
    const shakeX = beatProgress > 0.45 ? Math.sin(time * 55) * 14 * (1 - beatProgress) : 0;
    const shakeY = beatProgress > 0.45 ? Math.cos(time * 48) * 14 * (1 - beatProgress) : 0;
    ctx.save();
    ctx.translate(shakeX, shakeY);
    drawSkyAndGodRays(ctx, time, palettes.drama);
    drawLayeredMountains(ctx, -time * 35, true);
    drawRockAndBones(ctx, lerp(140, -30, beatProgress));
    drawHeronFlying(ctx, W * 0.45, lerp(680, 860, beatProgress), time, 1.62, 1, beatProgress > 0.4, true, false);
    ctx.restore();
  } else if (sceneName === 'forced_return') {
    drawSkyAndGodRays(ctx, time, palettes.twilight);
    drawPondEnvironment(ctx, time, 0.2, true);
    drawOverhangingCanopy(ctx, time, true);
    drawHeronFlying(ctx, lerp(850, 420, beatProgress), lerp(540, 1060, beatProgress), time, 1.42, -1, true, beatProgress < 0.75, false);
    if (beatProgress >= 0.7) {
      drawCrab(ctx, 640, lerp(1280, 1500, (beatProgress - 0.7) / 0.3), time, 1.35, 0.8);
    }
  } else {
    drawSkyAndGodRays(ctx, time, palettes.twilight);
    drawPondEnvironment(ctx, time, 0.15, true);
    drawOverhangingCanopy(ctx, time, true);
    drawCrab(ctx, 535, 1510, time, 1.38, 0.2);
    drawFish(ctx, 730, 1465, time, 0.95, -1, '#ff9845');
  }
}

// Balanced 2-line splitter (never leaves a 1-word orphan on line 3!)
function splitBalancedLines(text) {
  const words = text.trim().split(/\s+/);
  if (words.length <= 5 && text.length <= 32) return [text];
  const mid = Math.ceil(words.length / 2);
  let bestIdx = mid;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const l1 = words.slice(0, i).join(' ');
    const l2 = words.slice(i).join(' ');
    const diff = Math.abs(l1.length - l2.length);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }
  return [words.slice(0, bestIdx).join(' '), words.slice(bestIdx).join(' ')];
}

async function main() {
  const timingsPath = process.argv[2];
  const outputFile = process.argv[3];
  const data = JSON.parse(fs.readFileSync(timingsPath, 'utf-8'));
  const totalDuration = data.total_duration;
  const totalFrames = Math.round(totalDuration * FPS);
  const beats = data.beats;

  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const grainTile = createPaperGrain();
  const grainPattern = ctx.createPattern(grainTile, 'repeat');

  console.log(`🎬 Rendering Improved Layered Cinema Short (${W}x${H} @ ${FPS}fps, ${totalDuration}s / ${totalFrames} frames)...`);

  const ffmpeg = spawn('ffmpeg', [
    '-y',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-s', `${W}x${H}`,
    '-r', `${FPS}`,
    '-i', 'pipe:0',
    '-i', data.master_mix,
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '17',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '256k',
    '-shortest',
    outputFile
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  const DISSOLVE = 0.65;

  for (let frame = 0; frame < totalFrames; frame++) {
    const time = frame / FPS;
    ctx.clearRect(0, 0, W, H);

    let activeIdx = beats.findIndex(b => time >= b.start && time < b.end);
    if (activeIdx === -1) activeIdx = beats.length - 1;
    const cur = beats[activeIdx];
    const next = activeIdx < beats.length - 1 ? beats[activeIdx + 1] : null;
    const curProg = (time - cur.start) / Math.max(0.1, cur.duration);

    if (next && time >= cur.end - DISSOLVE / 2) {
      const t = (time - (cur.end - DISSOLVE / 2)) / DISSOLVE;
      const blend = Math.max(0, Math.min(1, 0.5 - 0.5 * Math.cos(t * Math.PI)));

      ctx.save();
      ctx.globalAlpha = 1 - blend;
      renderScene(ctx, cur.scene, time, curProg);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = blend;
      renderScene(ctx, next.scene, time, 0);
      ctx.restore();
    } else {
      renderScene(ctx, cur.scene, time, curProg);
    }

    // Subtle paper grain texture overlay
    ctx.save();
    ctx.fillStyle = grainPattern;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // Floating fireflies / pollen motes
    ctx.save();
    for (const m of MOTES) {
      const my = ((m.y - time * m.speedY) % H + H) % H;
      const mx = ((m.x + Math.sin(time * 0.9 + m.phase) * m.amp) % W + W) % W;
      const glow = 0.22 + 0.28 * Math.sin(time * 2.2 + m.phase);
      ctx.fillStyle = `rgba(255, 240, 175, ${glow})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Clean cinema vignette
    const vig = ctx.createLinearGradient(0, 0, 0, H);
    vig.addColorStop(0, 'rgba(6, 10, 18, 0.38)');
    vig.addColorStop(0.16, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(0.74, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(0.89, 'rgba(6, 10, 18, 0.72)');
    vig.addColorStop(1, 'rgba(4, 7, 12, 0.94)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    // Subtle cinema opening title (0.0s -> 2.4s)
    if (time < 2.4) {
      const titleAlpha = time < 0.35 ? time / 0.35 : (time > 1.8 ? (2.4 - time) / 0.6 : 1);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, titleAlpha));
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#ffe599';
      ctx.font = 'bold 28px DevanagariSangam';
      ctx.fillText(data.subtitle_series, W * 0.5, 360);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 66px DevanagariSangam';
      ctx.fillText(data.title, W * 0.5, 445);
      ctx.restore();
    }

    // Balanced 2-line cinema subtitles
    ctx.save();
    ctx.textAlign = 'center';
    const subAlpha = curProg < 0.05 ? curProg / 0.05 : (curProg > 0.95 ? (1 - curProg) / 0.05 : 1);
    ctx.globalAlpha = Math.max(0, Math.min(1, subAlpha));
    ctx.shadowColor = 'rgba(0, 0, 0, 0.96)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 3;

    const lines = splitBalancedLines(cur.subtitle);
    ctx.font = 'bold 42px DevanagariSangam';
    ctx.fillStyle = activeIdx === beats.length - 1 ? '#ffe58f' : '#ffffff';
    const baseSubY = lines.length === 1 ? H - 255 : H - 290;
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, W * 0.5, baseSubY + idx * 58);
    });

    if (time > totalDuration - 3.2) {
      const ctaAlpha = Math.min(1, (time - (totalDuration - 3.2)) / 0.6);
      ctx.globalAlpha = ctaAlpha * 0.9;
      ctx.font = 'bold 28px DevanagariSangam';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.80)';
      ctx.fillText('✨ ऐसी ही कहानियों के लिए चैनल से जुड़ें (Subscribe)', W * 0.5, H - 150);
    }
    ctx.restore();

    const buf = canvas.data();
    const ok = ffmpeg.stdin.write(buf);
    if (!ok) await new Promise(res => ffmpeg.stdin.once('drain', res));
  }

  ffmpeg.stdin.end();
  await new Promise((resolve, reject) => {
    ffmpeg.on('close', code => code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`)));
  });
  console.log(`🎉 Improved Cinematic Master Ready: ${outputFile}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
