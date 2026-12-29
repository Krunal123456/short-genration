import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { spawn } from 'child_process';
import fs from 'fs';

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;

GlobalFonts.registerFromPath('/System/Library/Fonts/Supplemental/Devanagari Sangam MN.ttc', 'DevanagariSangam');

const particles = [];
for (let i = 0; i < 40; i++) {
  particles.push({
    x: (i * 97) % WIDTH,
    y: (i * 137) % HEIGHT,
    radius: 1.5 + ((i * 3) % 3.5),
    speedY: 0.4 + ((i * 7) % 0.6),
    wobbleSpeed: 0.8 + ((i * 5) % 1.0),
    wobbleAmp: 10 + ((i * 11) % 18),
    baseAlpha: 0.14 + ((i * 13) % 0.25)
  });
}

function drawGlassCard(ctx, x, y, width, height, radius, bgColor, borderColor, borderWidth = 2) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();

  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  if (bgColor) {
    ctx.fillStyle = bgColor;
    ctx.fill();
  }
  if (borderColor && borderWidth) {
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = borderWidth;
    ctx.stroke();
  }
  ctx.restore();
}

function drawBeatLayer(ctx, img, beat, time) {
  ctx.save();
  const localT = Math.max(0, Math.min(1, (time - beat.start) / Math.max(0.1, beat.duration)));
  const ease = localT < 0.5 ? 2 * localT * localT : -1 + (4 - 2 * localT) * localT;

  let scale = 1.08;
  let dx = 0;
  let dy = 0;

  if (beat.motion === 'zoom_in') {
    scale = 1.04 + ease * 0.14;
    dy = -ease * 20;
  } else if (beat.motion === 'zoom_out') {
    scale = 1.18 - ease * 0.12;
    dy = -20 + ease * 20;
  } else if (beat.motion === 'pan_left') {
    scale = 1.12 + ease * 0.04;
    dx = 30 - ease * 60;
  } else if (beat.motion === 'pan_right') {
    scale = 1.12 + ease * 0.04;
    dx = -30 + ease * 60;
  } else {
    scale = 1.06 + ease * 0.10;
  }

  const drawW = WIDTH * scale;
  const drawH = HEIGHT * scale;
  const drawX = (WIDTH - drawW) / 2 + dx;
  const drawY = (HEIGHT - drawH) / 2 + dy;
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();
}

async function main() {
  const timingsPath = process.argv[2];
  const outputFile = process.argv[3];
  if (!timingsPath || !outputFile) {
    console.error('Usage: node scripts/render_panchatantra_viral_v2.mjs <timings.json> <output.mp4>');
    process.exit(1);
  }

  const data = JSON.parse(fs.readFileSync(timingsPath, 'utf-8'));
  const totalDuration = data.total_duration;
  const totalFrames = Math.round(totalDuration * FPS);
  const beats = data.beats;

  const uniquePaths = [...new Set(beats.map(b => b.image))];
  const imageCache = {};
  for (const p of uniquePaths) {
    imageCache[p] = await loadImage(p);
  }

  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  console.log(`🎬 Rendering Viral v2 Short (${WIDTH}x${HEIGHT} @ ${FPS}fps, ${totalDuration}s / ${totalFrames} frames) -> ${outputFile}`);

  const ffmpeg = spawn('ffmpeg', [
    '-y',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-s', `${WIDTH}x${HEIGHT}`,
    '-r', `${FPS}`,
    '-i', 'pipe:0',
    '-i', data.master_mix,
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '18',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    outputFile
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  const DISSOLVE = 0.50;

  for (let frame = 0; frame < totalFrames; frame++) {
    const time = frame / FPS;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    let activeIdx = beats.findIndex(b => time >= b.start && time < b.end);
    if (activeIdx === -1) activeIdx = beats.length - 1;
    const curBeat = beats[activeIdx];
    const nextBeat = activeIdx < beats.length - 1 ? beats[activeIdx + 1] : null;

    if (nextBeat && time >= curBeat.end - DISSOLVE / 2) {
      const t = (time - (curBeat.end - DISSOLVE / 2)) / DISSOLVE;
      const blend = Math.max(0, Math.min(1, 0.5 - 0.5 * Math.cos(t * Math.PI)));

      ctx.save();
      ctx.globalAlpha = 1.0 - blend;
      drawBeatLayer(ctx, imageCache[curBeat.image], curBeat, time);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = blend;
      drawBeatLayer(ctx, imageCache[nextBeat.image], nextBeat, time);
      ctx.restore();
    } else {
      drawBeatLayer(ctx, imageCache[curBeat.image], curBeat, time);
    }

    // Floating particles
    ctx.save();
    for (const p of particles) {
      const curY = (p.y - (time * p.speedY * 40)) % HEIGHT;
      const actualY = curY < 0 ? curY + HEIGHT : curY;
      const wobble = Math.sin(time * p.wobbleSpeed + p.x) * p.wobbleAmp;
      const actualX = (p.x + wobble + WIDTH) % WIDTH;
      const pulse = 0.7 + 0.3 * Math.sin(time * 2.0 + p.y);
      ctx.beginPath();
      ctx.arc(actualX, actualY, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 235, 160, ${p.baseAlpha * pulse})`;
      ctx.fill();
    }
    ctx.restore();

    // Vignette
    const vignette = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    vignette.addColorStop(0, 'rgba(10, 14, 22, 0.55)');
    vignette.addColorStop(0.18, 'rgba(0, 0, 0, 0.02)');
    vignette.addColorStop(0.65, 'rgba(0, 0, 0, 0.04)');
    vignette.addColorStop(0.84, 'rgba(8, 12, 20, 0.72)');
    vignette.addColorStop(1.0, 'rgba(4, 8, 14, 0.94)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Top Scroll-Stop Hook (first 3.5s) vs Series Badge
    ctx.save();
    ctx.textAlign = 'center';
    if (time < 3.5 && data.hook_badge) {
      const pop = 1 + 0.03 * Math.sin(time * 12);
      const bw = 740 * pop;
      drawGlassCard(ctx, (WIDTH - bw) / 2, 72, bw, 76, 38, 'rgba(215, 30, 30, 0.94)', 'rgba(255, 225, 90, 0.95)', 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px DevanagariSangam';
      ctx.fillText(data.hook_badge, WIDTH * 0.5, 122);
    } else {
      drawGlassCard(ctx, WIDTH * 0.5 - 270, 72, 540, 64, 32, 'rgba(14, 22, 32, 0.84)', 'rgba(255, 215, 0, 0.65)', 2);
      ctx.fillStyle = '#FFD700';
      ctx.font = 'bold 28px DevanagariSangam';
      ctx.fillText(data.series_badge, WIDTH * 0.5, 115);
    }
    ctx.restore();

    // Dynamic Timed Beat Caption Card
    ctx.save();
    ctx.textAlign = 'center';
    const cardW = 940;
    const cardH = 165;
    const cardX = (WIDTH - cardW) / 2;
    const cardY = HEIGHT - 370;

    if (time > totalDuration - 3.5) {
      const pulse = Math.sin(time * 8) * 5;
      drawGlassCard(ctx, cardX - pulse, cardY - pulse, cardW + pulse * 2, 180 + pulse * 2, 34, 'rgba(215, 25, 25, 0.95)', 'rgba(255, 255, 255, 0.95)', 3);
      ctx.font = 'bold 40px DevanagariSangam';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('🔔 रोज़ नई पंचतंत्र कहानी के लिए', WIDTH * 0.5, cardY + 65);
      ctx.font = 'bold 44px DevanagariSangam';
      ctx.fillStyle = '#FFEC44';
      ctx.fillText('चैनल को अभी सब्सक्राइब करें! ✨', WIDTH * 0.5, cardY + 130);
    } else {
      drawGlassCard(ctx, cardX, cardY, cardW, cardH, 30, 'rgba(14, 18, 28, 0.88)', 'rgba(255, 215, 0, 0.45)', 2);
      ctx.font = 'bold 39px DevanagariSangam';
      ctx.fillStyle = '#FFDD55';
      ctx.fillText(curBeat.caption_top, WIDTH * 0.5, cardY + 66);
      ctx.font = 'bold 36px DevanagariSangam';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(curBeat.caption_bottom, WIDTH * 0.5, cardY + 124);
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
  console.log(`🎉 Viral v2 Video Ready: ${outputFile}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
