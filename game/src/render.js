// DUSTBOUND SURVEY — render.js
// One job: draw the planet. Sky, stars, twin moons, distant mesas, the dune
// terrain with real elevation, site markers, hazard weather, the rover, and the
// scan pulse. Bright palette on purpose: the cover must read at 384 px wide.

import { SITES, HAZARDS, PLANET } from './data.js';
import { METRES_TO_PX } from './world.js';

// Camera: the rover sits at 38% of the canvas width; the world scrolls past.
function cameraX(roverMetres, viewWidthPx) {
  const worldX = roverMetres * METRES_TO_PX;
  return Math.max(0, worldX - viewWidthPx * 0.38);
}

export function drawScene(ctx, view, state) {
  const { width, height } = view;
  const { terrain, rover, rngStars, timeSec, visibility } = state;

  // --- Sky: pale peach to warm cream, bright so the frame reads small. ---
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#ffe9c9');
  sky.addColorStop(0.45, '#ffd9a8');
  sky.addColorStop(0.75, '#f7b878');
  sky.addColorStop(1, '#e08a52');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Stars: faint in a bright sky, visible near the top.
  ctx.fillStyle = 'rgba(120, 70, 20, 0.55)';
  for (const star of rngStars) {
    ctx.globalAlpha = 0.25 + star.twinkle * 0.4 * (0.5 + 0.5 * Math.sin(timeSec * star.rate + star.phase));
    ctx.fillRect(star.x * width, star.y * height * 0.3, star.size, star.size);
  }
  ctx.globalAlpha = 1;

  // Twin moons: clear of the HUD band and clear of the site labels.
  drawMoon(ctx, width * 0.55, height * 0.20, 20, '#fff3dd', '#e8c9a0');
  drawMoon(ctx, width * 0.66, height * 0.14, 11, '#f2b98a', '#c97e4e');

  // Distant mesas: two parallax layers, darker with distance.
  drawMesas(ctx, width, height, cameraX(rover.positionMetres, width) * 0.15, '#d98a54', 0.52);
  drawMesas(ctx, width, height, cameraX(rover.positionMetres, width) * 0.35, '#c06a38', 0.62);

  // Dust-storm haze when a storm is on screen: warm fog, never full black.
  const camX = cameraX(rover.positionMetres, width);
  drawHazardWeather(ctx, width, height, camX, state, timeSec);

  // Terrain: the dune profile with real elevation, filled rust gradient.
  drawTerrain(ctx, width, height, terrain, camX, visibility);

  // Site markers: named flags with distance labels, and surveyed check marks.
  drawSites(ctx, width, height, terrain, camX, state);

  // The rover, drawn at its world position.
  drawRover(ctx, width, height, terrain, camX, rover, state.timeSec);

  // Scan pulse: an expanding ring from the rover when scanning.
  if (rover.scan) drawScanPulse(ctx, width, height, terrain, camX, rover, state);

  // Vignette-free bottom strip: the ground line label.
  ctx.fillStyle = 'rgba(60, 25, 5, 0.55)';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`TARNIS TRAVERSE  ·  ${Math.round(rover.positionMetres)} m / ${PLANET.traverseMetres} m`, 10, height - 8);
}

function drawMoon(ctx, x, y, r, light, dark) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = light;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.2, r * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = dark;
  ctx.globalAlpha = 0.5;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(x + r * 0.35, y + r * 0.3, r * 0.25, 0, Math.PI * 2);
  ctx.fillStyle = dark;
  ctx.globalAlpha = 0.35;
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawMesas(ctx, width, height, offset, colour, horizon) {
  ctx.fillStyle = colour;
  const base = height * horizon;
  const mesas = [
    [0.02, 0.10, 46, 0.30], [0.16, 0.07, 60, 0.45], [0.30, 0.13, 38, 0.28], [0.47, 0.08, 54, 0.50],
    [0.62, 0.11, 44, 0.32], [0.78, 0.06, 62, 0.42], [0.90, 0.09, 40, 0.30],
  ];
  for (const [fx, fw, fh, topRatio] of mesas) {
    let x = ((fx * width - offset) % (width * 1.3) + width * 1.3) % (width * 1.3) - width * 0.15;
    const w = fw * width;
    const h = fh;
    const topW = w * topRatio;
    const topX = x + (w - topW) / 2;
    // Sloped sides, narrow flat cap: a butte, not a block.
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.lineTo(topX, base - h);
    ctx.lineTo(topX + topW, base - h);
    ctx.lineTo(x + w, base);
    ctx.closePath();
    ctx.fill();
    // Cap-rock band: a darker stripe just under the cap.
    ctx.fillStyle = 'rgba(60, 25, 5, 0.35)';
    ctx.fillRect(topX, base - h, topW, 5);
    ctx.fillStyle = colour;
  }
}

function drawTerrain(ctx, width, height, terrain, camX, visibility) {
  const groundY = height * 0.78;
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let px = 0; px <= width; px += 4) {
    const metres = (camX + px) / METRES_TO_PX;
    const y = groundY - terrain(metres);
    ctx.lineTo(px, y);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  const ground = ctx.createLinearGradient(0, groundY - 40, 0, height);
  ground.addColorStop(0, '#c96f3a');
  ground.addColorStop(0.5, '#a34d22');
  ground.addColorStop(1, '#6e2f12');
  ctx.fillStyle = ground;
  ctx.fill();

  // Dune crest highlight: a lighter stroke along the surface.
  ctx.beginPath();
  for (let px = 0; px <= width; px += 4) {
    const metres = (camX + px) / METRES_TO_PX;
    const y = groundY - terrain(metres);
    if (px === 0) ctx.moveTo(px, y);
    else ctx.lineTo(px, y);
  }
  ctx.strokeStyle = 'rgba(255, 214, 160, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Sparse rocks and pebbles for texture, deterministic by screen column.
  ctx.fillStyle = 'rgba(70, 30, 10, 0.5)';
  for (let px = 0; px < width; px += 37) {
    const metres = (camX + px) / METRES_TO_PX;
    const y = groundY - terrain(metres) + 6 + ((px * 7) % 13);
    ctx.beginPath();
    ctx.arc(px + ((px * 13) % 11), y, 2 + ((px * 5) % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  if (visibility < 1) {
    ctx.fillStyle = `rgba(232, 178, 120, ${0.25 * (1 - visibility)})`;
    ctx.fillRect(0, 0, width, height);
  }
}

function drawHazardWeather(ctx, width, height, camX, state, timeSec) {
  for (const hazard of HAZARDS) {
    const x0 = hazard.zone[0] * METRES_TO_PX - camX;
    const x1 = hazard.zone[1] * METRES_TO_PX - camX;
    if (x1 < -50 || x0 > width + 50) continue;
    // A translucent band over the hazard zone, labelled on the ground.
    ctx.fillStyle = hazard.id === 'shroud' ? 'rgba(201, 138, 75, 0.28)' : 'rgba(120, 90, 60, 0.12)';
    ctx.fillRect(Math.max(0, x0), height * 0.30, Math.min(width, x1) - Math.max(0, x0), height * 0.48);
    if (hazard.id === 'shroud') {
      // Blowing dust streaks inside the storm.
      ctx.strokeStyle = 'rgba(255, 220, 170, 0.5)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        const sx = ((x0 + i * 47 + timeSec * 90) % (x1 - x0 + 200)) + x0 - 100;
        const sy = height * (0.36 + (i % 5) * 0.08);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 34, sy + 6);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(60, 25, 5, 0.8)';
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.textAlign = 'center';
    const hlabel = `⚠ ${hazard.name}`;
    const hw = ctx.measureText(hlabel).width;
    // Clamp the label inside the canvas: a zone at the map edge still names itself.
    const hcx = Math.max(hw / 2 + 8, Math.min(width - hw / 2 - 8, (x0 + x1) / 2));
    ctx.fillStyle = 'rgba(20, 10, 2, 0.6)';
    ctx.fillRect(hcx - hw / 2 - 5, height * 0.34 - 13, hw + 10, 16);
    ctx.fillStyle = '#ffe9c9';
    ctx.fillText(hlabel, hcx, height * 0.34);
  }
}

function drawSites(ctx, width, height, terrain, camX, state) {
  const groundY = height * 0.78;
  for (const site of SITES) {
    const x = site.positionMetres * METRES_TO_PX - camX;
    if (x < -80 || x > width + 80) continue;
    const y = groundY - terrain(site.positionMetres);
    const surveyed = state.surveyed.has(site.id);
    const collected = state.collected.has(site.id);
    const isNext = state.nextSite && state.nextSite.id === site.id;

    // Flag pole and pennant.
    ctx.strokeStyle = surveyed ? '#2f7d32' : '#5a2c08';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 46);
    ctx.stroke();
    ctx.fillStyle = surveyed ? '#4caf50' : '#ff7a3c';
    ctx.beginPath();
    ctx.moveTo(x, y - 46);
    ctx.lineTo(x + 22, y - 40);
    ctx.lineTo(x, y - 34);
    ctx.closePath();
    ctx.fill();

    // Labels are skipped when the flag is near the canvas edge: a half-visible
    // plate reads as a mistake, while a flag at the edge reads as "more map".
    if (x < 45 || x > width - 45) continue;
    // Site name plate + resource tag. Adjacent sites sit ~120 px apart, so
    // odd sites draw their label block 36 px higher: no two plates collide.
    const lift = site.id % 2 === 1 ? 36 : 0;
    ctx.font = 'bold 12px Verdana, sans-serif';
    const label = `${site.id}. ${site.name}`;
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(20, 10, 2, 0.72)';
    ctx.fillRect(x - tw / 2 - 5, y - 66 - lift, tw + 10, 17);
    ctx.fillStyle = surveyed ? '#b8f0b8' : '#ffe9c9';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y - 53 - lift);

    // Resource tag above the name plate, shortened so it fits its site.
    ctx.font = '11px Verdana, sans-serif';
    const res = surveyed ? (collected ? `✓ ${site.resource}` : `✓ ${site.resource} · SCANNED`) : `${site.resource} · ${site.baseYield} BASE`;
    const rw = ctx.measureText(res).width;
    ctx.fillStyle = 'rgba(20, 10, 2, 0.55)';
    ctx.fillRect(x - rw / 2 - 4, y - 84 - lift, rw + 8, 15);
    ctx.fillStyle = '#fff3dd';
    ctx.fillText(res, x, y - 73 - lift);

    if (isNext) {
      // Pulsing ring on the next target site.
      const pulse = 1 + 0.12 * Math.sin(state.timeSec * 4);
      ctx.strokeStyle = '#ffd54a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y - 8, 26 * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawRover(ctx, width, height, terrain, camX, rover, timeSec) {
  const groundY = height * 0.78;
  const x = width * 0.38;
  const y = groundY - terrain(rover.positionMetres);
  const dir = rover.direction;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Dust kicked up behind the wheels.
  if (rover.dust > 0.05) {
    ctx.fillStyle = `rgba(232, 178, 120, ${0.35 * rover.dust})`;
    for (let i = 0; i < 6; i++) {
      const dx = -14 - i * 9 - Math.sin(timeSec * 3 + i) * 4;
      const dy = -4 - i * 3;
      ctx.beginPath();
      ctx.arc(dx, dy, 5 + i * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Wheels: two big spoked wheels with a spinning hub.
  for (const wx of [-16, 16]) {
    ctx.beginPath();
    ctx.arc(wx, -8, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#2b1a10';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(wx, -8, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#8a5a30';
    ctx.fill();
    ctx.strokeStyle = '#d8b28a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(wx - 8, -8);
    ctx.lineTo(wx + 8, -8);
    ctx.moveTo(wx, -16);
    ctx.lineTo(wx, 0);
    ctx.stroke();
    // Spin marker.
    const a = rover.wheelAngle;
    ctx.strokeStyle = '#ffd54a';
    ctx.beginPath();
    ctx.moveTo(wx, -8);
    ctx.lineTo(wx + Math.cos(a) * 9, -8 + Math.sin(a) * 9);
    ctx.stroke();
  }

  // Chassis: a long low body with a mast, dish and sample arm.
  ctx.fillStyle = '#ff7a3c';
  ctx.beginPath();
  ctx.moveTo(-26, -14);
  ctx.lineTo(24, -14);
  ctx.lineTo(28, -26);
  ctx.lineTo(-20, -26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe9c9';
  ctx.fillRect(-14, -30, 26, 5);
  // Mast + camera head.
  ctx.fillStyle = '#5a2c08';
  ctx.fillRect(8, -44, 3, 16);
  ctx.fillStyle = '#ffd54a';
  ctx.fillRect(4, -48, 12, 6);
  // Dish.
  ctx.strokeStyle = '#fff3dd';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-18, -34, 7, Math.PI * 0.9, Math.PI * 1.9);
  ctx.stroke();
  // Sample arm reaching down-forward.
  ctx.strokeStyle = '#5a2c08';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(24, -20);
  ctx.lineTo(34, -6);
  ctx.stroke();

  ctx.restore();

  // Rover name tag above the mast — high enough to clear every site plate.
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillStyle = 'rgba(20, 10, 2, 0.72)';
  const tag = 'DUSTBOUND-7 · YOU';
  const tw = ctx.measureText(tag).width;
  ctx.fillRect(x - tw / 2 - 5, y - 142, tw + 10, 17);
  ctx.fillStyle = '#ffd54a';
  ctx.textAlign = 'center';
  ctx.fillText(tag, x, y - 129);
}

function drawScanPulse(ctx, width, height, terrain, camX, rover, state) {
  const groundY = height * 0.78;
  const x = width * 0.38;
  const y = groundY - terrain(rover.positionMetres);
  const progress = rover.scan.progress;
  const rangePx = 120 * METRES_TO_PX * 3.2 * progress;
  ctx.strokeStyle = `rgba(255, 213, 74, ${1 - progress * 0.6})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y - 20, Math.max(4, rangePx), 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y - 20, Math.max(2, rangePx * 0.55), 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 233, 201, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}
