import {createCanvas, loadImage, GlobalFonts} from '../stickman-video-director/skills/directing-stickman-videos/node_modules/@napi-rs/canvas/index.js';
import {spawn} from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const FONT_PATH = path.resolve('stickman-video-director/skills/directing-stickman-videos/assets/fonts/NotoSans.ttf');
GlobalFonts.registerFromPath(FONT_PATH, 'NotoSans');

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
const DURATION = 30;
const TOTAL_FRAMES = FPS * DURATION;

const captions = [
  { start: 0.2, end: 2.8, text: "एक अनोखी पहेली! बिना पंखों के उड़ती हूँ।" },
  { start: 2.8, end: 5.8, text: "सात समंदर पार बात कराती हूँ।" },
  { start: 6.2, end: 8.8, text: "ना मेरा कोई रूप, ना मेरा कोई रंग है।" },
  { start: 8.8, end: 11.8, text: "फिर भी अपनों की आवाज़ घर ले आती हूँ।" },
  { start: 12.2, end: 14.8, text: "साल अठारह सौ छिहत्तर में बड़ा चमत्कार हुआ।" },
  { start: 14.8, end: 17.8, text: "ग्राहम बेल ने मुझे दुनिया से मिलाया था।" },
  { start: 18.2, end: 20.8, text: "पहले तारों से दीवारों पर बंधी रहती थी।" },
  { start: 20.8, end: 23.8, text: "आज हर जेब में स्मार्ट बनकर घूमती हूँ।" },
  { start: 24.2, end: 26.8, text: "पहचान गए ना? सही जवाब है: टेलीफ़ोन!" },
  { start: 26.8, end: 29.6, text: "क्या आपने सही अंदाज़ा लगाया था?" }
];

async function main() {
  fs.mkdirSync('telephone_riddle_short_vertical_9_16/output', {recursive: true});

  const imgThinking = await loadImage('telephone_riddle_short_vertical_9_16/stickman_thinking.png');
  const imgGlobe = await loadImage('telephone_riddle_short_vertical_9_16/soundwaves_globe.png');
  const imgListening = await loadImage('telephone_riddle_short_vertical_9_16/stickman_listening.png');
  const imgBell = await loadImage('telephone_riddle_short_vertical_9_16/bell_inventor.png');
  const imgEvolution = await loadImage('telephone_riddle_short_vertical_9_16/phones_evolution.png');
  const imgCelebration = await loadImage('telephone_riddle_short_vertical_9_16/celebration_phone.png');

  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  const outputPath = path.resolve('telephone_riddle_short_vertical_9_16/output/film_9_16.mp4');
  const narrationPath = path.resolve('telephone_riddle_short_vertical_9_16/narration.wav');
  const ambientPath = path.resolve('telephone_riddle_short_vertical_9_16/ambient.wav');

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
    '[2:a]volume=0.12[bgm];[1:a][bgm]amix=inputs=2:duration=first[a]',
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

    // 1. Dark Modern Slate Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    bgGrad.addColorStop(0, '#0F172A');
    bgGrad.addColorStop(0.5, '#1E293B');
    bgGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Decorative background grid dots
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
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
    progGrad.addColorStop(0, '#F59E0B');
    progGrad.addColorStop(1, '#EF4444');
    ctx.fillStyle = progGrad;
    ctx.beginPath();
    ctx.roundRect(barX, barY, progressW, barH, 5);
    ctx.fill();

    // 3. Top Header Badge
    const badgeW = 540, badgeH = 74, badgeX = (WIDTH - badgeW) / 2, badgeY = 90;
    ctx.fillStyle = 'rgba(37, 99, 235, 0.95)';
    ctx.strokeStyle = '#60A5FA';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 37);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 34px NotoSans';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🤔 बूझो तो जाने | हिंदी पहेली', WIDTH / 2, badgeY + badgeH / 2);

    // 4. White Center Card Canvas
    const cardX = 60, cardY = 195, cardW = WIDTH - 120, cardH = 1140;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 20;
    ctx.fillStyle = '#FDFDFC';
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 32);
    ctx.fill();
    ctx.restore();

    // Card border
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 32);
    ctx.stroke();

    // Inner graph paper texture inside the card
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

    // 5. Shot Content Drawing
    const bob = Math.sin(t * 3.5) * 14;
    const pulse = 1 + 0.03 * Math.sin(t * 4);

    if (t < 6.0) {
      // Shot 1: Thinking Stickman & Flying Sound Globe
      const sx = 200 + (t / 6.0) * 120;
      const sy = 400 + bob;
      ctx.drawImage(imgThinking, sx - 220, sy, 520, 520);
      ctx.drawImage(imgGlobe, 550, 480 - bob * 0.8, 420, 420);

      // Question mark pill
      ctx.fillStyle = '#FEF3C7';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(WIDTH / 2 - 200, cardY + cardH - 120, 400, 64, 32);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#92400E';
      ctx.font = 'bold 30px NotoSans';
      ctx.textAlign = 'center';
      ctx.fillText('सोचिए... मैं कौन हूँ? 🤔', WIDTH / 2, cardY + cardH - 86);
    } else if (t < 12.0) {
      // Shot 2: Stickman Listening & Wire
      const localT = (t - 6.0) / 6.0;
      const sx = 220 + localT * 140;
      const sy = 410 + bob;
      ctx.drawImage(imgListening, sx - 220, sy, 520, 520);
      ctx.drawImage(imgGlobe, 560, 460 + bob * 0.5, 400, 400);

      // Sound Waves Indicator
      ctx.fillStyle = '#ECFDF5';
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(WIDTH / 2 - 220, cardY + cardH - 120, 440, 64, 32);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#065F46';
      ctx.font = 'bold 30px NotoSans';
      ctx.textAlign = 'center';
      ctx.fillText('🔊 सात समंदर पार आवाज़!', WIDTH / 2, cardY + cardH - 86);
    } else if (t < 18.0) {
      // Shot 3: Alexander Graham Bell in 1876
      const localT = (t - 12.0) / 6.0;
      const bx = 240 + localT * 120;
      const by = 380 + bob;
      ctx.drawImage(imgBell, bx - 220, by, 620, 620);

      // 1876 Banner
      ctx.fillStyle = '#FEF2F2';
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(WIDTH / 2 - 260, cardY + cardH - 120, 520, 64, 32);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#991B1B';
      ctx.font = 'bold 30px NotoSans';
      ctx.textAlign = 'center';
      ctx.fillText('📅 1876: अलेक्जेंडर ग्राहम बेल', WIDTH / 2, cardY + cardH - 86);
    } else if (t < 24.0) {
      // Shot 4: Evolution
      const localT = (t - 18.0) / 6.0;
      const px = 250 + localT * 100;
      const py = 390 + bob;
      ctx.drawImage(imgEvolution, px - 220, py, 600, 600);

      // Evolution banner
      ctx.fillStyle = '#EFF6FF';
      ctx.strokeStyle = '#3B82F6';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(WIDTH / 2 - 240, cardY + cardH - 120, 480, 64, 32);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E40AF';
      ctx.font = 'bold 30px NotoSans';
      ctx.textAlign = 'center';
      ctx.fillText('तारों से लेकर स्मार्टफ़ोन तक 📱', WIDTH / 2, cardY + cardH - 86);
    } else {
      // Shot 5: Celebration & Reveal
      const localT = (t - 24.0) / 6.0;
      const cx = 270 + localT * 80;
      const cy = 370 + bob * 1.5;
      ctx.drawImage(imgCelebration, cx - 220, cy, 580, 580);

      // Answer reveal banner with gold glow
      ctx.save();
      ctx.shadowColor = 'rgba(245, 158, 11, 0.6)';
      ctx.shadowBlur = 24;
      ctx.fillStyle = '#FEF3C7';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(WIDTH / 2 - 320, cardY + cardH - 130, 640, 76, 38);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#B45309';
      ctx.font = 'bold 36px NotoSans';
      ctx.textAlign = 'center';
      ctx.fillText('🎉 सही उत्तर: टेलीफ़ोन (Telephone)', WIDTH / 2, cardY + cardH - 90);
    }

    // 6. Subtitles (Bottom Phone Safe Zone: y = 1420 - 1750)
    const activeCue = captions.find(c => t >= c.start && t < c.end);
    if (activeCue) {
      ctx.font = 'bold 46px NotoSans';
      const textMetrics = ctx.measureText(activeCue.text);
      const textW = textMetrics.width;
      const subPadX = 40, subPadY = 24;
      const subBoxW = Math.min(WIDTH - 120, textW + subPadX * 2);
      const subBoxH = 100;
      const subBoxX = (WIDTH - subBoxW) / 2;
      const subBoxY = 1460;

      // Subtitle container badge
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
      ctx.shadowBlur = 25;
      ctx.shadowOffsetY = 10;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(subBoxX, subBoxY, subBoxW, subBoxH, 24);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Subtitle text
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
        console.log('✅ FFmpeg render completed successfully:', outputPath);
        resolve();
      } else {
        reject(new Error(`FFmpeg exited with code ${code}`));
      }
    });
  });
}

main().catch(err => {
  console.error('Fatal render error:', err);
  process.exit(1);
});
