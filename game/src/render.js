// All drawing for Button & Broom: the sheet from above, the house, stones
// with their handles, broom trails, and the club scoreboard around it.

import { MATCH, SHEET, TEAMS, VIEW, WEIGHTS, seededRandom } from "./config.js";

const FONT = "Georgia, 'Times New Roman', serif";
const speckle = [];
{
  const rand = seededRandom(20261229);
  for (let i = 0; i < 900; i++) {
    speckle.push({
      x: SHEET.left + rand() * (SHEET.right - SHEET.left),
      y: SHEET.top + rand() * (SHEET.bottom - SHEET.top),
      r: 0.6 + rand() * 1.7,
      a: 0.05 + rand() * 0.13,
    });
  }
}
const crowd = [];
{
  const rand = seededRandom(7101);
  const coats = ["#7a4a3a", "#3a5a7a", "#6a7a4a", "#8a6a9a", "#a03a3a", "#3a7a72", "#c0a062"];
  for (let i = 0; i < 46; i++) {
    crowd.push({ x: 52 + i * 20.4 + rand() * 6, coat: coats[i % coats.length], bob: rand() * 6.28 });
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawRoom(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, "#12314a");
  grad.addColorStop(0.55, "#0d2438");
  grad.addColorStop(1, "#081826");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Timber beams and the crowd rail above the sheet.
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  for (let x = 0; x < VIEW.width; x += 160) ctx.fillRect(x, 0, 10, 112);
  for (const fan of crowd) {
    const bobY = Math.sin(time / 640 + fan.bob) * 1.6;
    ctx.fillStyle = fan.coat;
    roundRect(ctx, fan.x - 7, 86 + bobY, 14, 20, 5);
    ctx.fill();
    ctx.fillStyle = "#e8c39a";
    ctx.beginPath();
    ctx.arc(fan.x, 80 + bobY, 5.4, 0, 6.29);
    ctx.fill();
  }
  ctx.fillStyle = "#5a3d24";
  ctx.fillRect(30, 104, 1220, 7);
}

function drawScoreboard(ctx, state) {
  ctx.fillStyle = "rgba(6, 20, 32, 0.88)";
  roundRect(ctx, 36, 14, 916, 56, 10);
  ctx.fill();
  ctx.strokeStyle = "rgba(190, 220, 240, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = "#f3e5c3";
  ctx.font = `bold 25px ${FONT}`;
  ctx.fillText("BUTTON & BROOM", 56, 43);
  ctx.font = `italic 14px ${FONT}`;
  ctx.fillStyle = "#9fc3d8";
  ctx.fillText("Harbor Curling Club", 56, 62 - 4);

  // End and hammer in the middle, big enough to read at thumbnail size.
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 27px ${FONT}`;
  ctx.fillText(`END ${Math.min(state.end, MATCH.ends)} of ${MATCH.ends}`, 500, 36);
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = TEAMS[state.hammer].cloth;
  ctx.fillText(`🔨 HAMMER: ${TEAMS[state.hammer].short}`, 500, 60);

  // Team scores on the right of the bar.
  for (let t = 0; t < 2; t++) {
    const x = 712 + t * 118;
    ctx.fillStyle = TEAMS[t].handle;
    ctx.beginPath();
    ctx.arc(x, 42, 13, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = "#12242f";
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText(TEAMS[t].short[0], x, 43);
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(String(state.score[t]), x + 20, 43);
    ctx.textAlign = "center";
  }
}

function drawSheet(ctx) {
  const { left, right, top, bottom, centreY } = SHEET;
  ctx.save();
  roundRect(ctx, left, top, right - left, bottom - top, 14);
  ctx.clip();
  const ice = ctx.createLinearGradient(left, top, right, bottom);
  ice.addColorStop(0, "#eef6fa");
  ice.addColorStop(0.5, "#dceef6");
  ice.addColorStop(1, "#cfe6f2");
  ctx.fillStyle = ice;
  ctx.fillRect(left, top, right - left, bottom - top);
  // Pebbled ice speckle.
  for (const dot of speckle) {
    ctx.fillStyle = `rgba(120, 165, 195, ${dot.a})`;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, dot.r, 0, 6.29);
    ctx.fill();
  }
  // Sweep sheen down the middle of the sheet.
  const sheen = ctx.createLinearGradient(0, centreY - 130, 0, centreY + 130);
  sheen.addColorStop(0, "rgba(255,255,255,0)");
  sheen.addColorStop(0.5, "rgba(255,255,255,0.35)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(left, centreY - 130, right - left, 260);

  // House rings: 12-foot blue, 8-foot white, 4-foot red, the button.
  const rings = [
    [SHEET.houseRadius, "#2e6fb7"],
    [SHEET.houseRadius * 0.66, "#f4f9fc"],
    [SHEET.houseRadius * 0.36, "#c63b3b"],
    [13, "#f4f9fc"],
  ];
  for (const [radius, colour] of rings) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(SHEET.buttonX, centreY, radius, 0, 6.29);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(40, 80, 110, 0.35)";
  ctx.lineWidth = 1.5;
  for (const [radius] of rings) {
    ctx.beginPath();
    ctx.arc(SHEET.buttonX, centreY, radius, 0, 6.29);
    ctx.stroke();
  }

  // Lines: centre, tee, hog, back, and the hack at the delivery end.
  ctx.strokeStyle = "rgba(46, 111, 183, 0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(left, centreY); ctx.lineTo(right, centreY); ctx.stroke();
  ctx.strokeStyle = "rgba(198, 59, 59, 0.8)";
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(SHEET.hogX, top); ctx.lineTo(SHEET.hogX, bottom); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(SHEET.backX, top); ctx.lineTo(SHEET.backX, bottom); ctx.stroke();
  ctx.strokeStyle = "rgba(46, 111, 183, 0.8)";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(SHEET.buttonX, top); ctx.lineTo(SHEET.buttonX, bottom); ctx.stroke();
  ctx.fillStyle = "#33424e";
  roundRect(ctx, SHEET.hackX - 26, centreY - 16, 12, 32, 3);
  ctx.fill();
  // Club lettering frozen into the ice at the delivery end.
  ctx.fillStyle = "rgba(46, 111, 183, 0.20)";
  ctx.font = `bold 34px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("HARBOR CURLING CLUB", 300, centreY - 128);
  ctx.font = `italic 19px ${FONT}`;
  ctx.fillStyle = "rgba(46, 111, 183, 0.28)";
  ctx.fillText("Lantern Gold  ·  Harbor Teal  ·  est. on the ice", 300, centreY + 148);
  // Distance ticks along the centre line.
  ctx.fillStyle = "rgba(46, 111, 183, 0.45)";
  for (let x = 200; x < SHEET.buttonX - 140; x += 92) ctx.fillRect(x, centreY - 9, 3, 18);
  ctx.restore();

  // Sheet border and labels.
  ctx.strokeStyle = "#7fb2d4";
  ctx.lineWidth = 3;
  roundRect(ctx, left, top, right - left, bottom - top, 14);
  ctx.stroke();
  ctx.fillStyle = "rgba(30, 70, 100, 0.75)";
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("HOG LINE", SHEET.hogX, top + 18);
  ctx.fillText("THE HOUSE", SHEET.buttonX, top + 18);
  ctx.fillText("HACK", SHEET.hackX - 8, bottom - 14);
}

function drawStone(ctx, stone, time) {
  const team = TEAMS[stone.team];
  const r = SHEET.stoneRadius;
  // Polished trail behind a sliding stone; swept ice shines brighter.
  if (stone.trail && stone.trail.length > 2) {
    for (let i = 1; i < stone.trail.length; i++) {
      const p = stone.trail[i];
      ctx.fillStyle = p.swept ? "rgba(255,255,255,0.5)" : "rgba(150,190,215,0.28)";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.swept ? 9 : 6, 0, 6.29);
      ctx.fill();
    }
  }
  ctx.fillStyle = "rgba(20, 45, 65, 0.3)";
  ctx.beginPath();
  ctx.ellipse(stone.x + 3, stone.y + 5, r, r * 0.82, 0, 0, 6.29);
  ctx.fill();
  const granite = ctx.createRadialGradient(stone.x - 6, stone.y - 7, 3, stone.x, stone.y, r);
  granite.addColorStop(0, "#aeb9c2");
  granite.addColorStop(0.65, "#7d8a94");
  granite.addColorStop(1, "#57636c");
  ctx.fillStyle = granite;
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, r, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = "rgba(30, 40, 48, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Running band and the coloured handle, turned by the stone's curl.
  ctx.strokeStyle = "rgba(235, 242, 247, 0.75)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, r - 4.5, 0, 6.29);
  ctx.stroke();
  const handleAngle = stone.spin * 0.7 + (stone.moving ? time / 900 * stone.spin : 0);
  ctx.save();
  ctx.translate(stone.x, stone.y);
  ctx.rotate(handleAngle);
  ctx.fillStyle = team.handleDark;
  roundRect(ctx, -3.5, -11, 7, 22, 3.5);
  ctx.fill();
  ctx.fillStyle = team.handle;
  roundRect(ctx, -3.5, -11, 7, 10, 3.5);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#eef3f6";
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, 3.2, 0, 6.29);
  ctx.fill();
}

function drawBrush(ctx, state, time) {
  if (!state.brush.active) return;
  const { x, y } = state.brush;
  const wiggle = Math.sin(time / 34) * 7;
  // The broom head scrubbing just ahead of the stone, with its brush trail
  // of polished streaks fanning behind it.
  for (let i = 0; i < 7; i++) {
    ctx.strokeStyle = `rgba(255,255,255,${0.5 - i * 0.06})`;
    ctx.lineWidth = 5 - i * 0.5;
    ctx.beginPath();
    ctx.moveTo(x - 12 - i * 15, y - 13 + (i % 2) * 7);
    ctx.lineTo(x - 30 - i * 15, y + 13 - (i % 2) * 7);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(x + 24, y + wiggle * 0.4);
  ctx.rotate(0.5 + Math.sin(time / 34) * 0.16);
  ctx.strokeStyle = "#8a5a2e";
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(58, -34); ctx.stroke();
  ctx.fillStyle = TEAMS[state.turn].handle;
  roundRect(ctx, -8, -17, 15, 34, 5);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let i = -14; i <= 14; i += 4) ctx.fillRect(-8, i, 15, 2);
  ctx.restore();
  ctx.fillStyle = "#14405e";
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("SWEEP! SWEEP!", x + 16, y - 34);
}

function drawAim(ctx, state, prediction) {
  if (state.phase !== "aim" || !prediction) return;
  ctx.save();
  ctx.setLineDash([2, 11]);
  ctx.strokeStyle = "rgba(20, 80, 130, 0.85)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  prediction.points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.setLineDash([]);
  // Where the stone would come to rest, and the broom waiting at the hack.
  ctx.strokeStyle = TEAMS[0].handleDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(prediction.restX, prediction.restY, SHEET.stoneRadius + 4, 0, 6.29);
  ctx.stroke();
  ctx.fillStyle = "#14405e";
  ctx.font = `bold 14px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("comes to rest here", prediction.restX, prediction.restY - 30);
  drawStone(ctx, { x: SHEET.hackX, y: SHEET.centreY, team: 0, spin: state.curl, moving: false, trail: [] }, 0);
  ctx.restore();
}

function drawSidePanel(ctx, state) {
  const x = 972, w = 272;
  ctx.fillStyle = "rgba(6, 20, 32, 0.88)";
  roundRect(ctx, x, 14, w, 634, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(190, 220, 240, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  let y = 48;
  ctx.fillStyle = "#f3e5c3";
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText(state.phase === "aim" ? "Your stone, Gold" : state.phase === "sliding" ? "Stone away…" : "The skip's call", x + 20, y);
  y += 30;
  ctx.fillStyle = "#cfe3f0";
  ctx.font = `italic 15.5px ${FONT}`;
  wrapText(ctx, state.banner, x + 20, y, w - 40, 21);
  y += 66;

  // Stones still to come, as handle-coloured pips.
  for (let t = 0; t < 2; t++) {
    ctx.fillStyle = TEAMS[t].cloth;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(`${TEAMS[t].name}${state.hammer === t ? "  🔨" : ""}`, x + 20, y);
    y += 22;
    for (let i = 0; i < MATCH.stonesPerEnd; i++) {
      ctx.fillStyle = i < state.stonesLeft[t] ? TEAMS[t].handle : "rgba(255,255,255,0.14)";
      ctx.beginPath();
      ctx.arc(x + 28 + i * 27, y, 9, 0, 6.29);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    y += 34;
  }

  // Weight presets with the live delivery speed.
  y += 4;
  ctx.fillStyle = "#f3e5c3";
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText("WEIGHT  (↑ ↓ or 1–4)", x + 20, y);
  y += 14;
  WEIGHTS.forEach((weight, i) => {
    y += 27;
    const active = state.weightIndex === i;
    ctx.fillStyle = active ? "rgba(232, 163, 61, 0.28)" : "rgba(255,255,255,0.05)";
    roundRect(ctx, x + 14, y - 12, w - 28, 24, 6);
    ctx.fill();
    ctx.fillStyle = active ? "#ffd98a" : "#cfe3f0";
    ctx.font = `${active ? "bold " : ""}15px ${FONT}`;
    ctx.fillText(`${i + 1}. ${weight.name}`, x + 24, y);
    ctx.textAlign = "right";
    ctx.fillText(String(weight.speed), x + w - 24, y);
    ctx.textAlign = "left";
  });
  y += 34;
  const meter = (state.speed - 170) / (470 - 170);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  roundRect(ctx, x + 20, y, w - 40, 12, 6);
  ctx.fill();
  const meterGrad = ctx.createLinearGradient(x + 20, 0, x + w - 20, 0);
  meterGrad.addColorStop(0, "#35b5b2");
  meterGrad.addColorStop(0.55, "#f6c453");
  meterGrad.addColorStop(1, "#c63b3b");
  ctx.fillStyle = meterGrad;
  roundRect(ctx, x + 20, y, Math.max(12, (w - 40) * meter), 12, 6);
  ctx.fill();
  y += 32;
  ctx.fillStyle = "#cfe3f0";
  ctx.font = `15px ${FONT}`;
  ctx.fillText(`Curl: ${state.curl > 0 ? "↷ bends down-sheet" : "↶ bends up-sheet"}  (← →)`, x + 20, y);
  y += 30;
  ctx.fillStyle = "#9fc3d8";
  ctx.font = `14.5px ${FONT}`;
  wrapText(ctx, "Mouse aims the line. Click or Space delivers. While your stone slides, hold the mouse (or S) to sweep: sweeping carries it farther and straightens the curl.", x + 20, y, w - 40, 20);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text).split(" ");
  let line = "";
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = word;
      y += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, y);
  return y;
}

function drawOverlay(ctx, state) {
  if (state.phase === "title") {
    ctx.fillStyle = "rgba(5, 16, 26, 0.72)";
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f6c453";
    ctx.font = `bold 74px ${FONT}`;
    ctx.fillText("BUTTON & BROOM", VIEW.width / 2, 238);
    ctx.fillStyle = "#dcebf5";
    ctx.font = `italic 25px ${FONT}`;
    ctx.fillText("four ends at the Harbor Curling Club — Lantern Gold against Harbor Teal", VIEW.width / 2, 292);
    ctx.font = `20px ${FONT}`;
    ctx.fillText("Aim with the mouse · weight with ↑ ↓ · curl with ← → · click to deliver", VIEW.width / 2, 356);
    ctx.fillText("Hold the mouse while your stone slides to sweep it farther and straighter.", VIEW.width / 2, 390);
    ctx.fillText("Closest stone to the button scores. The hammer throws last.", VIEW.width / 2, 424);
    ctx.fillStyle = "#35b5b2";
    roundRect(ctx, VIEW.width / 2 - 150, 470, 300, 58, 12);
    ctx.fill();
    ctx.fillStyle = "#06222b";
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText("▶  STEP ONTO THE ICE", VIEW.width / 2, 500);
  }
  if (state.phase === "endSummary" || state.phase === "matchEnd") {
    ctx.fillStyle = "rgba(5, 16, 26, 0.62)";
    roundRect(ctx, 196, 216, 596, 252, 16);
    ctx.fill();
    ctx.strokeStyle = "rgba(246, 196, 83, 0.7)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#f6c453";
    ctx.font = `bold 40px ${FONT}`;
    ctx.fillText(state.phase === "matchEnd" ? state.matchTitle : `End ${state.end} scored`, 494, 282);
    ctx.fillStyle = "#ffffff";
    ctx.font = `23px ${FONT}`;
    wrapTextCentred(ctx, state.endMessage, 494, 332, 520, 30);
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(`GOLD ${state.score[0]}  —  ${state.score[1]} TEAL`, 494, 408);
    ctx.fillStyle = "#9fc3d8";
    ctx.font = `italic 18px ${FONT}`;
    ctx.fillText(state.phase === "matchEnd" ? "Click to play another match" : "Click for the next end", 494, 444);
  }
}

function wrapTextCentred(ctx, text, centreX, y, maxWidth, lineHeight) {
  const words = String(text).split(" ");
  let line = "";
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, centreX, y);
      line = word;
      y += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, centreX, y);
}

export function drawScene(ctx, state, prediction, time) {
  drawRoom(ctx, time);
  drawSheet(ctx);
  drawAim(ctx, state, prediction);
  for (const stone of state.stones) drawStone(ctx, stone, time);
  drawBrush(ctx, state, time);
  for (const chip of state.chips) {
    ctx.fillStyle = `rgba(240, 250, 255, ${Math.max(0, chip.life)})`;
    ctx.beginPath();
    ctx.arc(chip.x, chip.y, chip.r, 0, 6.29);
    ctx.fill();
  }
  drawScoreboard(ctx, state);
  drawSidePanel(ctx, state);
  ctx.fillStyle = "rgba(220, 235, 245, 0.85)";
  ctx.font = `italic 15px ${FONT}`;
  ctx.textAlign = "left";
  ctx.fillText("Guards, draws and takeouts all count — plan the end, mind the hammer.", 40, 682);
  ctx.textAlign = "right";
  ctx.fillText("M mute · R restart match", 948, 682);
  drawOverlay(ctx, state);
}
