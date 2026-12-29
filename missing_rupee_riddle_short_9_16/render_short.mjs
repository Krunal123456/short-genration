import {createCanvas, loadImage, GlobalFonts} from '../stickman-video-director/skills/directing-stickman-videos/node_modules/@napi-rs/canvas/index.js';
import {spawn} from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const FONT_PATH = path.resolve('stickman-video-director/skills/directing-stickman-videos/assets/fonts/NotoSans.ttf');
GlobalFonts.registerFromPath(FONT_PATH, 'NotoSans');

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
const DURATION = 38.5;
const TOTAL_FRAMES = Math.round(FPS * DURATION);

const captions = [
  { start: 0.2, end: 3.2, text: "3 दोस्त एक होटल में जाते हैं।" },
  { start: 3.2, end: 5.8, text: "कमरा ₹30 का है, तीनों ₹10-10 देते हैं।" },
  { start: 6.1, end: 9.8, text: "कमरा ₹25 का था, मैनेजर ने ₹5 लौटाए!" },
  { start: 9.8, end: 13.8, text: "चालाक वेटर ने ₹2 चुराए, सबको ₹1-1 दिया!" },
  { start: 14.1, end: 18.2, text: "अब हिसाब देखिए! सबने दिए ₹9, यानी ₹27!" },
  { start: 18.2, end: 22.8, text: "₹27 + ₹2 (वेटर) = ₹29... ₹1 कहाँ गया?!" },
  { start: 23.1, end: 27.8, text: "दिमाग घूमा? ₹27 में ₹2 जोड़ना ही गलत है!" },
  { start: 27.8, end: 32.8, text: "₹25 होटल + ₹2 वेटर = ₹27, पूरे ₹30!" },
  { start: 33.1, end: 35.6, text: "क्या आप भी इस पहेली में चकरा गए थे?" },
  { start: 35.6, end: 38.2, text: "दोस्तों को शेयर करो और Subscribe करो!" }
];

async function main() {
  fs.mkdirSync('missing_rupee_riddle_short_9_16/output', {recursive: true});

  const imgFriends = await loadImage('missing_rupee_riddle_short_9_16/three_friends_hotel.png');
  const imgBellboy = await loadImage('missing_rupee_riddle_short_9_16/sneaky_bellboy.png');
  const imgParadox = await loadImage('missing_rupee_riddle_short_9_16/math_paradox_chalkboard.png');
  const imgSolution = await loadImage('missing_rupee_riddle_short_9_16/math_solution_revealed.png');
  const imgParty = await loadImage('missing_rupee_riddle_short_9_16/friends_party_celebrate.png');

  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  const outputPath = path.resolve('missing_rupee_riddle_short_9_16/output/film_9_16.mp4');
  const narrationPath = path.resolve('missing_rupee_riddle_short_9_16/narration.wav');
  const ambientPath = path.resolve('missing_rupee_riddle_short_9_16/ambient.wav');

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
    '[2:a]volume=0.08[bgm];[1:a][bgm]amix=inputs=2:duration=first[a]',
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

    // 1. Deep Midnight Blue Gradient Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    bgGrad.addColorStop(0, '#060B18');
    bgGrad.addColorStop(0.5, '#0F1D38');
    bgGrad.addColorStop(1, '#060B18');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Decorative grid dots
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
    progGrad.addColorStop(0, '#F59E0B');
    progGrad.addColorStop(0.6, '#EF4444');
    progGrad.addColorStop(1, '#10B981');
    ctx.fillStyle = progGrad;
    ctx.beginPath();
    ctx.roundRect(barX, barY, progressW, barH, 5);
    ctx.fill();

    // 3. Top Header Badge
    const badgeW = 640, badgeH = 76, badgeX = (WIDTH - badgeW) / 2, badgeY = 90;
    ctx.fillStyle = 'rgba(245, 158, 11, 0.95)';
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 38);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#78350F';
    ctx.font = 'bold 32px NotoSans';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔥 99% लोग फेल! | ₹1 की पहेली 🤔', WIDTH / 2, badgeY + badgeH / 2);

    // 4. White Center Card Canvas
    const cardX = 60, cardY = 195, cardW = WIDTH - 120, cardH = 1140;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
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

    // Subtle graph grid lines on the card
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

    if (t < 6.0) {
      // Beat 1: 3 Friends at the Hotel Desk
      ctx.drawImage(imgFriends, 115, 420 + bob, 850, 590);

      // Scene label pill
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
      ctx.fillText('🏨 3 दोस्त: ₹10 + ₹10 + ₹10 = ₹30', WIDTH / 2, cardY + cardH - 86);
    } else if (t < 14.0) {
      // Beat 2: Manager & Sneaky Bellboy
      ctx.drawImage(imgBellboy, 115, 410 + bob, 850, 590);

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
      ctx.fillText('🕵️‍♂️ वेटर ने ₹2 जेब में छिपा लिए!', WIDTH / 2, cardY + cardH - 86);
    } else if (t < 23.0) {
      // Beat 3: The Mind-Bending Paradox Board
      ctx.drawImage(imgParadox, 115, 380 + bob * 0.8, 850, 630);

      ctx.fillStyle = '#FEF3C7';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(WIDTH / 2 - 260, cardY + cardH - 120, 520, 64, 32);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#92400E';
      ctx.font = 'bold 32px NotoSans';
      ctx.textAlign = 'center';
      ctx.fillText('❓ आखिर ₹1 गया कहाँ?! 🤯', WIDTH / 2, cardY + cardH - 86);
    } else if (t < 33.0) {
      // Beat 4: Solution Revealed!
      ctx.drawImage(imgSolution, 115, 370 + bob * 0.8, 850, 630);

      ctx.fillStyle = '#ECFDF5';
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(WIDTH / 2 - 290, cardY + cardH - 120, 580, 64, 32);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#065F46';
      ctx.font = 'bold 30px NotoSans';
      ctx.textAlign = 'center';
      ctx.fillText('💡 हिसाब का जादू: ₹27 में ₹2 शामिल हैं!', WIDTH / 2, cardY + cardH - 86);
    } else {
      // Beat 5: Party & Celebration
      ctx.drawImage(imgParty, 115, 390 + bob * 1.5, 850, 590);

      ctx.fillStyle = '#FEF3C7';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(WIDTH / 2 - 280, cardY + cardH - 120, 560, 64, 32);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#92400E';
      ctx.font = 'bold 32px NotoSans';
      ctx.textAlign = 'center';
      ctx.fillText('👍 दोस्तों को भेजो & Subscribe करो!', WIDTH / 2, cardY + cardH - 86);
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
