function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function rotatePoint(x, y, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  return {
    x: x * cos - y * sin,
    y: x * sin + y * cos,
  };
}

function createBlackHoleState() {
  return {
    active: false,
    baseX: 0,
    baseY: 0,
    x: 0,
    y: 0,
    time: 0,
    phase: 0,
    orbitX: 0,
    orbitY: 0,
    coreRadius: 0,
    diskRadius: 0,
    glowRadius: 0,
    captureRadius: 0,
  };
}

function resetBlackHole(galaxy, width, height) {
  const coreRadius = Math.min(width, height) * 0.05;
  const baseX = width * 0.68;
  const baseY = height * 0.34;

  galaxy.blackHole = {
    active: true,
    baseX,
    baseY,
    x: baseX,
    y: baseY,
    time: Math.random() * Math.PI * 2,
    phase: Math.random() * Math.PI * 2,
    orbitX: clamp(width * 0.09, 60, 135),
    orbitY: clamp(height * 0.065, 38, 88),
    coreRadius,
    diskRadius: coreRadius * 2.1,
    glowRadius: coreRadius * 4.5,
    captureRadius: coreRadius * 1.45,
  };
}

function createPoint({
  x,
  y,
  size,
  brightness,
  color,
  orbitFactor = 1,
  ballRadius,
  ballAngle,
  ballYScale = 1,
  haze = false,
}) {
  return {
    diskX: x,
    diskY: y,
    size,
    brightness,
    color,
    orbitSpeed: orbitFactor,
    twinkleOffset: Math.random() * Math.PI * 2,
    ballRadius,
    ballAngle,
    ballYScale,
    haze,
  };
}

export function createGalaxySystem() {
  return {
    active: false,
    grabbed: false,
    thrown: false,
    exploded: false,

    centerX: 0,
    centerY: 0,

    targetX: 0,
    targetY: 0,

    velocityX: 0,
    velocityY: 0,
    throwInitiated: false,
    throwTimer: 0,

    radius: 0,
    coreRadius: 0,
    haloRadius: 0,
    barLength: 0,
    diskTilt: 0,
    diskRotation: 0,
    introProgress: 0,

    collapseProgress: 0,

    points: [],
    explosion: [],

    impactFlash: 0,
    impactX: 0,
    impactY: 0,
    explosionTime: 0,
    blackHole: createBlackHoleState(),
    rose: null,
  };
}

export function spawnGalaxy(galaxy, width, height) {
  galaxy.active = true;
  galaxy.grabbed = false;
  galaxy.thrown = false;
  galaxy.exploded = false;

  galaxy.centerX = width / 2;
  galaxy.centerY = height / 2;
  galaxy.targetX = width / 2;
  galaxy.targetY = height / 2;

  galaxy.velocityX = 0;
  galaxy.velocityY = 0;
  galaxy.throwInitiated = false;
  galaxy.throwTimer = 0;

  galaxy.radius = Math.min(width * 0.28, height * 0.35); // Slighly larger scale
  galaxy.coreRadius = galaxy.radius * 0.12; 
  galaxy.haloRadius = galaxy.radius * 1.1;
  galaxy.barLength = galaxy.radius * 0.35; 
  galaxy.diskTilt = 0.52;
  galaxy.diskRotation = -0.32;
  galaxy.introProgress = 0;

  galaxy.collapseProgress = 0;
  galaxy.points = [];
  galaxy.explosion = [];
  galaxy.rose = null;
  resetBlackHole(galaxy, width, height);

  const points = [];

  const pushPoint = (config) => {
    const rotated = rotatePoint(config.x, config.y, galaxy.diskRotation);
    points.push(
      createPoint({
        ...config,
        x: rotated.x,
        y: rotated.y,
      })
    );
  };

  // 1. CORE BULGE 
  const coreCount = 1800; // Thicker, warm core
  for (let i = 0; i < coreCount; i += 1) {
    const r = Math.pow(Math.random(), 2.2) * galaxy.coreRadius * 1.3;
    const a = Math.random() * Math.PI * 2;
    pushPoint({
      x: Math.cos(a) * r,
      y: Math.sin(a) * r * randomBetween(0.85, 1.0),
      size: randomBetween(1.2, 3.5),
      brightness: randomBetween(0.8, 1.0),
      color: Math.random() > 0.4 ? '255,248,220' : '255,230,195',
      orbitFactor: randomBetween(1.2, 1.8),
      ballRadius: Math.random() * galaxy.radius * 0.04,
      ballAngle: Math.random() * Math.PI * 2,
      ballYScale: randomBetween(0.92, 1.05),
    });
  }

  // 2. CENTRAL BAR
  const barCount = 1500;
  for (let i = 0; i < barCount; i += 1) {
    const along = (Math.random() - 0.5) * galaxy.barLength * 2;
    const norm = Math.abs(along) / galaxy.barLength;
    const taper = 1 - Math.pow(norm, 1.8);
    // Softer gaussian spread for the bar
    const thickness = galaxy.coreRadius * (0.35 + taper * 0.65);
    // Random normal distribution-like spread
    const u1 = Math.random(), u2 = Math.random();
    const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    const y = z0 * thickness * 0.4; 

    pushPoint({
      x: along,
      y,
      size: randomBetween(0.8, 2.2),
      brightness: Math.max(0.4, 0.9 - norm * 0.4),
      color: Math.random() > 0.5 ? '255,235,190' : '255,220,170',
      orbitFactor: randomBetween(0.95, 1.4),
      ballRadius: Math.random() * galaxy.radius * 0.045,
      ballAngle: Math.random() * Math.PI * 2,
      ballYScale: randomBetween(0.9, 1.05),
    });
  }

  // 3. SPIRAL ARMS 
  // Logarithmic spirals
  const arms = [
    { baseAngle: 0, strength: 3.5, count: 2200, type: 'major', offset: galaxy.barLength * 0.8 },
    { baseAngle: Math.PI, strength: 3.5, count: 2200, type: 'major', offset: galaxy.barLength * 0.8 },
    { baseAngle: Math.PI / 2 + 0.5, strength: 3.9, count: 1200, type: 'minor', offset: galaxy.coreRadius * 1.4 },
    { baseAngle: -Math.PI / 2 + 0.5, strength: 3.9, count: 1200, type: 'minor', offset: galaxy.coreRadius * 1.4 }
  ];

  arms.forEach((arm) => {
    for (let i = 0; i < arm.count; i += 1) {
      // Use square root for more points closer to center
      const t = Math.pow(Math.random(), 0.65);
      const radial = arm.offset + t * (galaxy.radius - arm.offset);
      
      const bend = t * arm.strength; 
      const angle = arm.baseAngle + bend;

      // Gaussian spread perpendicular to arm
      const u1 = Math.random(), u2 = Math.random();
      const z0 = Math.sqrt(-2.0 * Math.log(u1 || 0.001)) * Math.cos(2.0 * Math.PI * u2);
      
      // Spread increases further out
      const widthSpread = z0 * (0.05 + t * 0.12) * galaxy.radius;
      
      const centerX = Math.cos(angle) * radial;
      const centerY = Math.sin(angle) * radial * galaxy.diskTilt;

      // Perpendicular vector for thickness
      const px = -Math.sin(angle);
      const py = Math.cos(angle) * galaxy.diskTilt;

      const x = centerX + px * widthSpread;
      const y = centerY + py * widthSpread;

      let color = '200,225,255';
      let size = randomBetween(0.6, 1.7);
      let haze = false;

      // Determine color based on position (t) and distance from arm center (widthSpread)
      const isInner = t < 0.55;
      if (isInner && Math.random() < 0.35) {
        // HII regions / Dense warm dust lines
        color = Math.random() > 0.5 ? '255,100,120' : '230,80,100'; // more pink/red
        size = randomBetween(1.3, 2.7);
        if (Math.random() < 0.1) { haze = true; size *= 1.5; }
      } else if (t < 0.25) {
        // Transition core
        color = '255,240,210';
      } else {
        // Bright blue sweep with some vibrant cyan highlights
        color = Math.random() > 0.3 ? '70,140,255' : '150,210,255';
        if (Math.random() < 0.08) { haze = true; size = randomBetween(2.2, 4.5); color = '60,150,255'; }
      }

      pushPoint({
        x: x,
        y: y,
        size,
        brightness: randomBetween(0.3, 0.9) * (1 - t * 0.4),
        color,
        orbitFactor: randomBetween(0.5, 0.95),
        ballRadius: randomBetween(0, galaxy.radius * 0.08),
        ballAngle: Math.random() * Math.PI * 2,
        ballYScale: randomBetween(0.9, 1.08),
        haze
      });
    }
  });

  // 4. BACKGROUND DUST & FILLER
  const dustCount = 2000;
  for (let i = 0; i < dustCount; i += 1) {
    const radial = galaxy.coreRadius * 0.5 + Math.pow(Math.random(), 0.8) * galaxy.radius * 0.95;
    const a = Math.random() * Math.PI * 2;
    
    pushPoint({
      x: Math.cos(a) * radial,
      y: Math.sin(a) * radial * galaxy.diskTilt,
      size: randomBetween(0.25, 0.9),
      brightness: randomBetween(0.04, 0.18),
      color: Math.random() > 0.8 ? '210,100,120' : '90,150,255',
      orbitFactor: randomBetween(0.4, 0.8),
      ballRadius: randomBetween(0, galaxy.radius * 0.08),
      ballAngle: Math.random() * Math.PI * 2,
      ballYScale: randomBetween(0.9, 1.08),
    });
  }

  // 5. LIGHT HALO
  const haloCount = 250;
  for (let i = 0; i < haloCount; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const r = galaxy.coreRadius * 1.2 + Math.pow(Math.random(), 0.6) * galaxy.haloRadius;

    pushPoint({
      x: Math.cos(a) * r,
      y: Math.sin(a) * r * randomBetween(0.85, 1.0),
      size: randomBetween(0.3, 1.1),
      brightness: randomBetween(0.06, 0.22),
      color: Math.random() > 0.6 ? '180,210,255' : '255,240,225',
      orbitFactor: randomBetween(0.15, 0.35),
      ballRadius: randomBetween(0, galaxy.radius * 0.06),
      ballAngle: Math.random() * Math.PI * 2,
      ballYScale: randomBetween(0.9, 1.04),
    });
  }

  galaxy.points = points;
}

export function moveGalaxy(galaxy, x, y) {
  galaxy.targetX = x;
  galaxy.targetY = y;
}

export function updateGalaxy(galaxy, width, height) {
  if (!galaxy.active) return;

  galaxy.introProgress += (1 - galaxy.introProgress) * 0.09;

  const targetState = galaxy.grabbed ? 1 : 0;
  galaxy.collapseProgress += (targetState - galaxy.collapseProgress) * 0.07;

  if (galaxy.grabbed && !galaxy.thrown) {
    galaxy.centerX += (galaxy.targetX - galaxy.centerX) * 0.38;
    galaxy.centerY += (galaxy.targetY - galaxy.centerY) * 0.38;
  }

  const blackHole = galaxy.blackHole;
  if (!blackHole?.active) {
    return;
  }

  blackHole.time += 0.012;

  const marginX = blackHole.glowRadius + 18;
  const marginY = blackHole.glowRadius * 0.7 + 18;
  const driftX =
    Math.cos(blackHole.time * 0.92 + blackHole.phase) * blackHole.orbitX +
    Math.sin(blackHole.time * 0.41 + blackHole.phase) * blackHole.orbitX * 0.28;
  const driftY =
    Math.sin(blackHole.time * 0.77 + blackHole.phase * 0.4) * blackHole.orbitY +
    Math.cos(blackHole.time * 0.36 + blackHole.phase) * blackHole.orbitY * 0.22;

  blackHole.x = clamp(blackHole.baseX + driftX, marginX, width - marginX);
  blackHole.y = clamp(blackHole.baseY + driftY, marginY, height - marginY);
}

export function isGalaxyInsideBlackHole(galaxy) {
  const blackHole = galaxy.blackHole;

  if (!galaxy.active || galaxy.exploded || !galaxy.grabbed || !blackHole?.active) {
    return false;
  }

  if (galaxy.collapseProgress < 0.84) {
    return false;
  }

  return (
    Math.hypot(galaxy.centerX - blackHole.x, galaxy.centerY - blackHole.y) <=
    blackHole.captureRadius
  );
}
