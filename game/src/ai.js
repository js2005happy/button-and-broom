// The Harbor Teal skip: reads the house and calls a guard, draw or takeout.
// Shots are planned in the same terms the player uses — an aim angle from the
// hack, a delivery speed and a curl direction — with human-sized error.

import { SHEET, clamp, speedForDistance } from "./config.js";
import { distanceToButton, scoreEnd } from "./physics.js";

function angleTo(x, y) {
  return Math.atan2(y - SHEET.centreY, x - SHEET.hackX);
}

// Expected sideways bend over a full draw, used to aim off the target so the
// curl brings the stone back onto it.
function curlAllowance(speed) {
  return clamp(46 - speed * 0.055, 8, 34);
}

function drawShot(targetX, targetY, curlDirection, spread) {
  const distance = Math.hypot(targetX - SHEET.hackX, targetY - SHEET.centreY);
  const aimY = targetY - curlDirection * curlAllowance(speedForDistance(distance));
  return {
    angle: angleTo(targetX, aimY) + (Math.random() - 0.5) * spread,
    speed: speedForDistance(distance) * (1 + (Math.random() - 0.5) * 0.045),
    curl: curlDirection,
  };
}

// Plan one Teal delivery. `state` carries stones, stonesLeft per team,
// the score and who holds the hammer; the reply names the call for the banner.
export function planAiShot(state) {
  const aiTeam = 1;
  const standing = scoreEnd(state.stones);
  const aiStonesLeft = state.stonesLeft[aiTeam];
  const lastStone = aiStonesLeft === 1;
  const curl = Math.random() < 0.5 ? 1 : -1;

  const opponentsInHouse = state.stones
    .filter((s) => s.team !== aiTeam && distanceToButton(s) <= SHEET.houseRadius + SHEET.stoneRadius)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  const ownInHouse = state.stones
    .filter((s) => s.team === aiTeam && distanceToButton(s) <= SHEET.houseRadius + SHEET.stoneRadius);
  const guards = state.stones.filter(
    (s) => s.x > SHEET.hogX && s.x < SHEET.buttonX - SHEET.houseRadius
      && Math.abs(s.y - SHEET.centreY) < 70,
  );

  // Take out the counting stone when it is exposed and the end is late,
  // or whenever it sits shot with nothing in front of it.
  if (opponentsInHouse.length > 0 && standing.team !== aiTeam) {
    const target = opponentsInHouse[0];
    const blocked = guards.some((g) => Math.abs(g.y - target.y) < 30 && g.x < target.x);
    if (!blocked && (lastStone || aiStonesLeft <= 3 || Math.random() < 0.45)) {
      const aimY = target.y - curl * 10;
      return {
        call: "Takeout — clear the shot stone",
        angle: angleTo(target.x, aimY) + (Math.random() - 0.5) * 0.006,
        speed: 405 + Math.random() * 45,
        curl,
      };
    }
  }

  // Ahead on the scoreboard with stones to spare: put a guard on the centre
  // line and make Gold thread the needle.
  const ahead = state.score[aiTeam] > state.score[0];
  if (ahead && guards.length === 0 && aiStonesLeft >= 3 && ownInHouse.length > 0) {
    const guardX = SHEET.buttonX - SHEET.houseRadius - 58;
    return { call: "Centre guard", ...drawShot(guardX, SHEET.centreY + (Math.random() - 0.5) * 26, curl, 0.01) };
  }

  // Otherwise draw: to the button when it is open, tucked behind a guard or
  // to the side of the rings when Gold already sits there.
  let targetX = SHEET.buttonX + (Math.random() - 0.5) * 24;
  let targetY = SHEET.centreY + (Math.random() - 0.5) * 40;
  let call = "Draw to the button";
  const ownGuard = guards.find((g) => g.team === aiTeam);
  if (ownGuard) {
    targetX = ownGuard.x + 92;
    targetY = ownGuard.y + (Math.random() - 0.5) * 18;
    call = "Draw behind the guard";
  } else if (opponentsInHouse.length > 0 && distanceToButton(opponentsInHouse[0]) < 42) {
    targetY = SHEET.centreY + (Math.random() < 0.5 ? -1 : 1) * (52 + Math.random() * 26);
    call = "Draw to the side of the house";
  }
  if (lastStone && state.hammer === aiTeam) call = "Hammer stone — draw for the end";
  return { call, ...drawShot(targetX, targetY, curl, 0.009) };
}
