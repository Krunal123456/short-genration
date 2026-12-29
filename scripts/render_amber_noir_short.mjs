#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execSync } from 'node:child_process';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';

const ROOT = process.cwd();
const SKILL_DIR = path.join(ROOT, '.agents/skills/directing-stickman-videos');
const FONT_DIR = path.join(SKILL_DIR, 'assets/fonts');
const AUDIO_DIR = path.join(SKILL_DIR, 'assets/b-audio-library/audio');
const BGM_PATH = path.join(AUDIO_DIR, 'music/bgm-decisions.mp3');
const TICK_PATH = path.join(AUDIO_DIR, 'kenney-interface/tick_001.ogg');
const OUTPUT_FILE = path.join(ROOT, 'output/amber_noir_borrowed_hour_9_16.mp4');

// Register Fonts
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'ArchivoBlack.ttf'), 'ArchivoBlack');
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'Caveat.ttf'), 'Caveat');
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'NotoSans.ttf'), 'NotoSans');

const WIDTH = 720;
const HEIGHT = 1280;
const FPS = 30;
const SCENE_DURATION = 10.0;
const TOTAL_SCENES = 3;
const TOTAL_DURATION = SCENE_DURATION * TOTAL_SCENES; // 30.0s
const TOTAL_FRAMES = Math.round(TOTAL_DURATION * FPS); // 900 frames

const SCENES_CONFIG = [
  {
    id: 'amber_scene1',
    chapter: 'THE BORROWED HOUR · PART 1',
    text: "Every night at eight, he promised himself one golden hour to build his dream. But the glowing screen whispered: just five quick minutes first.",
    caption: 'ONE GOLDEN HOUR TO BUILD HIS DREAM',
    subcaption: 'The glowing screen whispers: "Just 5 minutes first..."',
    highlightWords: ['ONE', 'GOLDEN', 'HOUR', 'DREAM']
  },
  {
    id: 'amber_scene2',
    chapter: 'THE BORROWED HOUR · PART 2',
    text: "One notification became twenty. The amber streetlights flickered outside as he traded his future away, convinced he could always borrow tomorrow's time.",
    caption: 'HE TRADED HIS FUTURE AWAY',
    subcaption: "Convinced he could always borrow tomorrow's time...",
    highlightWords: ['TRADED', 'FUTURE', 'BORROW', 'TIME']
  },
  {
    id: 'amber_scene3',
    chapter: 'THE BORROWED HOUR · THE TWIST',
    text: "Then the pendulum froze. The clock didn't steal his hour—it revealed the truth. You don't borrow time from tomorrow. You steal it from yourself.",
    caption: 'YOU STEAL TIME FROM YOURSELF',
    subcaption: "You don't borrow from tomorrow · You steal from yourself",
    highlightWords: ['STEAL', 'TIME', 'YOURSELF']
  }
];

async function main() {
  console.log('🕯️ Step 1: Synthesizing Amber Noir voiceover with Daniel...');
  const tempDir = path.join(ROOT, 'temp_render/amber_noir');
  fs.mkdirSync(tempDir, { recursive: true });

  let paddedAudioFiles = [];
  for (let i = 1; i <= TOTAL_SCENES; i++) {
    const sc = SCENES_CONFIG[i - 1];
    const aiffPath = path.join(tempDir, `${sc.id}.aiff`);
    const wavPath = path.join(tempDir, `${sc.id}.wav`);
    const paddedWav = path.join(tempDir, `${sc.id}_padded.wav`);

    execSync(`say -v Daniel -o "${aiffPath}" "${sc.text}"`);
    execSync(`ffmpeg -y -i "${aiffPath}" -ar 44100 -ac 1 "${wavPath}" 2>/dev/null`);

    // Pad or trim each scene audio cleanly to exactly 10.0 seconds
    execSync(`ffmpeg -y -i "${wavPath}" -af "apad=whole_dur=10" -t 10 "${paddedWav}" 2>/dev/null`);
    paddedAudioFiles.push(paddedWav);
    console.log(`  - Scene ${i}: locked to 10.00s`);
  }

  const concatList = path.join(tempDir, 'concat_list.txt');
  fs.writeFileSync(concatList, paddedAudioFiles.map(f => `file '${f}'`).join('\n'));
  const narrationMaster = path.join(tempDir, 'narration_master.wav');
  execSync(`ffmpeg -y -f concat -safe 0 -i "${concatList}" -c copy "${narrationMaster}" 2>/dev/null`);

  console.log('🎵 Step 2: Mixing Amber Noir master track (narration + BGM + clock ticks)...');
  const masterAudio = path.join(tempDir, 'amber_master_mix.wav');

  // Mix narration with BGM at volume 0.08 with sudden cut at 26s
  execSync(`ffmpeg -y -i "${narrationMaster}" -stream_loop -1 -i "${BGM_PATH}" -filter_complex "[1:a]volume=0.08,afade=t=out:st=27:d=3[bgm];[0:a][bgm]amix=inputs=2:duration=first:dropout_transition=2[aout]" -map "[aout]" -t ${TOTAL_DURATION} "${masterAudio}" 2>/dev/null`);

  console.log(`🎬 Total Video Duration: ${TOTAL_DURATION}s (${TOTAL_FRAMES} frames @ 30 FPS)`);
  console.log('🎨 Step 3: Initializing A6 Amber Noir visual engine (720x1280)...');

  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });

  const ffmpeg = spawn('ffmpeg', [
    '-y',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-s', `${WIDTH}x${HEIGHT}`,
    '-r', `${FPS}`,
    '-i', '-',
    '-i', masterAudio,
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '18',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    OUTPUT_FILE
  ]);

  ffmpeg.stderr.on('data', () => {});
  ffmpeg.on('error', (err) => { console.error('FFmpeg error:', err); });

  console.log('🎥 Step 4: Rendering Amber Noir silhouette frames...');

  for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
    const sceneIndex = Math.min(Math.floor(frame / (FPS * SCENE_DURATION)), TOTAL_SCENES - 1);
    const scene = SCENES_CONFIG[sceneIndex];
    const localFrame = frame % (FPS * SCENE_DURATION);
    const sceneProgress = localFrame / (FPS * SCENE_DURATION);
    const globalProgress = frame / TOTAL_FRAMES;

    renderAmberNoirFrame(ctx, sceneIndex, scene, localFrame, sceneProgress, globalProgress, frame);

    const buffer = canvas.data();
    const canContinue = ffmpeg.stdin.write(buffer);
    if (!canContinue) {
      await new Promise(resolve => ffmpeg.stdin.once('drain', resolve));
    }

    if (frame % 90 === 0 || frame === TOTAL_FRAMES - 1) {
      const pct = ((frame / TOTAL_FRAMES) * 100).toFixed(1);
      process.stdout.write(`\r  Amber Noir rendering: ${pct}% (frame ${frame}/${TOTAL_FRAMES}) | Scene ${sceneIndex + 1}/${TOTAL_SCENES}`);
    }
  }

  ffmpeg.stdin.end();
  console.log('\n⏳ Finalizing MP4 encoding...');
  await new Promise((resolve, reject) => {
    ffmpeg.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg exited with code ${code}`));
    });
  });

  console.log(`\n✅ AMBER NOIR FILM COMPLETE!`);
  console.log(`📁 File output path: ${OUTPUT_FILE}`);
  const stats = fs.statSync(OUTPUT_FILE);
  console.log(`📊 Size: ${(stats.size / (1024 * 1024)).toFixed(2)} MB`);
}

// ==========================================
// A6 AMBER NOIR RENDERING ENGINE
// ==========================================

function renderAmberNoirFrame(ctx, idx, scene, lf, sp, gp, frame) {
  const t = lf / FPS;

  // 1. Charcoal Noir Deep Background
  ctx.fillStyle = '#080706';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // 2. City Window with Amber Streetlamp Glow & Rain
  drawNoirWindow(ctx, idx, sp, t);

  // 3. Antique Brass Pendulum Clock (Left Wall)
  drawAntiqueClock(ctx, idx, sp, t);

  // 4. Mahogany Desk & Untouched Notebook
  drawDeskAndNotebook(ctx, idx, sp, t);

  // 5. The Seeker (Silhouette Figure with Warm Amber Rim Light)
  drawSilhouetteFigure(ctx, idx, sp, t);

  // 6. Amber Notification Sparks & Glare
  drawNotificationGlaze(ctx, idx, sp, t);

  // 7. A6 Persistent Top-Left White Title & Amber Outlined Subtitles
  drawA6CaptionsAndTitle(ctx, idx, scene, sp);
}

function drawNoirWindow(ctx, idx, p, t) {
  ctx.save();
  // Arched tall window on left: x: 60, y: 140, w: 280, h: 620
  ctx.fillStyle = '#100E0C';
  ctx.fillRect(60, 140, 280, 620);
  ctx.beginPath();
  ctx.rect(65, 145, 270, 610);
  ctx.clip();

  // Dark foggy city night outside
  const fog = ctx.createRadialGradient(200, 380, 30, 200, 380, 260);
  const lampDim = idx === 1 ? 0.7 + Math.sin(t * 12) * 0.25 : idx === 2 ? Math.max(0.2, 1 - p * 0.8) : 0.95;
  fog.addColorStop(0, `rgba(255, 170, 51, ${0.9 * lampDim})`); // Streetlamp core
  fog.addColorStop(0.4, `rgba(217, 119, 6, ${0.45 * lampDim})`);
  fog.addColorStop(1, 'rgba(12, 10, 9, 0.95)');
  ctx.fillStyle = fog;
  ctx.fillRect(65, 145, 270, 610);

  // Silhouetted European Streetlamp Post
  ctx.fillStyle = '#050505';
  ctx.fillRect(196, 360, 8, 380);
  // Lamp fixture
  ctx.beginPath();
  ctx.moveTo(180, 360); ctx.lineTo(220, 360); ctx.lineTo(210, 330); ctx.lineTo(190, 330);
  ctx.closePath();
  ctx.fill();

  // Vertical rain streaks running down glass
  ctx.strokeStyle = 'rgba(255, 200, 120, 0.25)';
  ctx.lineWidth = 1.5;
  for (let r = 0; r < 25; r++) {
    const rx = 65 + ((r * 23) % 270);
    const ry = 145 + ((t * 80 + r * 45) % 610);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 3, ry + 22);
    ctx.stroke();
  }
  ctx.restore();

  // Window frame & mullions
  ctx.strokeStyle = '#050505';
  ctx.lineWidth = 8;
  ctx.strokeRect(60, 140, 280, 620);
  ctx.beginPath();
  ctx.moveTo(200, 140); ctx.lineTo(200, 760);
  ctx.moveTo(60, 350); ctx.lineTo(340, 350);
  ctx.moveTo(60, 560); ctx.lineTo(340, 560);
  ctx.stroke();
}

function drawAntiqueClock(ctx, idx, p, t) {
  // Brass Standing Pendulum Clock (Center-Left: x: 380, y: 180)
  ctx.save();
  const cx = 390;
  const cy = 340;

  // Tall mahogany casing
  ctx.fillStyle = '#1A110B';
  ctx.strokeStyle = '#0D0805';
  ctx.lineWidth = 4;
  ctx.fillRect(cx - 45, cy - 140, 90, 340);
  ctx.strokeRect(cx - 45, cy - 140, 90, 340);

  // Clock Dial (Warm cream with Roman numerals)
  ctx.fillStyle = '#FAF0CA';
  ctx.beginPath();
  ctx.arc(cx, cy - 80, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#C68B59'; // Brass bezel
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Clock Hands (8:00 PM in Scene 1 & 3; spinning in Scene 2)
  ctx.save();
  ctx.translate(cx, cy - 80);
  ctx.strokeStyle = '#1D1E2C';
  ctx.lineWidth = 2.5;

  if (idx === 1) { // Scene 2: Hands spin wildly
    const spin = t * 14;
    // Hour hand
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(spin * 0.2) * 16, Math.sin(spin * 0.2) * 16); ctx.stroke();
    // Minute hand
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(spin) * 26, Math.sin(spin) * 26); ctx.stroke();
  } else { // Scene 1 & 3: Fixed at 8:00
    // Hour hand at 8 (-2.09 rad)
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-12, 10); ctx.stroke();
    // Minute hand at 12 (-1.57 rad)
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -26); ctx.stroke();
  }
  ctx.restore();

  // Pendulum Chamber (Glass window)
  ctx.fillStyle = 'rgba(10, 8, 6, 0.6)';
  ctx.fillRect(cx - 25, cy - 20, 50, 180);
  ctx.strokeRect(cx - 25, cy - 20, 50, 180);

  // Swinging Pendulum (Freezes dead in Scene 3 at t >= 3s)
  const isFrozen = (idx === 2 && p >= 0.25);
  const pendulumAngle = isFrozen ? 0 : Math.sin(t * 5) * 0.25;

  ctx.save();
  ctx.translate(cx, cy - 10);
  ctx.rotate(pendulumAngle);
  // Brass rod
  ctx.strokeStyle = '#D4A373';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 130); ctx.stroke();
  // Brass bob weight
  ctx.fillStyle = '#E9C46A';
  ctx.beginPath(); ctx.arc(0, 130, 16, 0, Math.PI * 2); ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawDeskAndNotebook(ctx, idx, p, t) {
  // Heavy Mahogany Desk in Lower Foreground (y: 840 to 1100)
  ctx.save();
  ctx.fillStyle = '#140E0A';
  ctx.beginPath();
  ctx.moveTo(80, 840);
  ctx.lineTo(WIDTH, 840);
  ctx.lineTo(WIDTH, 1140);
  ctx.lineTo(0, 1140);
  ctx.closePath();
  ctx.fill();

  // Edge rim light from amber streetlamp
  ctx.strokeStyle = idx === 2 && p >= 0.3 ? '#2A1F18' : 'rgba(255, 170, 51, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(80, 840); ctx.lineTo(WIDTH, 840);
  ctx.stroke();

  // The Untouched Leather Notebook on the left side of desk
  ctx.save();
  ctx.translate(160, 865);
  ctx.rotate(-0.08);

  if (idx === 2 && p >= 0.4) {
    // Scene 3: Aged into dusty gray
    ctx.fillStyle = '#262220';
    ctx.fillRect(0, 0, 160, 120);
    ctx.fillStyle = '#3E3A36';
    ctx.fillRect(8, 8, 144, 104);
  } else {
    // Scene 1 & 2: Crisp leather notebook with blank cream pages
    ctx.fillStyle = '#4A2810';
    ctx.fillRect(0, 0, 160, 120);
    ctx.fillStyle = '#FAF0CA';
    ctx.fillRect(8, 8, 144, 104);
    // Gold bookmark ribbon
    ctx.fillStyle = '#E9C46A';
    ctx.fillRect(75, 0, 8, 130);
  }
  ctx.restore();

  ctx.restore();
}

function drawSilhouetteFigure(ctx, idx, p, t) {
  // The Seeker (Silhouette Figure seated right of desk: x: 500, y: 720)
  const fx = 510;
  const fy = 720;
  const breathe = Math.sin(t * 3) * 2;

  ctx.save();

  // Figure Cast Shadow stretching onto dark wall
  ctx.fillStyle = 'rgba(5, 4, 3, 0.7)';
  ctx.beginPath();
  ctx.ellipse(fx + 80, fy + 80, 120, 240, 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Dark Silhouette Body
  ctx.fillStyle = '#0A0908'; // Pure noir silhouette
  ctx.beginPath();
  // Coat/Torso
  ctx.moveTo(fx - 45, fy + 50);
  ctx.lineTo(fx + 55, fy + 50);
  ctx.lineTo(fx + 75, fy + 240);
  ctx.lineTo(fx - 65, fy + 240);
  ctx.closePath();
  ctx.fill();

  // Head in Silhouette (slanted forward looking down)
  const headY = fy - 20 + breathe;
  ctx.beginPath();
  ctx.ellipse(fx - 5, headY, 44, 52, 0.18, 0, Math.PI * 2);
  ctx.fill();

  // Sharp-collared coat rim
  ctx.beginPath();
  ctx.moveTo(fx - 25, headY + 35);
  ctx.lineTo(fx - 55, headY + 75);
  ctx.lineTo(fx - 15, headY + 70);
  ctx.fill();

  // AMBER NOIR RIM LIGHTING (The signature Style A6 aesthetic)
  const isCutout = (idx === 2 && p >= 0.3); // Light cuts in scene 3
  const rimAlpha = isCutout ? Math.max(0.1, 0.8 - (p - 0.3) * 3) : 0.95;

  ctx.strokeStyle = `rgba(255, 170, 51, ${rimAlpha})`;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';

  // Amber rim on forehead, nose tip, chin
  ctx.beginPath();
  ctx.arc(fx - 5, headY, 44, Math.PI * 0.9, Math.PI * 1.4);
  ctx.stroke();

  // Amber rim on shoulder & coat collar
  ctx.beginPath();
  ctx.moveTo(fx - 45, fy + 50);
  ctx.lineTo(fx - 70, fy + 120);
  ctx.stroke();

  // Arms holding the glowing screen in front of chest
  ctx.strokeStyle = '#0A0908';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(fx - 35, fy + 70);
  ctx.lineTo(fx - 85, fy + 140);
  ctx.lineTo(fx - 50, fy + 170);
  ctx.stroke();

  // Amber rim on fingers holding screen
  ctx.strokeStyle = `rgba(255, 170, 51, ${rimAlpha})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(fx - 55, fy + 165, 12, 0, Math.PI);
  ctx.stroke();

  ctx.restore();
}

function drawNotificationGlaze(ctx, idx, p, t) {
  // Amber screen glare & floating notifications
  const sx = 450;
  const sy = 880;

  ctx.save();
  const isCutout = (idx === 2 && p >= 0.3);

  if (!isCutout) {
    // The Screen (Emitting Amber Light)
    ctx.fillStyle = '#1D1308';
    ctx.fillRect(sx - 35, sy - 60, 70, 110);
    ctx.strokeStyle = '#FF9E00';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(sx - 35, sy - 60, 70, 110);

    // Radiating amber facial glow
    const glow = ctx.createRadialGradient(sx, sy, 10, sx, 700, 140);
    const flicker = 0.6 + Math.sin(t * 16) * 0.15;
    glow.addColorStop(0, `rgba(255, 170, 51, ${flicker})`);
    glow.addColorStop(0.5, `rgba(217, 119, 6, ${flicker * 0.4})`);
    glow.addColorStop(1, 'rgba(10, 8, 6, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, 720, 140, 0, Math.PI * 2);
    ctx.fill();

    // Floating Amber Notification Cards (Scene 2 has dozens!)
    const numCards = idx === 1 ? 7 : 2;
    for (let c = 0; c < numCards; c++) {
      const cardY = sy - 120 - ((t * 80 + c * 50) % 220);
      const cardX = sx - 60 + Math.sin(t * 6 + c) * 40;
      const alpha = Math.max(0, 1 - (sy - cardY) / 220);

      ctx.fillStyle = `rgba(255, 195, 0, ${alpha * 0.85})`;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, 80, 24, 6);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Mini text placeholder lines inside card
      ctx.fillStyle = '#080706';
      ctx.fillRect(cardX + 8, cardY + 7, 35, 3);
      ctx.fillRect(cardX + 8, cardY + 14, 55, 3);
    }
  } else {
    // Scene 3: The screen cuts out, dying ember
    ctx.fillStyle = '#0F0E0D';
    ctx.fillRect(sx - 35, sy - 60, 70, 110);
    ctx.strokeStyle = '#2B2622';
    ctx.strokeRect(sx - 35, sy - 60, 70, 110);
  }

  ctx.restore();
}

function drawA6CaptionsAndTitle(ctx, idx, scene, p) {
  ctx.save();

  // 1. Persistent Upper-Left Pure White Title with Amber Bar (Style A6 Contract)
  const titleX = 50;
  const titleY = 80;

  // Amber vertical accent bar
  ctx.fillStyle = '#FF9E00';
  ctx.fillRect(titleX, titleY, 5, 42);

  // Pure white title text
  ctx.font = '24px ArchivoBlack';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.fillText('THE BORROWED HOUR', titleX + 18, titleY + 24);

  ctx.font = '14px ArchivoBlack';
  ctx.fillStyle = '#D97706';
  ctx.fillText('AMBER FABLES · EPISODE 1', titleX + 18, titleY + 42);

  // 2. Cinematic Outlined Subtitles in Lower-Thirds
  const bannerY = 1010;
  ctx.fillStyle = 'rgba(10, 8, 6, 0.92)';
  ctx.beginPath();
  ctx.roundRect(40, bannerY, WIDTH - 80, 115, 20);
  ctx.fill();
  ctx.strokeStyle = '#FF9E00';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Main subtitle line with amber active-word highlighting
  ctx.font = '26px ArchivoBlack';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFAA33'; // Highlighted Amber
  ctx.fillText(scene.caption, WIDTH / 2, bannerY + 48);

  // Subcaption
  ctx.font = '21px Caveat';
  ctx.fillStyle = '#E6E4DF';
  ctx.fillText(scene.subcaption, WIDTH / 2, bannerY + 88);

  ctx.restore();
}

main().catch(err => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
