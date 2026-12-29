#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execSync } from 'node:child_process';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';

const ROOT = process.cwd();
const SKILL_DIR = path.join(ROOT, '.agents/skills/directing-stickman-videos');
const FONT_DIR = path.join(SKILL_DIR, 'assets/fonts');
const AUDIO_DIR = path.join(SKILL_DIR, 'assets/b-audio-library/audio');
const BGM_PATH = path.join(AUDIO_DIR, 'music/bgm-scheming-weasel-faster.mp3');
const OUTPUT_FILE = path.join(ROOT, 'output/shortcut_film_9_16.mp4');

// Register Fonts
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'ArchivoBlack.ttf'), 'ArchivoBlack');
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'Caveat.ttf'), 'Caveat');

const WIDTH = 720;
const HEIGHT = 1280;
const FPS = 30;

const SCENES_CONFIG = [
  {
    id: 'scene1',
    title: 'THE DAILY CHORE',
    text: 'Meet Grunt. Every morning begins with the exact same exhausting chore.',
    caption: 'MEET GRUNT. THE DAILY CHORE.',
    subcaption: 'Dragging heavy boulders every single day'
  },
  {
    id: 'scene2',
    title: 'THE "GENIUS" SHORTCUT',
    text: 'Why waste five minutes of effort, when you can spend six hours building a shortcut?',
    caption: 'WHY DO 5 MINUTES OF WORK...',
    subcaption: 'When you can spend 6 hours on a shortcut?'
  },
  {
    id: 'scene3',
    title: '6 HOURS OF LABOR LATER',
    text: 'Behold, the Automated Boulder Mover 3000. Pure prehistoric innovation.',
    caption: 'THE BOULDER MOVER 3000',
    subcaption: 'Pure prehistoric over-engineering'
  },
  {
    id: 'scene4',
    title: 'IT ACTUALLY WORKS?!',
    text: 'One pull of the lever, and look at that! The rock moves itself! Pure genius.',
    caption: 'LOOK AT THAT! IT WORKS!',
    subcaption: 'One pull of the lever and rocks move'
  },
  {
    id: 'scene5',
    title: 'THE MAINTENANCE NIGHTMARE',
    text: 'Except, cog three jams. The vine snaps. The axle overheats. And now you are fixing bolts every four seconds.',
    caption: 'ENDLESS MAINTENANCE CHAOS!',
    subcaption: 'Cogs jam, vines snap, axles overheat'
  },
  {
    id: 'scene6',
    title: 'THE IRONIC PAYOFF',
    text: 'Ten hours later, the machine breaks down, and the chores are still waiting. Remember: shortcuts are just long-cuts in disguise.',
    caption: 'SHORTCUT = LONGCUT IN DISGUISE',
    subcaption: '10 hours wasted... chore still not done'
  }
];

async function main() {
  console.log('🚀 Step 1: Synthesizing voiceover narration with Daniel...');
  const tempDir = path.join(ROOT, 'temp_render');
  fs.mkdirSync(tempDir, { recursive: true });

  let sceneDurations = [];
  let audioFiles = [];

  for (let i = 0; i < SCENES_CONFIG.length; i++) {
    const sc = SCENES_CONFIG[i];
    const aiffPath = path.join(tempDir, `${sc.id}.aiff`);
    const wavPath = path.join(tempDir, `${sc.id}.wav`);
    
    // Generate TTS with Daniel
    execSync(`say -v Daniel -o "${aiffPath}" "${sc.text}"`);
    // Convert to 44.1kHz mono WAV
    execSync(`ffmpeg -y -i "${aiffPath}" -ar 44100 -ac 1 "${wavPath}" 2>/dev/null`);
    
    const probe = JSON.parse(execSync(`ffprobe -v error -show_entries format=duration -of json "${wavPath}"`));
    const dur = parseFloat(probe.format.duration);
    // Add small breathing margin (0.3s)
    const paddedDur = dur + 0.3;
    sceneDurations.push(paddedDur);
    audioFiles.push(wavPath);
    console.log(`  - Scene ${i + 1}: ${paddedDur.toFixed(2)}s`);
  }

  const totalDuration = sceneDurations.reduce((a, b) => a + b, 0);
  const totalFrames = Math.round(totalDuration * FPS);
  console.log(`🎬 Total Video Duration: ${totalDuration.toFixed(2)}s (${totalFrames} frames)`);

  // Step 2: Combine narration audio
  console.log('🎵 Step 2: Mixing master soundtrack (narration + 5% background music)...');
  const concatList = path.join(tempDir, 'narration_list.txt');
  fs.writeFileSync(concatList, audioFiles.map(f => `file '${f}'`).join('\n'));
  const narrationFullWav = path.join(tempDir, 'narration_full.wav');
  execSync(`ffmpeg -y -f concat -safe 0 -i "${concatList}" -c copy "${narrationFullWav}" 2>/dev/null`);

  const masterAudio = path.join(tempDir, 'master_audio.wav');
  // Mix narration with BGM at volume 0.05 (5%)
  execSync(`ffmpeg -y -i "${narrationFullWav}" -stream_loop -1 -i "${BGM_PATH}" -filter_complex "[1:a]volume=0.05[bgm];[0:a][bgm]amix=inputs=2:duration=first:dropout_transition=2[aout]" -map "[aout]" -t ${totalDuration} "${masterAudio}" 2>/dev/null`);

  // Step 3: Setup video pipeline with FFmpeg
  console.log('🎨 Step 3: Setting up visual animation pipeline (9:16 vertical)...');
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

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

  ffmpeg.stderr.on('data', () => {}); // Drain ffmpeg logs
  ffmpeg.on('error', (err) => { console.error('FFmpeg error:', err); });

  // Pre-calculate frame bounds for each scene
  let sceneFrameRanges = [];
  let curFrame = 0;
  for (let i = 0; i < sceneDurations.length; i++) {
    const sceneFrames = Math.round(sceneDurations[i] * FPS);
    sceneFrameRanges.push({
      index: i,
      config: SCENES_CONFIG[i],
      startFrame: curFrame,
      endFrame: curFrame + sceneFrames,
      totalFrames: sceneFrames
    });
    curFrame += sceneFrames;
  }

  console.log('🎥 Step 4: Rendering and animating frames...');
  for (let frame = 0; frame < totalFrames; frame++) {
    const scene = sceneFrameRanges.find(s => frame >= s.startFrame && frame < s.endFrame) || sceneFrameRanges[sceneFrameRanges.length - 1];
    const localFrame = frame - scene.startFrame;
    const progress = localFrame / scene.totalFrames;

    renderFrame(ctx, scene, localFrame, progress, frame);

    // Stream raw RGBA buffer directly to FFmpeg stdin
    const buffer = canvas.data();
    const canContinue = ffmpeg.stdin.write(buffer);
    if (!canContinue) {
      await new Promise(resolve => ffmpeg.stdin.once('drain', resolve));
    }

    if (frame % 90 === 0 || frame === totalFrames - 1) {
      const pct = ((frame / totalFrames) * 100).toFixed(1);
      process.stdout.write(`\r  Rendering progress: ${pct}% (frame ${frame}/${totalFrames})`);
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

  console.log(`\n✅ VIDEO GENERATION COMPLETE!`);
  console.log(`📁 File output path: ${OUTPUT_FILE}`);
  const stats = fs.statSync(OUTPUT_FILE);
  console.log(`📊 Size: ${(stats.size / (1024 * 1024)).toFixed(2)} MB`);
}

// ==========================================
// DRAWING ENGINE: Prehistoric Hand-Drawn 2D
// ==========================================

function drawParchmentBackground(ctx, frame) {
  // Base warm earthy parchment
  ctx.fillStyle = '#F5EBD7';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Subtle cave texture lines
  ctx.save();
  ctx.strokeStyle = 'rgba(168, 142, 110, 0.15)';
  ctx.lineWidth = 1;
  for (let i = 0; i < HEIGHT; i += 40) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(WIDTH, i + Math.sin(i + frame * 0.05) * 5);
    ctx.stroke();
  }

  // Cave roof stalactites at top
  ctx.fillStyle = '#423326';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(WIDTH, 0);
  ctx.lineTo(WIDTH, 60);
  ctx.lineTo(600, 45);
  ctx.lineTo(500, 95);
  ctx.lineTo(440, 50);
  ctx.lineTo(340, 110);
  ctx.lineTo(260, 40);
  ctx.lineTo(160, 90);
  ctx.lineTo(80, 40);
  ctx.lineTo(0, 80);
  ctx.closePath();
  ctx.fill();

  // Cave stone ground at bottom
  ctx.fillStyle = '#483726';
  ctx.fillRect(0, 1080, WIDTH, 200);

  // Jagged ground line
  ctx.strokeStyle = '#281E15';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 1080);
  ctx.lineTo(180, 1076);
  ctx.lineTo(360, 1082);
  ctx.lineTo(540, 1075);
  ctx.lineTo(WIDTH, 1080);
  ctx.stroke();
  ctx.restore();
}

function drawStickman(ctx, { x, y, pose = 'idle', t = 0, expression = 'neutral', sweat = false }) {
  ctx.save();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#18120C';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const bob = Math.sin(t * 8) * 3;
  const hy = y - 140 + bob;

  // 1. Torso
  ctx.beginPath();
  ctx.moveTo(x, hy + 38);
  ctx.lineTo(x, hy + 130);
  ctx.stroke();

  // 2. Spotted animal-hide tunic
  ctx.fillStyle = '#C88A4B';
  ctx.beginPath();
  ctx.moveTo(x - 24, hy + 50);
  ctx.lineTo(x + 22, hy + 40);
  ctx.lineTo(x + 30, hy + 120);
  ctx.lineTo(x - 26, hy + 125);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tunic spots
  ctx.fillStyle = '#5A3515';
  ctx.beginPath();
  ctx.arc(x - 8, hy + 68, 4, 0, Math.PI * 2);
  ctx.arc(x + 10, hy + 85, 5, 0, Math.PI * 2);
  ctx.arc(x - 12, hy + 105, 4, 0, Math.PI * 2);
  ctx.fill();

  // 3. Head (white filled round circle)
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x, hy, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 4. Bone in hair
  ctx.save();
  ctx.translate(x, hy - 40);
  ctx.rotate(-0.15 + Math.sin(t * 4) * 0.05);
  ctx.fillStyle = '#FAF5EB';
  ctx.strokeStyle = '#18120C';
  ctx.lineWidth = 3;
  ctx.fillRect(-20, -5, 40, 10);
  ctx.strokeRect(-20, -5, 40, 10);
  // Knobs
  ctx.beginPath();
  ctx.arc(-22, -6, 6, 0, Math.PI * 2);
  ctx.arc(-22, 6, 6, 0, Math.PI * 2);
  ctx.arc(22, -6, 6, 0, Math.PI * 2);
  ctx.arc(22, 6, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 5. Face / Expressions
  ctx.fillStyle = '#18120C';
  ctx.lineWidth = 3;

  if (expression === 'strained') {
    // Slanted eyebrows
    ctx.beginPath();
    ctx.moveTo(x - 22, hy - 14); ctx.lineTo(x - 6, hy - 8);
    ctx.moveTo(x + 6, hy - 8); ctx.lineTo(x + 22, hy - 14);
    ctx.stroke();
    // Squinting eyes
    ctx.beginPath();
    ctx.moveTo(x - 18, hy - 4); ctx.lineTo(x - 8, hy - 4);
    ctx.moveTo(x + 8, hy - 4); ctx.lineTo(x + 18, hy - 4);
    ctx.stroke();
    // Gritted teeth
    ctx.strokeRect(x - 14, hy + 10, 28, 12);
    ctx.beginPath();
    ctx.moveTo(x, hy + 10); ctx.lineTo(x, hy + 22);
    ctx.stroke();
  } else if (expression === 'happy' || expression === 'smug') {
    // Arched happy eyes
    ctx.beginPath();
    ctx.arc(x - 14, hy - 4, 8, Math.PI, 0);
    ctx.arc(x + 14, hy - 4, 8, Math.PI, 0);
    ctx.stroke();
    // Smug smirk
    ctx.beginPath();
    ctx.arc(x, hy + 8, 16, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (expression === 'panic') {
    // Wide open circular eyes
    ctx.fillStyle = '#18120C';
    ctx.beginPath();
    ctx.arc(x - 14, hy - 6, 7, 0, Math.PI * 2);
    ctx.arc(x + 14, hy - 6, 7, 0, Math.PI * 2);
    ctx.fill();
    // Open screaming mouth
    ctx.beginPath();
    ctx.ellipse(x, hy + 16, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  } else { // Deadpan
    // Neutral unblinking dots
    ctx.beginPath();
    ctx.arc(x - 14, hy - 4, 5, 0, Math.PI * 2);
    ctx.arc(x + 14, hy - 4, 5, 0, Math.PI * 2);
    ctx.fill();
    // Straight deadpan flat line
    ctx.beginPath();
    ctx.moveTo(x - 14, hy + 14);
    ctx.lineTo(x + 14, hy + 14);
    ctx.stroke();
  }

  // Sweat drops
  if (sweat) {
    ctx.fillStyle = '#00B4D8';
    ctx.strokeStyle = '#0077B6';
    ctx.lineWidth = 1.5;
    for (let s = 0; s < 3; s++) {
      const sx = x + 38 + s * 12 + Math.sin(t * 10 + s) * 5;
      const sy = hy - 10 + s * 14;
      ctx.beginPath();
      ctx.arc(sx, sy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // 6. Limbs based on pose
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#18120C';

  if (pose === 'pulling') {
    // Leaning forward pulling rope
    ctx.beginPath();
    // Arms holding rope
    ctx.moveTo(x, hy + 60);
    ctx.lineTo(x + 50, hy + 70);
    ctx.lineTo(x + 90, hy + 65);
    ctx.stroke();
    // Legs strained backward
    ctx.beginPath();
    ctx.moveTo(x, hy + 130);
    ctx.lineTo(x - 45, hy + 185);
    ctx.lineTo(x - 65, hy + 240);
    ctx.moveTo(x, hy + 130);
    ctx.lineTo(x + 15, hy + 185);
    ctx.lineTo(x + 25, hy + 240);
    ctx.stroke();
  } else if (pose === 'drawing') {
    // Pointing / drawing on cave wall
    const armWave = Math.sin(t * 12) * 15;
    ctx.beginPath();
    ctx.moveTo(x, hy + 55);
    ctx.lineTo(x - 40, hy + 60 + armWave);
    ctx.lineTo(x - 70, hy + 40 + armWave);
    ctx.stroke();
    // Charcoal stick in hand
    ctx.fillStyle = '#222';
    ctx.fillRect(x - 78, hy + 35 + armWave, 16, 8);

    // Other hand on hip
    ctx.beginPath();
    ctx.moveTo(x, hy + 55);
    ctx.lineTo(x + 35, hy + 75);
    ctx.lineTo(x + 20, hy + 110);
    ctx.stroke();
    // Standing legs
    ctx.beginPath();
    ctx.moveTo(x, hy + 130);
    ctx.lineTo(x - 20, hy + 240);
    ctx.moveTo(x, hy + 130);
    ctx.lineTo(x + 20, hy + 240);
    ctx.stroke();
  } else if (pose === 'hammering') {
    // Swinging mallet up and down
    const hammerAngle = Math.sin(t * 14) * 0.8;
    ctx.save();
    ctx.translate(x + 30, hy + 60);
    ctx.rotate(hammerAngle);
    // Arm
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.lineTo(20, -20);
    ctx.stroke();
    // Wooden Mallet
    ctx.fillStyle = '#8B5A2B';
    ctx.fillRect(15, -45, 20, 50);
    ctx.strokeRect(15, -45, 20, 50);
    ctx.fillStyle = '#4A2E14';
    ctx.fillRect(5, -60, 40, 20);
    ctx.strokeRect(5, -60, 40, 20);
    ctx.restore();

    // Standing legs bouncing
    ctx.beginPath();
    ctx.moveTo(x, hy + 130);
    ctx.lineTo(x - 25, hy + 240);
    ctx.moveTo(x, hy + 130);
    ctx.lineTo(x + 25, hy + 240);
    ctx.stroke();
  } else if (pose === 'smug') {
    // Arms folded across chest
    ctx.beginPath();
    ctx.moveTo(x - 25, hy + 60);
    ctx.lineTo(x + 25, hy + 75);
    ctx.moveTo(x + 25, hy + 60);
    ctx.lineTo(x - 25, hy + 75);
    ctx.stroke();
    // Relaxed confident legs
    ctx.beginPath();
    ctx.moveTo(x, hy + 130);
    ctx.lineTo(x - 20, hy + 240);
    ctx.moveTo(x, hy + 130);
    ctx.lineTo(x + 20, hy + 240);
    ctx.stroke();
  } else if (pose === 'panic') {
    // Frantic running flailing limbs
    const legPhase = Math.sin(t * 24);
    ctx.beginPath();
    // Flailing arms
    ctx.moveTo(x, hy + 50);
    ctx.lineTo(x - 45, hy + 20 + legPhase * 25);
    ctx.moveTo(x, hy + 50);
    ctx.lineTo(x + 45, hy + 20 - legPhase * 25);
    // Running legs
    ctx.moveTo(x, hy + 130);
    ctx.lineTo(x - legPhase * 40, hy + 240);
    ctx.moveTo(x, hy + 130);
    ctx.lineTo(x + legPhase * 40, hy + 240);
    ctx.stroke();
  } else {
    // Simple standing
    ctx.beginPath();
    ctx.moveTo(x, hy + 55);
    ctx.lineTo(x - 30, hy + 120);
    ctx.moveTo(x, hy + 55);
    ctx.lineTo(x + 30, hy + 120);
    ctx.moveTo(x, hy + 130);
    ctx.lineTo(x - 20, hy + 240);
    ctx.moveTo(x, hy + 130);
    ctx.lineTo(x + 20, hy + 240);
    ctx.stroke();
  }

  ctx.restore();
}

function renderFrame(ctx, scene, localFrame, progress, globalFrame) {
  const t = localFrame / FPS;

  // 1. Draw base background
  drawParchmentBackground(ctx, globalFrame);

  // 2. Scene-Specific Staging
  switch (scene.index) {
    case 0: { // Scene 1: The Chore
      // Giant Cracked Boulder
      const boulderX = 460 - Math.min(progress * 80, 50);
      const boulderY = 960;
      ctx.save();
      ctx.fillStyle = '#6E6152';
      ctx.strokeStyle = '#2B231A';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(boulderX, boulderY, 150, 120, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Boulder cracks
      ctx.strokeStyle = '#1F1811';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(boulderX - 40, boulderY - 60);
      ctx.lineTo(boulderX + 10, boulderY);
      ctx.lineTo(boulderX - 20, boulderY + 50);
      ctx.stroke();

      // "CHORE" carving
      ctx.font = '28px ArchivoBlack';
      ctx.fillStyle = '#D4C7B4';
      ctx.fillText('DAILY CHORE', boulderX - 95, boulderY + 10);
      ctx.restore();

      // Rope connecting Grunt to Boulder
      const stickmanX = 220;
      const stickmanY = 840;
      ctx.save();
      ctx.strokeStyle = '#8B5A2B';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(stickmanX + 60, stickmanY - 70);
      ctx.lineTo(boulderX - 110, boulderY);
      ctx.stroke();
      ctx.restore();

      // Grunt straining
      drawStickman(ctx, {
        x: stickmanX,
        y: stickmanY,
        pose: 'pulling',
        t,
        expression: 'strained',
        sweat: true
      });
      break;
    }

    case 1: { // Scene 2: The Idea
      // Cave Wall Blueprint Sketches
      ctx.save();
      ctx.strokeStyle = '#2C2216';
      ctx.lineWidth = 4;
      // Blueprint box
      ctx.strokeRect(60, 260, 360, 380);
      ctx.fillStyle = 'rgba(216, 195, 165, 0.5)';
      ctx.fillRect(60, 260, 360, 380);

      // Sketched gears & levers on wall
      ctx.beginPath();
      ctx.arc(160, 380, 50, 0, Math.PI * 2);
      ctx.arc(280, 440, 40, 0, Math.PI * 2);
      ctx.stroke();
      // Sketched arrow
      ctx.beginPath();
      ctx.moveTo(160, 480);
      ctx.lineTo(260, 560);
      ctx.lineTo(240, 565);
      ctx.stroke();

      ctx.font = '24px Caveat';
      ctx.fillStyle = '#4A3520';
      ctx.fillText('SHORTCUT MACHINE v1.0', 100, 305);
      ctx.restore();

      // Prehistoric Lightbulb over Grunt's head
      const stickmanX = 520;
      const stickmanY = 840;
      ctx.save();
      const bulbGlow = 0.8 + Math.sin(t * 10) * 0.2;
      ctx.fillStyle = `rgba(255, 214, 10, ${bulbGlow})`;
      ctx.beginPath();
      ctx.arc(stickmanX, stickmanY - 260, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#C77700';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Sparks
      for (let a = 0; a < 8; a++) {
        const rad = (a * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(stickmanX + Math.cos(rad) * 40, stickmanY - 260 + Math.sin(rad) * 40);
        ctx.lineTo(stickmanX + Math.cos(rad) * 55, stickmanY - 260 + Math.sin(rad) * 55);
        ctx.stroke();
      }
      ctx.restore();

      drawStickman(ctx, {
        x: stickmanX,
        y: stickmanY,
        pose: 'drawing',
        t,
        expression: 'happy'
      });
      break;
    }

    case 2: { // Scene 3: Building
      // Machine under construction
      ctx.save();
      ctx.strokeStyle = '#5A3D22';
      ctx.lineWidth = 8;
      // Heavy timber frame
      ctx.strokeRect(100, 480, 280, 560);
      ctx.beginPath();
      ctx.moveTo(100, 480); ctx.lineTo(380, 1040);
      ctx.moveTo(380, 480); ctx.lineTo(100, 1040);
      ctx.stroke();

      // Large Wooden Cog
      ctx.fillStyle = '#8B5A2B';
      ctx.beginPath();
      ctx.arc(240, 720, 80, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Dust particles from hammering
      ctx.save();
      ctx.fillStyle = 'rgba(160, 130, 95, 0.6)';
      for (let p = 0; p < 8; p++) {
        const px = 360 + Math.sin(t * 14 + p) * 60;
        const py = 680 + Math.cos(t * 12 + p) * 40;
        ctx.beginPath();
        ctx.arc(px, py, 6 + p, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      drawStickman(ctx, {
        x: 480,
        y: 840,
        pose: 'hammering',
        t,
        expression: 'strained',
        sweat: true
      });
      break;
    }

    case 3: { // Scene 4: It Works!
      // Rotating Cog 1
      ctx.save();
      ctx.translate(220, 680);
      ctx.rotate(t * 3);
      ctx.fillStyle = '#9C6634';
      ctx.strokeStyle = '#3D2510';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, 75, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Cog teeth
      for (let a = 0; a < 8; a++) {
        ctx.save();
        ctx.rotate((a * Math.PI) / 4);
        ctx.fillRect(70, -12, 24, 24);
        ctx.strokeRect(70, -12, 24, 24);
        ctx.restore();
      }
      ctx.restore();

      // Rotating Cog 2 (counter-rotating)
      ctx.save();
      ctx.translate(365, 780);
      ctx.rotate(-t * 3);
      ctx.fillStyle = '#7A4F27';
      ctx.strokeStyle = '#3D2510';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let a = 0; a < 6; a++) {
        ctx.save();
        ctx.rotate((a * Math.PI) / 3);
        ctx.fillRect(55, -10, 20, 20);
        ctx.strokeRect(55, -10, 20, 20);
        ctx.restore();
      }
      ctx.restore();

      // Rock rolling effortlessly along ramp
      const rockX = 140 + Math.min(progress * 300, 280);
      const rockY = 560 + progress * 80;
      ctx.fillStyle = '#6E6152';
      ctx.strokeStyle = '#2B231A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(rockX, rockY, 35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Grunt smugly standing by
      drawStickman(ctx, {
        x: 550,
        y: 840,
        pose: 'smug',
        t,
        expression: 'smug'
      });
      break;
    }

    case 4: { // Scene 5: Maintenance Chaos
      // Shaking, Jammed Gears with Smoke
      const shakeX = Math.sin(t * 30) * 12;
      const shakeY = Math.cos(t * 28) * 8;
      ctx.save();
      ctx.translate(260 + shakeX, 680 + shakeY);
      ctx.fillStyle = '#D64027'; // Glowing red from friction
      ctx.strokeStyle = '#5A1208';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, 80, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Billowing Dark Smoke Puffs
      ctx.save();
      for (let s = 0; s < 6; s++) {
        const sy = 620 - (t * 80 + s * 45) % 250;
        const sx = 260 + Math.sin(t * 6 + s) * 50;
        ctx.fillStyle = 'rgba(70, 60, 50, 0.7)';
        ctx.beginPath();
        ctx.arc(sx, sy, 25 + s * 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Broken Snapped Vine flapping
      ctx.save();
      ctx.strokeStyle = '#2D6A2E';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(100, 480);
      ctx.quadraticCurveTo(180 + Math.sin(t * 20) * 40, 540, 220, 640);
      ctx.stroke();
      ctx.restore();

      // Grunt running frantically across screen
      const runX = 360 + Math.sin(t * 6) * 160;
      drawStickman(ctx, {
        x: runX,
        y: 840,
        pose: 'panic',
        t,
        expression: 'panic',
        sweat: true
      });
      break;
    }

    case 5: { // Scene 6: The Payoff
      // Collapsed pile of splintered smoking rubble
      ctx.save();
      ctx.fillStyle = '#3A2E20';
      ctx.strokeStyle = '#1A140E';
      ctx.lineWidth = 5;
      // Broken beams
      ctx.beginPath();
      ctx.moveTo(100, 1040); ctx.lineTo(260, 960); ctx.lineTo(280, 980); ctx.lineTo(120, 1060);
      ctx.moveTo(220, 1050); ctx.lineTo(340, 930); ctx.lineTo(355, 945); ctx.lineTo(235, 1065);
      ctx.fill(); ctx.stroke();

      // Huge towering pile of chore boulders (twice as big!)
      ctx.fillStyle = '#6E6152';
      ctx.beginPath();
      ctx.arc(180, 1020, 70, 0, Math.PI * 2);
      ctx.arc(280, 1000, 85, 0, Math.PI * 2);
      ctx.arc(220, 910, 65, 0, Math.PI * 2);
      ctx.arc(310, 890, 60, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Faint residual smoke
      ctx.fillStyle = 'rgba(90, 80, 70, 0.4)';
      ctx.beginPath();
      ctx.arc(250, 840 - ((t * 20) % 80), 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Grunt standing deadpan, looking straight at viewer
      const gruntX = 520;
      const gruntY = 840;
      drawStickman(ctx, {
        x: gruntX,
        y: gruntY,
        pose: 'idle',
        t,
        expression: 'deadpan',
        sweat: false
      });

      // Comical splinter dropping from his head and bouncing
      const dropTime = Math.min(progress * 2, 1);
      const splinterY = (gruntY - 180) + dropTime * 420;
      ctx.save();
      ctx.fillStyle = '#8B5A2B';
      ctx.fillRect(gruntX + 10, splinterY, 6, 20);
      ctx.restore();
      break;
    }
  }

  // 3. Top Scene Badge / Title Pill
  ctx.save();
  ctx.fillStyle = '#2B1E12';
  ctx.beginPath();
  ctx.roundRect(60, 120, WIDTH - 120, 64, 32);
  ctx.fill();
  ctx.strokeStyle = '#D8C3A5';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = '28px ArchivoBlack';
  ctx.fillStyle = '#FFE066';
  ctx.textAlign = 'center';
  ctx.fillText(scene.config.title, WIDTH / 2, 162);
  ctx.restore();

  // 4. Burned-in YouTube Shorts Subtitles (Dynamic Highlight Style)
  ctx.save();
  ctx.textAlign = 'center';

  // Subtitle banner background
  ctx.fillStyle = 'rgba(24, 18, 12, 0.85)';
  ctx.beginPath();
  ctx.roundRect(40, 960, WIDTH - 80, 100, 20);
  ctx.fill();
  ctx.strokeStyle = '#FFE066';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Main Caption text
  ctx.font = '30px ArchivoBlack';
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = '#000000';
  ctx.shadowBlur = 8;
  ctx.fillText(scene.config.caption, WIDTH / 2, 1005);

  // Subcaption
  ctx.font = '22px Caveat';
  ctx.fillStyle = '#00F0FF';
  ctx.fillText(scene.config.subcaption, WIDTH / 2, 1042);
  ctx.restore();
}

main().catch(err => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
