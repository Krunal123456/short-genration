import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const WIDTH = 720;
const HEIGHT = 1280;
const FPS = 30;
const TOTAL_DURATION = 30;
const TOTAL_FRAMES = TOTAL_DURATION * FPS; // 900 frames

async function render() {
  console.log(`Starting 'The Yellow Umbrella' Ghibli Short Render (${TOTAL_FRAMES} frames)...`);

  const img1 = await loadImage('temp_render/yellow_umbrella_images/scene1.jpg');
  const img2 = await loadImage('temp_render/yellow_umbrella_images/scene2.jpg');
  const img3 = await loadImage('temp_render/yellow_umbrella_images/scene3.jpg');

  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  const outputFile = 'output/the_yellow_umbrella_ghibli_short_9_16.mp4';
  const audioFile = 'temp_render/yellow_umbrella_audio/yellow_umbrella_master_mix.wav';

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

  for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
    const time = frame / FPS;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    let currentImg = img1;
    let sceneTime = time;
    let sceneIdx = 1;

    if (time < 10) {
      currentImg = img1;
      sceneTime = time;
      sceneIdx = 1;
    } else if (time < 20) {
      currentImg = img2;
      sceneTime = time - 10;
      sceneIdx = 2;
    } else {
      currentImg = img3;
      sceneTime = time - 20;
      sceneIdx = 3;
    }

    // 1. Ken Burns Camera Movement
    ctx.save();
    let scale = 1.05;
    let dx = 0;
    let dy = 0;

    if (sceneIdx === 1) {
      // Gentle downward push-in towards the sheltered platform
      scale = 1.05 + (sceneTime / 10) * 0.12;
      dy = -(sceneTime / 10) * 35;
    } else if (sceneIdx === 2) {
      // Upward glide into the yellow umbrella dome and faces
      scale = 1.08 + (sceneTime / 10) * 0.10;
      dy = 20 - (sceneTime / 10) * 45;
    } else if (sceneIdx === 3) {
      // Panoramic slow push-in towards the glowing sunset ocean
      scale = 1.06 + (sceneTime / 10) * 0.14;
      dy = -(sceneTime / 10) * 25;
    }

    const drawW = WIDTH * scale;
    const drawH = HEIGHT * scale;
    const drawX = (WIDTH - drawW) / 2 + dx;
    const drawY = (HEIGHT - drawH) / 2 + dy;

    ctx.drawImage(currentImg, drawX, drawY, drawW, drawH);
    ctx.restore();

    // 2. Cinematic Vignette Gradient
    const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    grad.addColorStop(0, 'rgba(10, 20, 25, 0.40)');
    grad.addColorStop(0.18, 'rgba(0, 0, 0, 0.05)');
    grad.addColorStop(0.70, 'rgba(0, 0, 0, 0.05)');
    grad.addColorStop(0.85, 'rgba(10, 15, 25, 0.65)');
    grad.addColorStop(1, 'rgba(5, 10, 20, 0.90)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // 3. Top Header Series Pill
    ctx.save();
    drawRoundedRect(ctx, 36, 48, 410, 48, 24, 'rgba(15, 25, 30, 0.75)', 'rgba(255, 215, 0, 0.5)', 2);
    ctx.fillStyle = '#FFD54F';
    ctx.font = 'bold 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('☔ THE YELLOW UMBRELLA · GHIBLI', 241, 79);
    ctx.restore();

    // 4. Poetic Subtitles and Captions
    ctx.save();
    ctx.textAlign = 'center';

    if (sceneIdx === 1) {
      drawRoundedRect(ctx, 40, 970, 640, 125, 24, 'rgba(12, 18, 25, 0.85)', 'rgba(255, 255, 255, 0.2)', 1.5);
      if (sceneTime < 4.5) {
        ctx.font = 'bold 27px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillStyle = '#FFE082';
        ctx.fillText('"They say summer rain only falls', 360, 1022);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('when the sky has a secret to share..."', 360, 1062);
      } else {
        ctx.font = 'bold 27px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('"And on that windy Tuesday,', 360, 1022);
        ctx.fillStyle = '#80DEEA';
        ctx.fillText('I had no umbrella."', 360, 1062);
      }
    } else if (sceneIdx === 2) {
      drawRoundedRect(ctx, 40, 970, 640, 125, 24, 'rgba(12, 18, 25, 0.85)', 'rgba(255, 255, 255, 0.2)', 1.5);
      if (sceneTime < 4.8) {
        ctx.font = 'bold 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillStyle = '#FFF59D';
        ctx.fillText('"Without a word, the storm disappeared', 360, 1022);
        ctx.fillStyle = '#FFD54F';
        ctx.fillText('behind bright yellow canvas."', 360, 1062);
      } else {
        ctx.font = 'bold 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('"For the first time all year,', 360, 1022);
        ctx.fillStyle = '#A7FFEB';
        ctx.fillText('I forgot where I was rushing to."', 360, 1062);
      }
    } else if (sceneIdx === 3) {
      if (sceneTime < 4.5) {
        drawRoundedRect(ctx, 40, 970, 640, 125, 24, 'rgba(12, 18, 25, 0.85)', 'rgba(255, 255, 255, 0.2)', 1.5);
        ctx.font = 'bold 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('"The train came and went.', 360, 1022);
        ctx.fillStyle = '#FFD54F';
        ctx.fillText('Some destinations aren\'t on a map."', 360, 1062);
      } else if (sceneTime < 7.5) {
        drawRoundedRect(ctx, 40, 950, 640, 150, 26, 'rgba(20, 25, 35, 0.92)', 'rgba(255, 215, 0, 0.85)', 2.5);
        ctx.font = 'bold 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillStyle = '#FFE082';
        ctx.fillText('✨ HILLTOP MEMORIES', 360, 998);
        ctx.font = 'italic bold 31px Georgia, serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('“I think my train can wait.”', 360, 1058);
      } else {
        const pulse = Math.sin(sceneTime * 8) * 3;
        drawRoundedRect(ctx, 50 - pulse, 960 - pulse, 620 + pulse * 2, 135 + pulse * 2, 28, 'rgba(220, 38, 38, 0.95)', 'rgba(255, 255, 255, 0.9)', 3);
        ctx.font = 'bold 30px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('🔔 Hit Subscribe for more stories', 360, 1018);
        ctx.font = 'bold 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillStyle = '#FFF59D';
        ctx.fillText('worth pausing for ✨', 360, 1060);
      }
    }
    ctx.restore();

    // 5. Pipe frame to ffmpeg with drain backpressure handling
    const buf = canvas.data();
    const canContinue = ffmpeg.stdin.write(buf);
    if (!canContinue) {
      await new Promise(resolve => ffmpeg.stdin.once('drain', resolve));
    }

    if (frame % 90 === 0 || frame === TOTAL_FRAMES - 1) {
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
