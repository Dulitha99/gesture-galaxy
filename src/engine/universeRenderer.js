function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function easeOutBack(value) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(value - 1, 3) + c1 * Math.pow(value - 1, 2);
}

function rotatePoint(x, y, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  return {
    x: x * cos - y * sin,
    y: x * sin + y * cos,
  };
}

function smoothStep(value) {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function drawHeartPath(ctx, x, y, size) {
  const width = size * 0.95;
  const height = size * 0.92;

  ctx.beginPath();
  ctx.moveTo(x, y + height * 0.35);
  ctx.bezierCurveTo(
    x - width * 1.05, y - height * 0.22,
    x - width * 0.58, y - height * 1.06,
    x, y - height * 0.42
  );
  ctx.bezierCurveTo(
    x + width * 0.58, y - height * 1.06,
    x + width * 1.05, y - height * 0.22,
    x, y + height * 0.35
  );
  ctx.closePath();
}

function fillHeartGradient(ctx, x, y, size, colorA, colorB, alpha) {
  // Radial gradient gives hearts a glowing, dimensional look
  const grad = ctx.createRadialGradient(x, y - size * 0.1, 0, x, y, size * 1.1);
  grad.addColorStop(0, `rgba(${colorA},${alpha})`);
  grad.addColorStop(1, `rgba(${colorB},${alpha * 0.55})`);
  drawHeartPath(ctx, x, y, size);
  ctx.fillStyle = grad;
  ctx.fill();
}

export class UniverseRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    this.width = 0;
    this.height = 0;

    this.stars = this.createStars(180);
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;

    const w = window.innerWidth;
    const h = window.innerHeight;

    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;

    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;

    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.width = w;
    this.height = h;
  }

  createStars(count) {
    const stars = [];
    for (let i = 0; i < count; i += 1) {
      // Most stars white, some slightly blue or warm tinted
      const colorRoll = Math.random();
      const color = colorRoll > 0.85 ? '200,220,255' : colorRoll > 0.7 ? '255,240,200' : '255,255,255';
      stars.push({
        x: Math.random(),
        y: Math.random(),
        size: Math.random() * 1.4 + 0.2,
        alpha: Math.random() * 0.8 + 0.15,
        tw: Math.random() * Math.PI * 2,
        color,
      });
    }
    return stars;
  }

  // Dense extra star layer that appears after explosion (Milky Way field)
  createMilkyWayStars() {
    const stars = [];
    const count = 1800;
    for (let i = 0; i < count; i += 1) {
      // Cluster stars along a diagonal band (Milky Way)
      const bandT = Math.random();
      const inBand = Math.random() < 0.65;
      let x, y;
      if (inBand) {
        // Diagonal band from bottom-left to top-right
        const along = bandT;
        const perp = (Math.random() - 0.5) * 0.28; // band width
        x = along + perp * 0.4;
        y = (1 - along) * 0.85 + 0.08 + perp;
      } else {
        x = Math.random();
        y = Math.random();
      }
      const colorRoll = Math.random();
      const color = colorRoll > 0.6 ? '180,200,255' : colorRoll > 0.3 ? '220,230,255' : '255,255,255';
      stars.push({
        x: Math.max(0, Math.min(1, x)),
        y: Math.max(0, Math.min(1, y)),
        size: Math.random() * 1.1 + 0.15,
        alpha: Math.random() * 0.7 + 0.1,
        tw: Math.random() * Math.PI * 2,
        color,
        inBand,
      });
    }
    return stars;
  }

  clear() {
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  getGalaxyIntro(g) {
    const progress = clamp(g?.introProgress ?? 1, 0, 1);
    const eased = easeOutBack(progress);

    return {
      alpha: clamp(progress * 1.25, 0, 1),
      scale: lerp(0.16, 1, eased),
      lift: (1 - progress) * Math.min(this.height * 0.14, 110),
    };
  }

  drawBackground(g) {
    const ctx = this.ctx;

    // Transition progress after explosion (0 → 1 over 2 seconds)
    let tr = 0;
    if (g && g.exploded && g.explosionTime) {
      tr = Math.min(1.0, g.explosionTime / 2000);
    }

    // Base: always deep dark space (navy core → pure void)
    const base = ctx.createLinearGradient(0, 0, 0, this.height);
    base.addColorStop(0,   'rgba(2,2,12,1)');
    base.addColorStop(0.4, 'rgba(5,5,22,1)');
    base.addColorStop(1,   'rgba(1,1,8,1)');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, this.width, this.height);

    if (tr > 0) {
      // Subtle deep purple/blue tint across the sky (not bright!)
      const purple = ctx.createRadialGradient(
        this.width * 0.5, this.height * 0.45, 0,
        this.width * 0.5, this.height * 0.45, this.width * 0.9
      );
      purple.addColorStop(0,   `rgba(25, 10, 60, ${tr * 0.6})`);
      purple.addColorStop(0.5, `rgba(10, 5, 30, ${tr * 0.4})`);
      purple.addColorStop(1,   'rgba(0,0,0,0)');
      ctx.fillStyle = purple;
      ctx.fillRect(0, 0, this.width, this.height);

      // Milky Way band glow — soft diagonal streak
      const bandY0 = this.height * 0.7;
      const bandY1 = this.height * 0.15;
      const mw = ctx.createLinearGradient(0, bandY0, this.width, bandY1);
      mw.addColorStop(0,    'rgba(0,0,0,0)');
      mw.addColorStop(0.2,  `rgba(40, 25, 90, ${tr * 0.35})`);
      mw.addColorStop(0.45, `rgba(80, 55, 160, ${tr * 0.45})`);
      mw.addColorStop(0.55, `rgba(60, 40, 130, ${tr * 0.4})`);
      mw.addColorStop(0.8,  `rgba(30, 20, 70, ${tr * 0.3})`);
      mw.addColorStop(1,    'rgba(0,0,0,0)');
      ctx.fillStyle = mw;
      ctx.fillRect(0, 0, this.width, this.height);
    }
  }

  drawStars(t, g) {
    // Transition progress
    let tr = 0;
    if (g && g.exploded && g.explosionTime) {
      tr = Math.min(1.0, g.explosionTime / 2500);
    }

    // Base ambient stars (always visible)
    for (const star of this.stars) {
      const alpha = (star.alpha + Math.sin(t * 0.001 + star.tw) * 0.1) * 0.55;
      this.ctx.beginPath();
      this.ctx.fillStyle = `rgba(${star.color || '255,255,255'},${alpha})`;
      this.ctx.arc(star.x * this.width, star.y * this.height, star.size, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Dense Milky Way starfield fades in after explosion
    if (tr > 0) {
      if (!this.milkyWayStars) this.milkyWayStars = this.createMilkyWayStars();

      for (const star of this.milkyWayStars) {
        const twinkle = Math.sin(t * 0.0008 + star.tw) * 0.08;
        // Band stars are brighter than field stars
        const baseAlpha = star.inBand ? star.alpha * 0.9 : star.alpha * 0.5;
        const alpha = (baseAlpha + twinkle) * tr;
        if (alpha <= 0) continue;
        this.ctx.beginPath();
        this.ctx.fillStyle = `rgba(${star.color},${alpha})`;
        this.ctx.arc(star.x * this.width, star.y * this.height, star.size, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }
  }

  drawBlackHole(g, t) {
    const blackHole = g?.blackHole;
    if (!blackHole?.active) {
      return;
    }

    const ctx = this.ctx;
    const swirl = t * 0.0011 + blackHole.phase;

    ctx.save();
    ctx.translate(blackHole.x, blackHole.y);

    const ambient = ctx.createRadialGradient(0, 0, blackHole.coreRadius * 0.4, 0, 0, blackHole.glowRadius);
    ambient.addColorStop(0, 'rgba(0,0,0,0)');
    ambient.addColorStop(0.28, 'rgba(255,120,30,0.08)');
    ambient.addColorStop(0.58, 'rgba(255,95,10,0.16)');
    ambient.addColorStop(1, 'rgba(255,80,0,0)');
    ctx.fillStyle = ambient;
    ctx.beginPath();
    ctx.arc(0, 0, blackHole.glowRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = 'screen';
    ctx.lineCap = 'round';

    for (let i = 0; i < 7; i += 1) {
      const radius = blackHole.diskRadius * (0.5 + i * 0.11);
      const armWidth = blackHole.coreRadius * (0.36 - i * 0.03);
      const rotation = swirl * (1.05 + i * 0.03) + i * 0.88;
      const gradient = ctx.createLinearGradient(-radius, 0, radius, 0);

      gradient.addColorStop(0, 'rgba(255,110,15,0)');
      gradient.addColorStop(0.18, 'rgba(255,150,48,0.14)');
      gradient.addColorStop(0.46, 'rgba(255,212,140,0.84)');
      gradient.addColorStop(0.72, 'rgba(255,118,20,0.34)');
      gradient.addColorStop(1, 'rgba(255,90,10,0)');

      ctx.save();
      ctx.rotate(rotation);
      ctx.scale(1, 0.52 + i * 0.03);
      ctx.strokeStyle = gradient;
      ctx.shadowBlur = 22;
      ctx.shadowColor = 'rgba(255,130,30,0.34)';
      ctx.lineWidth = Math.max(2, armWidth);
      ctx.beginPath();
      ctx.arc(0, 0, radius, -1.2, 1.2, false);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.rotate(-swirl * 0.55);
    ctx.scale(1, 0.46);
    const ringGradient = ctx.createLinearGradient(-blackHole.diskRadius, 0, blackHole.diskRadius, 0);
    ringGradient.addColorStop(0, 'rgba(255,100,15,0)');
    ringGradient.addColorStop(0.3, 'rgba(255,140,45,0.4)');
    ringGradient.addColorStop(0.5, 'rgba(255,235,170,0.95)');
    ringGradient.addColorStop(0.7, 'rgba(255,125,25,0.4)');
    ringGradient.addColorStop(1, 'rgba(255,80,10,0)');
    ctx.strokeStyle = ringGradient;
    ctx.shadowBlur = 28;
    ctx.shadowColor = 'rgba(255,145,30,0.44)';
    ctx.lineWidth = blackHole.coreRadius * 0.72;
    ctx.beginPath();
    ctx.arc(0, 0, blackHole.diskRadius * 0.92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(0,0,0,0.98)';
    ctx.beginPath();
    ctx.arc(0, 0, blackHole.coreRadius, 0, Math.PI * 2);
    ctx.fill();

    const eventHorizon = ctx.createRadialGradient(0, 0, blackHole.coreRadius * 0.64, 0, 0, blackHole.coreRadius * 1.38);
    eventHorizon.addColorStop(0, 'rgba(0,0,0,0)');
    eventHorizon.addColorStop(0.42, 'rgba(255,180,95,0.22)');
    eventHorizon.addColorStop(0.7, 'rgba(255,120,25,0.5)');
    eventHorizon.addColorStop(1, 'rgba(255,90,10,0)');
    ctx.fillStyle = eventHorizon;
    ctx.beginPath();
    ctx.arc(0, 0, blackHole.coreRadius * 1.45, 0, Math.PI * 2);
    ctx.fill();

    if (g.active && g.collapseProgress > 0.72) {
      const pulse = 0.82 + Math.sin(t * 0.007) * 0.08;
      ctx.strokeStyle = `rgba(255,165,82,${0.25 + (g.collapseProgress - 0.72) * 0.55})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, blackHole.captureRadius * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawGalaxyGlow(g, collapse, intro) {
    if (collapse > 0.98) return;

    const ctx = this.ctx;
    const x = g.centerX;
    const y = g.centerY + intro.lift;
    const alphaScale = (1 - collapse) * intro.alpha;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = intro.alpha;

    const haloRadius = g.haloRadius * intro.scale;
    const halo = ctx.createRadialGradient(x, y, 0, x, y, haloRadius);
    halo.addColorStop(0, `rgba(125,210,255,${0.08 * alphaScale})`);
    halo.addColorStop(0.45, `rgba(70,120,255,${0.05 * alphaScale})`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, haloRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(x, y);
    ctx.scale(intro.scale, intro.scale);
    ctx.rotate(-0.18);
    ctx.scale(1, g.diskTilt || 0.48);

    const disk = ctx.createRadialGradient(0, 0, 0, 0, 0, g.radius * 1.05);
    disk.addColorStop(0, `rgba(255,245,228,${0.12 * alphaScale})`);
    disk.addColorStop(0.4, `rgba(130,210,255,${0.08 * alphaScale})`);
    disk.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = disk;
    ctx.beginPath();
    ctx.arc(0, 0, g.radius * 1.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(1, 1 / (g.diskTilt || 0.48));

    const barGlow = ctx.createLinearGradient(-g.barLength, 0, g.barLength, 0);
    barGlow.addColorStop(0, 'rgba(0,0,0,0)');
    barGlow.addColorStop(0.5, `rgba(255,244,220,${0.2 * alphaScale})`);
    barGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = barGlow;
    ctx.fillRect(-g.barLength * 1.2, -g.coreRadius * 0.55, g.barLength * 2.4, g.coreRadius * 1.1);

    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, g.coreRadius * 1.7);
    core.addColorStop(0, `rgba(255,250,240,${0.65 * alphaScale})`);
    core.addColorStop(0.35, `rgba(160,225,255,${0.28 * alphaScale})`);
    core.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, g.coreRadius * 1.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawGalaxy(g, t) {
    if (!g.active) return;

    const ctx = this.ctx;
    const collapse = g.collapseProgress;
    const baseRotation = t * 0.00011;
    const intro = this.getGalaxyIntro(g);

    this.drawGalaxyGlow(g, collapse, intro);

    ctx.save();
    ctx.translate(g.centerX, g.centerY + intro.lift);
    ctx.scale(intro.scale, intro.scale);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = intro.alpha;

    for (const star of g.points) {
      const rotated = rotatePoint(star.diskX, star.diskY, baseRotation / star.orbitSpeed);
      const ballX = Math.cos(star.ballAngle) * star.ballRadius;
      const ballY = Math.sin(star.ballAngle) * star.ballRadius * star.ballYScale;

      const x = lerp(rotated.x, ballX, collapse);
      const y = lerp(rotated.y, ballY, collapse);
      const alpha = clamp(
        star.brightness * (0.86 + Math.sin(t * 0.002 + star.twinkleOffset) * 0.14),
        0,
        1
      );

      ctx.beginPath();
      ctx.fillStyle = `rgba(${star.color},${alpha})`;
      ctx.arc(x, y, star.size, 0, Math.PI * 2);
      ctx.fill();

      if (star.haze) {
        ctx.beginPath();
        ctx.fillStyle = `rgba(${star.color},${alpha * 0.22})`;
        ctx.arc(x, y, star.size * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (collapse > 0.78) {
      const ballGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, g.coreRadius * 1.55);
      ballGlow.addColorStop(0, `rgba(255,250,240,${0.22 + collapse * 0.5})`);
      ballGlow.addColorStop(0.4, `rgba(115,215,255,${0.18 + collapse * 0.24})`);
      ballGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ballGlow;
      ctx.beginPath();
      ctx.arc(0, 0, g.coreRadius * 1.55, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawExplosion(g) {
    const ctx = this.ctx;

    if (g.impactFlash > 0) {
      ctx.fillStyle = `rgba(220, 240, 255, ${g.impactFlash * 0.5})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    if (!g.explosion || !g.explosion.length) return;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    const particles = g.explosion.some((particle) => particle.isRoseConstellation)
      ? [...g.explosion].sort((a, b) => {
          const depthA = a.renderDepth ?? 0;
          const depthB = b.renderDepth ?? 0;
          if (depthA !== depthB) {
            return depthA - depthB;
          }
          return a.y - b.y;
        })
      : g.explosion;

    for (const particle of particles) {
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.vx *= particle.drag;
      particle.vy *= particle.drag;
      
      if (!particle.isRoseConstellation || particle.renderAsHeart) {
        particle.life -= particle.decay;
      }
      
      if (particle.life <= 0) continue;

      ctx.fillStyle = `rgba(${particle.color},${Math.min(1, particle.life)})`;

      if (particle.renderAsHeart) {
        const heartAlpha = Math.min(1, particle.life);
        const heartSize = particle.heartSize ?? particle.size * 2;
        // Gradient heart: bright center → deeper crimson edge
        fillHeartGradient(ctx, particle.x, particle.y, heartSize, '255,120,160', '180,20,60', heartAlpha);
        // Bright inner highlight sparkle
        if (heartAlpha > 0.5) {
          ctx.fillStyle = `rgba(255,240,248,${heartAlpha * 0.35})`;
          drawHeartPath(ctx, particle.x, particle.y, heartSize * 0.42);
          ctx.fill();
        }
      } else {
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
      }

      if (particle.glow > 0.01) {
        ctx.fillStyle = `rgba(${particle.color},${Math.min(1, particle.life) * particle.glow})`;
        if (particle.renderAsHeart) {
          drawHeartPath(
            ctx,
            particle.x,
            particle.y,
            (particle.heartSize ?? particle.size * 2) * particle.glowRadius * 0.72
          );
        } else {
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.size * particle.glowRadius, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    }

    ctx.restore();
    g.explosion = g.explosion.filter(
      (p) => p.life > 0 || (p.isRoseConstellation && !p.renderAsHeart)
    );
  }

  drawRoseText(g) {
    if (!g.exploded || !g.explosionTime || !g.rose) return;

    const fadeStart = g.rose.readyAtMs - 300;
    const fadeEnd = g.rose.readyAtMs + 900;
    const baseAlpha = Math.max(0, Math.min(1, (g.explosionTime - fadeStart) / (fadeEnd - fadeStart)));
    const alpha = baseAlpha * (1 - (g.rose.textFadeProgress ?? 0));
    if (alpha <= 0) return;

    const ctx = this.ctx;
    const cx = g.rose.centerX;
    const cy = g.rose.budCenterY;

    ctx.save();

    ctx.shadowBlur = 60;
    ctx.shadowColor = `rgba(255, 80, 100, ${alpha * 0.6})`;

    const fontSize = Math.round(this.width * 0.072);
    ctx.font = `300 ${fontSize}px 'Georgia', serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = `rgba(180, 30, 50, ${alpha * 0.12})`;
    ctx.fillText('The rose is for you.', cx + 2, cy + 2);

    ctx.shadowBlur = 40;
    ctx.shadowColor = `rgba(255, 120, 140, ${alpha * 0.8})`;
    ctx.fillStyle = `rgba(255, 240, 240, ${alpha * 0.85})`;
    ctx.fillText('The rose is for you.', cx, cy);

    ctx.restore();
  }

  drawRoseLoveNote(g) {
    const rose = g?.rose;
    if (!g?.exploded || !rose?.bloomTriggered || rose.noteProgress <= 0) {
      return;
    }

    const ctx = this.ctx;
    const yBase = rose.centerY - rose.budRadius * 2.35;
    const line1Progress = smoothStep(rose.noteProgress / 0.62);
    const line2Progress = smoothStep((rose.noteProgress - 0.28) / 0.72);
    const alpha = Math.max(line1Progress, line2Progress) * 0.96;

    if (alpha <= 0) {
      return;
    }

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const fontSize = Math.round(this.width * 0.032);
    ctx.font = `400 ${fontSize}px 'Georgia', serif`;
    ctx.shadowBlur = 28;
    ctx.shadowColor = `rgba(255, 140, 190, ${alpha * 0.42})`;

    const lines = [
      {
        text: 'The rose may look beautiful,',
        progress: line1Progress,
        y: yBase,
      },
      {
        text: "But it's nothing to compare with you.",
        progress: line2Progress,
        y: yBase + fontSize * 1.28,
      },
    ];

    for (const line of lines) {
      if (line.progress <= 0) {
        continue;
      }

      const localAlpha = line.progress * alpha;
      ctx.fillStyle = `rgba(255, 237, 244, ${localAlpha})`;
      ctx.fillText(line.text, rose.centerX, line.y + (1 - line.progress) * 18);
    }

    ctx.restore();
  }

  drawRoseBloomGlow(g, t) {
    const rose = g?.rose;
    if (!g?.exploded || !rose?.bloomTriggered || rose.bloomProgress < 0.05) return;

    const ctx = this.ctx;
    const cx = rose.centerX;
    const cy = rose.centerY;
    const r = rose.budRadius;
    const p = rose.bloomProgress;
    const pulse = 0.92 + Math.sin(t * 0.004) * 0.08;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // Soft warm halo behind the rose
    const halo = ctx.createRadialGradient(cx, cy, r * 0.2 * pulse, cx, cy, r * 2.2 * pulse);
    halo.addColorStop(0,   `rgba(255,100,140,${p * 0.28})`);
    halo.addColorStop(0.4, `rgba(220,40,80,${p * 0.16})`);
    halo.addColorStop(0.75,`rgba(160,20,60,${p * 0.07})`);
    halo.addColorStop(1,   'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2.2 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Sparkle ring: tiny golden/pink dots orbiting the rose
    const sparkCount = 18;
    const sparkColors = ['255,220,100', '255,160,180', '255,240,200', '255,100,140'];
    for (let i = 0; i < sparkCount; i++) {
      const angle = (i / sparkCount) * Math.PI * 2 + t * 0.0012;
      const radiusVariance = 0.85 + Math.sin(t * 0.002 + i * 1.3) * 0.15;
      const sparkR = r * (1.05 + radiusVariance * 0.62);
      const sx = cx + Math.cos(angle) * sparkR;
      const sy = cy + Math.sin(angle) * sparkR * 0.7;
      const sparkAlpha = p * (0.4 + Math.sin(t * 0.003 + i * 0.9) * 0.3);
      const sparkSize = 1.2 + Math.sin(t * 0.005 + i * 2.1) * 0.8;
      const color = sparkColors[i % sparkColors.length];
      ctx.beginPath();
      ctx.arc(sx, sy, sparkSize, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${color},${sparkAlpha})`;
      ctx.fill();
      // Glow halo around each sparkle
      ctx.beginPath();
      ctx.arc(sx, sy, sparkSize * 2.8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${color},${sparkAlpha * 0.25})`;
      ctx.fill();
    }

    ctx.restore();
  }

  render(t, g) {
    this.clear();
    this.drawBackground(g);
    this.drawStars(t, g);
    this.drawBlackHole(g, t);
    this.drawGalaxy(g, t);
    this.drawRoseText(g);
    this.drawExplosion(g);
    this.drawRoseBloomGlow(g, t);
    this.drawRoseLoveNote(g);
  }
}
