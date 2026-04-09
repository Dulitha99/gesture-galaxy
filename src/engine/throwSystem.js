function releaseSpeed(vx, vy) {
  return Math.hypot(vx, vy);
}

export function updateThrow(galaxy) {
  if (!galaxy.thrown) return;

  galaxy.centerX += galaxy.velocityX;
  galaxy.centerY += galaxy.velocityY;

  // Minimal drag - galaxy must reach the border
  galaxy.velocityX *= 0.998;
  galaxy.velocityY *= 0.998;

  // Only stop if truly crawling — explosion should always fire first
  if (releaseSpeed(galaxy.velocityX, galaxy.velocityY) < 0.2) {
    galaxy.thrown = false;
    galaxy.velocityX = 0;
    galaxy.velocityY = 0;
  }
}

export function triggerThrow(galaxy, vx, vy) {
  galaxy.grabbed = false;
  galaxy.thrown = true;

  // Normalize direction and enforce a minimum speed (30px per frame)
  // so the galaxy ALWAYS travels fast enough to reach the border
  const raw = releaseSpeed(vx, vy);
  const dir = raw > 0 ? { x: vx / raw, y: vy / raw } : { x: 1, y: 0 };

  const launchSpeed = Math.max(30, raw * 2.0);

  galaxy.velocityX = dir.x * launchSpeed;
  galaxy.velocityY = dir.y * launchSpeed;
}

export function attemptThrow(galaxy, vx, vy) {
  if (!galaxy.active || !galaxy.grabbed || galaxy.thrown) return false;
  if (galaxy.collapseProgress < 0.82) return false;

  // Lower threshold so even moderate throws work
  const speed = releaseSpeed(vx, vy);
  if (speed < 8) return false;

  triggerThrow(galaxy, vx, vy);
  return true;
}