function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function Math_randnBM() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function createRoseState(centerX, centerY, scale) {
  return {
    centerX,
    centerY,
    budCenterX: centerX,
    budCenterY: centerY - scale * 0.02,
    budRadius: scale * 0.5,
    readyAtMs: 2600,
    bloomTriggered: false,
    bloomProgress: 0,
    textFadeProgress: 0,
    noteStartMs: 0,
    noteDurationMs: 1700,
    noteHoldMs: 4000,
    noteProgress: 0,
    heartsStartMs: 0,
    heartsTriggered: false,
    heartsProgress: 0,
  };
}

function projectRosePoint(centerX, centerY, scale, x, y, z) {
  return {
    x: centerX + x * scale,
    y: centerY + (y + z * 0.26) * scale,
  };
}

function pushTarget(targets, target) {
  targets.push({
    budX: target.budX,
    budY: target.budY,
    bloomX: target.bloomX ?? target.budX,
    bloomY: target.bloomY ?? target.budY,
    targetColor: target.targetColor,
    targetSize: target.targetSize,
    partType: target.partType ?? 'petal',
    budDepth: target.budDepth ?? 0,
    bloomDepth: target.bloomDepth ?? target.z ?? 0,
    z: target.z ?? 0,
  });
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function releaseHeartParticle(particle, rose, tMs) {
  const heartRoll = Math.random();
  let heartSize = 0;

  if (heartRoll > 0.88) {
    heartSize = randomBetween(11.5, 16.5);
  } else if (heartRoll > 0.46) {
    heartSize = randomBetween(7.2, 11.3);
  } else {
    heartSize = randomBetween(4.3, 7.1);
  }

  const sideBias = particle.heartSide || (Math.random() > 0.5 ? 1 : -1);
  const spread = particle.heartSpread ?? 0.45;
  const releaseRadius = rose.budRadius * (0.12 + spread * 0.34 + Math.random() * 0.22);

  particle.heartReleased = true;
  particle.renderAsHeart = true;
  particle.heartReleaseMs = tMs;
  particle.heartSize = Math.max(heartSize, particle.size * (2.1 + Math.random() * 0.9));
  particle.x += sideBias * releaseRadius * randomBetween(0.22, 0.54) + randomBetween(-10, 10);
  particle.y += randomBetween(-rose.budRadius * 0.18, rose.budRadius * 0.04);
  particle.vx = sideBias * randomBetween(0.8, 2.7) + randomBetween(-1.3, 1.3);
  particle.vy = -randomBetween(3.4, 6.2) - spread * 0.8;
  particle.drag = randomBetween(0.982, 0.991);
  particle.decay = randomBetween(0.006, 0.011);
  particle.life = randomBetween(0.95, 1.25);
  particle.glow = randomBetween(0.2, 0.34);
  particle.glowRadius = randomBetween(2.4, 3.6);
  particle.heartWave = Math.random() * Math.PI * 2;
}

export function initRoseFormation(galaxy, width, height) {
  const scale = Math.min(width, height) * 0.22;
  const centerX = width / 2;
  const centerY = height * 0.61;

  galaxy.explosionTime = 0;
  galaxy.rose = createRoseState(centerX, centerY, scale);

  const targets = [];

  const petalCount = 15000; // More petals = denser, more luxurious rose
  for (let i = 0; i < petalCount; i += 1) {
    const t = Math.random();
    const u = Math.random();

    let x = 0;
    let y = 0;
    let z = 0;

    const cupWidth = 0.6 + t * 0.4;
    const radius = Math.sin(t * Math.PI) * cupWidth;

    y = t * 2.2 - 1.2;

    const angle = u * Math.PI * 2 + t * 2.5;

    x = Math.cos(angle) * radius * 0.9;
    z = Math.sin(angle) * radius;

    const isOuterPetal = u > 0.6 && u < 0.9;
    const isInnerFold = u < 0.3 && t > 0.6;

    if (isOuterPetal && t > 0.7) {
      x += Math.cos(angle) * 0.2;
    }

    let rVal = 220;
    let gVal = 10;
    let bVal = 30;

    // Rich layered rose colour: deep crimson base, warm mid-pinks, pearlescent tips
    const petalZone = t + z * 0.2; // combine depth + height for colour zoning
    if (z < -0.25 || t < 0.18) {
      // Deep shadow interior — dark crimson / burgundy
      rVal = randomBetween(100, 150);
      gVal = randomBetween(0, 8);
      bVal = randomBetween(15, 30);
    } else if (petalZone < 0.3) {
      // Lower petal body — vivid crimson
      rVal = randomBetween(195, 225);
      gVal = randomBetween(8, 22);
      bVal = randomBetween(28, 50);
    } else if (petalZone < 0.6) {
      // Mid petal — warm raspberry / rose
      rVal = randomBetween(225, 248);
      gVal = randomBetween(30, 65);
      bVal = randomBetween(55, 90);
    } else if (isInnerFold && t > 0.65) {
      // Inner fold highlights — soft blush / pearlescent
      rVal = randomBetween(248, 255);
      gVal = randomBetween(80, 130);
      bVal = randomBetween(105, 150);
    } else {
      // Outer petal tips — bright hot-pink / rose
      rVal = randomBetween(235, 255);
      gVal = randomBetween(15, 40);
      bVal = randomBetween(60, 100);
    }

    let bloomLocalX = 0;
    let bloomLocalY = 0;
    let bloomLocalZ = 0;

    if (t < 0.18) {
      const innerT = t / 0.18;
      const spiralAngle = innerT * Math.PI * 10 + (u - 0.5) * 0.65;
      const spiralRadius = 0.06 + innerT * 0.34;

      bloomLocalX = Math.cos(spiralAngle) * spiralRadius * 0.6;
      bloomLocalZ = Math.sin(spiralAngle) * spiralRadius * 0.48;
      bloomLocalY = -0.18 + innerT * 0.12 + Math.cos(spiralAngle * 0.5) * 0.02;
    } else if (t < 0.72) {
      const layerT = (t - 0.18) / 0.54;
      const petalCountMid = 10 + Math.floor(layerT * 4);
      const petalFloat = u * petalCountMid;
      const petalIndex = Math.floor(petalFloat);
      const petalU = petalFloat - petalIndex;
      const side = petalU * 2 - 1;
      const sideCurve = 1 - side * side;
      const petalAngle = (petalIndex / petalCountMid) * Math.PI * 2 + layerT * 0.22;
      const reach = 0.28 + layerT * 0.72;
      const width = 0.11 + layerT * 0.24;

      bloomLocalX =
        Math.cos(petalAngle) * reach +
        (-Math.sin(petalAngle)) * side * width * (0.55 + layerT * 0.78);
      bloomLocalZ =
        Math.sin(petalAngle) * reach * 0.84 +
        Math.cos(petalAngle) * side * width * 0.58;
      bloomLocalY =
        -0.2 -
        reach * 0.12 -
        Math.abs(side) * 0.1 +
        sideCurve * 0.07 -
        Math.abs(bloomLocalZ) * 0.05;
    } else {
      const layerT = (t - 0.72) / 0.28;
      const petalCountOuter = 16;
      const petalFloat = u * petalCountOuter;
      const petalIndex = Math.floor(petalFloat);
      const petalU = petalFloat - petalIndex;
      const side = petalU * 2 - 1;
      const petalAngle = (petalIndex / petalCountOuter) * Math.PI * 2 + layerT * 0.1;
      const reach = 0.88 + layerT * 0.5;
      const width = 0.26 + layerT * 0.18;

      bloomLocalX =
        Math.cos(petalAngle) * reach +
        (-Math.sin(petalAngle)) * side * width * 1.18;
      bloomLocalZ =
        Math.sin(petalAngle) * reach * 0.92 +
        Math.cos(petalAngle) * side * width * 0.78;
      bloomLocalY =
        -0.28 -
        layerT * 0.12 -
        Math.abs(side) * 0.06 -
        Math.abs(bloomLocalZ) * 0.015 +
        Math.sin(petalAngle * 2) * 0.04;
    }

    const bloomPoint = projectRosePoint(centerX, centerY, scale, bloomLocalX, bloomLocalY, bloomLocalZ);

    // Increase base particle size for a more lush, dense rose
    const particleSize = Math.random() * 1.8 + 0.7 + (t > 0.6 ? Math.random() * 0.6 : 0);

    pushTarget(targets, {
      budX: centerX + x * scale,
      budY: centerY + y * scale,
      bloomX: bloomPoint.x,
      bloomY: bloomPoint.y,
      targetColor: `${Math.floor(rVal)},${Math.floor(gVal)},${Math.floor(bVal)}`,
      targetSize: particleSize,
      partType: 'petal',
      budDepth: z * 0.15,
      bloomDepth: bloomLocalZ,
      z: bloomLocalZ,
    });
  }

  const stemCount = 1800;
  for (let i = 0; i < stemCount; i += 1) {
    const t = Math.pow(Math.random(), 1.5);
    const y = 0.52 + t * 1.62;

    const widthBaseline = t < 0.2 ? 0.25 - t * 0.8 : 0.08;
    const x = Math_randnBM() * widthBaseline;

    let color = x < 0 ? '160,210,60' : '70,140,40';
    if (x > 0.04) color = '40,90,20';

    pushTarget(targets, {
      budX: centerX + x * scale,
      budY: centerY + y * scale,
      bloomX: centerX + x * scale,
      bloomY: centerY + (y + t * 0.05) * scale,
      targetColor: color,
      targetSize: Math.random() * 1.8 + 0.8,
      partType: 'stem',
      bloomDepth: -0.4,
    });
  }

  const sepalCount = 1200;
  const addSepalLayer = (baseAngle, bendDir, length, widthFactor) => {
    for (let i = 0; i < sepalCount / 3; i += 1) {
      const t = Math.pow(Math.random(), 1.4);
      const len = length * t;
      const spread = Math_randnBM() * 0.06 * (1.2 - t) * widthFactor;

      const bx = Math.sin(baseAngle) * 0.4 + bendDir * Math.pow(len, 1.2) * 1.4;
      const by = 0.48 - len * 1.38;

      let color = Math.random() > 0.5 ? '120,200,50' : '90,160,30';
      if (len > length * 0.7) color = '160,220,60';

      pushTarget(targets, {
        budX: centerX + (bx + spread) * scale,
        budY: centerY + (by + spread) * scale,
        bloomX: centerX + (bx * 1.18 + spread * 1.08 + bendDir * 0.18) * scale,
        bloomY: centerY + ((by + spread) - len * 0.18) * scale,
        targetColor: color,
        targetSize: Math.random() * 1.2 + 0.5,
        partType: 'sepal',
        bloomDepth: -0.18,
      });
    }
  };

  addSepalLayer(-0.4, -1, 0.9, 1.0);
  addSepalLayer(0.4, 1, 0.9, 1.0);
  addSepalLayer(0, -0.2, 0.6, 1.5);

  targets.sort((a, b) => a.z - b.z);
  targets.sort(() => Math.random() - 0.5);

  const candidates = galaxy.explosion.filter((particle) => !particle.isRoseConstellation && particle.size > 0.4);
  candidates.sort(() => Math.random() - 0.5);

  for (let i = 0; i < targets.length && i < candidates.length; i += 1) {
    const horizontalOffset = Math.abs((targets[i].bloomX - centerX) / (scale * 1.55));
    const heartSpread = clamp(horizontalOffset, 0, 1);
    const heartChance =
      targets[i].partType === 'petal'
        ? 0.03 + heartSpread * 0.065 + (targets[i].bloomDepth > 0 ? 0.01 : 0)
        : 0;

    candidates[i].roseBudX = targets[i].budX;
    candidates[i].roseBudY = targets[i].budY;
    candidates[i].roseBloomX = targets[i].bloomX;
    candidates[i].roseBloomY = targets[i].bloomY;
    candidates[i].roseBudDepth = targets[i].budDepth;
    candidates[i].roseBloomDepth = targets[i].bloomDepth;
    candidates[i].targetX = targets[i].budX;
    candidates[i].targetY = targets[i].budY;
    candidates[i].targetColor = targets[i].targetColor;
    candidates[i].targetSize = targets[i].targetSize;
    candidates[i].rosePartType = targets[i].partType;
    candidates[i].isRoseConstellation = true;
    candidates[i].renderDepth = targets[i].budDepth;
    candidates[i].heartCandidate = Math.random() < heartChance;
    candidates[i].heartDelayMs =
      targets[i].partType === 'petal'
        ? randomBetween(0, 1700) + heartSpread * 420
        : 0;
    candidates[i].heartSpread = heartSpread;
    candidates[i].heartSide =
      Math.sign(targets[i].bloomX - centerX) || (Math.random() > 0.5 ? 1 : -1);
  }
}

export function canGrabRose(galaxy) {
  return Boolean(
    galaxy.exploded &&
    galaxy.rose &&
    galaxy.explosionTime >= galaxy.rose.readyAtMs &&
    !galaxy.rose.bloomTriggered
  );
}

export function isPointInsideRoseBud(galaxy, x, y) {
  if (!canGrabRose(galaxy)) {
    return false;
  }

  return (
    Math.hypot(x - galaxy.rose.budCenterX, y - galaxy.rose.budCenterY) <=
    galaxy.rose.budRadius
  );
}

export function triggerRoseBloom(galaxy) {
  if (!canGrabRose(galaxy)) {
    return false;
  }

  galaxy.rose.bloomTriggered = true;
  galaxy.rose.noteStartMs = galaxy.explosionTime + 650;
  galaxy.rose.heartsStartMs = galaxy.rose.noteStartMs + 220;
  return true;
}

export function updateRoseFormation(galaxy) {
  if (!galaxy.exploded) return;

  galaxy.explosionTime += 16.666;
  const tMs = galaxy.explosionTime;
  const consolidationStartMs = 1200;
  const rose = galaxy.rose;

  if (rose?.bloomTriggered) {
    rose.bloomProgress += (1 - rose.bloomProgress) * 0.05;
    rose.textFadeProgress += (1 - rose.textFadeProgress) * 0.08;

    if (tMs >= rose.noteStartMs) {
      rose.noteProgress = Math.min(1, (tMs - rose.noteStartMs) / rose.noteDurationMs);
    }

    if (tMs >= rose.heartsStartMs) {
      rose.heartsTriggered = true;
      rose.heartsProgress += (1 - rose.heartsProgress) * 0.045;
    }
  } else if (rose) {
    rose.textFadeProgress *= 0.9;
  }

  if (tMs <= consolidationStartMs) {
    return;
  }

  const pullFactor = Math.min(0.25, (tMs - consolidationStartMs) * 0.0003);
  const bloom = rose?.bloomProgress ?? 0;
  const heartElapsed = rose?.heartsTriggered ? tMs - rose.heartsStartMs : -1;

  for (const particle of galaxy.explosion) {
    if (!particle.isRoseConstellation || particle.roseBudX == null) {
      continue;
    }

    if (rose?.heartsTriggered && particle.rosePartType === 'petal') {
      if (particle.heartCandidate && !particle.heartReleased && heartElapsed >= particle.heartDelayMs) {
        releaseHeartParticle(particle, rose, tMs);
      }

      if (particle.heartReleased) {
        const ageMs = tMs - (particle.heartReleaseMs ?? tMs);
        const liftBoost = 1 + Math.min(1.2, ageMs / 1100);

        particle.vx += Math.sin(tMs * 0.003 + particle.heartWave) * 0.08;
        particle.vy -= 0.022 * liftBoost;
        particle.glow = Math.min(0.5, (particle.glow || 0) + 0.018);
        particle.glowRadius = 3.25;
        particle.color = particle.targetColor;
        continue;
      }
    }

    particle.targetX = lerp(particle.roseBudX, particle.roseBloomX ?? particle.roseBudX, bloom);
    particle.targetY = lerp(particle.roseBudY, particle.roseBloomY ?? particle.roseBudY, bloom);
    particle.renderDepth = lerp(
      particle.roseBudDepth ?? 0,
      particle.roseBloomDepth ?? 0,
      bloom
    );

    const dx = particle.targetX - particle.x;
    const dy = particle.targetY - particle.y;

    particle.vx += dx * pullFactor;
    particle.vy += dy * pullFactor;

    particle.vx *= rose?.bloomTriggered ? 0.58 : 0.65;
    particle.vy *= rose?.bloomTriggered ? 0.58 : 0.65;

    if (!particle.roseColorSet) {
      particle.color = particle.targetColor;
      particle.size = particle.targetSize;
      particle.roseColorSet = true;
    }

    if (rose?.heartsTriggered && particle.rosePartType === 'petal') {
      const fadeStrength = particle.heartCandidate ? 0.42 : 0.78;
      particle.life = Math.max(0.1, 1 - rose.heartsProgress * fadeStrength);
    } else {
      particle.life = 1.0;
    }

    particle.glow = rose?.bloomTriggered
      ? Math.min(0.42, (particle.glow || 0) + 0.018)
      : Math.min(0.3, (particle.glow || 0) + 0.01);
    particle.glowRadius = rose?.bloomTriggered ? 2.3 : 1.8;
    particle.life = 1.0;
  }
}
