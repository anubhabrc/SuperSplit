// Continuous swimming dynamics, independent of the canvas and display frame rate.
const TAU = Math.PI * 2;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const angleDifference = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export class FishSchool {
  constructor(width, height, { count = 96, seed = 2049 } = {}) {
    this.width = width;
    this.height = height;
    this.time = 0;
    this.pointer = { x: 0, y: 0, targetX: 0, targetY: 0, active: false, strength: 0 };
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    this.fish = Array.from({ length: count }, (_, index) => {
      const a = random() * TAU;
      const roaming = index % 8 === 0;
      const radius = roaming ? .32 + random() * .42 : .76 + random() * .33;
      const x = width * (.5 + Math.cos(a) * .4 * radius);
      const y = height * (.5 + Math.sin(a) * .35 * radius);
      const heading = Math.atan2(Math.cos(a) * height, -Math.sin(a) * width);
      const speed = 26 + random() * 13;
      return {
        x, y, previousX: x, previousY: y,
        heading, previousHeading: heading, turnRate: 0,
        speed, cruiseSpeed: speed,
        roaming,
        size: .76 + random() * .46,
        opacity: .4 + random() * .52,
        phase: random() * TAU,
        swimPhase: random() * TAU, previousSwimPhase: 0,
        individuality: .7 + random() * .6,
        alarm: 0, alarmX: 0, alarmY: 0,
        desiredTurn: 0, desiredSpeed: speed
      };
    });
    this.fish.forEach(f => { f.previousSwimPhase = f.swimPhase; });
  }

  resize(width, height) {
    const sx = width / this.width, sy = height / this.height;
    for (const f of this.fish) {
      f.x *= sx; f.previousX *= sx;
      f.y *= sy; f.previousY *= sy;
      f.alarmX *= sx; f.alarmY *= sy;
    }
    this.pointer.x *= sx; this.pointer.targetX *= sx;
    this.pointer.y *= sy; this.pointer.targetY *= sy;
    this.width = width; this.height = height;
  }

  setPointer(x, y) {
    const p = this.pointer;
    if (!p.active && p.strength < .01) { p.x = x; p.y = y; }
    p.targetX = x; p.targetY = y; p.active = true;
  }

  clearPointer() { this.pointer.active = false; }

  startle(x, y) {
    const radius = Math.min(150, this.width * .34);
    for (const f of this.fish) {
      const alarm = Math.max(0, 1 - Math.hypot(f.x - x, f.y - y) / radius) ** .7;
      if (alarm > f.alarm) {
        f.alarm = alarm;
        f.alarmX = x; f.alarmY = y;
      }
    }
  }

  step(dt) {
    this.time += dt;
    const p = this.pointer;
    const follow = 1 - Math.exp(-dt * 10);
    p.x += (p.targetX - p.x) * follow;
    p.y += (p.targetY - p.y) * follow;
    p.strength += ((p.active ? 1 : 0) - p.strength) * (1 - Math.exp(-dt * 5));
    const centerX = this.width * (.5 + Math.sin(this.time * .037) * .035);
    const centerY = this.height * (.5 + Math.sin(this.time * .029) * .03);
    const neighborhood = Math.min(98, this.width * .24);
    const neighborhood2 = neighborhood * neighborhood;

    // Read a shared snapshot before integrating, so update order cannot make
    // one side of the school react earlier than the other.
    for (const f of this.fish) {
      let alignmentX = 0, alignmentY = 0, cohesionX = 0, cohesionY = 0;
      let separationX = 0, separationY = 0, neighbors = 0;
      for (const other of this.fish) {
        if (other === f) continue;
        const dx = other.x - f.x, dy = other.y - f.y;
        const distance2 = dx * dx + dy * dy;
        if (distance2 < .001 || distance2 > neighborhood2) continue;
        const distance = Math.sqrt(distance2);
        const weight = 1 - distance / neighborhood;
        alignmentX += Math.cos(other.heading) * weight;
        alignmentY += Math.sin(other.heading) * weight;
        cohesionX += dx * weight; cohesionY += dy * weight;
        neighbors += weight;
        const personalSpace = 24 + 6 * f.size;
        if (distance < personalSpace) {
          const pressure = (1 - distance / personalSpace) ** 2;
          separationX -= dx / distance * pressure;
          separationY -= dy / distance * pressure;
        }
      }
      // Meandering is smooth and individual. The broad current only suggests
      // a direction; no fish is assigned an orbit, lane, or destination point.
      const wander = Math.sin(this.time * .31 + f.phase) * .65
        + Math.sin(this.time * .13 + f.phase * 2.7) * .35;
      let steerX = Math.cos(f.heading) * .9 + Math.cos(f.heading + wander) * .65;
      let steerY = Math.sin(f.heading) * .9 + Math.sin(f.heading + wander) * .65;
      if (neighbors > .01) {
        steerX += alignmentX / neighbors * .85 + cohesionX / neighbors * .004 + separationX * 2.7;
        steerY += alignmentY / neighbors * .85 + cohesionY / neighbors * .004 + separationY * 2.7;
      }
      const nx = (f.x - centerX) / (this.width * .405);
      const ny = (f.y - centerY) / (this.height * .365);
      const radius = Math.max(.01, Math.hypot(nx, ny));
      const current = f.roaming ? .22 : .48;
      steerX += -ny / radius * current;
      steerY += nx / radius * current;
      // A wide, soft bank lets shoals stretch, separate, and rejoin.
      const innerBank = f.roaming ? .22 : .56;
      const bank = radius > 1.08 ? -(radius - 1.08) * 2 : radius < innerBank ? (innerBank - radius) * 1.5 : 0;
      steerX += nx / radius * bank;
      steerY += ny / radius * bank;
      const margin = Math.min(76, this.width * .18);
      steerX += Math.max(0, (margin - f.x) / margin) ** 2 * 4;
      steerX -= Math.max(0, (f.x - this.width + margin) / margin) ** 2 * 4;
      steerY += Math.max(0, (margin - f.y) / margin) ** 2 * 4;
      steerY -= Math.max(0, (f.y - this.height + margin) / margin) ** 2 * 4;

      const dx = f.x - p.x, dy = f.y - p.y;
      const distance = Math.max(1, Math.hypot(dx, dy));
      const fear = Math.max(0, 1 - distance / 115) ** 2 * p.strength;
      steerX += dx / distance * fear * 5;
      steerY += dy / distance * fear * 5;
      // A tap is a brief startle, separate from gentle cursor avoidance.
      // Remember its origin after release, then coast back to normal swimming.
      let escapeX = f.x - f.alarmX, escapeY = f.y - f.alarmY;
      const escapeDistance = Math.hypot(escapeX, escapeY);
      if (escapeDistance < 1) { escapeX = Math.cos(f.heading); escapeY = Math.sin(f.heading); }
      else { escapeX /= escapeDistance; escapeY /= escapeDistance; }
      steerX += escapeX * f.alarm * 12;
      steerY += escapeY * f.alarm * 12;
      const desiredHeading = Math.atan2(steerY, steerX);
      const maxTurn = .7 + f.individuality * .3 + f.alarm * 6;
      f.desiredTurn = clamp(angleDifference(desiredHeading, f.heading) * (1.7 + f.alarm * 6), -maxTurn, maxTurn);
      f.desiredSpeed = f.cruiseSpeed * (.93 + Math.sin(this.time * .78 + f.phase) * .1 + fear * .5 + f.alarm * 2.5);
    }

    for (const f of this.fish) {
      f.previousX = f.x; f.previousY = f.y;
      f.previousHeading = f.heading; f.previousSwimPhase = f.swimPhase;
      f.turnRate += (f.desiredTurn - f.turnRate) * (1 - Math.exp(-dt * (2.4 + f.alarm * 24)));
      f.heading += f.turnRate * dt;
      f.speed += (f.desiredSpeed - f.speed) * (1 - Math.exp(-dt * (1.5 + f.alarm * 15)));
      f.x += Math.cos(f.heading) * f.speed * dt;
      f.y += Math.sin(f.heading) * f.speed * dt;
      f.swimPhase += (4 + f.speed * .037) * dt;
      f.alarm *= Math.exp(-dt * 2.5);
    }
  }
}
