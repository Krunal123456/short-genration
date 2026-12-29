import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

// Full HD Vertical (9:16)
const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
const TOTAL_DURATION = 60.0; // 60.0 seconds
const TOTAL_FRAMES = Math.round(TOTAL_DURATION * FPS); // 1800 frames

// Register Font
GlobalFonts.registerFromPath('/System/Library/Fonts/Supplemental/Devanagari Sangam MN.ttc', 'DevanagariSangam');

// Generate 45 ambient floating particles
const particles = [];
for (let i = 0; i < 45; i++) {
  particles.push({
    x: (i * 97) % WIDTH,
    y: (i * 137) % HEIGHT,
    radius: 1.5 + ((i * 3) % 4.0),
    speedY: 0.35 + ((i * 7) % 0.65),
    wobbleSpeed: 0.7 + ((i * 5) % 1.0),
    wobbleAmp: 12 + ((i * 11) % 20),
    baseAlpha: 0.12 + ((i * 13) % 0.28)
  });
}

async function render() {
  console.log(`🎬 Starting 60-Second Seamless Panchatantra Render (${WIDTH}x${HEIGHT} @ ${FPS}fps, ${TOTAL_FRAMES} frames)...`);

  const img1 = await loadImage('temp_render/tortoise_images/scene1.jpg'); // Drying lake & plan
  const img2 = await loadImage('temp_render/tortoise_images/scene2.jpg'); // High-sky flight
  const img3 = await loadImage('temp_render/tortoise_images/scene3.jpg'); // The fall / mid-air tumble
  const img4 = await loadImage('temp_render/tortoise_images/scene4.jpg'); // Splash & regret / lesson learned

  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  const outputFile = 'output/panchatantra_kachhua_aur_hans_60s_master.mp4';
  const audioFile = 'temp_render/tortoise_60s_audio/tortoise_60s_master_mix.wav';

  const ffmpeg = spawn('ffmpeg', [
    '-y',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-s', `${WIDTH}x${HEIGHT}`,
    '-r', `${FPS}`,
    '-i', 'pipe:0',
    '-i', audioFile,
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '17',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '256k',
    '-shortest',
    outputFile
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  ffmpeg.stdin.on('error', (err) => {
    console.error('ffmpeg stdin error:', err);
  });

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

    ctx.shadowColor = 'rgba(0, 0, 0, 0.40)';
    ctx.shadowBlur = 16;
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

  // Draw scene with smooth continuous camera velocity
  function drawSceneLayer(ctx, img, time, sceneIdx) {
    ctx.save();
    let scale = 1.05;
    let dx = 0;
    let dy = 0;

    const sceneTime = time % 10.0;
    const progress = sceneTime / 10.0;
    const ease = progress < 0.5 ? 2 * progress * progress : -1 + (4 - 2 * progress) * progress;

    if (sceneIdx === 1) {
      // Scene 1: Drying Lake & The Rescue Plan (0-10s)
      scale = 1.04 + ease * 0.10;
      dx = -20 + ease * 40;
      dy = -ease * 25;
    } else if (sceneIdx === 2) {
      // Scene 2: Strict Warning & Taking Flight (10-20s)
      scale = 1.08 + ease * 0.12;
      dx = 15 - ease * 30;
      dy = -10 - ease * 30;
    } else if (sceneIdx === 3) {
      // Scene 3: Soaring high above hills and clouds (20-30s)
      scale = 1.05 + ease * 0.14;
      dy = 25 - ease * 50;
      dx = -15 + ease * 30;
    } else if (sceneIdx === 4) {
      // Scene 4: Flying over village / villagers pointing (30-40s)
      scale = 1.12 + ease * 0.12;
      dx = -20 + ease * 40;
      dy = -35 - ease * 25;
    } else if (sceneIdx === 5) {
      // Scene 5: Ego flare, mouth opens, falling tumbling (40-50s)
      scale = 1.16 + ease * 0.18;
      dx = 10 - ease * 25;
      dy = -45 - ease * 40;
    } else if (sceneIdx === 6) {
      // Scene 6: Water Splash & Reflective Lesson (50-60s)
      scale = 1.06 + ease * 0.08;
      dy = -ease * 25;
    }

    const drawW = WIDTH * scale;
    const drawH = HEIGHT * scale;
    const drawX = (WIDTH - drawW) / 2 + dx;
    const drawY = (HEIGHT - drawH) / 2 + dy;

    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    // Warm atmospheric overlay
    if (sceneIdx <= 2) {
      ctx.fillStyle = 'rgba(255, 200, 120, 0.08)';
      ctx.fillRect(drawX, drawY, drawW, drawH);
    } else if (sceneIdx >= 5) {
      ctx.fillStyle = 'rgba(30, 45, 80, 0.12)';
      ctx.fillRect(drawX, drawY, drawW, drawH);
    }

    ctx.restore();
  }

  // Map 6 scenes to images
  // Scene 1: img1 (drying lake)
  // Scene 2: img1 (close view at lake edge)
  // Scene 3: img2 (high-sky flight wide)
  // Scene 4: img2 (flight looking towards village)
  // Scene 5: img3 (the tumbling fall)
  // Scene 6: img4 (water splash & regret)
  const sceneImages = [null, img1, img1, img2, img2, img3, img4];

  for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
    const time = frame / FPS;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    // 1. TRUE SINUSOIDAL CROSS-DISSOLVE TRANSITIONS (NO CUT, NO BLACK DIP)
    const DISSOLVE_WINDOW = 0.8;
    const currentScene = Math.min(6, Math.floor(time / 10.0) + 1);
    const nextScene = Math.min(6, currentScene + 1);
    const dissolveStart = currentScene * 10.0 - DISSOLVE_WINDOW / 2;
    const dissolveEnd = currentScene * 10.0 + DISSOLVE_WINDOW / 2;

    if (time >= dissolveStart && time <= dissolveEnd && currentScene < 6) {
      // In transition between currentScene and nextScene
      const t = (time - dissolveStart) / DISSOLVE_WINDOW;
      const blend = 0.5 - 0.5 * Math.cos(t * Math.PI); // smooth sine ease

      // Outgoing scene
      ctx.save();
      ctx.globalAlpha = 1.0 - blend;
      drawSceneLayer(ctx, sceneImages[currentScene], time, currentScene);
      ctx.restore();

      // Incoming scene
      ctx.save();
      ctx.globalAlpha = blend;
      drawSceneLayer(ctx, sceneImages[nextScene], time, nextScene);
      ctx.restore();
    } else {
      // Inside active scene
      drawSceneLayer(ctx, sceneImages[currentScene], time, currentScene);
    }

    // 2. Continuous Floating Ambient Sunlight Particles
    ctx.save();
    for (const p of particles) {
      const curY = (p.y - (time * p.speedY * 35)) % HEIGHT;
      const actualY = curY < 0 ? curY + HEIGHT : curY;
      const wobble = Math.sin(time * p.wobbleSpeed + p.x) * p.wobbleAmp;
      const actualX = (p.x + wobble + WIDTH) % WIDTH;
      const pulse = 0.7 + 0.3 * Math.sin(time * 1.8 + p.y);

      ctx.beginPath();
      ctx.arc(actualX, actualY, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = time < 35 ? `rgba(255, 235, 150, ${p.baseAlpha * pulse})` : `rgba(200, 230, 255, ${p.baseAlpha * pulse})`;
      ctx.shadowColor = time < 35 ? 'rgba(255, 215, 0, 0.5)' : 'rgba(120, 190, 255, 0.5)';
      ctx.shadowBlur = 6;
      ctx.fill();
    }
    ctx.restore();

    // 3. Volumetric Sunlight Shimmer
    const sunGrad = ctx.createLinearGradient(WIDTH * 0.85, 0, WIDTH * 0.15, HEIGHT * 0.55);
    const sunPulse = 0.05 + 0.02 * Math.sin(time * 1.2);
    if (time < 35) {
      sunGrad.addColorStop(0, `rgba(255, 245, 190, ${sunPulse * 1.6})`);
      sunGrad.addColorStop(0.5, `rgba(255, 215, 120, ${sunPulse * 0.7})`);
      sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      sunGrad.addColorStop(0, `rgba(210, 235, 255, ${sunPulse * 1.8})`);
      sunGrad.addColorStop(0.5, `rgba(140, 190, 255, ${sunPulse * 0.8})`);
      sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // 4. Cinematic Vignette
    const vignette = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    vignette.addColorStop(0, 'rgba(10, 16, 24, 0.48)');
    vignette.addColorStop(0.16, 'rgba(0, 0, 0, 0.03)');
    vignette.addColorStop(0.66, 'rgba(0, 0, 0, 0.03)');
    vignette.addColorStop(0.83, 'rgba(8, 14, 22, 0.70)');
    vignette.addColorStop(1.0, 'rgba(5, 10, 16, 0.95)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // 5. Top Series Header Badge
    ctx.save();
    drawGlassCard(
      ctx,
      WIDTH * 0.5 - 290, 68, 580, 68, 34,
      'rgba(14, 22, 32, 0.82)',
      'rgba(255, 215, 0, 0.65)',
      2
    );
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 30px DevanagariSangam';
    ctx.textAlign = 'center';
    ctx.fillText('✨ पंचतंत्र कथाएं • कछुआ और हंस', WIDTH * 0.5, 114);
    ctx.restore();

    // 6. Narrative Subtitle Cards across 6 Scenes
    ctx.save();
    ctx.textAlign = 'center';

    const cardW = 960;
    const cardH = 175;
    const cardX = (WIDTH - cardW) / 2;
    const cardY = HEIGHT - 380;

    if (currentScene === 1) {
      drawGlassCard(ctx, cardX, cardY, cardW, cardH, 32, 'rgba(16, 20, 28, 0.88)', 'rgba(255, 255, 255, 0.22)', 2);
      ctx.font = 'bold 40px DevanagariSangam';
      ctx.fillStyle = '#FFDD55';
      ctx.fillText('भीषण सूखे से सरोवर सूखने लगा...', WIDTH * 0.5, cardY + 70);
      ctx.font = 'bold 36px DevanagariSangam';
      ctx.fillStyle = '#66CCFF';
      ctx.fillText('हंसों ने दोस्त कछुए को बचाने की योजना बनाई!', WIDTH * 0.5, cardY + 130);
    } else if (currentScene === 2) {
      drawGlassCard(ctx, cardX, cardY, cardW, cardH, 32, 'rgba(18, 24, 34, 0.90)', 'rgba(255, 215, 0, 0.4)', 2);
      ctx.font = 'bold 40px DevanagariSangam';
      ctx.fillStyle = '#FFD700';
      ctx.fillText('कछुए के मुँह में लकड़ी देकर दी चेतावनी—', WIDTH * 0.5, cardY + 70);
      ctx.font = 'bold 36px DevanagariSangam';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('“चाहे जो हो जाए, रास्ते में मुँह मत खोलना!”', WIDTH * 0.5, cardY + 130);
    } else if (currentScene === 3) {
      drawGlassCard(ctx, cardX, cardY, cardW, cardH, 32, 'rgba(16, 26, 24, 0.90)', 'rgba(85, 255, 170, 0.4)', 2);
      ctx.font = 'bold 40px DevanagariSangam';
      ctx.fillStyle = '#55FFAA';
      ctx.fillText('नीले गगन में कछुए को लेकर उड़ चले हंस!', WIDTH * 0.5, cardY + 70);
      ctx.font = 'bold 36px DevanagariSangam';
      ctx.fillStyle = '#FFDD55';
      ctx.fillText('ऊँचे बादलों से हरी घाटियाँ देख कछुआ इतराया!', WIDTH * 0.5, cardY + 130);
    } else if (currentScene === 4) {
      drawGlassCard(ctx, cardX, cardY, cardW, cardH, 32, 'rgba(22, 18, 30, 0.90)', 'rgba(200, 150, 255, 0.4)', 2);
      ctx.font = 'bold 40px DevanagariSangam';
      ctx.fillStyle = '#FFAA55';
      ctx.fillText('गाँव के ऊपर से गुजरे तो लोग हँसने लगे—', WIDTH * 0.5, cardY + 70);
      ctx.font = 'bold 36px DevanagariSangam';
      ctx.fillStyle = '#FF8888';
      ctx.fillText('“अरे देखो, आसमान में कछुआ उड़ रहा है!”', WIDTH * 0.5, cardY + 130);
    } else if (currentScene === 5) {
      drawGlassCard(ctx, cardX, cardY, cardW, cardH, 32, 'rgba(28, 16, 20, 0.92)', 'rgba(255, 85, 85, 0.45)', 2);
      ctx.font = 'bold 40px DevanagariSangam';
      ctx.fillStyle = '#FF5555';
      ctx.fillText('मज़ाक सुनकर घमंडी कछुए से रहा न गया!', WIDTH * 0.5, cardY + 70);
      ctx.font = 'bold 36px DevanagariSangam';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('जैसे ही मुँह खोला, लकड़ी छूटी और वह गिरा!', WIDTH * 0.5, cardY + 130);
    } else {
      // Scene 6: Moral & Subscribe Callout
      if (time < 55.0) {
        drawGlassCard(ctx, cardX, cardY - 30, cardW, 210, 36, 'rgba(18, 25, 34, 0.94)', 'rgba(255, 215, 0, 0.85)', 3);
        ctx.font = 'bold 32px DevanagariSangam';
        ctx.fillStyle = '#FFD700';
        ctx.fillText('📖 पंचतंत्र की अमर सीख', WIDTH * 0.5, cardY + 40);
        ctx.font = 'bold 42px DevanagariSangam';
        ctx.fillStyle = '#55FFAA';
        ctx.fillText('“समय पर मौन रहना ही बुद्धिमानी है,', WIDTH * 0.5, cardY + 105);
        ctx.fillText('बड़बोलापन केवल विनाश लाता है!”', WIDTH * 0.5, cardY + 165);
      } else {
        const pulse = Math.sin((time - 55.0) * 8) * 6;
        drawGlassCard(
          ctx,
          cardX - pulse, cardY - 20 - pulse, cardW + pulse * 2, 190 + pulse * 2, 36,
          'rgba(220, 25, 25, 0.95)',
          'rgba(255, 255, 255, 0.95)',
          3
        );
        ctx.font = 'bold 42px DevanagariSangam';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('🔔 ऐसी और ज्ञानवर्धक कहानियों के लिए', WIDTH * 0.5, cardY + 55);
        ctx.font = 'bold 46px DevanagariSangam';
        ctx.fillStyle = '#FFEC44';
        ctx.fillText('चैनल को अभी सब्सक्राइब करें! ✨', WIDTH * 0.5, cardY + 125);
      }
    }
    ctx.restore();

    // 7. Write frame to ffmpeg
    const buf = canvas.data();
    const canContinue = ffmpeg.stdin.write(buf);
    if (!canContinue) {
      await new Promise(resolve => ffmpeg.stdin.once('drain', resolve));
    }

    if (frame % 180 === 0 || frame === TOTAL_FRAMES - 1) {
      console.log(`Rendered frame ${frame}/${TOTAL_FRAMES} (${((frame / TOTAL_FRAMES) * 100).toFixed(0)}%)`);
    }
  }

  ffmpeg.stdin.end();

  await new Promise((resolve, reject) => {
    ffmpeg.on('close', (code) => {
      if (code === 0) {
        console.log(`\n🎉 60-Second Master Video Rendered Successfully: ${outputFile}`);
        resolve();
      } else {
        reject(new Error(`ffmpeg exited with code ${code}`));
      }
    });
  });
}

render().catch(err => {
  console.error('Fatal render error:', err);
  process.exit(1);
});
