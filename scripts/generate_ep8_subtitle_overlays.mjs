import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'fs';
import path from 'path';

const W = 1080;
const H = 1920;

GlobalFonts.registerFromPath('/System/Library/Fonts/Supplemental/Devanagari Sangam MN.ttc', 'DevanagariSangam');

function splitBalancedLines(text) {
  const words = text.trim().split(/\s+/);
  if (words.length <= 5 && text.length <= 32) return [text];
  let bestIdx = Math.ceil(words.length / 2);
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

const timingsPath = process.argv[2];
const outDir = process.argv[3];
fs.mkdirSync(outDir, { recursive: true });

const data = JSON.parse(fs.readFileSync(timingsPath, 'utf-8'));

// Generate clean transparent vignette + balanced 2-line subtitle PNG per beat
data.beats.forEach((beat, idx) => {
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');

  // Subtle top & bottom cinema gradient for readability
  const vig = ctx.createLinearGradient(0, 0, 0, H);
  vig.addColorStop(0, 'rgba(4, 8, 14, 0.42)');
  vig.addColorStop(0.16, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(0.72, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(0.88, 'rgba(4, 8, 14, 0.72)');
  vig.addColorStop(1, 'rgba(3, 6, 10, 0.92)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  // Subtle opening title on Beat 1
  if (idx === 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffe599';
    ctx.font = 'bold 28px DevanagariSangam';
    ctx.fillText(data.subtitle_series, W * 0.5, 210);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 58px DevanagariSangam';
    ctx.fillText(data.title, W * 0.5, 290);
    ctx.restore();
  }

  // Clean balanced 2-line cinema subtitle
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.96)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 3;

  const lines = splitBalancedLines(beat.subtitle);
  ctx.font = 'bold 42px DevanagariSangam';
  ctx.fillStyle = idx === data.beats.length - 1 ? '#ffe58f' : '#ffffff';
  const baseY = lines.length === 1 ? H - 250 : H - 290;
  lines.forEach((ln, li) => {
    ctx.fillText(ln, W * 0.5, baseY + li * 58);
  });

  if (idx === data.beats.length - 1) {
    ctx.font = 'bold 28px DevanagariSangam';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillText('✨ ऐसी ही कहानियों के लिए चैनल से जुड़ें (Subscribe)', W * 0.5, H - 150);
  }
  ctx.restore();

  const outPng = path.join(outDir, `sub_${idx + 1}.png`);
  fs.writeFileSync(outPng, c.toBuffer('image/png'));
  console.log('Generated overlay:', outPng);
});
