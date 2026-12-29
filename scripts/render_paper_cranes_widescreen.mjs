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
const OUTPUT_FILE = path.join(ROOT, 'output/paper_cranes_sunset_station_16_9.mp4');

// Register Fonts
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'ArchivoBlack.ttf'), 'ArchivoBlack');
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'Caveat.ttf'), 'Caveat');
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'NotoSans.ttf'), 'NotoSans');

const WIDTH = 1280;
const HEIGHT = 720;
const FPS = 30;
const SCENE_DURATION = 10.0; // 10 seconds per scene
const TOTAL_SCENES = 14;
const TOTAL_DURATION = SCENE_DURATION * TOTAL_SCENES; // 140s = 2m 20s
const TOTAL_FRAMES = Math.round(TOTAL_DURATION * FPS); // 4200 frames

const SCENES_CONFIG = [
  {
    id: 'scene01',
    chapter: 'ACT I · SCENE 1: THE SUNSET TRAIL',
    caption: 'EVERY EVENING AT FIVE, THE COASTAL TRAIN WOUND ALONG THE SAPPHIRE SEA',
    subcaption: 'Tracing the cliffside in a warm golden-amber glow'
  },
  {
    id: 'scene02',
    chapter: 'ACT I · SCENE 2: THE SKETCH ARTIST',
    caption: 'IN THE FOURTH CARRIAGE SAT AARAV, SKETCHING THE RHYTHM OF THE SEA',
    subcaption: 'Capturing ocean waves and late afternoon light'
  },
  {
    id: 'scene03',
    chapter: 'ACT I · SCENE 3: THE PLANT LOVER',
    caption: 'ACROSS THE AISLE SAT MEERA, CRADLING A SMALL POT OF BLUEBELLS',
    subcaption: 'Gazing at the horizon with calm, tender eyes'
  },
  {
    id: 'scene04',
    chapter: 'ACT II · SCENE 4: A SUDDEN BREEZE',
    caption: 'A SUDDEN SEA BREEZE RUSHED THROUGH THE HALF-OPEN WINDOW',
    subcaption: 'Lifting his sketches like wings into the air'
  },
  {
    id: 'scene05',
    chapter: 'ACT II · SCENE 5: THE CAPTURED SKETCH',
    caption: 'PAGES FLUTTERED... AND HER FINGERS GENTLY CAUGHT A DRAWING',
    subcaption: 'A quiet, loving portrait of herself'
  },
  {
    id: 'scene06',
    chapter: 'ACT II · SCENE 6: THE TICKET CRANE',
    caption: 'WITH A LUMINOUS SMILE, SHE HANDED BACK HIS ARTWORK',
    subcaption: 'Alongside a tiny paper crane folded from her train ticket'
  },
  {
    id: 'scene07',
    chapter: 'ACT III · SCENE 7: MONSOON STORMS',
    caption: 'SUMMER ENDED IN TORRENTIAL MONSOONS AND WASHED TRACKS',
    subcaption: 'The Sunset Express stopped running altogether'
  },
  {
    id: 'scene08',
    chapter: 'ACT III · SCENE 8: THE INLAND DEPARTURE',
    caption: 'MEERA APPRENTICED IN A MOUNTAIN BOTANICAL CONSERVATORY',
    subcaption: 'Leaving an empty seat where their shared journey was'
  },
  {
    id: 'scene09',
    chapter: 'ACT III · SCENE 9: MEMORIES ON PARCHMENT',
    caption: 'THROUGH AUTUMN RAIN AND WINTER FROST, HE KEPT THE TICKET CRANE',
    subcaption: 'Painting every unspoken memory from his heart'
  },
  {
    id: 'scene10',
    chapter: 'ACT IV · SCENE 10: SPRING REOPENING',
    caption: 'WHEN SPRING THAWED THE PASSES, THE TRAINS ROLLED AGAIN',
    subcaption: 'Aarav boarded the very first departure north'
  },
  {
    id: 'scene11',
    chapter: 'ACT IV · SCENE 11: TRAIL OF BLUEBELLS',
    caption: 'WILD BLUEBELLS SPROUTED ALONG THE COBBLED HILLSIDE PATH',
    subcaption: 'Leading up toward the high mountain station'
  },
  {
    id: 'scene12',
    chapter: 'ACT IV · SCENE 12: THE GREENHOUSE IN THE CLOUDS',
    caption: 'A SUNLIT GREENHOUSE FLUTTERING WITH DOZENS OF PAPER CRANES',
    subcaption: 'Dancing like living birds in the mountain breeze'
  },
  {
    id: 'scene13',
    chapter: 'ACT IV · SCENE 13: TEARS OF REUNION',
    caption: 'AS THE DOOR CHIME RANG, MEERA TURNED AROUND IN WONDER',
    subcaption: 'Her eyes filled with tears of pure happiness'
  },
  {
    id: 'scene14',
    chapter: 'EPILOGUE · SCENE 14: SUNSET HAVEN',
    caption: 'TOGETHER AT LAST, WATCHING THE SUN MELT INTO THE QUIET SEA',
    subcaption: '✦ If this story warmed your heart, subscribe for more hand-crafted tales ✦'
  }
];

async function main() {
  console.log('🌸 Step 1: Preparing 14-scene master audio soundtrack (140s total)...');
  const tempDir = path.join(ROOT, 'temp_render/cranes_audio');
  fs.mkdirSync(tempDir, { recursive: true });

  let paddedAudioFiles = [];
  for (let i = 1; i <= TOTAL_SCENES; i++) {
    const num = i.toString().padStart(2, '0');
    const wavPath = path.join(tempDir, `scene${num}.wav`);
    const paddedWav = path.join(tempDir, `scene${num}_padded.wav`);

    // Pad or trim each scene audio cleanly to exactly 10.0 seconds
    execSync(`ffmpeg -y -i "${wavPath}" -af "apad=whole_dur=10" -t 10 "${paddedWav}" 2>/dev/null`);
    paddedAudioFiles.push(paddedWav);
  }

  const concatList = path.join(tempDir, 'concat_list.txt');
  fs.writeFileSync(concatList, paddedAudioFiles.map(f => `file '${f}'`).join('\n'));
  const narrationMaster = path.join(tempDir, 'narration_master.wav');
  execSync(`ffmpeg -y -f concat -safe 0 -i "${concatList}" -c copy "${narrationMaster}" 2>/dev/null`);

  const masterAudio = path.join(tempDir, 'paper_cranes_master_mix.wav');
  // Mix narration with BGM at volume 0.07 with 4s smooth fadeout at the end
  execSync(`ffmpeg -y -i "${narrationMaster}" -stream_loop -1 -i "${BGM_PATH}" -filter_complex "[1:a]volume=0.07,afade=t=out:st=136:d=4[bgm];[0:a][bgm]amix=inputs=2:duration=first:dropout_transition=2[aout]" -map "[aout]" -t ${TOTAL_DURATION} "${masterAudio}" 2>/dev/null`);

  console.log(`🎬 Total Video Duration: ${TOTAL_DURATION}s (${TOTAL_FRAMES} frames @ 30 FPS)`);
  console.log('🎨 Step 2: Initializing 16:9 widescreen Ghibli visual engine (1280x720)...');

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
    '-crf', '19',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    OUTPUT_FILE
  ]);

  ffmpeg.stderr.on('data', () => {});
  ffmpeg.on('error', (err) => { console.error('FFmpeg error:', err); });

  console.log('🎥 Step 3: Rendering 14 cinematic Studio Ghibli watercolor scenes...');

  for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
    const sceneIndex = Math.min(Math.floor(frame / (FPS * SCENE_DURATION)), TOTAL_SCENES - 1);
    const scene = SCENES_CONFIG[sceneIndex];
    const localFrame = frame % (FPS * SCENE_DURATION);
    const sceneProgress = localFrame / (FPS * SCENE_DURATION);
    const globalProgress = frame / TOTAL_FRAMES;

    renderWidescreenGhibliScene(ctx, sceneIndex, scene, localFrame, sceneProgress, globalProgress, frame);

    const buffer = canvas.data();
    const canContinue = ffmpeg.stdin.write(buffer);
    if (!canContinue) {
      await new Promise(resolve => ffmpeg.stdin.once('drain', resolve));
    }

    if (frame % 150 === 0 || frame === TOTAL_FRAMES - 1) {
      const pct = ((frame / TOTAL_FRAMES) * 100).toFixed(1);
      process.stdout.write(`\r  Widescreen rendering: ${pct}% (frame ${frame}/${TOTAL_FRAMES}) | Scene ${sceneIndex + 1}/${TOTAL_SCENES}`);
    }
  }

  ffmpeg.stdin.end();
  console.log('\n⏳ Finalizing 16:9 H.264 video encoding...');
  await new Promise((resolve, reject) => {
    ffmpeg.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg exited with code ${code}`));
    });
  });

  console.log(`\n✅ 16:9 WIDESCREEN GHIBLI FILM COMPLETE!`);
  console.log(`📁 File output path: ${OUTPUT_FILE}`);
  const stats = fs.statSync(OUTPUT_FILE);
  console.log(`📊 Size: ${(stats.size / (1024 * 1024)).toFixed(2)} MB`);
}

// ==========================================
// 16:9 WIDESCREEN GHIBLI RENDERING ENGINE
// ==========================================

function renderWidescreenGhibliScene(ctx, idx, scene, lf, sp, gp, frame) {
  const t = lf / FPS;

  // Clear canvas
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  switch (idx) {
    case 0: // Scene 1: Coastal Train along Cliffs
      drawCoastalTrainPanoramic(ctx, t, sp);
      break;
    case 1: // Scene 2: Aarav Sketching at Window
      drawAaravAtWindow(ctx, t, sp);
      break;
    case 2: // Scene 3: Meera with Bluebells
      drawMeeraWithBluebells(ctx, t, sp);
      break;
    case 3: // Scene 4: Sea Breeze Scatters Sketches
      drawBreezeScattersDrawings(ctx, t, sp);
      break;
    case 4: // Scene 5: Meera Catches Aarav's Sketch
      drawMeeraCatchesSketch(ctx, t, sp);
      break;
    case 5: // Scene 6: The Paper Crane Gift Handover
      drawPaperCraneGift(ctx, t, sp);
      break;
    case 6: // Scene 7: Stormy Coastal Rain & Rockslide
      drawStormyCoastline(ctx, t, sp);
      break;
    case 7: // Scene 8: Meera's Departure to Mountain Depot
      drawMeeraMountainDepot(ctx, t, sp);
      break;
    case 8: // Scene 9: Attic Studio Through Seasons (Autumn leaves to Snow)
      drawAtticStudioSeasons(ctx, t, sp);
      break;
    case 9: // Scene 10: Spring Reopening Train
      drawSpringThawTrain(ctx, t, sp);
      break;
    case 10: // Scene 11: Hillside Bluebell Trail
      drawBluebellTrail(ctx, t, sp);
      break;
    case 11: // Scene 12: Hillside Glass Greenhouse with Cranes
      drawHilltopGreenhouseCranes(ctx, t, sp);
      break;
    case 12: // Scene 13: Tearful Joyful Reunion
      drawTearfulReunion(ctx, t, sp);
      break;
    case 13: // Scene 14: Sunset Haven & Channel Outro
      drawSunsetHavenOutro(ctx, t, sp);
      break;
  }

  // Widescreen Cinematic Subtitles & Badges
  drawWidescreenCinematicCaptions(ctx, idx, scene, sp);
}

// -------------------------------------------------------------
// SCENE 1: Coastal Train Panoramic along Cliffside
// -------------------------------------------------------------
function drawCoastalTrainPanoramic(ctx, t, p) {
  // Golden Hour Sea & Sky Gradient
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#5390D9');
  sky.addColorStop(0.45, '#F7B267');
  sky.addColorStop(0.65, '#F4845F');
  sky.addColorStop(1, '#1A535C');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Distant Golden Clouds
  ctx.fillStyle = 'rgba(255, 235, 179, 0.45)';
  ctx.beginPath();
  ctx.arc(420, 240, 90, 0, Math.PI * 2);
  ctx.arc(520, 220, 110, 0, Math.PI * 2);
  ctx.arc(640, 250, 85, 0, Math.PI * 2);
  ctx.fill();

  // Sparkling Turquoise Ocean with Sunset Glimmer
  ctx.fillStyle = '#1D4E89';
  ctx.fillRect(0, 420, WIDTH, 300);
  ctx.fillStyle = 'rgba(255, 209, 102, 0.35)';
  for (let w = 0; w < 12; w++) {
    const wy = 440 + w * 18;
    const wx = (w * 90 + t * 45) % WIDTH;
    ctx.fillRect(wx, wy, 80 + w * 20, 4);
  }

  // Coastal Grass Cliffside
  ctx.fillStyle = '#2B580C';
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.quadraticCurveTo(640, 480, WIDTH, 540);
  ctx.lineTo(WIDTH, HEIGHT);
  ctx.lineTo(0, HEIGHT);
  ctx.fill();

  // Wild Red Poppies and swaying grass on cliff
  ctx.fillStyle = '#E63946';
  for (let f = 0; f < 25; f++) {
    const fx = (f * 52 + Math.sin(t * 3 + f) * 8) % WIDTH;
    const fy = 540 + (f * 7) % 150;
    ctx.beginPath();
    ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Iron Railway Tracks along Cliff
  ctx.strokeStyle = '#2F3E46';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 505);
  ctx.lineTo(WIDTH, 520);
  ctx.stroke();

  // Vintage Emerald Train Moving rightward
  const trainX = ((t * 85) % (WIDTH + 450)) - 350;
  ctx.save();
  ctx.translate(trainX, 440);

  // Locomotive
  ctx.fillStyle = '#1E5128';
  ctx.fillRect(200, 0, 140, 65);
  ctx.fillStyle = '#F4E04D'; // Gold stripe
  ctx.fillRect(200, 35, 140, 6);
  // Passenger Carriages
  ctx.fillStyle = '#285943';
  ctx.fillRect(40, 10, 150, 55);
  ctx.fillRect(-120, 10, 150, 55);
  // Train Windows glowing warm amber
  ctx.fillStyle = '#FFEAA7';
  for (let win = -100; win < 320; win += 40) {
    ctx.fillRect(win, 20, 24, 20);
  }
  // Soft steam puffs
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  for (let s = 0; s < 4; s++) {
    ctx.beginPath();
    ctx.arc(330 + s * 30 - t * 40, -10 - s * 12, 16 + s * 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// -------------------------------------------------------------
// SCENE 2: Aarav Sketching at Window
// -------------------------------------------------------------
function drawAaravAtWindow(ctx, t, p) {
  // Carriage Interior: Warm Oak Paneling
  ctx.fillStyle = '#654321';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Large Train Window with View of Sunset Ocean (x: 140 to 680)
  ctx.save();
  ctx.fillStyle = '#3E2723';
  ctx.fillRect(120, 80, 580, 480);
  ctx.beginPath();
  ctx.rect(135, 95, 550, 450);
  ctx.clip();

  // Rolling Sunset sea through window
  const seaGrad = ctx.createLinearGradient(0, 95, 0, 545);
  seaGrad.addColorStop(0, '#E07A5F');
  seaGrad.addColorStop(0.5, '#F4F1DE');
  seaGrad.addColorStop(1, '#3D5A80');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(135, 95, 550, 450);

  // Ocean waves
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  for (let i = 0; i < 6; i++) {
    const wx = 135 + ((t * 60 + i * 90) % 550);
    ctx.fillRect(wx, 360 + i * 25, 80, 3);
  }
  ctx.restore();

  // Velvet Green Seat Back
  ctx.fillStyle = '#2D6A4F';
  ctx.fillRect(720, 220, 380, 420);

  // Aarav (Profile Sketching in Linen Shirt)
  const ax = 820;
  const ay = 340;
  const rock = Math.sin(t * 5) * 2;

  // Torso
  ctx.fillStyle = '#F8F9FA'; // Cream linen shirt
  ctx.strokeStyle = '#2B2D42';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ax - 50, ay + 60);
  ctx.lineTo(ax + 70, ay + 60);
  ctx.lineTo(ax + 60, ay + 260);
  ctx.lineTo(ax - 60, ay + 260);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Rolled sleeves & arm
  ctx.fillStyle = '#E59866'; // Warm tan skin
  ctx.beginPath();
  ctx.moveTo(ax - 20, ay + 90);
  ctx.lineTo(ax - 80, ay + 170);
  ctx.lineTo(ax - 40, ay + 200);
  ctx.stroke();

  // Head & Tousled dark hair
  ctx.fillStyle = '#F0D5BA';
  ctx.beginPath();
  ctx.arc(ax + 10, ay - 10 + rock, 42, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Dark charcoal hair
  ctx.fillStyle = '#262626';
  ctx.beginPath();
  ctx.arc(ax + 15, ay - 20 + rock, 46, Math.PI * 0.7, Math.PI * 2.1);
  ctx.lineTo(ax - 20, ay + 10 + rock);
  ctx.fill();

  // Focused eye looking down
  ctx.fillStyle = '#1A1A1A';
  ctx.beginPath();
  ctx.arc(ax - 12, ay - 6 + rock, 4, 0, Math.PI * 2);
  ctx.fill();

  // Brown Leather Sketchbook in Lap
  ctx.fillStyle = '#8B4513';
  ctx.save();
  ctx.translate(ax - 120, ay + 160);
  ctx.rotate(-0.15);
  ctx.fillRect(0, 0, 160, 110);
  ctx.strokeRect(0, 0, 160, 110);
  ctx.fillStyle = '#FFF8E7'; // Paper sheet
  ctx.fillRect(10, 8, 140, 94);
  // Graphite pencil in hand
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(60, 50); ctx.lineTo(100, 20); ctx.stroke();
  ctx.restore();
}

// -------------------------------------------------------------
// SCENE 3: Meera with Bluebells
// -------------------------------------------------------------
function drawMeeraWithBluebells(ctx, t, p) {
  // Carriage Interior (Opposite Aisle view)
  ctx.fillStyle = '#5A3825';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Train Window (x: 620 to 1180)
  ctx.save();
  ctx.fillStyle = '#3E2723';
  ctx.fillRect(600, 80, 580, 480);
  ctx.beginPath();
  ctx.rect(615, 95, 550, 450);
  ctx.clip();
  const sunsetSky = ctx.createLinearGradient(0, 95, 0, 545);
  sunsetSky.addColorStop(0, '#F4A261');
  sunsetSky.addColorStop(0.6, '#E76F51');
  sunsetSky.addColorStop(1, '#264653');
  ctx.fillStyle = sunsetSky;
  ctx.fillRect(615, 95, 550, 450);
  ctx.restore();

  // Seat
  ctx.fillStyle = '#1D3557';
  ctx.fillRect(180, 220, 380, 420);

  // Meera seated peacefully
  const mx = 360;
  const my = 340;
  const sway = Math.sin(t * 4) * 2.5;

  // White Blouse & Sage-Green Pinafore
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#2B2D42';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(mx, my + 60, 55, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#74A57F'; // Sage green pinafore
  ctx.beginPath();
  ctx.moveTo(mx - 45, my + 60);
  ctx.lineTo(mx + 45, my + 60);
  ctx.lineTo(mx + 55, my + 260);
  ctx.lineTo(mx - 55, my + 260);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Woven Straw Sunhat tied on back
  ctx.fillStyle = '#E9C46A';
  ctx.beginPath();
  ctx.arc(mx + 45, my + 90, 40, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#264653'; // Green Ribbon
  ctx.fillRect(mx + 30, my + 85, 30, 8);

  // Head & Gentle Facial Expression
  ctx.fillStyle = '#FDF0D5';
  ctx.beginPath();
  ctx.arc(mx, my - 15 + sway, 40, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Hazel-amber gentle eye looking at horizon
  ctx.fillStyle = '#6F4E37';
  ctx.beginPath();
  ctx.arc(mx + 16, my - 12 + sway, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Soft smile
  ctx.strokeStyle = '#9D0208';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(mx + 14, my + 5 + sway, 9, 0.2, Math.PI * 0.8);
  ctx.stroke();

  // Dark hair side-braid over shoulder
  ctx.fillStyle = '#2B170B';
  ctx.beginPath();
  ctx.arc(mx - 5, my - 25 + sway, 44, Math.PI * 0.7, Math.PI * 2.2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(mx - 25, my + 45 + sway, 16, 42, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Terracotta Pot with Blooming Bluebells in her arms
  ctx.save();
  ctx.translate(mx - 20, my + 140);
  ctx.fillStyle = '#C86D51'; // Terracotta
  ctx.beginPath();
  ctx.moveTo(-25, 0); ctx.lineTo(25, 0); ctx.lineTo(20, 50); ctx.lineTo(-20, 50);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Vibrant Bluebells
  ctx.fillStyle = '#4361EE';
  ctx.beginPath();
  ctx.arc(-10, -14, 8, 0, Math.PI * 2);
  ctx.arc(8, -20, 9, 0, Math.PI * 2);
  ctx.arc(0, -6, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// -------------------------------------------------------------
// SCENE 4: Breeze Scatters Sketches Across Carriage
// -------------------------------------------------------------
function drawBreezeScattersDrawings(ctx, t, p) {
  // Wide Carriage View
  ctx.fillStyle = '#4A2810';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Wind-blown Linen Curtains
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  const flap = Math.sin(t * 14) * 45;
  ctx.beginPath();
  ctx.moveTo(200, 100);
  ctx.quadraticCurveTo(280 + flap, 320, 220 + flap, 550);
  ctx.lineTo(160, 550);
  ctx.fill();

  // Aarav reaching out in panic (Left side)
  ctx.fillStyle = '#F8F9FA';
  ctx.fillRect(180, 360, 120, 180);
  ctx.fillStyle = '#F0D5BA';
  ctx.beginPath();
  ctx.arc(240, 320, 36, 0, Math.PI * 2);
  ctx.fill();

  // Meera on right side looking in surprise
  ctx.fillStyle = '#74A57F';
  ctx.fillRect(940, 360, 120, 180);
  ctx.fillStyle = '#FDF0D5';
  ctx.beginPath();
  ctx.arc(1000, 320, 36, 0, Math.PI * 2);
  ctx.fill();

  // 12 Fluttering Sketch Sheets Flying in the Air
  ctx.fillStyle = '#FFFDF0';
  ctx.strokeStyle = '#8B4513';
  ctx.lineWidth = 1.5;

  for (let i = 0; i < 10; i++) {
    const sheetX = 320 + ((t * 220 + i * 95) % 620);
    const sheetY = 200 + Math.sin(t * 8 + i) * 110 + i * 22;
    const rot = Math.sin(t * 6 + i) * 0.8;
    ctx.save();
    ctx.translate(sheetX, sheetY);
    ctx.rotate(rot);
    ctx.fillRect(-35, -24, 70, 48);
    ctx.strokeRect(-35, -24, 70, 48);
    // Graphite sketch lines on paper
    ctx.strokeStyle = '#666';
    ctx.beginPath();
    ctx.moveTo(-20, 0); ctx.lineTo(20, -10);
    ctx.moveTo(-15, 12); ctx.lineTo(15, 5);
    ctx.stroke();
    ctx.restore();
  }
}

// -------------------------------------------------------------
// SCENE 5: Meera Catches Aarav's Sketch
// -------------------------------------------------------------
function drawMeeraCatchesSketch(ctx, t, p) {
  // Warm Golden Close-up Background
  const bg = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 80, WIDTH / 2, HEIGHT / 2, 700);
  bg.addColorStop(0, '#FEE440');
  bg.addColorStop(0.6, '#F77F00');
  bg.addColorStop(1, '#5A2A18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // The Captured Sketch in Foreground Center
  ctx.save();
  ctx.translate(WIDTH / 2, HEIGHT / 2 - 20);
  ctx.rotate(0.04);
  // Paper
  ctx.fillStyle = '#FAF0CA';
  ctx.strokeStyle = '#4A2810';
  ctx.lineWidth = 4;
  ctx.fillRect(-220, -160, 440, 320);
  ctx.strokeRect(-220, -160, 440, 320);

  // The Graphite Sketch of Meera with Bluebells drawn on paper
  ctx.strokeStyle = '#333333';
  ctx.lineWidth = 3;
  ctx.beginPath();
  // Face outline
  ctx.arc(0, -30, 60, 0, Math.PI * 2);
  // Smile
  ctx.arc(0, -10, 20, 0.2, Math.PI - 0.2);
  // Bluebell pot sketch
  ctx.rect(-30, 50, 60, 50);
  ctx.stroke();

  // Meera's gentle hands holding the paper edges
  ctx.fillStyle = '#FDF0D5';
  ctx.strokeStyle = '#2B2D42';
  ctx.lineWidth = 3;
  // Left hand
  ctx.beginPath();
  ctx.arc(-220, 0, 26, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  // Right hand
  ctx.beginPath();
  ctx.arc(220, 0, 26, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

// -------------------------------------------------------------
// SCENE 6: The Paper Crane Handover
// -------------------------------------------------------------
function drawPaperCraneGift(ctx, t, p) {
  // Intimate Two-Shot Aisle
  ctx.fillStyle = '#3E1F11';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Warm Sunset Rim Light
  const rim = ctx.createLinearGradient(0, 0, WIDTH, 0);
  rim.addColorStop(0, 'rgba(255, 183, 3, 0.4)');
  rim.addColorStop(1, 'rgba(255, 183, 3, 0.4)');
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Meera's outstretched hand presenting the crane
  const cx = WIDTH / 2;
  const cy = HEIGHT / 2 + 30;

  // Hand
  ctx.fillStyle = '#FDF0D5';
  ctx.strokeStyle = '#2B2D42';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 80, 70, 35, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // The Folded Ticket Paper Crane (Origami)
  ctx.save();
  ctx.translate(cx, cy);
  const hover = Math.sin(t * 6) * 4;
  ctx.translate(0, hover);

  // Origami Wings (Burgundy & Cream train ticket)
  ctx.fillStyle = '#8B263E'; // Ticket burgundy
  ctx.strokeStyle = '#2B2D42';
  ctx.lineWidth = 2.5;

  // Wings
  ctx.beginPath();
  ctx.moveTo(0, 20);
  ctx.lineTo(-65, -35);
  ctx.lineTo(-10, -10);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, 20);
  ctx.lineTo(65, -35);
  ctx.lineTo(10, -10);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Crane Body & Head
  ctx.fillStyle = '#F4E04D'; // Cream ticket center
  ctx.beginPath();
  ctx.moveTo(0, -45);
  ctx.lineTo(-12, 25);
  ctx.lineTo(0, 38);
  ctx.lineTo(12, 25);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Golden glow around crane
  ctx.fillStyle = 'rgba(255, 234, 167, 0.35)';
  ctx.beginPath();
  ctx.arc(0, 0, 85, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// -------------------------------------------------------------
// SCENE 7: Monsoon Storms & Blocked Coastal Tracks
// -------------------------------------------------------------
function drawStormyCoastline(ctx, t, p) {
  // Dark Storm Sky & Churning Gray Ocean
  const storm = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  storm.addColorStop(0, '#1F2937');
  storm.addColorStop(0.6, '#374151');
  storm.addColorStop(1, '#111827');
  ctx.fillStyle = storm;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Crashing Violent Waves on Rocks
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  for (let w = 0; w < 16; w++) {
    const waveX = (w * 90 + t * 90) % WIDTH;
    ctx.beginPath();
    ctx.arc(waveX, 520, 45, Math.PI, 0);
    ctx.fill();
  }

  // Broken Tracks & Rockslide
  ctx.fillStyle = '#4B5563';
  ctx.beginPath();
  ctx.moveTo(400, 480);
  ctx.lineTo(580, 390);
  ctx.lineTo(720, 520);
  ctx.fill();

  // Red Warning Lantern Swinging in Wind
  const swing = Math.sin(t * 8) * 0.4;
  ctx.save();
  ctx.translate(620, 380);
  ctx.rotate(swing);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(-15, 0, 30, 40);
  ctx.fillStyle = 'rgba(239, 68, 68, 0.5)';
  ctx.beginPath();
  ctx.arc(0, 20, 35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Heavy Torrential Rain Streaks
  ctx.strokeStyle = 'rgba(209, 213, 219, 0.65)';
  ctx.lineWidth = 2;
  for (let r = 0; r < 90; r++) {
    const rx = (r * 18 + t * 450) % WIDTH;
    const ry = (r * 32 + t * 750) % HEIGHT;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 15, ry + 40);
    ctx.stroke();
  }
}

// -------------------------------------------------------------
// SCENE 8: Meera's Departure to Mountain Depot
// -------------------------------------------------------------
function drawMeeraMountainDepot(ctx, t, p) {
  // Mountain Depot Platform in Cold Rain
  ctx.fillStyle = '#283618';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Distant misty mountains
  ctx.fillStyle = '#606C38';
  ctx.beginPath();
  ctx.moveTo(0, 360); ctx.lineTo(400, 180); ctx.lineTo(820, 340); ctx.lineTo(WIDTH, 220); ctx.lineTo(WIDTH, HEIGHT); ctx.lineTo(0, HEIGHT);
  ctx.fill();

  // Mountain Coach (Left side)
  ctx.fillStyle = '#3E2723';
  ctx.fillRect(60, 240, 380, 280);

  // Meera wrapped in dark woolen shawl looking back
  const mx = 520;
  const my = 420;
  ctx.fillStyle = '#1D3557'; // Dark shawl
  ctx.beginPath();
  ctx.ellipse(mx, my + 50, 45, 75, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FDF0D5'; // Face
  ctx.beginPath();
  ctx.arc(mx, my - 30, 32, 0, Math.PI * 2);
  ctx.fill();

  // Sad, longing eye looking toward distant sea
  ctx.fillStyle = '#6F4E37';
  ctx.beginPath();
  ctx.arc(mx - 8, my - 30, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Botanical crate with green leaves on platform
  ctx.fillStyle = '#8B5A2B';
  ctx.fillRect(mx + 60, my + 60, 90, 70);
  ctx.fillStyle = '#52B788';
  ctx.beginPath();
  ctx.arc(mx + 105, my + 55, 20, 0, Math.PI * 2);
  ctx.fill();
}

// -------------------------------------------------------------
// SCENE 9: Attic Studio Through Seasons (Autumn leaves to Snow)
// -------------------------------------------------------------
function drawAtticStudioSeasons(ctx, t, p) {
  // Studio Attic Interior
  ctx.fillStyle = '#2B1E17';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Window showing seasonal transition (Autumn to Winter snow)
  ctx.save();
  ctx.fillStyle = '#111827';
  ctx.fillRect(180, 80, 520, 420);
  ctx.beginPath();
  ctx.rect(195, 95, 490, 390);
  ctx.clip();

  // Sky outside shifting from orange autumn to snowy blue
  const seasonSky = ctx.createLinearGradient(0, 95, 0, 485);
  seasonSky.addColorStop(0, p < 0.5 ? '#D97706' : '#1E293B');
  seasonSky.addColorStop(1, p < 0.5 ? '#78350F' : '#334155');
  ctx.fillStyle = seasonSky;
  ctx.fillRect(195, 95, 490, 390);

  // Snowfall outside in late half
  if (p >= 0.4) {
    ctx.fillStyle = '#FFFFFF';
    for (let s = 0; s < 40; s++) {
      const sx = 195 + ((s * 25 + Math.sin(t * 3 + s) * 20) % 490);
      const sy = 95 + ((t * 70 + s * 30) % 390);
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Desk in Foreground
  ctx.fillStyle = '#5C3D2E';
  ctx.fillRect(100, 480, 1080, 240);

  // The Ticket Paper Crane sitting on his desk (Right side)
  ctx.save();
  ctx.translate(920, 530);
  ctx.fillStyle = '#8B263E';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(-30, -25); ctx.lineTo(0, -35); ctx.lineTo(30, -25);
  ctx.closePath();
  ctx.fill();
  // Warm candle next to it
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.ellipse(-50, -10 + Math.sin(t * 10) * 2, 8, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Aarav painting memory watercolor of Meera
  ctx.fillStyle = '#F8F9FA';
  ctx.fillRect(360, 500, 340, 200); // The watercolor sheet on desk
  ctx.fillStyle = '#74A57F';
  ctx.beginPath();
  ctx.arc(530, 580, 45, 0, Math.PI * 2); // Meera's silhouette on paper
  ctx.fill();
}

// -------------------------------------------------------------
// SCENE 10: Spring Reopening Train
// -------------------------------------------------------------
function drawSpringThawTrain(ctx, t, p) {
  // Vibrant Sky
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#38BDF8');
  sky.addColorStop(0.7, '#BAE6FD');
  sky.addColorStop(1, '#86EFAC');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Blooming Mountain Meadows
  ctx.fillStyle = '#4ADE80';
  ctx.beginPath();
  ctx.moveTo(0, 440);
  ctx.quadraticCurveTo(640, 360, WIDTH, 460);
  ctx.lineTo(WIDTH, HEIGHT);
  ctx.lineTo(0, HEIGHT);
  ctx.fill();

  // Yellow and Violet Wildflower blossoms
  for (let f = 0; f < 50; f++) {
    const fx = (f * 32) % WIDTH;
    const fy = 480 + (f * 13) % 220;
    ctx.fillStyle = f % 2 === 0 ? '#FACC15' : '#818CF8';
    ctx.beginPath();
    ctx.arc(fx, fy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Triumphant Steam Train Bursting Forward
  ctx.save();
  ctx.translate(640 + Math.sin(t * 6) * 5, 380);
  // Engine front
  ctx.fillStyle = '#065F46';
  ctx.beginPath();
  ctx.arc(0, 0, 95, 0, Math.PI * 2);
  ctx.fill();
  // Golden Brass Headlamp glowing
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(0, -35, 26, 0, Math.PI * 2);
  ctx.fill();
  // Billowing joyful steam
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  for (let s = 0; s < 5; s++) {
    ctx.beginPath();
    ctx.arc(-140 - s * 50, -90 - s * 25, 35 + s * 15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// -------------------------------------------------------------
// SCENE 11: Hillside Bluebell Trail
// -------------------------------------------------------------
function drawBluebellTrail(ctx, t, p) {
  // Hillside Meadow View overlooking sea
  ctx.fillStyle = '#6EE7B7';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Cobblestone winding path up the hill
  ctx.fillStyle = '#D1D5DB';
  ctx.beginPath();
  ctx.moveTo(280, HEIGHT);
  ctx.quadraticCurveTo(520, 460, 640, 240);
  ctx.lineTo(740, 240);
  ctx.quadraticCurveTo(620, 520, 460, HEIGHT);
  ctx.fill();

  // Blooming Bluebells lining the trail
  ctx.fillStyle = '#3B82F6';
  for (let b = 0; b < 35; b++) {
    const bx = 340 + Math.sin(b * 12) * 90 + (b * 9);
    const by = 280 + b * 12;
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Aarav walking up trail with leather book under arm
  const walkY = 460 - p * 120;
  const walkX = 520 + p * 40;
  ctx.save();
  ctx.translate(walkX, walkY);
  // Aarav figure
  ctx.fillStyle = '#F8F9FA';
  ctx.fillRect(-20, -50, 40, 70);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(-18, 20, 16, 50);
  ctx.fillRect(2, 20, 16, 50);
  ctx.fillStyle = '#F0D5BA';
  ctx.beginPath();
  ctx.arc(0, -75, 22, 0, Math.PI * 2);
  ctx.fill();
  // Leather book under arm
  ctx.fillStyle = '#8B4513';
  ctx.fillRect(16, -30, 20, 30);
  ctx.restore();
}

// -------------------------------------------------------------
// SCENE 12: Hillside Glass Greenhouse with Cranes
// -------------------------------------------------------------
function drawHilltopGreenhouseCranes(ctx, t, p) {
  // Sky & Mountain Clouds
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#60A5FA');
  sky.addColorStop(1, '#DBEAFE');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Blooming Cherry Blossom Trees
  ctx.fillStyle = '#F472B6';
  ctx.beginPath();
  ctx.arc(180, 260, 110, 0, Math.PI * 2);
  ctx.arc(1080, 280, 120, 0, Math.PI * 2);
  ctx.fill();

  // Hilltop Glass Conservatory / Greenhouse
  ctx.save();
  ctx.fillStyle = 'rgba(219, 234, 254, 0.45)';
  ctx.fillRect(360, 180, 560, 420);
  ctx.strokeStyle = '#1E3A8A';
  ctx.lineWidth = 6;
  ctx.strokeRect(360, 180, 560, 420);
  // Glass Vaulted Peak
  ctx.beginPath();
  ctx.moveTo(360, 180); ctx.lineTo(640, 80); ctx.lineTo(920, 180);
  ctx.stroke();

  // Hundreds of colorful Paper Cranes strung across glass rafters
  const craneColors = ['#F87171', '#60A5FA', '#FBBF24', '#34D399', '#A78BFA'];
  for (let c = 0; c < 30; c++) {
    const cx = 390 + (c * 17) % 500;
    const cy = 130 + (c * 13) % 240;
    const flap = Math.sin(t * 8 + c) * 3;
    ctx.fillStyle = craneColors[c % craneColors.length];
    ctx.beginPath();
    ctx.moveTo(cx, cy + flap);
    ctx.lineTo(cx - 12, cy - 10 + flap);
    ctx.lineTo(cx + 12, cy - 10 + flap);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// -------------------------------------------------------------
// SCENE 13: Tearful Joyful Reunion
// -------------------------------------------------------------
function drawTearfulReunion(ctx, t, p) {
  // Sunlit Interior of Greenhouse with Soft Mist
  const mist = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 60, WIDTH / 2, HEIGHT / 2, 700);
  mist.addColorStop(0, '#FEF9C3');
  mist.addColorStop(0.5, '#BBF7D0');
  mist.addColorStop(1, '#22C55E');
  ctx.fillStyle = mist;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Meera Turning Around (Center Focus)
  const mx = 640;
  const my = 360;

  // Sage Pinafore Dress
  ctx.fillStyle = '#74A57F';
  ctx.beginPath();
  ctx.ellipse(mx, my + 110, 80, 130, 0, 0, Math.PI * 2);
  ctx.fill();

  // Face
  ctx.fillStyle = '#FDF0D5';
  ctx.beginPath();
  ctx.arc(mx, my - 30, 55, 0, Math.PI * 2);
  ctx.fill();

  // Dark hair side-braid
  ctx.fillStyle = '#2B170B';
  ctx.beginPath();
  ctx.arc(mx, my - 45, 58, Math.PI * 0.7, Math.PI * 2.2);
  ctx.fill();

  // Wide joyful eyes with glistening happy tear drops
  ctx.fillStyle = '#6F4E37';
  ctx.beginPath();
  ctx.arc(mx - 22, my - 30, 7.5, 0, Math.PI * 2);
  ctx.arc(mx + 22, my - 30, 7.5, 0, Math.PI * 2);
  ctx.fill();

  // Happy glistening tear drops
  ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
  ctx.beginPath();
  ctx.arc(mx - 26, my - 16, 4, 0, Math.PI * 2);
  ctx.arc(mx + 26, my - 16, 4, 0, Math.PI * 2);
  ctx.fill();

  // Radiant blooming smile
  ctx.strokeStyle = '#B91C1C';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(mx, my - 8, 20, 0.1, Math.PI - 0.1);
  ctx.stroke();

  // Aarav standing in doorway on left looking at her
  ctx.fillStyle = '#F8F9FA';
  ctx.fillRect(160, 240, 90, 220);
  ctx.fillStyle = '#F0D5BA';
  ctx.beginPath();
  ctx.arc(205, 190, 38, 0, Math.PI * 2);
  ctx.fill();
}

// -------------------------------------------------------------
// SCENE 14: Sunset Haven & Channel Outro
// -------------------------------------------------------------
function drawSunsetHavenOutro(ctx, t, p) {
  // Golden Hour Sunset Panorama
  const haven = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  haven.addColorStop(0, '#FB923C');
  haven.addColorStop(0.5, '#F43F5E');
  haven.addColorStop(1, '#312E81');
  ctx.fillStyle = haven;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Calm Sunset Sea
  ctx.fillStyle = '#1E1B4B';
  ctx.fillRect(0, 480, WIDTH, 240);

  // Golden Sun Melting on Horizon
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.arc(640, 480, 65, Math.PI, 0);
  ctx.fill();

  // Bench outside greenhouse
  ctx.fillStyle = '#78350F';
  ctx.fillRect(440, 460, 400, 25);
  ctx.fillRect(490, 485, 20, 80);
  ctx.fillRect(770, 485, 20, 80);

  // Aarav and Meera sitting together side by side
  // Aarav
  ctx.fillStyle = '#F8F9FA';
  ctx.fillRect(520, 360, 65, 110);
  ctx.fillStyle = '#F0D5BA';
  ctx.beginPath();
  ctx.arc(552, 320, 28, 0, Math.PI * 2);
  ctx.fill();

  // Meera (head resting gently near his shoulder)
  ctx.fillStyle = '#74A57F';
  ctx.fillRect(600, 370, 65, 100);
  ctx.fillStyle = '#FDF0D5';
  ctx.beginPath();
  ctx.arc(625, 335, 26, 0, Math.PI * 2);
  ctx.fill();

  // Open Sketchbook across both their laps
  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(540, 440, 110, 35);

  // Steaming cups of tea
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(680, 445, 16, 18);
  ctx.fillRect(710, 445, 16, 18);
  // Steam
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(688, 440); ctx.lineTo(688 + Math.sin(t * 8) * 4, 420);
  ctx.moveTo(718, 440); ctx.lineTo(718 + Math.sin(t * 8 + 1) * 4, 420);
  ctx.stroke();

  // Final 5 Seconds Call to Action Badge
  if (p >= 0.5) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(WIDTH / 2 - 280, 570, 560, 55, 28);
    ctx.fill();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.font = '22px ArchivoBlack';
    ctx.fillStyle = '#FEF08A';
    ctx.textAlign = 'center';
    ctx.fillText('▶ SUBSCRIBE FOR MORE HAND-CRAFTED TALES', WIDTH / 2, 605);
    ctx.restore();
  }
}

// -------------------------------------------------------------
// WIDESCREEN CINEMATIC SUBTITLES & CHAPTER BADGES
// -------------------------------------------------------------
function drawWidescreenCinematicCaptions(ctx, idx, scene, p) {
  ctx.save();

  // 1. Top Chapter Pill
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.beginPath();
  ctx.roundRect(WIDTH / 2 - 240, 35, 480, 42, 21);
  ctx.fill();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = '18px ArchivoBlack';
  ctx.fillStyle = '#FEF08A';
  ctx.textAlign = 'center';
  ctx.fillText(scene.chapter, WIDTH / 2, 62);

  // 2. Lower-Third Subtitles Banner (Widescreen 16:9 safe zone)
  const bannerY = HEIGHT - 110;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.beginPath();
  ctx.roundRect(140, bannerY, WIDTH - 280, 75, 18);
  ctx.fill();
  ctx.strokeStyle = idx === 13 ? '#FACC15' : '#38BDF8';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Main subtitle line
  ctx.font = '21px ArchivoBlack';
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = '#000000';
  ctx.shadowBlur = 6;
  ctx.fillText(scene.caption, WIDTH / 2, bannerY + 32);

  // Subcaption
  ctx.font = '19px Caveat';
  ctx.fillStyle = idx === 13 ? '#FACC15' : '#38BDF8';
  ctx.fillText(scene.subcaption, WIDTH / 2, bannerY + 60);

  ctx.restore();
}

main().catch(err => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
