import {createCanvas, GlobalFonts} from '../stickman-video-director/skills/directing-stickman-videos/node_modules/@napi-rs/canvas/index.js';
import path from 'node:path';
import fs from 'node:fs';

const FONT_PATH = path.resolve('stickman-video-director/skills/directing-stickman-videos/assets/fonts/NotoSans.ttf');
GlobalFonts.registerFromPath(FONT_PATH, 'NotoSans');

const color = '#1E293B';
const green = '#10B981';
const gold = '#F59E0B';
const red = '#EF4444';

function drawThreeFriends() {
  const canvas = createCanvas(750, 520);
  const d = canvas.getContext('2d');

  // Reception desk
  d.fillStyle = '#F8FAFC';
  d.strokeStyle = color;
  d.lineWidth = 6;
  d.beginPath();
  d.roundRect(40, 360, 670, 140, 16);
  d.fill();
  d.stroke();

  // Hotel Sign on desk
  d.fillStyle = '#3B82F6';
  d.beginPath();
  d.roundRect(220, 390, 310, 70, 14);
  d.fill();
  d.fillStyle = '#FFFFFF';
  d.font = 'bold 30px NotoSans';
  d.textAlign = 'center';
  d.fillText('होटल कमरा: ₹30', 375, 436);

  // 3 Stickmen
  const xs = [150, 375, 600];
  for (const x of xs) {
    // Head
    d.fillStyle = '#FFFFFF';
    d.strokeStyle = color;
    d.lineWidth = 6;
    d.beginPath();
    d.ellipse(x, 140, 42, 42, 0, 0, Math.PI * 2);
    d.fill();
    d.stroke();

    // Eyes & Smile
    d.fillStyle = color;
    d.beginPath();
    d.arc(x - 14, 134, 4, 0, Math.PI * 2);
    d.arc(x + 14, 134, 4, 0, Math.PI * 2);
    d.fill();
    d.lineWidth = 4;
    d.beginPath();
    d.arc(x, 148, 16, 0, Math.PI);
    d.stroke();

    // Body
    d.lineWidth = 7;
    d.beginPath();
    d.moveTo(x, 182);
    d.lineTo(x, 310);
    d.stroke();

    // Arms
    d.lineWidth = 6;
    d.beginPath();
    d.moveTo(x, 210);
    d.lineTo(x - 40, 170);
    d.moveTo(x, 210);
    d.lineTo(x + 40, 170);
    d.stroke();

    // Big Floating ₹10 Note
    d.fillStyle = '#DCFCE7';
    d.strokeStyle = green;
    d.lineWidth = 4;
    d.beginPath();
    d.roundRect(x - 55, 30, 110, 56, 10);
    d.fill();
    d.stroke();

    d.fillStyle = '#065F46';
    d.font = 'bold 28px NotoSans';
    d.textAlign = 'center';
    d.fillText('₹10', x, 68);
  }

  fs.writeFileSync('missing_rupee_riddle_short_9_16/three_friends_hotel.png', canvas.toBuffer('image/png'));
}

function drawSneakyBellboy() {
  const canvas = createCanvas(750, 520);
  const d = canvas.getContext('2d');

  // Manager on left
  const mx = 170;
  d.fillStyle = '#FFFFFF';
  d.strokeStyle = color;
  d.lineWidth = 6;
  d.beginPath();
  d.ellipse(mx, 140, 44, 44, 0, 0, Math.PI * 2);
  d.fill();
  d.stroke();

  // Mustache
  d.strokeStyle = color;
  d.lineWidth = 5;
  d.beginPath();
  d.arc(mx - 15, 155, 12, Math.PI, 0);
  d.arc(mx + 15, 155, 12, Math.PI, 0);
  d.stroke();

  // Manager Body & Tie
  d.lineWidth = 7;
  d.beginPath();
  d.moveTo(mx, 184);
  d.lineTo(mx, 330);
  d.stroke();
  d.fillStyle = red;
  d.beginPath();
  d.moveTo(mx - 8, 195);
  d.lineTo(mx + 8, 195);
  d.lineTo(mx, 245);
  d.fill();

  // Manager hand giving ₹5 note
  d.lineWidth = 6;
  d.beginPath();
  d.moveTo(mx, 220);
  d.lineTo(mx + 100, 240);
  d.stroke();

  d.fillStyle = '#FEF08A';
  d.strokeStyle = '#CA8A04';
  d.lineWidth = 3;
  d.beginPath();
  d.roundRect(mx + 100, 215, 90, 50, 8);
  d.fill();
  d.stroke();
  d.fillStyle = '#854D0E';
  d.font = 'bold 24px NotoSans';
  d.textAlign = 'center';
  d.fillText('वापस ₹5', mx + 145, 248);

  // Sneaky Bellboy on right
  const bx = 530;
  d.fillStyle = '#FFFFFF';
  d.strokeStyle = color;
  d.lineWidth = 6;
  d.beginPath();
  d.ellipse(bx, 140, 44, 44, 0, 0, Math.PI * 2);
  d.fill();
  d.stroke();

  // Bellboy red cap
  d.fillStyle = '#DC2626';
  d.beginPath();
  d.roundRect(bx - 36, 92, 72, 22, 5);
  d.fill();
  d.stroke();

  // Winking sly face
  d.lineWidth = 4;
  d.beginPath();
  d.moveTo(bx - 22, 135);
  d.lineTo(bx - 8, 135);
  d.stroke();
  d.fillStyle = color;
  d.beginPath();
  d.arc(bx + 16, 135, 4, 0, Math.PI * 2);
  d.fill();
  // Smirk
  d.beginPath();
  d.arc(bx, 150, 16, 0.2, Math.PI - 0.2);
  d.stroke();

  // Body
  d.lineWidth = 7;
  d.beginPath();
  d.moveTo(bx, 184);
  d.lineTo(bx, 330);
  d.stroke();

  // Hand putting ₹2 in pocket
  d.lineWidth = 6;
  d.beginPath();
  d.moveTo(bx, 220);
  d.lineTo(bx - 40, 260);
  d.lineTo(bx - 10, 290);
  d.stroke();

  d.fillStyle = '#BBF7D0';
  d.strokeStyle = '#16A34A';
  d.lineWidth = 3;
  d.beginPath();
  d.roundRect(bx - 70, 280, 75, 42, 6);
  d.fill();
  d.stroke();
  d.fillStyle = '#14532D';
  d.font = 'bold 22px NotoSans';
  d.textAlign = 'center';
  d.fillText('₹2 जेब में', bx - 32, 308);

  // Other hand giving ₹1 each
  d.lineWidth = 6;
  d.beginPath();
  d.moveTo(bx, 220);
  d.lineTo(bx + 70, 230);
  d.stroke();
  for (let ci = 0; ci < 3; ci++) {
    d.fillStyle = '#FBBF24';
    d.strokeStyle = color;
    d.lineWidth = 2;
    d.beginPath();
    d.arc(bx + 75 + ci * 24, 230, 14, 0, Math.PI * 2);
    d.fill();
    d.stroke();
    d.fillStyle = '#78350F';
    d.font = 'bold 14px NotoSans';
    d.fillText('₹1', bx + 75 + ci * 24, 235);
  }

  fs.writeFileSync('missing_rupee_riddle_short_9_16/sneaky_bellboy.png', canvas.toBuffer('image/png'));
}

function drawMathParadox() {
  const canvas = createCanvas(750, 520);
  const d = canvas.getContext('2d');

  // Dark Chalkboard
  d.fillStyle = '#0F172A';
  d.strokeStyle = gold;
  d.lineWidth = 8;
  d.beginPath();
  d.roundRect(30, 20, 690, 480, 28);
  d.fill();
  d.stroke();

  // Math lines
  d.fillStyle = '#1E293B';
  d.beginPath();
  d.roundRect(60, 60, 400, 76, 16);
  d.fill();
  d.fillStyle = '#FDE047';
  d.font = 'bold 42px NotoSans';
  d.textAlign = 'left';
  d.fillText('3 × ₹9 = ₹27', 95, 114);

  d.fillStyle = '#1E293B';
  d.beginPath();
  d.roundRect(60, 160, 440, 76, 16);
  d.fill();
  d.fillStyle = '#38BDF8';
  d.font = 'bold 40px NotoSans';
  d.fillText('+ ₹2 (वेटर) = ₹29', 95, 214);

  d.fillStyle = '#450A0A';
  d.strokeStyle = red;
  d.lineWidth = 4;
  d.beginPath();
  d.roundRect(60, 260, 540, 90, 18);
  d.fill();
  d.stroke();
  d.fillStyle = '#FCA5A5';
  d.font = 'bold 40px NotoSans';
  d.fillText('₹30 - ₹29 = ₹1 गायब?!', 95, 318);

  // Confused Stickman on right
  const cx = 600;
  d.fillStyle = '#0F172A';
  d.strokeStyle = '#FFFFFF';
  d.lineWidth = 6;
  d.beginPath();
  d.ellipse(cx, 130, 40, 40, 0, 0, Math.PI * 2);
  d.fill();
  d.stroke();

  d.fillStyle = '#F87171';
  d.font = 'bold 44px NotoSans';
  d.textAlign = 'center';
  d.fillText('?', cx, 146);

  d.lineWidth = 7;
  d.beginPath();
  d.moveTo(cx, 170);
  d.lineTo(cx, 280);
  d.stroke();

  d.lineWidth = 6;
  d.beginPath();
  d.moveTo(cx, 200);
  d.lineTo(cx - 35, 160);
  d.lineTo(cx - 20, 115);
  d.moveTo(cx, 200);
  d.lineTo(cx + 40, 240);
  d.stroke();

  d.lineWidth = 7;
  d.beginPath();
  d.moveTo(cx, 280);
  d.lineTo(cx - 25, 360);
  d.moveTo(cx, 280);
  d.lineTo(cx + 25, 360);
  d.stroke();

  fs.writeFileSync('missing_rupee_riddle_short_9_16/math_paradox_chalkboard.png', canvas.toBuffer('image/png'));
}

function drawMathSolution() {
  const canvas = createCanvas(750, 520);
  const d = canvas.getContext('2d');

  // Solution Box
  d.fillStyle = '#ECFDF5';
  d.strokeStyle = green;
  d.lineWidth = 8;
  d.beginPath();
  d.roundRect(30, 20, 690, 480, 28);
  d.fill();
  d.stroke();

  // Glowing Lightbulb
  const lx = 110, ly = 100;
  d.fillStyle = '#FEF08A';
  d.strokeStyle = '#CA8A04';
  d.lineWidth = 4;
  d.beginPath();
  d.arc(lx, ly, 34, 0, Math.PI * 2);
  d.fill();
  d.stroke();

  // White Card with math breakdown
  d.fillStyle = '#FFFFFF';
  d.strokeStyle = '#059669';
  d.lineWidth = 4;
  d.beginPath();
  d.roundRect(190, 50, 500, 210, 18);
  d.fill();
  d.stroke();

  d.fillStyle = '#065F46';
  d.font = 'bold 30px NotoSans';
  d.textAlign = 'left';
  d.fillText('✅ सही गणित का हिसाब:', 215, 95);
  d.fillStyle = '#1E293B';
  d.font = 'bold 28px NotoSans';
  d.fillText('₹25 (होटल) + ₹2 (वेटर) = ₹27', 215, 145);
  d.fillStyle = '#059669';
  d.font = 'bold 34px NotoSans';
  d.fillText('₹27 + ₹3 (वापस मिले) = ₹30!', 215, 205);

  // Big Bottom Explanation Pill
  d.fillStyle = '#D1FAE5';
  d.strokeStyle = '#10B981';
  d.lineWidth = 4;
  d.beginPath();
  d.roundRect(60, 290, 630, 160, 20);
  d.fill();
  d.stroke();

  d.fillStyle = '#065F46';
  d.font = 'bold 36px NotoSans';
  d.textAlign = 'center';
  d.fillText('27 में 2 जोड़ना ही गलत था!', 375, 345);
  d.fillStyle = '#047857';
  d.font = 'bold 30px NotoSans';
  d.fillText('वेटर के ₹2 तो पहले से ₹27 के अंदर हैं! 😉', 375, 400);

  fs.writeFileSync('missing_rupee_riddle_short_9_16/math_solution_revealed.png', canvas.toBuffer('image/png'));
}

function drawPartyCelebrate() {
  const canvas = createCanvas(750, 520);
  const d = canvas.getContext('2d');

  // Floating Golden Trophy
  d.fillStyle = gold;
  d.strokeStyle = color;
  d.lineWidth = 4;
  d.beginPath();
  d.moveTo(330, 40);
  d.lineTo(420, 40);
  d.lineTo(405, 95);
  d.lineTo(345, 95);
  d.closePath();
  d.fill();
  d.stroke();
  d.fillRect(368, 95, 14, 25);
  d.strokeRect(355, 120, 40, 15);

  // 3 Dancing Stickmen with shades
  const xs = [160, 375, 590];
  for (const x of xs) {
    // Head
    d.fillStyle = '#FFFFFF';
    d.strokeStyle = color;
    d.lineWidth = 6;
    d.beginPath();
    d.ellipse(x, 200, 42, 42, 0, 0, Math.PI * 2);
    d.fill();
    d.stroke();

    // Cool black shades
    d.fillStyle = '#0F172A';
    d.fillRect(x - 28, 190, 24, 18);
    d.fillRect(x + 4, 190, 24, 18);
    d.lineWidth = 4;
    d.beginPath();
    d.moveTo(x - 4, 196);
    d.lineTo(x + 4, 196);
    d.stroke();

    // Smile
    d.lineWidth = 4;
    d.beginPath();
    d.arc(x, 212, 16, 0, Math.PI);
    d.stroke();

    // Body
    d.lineWidth = 7;
    d.beginPath();
    d.moveTo(x, 242);
    d.lineTo(x, 370);
    d.stroke();

    // Arms up in air celebrating
    d.lineWidth = 6;
    d.beginPath();
    d.moveTo(x, 270);
    d.lineTo(x - 45, 210);
    d.moveTo(x, 270);
    d.lineTo(x + 45, 210);
    d.stroke();

    // Thumbs up circles
    d.fillStyle = color;
    d.beginPath();
    d.arc(x - 45, 205, 8, 0, Math.PI * 2);
    d.arc(x + 45, 205, 8, 0, Math.PI * 2);
    d.fill();

    // Legs dancing
    d.lineWidth = 7;
    d.beginPath();
    d.moveTo(x, 370);
    d.lineTo(x - 30, 460);
    d.moveTo(x, 370);
    d.lineTo(x + 30, 460);
    d.stroke();
  }

  fs.writeFileSync('missing_rupee_riddle_short_9_16/friends_party_celebrate.png', canvas.toBuffer('image/png'));
}

drawThreeFriends();
drawSneakyBellboy();
drawMathParadox();
drawMathSolution();
drawPartyCelebrate();
console.log('All 5 missing rupee visual assets generated successfully via Canvas!');
