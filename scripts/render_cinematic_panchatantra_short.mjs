import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

// Full HD Vertical
const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
const TOTAL_DURATION = 55.0; // 55 seconds
const TOTAL_FRAMES = Math.round(TOTAL_DURATION * FPS); // 1650 frames

// Register High Quality Font
GlobalFonts.registerFromPath('/System/Library/Fonts/Supplemental/Devanagari Sangam MN.ttc', 'DevanagariSangam');

// Generate 45 deterministic atmospheric particles
const particles = [];
for (let i = 0; i < 45; i++) {
  particles.push({
    x: (i * 97) % WIDTH,
    y: (i * 137) % HEIGHT,
    radius: 1.5 + ((i * 3) % 4.5),
    speedY: 0.4 + ((i * 7) % 0.8),
    wobbleSpeed: 0.8 + ((i * 5) % 1.2),
    wobbleAmp: 15 + ((i * 11) % 25),
    baseAlpha: 0.15 + ((i * 13) % 0.35)
  });
}

async function render() {
  console.log(`🎬 Starting 55-Second Cinematic Panchatantra Render (${WIDTH}x${HEIGHT} @ ${FPS}fps, ${TOTAL_FRAMES} frames)...`);

  // Master Ghibli images
  const img1 = await loadImage('temp_render/monkey_croc_images/scene1.jpg'); // River Ride
  const img2 = await loadImage('temp_render/monkey_croc_images/scene2.jpg'); // Clever Lie
  const img3 = await loadImage('temp_render/monkey_croc_images/scene3.jpg'); // High Tree Escape

  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  const outputFile = 'output/panchatantra_bandar_magarmach_cinematic_55s.mp4';
  const audioFile = 'temp_render/cinematic_panchatantra_audio/cinematic_master_mix.wav';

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
    '-b:a', '192k',
    '-shortest',
    outputFile
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  ffmpeg.stdin.on('error', (err) => {
    console.error('ffmpeg stdin error:', err);
  });

  // Helper for rounded glassy rect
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

    // Subtle drop shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;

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

  // Define 6 narrative shots across 55s
  // Shot 1: 0 - 9s (img1 wide push)
  // Shot 2: 9 - 18s (img1 macro croc focus)
  // Shot 3: 18 - 27.5s (img2 confrontation)
  // Shot 4: 27.5 - 36.5s (img2 panic & turn)
  // Shot 5: 36.5 - 46s (img3 canopy escape)
  // Shot 6: 46 - 55s (img3 moral finale)

  function getShotDetails(time) {
    if (time < 9.0) {
      return { shotIdx: 0, img: img1, shotTime: time, shotDur: 9.0 };
    } else if (time < 18.0) {
      return { shotIdx: 1, img: img1, shotTime: time - 9.0, shotDur: 9.0 };
    } else if (time < 27.5) {
      return { shotIdx: 2, img: img2, shotTime: time - 18.0, shotDur: 9.5 };
    } else if (time < 36.5) {
      return { shotIdx: 3, img: img2, shotTime: time - 27.5, shotDur: 9.0 };
    } else if (time < 46.0) {
      return { shotIdx: 4, img: img3, shotTime: time - 36.5, shotDur: 9.5 };
    } else {
      return { shotIdx: 5, img: img3, shotTime: time - 46.0, shotDur: 9.0 };
    }
  }

  for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
    const time = frame / FPS;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    const { shotIdx, img, shotTime, shotDur } = getShotDetails(time);
    const progress = Math.min(1.0, shotTime / shotDur);

    // Easing curve (cubic in-out)
    const ease = progress < 0.5 ? 4 * progress * progress * progress : 1 - Math.pow(-2 * progress + 2, 3) / 2;

    // 1. Multi-Shot Camera Geometry
    ctx.save();
    let scale = 1.05;
    let dx = 0;
    let dy = 0;

    if (shotIdx === 0) {
      // Shot 1: Wide Golden River Push
      scale = 1.05 + ease * 0.12;
      dy = -ease * 40;
    } else if (shotIdx === 1) {
      // Shot 2: Macro zoom into Crocodile's sly amber eyes
      scale = 1.25 + ease * 0.15;
      dx = -30 - ease * 40;
      dy = 40 + ease * 30;
    } else if (shotIdx === 2) {
      // Shot 3: Close confrontation (Monkey's witty reaction)
      scale = 1.12 + ease * 0.12;
      dx = 30 - ease * 40;
      dy = -20 - ease * 30;
    } else if (shotIdx === 3) {
      // Shot 4: Panoramic river pan towards distant bank
      scale = 1.08 + ease * 0.10;
      dx = -50 + ease * 90;
      dy = -10 + ease * 25;
    } else if (shotIdx === 4) {
      // Shot 5: High angle canopy push into the victorious monkey
      scale = 1.15 + ease * 0.18;
      dx = -15 + ease * 30;
      dy = -60 - ease * 45;
    } else {
      // Shot 6: Wide majestic finale
      scale = 1.06 + ease * 0.08;
      dy = -ease * 30;
    }

    const drawW = WIDTH * scale;
    const drawH = HEIGHT * scale;
    const drawX = (WIDTH - drawW) / 2 + dx;
    const drawY = (HEIGHT - drawH) / 2 + dy;

    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    ctx.restore();

    // 2. Cross-dissolve transition at shot boundaries (first 0.4s of each cut after shot 0)
    if (shotIdx > 0 && shotTime < 0.4) {
      const fadeAlpha = 1.0 - (shotTime / 0.4);
      ctx.fillStyle = `rgba(10, 15, 20, ${fadeAlpha * 0.55})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    // 3. Atmospheric Luminous Dust Particles
    ctx.save();
    for (const p of particles) {
      const curY = (p.y - (time * p.speedY * 40)) % HEIGHT;
      const actualY = curY < 0 ? curY + HEIGHT : curY;
      const wobble = Math.sin(time * p.wobbleSpeed + p.x) * p.wobbleAmp;
      const actualX = (p.x + wobble + WIDTH) % WIDTH;
      const pulse = 0.7 + 0.3 * Math.sin(time * 2 + p.y);

      ctx.beginPath();
      ctx.arc(actualX, actualY, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 230, 140, ${p.baseAlpha * pulse})`;
      ctx.shadowColor = 'rgba(255, 215, 0, 0.6)';
      ctx.shadowBlur = 8;
      ctx.fill();
    }
    ctx.restore();

    // 4. Volumetric Light Ray Shimmer (Soft Amber Highlights)
    const rayAlpha = 0.05 + 0.03 * Math.sin(time * 1.5);
    const sunGrad = ctx.createLinearGradient(WIDTH * 0.8, 0, WIDTH * 0.2, HEIGHT * 0.6);
    sunGrad.addColorStop(0, `rgba(255, 245, 180, ${rayAlpha * 1.8})`);
    sunGrad.addColorStop(0.5, `rgba(255, 210, 100, ${rayAlpha * 0.8})`);
    sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // 5. Cinematic Vignette (Dark borders for focus)
    const vignette = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    vignette.addColorStop(0, 'rgba(10, 15, 22, 0.52)');
    vignette.addColorStop(0.16, 'rgba(0, 0, 0, 0.03)');
    vignette.addColorStop(0.66, 'rgba(0, 0, 0, 0.03)');
    vignette.addColorStop(0.83, 'rgba(6, 12, 18, 0.72)');
    vignette.addColorStop(1.0, 'rgba(5, 10, 16, 0.96)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // 6. Top Series Glassmorphic Badge
    ctx.save();
    drawGlassCard(
      ctx,
      WIDTH * 0.5 - 280, 68, 560, 68, 34,
      'rgba(14, 22, 30, 0.82)',
      'rgba(255, 215, 0, 0.65)',
      2
    );
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 30px DevanagariSangam';
    ctx.textAlign = 'center';
    ctx.fillText('✨ पंचतंत्र कथाएं • बंदर और मगरमच्छ', WIDTH * 0.5, 114);
    ctx.restore();

    // 7. Dynamic Narrative Text & Subtitle Cards
    ctx.save();
    ctx.textAlign = 'center';

    const cardW = 960;
    const cardH = 175;
    const cardX = (WIDTH - cardW) / 2;
    const cardY = HEIGHT - 380;

    if (shotIdx === 0) {
      drawGlassCard(ctx, cardX, cardY, cardW, cardH, 32, 'rgba(14, 20, 28, 0.88)', 'rgba(255, 255, 255, 0.22)', 2);
      ctx.font = 'bold 42px DevanagariSangam';
      ctx.fillStyle = '#FFDD55';
      ctx.fillText('नदी के शांत जल में...', WIDTH * 0.5, cardY + 70);
      ctx.font = 'bold 36px DevanagariSangam';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('चतुर बंदर मगरमच्छ की पीठ पर सैर कर रहा था', WIDTH * 0.5, cardY + 130);
    } else if (shotIdx === 1) {
      drawGlassCard(ctx, cardX, cardY, cardW, cardH, 32, 'rgba(20, 15, 20, 0.90)', 'rgba(255, 120, 120, 0.4)', 2);
      ctx.font = 'bold 40px DevanagariSangam';
      ctx.fillStyle = '#FF6666';
      ctx.fillText('अचानक गहरे पानी में मगरमच्छ रुक गया!', WIDTH * 0.5, cardY + 70);
      ctx.font = 'bold 36px DevanagariSangam';
      ctx.fillStyle = '#FFAA55';
      ctx.fillText('उसकी आँखों में खौफनाक चालाकी तैरने लगी', WIDTH * 0.5, cardY + 130);
    } else if (shotIdx === 2) {
      drawGlassCard(ctx, cardX, cardY, cardW, cardH, 32, 'rgba(16, 22, 28, 0.90)', 'rgba(255, 215, 0, 0.35)', 2);
      ctx.font = 'bold 38px DevanagariSangam';
      ctx.fillStyle = '#FFAA55';
      ctx.fillText('मगरमच्छ बोला—"रानी को तुम्हारा कलेजा चाहिए!"', WIDTH * 0.5, cardY + 70);
      ctx.font = 'bold 36px DevanagariSangam';
      ctx.fillStyle = '#55FFAA';
      ctx.fillText('लेकिन चतुर बंदर तनिक भी नहीं घबराया...', WIDTH * 0.5, cardY + 130);
    } else if (shotIdx === 3) {
      drawGlassCard(ctx, cardX, cardY, cardW, cardH, 32, 'rgba(14, 24, 22, 0.90)', 'rgba(85, 255, 170, 0.4)', 2);
      ctx.font = 'bold 40px DevanagariSangam';
      ctx.fillStyle = '#55FFAA';
      ctx.fillText('बंदर मुस्कुराया—"अरे मूर्ख दोस्त!"', WIDTH * 0.5, cardY + 70);
      ctx.font = 'bold 36px DevanagariSangam';
      ctx.fillStyle = '#FFDD55';
      ctx.fillText('मेरा दिल तो जामुन के पेड़ पर टंगा है, चलो ले आएं!', WIDTH * 0.5, cardY + 130);
    } else if (shotIdx === 4) {
      drawGlassCard(ctx, cardX, cardY, cardW, cardH, 32, 'rgba(14, 20, 30, 0.90)', 'rgba(100, 200, 255, 0.4)', 2);
      ctx.font = 'bold 40px DevanagariSangam';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('किनारा आते ही बंदर ने छलांग लगाई,', WIDTH * 0.5, cardY + 70);
      ctx.font = 'bold 38px DevanagariSangam';
      ctx.fillStyle = '#55FFAA';
      ctx.fillText('और जामुन के ऊँचे पेड़ पर जा बैठा!', WIDTH * 0.5, cardY + 130);
    } else {
      // Finale: Moral + Subscribe Callout
      if (shotTime < 5.0) {
        drawGlassCard(ctx, cardX, cardY - 30, cardW, 210, 36, 'rgba(18, 25, 32, 0.94)', 'rgba(255, 215, 0, 0.85)', 3);
        ctx.font = 'bold 32px DevanagariSangam';
        ctx.fillStyle = '#FFD700';
        ctx.fillText('📖 पंचतंत्र की अमर सीख', WIDTH * 0.5, cardY + 40);
        ctx.font = 'bold 44px DevanagariSangam';
        ctx.fillStyle = '#55FFAA';
        ctx.fillText('“संकट में घबराहट नहीं,', WIDTH * 0.5, cardY + 105);
        ctx.fillText('हाज़िरजवाबी ही जान बचाती है!”', WIDTH * 0.5, cardY + 165);
      } else {
        const pulse = Math.sin(shotTime * 8) * 6;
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

    // 8. Stream buffer to ffmpeg
    const buf = canvas.data();
    const canContinue = ffmpeg.stdin.write(buf);
    if (!canContinue) {
      await new Promise(resolve => ffmpeg.stdin.once('drain', resolve));
    }

    if (frame % 150 === 0 || frame === TOTAL_FRAMES - 1) {
      console.log(`Frame ${frame}/${TOTAL_FRAMES} rendered (${((frame / TOTAL_FRAMES) * 100).toFixed(0)}%)`);
    }
  }

  ffmpeg.stdin.end();

  await new Promise((resolve, reject) => {
    ffmpeg.on('close', (code) => {
      if (code === 0) {
        console.log(`\n🎉 High-End 55-Second Cinematic Render Complete: ${outputFile}`);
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
