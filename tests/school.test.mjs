import test from 'node:test';
import assert from 'node:assert/strict';
import { FishSchool } from '../school.js';

const dt = 1 / 120;
const angleDifference = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

test('fish glide and turn within physical limits instead of snapping or teleporting', () => {
  const school = new FishSchool(704, 872);
  for (let step = 0; step < 1440; step++) {
    if (step === 400) school.setPointer(120, 200);
    if (step === 650) school.clearPointer();
    school.step(dt);
    for (const f of school.fish) {
      assert.ok([f.x, f.y, f.heading, f.speed].every(Number.isFinite));
      assert.ok(Math.hypot(f.x - f.previousX, f.y - f.previousY) < 100 * dt);
      assert.ok(Math.abs(angleDifference(f.heading, f.previousHeading)) < 2 * dt);
      assert.ok(f.x > -100 && f.x < 804 && f.y > -100 && f.y < 972);
    }
  }
});

test('nearby fish swim farther from a pointer than an undisturbed school', () => {
  const control = new FishSchool(704, 872);
  const disturbed = new FishSchool(704, 872);
  const point = { x: control.fish[0].x - 25, y: control.fish[0].y };
  const nearby = control.fish.map((f, i) => Math.hypot(f.x - point.x, f.y - point.y) < 80 ? i : -1).filter(i => i >= 0);
  disturbed.setPointer(point.x, point.y);
  for (let i = 0; i < 240; i++) { control.step(dt); disturbed.step(dt); }
  const averageDistance = school => nearby.reduce((sum, i) => sum + Math.hypot(school.fish[i].x - point.x, school.fish[i].y - point.y), 0) / nearby.length;
  assert.ok(averageDistance(disturbed) > averageDistance(control) + 5);
});

test('resizing preserves each fish position within the scene instead of restarting its path', () => {
  const school = new FishSchool(704, 872);
  for (let i = 0; i < 120; i++) school.step(dt);
  const before = school.fish.map(f => ({ x: f.x, y: f.y, heading: f.heading, phase: f.swimPhase }));
  school.resize(352, 654);
  school.fish.forEach((f, i) => {
    assert.equal(f.x, before[i].x * .5);
    assert.equal(f.y, before[i].y * .75);
    assert.equal(f.heading, before[i].heading);
    assert.equal(f.swimPhase, before[i].phase);
  });
});

test('a splash makes nearby fish dart away faster than cursor hover', () => {
  const hover = new FishSchool(704, 872);
  const tapped = new FishSchool(704, 872);
  const point = { x: hover.fish[0].x - 25, y: hover.fish[0].y };
  const nearby = hover.fish.map((f, i) => Math.hypot(f.x - point.x, f.y - point.y) < 80 ? i : -1).filter(i => i >= 0);
  const average = (school, value) => nearby.reduce((sum, i) => sum + value(school.fish[i]), 0) / nearby.length;
  hover.setPointer(point.x, point.y);
  tapped.setPointer(point.x, point.y);
  tapped.startle(point.x, point.y);
  for (let i = 0; i < 12; i++) { hover.step(dt); tapped.step(dt); }
  assert.ok(average(tapped, f => f.speed) > average(hover, f => f.speed) * 2);
  for (let i = 12; i < 72; i++) { hover.step(dt); tapped.step(dt); }
  const distance = f => Math.hypot(f.x - point.x, f.y - point.y);
  assert.ok(average(tapped, distance) > average(hover, distance) + 20);
});

test('a released tap causes a brief continuous escape, then fish settle back to cruising', () => {
  const school = new FishSchool(704, 872);
  const fish = school.fish[0];
  const before = { x: fish.x, y: fish.y, heading: fish.heading };
  school.setPointer(fish.x - 25, fish.y);
  school.startle(fish.x - 25, fish.y);
  school.clearPointer();
  assert.deepEqual({ x: fish.x, y: fish.y, heading: fish.heading }, before);
  for (let i = 0; i < 720; i++) {
    school.step(dt);
    for (const f of school.fish) {
      assert.ok(Math.hypot(f.x - f.previousX, f.y - f.previousY) < 230 * dt);
      assert.ok(Math.abs(angleDifference(f.heading, f.previousHeading)) < 12 * dt);
      assert.ok(Number.isFinite(f.x) && Number.isFinite(f.y));
    }
    if (i === 11) assert.ok(fish.speed > fish.cruiseSpeed * 2);
  }
  for (const f of school.fish) assert.ok(f.speed < f.cruiseSpeed * 1.15);
});
