// Button & Broom — match flow, input and the frame loop.
// You skip Lantern Gold; Harbor Teal is planned by ai.js. Four ends,
// eight stones a side per end, hammer to the team that did not score.

import { MATCH, SHEET, TEAMS, WEIGHTS, clamp } from "./config.js";
import { anyMoving, distanceToButton, launchStone, predictPath, pruneStones, scoreEnd, stepStones, stoneSpeed } from "./physics.js";
import { planAiShot } from "./ai.js";
import { drawScene } from "./render.js";
import { playClick, playRelease, playScore, playWhistle, unlockAudio, updateRinkNoise } from "./audio.js";

const canvas = document.getElementById("rink");
const ctx = canvas.getContext("2d");
document.body.classList.add("playing");

const state = {
  phase: "title", // title | aim | sliding | aiWait | endSummary | matchEnd
  stones: [],
  score: [0, 0],
  end: 1,
  hammer: 0,
  stonesLeft: [MATCH.stonesPerEnd, MATCH.stonesPerEnd],
  turn: 0,
  aimX: SHEET.buttonX,
  aimY: SHEET.centreY,
  weightIndex: 1,
  speed: WEIGHTS[1].speed,
  curl: 1,
  banner: "Welcome to the club. Gold throws first; Teal holds the hammer in the last end if you let them.",
  brush: { active: false, x: 0, y: 0 },
  chips: [],
  endMessage: "",
  matchTitle: "",
  muted: false,
};

let deliveredStone = null;
let aiTimer = 0;
let sweepHeld = false;
let lastTime = performance.now();

function resetMatch() {
  state.score = [0, 0];
  state.end = 1;
  state.hammer = 1; // Teal starts with last stone; earn it back by blanking or losing an end
  startEnd();
  state.phase = "aim";
  state.banner = "End 1. Teal has the hammer, so build the house early: a centre guard, then draw behind it.";
}

function startEnd() {
  state.stones = [];
  state.stonesLeft = [MATCH.stonesPerEnd, MATCH.stonesPerEnd];
  state.turn = 1 - state.hammer; // the team without hammer throws first
  deliveredStone = null;
  state.brush.active = false;
}

function aimAngle() {
  return Math.atan2(state.aimY - SHEET.centreY, Math.max(60, state.aimX - SHEET.hackX));
}

function deliver(team, angle, speed, curl, call) {
  deliveredStone = launchStone(team, angle, speed, curl);
  state.stones.push(deliveredStone);
  state.stonesLeft[team] -= 1;
  state.phase = "sliding";
  state.banner = call;
  playRelease();
}

function deliverPlayerStone() {
  if (state.phase !== "aim") return;
  const weight = WEIGHTS[state.weightIndex];
  deliver(0, aimAngle(), state.speed, state.curl,
    `${weight.name} weight away — hold the mouse to sweep it home.`);
}

function beginAiTurn() {
  state.phase = "aiWait";
  aiTimer = 0.85;
  state.banner = "The Teal skip is reading the house…";
}

function finishStone() {
  state.brush.active = false;
  state.stones = pruneStones(state.stones, deliveredStone);
  const standing = scoreEnd(state.stones);
  if (standing.team >= 0) {
    state.banner = `${TEAMS[standing.team].name} is counting ${standing.points} `
      + `(${Math.round(Math.min(...state.stones.filter((s) => s.team === standing.team).map(distanceToButton)))} px from the button).`;
  } else {
    state.banner = "Nothing in the house yet — the button is there for the taking.";
  }

  if (state.stonesLeft[0] === 0 && state.stonesLeft[1] === 0) {
    finishEnd(standing);
    return;
  }
  state.turn = 1 - state.turn;
  if (state.turn === 1) beginAiTurn();
  else {
    state.phase = "aim";
    const last = state.stonesLeft[0] === 1;
    state.banner = last && state.hammer === 0
      ? "Your hammer stone. One draw decides the end — mind the curl."
      : `${state.stonesLeft[0]} Gold stones left this end. ${state.banner}`;
  }
}

function finishEnd(standing) {
  if (standing.team >= 0) {
    state.score[standing.team] += standing.points;
    state.hammer = 1 - standing.team; // the team scored on takes the hammer
    state.endMessage = `${TEAMS[standing.team].name} scores ${standing.points} `
      + `with ${standing.points === 1 ? "the shot stone" : `${standing.points} counting stones`}. `
      + `${TEAMS[state.hammer].name} takes the hammer.`;
    if (!state.muted) playScore(standing.points, standing.team === 0);
  } else {
    state.endMessage = `A blank end — nobody counts, so ${TEAMS[state.hammer].name} keeps the hammer.`;
  }
  if (state.end >= MATCH.ends) {
    state.phase = "matchEnd";
    state.matchTitle = state.score[0] === state.score[1]
      ? "Honours even at the club"
      : state.score[0] > state.score[1] ? "Lantern Gold takes the match" : "Harbor Teal takes the match";
    if (!state.muted) playWhistle();
  } else {
    state.phase = "endSummary";
  }
}

function nextEnd() {
  state.end += 1;
  startEnd();
  if (state.turn === 1) beginAiTurn();
  else {
    state.phase = "aim";
    state.banner = `End ${state.end}. You hold the hammer — keep the house clean and draw last.`;
  }
}

function update(dt) {
  // Ice chips from collisions drift and settle.
  for (const chip of state.chips) {
    chip.x += chip.vx * dt;
    chip.y += chip.vy * dt;
    chip.vx *= 0.92;
    chip.vy *= 0.92;
    chip.life -= dt * 1.4;
  }
  state.chips = state.chips.filter((c) => c.life > 0);

  if (state.phase === "aiWait") {
    aiTimer -= dt;
    if (aiTimer <= 0) {
      const shot = planAiShot(state);
      deliver(1, shot.angle, shot.speed, shot.curl, `Teal calls: ${shot.call}.`);
    }
    return;
  }
  if (state.phase !== "sliding") {
    if (!state.muted) updateRinkNoise(0, false);
    return;
  }

  // Sweeping: the player sweeps Gold stones by holding; Teal's sweepers
  // work their own stone when it is curling toward trouble.
  const sweepingTeam = sweepHeld && deliveredStone?.team === 0 ? 0
    : deliveredStone?.team === 1 && deliveredStone.moving && stoneSpeed(deliveredStone) < 190 ? 1
    : -1;
  const events = stepStones(state.stones, dt, sweepingTeam);
  for (const event of events) {
    if (!state.muted) playClick(event.strength);
    for (let i = 0; i < 7; i++) {
      state.chips.push({
        x: event.x, y: event.y,
        vx: (Math.random() - 0.5) * 90, vy: (Math.random() - 0.5) * 90,
        r: 1 + Math.random() * 2.2, life: 0.9,
      });
    }
  }
  if (deliveredStone && deliveredStone.moving && sweepingTeam === deliveredStone.team) {
    state.brush.active = true;
    state.brush.x = deliveredStone.x;
    state.brush.y = deliveredStone.y;
  } else {
    state.brush.active = false;
  }
  const fastest = Math.max(0, ...state.stones.map(stoneSpeed));
  if (!state.muted) updateRinkNoise(fastest, state.brush.active);
  if (!anyMoving(state.stones)) finishStone();
}

let frozenForShot = false;

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!frozenForShot) update(dt);
  const prediction = state.phase === "aim"
    ? predictPath(aimAngle(), state.speed, state.curl, state.stones)
    : null;
  drawScene(ctx, state, prediction, now);
  requestAnimationFrame(frame);
}

// ---- input ---------------------------------------------------------------

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

canvas.addEventListener("pointermove", (event) => {
  const point = canvasPoint(event);
  state.aimX = clamp(point.x, SHEET.hackX + 70, SHEET.right);
  state.aimY = clamp(point.y, SHEET.top + 24, SHEET.bottom - 24);
});

canvas.addEventListener("pointerdown", (event) => {
  unlockAudio();
  const point = canvasPoint(event);
  state.aimX = clamp(point.x, SHEET.hackX + 70, SHEET.right);
  state.aimY = clamp(point.y, SHEET.top + 24, SHEET.bottom - 24);
  if (state.phase === "title") { resetMatch(); return; }
  if (state.phase === "endSummary") { nextEnd(); return; }
  if (state.phase === "matchEnd") { resetMatch(); return; }
  if (state.phase === "aim") { deliverPlayerStone(); return; }
  sweepHeld = true;
});
window.addEventListener("pointerup", () => { sweepHeld = false; });

window.addEventListener("keydown", (event) => {
  unlockAudio();
  const key = event.key.toLowerCase();
  if (key === "m") { state.muted = !state.muted; updateRinkNoise(0, false); }
  if (key === "r" && state.phase !== "title") resetMatch();
  if (state.phase === "title" && (key === " " || key === "enter")) { resetMatch(); return; }
  if (key === "s" || key === " ") sweepHeld = true;
  if (state.phase !== "aim") return;
  if (key === "arrowup" || key === "arrowdown") {
    state.speed = clamp(state.speed + (key === "arrowup" ? 6 : -6), 175, 465);
    state.weightIndex = WEIGHTS.reduce(
      (best, w, i) => (Math.abs(w.speed - state.speed) < Math.abs(WEIGHTS[best].speed - state.speed) ? i : best), 0);
    event.preventDefault();
  }
  if (key === "arrowleft") state.curl = -1;
  if (key === "arrowright") state.curl = 1;
  if (["1", "2", "3", "4"].includes(key)) {
    state.weightIndex = Number(key) - 1;
    state.speed = WEIGHTS[state.weightIndex].speed;
  }
  if (key === "enter") deliverPlayerStone();
});
window.addEventListener("keyup", (event) => {
  if (["s", " "].includes(event.key.toLowerCase())) sweepHeld = false;
});

// ---- screenshot scenes ---------------------------------------------------
// ?shot=cover|aim|score|final poses a real mid-match position so the maker
// can photograph the game as it actually renders. No scene is a mock-up:
// every stone below is drawn by the same code path as live play.

function posedStone(team, x, y, spin = 1) {
  return { team, x, y, vx: 0, vy: 0, spin, moving: false, swept: false, trail: [] };
}

function poseScene(name) {
  state.score = [4, 3];
  state.end = 3;
  state.hammer = 0;
  state.stonesLeft = [3, 3];
  state.turn = 0;
  state.stones = [
    posedStone(0, SHEET.buttonX - 118, SHEET.centreY - 58),          // centre guard
    posedStone(1, SHEET.buttonX - 96, SHEET.centreY + 66, -1),       // Teal guard
    posedStone(0, SHEET.buttonX - 14, SHEET.centreY - 20),          // Gold shot stone
    posedStone(1, SHEET.buttonX + 34, SHEET.centreY + 30, -1),      // Teal counting second
    posedStone(0, SHEET.buttonX + 58, SHEET.centreY - 46),          // Gold in the 8-foot
    posedStone(1, SHEET.buttonX - 52, SHEET.centreY + 12, -1),      // Teal freeze attempt
    posedStone(1, SHEET.buttonX + 88, SHEET.centreY + 58, -1),
    posedStone(0, SHEET.buttonX - 168, SHEET.centreY + 96),
  ];
  if (name === "cover") {
    state.phase = "sliding";
    const sliding = posedStone(0, 560, SHEET.centreY - 34);
    sliding.moving = true;
    sliding.vx = 150;
    sliding.swept = true;
    for (let i = 0; i < 46; i++) {
      sliding.trail.push({ x: 560 - i * 9.5, y: SHEET.centreY - 34 + i * 0.55, swept: i < 30 });
    }
    state.stones.push(sliding);
    deliveredStone = sliding;
    state.brush = { active: true, x: sliding.x, y: sliding.y };
    state.banner = "Draw weight away — the sweepers are carrying it past the guard toward the button.";
  } else if (name === "aim") {
    state.phase = "aim";
    state.aimX = SHEET.buttonX;
    state.aimY = SHEET.centreY - 38;
    state.weightIndex = 1;
    state.speed = WEIGHTS[1].speed;
    state.curl = 1;
    state.banner = "Draw around the guard: the dotted line is the curl you are calling.";
  } else if (name === "score") {
    state.phase = "endSummary";
    state.endMessage = "Lantern Gold scores 2 with two counting stones. Harbor Teal takes the hammer.";
    state.banner = "End 3 is scored. The hammer changes hands.";
  } else if (name === "final") {
    state.phase = "aim";
    state.end = 4;
    state.score = [5, 5];
    state.stonesLeft = [1, 0];
    state.aimX = SHEET.buttonX;
    state.aimY = SHEET.centreY - 38;
    state.weightIndex = 2;
    state.speed = WEIGHTS[2].speed;
    state.banner = "Last stone of the match, scores level. Draw to the button and the club is yours.";
  }
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) { poseScene(shot); frozenForShot = true; }
requestAnimationFrame(frame);
