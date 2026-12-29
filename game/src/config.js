// Sheet geometry, teams and shot weights for Button & Broom.
// The sheet is drawn left to right: hack, hog line, house (the rings), back line.

export const VIEW = { width: 1280, height: 720 };

export const SHEET = {
  left: 36, right: 952, top: 118, bottom: 648,
  centreY: 383,
  hackX: 104,          // where every stone is delivered from
  hogX: 318,           // a stone stopping short of here is removed
  buttonX: 806,        // centre of the house
  backX: 922,          // stones fully past here are out
  houseRadius: 118,    // the 12-foot ring
  stoneRadius: 17,
};

export const TEAMS = [
  { id: "gold", name: "Lantern Gold", short: "GOLD", handle: "#e8a33d", handleDark: "#9c6414", cloth: "#f6c453" },
  { id: "teal", name: "Harbor Teal", short: "TEAL", handle: "#1f8a8c", handleDark: "#0f5658", cloth: "#35b5b2" },
];

export const MATCH = { ends: 4, stonesPerEnd: 8 };

// Delivery speeds in px/s. With the ice friction in physics.js a draw-weight
// stone released near 285 settles on the button; 205 dies just past the hog
// line as a guard; 400+ is takeout weight.
export const WEIGHTS = [
  { name: "Guard", speed: 238, note: "stop in front of the house" },
  { name: "Draw", speed: 286, note: "settle on the button" },
  { name: "Firm", speed: 332, note: "draw behind cover, or nudge" },
  { name: "Takeout", speed: 428, note: "remove their counting stone" },
];

export const ICE = {
  friction: 57,        // px/s^2 of deceleration on unswept ice
  curl: 5.2,           // lateral px/s^2 at low speed, the stone's bend
  restitution: 0.94,   // stone-on-stone bounce
  sweepFriction: 0.52, // sweeping multiplies friction by this
  sweepCurl: 0.35,     // ... and nearly straightens the line
};

export function speedForDistance(distance) {
  return Math.sqrt(2 * ICE.friction * Math.max(0, distance));
}

export function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

// Small deterministic generator so the ice speckle and crowd never reshuffle.
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
