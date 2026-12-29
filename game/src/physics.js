// Stone physics: friction, curl, sweeping and equal-mass collisions.
// A stone is { x, y, vx, vy, team, spin, moving, swept } in sheet pixels.

import { ICE, SHEET } from "./config.js";

export function launchStone(team, angle, speed, curlDirection) {
  return {
    team,
    x: SHEET.hackX,
    y: SHEET.centreY,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    spin: curlDirection, // +1 bends down-sheet, -1 bends up-sheet
    moving: true,
    swept: false,
    trail: [],
  };
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

// Advance every moving stone by dt seconds. Returns collision events
// ({ x, y, strength }) so the caller can play clicks and spark ice chips.
export function stepStones(stones, dt, sweepingTeam) {
  const events = [];
  for (const stone of stones) {
    if (!stone.moving) continue;
    const speed = stoneSpeed(stone);
    if (speed < 2.5) { stone.moving = false; stone.vx = 0; stone.vy = 0; continue; }

    const swept = sweepingTeam === stone.team;
    stone.swept = swept;
    const friction = ICE.friction * (swept ? ICE.sweepFriction : 1);
    // Curl grows as the stone slows: the bend arrives late, like real ice.
    const curlAccel = stone.spin * ICE.curl * (swept ? ICE.sweepCurl : 1)
      * (1.25 - Math.min(1, speed / 420));
    const ux = stone.vx / speed, uy = stone.vy / speed;
    stone.vx += (-ux * friction - uy * curlAccel) * dt;
    stone.vy += (-uy * friction + ux * curlAccel) * dt;
    stone.x += stone.vx * dt;
    stone.y += stone.vy * dt;
    stone.trail.push({ x: stone.x, y: stone.y, swept });
    if (stone.trail.length > 260) stone.trail.shift();
  }

  // Pairwise collisions, resolved as elastic hits between equal masses:
  // the component of velocity along the line of centres is exchanged.
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = SHEET.stoneRadius * 2;
      if (dist === 0 || dist >= minDist) continue;
      const nx = dx / dist, ny = dy / dist;
      const overlap = (minDist - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const impulse = rel * ICE.restitution;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = stoneSpeed(a) >= 2.5;
      b.moving = stoneSpeed(b) >= 2.5;
      events.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, strength: Math.min(1, rel / 260) });
    }
  }
  return events;
}

export function anyMoving(stones) {
  return stones.some((s) => s.moving);
}

// Stones that leave the sheet, cross the back line, or stop short of the
// hog line without touching another stone are removed from play.
export function pruneStones(stones, delivered) {
  return stones.filter((stone) => {
    if (stone.y < SHEET.top + 6 || stone.y > SHEET.bottom - 6) return false;
    if (stone.x - SHEET.stoneRadius > SHEET.backX) return false;
    if (stone === delivered && !stone.moving && stone.x < SHEET.hogX
        && !stones.some((o) => o !== stone && Math.hypot(o.x - stone.x, o.y - stone.y) < 90)) {
      return false;
    }
    return true;
  });
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.buttonX, stone.y - SHEET.centreY);
}

// End scoring: the team owning the stone closest to the button scores one
// for each of its stones in the house nearer than the opponents' best.
export function scoreEnd(stones) {
  const inHouse = stones
    .filter((s) => distanceToButton(s) <= SHEET.houseRadius + SHEET.stoneRadius)
    .map((s) => ({ team: s.team, dist: distanceToButton(s) }))
    .sort((a, b) => a.dist - b.dist);
  if (inHouse.length === 0) return { team: -1, points: 0, counting: [] };
  const winner = inHouse[0].team;
  const bestOther = inHouse.find((s) => s.team !== winner)?.dist ?? Infinity;
  const counting = inHouse.filter((s) => s.team === winner && s.dist < bestOther);
  return { team: winner, points: counting.length, counting };
}

// Simulate a delivery without touching the live stones, for the aim line.
export function predictPath(angle, speed, curlDirection, stones) {
  const ghost = launchStone(-1, angle, speed, curlDirection);
  const settled = stones.map((s) => ({ ...s, vx: 0, vy: 0, moving: false, trail: [] }));
  const all = [ghost, ...settled];
  const points = [{ x: ghost.x, y: ghost.y }];
  for (let step = 0; step < 900 && ghost.moving; step++) {
    stepStones(all, 1 / 60, -2);
    if (step % 6 === 0) points.push({ x: ghost.x, y: ghost.y });
    if (ghost.x > SHEET.right || ghost.y < SHEET.top || ghost.y > SHEET.bottom) break;
  }
  points.push({ x: ghost.x, y: ghost.y });
  return { points, restX: ghost.x, restY: ghost.y };
}
