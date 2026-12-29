import {createCanvas, loadImage, GlobalFonts} from '../stickman-video-director/skills/directing-stickman-videos/node_modules/@napi-rs/canvas/index.js';
import {spawn} from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const FONT_PATH = path.resolve('stickman-video-director/skills/directing-stickman-videos/assets/fonts/NotoSans.ttf');
GlobalFonts.registerFromPath(FONT_PATH, 'NotoSans');

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
const DURATION = 33.5;
const TOTAL_FRAMES = Math.round(FPS * DURATION);

const captions = [
  { start: 0.2, end: 2.8, text: "स्टिकमैन एक कमरे में बंद है!" },
  { start: 2.8, end: 5.4, text: "और बाहर निकलने के तीन दरवाजे हैं!" },
  { start: 5.6, end: 7.8, text: "पहले में धधकती भयंकर आग है!" },
  { start: 7.8, end: 10.0, text: "दूसरे में जहरीली जानलेवा गैस है!" },
  { start: 10.0, end: 12.4, text: "तीसरे में 3 साल से भूखे आदमखोर शेर!" },
  { start: 12.6, end: 15.5, text: "स्टिकमैन कौन सा दरवाजा चुनेगा?" },
  { start: 15.5, end: 19.4, text: "सोचिए... आपके पास 5 सेकंड हैं! ⏳" },
  { start: 19.6, end: 23.0, text: "सही जवाब है: दरवाजा नंबर 3! 🦁" },
  { start: 23.0, end: 26.4, text: "क्योंकि 3 साल से भूखे शेर तो मर चुके होंगे!" },
  { start: 26.6, end: 29.8, text: "यानी रास्ता बिल्कुल साफ है!" },
  { start: 29.8, end: 33.2, text: "क्या आपने सही चुना? Like & Subscribe!" }
];

async function main() {
  fs.mkdirSync('three_doors_riddle_short/output', {recursive: true});

  const imgScared = await loadImage('three_doors_riddle_short/stickman_scared.png');
  const imgDoors = await loadImage('three_doors_riddle_short/three_doors_card.png');
  const imgReveal = await loadImage('three_doors_riddle_short/door_3_revealed.png');
  const imgVictory = await loadImage('three_doors_riddle_short/stickman_celebration.png');

  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  const outputPath = path.resolve('three_doors_riddle_short/output/film_9_16.mp4');
  const narrationPath = path.resolve('three_doors_riddle_short/narration.wav');
  const ambientPath = path.resolve('three_doors_riddle_short/ambient.wav');

  const ffmpegArgs = [
    '-v', 'error',
    '-y',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-s', `${WIDTH}x${HEIGHT}`,
    '-r', String(FPS),
    '-i', '-',
    '-i', narrationPath,
    '-i', ambientPath,
    '-filter_complex',
    '[2:a]volume=0.10[bgm];[1:a][bgm]amix=inputs=2:duration=first[a]',
    '-map', '0:v:0',
    '-map', '[a]',
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '20',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-t', String(DURATION),
    '-movflags', '+faststart',
    outputPath
  ];

  console.log('Spawning ffmpeg process...');
  const ffmpeg = spawn('ffmpeg', ffmpegArgs);
  ffmpeg.stderr.on('data', d => console.error('FFmpeg stderr:', d.toString()));
  ffmpeg.on('error', err => console.error('FFmpeg spawn error:', err));

  const stdin = ffmpeg.stdin;

  for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
    const t = frame / FPS;

    // 1. Dark Gradient Background (Charcoal to Deep Navy)
    const bgGrad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    bgGrad.addColorStop(0, '#090D16');
    bgGrad.addColorStop(0.5, '#131D31');
    bgGrad.addColorStop(1, '#090D16');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Decorative background dots
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    for (let gx = 60; gx < WIDTH; gx += 60) {
      for (let gy = 60; gy < HEIGHT; gy += 60) {
        ctx.beginPath();
        ctx.arc(gx, gy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Top Progress Bar
    const barX = 60, barY = 50, barW = WIDTH - 120, barH = 10;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 5);
    ctx.fill();

    const progressW = Math.min(barW, (frame / TOTAL_FRAMES) * barW);
    const progGrad = ctx.createLinearGradient(barX, 0, barX + progressW, 0);
    progGrad.addColorStop(0, '#EF4444');
    progGrad.addColorStop(0.5, '#F59E0B');
    progGrad.addColorStop(1, '#10B981');
    ctx.fillStyle = progGrad;
    ctx.beginPath();
    ctx.roundRect(barX, barY, progressW, barH, 5);
    ctx.fill();

    // 3. Top Header Badge
    const badgeW = 600, badgeH = 76, badgeX = (WIDTH - badgeW) / 2, badgeY = 90;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.95)';
    ctx.strokeStyle = '#FCA5A5';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 38);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 32px NotoSans';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔥 99% लोग फेल! | 3 दरवाजों की पहेली', WIDTH / 2, badgeY + badgeH / 2);

    // 4. White Center Card Canvas
    const cardX = 60, cardY = 195, cardW = WIDTH - 120, cardH = 1140;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 20;
    ctx.fillStyle = '#FDFDFC';
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 32);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 32);
    ctx.stroke();

    // Faint grid lines on the card
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.6)';
    ctx.lineWidth = 1;
    for (let cx = cardX + 48; cx < cardX + cardW; cx += 48) {
      ctx.beginPath();
      ctx.moveTo(cx, cardY + 20);
      ctx.lineTo(cx, cardY + cardH - 20);
      ctx.stroke();
    }
    for (let cy = cardY + 48; cy < cardY + cardH; cy += 48) {
      ctx.beginPath();
      ctx.moveTo(cardX + 20, cy);
      ctx.lineTo(cardX + cardW - 20, cy);
      ctx.stroke();
    }

    // 5. Visual Story Beats
    const bob = Math.sin(t * 3.5) * 12;
    const shiver = (Math.random() - 0.5) * 6;

    if (t < 5.5) {
      // Beat 1: Terrified Stickman & 3 Mysterious Doors
      const localT = t / 5.5;
      ctx.drawImage(imgScared, 70 + shiver, 260 + bob, 480, 480);
      ctx.drawImage(imgDoors, 260, 680, 700, 520);

      // Warning pill
      ctx.fillStyle = '#FEF2F2';
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(WIDTH / 2 - 220, cardY + cardH - 120, 440, 64, 32);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#991B1B';
      ctx.font = 'bold 30px NotoSans';
      ctx.textAlign = 'center';
      ctx.fillText('⚠️ कौन सा दरवाजा सुरक्षित है?', WIDTH / 2, cardY + cardH - 86);
    } else if (t < 12.5) {
      // Beat 2: Zoom on the 3 Doors with Hazards
      const localT = (t - 5.5) / 7.0;
      ctx.drawImage(imgDoors, 140, 360 + bob * 0.5, 800, 600);

      // Hazard Labels
      ctx.fillStyle = '#FFFBEB';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(WIDTH / 2 - 260, cardY + cardH - 120, 520, 64, 32);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#B45309';
      ctx.font = 'bold 30px NotoSans';
      ctx.textAlign = 'center';
      ctx.fillText('1: आग  |  2: ज़हर  |  3: भूखे शेर', WIDTH / 2, cardY + cardH - 86);
    } else if (t < 19.5) {
      // Beat 3: Thinking Stickman + Countdown Clock
      const localT = (t - 12.5) / 7.0;
      ctx.drawImage(imgScared, 100, 320 + bob, 440, 440);

      // Animated Countdown Timer (5, 4, 3, 2, 1)
      const countRemaining = Math.max(1, Math.min(5, Math.ceil(5 - (t - 14.5))));
      const timerScale = 1 + 0.15 * Math.sin(t * 8);

      ctx.save();
      ctx.translate(720, 540);
      ctx.scale(timerScale, timerScale);

      ctx.shadowColor = 'rgba(239, 68, 68, 0.5)';
      ctx.shadowBlur = 30;
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(0, 0, 110, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 96px NotoSans';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(countRemaining), 0, 6);
      ctx.restore();

      // Countdown instruction pill
      ctx.fillStyle = '#FEF2F2';
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(WIDTH / 2 - 250, cardY + cardH - 120, 500, 64, 32);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#991B1B';
      ctx.font = 'bold 30px NotoSans';
      ctx.textAlign = 'center';
      ctx.fillText('⏳ समय समाप्त हो रहा है...', WIDTH / 2, cardY + cardH - 86);
    } else if (t < 26.5) {
      // Beat 4: Reveal Door 3 Open with Dead Skeleton
      const localT = (t - 19.5) / 7.0;
      ctx.drawImage(imgReveal, 240, 320 + bob * 0.8, 620, 620);

      // Answer Reveal Banner
      ctx.save();
      ctx.shadowColor = 'rgba(16, 185, 129, 0.4)';
      ctx.shadowBlur = 24;
      ctx.fillStyle = '#ECFDF5';
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(WIDTH / 2 - 300, cardY + cardH - 130, 600, 76, 38);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#065F46';
      ctx.font = 'bold 32px NotoSans';
      ctx.textAlign = 'center';
      ctx.fillText('🎉 सही उत्तर: दरवाजा नंबर 3! (शेर मृत हैं)', WIDTH / 2, cardY + cardH - 90);
    } else {
      // Beat 5: Victory Dancing Stickman
      const localT = (t - 26.5) / 7.0;
      ctx.drawImage(imgVictory, 250, 310 + bob * 1.5, 580, 580);

      // Victory Call to Action Banner
      ctx.save();
      ctx.shadowColor = 'rgba(245, 158, 11, 0.6)';
      ctx.shadowBlur = 25;
      ctx.fillStyle = '#FEF3C7';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(WIDTH / 2 - 300, cardY + cardH - 130, 600, 76, 38);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#92400E';
      ctx.font = 'bold 34px NotoSans';
      ctx.textAlign = 'center';
      ctx.fillText('👍 Like करें & Subscribe करें!', WIDTH / 2, cardY + cardH - 90);
    }

    // 6. Subtitles (Bottom Phone Safe Zone: y = 1460 - 1580)
    const activeCue = captions.find(c => t >= c.start && t < c.end);
    if (activeCue) {
      ctx.font = 'bold 44px NotoSans';
      const textMetrics = ctx.measureText(activeCue.text);
      const textW = textMetrics.width;
      const subPadX = 36;
      const subBoxW = Math.min(WIDTH - 120, textW + subPadX * 2);
      const subBoxH = 96;
      const subBoxX = (WIDTH - subBoxW) / 2;
      const subBoxY = 1460;

      // Dark Subtitle Pill
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(subBoxX, subBoxY, subBoxW, subBoxH, 24);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeCue.text, WIDTH / 2, subBoxY + subBoxH / 2);
    }

    // Write raw RGBA buffer to stdin
    const buffer = Buffer.from(canvas.data());
    const ok = stdin.write(buffer);
    if (!ok) {
      await new Promise(resolve => stdin.once('drain', resolve));
    }

    if (frame % 90 === 0) {
      console.log(`Rendered frame ${frame}/${TOTAL_FRAMES} (${(t).toFixed(1)}s / ${DURATION}s)`);
    }
  }

  stdin.end();

  await new Promise((resolve, reject) => {
    ffmpeg.on('close', code => {
      if (code === 0) {
        console.log('✅ Render complete:', outputPath);
        resolve();
      } else {
        reject(new Error(`FFmpeg exited with code ${code}`));
      }
    });
  });
}

main().catch(err => {
  console.error('Render error:', err);
  process.exit(1);
});
