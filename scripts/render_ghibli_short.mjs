#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execSync } from 'node:child_process';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';

const ROOT = process.cwd();
const SKILL_DIR = path.join(ROOT, '.agents/skills/directing-stickman-videos');
const FONT_DIR = path.join(SKILL_DIR, 'assets/fonts');
const AUDIO_DIR = path.join(SKILL_DIR, 'assets/b-audio-library/audio');
const BGM_PATH = path.join(AUDIO_DIR, 'music/bgm-morning.mp3');
const OUTPUT_FILE = path.join(ROOT, 'output/ghibli_5_minute_trap_9_16.mp4');

// Register Fonts
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'ArchivoBlack.ttf'), 'ArchivoBlack');
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'Caveat.ttf'), 'Caveat');
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'NotoSans.ttf'), 'NotoSans');

const WIDTH = 720;
const HEIGHT = 1280;
const FPS = 30;

const SCENES_CONFIG = [
  {
    id: 'ghibli_scene1',
    chapter: 'CHAPTER 1 · MORNING RESOLVE',
    text: 'It always starts with good intentions. Morning sun in the studio, one important task to finish. Just a five-minute break, you promise.',
    caption: 'JUST A 5-MINUTE BREAK, YOU PROMISE',
    subcaption: 'Morning light in the studio · One important task to finish'
  },
  {
    id: 'ghibli_scene2',
    chapter: 'CHAPTER 2 · THE GLOWING ABYSS',
    text: 'You glance into the glowing pocket mirror. One fleeting shimmer pulls into another. Endless, captivating, and whispering that you still have time.',
    caption: 'ONE FLEETING SHIMMER PULLS INTO ANOTHER',
    subcaption: 'Endless, captivating... whispering that you still have time'
  },
  {
    id: 'ghibli_scene3',
    chapter: 'CHAPTER 3 · SEASONS RUSH BY',
    text: 'You blink, and the morning is gone. Long amber shadows stretch across the floor. Autumn leaves sweep past your untouched desk.',
    caption: 'YOU BLINK... AND THE DAY IS GONE',
    subcaption: 'Long amber shadows stretch · Autumn leaves sweep past'
  },
  {
    id: 'ghibli_scene4',
    chapter: 'CHAPTER 4 · TWILIGHT FALLS',
    text: 'Golden hour plunges into twilight. Winter chill touches the sill. An entire day swallowed whole by five minutes of mindless glow.',
    caption: 'AN ENTIRE DAY SWALLOWED WHOLE',
    subcaption: 'Twilight falls · Winter chill · The desk sits untouched'
  },
  {
    id: 'ghibli_scene5',
    chapter: 'CHAPTER 5 · THE AWAKENING',
    text: 'Night arrives. The glowing mirror never had an ending. Do not let the scroll steal your day—hit subscribe for more stories worth your time.',
    caption: "DON'T LET THE SCROLL STEAL YOUR DAY",
    subcaption: '✦ Hit Subscribe for more stories worth your time ✦'
  }
];

async function main() {
  console.log('🌸 Step 1: Synthesizing Ghibli voiceover narration with Daniel...');
  const tempDir = path.join(ROOT, 'temp_render/ghibli');
  fs.mkdirSync(tempDir, { recursive: true });

  let sceneDurations = [10.0, 10.0, 10.0, 10.0, 10.0]; // Fixed 10s per scene = 50s total!
  let audioFiles = [];

  for (let i = 0; i < SCENES_CONFIG.length; i++) {
    const sc = SCENES_CONFIG[i];
    const aiffPath = path.join(tempDir, `${sc.id}.aiff`);
    const wavPath = path.join(tempDir, `${sc.id}.wav`);
    const paddedWav = path.join(tempDir, `${sc.id}_padded.wav`);

    execSync(`say -v Daniel -o "${aiffPath}" "${sc.text}"`);
    execSync(`ffmpeg -y -i "${aiffPath}" -ar 44100 -ac 1 "${wavPath}" 2>/dev/null`);

    // Pad or trim each scene audio cleanly to exactly 10.0 seconds
    execSync(`ffmpeg -y -i "${wavPath}" -af "apad=whole_dur=10" -t 10 "${paddedWav}" 2>/dev/null`);
    audioFiles.push(paddedWav);
    console.log(`  - Scene ${i + 1} locked to exactly 10.00s`);
  }

  const totalDuration = 50.0;
  const totalFrames = totalDuration * FPS; // 1500 frames
  console.log(`🎬 Total Video Duration: ${totalDuration}s (${totalFrames} frames)`);

  // Step 2: Combine narration audio & background music
  console.log('🎵 Step 2: Mixing Ghibli master soundtrack (narration + 6% bgm-morning.mp3)...');
  const concatList = path.join(tempDir, 'narration_list.txt');
  fs.writeFileSync(concatList, audioFiles.map(f => `file '${f}'`).join('\n'));
  const narrationFullWav = path.join(tempDir, 'narration_full.wav');
  execSync(`ffmpeg -y -f concat -safe 0 -i "${concatList}" -c copy "${narrationFullWav}" 2>/dev/null`);

  const masterAudio = path.join(tempDir, 'master_audio.wav');
  execSync(`ffmpeg -y -i "${narrationFullWav}" -stream_loop -1 -i "${BGM_PATH}" -filter_complex "[1:a]volume=0.06,afade=t=out:st=47:d=3[bgm];[0:a][bgm]amix=inputs=2:duration=first:dropout_transition=2[aout]" -map "[aout]" -t ${totalDuration} "${masterAudio}" 2>/dev/null`);

  // Step 3: Setup video pipeline with FFmpeg
  console.log('🎨 Step 3: Setting up Ghibli visual animation pipeline (9:16 vertical, 720x1280)...');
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

  console.log('🎥 Step 4: Rendering Ghibli hand-painted watercolor frames...');
  for (let frame = 0; frame < totalFrames; frame++) {
    const sceneIndex = Math.min(Math.floor(frame / (FPS * 10)), 4);
    const scene = SCENES_CONFIG[sceneIndex];
    const localFrame = frame % (FPS * 10);
    const sceneProgress = localFrame / (FPS * 10);
    const globalProgress = frame / totalFrames;

    renderGhibliFrame(ctx, sceneIndex, scene, localFrame, sceneProgress, globalProgress, frame);

    const buffer = canvas.data();
    const canContinue = ffmpeg.stdin.write(buffer);
    if (!canContinue) {
      await new Promise(resolve => ffmpeg.stdin.once('drain', resolve));
    }

    if (frame % 100 === 0 || frame === totalFrames - 1) {
      const pct = ((frame / totalFrames) * 100).toFixed(1);
      process.stdout.write(`\r  Ghibli rendering progress: ${pct}% (frame ${frame}/${totalFrames})`);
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

  console.log(`\n✅ GHIBLI SHORT VIDEO GENERATION COMPLETE!`);
  console.log(`📁 File output path: ${OUTPUT_FILE}`);
  const stats = fs.statSync(OUTPUT_FILE);
  console.log(`📊 Size: ${(stats.size / (1024 * 1024)).toFixed(2)} MB`);
}

// ==========================================
// GHIBLI DRAWING ENGINE (A8 Style)
// ==========================================

function renderGhibliFrame(ctx, sceneIndex, scene, localFrame, p, gp, frame) {
  const t = localFrame / FPS;

  // 1. SKY & HILLS THROUGH ARCH WINDOW (Background Layer)
  drawWindowSky(ctx, sceneIndex, p, t);

  // 2. STUDIO INTERIOR ARCHITECTURE (Room Layer)
  drawStudioInterior(ctx, sceneIndex, p, t);

  // 3. ANIME CREATOR CHARACTER "RIN" (Character Layer)
  drawGhibliCharacter(ctx, sceneIndex, p, t);

  // 4. DESK, PROPS & ENVIRONMENT DYNAMICS (Foreground Layer)
  drawDeskAndProps(ctx, sceneIndex, p, t);

  // 5. LIGHTING OVERLAYS (Atmosphere Layer)
  drawLightingAtmosphere(ctx, sceneIndex, p);

  // 6. CINEMATIC TITLE & BURNOUT SUBTITLES (UI Layer)
  drawCinematicCaptions(ctx, sceneIndex, scene, p);
}

function drawWindowSky(ctx, sceneIndex, p, t) {
  ctx.save();
  // Arched window clipping region: x: 80, y: 160, w: 560, h: 580
  ctx.beginPath();
  ctx.moveTo(80, 420);
  ctx.arc(360, 420, 280, Math.PI, 0); // Window top arch
  ctx.lineTo(640, 740);
  ctx.lineTo(80, 740);
  ctx.closePath();
  ctx.clip();

  // Sky gradient based on time of day
  const skyGrad = ctx.createLinearGradient(0, 160, 0, 740);

  if (sceneIndex === 0) { // Morning
    skyGrad.addColorStop(0, '#5FA8D3');
    skyGrad.addColorStop(0.6, '#BEE9E8');
    skyGrad.addColorStop(1, '#EBF4F6');
  } else if (sceneIndex === 1) { // Midday Bright
    skyGrad.addColorStop(0, '#4392F1');
    skyGrad.addColorStop(0.7, '#A5D8FF');
    skyGrad.addColorStop(1, '#D9E8F5');
  } else if (sceneIndex === 2) { // Golden Hour Sunset
    skyGrad.addColorStop(0, '#3D2C4D');
    skyGrad.addColorStop(0.35, '#C84B31');
    skyGrad.addColorStop(0.7, '#E28D38');
    skyGrad.addColorStop(1, '#FFDE59');
  } else if (sceneIndex === 3) { // Twilight to Dusk
    skyGrad.addColorStop(0, '#101B30');
    skyGrad.addColorStop(0.5, '#2D2353');
    skyGrad.addColorStop(0.85, '#683B5E');
    skyGrad.addColorStop(1, '#B05E58');
  } else { // Midnight Starry Sky
    skyGrad.addColorStop(0, '#050B14');
    skyGrad.addColorStop(0.6, '#0B1A30');
    skyGrad.addColorStop(1, '#1A2E40');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(80, 160, 560, 580);

  // Stars & Moon for Night Scene
  if (sceneIndex >= 3) {
    const starAlpha = sceneIndex === 3 ? p : 1.0;
    ctx.fillStyle = `rgba(255, 255, 255, ${starAlpha * 0.9})`;
    const stars = [
      [140, 240], [210, 210], [280, 260], [330, 200], [420, 230],
      [480, 270], [530, 210], [180, 310], [380, 320], [460, 340]
    ];
    for (const [sx, sy] of stars) {
      const twinkle = 0.7 + Math.sin(t * 4 + sx) * 0.3;
      ctx.beginPath();
      ctx.arc(sx, sy, 2 * twinkle, 0, Math.PI * 2);
      ctx.fill();
    }

    if (sceneIndex === 4) {
      // Golden Crescent Moon
      ctx.save();
      ctx.fillStyle = '#FFEAA7';
      ctx.beginPath();
      ctx.arc(500, 260, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0B1A30'; // Shadow cutout for crescent
      ctx.beginPath();
      ctx.arc(490, 255, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Sun (for morning/sunset)
  if (sceneIndex <= 2) {
    const sunY = sceneIndex === 0 ? 340 : sceneIndex === 1 ? 260 : 450 + p * 120;
    const sunColor = sceneIndex === 2 ? '#FF7B25' : '#FFF3B0';
    ctx.save();
    ctx.fillStyle = sunColor;
    ctx.beginPath();
    ctx.arc(280, sunY, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Rolling Grass Hills (Ghibli watercolor layering)
  const hillColorBack = sceneIndex === 2 ? '#873E23' : sceneIndex >= 3 ? '#162521' : '#4E8752';
  const hillColorFront = sceneIndex === 2 ? '#5A2A18' : sceneIndex >= 3 ? '#0D1714' : '#2D6A4F';

  // Back Hill
  ctx.fillStyle = hillColorBack;
  ctx.beginPath();
  ctx.moveTo(80, 580);
  ctx.quadraticCurveTo(280, 500, 640, 560);
  ctx.lineTo(640, 740);
  ctx.lineTo(80, 740);
  ctx.fill();

  // Front Hill
  ctx.fillStyle = hillColorFront;
  ctx.beginPath();
  ctx.moveTo(80, 650);
  ctx.quadraticCurveTo(420, 560, 640, 670);
  ctx.lineTo(640, 740);
  ctx.lineTo(80, 740);
  ctx.fill();

  // Weather particles outside (Summer wind / Autumn leaves / Winter snow)
  if (sceneIndex === 2) { // Autumn Leaves
    ctx.fillStyle = '#D9531E';
    for (let l = 0; l < 8; l++) {
      const lx = 620 - ((t * 140 + l * 75) % 560);
      const ly = 320 + Math.sin(t * 6 + l) * 90 + l * 30;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 8, 4, Math.sin(t * 8 + l), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sceneIndex === 3) { // Winter Snow
    ctx.fillStyle = '#FFFFFF';
    for (let s = 0; s < 18; s++) {
      const sx = 100 + (s * 35 + Math.sin(t * 3 + s) * 20) % 520;
      const sy = (t * 80 + s * 40) % 500 + 200;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawStudioInterior(ctx, sceneIndex, p, t) {
  // Walls (Warm rustic plaster)
  const wallColor = sceneIndex === 2 ? '#4A3228' : sceneIndex >= 3 ? '#1A1822' : '#E8DCB8';
  ctx.fillStyle = wallColor;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Re-draw arched window frame on top of wall
  ctx.save();
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#382215'; // Dark oak timber window frame
  ctx.beginPath();
  ctx.moveTo(80, 420);
  ctx.arc(360, 420, 280, Math.PI, 0);
  ctx.lineTo(640, 740);
  ctx.lineTo(80, 740);
  ctx.closePath();
  ctx.stroke();

  // Window Panes divider
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(360, 140); ctx.lineTo(360, 740); // Vertical center divider
  ctx.moveTo(80, 440); ctx.lineTo(640, 440);  // Horizontal crossbeam
  ctx.stroke();
  ctx.restore();

  // White fluttering linen curtains on window sides
  const curtainWave = Math.sin(t * 4) * 8;
  ctx.save();
  ctx.fillStyle = sceneIndex >= 3 ? 'rgba(160, 170, 190, 0.4)' : 'rgba(255, 255, 255, 0.75)';
  // Left Curtain
  ctx.beginPath();
  ctx.moveTo(80, 160);
  ctx.quadraticCurveTo(120 + curtainWave, 420, 95 + curtainWave, 720);
  ctx.lineTo(60, 720);
  ctx.lineTo(60, 160);
  ctx.fill();
  // Right Curtain
  ctx.beginPath();
  ctx.moveTo(640, 160);
  ctx.quadraticCurveTo(600 - curtainWave, 420, 625 - curtainWave, 720);
  ctx.lineTo(660, 720);
  ctx.lineTo(660, 160);
  ctx.fill();
  ctx.restore();

  // Studio Wooden Floorboards
  const floorColor = sceneIndex === 2 ? '#2E1911' : sceneIndex >= 3 ? '#0F0D14' : '#6A4A32';
  ctx.fillStyle = floorColor;
  ctx.fillRect(0, 880, WIDTH, 400);

  // Floorboard perspective seams
  ctx.strokeStyle = 'rgba(20, 10, 5, 0.4)';
  ctx.lineWidth = 3;
  for (let fx = -200; fx < WIDTH + 200; fx += 140) {
    ctx.beginPath();
    ctx.moveTo(fx, 880);
    ctx.lineTo(fx * 1.5 - 180, HEIGHT);
    ctx.stroke();
  }
}

function drawGhibliCharacter(ctx, sceneIndex, p, t) {
  // Rin: Seated on stool behind desk, facing slightly left
  const rx = 360;
  const ry = 720;
  const breathe = Math.sin(t * 3) * 2;

  ctx.save();

  // 1. Torso & Blouse (Cream linen)
  ctx.fillStyle = sceneIndex >= 3 ? '#7D8491' : '#F4F1DE';
  ctx.strokeStyle = '#2B2D42';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(rx - 38, ry + 35);
  ctx.lineTo(rx + 38, ry + 35);
  ctx.lineTo(rx + 45, ry + 160);
  ctx.lineTo(rx - 45, ry + 160);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 2. Forest Green Artisan Apron
  ctx.fillStyle = sceneIndex >= 3 ? '#1D3528' : '#2D6A4F';
  ctx.beginPath();
  ctx.moveTo(rx - 28, ry + 40);
  ctx.lineTo(rx + 28, ry + 40);
  ctx.lineTo(rx + 35, ry + 160);
  ctx.lineTo(rx - 35, ry + 160);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Leather Apron Straps & Brass Buckles
  ctx.fillStyle = '#8B5A2B';
  ctx.fillRect(rx - 25, ry + 38, 8, 120);
  ctx.fillRect(rx + 17, ry + 38, 8, 120);
  ctx.fillStyle = '#E9C46A'; // Brass Buckles
  ctx.fillRect(rx - 27, ry + 70, 12, 10);
  ctx.fillRect(rx + 15, ry + 70, 12, 10);

  // 3. Head & Face (Pale ivory Ghibli anime style)
  const headY = ry - 20 + breathe;
  ctx.fillStyle = '#FDF0D5';
  ctx.strokeStyle = '#2B2D42';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(rx, headY, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Subtle clean cheek blush
  ctx.fillStyle = 'rgba(231, 111, 81, 0.25)';
  ctx.beginPath();
  ctx.arc(rx - 26, headY + 12, 8, 0, Math.PI * 2);
  ctx.arc(rx + 26, headY + 12, 8, 0, Math.PI * 2);
  ctx.fill();

  // Eyes & Expression
  ctx.fillStyle = '#1D1E2C';
  if (sceneIndex === 3) { // Shocked realization in twilight
    // Wide open shocked anime eyes
    ctx.beginPath();
    ctx.arc(rx - 16, headY + 2, 7, 0, Math.PI * 2);
    ctx.arc(rx + 16, headY + 2, 7, 0, Math.PI * 2);
    ctx.fill();
    // Tiny white reflection dot
    ctx.fillStyle = '#FFF';
    ctx.beginPath();
    ctx.arc(rx - 14, headY, 2.5, 0, Math.PI * 2);
    ctx.arc(rx + 18, headY, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Open shocked small mouth
    ctx.strokeStyle = '#2B2D42';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(rx, headY + 22, 6, 0, Math.PI * 2);
    ctx.stroke();
  } else if (sceneIndex === 4) { // Night resolve
    // Determined, calm eyes
    ctx.beginPath();
    ctx.arc(rx - 16, headY + 4, 5, 0, Math.PI * 2);
    ctx.arc(rx + 16, headY + 4, 5, 0, Math.PI * 2);
    ctx.fill();
    // Gentle determined closed smile
    ctx.strokeStyle = '#2B2D42';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(rx, headY + 16, 12, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else { // Focused on mirror
    // Cast downwards looking at the glowing mirror
    ctx.beginPath();
    ctx.ellipse(rx - 16, headY + 6, 6, 4, 0.2, 0, Math.PI * 2);
    ctx.ellipse(rx + 16, headY + 6, 6, 4, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Soft neutral mouth
    ctx.strokeStyle = '#2B2D42';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(rx - 8, headY + 20);
    ctx.lineTo(rx + 8, headY + 20);
    ctx.stroke();
  }

  // 4. Dark Chestnut-Brown Hair (Ghibli Bob with fluttering bangs)
  const hairSway = Math.sin(t * 3.5) * 4;
  ctx.fillStyle = '#3E2723';
  ctx.strokeStyle = '#1B0000';
  ctx.lineWidth = 3;
  // Hair back / sides
  ctx.beginPath();
  ctx.arc(rx, headY - 10, 48, Math.PI * 0.8, Math.PI * 2.2);
  ctx.lineTo(rx + 48 + hairSway, headY + 40);
  ctx.lineTo(rx + 28, headY + 30);
  ctx.lineTo(rx, headY - 8);
  ctx.lineTo(rx - 28, headY + 30);
  ctx.lineTo(rx - 48 + hairSway, headY + 40);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Front bangs
  ctx.beginPath();
  ctx.moveTo(rx - 40, headY - 18);
  ctx.quadraticCurveTo(rx - 15, headY - 2, rx - 10, headY + 8);
  ctx.quadraticCurveTo(rx, headY - 8, rx + 10, headY + 8);
  ctx.quadraticCurveTo(rx + 25, headY - 2, rx + 40, headY - 18);
  ctx.quadraticCurveTo(rx, headY - 55, rx - 40, headY - 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 5. Arms & Hands holding the Mirror vs Quill
  ctx.strokeStyle = '#2B2D42';
  ctx.lineWidth = 5;
  ctx.fillStyle = '#FDF0D5';

  if (sceneIndex <= 3) {
    // Both hands cradling the glowing pocket mirror in front of chest
    ctx.beginPath();
    // Left arm
    ctx.moveTo(rx - 38, ry + 50);
    ctx.lineTo(rx - 55, ry + 120);
    ctx.lineTo(rx - 15, ry + 115);
    // Right arm
    ctx.moveTo(rx + 38, ry + 50);
    ctx.lineTo(rx + 55, ry + 120);
    ctx.lineTo(rx + 15, ry + 115);
    ctx.stroke();

    // Hands
    ctx.beginPath();
    ctx.arc(rx - 14, ry + 115, 10, 0, Math.PI * 2);
    ctx.arc(rx + 14, ry + 115, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // GLOWING BRASS POCKET MIRROR
    ctx.save();
    ctx.fillStyle = '#C68B59'; // Brass casing
    ctx.fillRect(rx - 22, ry + 95, 44, 40);
    ctx.strokeRect(rx - 22, ry + 95, 44, 40);

    // Cyan glowing mirror glass
    const pulse = 0.85 + Math.sin(t * 8) * 0.15;
    ctx.fillStyle = `rgba(0, 245, 212, ${pulse})`;
    ctx.fillRect(rx - 18, ry + 99, 36, 32);

    // Radiating cyan reflection light onto face
    const radGlow = ctx.createRadialGradient(rx, ry + 110, 5, rx, headY + 15, 80);
    radGlow.addColorStop(0, `rgba(0, 245, 212, ${0.45 * pulse})`);
    radGlow.addColorStop(1, 'rgba(0, 245, 212, 0)');
    ctx.fillStyle = radGlow;
    ctx.beginPath();
    ctx.arc(rx, headY + 10, 80, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // Scene 5: Mirror closed on desk, right hand holds ink quill ready to write
    ctx.beginPath();
    ctx.moveTo(rx + 38, ry + 50);
    ctx.lineTo(rx + 65, ry + 110);
    ctx.lineTo(rx + 40, ry + 140);
    ctx.stroke();
    // Hand
    ctx.beginPath();
    ctx.arc(rx + 40, ry + 140, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Wooden Quill
    ctx.strokeStyle = '#D4A373';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rx + 40, ry + 140);
    ctx.lineTo(rx + 55, ry + 85);
    ctx.stroke();
    // Feather plume
    ctx.fillStyle = '#FFF';
    ctx.beginPath();
    ctx.ellipse(rx + 60, ry + 80, 14, 6, 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawDeskAndProps(ctx, sceneIndex, p, t) {
  // Rustic Slanted Oak Drafting Desk in Foreground
  const deskY = 820;
  ctx.save();

  // Desk top surface
  const deskColor = sceneIndex === 2 ? '#482D1D' : sceneIndex >= 3 ? '#1E1714' : '#8B5A2B';
  ctx.fillStyle = deskColor;
  ctx.beginPath();
  ctx.moveTo(40, deskY);
  ctx.lineTo(WIDTH - 40, deskY);
  ctx.lineTo(WIDTH, deskY + 240);
  ctx.lineTo(0, deskY + 240);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#2B170B';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Blank Architect Blueprint Parchment on Desk
  ctx.save();
  ctx.translate(220, 840);
  ctx.rotate(-0.06);
  ctx.fillStyle = '#FAF0CA';
  ctx.strokeStyle = '#3D2B1F';
  ctx.lineWidth = 2.5;
  ctx.fillRect(0, 0, 280, 150);
  ctx.strokeRect(0, 0, 280, 150);

  // Subtle blueprint grid lines
  ctx.strokeStyle = 'rgba(67, 146, 241, 0.25)';
  ctx.lineWidth = 1;
  for (let gx = 15; gx < 280; gx += 20) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, 150); ctx.stroke();
  }
  for (let gy = 15; gy < 150; gy += 20) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(280, gy); ctx.stroke();
  }

  // In Scene 2 & 3: Autumn leaves landing on the empty parchment
  if (sceneIndex >= 2) {
    ctx.fillStyle = '#C84B31';
    ctx.beginPath();
    ctx.ellipse(50, 45, 12, 6, 0.4, 0, Math.PI * 2);
    ctx.ellipse(190, 85, 10, 5, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Antique Brass Ink Pot (Top Right of desk)
  ctx.fillStyle = '#B08968';
  ctx.strokeStyle = '#4A3525';
  ctx.lineWidth = 3;
  ctx.fillRect(540, 835, 45, 50);
  ctx.strokeRect(540, 835, 45, 50);
  ctx.fillStyle = '#1D1E2C'; // Black Ink
  ctx.beginPath();
  ctx.arc(562, 835, 12, 0, Math.PI * 2);
  ctx.fill();

  // Brass Oil Lantern (Top Left of desk)
  const lampX = 100;
  const lampY = 820;
  ctx.fillStyle = '#D4A373';
  ctx.strokeStyle = '#382215';
  ctx.lineWidth = 3;
  // Lamp base
  ctx.beginPath();
  ctx.arc(lampX, lampY + 45, 28, 0, Math.PI);
  ctx.fill();
  ctx.stroke();
  // Glass chamber
  ctx.fillStyle = 'rgba(255, 230, 109, 0.3)';
  ctx.strokeRect(lampX - 18, lampY - 20, 36, 60);
  ctx.fillRect(lampX - 18, lampY - 20, 36, 60);

  // Lantern Flame (flickers in evening/night)
  const flameLit = sceneIndex >= 3 ? 1.0 : 0.4;
  const flameFlicker = Math.sin(t * 12) * 3;
  ctx.fillStyle = `rgba(255, 183, 3, ${flameLit})`;
  ctx.beginPath();
  ctx.ellipse(lampX, lampY + 10 + flameFlicker, 7, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  if (sceneIndex === 4) { // Closed pocket mirror resting on desk in scene 5
    ctx.fillStyle = '#C68B59';
    ctx.strokeStyle = '#382215';
    ctx.lineWidth = 2.5;
    ctx.fillRect(490, 885, 36, 28);
    ctx.strokeRect(490, 885, 36, 28);
    // Brass latch
    ctx.fillStyle = '#E9C46A';
    ctx.fillRect(504, 882, 8, 5);
  }

  ctx.restore();
}

function drawLightingAtmosphere(ctx, sceneIndex, p) {
  ctx.save();

  if (sceneIndex === 0) { // Golden morning light rays
    const morningRays = ctx.createLinearGradient(0, 160, 600, 900);
    morningRays.addColorStop(0, 'rgba(255, 243, 176, 0.28)');
    morningRays.addColorStop(0.6, 'rgba(255, 243, 176, 0.08)');
    morningRays.addColorStop(1, 'rgba(255, 243, 176, 0)');
    ctx.fillStyle = morningRays;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  } else if (sceneIndex === 2) { // Golden Hour Warm Wash
    const sunsetGaze = ctx.createLinearGradient(0, 200, 0, HEIGHT);
    sunsetGaze.addColorStop(0, 'rgba(226, 141, 56, 0.25)');
    sunsetGaze.addColorStop(0.7, 'rgba(200, 75, 49, 0.35)');
    sunsetGaze.addColorStop(1, 'rgba(61, 44, 77, 0.55)');
    ctx.fillStyle = sunsetGaze;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  } else if (sceneIndex >= 3) { // Nighttime Indigo Shadow with Lantern Glow
    const nightVignette = ctx.createRadialGradient(100, 820, 20, WIDTH / 2, HEIGHT / 2, 800);
    nightVignette.addColorStop(0, 'rgba(255, 183, 3, 0.25)'); // Lantern glow
    nightVignette.addColorStop(0.4, 'rgba(11, 26, 48, 0.55)');
    nightVignette.addColorStop(1, 'rgba(5, 11, 20, 0.85)');
    ctx.fillStyle = nightVignette;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  ctx.restore();
}

function drawCinematicCaptions(ctx, sceneIndex, scene, p) {
  ctx.save();

  // 1. Top Chapter Pill (Ghibli Antique Style)
  ctx.fillStyle = 'rgba(20, 15, 10, 0.85)';
  ctx.beginPath();
  ctx.roundRect(60, 100, WIDTH - 120, 50, 25);
  ctx.fill();
  ctx.strokeStyle = '#E9C46A';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.font = '22px ArchivoBlack';
  ctx.fillStyle = '#FFEAA7';
  ctx.textAlign = 'center';
  ctx.fillText(scene.chapter, WIDTH / 2, 134);

  // 2. Main Narrative Subtitles Banner in Lower-Thirds
  const bannerY = 1010;
  ctx.fillStyle = 'rgba(15, 12, 10, 0.9)';
  ctx.beginPath();
  ctx.roundRect(40, bannerY, WIDTH - 80, 110, 22);
  ctx.fill();
  ctx.strokeStyle = sceneIndex === 4 ? '#00F0FF' : '#E9C46A';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Main Caption text
  ctx.font = '26px ArchivoBlack';
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = '#000000';
  ctx.shadowBlur = 8;
  ctx.fillText(scene.caption, WIDTH / 2, bannerY + 45);

  // Subcaption
  ctx.font = '22px Caveat';
  ctx.fillStyle = sceneIndex === 4 ? '#FFDE59' : '#00F0FF';
  ctx.fillText(scene.subcaption, WIDTH / 2, bannerY + 85);

  // 3. Special CTA Badge in Scene 5 (Hit Subscribe)
  if (sceneIndex === 4) {
    ctx.fillStyle = '#E63946';
    ctx.beginPath();
    ctx.roundRect(WIDTH / 2 - 130, bannerY + 125, 260, 40, 20);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = '18px ArchivoBlack';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('▶ SUBSCRIBE', WIDTH / 2, bannerY + 151);
  }

  ctx.restore();
}

main().catch(err => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
