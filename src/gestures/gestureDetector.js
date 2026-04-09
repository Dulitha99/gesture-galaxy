import { WAVE_CONFIG } from '../utils/constants.js';

const FINGER_PAIRS = [
  [4, 3],
  [8, 6],
  [12, 10],
  [16, 14],
  [20, 18],
];

function countExtendedFingers(landmarks) {
  const wrist = landmarks?.[0];
  if (!wrist) {
    return 0;
  }

  let extended = 0;

  for (const [tipIndex, jointIndex] of FINGER_PAIRS) {
    const tip = landmarks[tipIndex];
    const joint = landmarks[jointIndex];

    if (!tip || !joint) {
      continue;
    }

    const tipDistance = Math.hypot(tip.x - wrist.x, tip.y - wrist.y);
    const jointDistance = Math.hypot(joint.x - wrist.x, joint.y - wrist.y);

    if (tipDistance > jointDistance * 1.06) {
      extended += 1;
    }
  }

  return extended;
}

export function createGestureDetector() {
  const history = [];
  let lastWave = 0;

  function detectWave(point, landmarks) {
    if (!point || !landmarks) {
      history.length = 0;
      return { triggered: false };
    }

    history.push({
      x: point.x,
      y: point.y,
      extendedFingers: countExtendedFingers(landmarks),
    });

    if (history.length > WAVE_CONFIG.HISTORY) {
      history.shift();
    }

    if (history.length < 10) {
      return { triggered: false };
    }

    let changes = 0;
    let lastDir = 0;
    let minX = history[0].x;
    let maxX = history[0].x;
    let minY = history[0].y;
    let maxY = history[0].y;
    let openFrames = 0;

    for (let i = 0; i < history.length; i += 1) {
      const sample = history[i];

      minX = Math.min(minX, sample.x);
      maxX = Math.max(maxX, sample.x);
      minY = Math.min(minY, sample.y);
      maxY = Math.max(maxY, sample.y);

      if (sample.extendedFingers >= 3) {
        openFrames += 1;
      }

      if (i === 0) {
        continue;
      }

      const dx = sample.x - history[i - 1].x;
      const dir = Math.abs(dx) < 0.008 ? 0 : dx > 0 ? 1 : -1;

      if (dir !== 0 && lastDir !== 0 && dir !== lastDir) {
        changes += 1;
      }

      if (dir !== 0) {
        lastDir = dir;
      }
    }

    const travel = maxX - minX;
    const verticalTravel = maxY - minY;
    const openRatio = openFrames / history.length;
    const now = performance.now();
    const cooldownReady = now - lastWave > WAVE_CONFIG.COOLDOWN;

    const triggered =
      cooldownReady &&
      changes >= WAVE_CONFIG.MIN_DIRECTION_CHANGES &&
      travel >= WAVE_CONFIG.MIN_TRAVEL &&
      verticalTravel <= WAVE_CONFIG.MAX_VERTICAL_TRAVEL &&
      openRatio >= WAVE_CONFIG.MIN_OPEN_RATIO;

    if (triggered) {
      lastWave = now;
      history.length = 0;
    }

    return { triggered };
  }

  return { detectWave };
}
