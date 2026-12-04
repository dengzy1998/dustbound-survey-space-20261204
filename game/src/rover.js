// DUSTBOUND SURVEY — rover.js
// One job: the rover itself. Position on the traverse, speed, power, and the
// drive / scan / collect actions. The rover never teleports: it drives, and
// driving costs power.

export const ROVER = {
  // Top speed on open ground, metres per second.
  topSpeed: 46,
  // Acceleration, metres per second squared.
  accel: 60,
  // Power: 100 at touchdown. Driving drains, standing still recharges by solar.
  maxPower: 100,
  driveDrainPerSecond: 2.2,
  solarRechargePerSecond: 3.0,
  // Collecting a sample costs power; scanning costs power too.
  scanCost: 4,
  collectCost: 3,
};

export function makeRover() {
  return {
    positionMetres: 40,
    speed: 0,
    direction: 1,
    power: 100,
    driving: false,
    // Autodrive target set by clicking a site marker (mouse play).
    autoTargetMetres: null,
    // Scan state: null, or { siteId, progress 0..1, revealedYield }.
    scan: null,
    // Wheel spin for the renderer, radians.
    wheelAngle: 0,
    // Dust kicked up behind the rover, 0..1, for the renderer.
    dust: 0,
  };
}

// Drive the rover for dt seconds. input: -1 (left), 0, +1 (right).
// factors come from world.factorsAt(): hazards slow the rover down.
export function driveRover(rover, input, dt, factors) {
  const targetSpeed = input * ROVER.topSpeed * factors.speed;
  const rate = ROVER.accel * dt;
  if (rover.speed < targetSpeed) rover.speed = Math.min(rover.speed + rate, targetSpeed);
  else if (rover.speed > targetSpeed) rover.speed = Math.max(rover.speed - rate, targetSpeed);

  rover.positionMetres += rover.speed * dt;
  if (rover.positionMetres < 0) {
    rover.positionMetres = 0;
    rover.speed = 0;
  }
  if (rover.positionMetres > 4800) {
    rover.positionMetres = 4800;
    rover.speed = 0;
  }
  rover.driving = Math.abs(rover.speed) > 0.5;
  if (rover.driving) rover.direction = rover.speed > 0 ? 1 : -1;
  rover.wheelAngle += (rover.speed * dt) / 0.55;
  rover.dust = rover.driving ? Math.min(1, rover.dust + dt * 2) : Math.max(0, rover.dust - dt * 3);

  // Power: driving drains, standing still recharges in sunlight.
  if (rover.driving) {
    rover.power = Math.max(0, rover.power - ROVER.driveDrainPerSecond * dt);
  } else {
    rover.power = Math.min(ROVER.maxPower, rover.power + ROVER.solarRechargePerSecond * factors.recharge * dt);
  }
  return rover;
}

// Start a scan at a site. Returns the scan object, or null if power is too low.
export function startScan(rover, site) {
  if (rover.power < ROVER.scanCost) return null;
  rover.power -= ROVER.scanCost;
  rover.scan = { siteId: site.id, progress: 0, revealedYield: null };
  return rover.scan;
}

// Advance a scan; returns true when the scan completes this tick.
export function tickScan(rover, dt) {
  if (!rover.scan) return false;
  rover.scan.progress += dt / 1.6;
  if (rover.scan.progress >= 1) {
    rover.scan.progress = 1;
    return true;
  }
  return false;
}

// Collect a surveyed site's samples. Returns the sample count, or 0 if the
// rover cannot collect (not at the site, already collected, no power).
export function collectAt(rover, site, yieldCount) {
  if (rover.power < ROVER.collectCost) return 0;
  rover.power -= ROVER.collectCost;
  return yieldCount;
}

export function powerPercent(rover) {
  return Math.round((rover.power / ROVER.maxPower) * 100);
}

export function speedKmh(rover) {
  return Math.abs(rover.speed) * 3.6;
}
