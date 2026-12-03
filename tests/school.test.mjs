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
