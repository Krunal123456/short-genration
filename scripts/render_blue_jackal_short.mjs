import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const WIDTH = 720;
const HEIGHT = 1280;
const FPS = 30;
const TOTAL_DURATION = 50; // 50 seconds
const TOTAL_FRAMES = TOTAL_DURATION * FPS; // 1500 frames

// Register Devanagari Font
GlobalFonts.registerFromPath('/System/Library/Fonts/Supplemental/Devanagari Sangam MN.ttc', 'DevanagariSangam');

async function render() {
  console.log(`Starting Blue Jackal (नीला सियार) 50s Ghibli Short Render (${TOTAL_FRAMES} frames)...`);

  const img1 = await loadImage('temp_render/blue_jackal_images/scene1.jpg');
  const img2 = await loadImage('temp_render/blue_jackal_images/scene2.jpg');
  const img3 = await loadImage('temp_render/blue_jackal_images/scene3.jpg');
  const img4 = await loadImage('temp_render/blue_jackal_images/scene4.jpg');
  const img5 = await loadImage('temp_render/blue_jackal_images/scene5.jpg');

  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  const outputFile = 'output/panchatantra_neela_siyaar_9_16.mp4';
  const audioFile = 'temp_render/blue_jackal_audio/blue_jackal_master_mix.wav';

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
    '-crf', '18',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    outputFile
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  ffmpeg.stdin.on('error', (err) => {
    console.error('ffmpeg stdin error:', err);
  });

  function drawRoundedRect(ctx, x, y, width, height, radius, fillStyle, strokeStyle, lineWidth) {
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
    if (fillStyle) {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
    if (strokeStyle && lineWidth) {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
    ctx.restore();
  }

  const images = [img1, img2, img3, img4, img5];

  for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
    const time = frame / FPS;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    const sceneIdx = Math.min(4, Math.floor(time / 10)); // 0, 1, 2, 3, 4
    const sceneTime = time - sceneIdx * 10;
    const currentImg = images[sceneIdx];

    // 1. Ken Burns Cinematic Camera Motion
    ctx.save();
    let scale = 1.05;
    let dx = 0;
    let dy = 0;

    if (sceneIdx === 0) {
      // Village entry: subtle pan left-to-right with slow zoom
      scale = 1.05 + (sceneTime / 10) * 0.10;
      dx = -20 + (sceneTime / 10) * 40;
    } else if (sceneIdx === 1) {
      // Indigo vat: push in to the brilliant blue jackal
      scale = 1.06 + (sceneTime / 10) * 0.14;
      dy = -(sceneTime / 10) * 35;
    } else if (sceneIdx === 2) {
      // Throne in jungle: slow tilt up from bowing beasts to throne
      scale = 1.08 + (sceneTime / 10) * 0.10;
      dy = 30 - (sceneTime / 10) * 60;
    } else if (sceneIdx === 3) {
      // Full moon night: slow push toward the moon and ridge
      scale = 1.05 + (sceneTime / 10) * 0.12;
      dy = -(sceneTime / 10) * 40;
    } else if (sceneIdx === 4) {
      // Climax & reveal: dramatic dynamic zoom on howling jackal
      scale = 1.08 + (sceneTime / 10) * 0.16;
      dy = -(sceneTime / 10) * 30;
    }

    const drawW = WIDTH * scale;
    const drawH = HEIGHT * scale;
    const drawX = (WIDTH - drawW) / 2 + dx;
    const drawY = (HEIGHT - drawH) / 2 + dy;

    ctx.drawImage(currentImg, drawX, drawY, drawW, drawH);
    ctx.restore();

    // 2. Cinematic Vignette
    const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    grad.addColorStop(0, 'rgba(10, 15, 20, 0.45)');
    grad.addColorStop(0.18, 'rgba(0, 0, 0, 0.05)');
    grad.addColorStop(0.68, 'rgba(0, 0, 0, 0.05)');
    grad.addColorStop(0.85, 'rgba(5, 10, 15, 0.65)');
    grad.addColorStop(1, 'rgba(5, 10, 15, 0.92)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // 3. Top Series Header Badge
    ctx.save();
    drawRoundedRect(ctx, 36, 48, 410, 50, 25, 'rgba(15, 25, 30, 0.78)', 'rgba(255, 215, 0, 0.55)', 2);
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 22px DevanagariSangam';
    ctx.textAlign = 'center';
    ctx.fillText('✨ पंचतंत्र कथाएं • नीला सियार', 241, 81);
    ctx.restore();

    // 4. Subtitle & Narrative Text Boxes
    ctx.save();
    ctx.textAlign = 'center';

    if (sceneIdx === 0) {
      if (sceneTime < 5.0) {
        drawRoundedRect(ctx, 40, 960, 640, 130, 24, 'rgba(15, 20, 25, 0.85)', 'rgba(255, 255, 255, 0.2)', 1.5);
        ctx.font = 'bold 30px DevanagariSangam';
        ctx.fillStyle = '#FFDD55';
        ctx.fillText('भूख से व्याकुल एक सियार,', 360, 1015);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('भोजन की तलाश में गांव में जा पहुंचा...', 360, 1058);
      } else {
        drawRoundedRect(ctx, 40, 960, 640, 130, 24, 'rgba(15, 20, 25, 0.85)', 'rgba(255, 255, 255, 0.2)', 1.5);
        ctx.font = 'bold 29px DevanagariSangam';
        ctx.fillStyle = '#FFAA55';
        ctx.fillText('कुत्तों के भौंकने से डरकर,', 360, 1015);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('वह रंगरेज के घर में जा छुपा!', 360, 1058);
      }
    } else if (sceneIdx === 1) {
      if (sceneTime < 5.0) {
        drawRoundedRect(ctx, 40, 960, 640, 130, 24, 'rgba(15, 20, 25, 0.85)', 'rgba(255, 255, 255, 0.2)', 1.5);
        ctx.font = 'bold 29px DevanagariSangam';
        ctx.fillStyle = '#66CCFF';
        ctx.fillText('जान बचाने के लिए वह', 360, 1015);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('नीले रंग के बड़े हौद में जा गिरा!', 360, 1058);
      } else {
        drawRoundedRect(ctx, 40, 960, 640, 130, 24, 'rgba(15, 20, 25, 0.85)', 'rgba(255, 255, 255, 0.2)', 1.5);
        ctx.font = 'bold 29px DevanagariSangam';
        ctx.fillStyle = '#55FFAA';
        ctx.fillText('सुबह निकला तो सिर से पैर तक', 360, 1015);
        ctx.fillStyle = '#FFD700';
        ctx.fillText('चमकीले नीले रंग में रंगा हुआ था!', 360, 1058);
      }
    } else if (sceneIdx === 2) {
      if (sceneTime < 5.0) {
        drawRoundedRect(ctx, 40, 960, 640, 130, 24, 'rgba(15, 20, 25, 0.85)', 'rgba(255, 255, 255, 0.2)', 1.5);
        ctx.font = 'bold 29px DevanagariSangam';
        ctx.fillStyle = '#FFD700';
        ctx.fillText('जंगल में शेर, बाघ और हाथी,', 360, 1015);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('उसे कोई दिव्य प्राणी समझ बैठे!', 360, 1058);
      } else {
        drawRoundedRect(ctx, 40, 960, 640, 130, 24, 'rgba(15, 20, 25, 0.85)', 'rgba(255, 255, 255, 0.2)', 1.5);
        ctx.font = 'bold 29px DevanagariSangam';
        ctx.fillStyle = '#55FFAA';
        ctx.fillText('सबने हाथ जोड़कर झुकते हुए,', 360, 1015);
        ctx.fillStyle = '#FFDD55';
        ctx.fillText('नीले सियार को जंगल का राजा बना दिया!', 360, 1058);
      }
    } else if (sceneIdx === 3) {
      if (sceneTime < 5.0) {
        drawRoundedRect(ctx, 40, 960, 640, 130, 24, 'rgba(15, 20, 25, 0.85)', 'rgba(255, 255, 255, 0.2)', 1.5);
        ctx.font = 'bold 29px DevanagariSangam';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('एक पूर्णिमा की चांदनी रात,', 360, 1015);
        ctx.fillStyle = '#FFAA55';
        ctx.fillText('दूर सियारों का झुंड हुआं-हुआं करने लगा...', 360, 1058);
      } else {
        drawRoundedRect(ctx, 40, 960, 640, 130, 24, 'rgba(15, 20, 25, 0.85)', 'rgba(255, 255, 255, 0.2)', 1.5);
        ctx.font = 'bold 29px DevanagariSangam';
        ctx.fillStyle = '#FF6666';
        ctx.fillText('अपनी जन्मजात फितरत के आगे,', 360, 1015);
        ctx.fillStyle = '#FFDD55';
        ctx.fillText('नीला सियार भी खुद को रोक न सका!', 360, 1058);
      }
    } else if (sceneIdx === 4) {
      if (sceneTime < 4.0) {
        drawRoundedRect(ctx, 40, 960, 640, 130, 24, 'rgba(15, 20, 25, 0.85)', 'rgba(255, 255, 255, 0.2)', 1.5);
        ctx.font = 'bold 29px DevanagariSangam';
        ctx.fillStyle = '#FF5555';
        ctx.fillText('आवाज़ सुनते ही सारा भ्रम टूट गया!', 360, 1015);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('जानवरों ने गुस्से में उसे जंगल से भगा दिया!', 360, 1058);
      } else if (sceneTime < 7.5) {
        // Big Moral Box
        drawRoundedRect(ctx, 40, 940, 640, 160, 28, 'rgba(20, 25, 30, 0.94)', 'rgba(255, 215, 0, 0.85)', 3);
        ctx.font = 'bold 24px DevanagariSangam';
        ctx.fillStyle = '#FFD700';
        ctx.fillText('📖 पंचतंत्र की अमर सीख', 360, 988);
        ctx.font = 'bold 31px DevanagariSangam';
        ctx.fillStyle = '#55FFAA';
        ctx.fillText('“ढोंग से सम्मान नहीं मिलता, सच सामने आ ही जाता है!”', 360, 1050);
      } else {
        // Subscribe CTA Box
        const pulse = Math.sin(sceneTime * 8) * 4;
        drawRoundedRect(ctx, 50 - pulse, 950 - pulse, 620 + pulse * 2, 140 + pulse * 2, 30, 'rgba(230, 30, 30, 0.95)', 'rgba(255, 255, 255, 0.9)', 3);
        ctx.font = 'bold 32px DevanagariSangam';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('🔔 ऐसी और ज्ञानवर्धक कहानियों के लिए', 360, 1010);
        ctx.font = 'bold 30px DevanagariSangam';
        ctx.fillStyle = '#FFEC44';
        ctx.fillText('अभी सब्सक्राइब करें!', 360, 1056);
      }
    }
    ctx.restore();

    // 5. Pipe frame to ffmpeg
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
        console.log(`Render completed successfully: ${outputFile}`);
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
