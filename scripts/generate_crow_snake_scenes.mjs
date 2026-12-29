import { createCanvas, loadImage } from '@napi-rs/canvas';
import fs from 'fs';

const W = 1080;
const H = 1920;

function saveJpg(canvas, outPath) {
  fs.writeFileSync(outPath, canvas.toBuffer('image/jpeg', 92));
  console.log('Saved:', outPath);
}

function drawWatercolorSky(ctx, top, mid, bot) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Soft watercolor cloud washes
  for (let i = 0; i < 18; i++) {
    const cx = ((i * 197) % W);
    const cy = 180 + ((i * 131) % 750);
    const r = 160 + ((i * 73) % 220);
    const cg = ctx.createRadialGradient(cx, cy, 10, cx, cy, r);
    cg.addColorStop(0, 'rgba(255, 250, 235, 0.16)');
    cg.addColorStop(1, 'rgba(255, 250, 235, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBanyanTree(ctx, dark = false) {
  // Distant hills
  ctx.fillStyle = dark ? '#1f3629' : '#4a7a52';
  ctx.beginPath();
  ctx.moveTo(0, 1280);
  ctx.quadraticCurveTo(320, 1140, 680, 1250);
  ctx.quadraticCurveTo(920, 1170, W, 1240);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.fill();

  // Foreground mossy ground
  const gg = ctx.createLinearGradient(0, 1340, 0, H);
  gg.addColorStop(0, dark ? '#243c26' : '#527e43');
  gg.addColorStop(1, dark ? '#101d12' : '#2b4725');
  ctx.fillStyle = gg;
  ctx.fillRect(0, 1340, W, H - 1340);

  // Massive banyan trunk & roots
  ctx.fillStyle = dark ? '#342419' : '#4b3424';
  ctx.beginPath();
  ctx.moveTo(310, 1540);
  ctx.quadraticCurveTo(420, 1180, 410, 680);
  ctx.lineTo(680, 680);
  ctx.quadraticCurveTo(670, 1180, 820, 1540);
  ctx.closePath();
  ctx.fill();

  // Hanging aerial roots
  ctx.strokeStyle = dark ? '#2a1c13' : '#3b281a';
  ctx.lineWidth = 10;
  for (const rx of [220, 290, 740, 820, 880]) {
    ctx.beginPath();
    ctx.moveTo(rx, 580);
    ctx.quadraticCurveTo(rx + 18, 1020, rx - 8, 1460);
    ctx.stroke();
  }

  // Lush canopy
  const leafPalette = dark
    ? ['#1d3b24', '#264b2c', '#2e5833']
    : ['#2c6132', '#3c7a3e', '#559648'];
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = leafPalette[i % 3];
    const lx = 120 + ((i * 113) % 860);
    const ly = 220 + ((i * 89) % 440);
    const lr = 130 + ((i * 47) % 110);
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dark hollow at base
  ctx.fillStyle = '#0d0908';
  ctx.beginPath();
  ctx.ellipse(555, 1420, 95, 115, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrow(ctx, x, y, scale = 1, facing = 1, openBeak = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);
  // Body
  ctx.fillStyle = '#181c24';
  ctx.beginPath();
  ctx.ellipse(0, 0, 48, 28, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // Wing
  ctx.fillStyle = '#252c38';
  ctx.beginPath();
  ctx.ellipse(-8, -4, 34, 16, -0.45, 0, Math.PI * 2);
  ctx.fill();
  // Head
  ctx.fillStyle = '#14171f';
  ctx.beginPath();
  ctx.arc(34, -22, 21, 0, Math.PI * 2);
  ctx.fill();
  // Eye
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(41, -26, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(42, -26, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Beak
  ctx.fillStyle = '#4a4e58';
  ctx.beginPath();
  ctx.moveTo(52, -24);
  ctx.lineTo(78, openBeak ? -26 : -19);
  ctx.lineTo(52, -14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawNecklace(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#ffd700';
  ctx.lineWidth = 5;
  ctx.shadowColor = 'rgba(255, 215, 0, 0.85)';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
  for (let a = 0.2; a <= 0.8; a += 0.15) {
    ctx.fillStyle = '#fff5b8';
    ctx.beginPath();
    ctx.arc(Math.cos(a * Math.PI) * 26, Math.sin(a * Math.PI) * 26, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

async function main() {
  // 1. Copy Scene 1 (Generated Ghibli image) and create Scene 4 zoomed chase crop
  const s1Path = '/Users/krunal/.gemini/antigravity/brain/aafe4b65-638c-481a-9cfb-17044243a7e4/scene_1_stealing_necklace_1795588179422.jpg';
  fs.copyFileSync(s1Path, 'temp_render/crow_snake_images/scene1.jpg');
  const img1 = await loadImage(s1Path);

  // Scene 4: Dynamic chase zoom on crow & guards
  {
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d');
    ctx.drawImage(img1, -180, -120, W * 1.32, H * 1.32);
    // Warm sunlit dust & speed streaks
    ctx.strokeStyle = 'rgba(255, 245, 200, 0.22)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 12; i++) {
      const y = 200 + i * 110;
      ctx.beginPath();
      ctx.moveTo(80, y);
      ctx.lineTo(360 + (i % 3) * 100, y - 40);
      ctx.stroke();
    }
    saveJpg(c, 'temp_render/crow_snake_images/scene4.jpg');
  }

  // Scene 2: Banyan tree + Menacing Black Cobra + Nest
  {
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d');
    drawWatercolorSky(ctx, '#4f6d7a', '#8fa998', '#c8b88a');
    drawBanyanTree(ctx, true);

    // Nest high in branches
    ctx.fillStyle = '#7c532d';
    ctx.beginPath();
    ctx.ellipse(380, 650, 75, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    drawCrow(ctx, 340, 610, 0.9, 1);

    // Menacing Cobra emerging from hollow
    ctx.strokeStyle = '#12151c';
    ctx.lineWidth = 44;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(555, 1460);
    ctx.quadraticCurveTo(640, 1280, 560, 1140);
    ctx.quadraticCurveTo(510, 1040, 570, 960);
    ctx.stroke();

    // Cobra Hood
    ctx.fillStyle = '#161a24';
    ctx.beginPath();
    ctx.ellipse(570, 975, 52, 68, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Glowing amber eyes
    ctx.fillStyle = '#ff9d00';
    ctx.shadowColor = '#ff5500';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(555, 955, 6, 0, Math.PI * 2);
    ctx.arc(585, 955, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    saveJpg(c, 'temp_render/crow_snake_images/scene2.jpg');
  }

  // Scene 3: Wise Fox & Crow by Golden Riverbank
  {
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d');
    drawWatercolorSky(ctx, '#f29f58', '#f6c888', '#fde3a7');

    // River reflection
    const rg = ctx.createLinearGradient(0, 1150, 0, H);
    rg.addColorStop(0, '#5a9cb5');
    rg.addColorStop(1, '#2f5e75');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 1150, W, H - 1150);

    // Mossy riverbank
    ctx.fillStyle = '#3c6332';
    ctx.beginPath();
    ctx.moveTo(0, 1280);
    ctx.quadraticCurveTo(460, 1180, 740, 1420);
    ctx.lineTo(0, H);
    ctx.fill();

    // Tree branch on left
    ctx.strokeStyle = '#472f1f';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(0, 760);
    ctx.quadraticCurveTo(220, 790, 390, 720);
    ctx.stroke();
    drawCrow(ctx, 310, 705, 1.35, 1);

    // Clever Golden Fox sitting on riverbank
    ctx.save();
    ctx.translate(640, 1270);
    // Tail
    ctx.fillStyle = '#d96b27';
    ctx.beginPath();
    ctx.ellipse(95, 35, 70, 28, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3df';
    ctx.beginPath();
    ctx.arc(150, 12, 20, 0, Math.PI * 2);
    ctx.fill();
    // Body
    ctx.fillStyle = '#e0752f';
    ctx.beginPath();
    ctx.ellipse(0, 10, 62, 85, -0.15, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.beginPath();
    ctx.arc(-28, -75, 42, 0, Math.PI * 2);
    ctx.fill();
    // Ears
    ctx.beginPath();
    ctx.moveTo(-48, -108); ctx.lineTo(-32, -152); ctx.lineTo(-14, -108); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, -108); ctx.lineTo(6, -148); ctx.lineTo(14, -102); ctx.fill();
    // Snout
    ctx.beginPath();
    ctx.moveTo(-64, -78); ctx.lineTo(-102, -62); ctx.lineTo(-56, -54); ctx.fill();
    // Kind eye
    ctx.fillStyle = '#1a120b';
    ctx.beginPath();
    ctx.arc(-45, -80, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    saveJpg(c, 'temp_render/crow_snake_images/scene3.jpg');
  }

  // Scene 5: Dropping Golden Necklace into Snake Hollow
  {
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d');
    drawWatercolorSky(ctx, '#689cc2', '#a8d0dc', '#dfebd5');
    drawBanyanTree(ctx, false);

    // Hovering Crow above hollow dropping necklace
    drawCrow(ctx, 540, 880, 1.5, 1, true);
    // Falling sparkles & necklace
    drawNecklace(ctx, 560, 1130, 1.8);
    ctx.fillStyle = 'rgba(255, 240, 150, 0.85)';
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(540 + (i % 3 - 1) * 32, 980 + i * 48, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Guards entering in background silhouettes
    ctx.fillStyle = '#2e251e';
    for (const gx of [160, 890]) {
      ctx.beginPath(); ctx.arc(gx, 1280, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(gx - 22, 1306, 44, 110);
      ctx.strokeStyle = '#3a2b1d'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(gx + 30, 1170); ctx.lineTo(gx + 30, 1430); ctx.stroke();
    }

    saveJpg(c, 'temp_render/crow_snake_images/scene5.jpg');
  }

  // Scene 6: Golden Sunset Peaceful Victory
  {
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d');
    drawWatercolorSky(ctx, '#ff884b', '#ffb56b', '#ffe6a7');

    // Glowing Sun
    const sg = ctx.createRadialGradient(540, 760, 20, 540, 760, 320);
    sg.addColorStop(0, 'rgba(255, 252, 220, 0.95)');
    sg.addColorStop(0.4, 'rgba(255, 200, 100, 0.45)');
    sg.addColorStop(1, 'rgba(255, 160, 80, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(540, 760, 320, 0, Math.PI * 2);
    ctx.fill();

    drawBanyanTree(ctx, false);

    // Safe Nest with happy crow couple
    ctx.fillStyle = '#8b5e34';
    ctx.beginPath();
    ctx.ellipse(540, 670, 95, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eggs
    ctx.fillStyle = '#f8f4e6';
    for (const ex of [515, 542, 568]) {
      ctx.beginPath(); ctx.ellipse(ex, 654, 14, 18, 0, 0, Math.PI * 2); ctx.fill();
    }
    drawCrow(ctx, 430, 620, 1.15, 1);
    drawCrow(ctx, 650, 620, 1.15, -1);

    saveJpg(c, 'temp_render/crow_snake_images/scene6.jpg');
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
