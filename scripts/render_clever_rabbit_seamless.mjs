import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

// Full HD Vertical
const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
const TOTAL_DURATION = 52.0; // 52.0 seconds
const TOTAL_FRAMES = Math.round(TOTAL_DURATION * FPS); // 1560 frames

// Register Font
GlobalFonts.registerFromPath('/System/Library/Fonts/Supplemental/Devanagari Sangam MN.ttc', 'DevanagariSangam');

// Generate 40 golden dust particles
const particles = [];
for (let i = 0; i < 40; i++) {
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
  console.log(`🎬 Rendering Seamless Continuous Panchatantra Short (${WIDTH}x${HEIGHT} @ ${FPS}fps, ${TOTAL_FRAMES} frames)...`);

  const img1 = await loadImage('temp_render/panchatantra_images/scene1.jpg'); // Rabbit & Lion standoff
  const img2 = await loadImage('temp_render/panchatantra_images/scene2.jpg'); // Forest path to well
  const img3 = await loadImage('temp_render/panchatantra_images/scene3.jpg'); // Well reflection & leap

  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  const outputFile = 'output/panchatantra_clever_rabbit_seamless_52s.mp4';
  const audioFile = 'temp_render/clever_rabbit_audio/clever_rabbit_master_mix.wav';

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

  // Draw a specific scene with continuous camera parameters
  function drawSceneLayer(ctx, img, time, sceneNum) {
    ctx.save();
    let scale = 1.05;
    let dx = 0;
    let dy = 0;

    if (sceneNum === 1) {
      // Scene 1: Stand-off (0 to 21s)
      // Slow majestic push from wide toward rabbit & lion
      const p = Math.min(1.0, time / 21.0);
      const ease = p < 0.5 ? 2 * p * p : -1 + (4 - 2 * p) * p;
      scale = 1.05 + ease * 0.16;
      dx = -20 + ease * 35;
      dy = -ease * 30;
    } else if (sceneNum === 2) {
      // Scene 2: Forest March (21s to 31.5s)
      // Continuous tracking pan along the forest path
      const p = Math.max(0, Math.min(1.0, (time - 20.0) / 12.0));
      scale = 1.08 + p * 0.12;
      dx = -45 + p * 80;
      dy = -15 + p * 25;
    } else if (sceneNum === 3) {
      // Scene 3: Well Reflection & Leap (31.5s to 52s)
      // Dramatic dynamic zoom into the deep stone well
      const p = Math.max(0, Math.min(1.0, (time - 31.0) / 21.0));
      scale = 1.08 + p * 0.18;
      dx = 20 - p * 35;
      dy = -40 - p * 35;
    }

    const drawW = WIDTH * scale;
    const drawH = HEIGHT * scale;
    const drawX = (WIDTH - drawW) / 2 + dx;
    const drawY = (HEIGHT - drawH) / 2 + dy;

    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    ctx.restore();
  }

  for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
    const time = frame / FPS;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    // 1. SEAMLESS DISSOLVE TRANSITIONS (NO PAUSE, NO BLACK FLASH)
    // Scene 1: 0 to 21.0s
    // Transition 1 -> 2: 20.4s to 21.2s (0.8s crossfade)
    // Scene 2: 21.0 to 31.5s
    // Transition 2 -> 3: 31.0s to 31.8s (0.8s crossfade)
    // Scene 3: 31.5 to 52.0s

    const t1Start = 20.4;
    const t1End = 21.2;
    const t2Start = 31.0;
    const t2End = 31.8;

    if (time < t1Start) {
      // Solely Scene 1
      drawSceneLayer(ctx, img1, time, 1);
    } else if (time >= t1Start && time <= t1End) {
      // Smooth Dissolve: Scene 1 -> Scene 2
      const t = (time - t1Start) / (t1End - t1Start);
      const blend = 0.5 - 0.5 * Math.cos(t * Math.PI); // smooth sinusoidal ease

      // Outgoing Scene 1
      ctx.save();
      ctx.globalAlpha = 1.0 - blend;
      drawSceneLayer(ctx, img1, time, 1);
      ctx.restore();

      // Incoming Scene 2
      ctx.save();
      ctx.globalAlpha = blend;
      drawSceneLayer(ctx, img2, time, 2);
      ctx.restore();
    } else if (time > t1End && time < t2Start) {
      // Solely Scene 2
      drawSceneLayer(ctx, img2, time, 2);
    } else if (time >= t2Start && time <= t2End) {
      // Smooth Dissolve: Scene 2 -> Scene 3
      const t = (time - t2Start) / (t2End - t2Start);
      const blend = 0.5 - 0.5 * Math.cos(t * Math.PI);

      // Outgoing Scene 2
      ctx.save();
      ctx.globalAlpha = 1.0 - blend;
      drawSceneLayer(ctx, img2, time, 2);
      ctx.restore();

      // Incoming Scene 3
      ctx.save();
      ctx.globalAlpha = blend;
      drawSceneLayer(ctx, img3, time, 3);
      ctx.restore();
    } else {
      // Solely Scene 3
      drawSceneLayer(ctx, img3, time, 3);
    }

    // 2. Continuous Golden Light Particles
    ctx.save();
    for (const p of particles) {
      const curY = (p.y - (time * p.speedY * 35)) % HEIGHT;
      const actualY = curY < 0 ? curY + HEIGHT : curY;
      const wobble = Math.sin(time * p.wobbleSpeed + p.x) * p.wobbleAmp;
      const actualX = (p.x + wobble + WIDTH) % WIDTH;
      const pulse = 0.7 + 0.3 * Math.sin(time * 1.8 + p.y);

      ctx.beginPath();
      ctx.arc(actualX, actualY, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 235, 150, ${p.baseAlpha * pulse})`;
      ctx.shadowColor = 'rgba(255, 215, 0, 0.5)';
      ctx.shadowBlur = 6;
      ctx.fill();
    }
    ctx.restore();

    // 3. Volumetric Sunbeam Overlay
    const sunGrad = ctx.createLinearGradient(WIDTH * 0.85, 0, WIDTH * 0.15, HEIGHT * 0.55);
    const sunPulse = 0.05 + 0.02 * Math.sin(time * 1.2);
    sunGrad.addColorStop(0, `rgba(255, 245, 190, ${sunPulse * 1.6})`);
    sunGrad.addColorStop(0.5, `rgba(255, 215, 120, ${sunPulse * 0.7})`);
    sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // 4. Cinematic Vignette (Soft borders)
    const vignette = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    vignette.addColorStop(0, 'rgba(12, 18, 24, 0.48)');
    vignette.addColorStop(0.16, 'rgba(0, 0, 0, 0.03)');
    vignette.addColorStop(0.66, 'rgba(0, 0, 0, 0.03)');
    vignette.addColorStop(0.83, 'rgba(8, 14, 20, 0.70)');
    vignette.addColorStop(1.0, 'rgba(6, 10, 16, 0.95)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // 5. Top Series Header Badge
    ctx.save();
    drawGlassCard(
      ctx,
      WIDTH * 0.5 - 280, 68, 560, 68, 34,
      'rgba(16, 22, 30, 0.82)',
      'rgba(255, 215, 0, 0.65)',
      2
    );
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 30px DevanagariSangam';
    ctx.textAlign = 'center';
    ctx.fillText('✨ पंचतंत्र कथाएं • चालाक खरगोश', WIDTH * 0.5, 114);
    ctx.restore();

    // 6. Narrative Subtitle Cards
    ctx.save();
    ctx.textAlign = 'center';

    const cardW = 960;
    const cardH = 175;
    const cardX = (WIDTH - cardW) / 2;
    const cardY = HEIGHT - 380;

    if (time < 10.5) {
      drawGlassCard(ctx, cardX, cardY, cardW, cardH, 32, 'rgba(16, 22, 30, 0.88)', 'rgba(255, 255, 255, 0.22)', 2);
      ctx.font = 'bold 42px DevanagariSangam';
      ctx.fillStyle = '#FFDD55';
      ctx.fillText('जंगल में एक घमंडी शेर का खौफ था...', WIDTH * 0.5, cardY + 70);
      ctx.font = 'bold 36px DevanagariSangam';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('नन्हे खरगोश ने अपनी अक्ल से उसे सबक सिखाने की ठानी!', WIDTH * 0.5, cardY + 130);
    } else if (time < 21.0) {
      drawGlassCard(ctx, cardX, cardY, cardW, cardH, 32, 'rgba(18, 24, 32, 0.90)', 'rgba(255, 215, 0, 0.4)', 2);
      ctx.font = 'bold 40px DevanagariSangam';
      ctx.fillStyle = '#55FFAA';
      ctx.fillText('खरगोश बोला—"महाराज! रास्ते में', WIDTH * 0.5, cardY + 70);
      ctx.font = 'bold 36px DevanagariSangam';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('मुझसे बड़ा एक और शेर मिल गया!"', WIDTH * 0.5, cardY + 130);
    } else if (time < 31.5) {
      drawGlassCard(ctx, cardX, cardY, cardW, cardH, 32, 'rgba(24, 16, 20, 0.90)', 'rgba(255, 100, 100, 0.4)', 2);
      ctx.font = 'bold 40px DevanagariSangam';
      ctx.fillStyle = '#FF6666';
      ctx.fillText('क्रोध में अंधा शेर दहाड़ा—"मुझे उसके पास ले चलो!"', WIDTH * 0.5, cardY + 70);
      ctx.font = 'bold 36px DevanagariSangam';
      ctx.fillStyle = '#FFAA55';
      ctx.fillText('खरगोश उसे पुराने और गहरे कुएं की ओर ले गया...', WIDTH * 0.5, cardY + 130);
    } else if (time < 42.0) {
      drawGlassCard(ctx, cardX, cardY, cardW, cardH, 32, 'rgba(16, 20, 28, 0.90)', 'rgba(100, 200, 255, 0.4)', 2);
      ctx.font = 'bold 40px DevanagariSangam';
      ctx.fillStyle = '#66CCFF';
      ctx.fillText('शेर ने कुएं में अपनी ही परछाई देखी,', WIDTH * 0.5, cardY + 70);
      ctx.font = 'bold 38px DevanagariSangam';
      ctx.fillStyle = '#FFDD55';
      ctx.fillText('और दहाड़ते हुए सीधे पानी में कूद पड़ा!', WIDTH * 0.5, cardY + 130);
    } else {
      // Grand Finale
      if (time < 47.0) {
        drawGlassCard(ctx, cardX, cardY - 30, cardW, 210, 36, 'rgba(18, 25, 32, 0.94)', 'rgba(255, 215, 0, 0.85)', 3);
        ctx.font = 'bold 32px DevanagariSangam';
        ctx.fillStyle = '#FFD700';
        ctx.fillText('📖 पंचतंत्र की अमर सीख', WIDTH * 0.5, cardY + 40);
        ctx.font = 'bold 46px DevanagariSangam';
        ctx.fillStyle = '#55FFAA';
        ctx.fillText('“ताकत से बड़ी हमेशा अक्ल होती है!”', WIDTH * 0.5, cardY + 120);
      } else {
        const pulse = Math.sin((time - 47.0) * 8) * 6;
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

    if (frame % 150 === 0 || frame === TOTAL_FRAMES - 1) {
      console.log(`Rendered frame ${frame}/${TOTAL_FRAMES} (${((frame / TOTAL_FRAMES) * 100).toFixed(0)}%)`);
    }
  }

  ffmpeg.stdin.end();

  await new Promise((resolve, reject) => {
    ffmpeg.on('close', (code) => {
      if (code === 0) {
        console.log(`\n🎉 Seamless 52-Second Master Video Rendered: ${outputFile}`);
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
