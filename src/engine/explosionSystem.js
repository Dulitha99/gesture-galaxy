function pickExplosionColor() {
  const roll = Math.random();
  if (roll > 0.8) return '255,255,255'; 
  if (roll > 0.5) return '160,240,255'; 
  if (roll > 0.2) return '60,120,255';  
  return '255,220,180'; 
}

export function triggerExplosion(galaxy, impactX = galaxy.centerX, impactY = galaxy.centerY) {
  if (galaxy.exploded) {
    return false;
  }

  galaxy.throwTimer = 0;
  galaxy.throwInitiated = false;
  galaxy.exploded = true;
  galaxy.active = false;
  galaxy.thrown = false;
  galaxy.grabbed = false;
  galaxy.impactFlash = 1.0;
  galaxy.impactX = impactX;
  galaxy.impactY = impactY;
  galaxy.blackHole.active = false;
  galaxy.explosion = [];

  const particles = 8200;
  const clusterCount = 48;
  const clusters = [];

  for (let i = 0; i < clusterCount; i += 1) {
    clusters.push({
      angle: Math.random() * Math.PI * 2,
      speed: 4.0 + Math.random() * 14.0,
      spread: 0.05 + Math.random() * 0.3,
      color: pickExplosionColor(),
    });
  }

  for (let i = 0; i < particles; i += 1) {
    const useCluster = Math.random() > 0.3;
    const cluster = clusters[Math.floor(Math.random() * clusters.length)];

    const angle = useCluster
      ? cluster.angle + (Math.random() - 0.5) * cluster.spread
      : Math.random() * Math.PI * 2;

    const speed = useCluster
      ? cluster.speed + (Math.random() - 0.5) * 5.0
      : 1.0 + Math.random() * 18.0;

    const color = useCluster ? cluster.color : pickExplosionColor();
    const isChunk = Math.random() > 0.96;
    const size = isChunk ? 1.5 + Math.random() * 4.0 : 0.4 + Math.random() * 1.5;

    const life = 1.0 + Math.random() * 2.5;
    const drag = 0.95 + Math.random() * 0.04;
    const decay = 0.002 + Math.random() * 0.006;

    galaxy.explosion.push({
      x: galaxy.impactX + (Math.random() - 0.5) * 30,
      y: galaxy.impactY + (Math.random() - 0.5) * 30,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life,
      decay,
      drag,
      size,
      color,
      glow: isChunk ? 0.3 + Math.random() * 0.4 : 0.05 + Math.random() * 0.2,
      glowRadius: isChunk ? 3.0 + Math.random() * 3.0 : 1.2 + Math.random() * 1.5,
    });
  }

  return true;
}

export function updateExplosion(galaxy) {
  if (galaxy.exploded) {
    if (galaxy.impactFlash > 0) {
      galaxy.impactFlash -= 0.03;
    }
    return false; 
  }

  return false;
}
