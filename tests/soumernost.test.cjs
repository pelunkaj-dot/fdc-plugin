'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../soumernost-geometrie.js'), 'utf8');
const geometry = vm.runInNewContext(source + '\nFajnZobrazeni');
const point = (x, y) => ({x, y});
const centre = point(5, 4);

function expectedPoint(p, step) {
  if (step.type === 'translation') return point(p.x + step.dx, p.y + step.dy);
  if (step.type === 'axis') {
    const foot = {
      v: point(step.position, p.y),
      h: point(p.x, step.position),
      d45: point((p.x + p.y - step.position) / 2, (p.x + p.y + step.position) / 2),
      d135: point((p.x - p.y + step.position) / 2, (p.y - p.x + step.position) / 2)
    }[step.axis];
    return point(2 * foot.x - p.x, 2 * foot.y - p.y);
  }
  const {center} = step;
  const angle = (step.type === 'central' ? 180 : step.angle * (step.clockwise ? 1 : -1)) * Math.PI / 180;
  const x = p.x - center.x;
  const y = p.y - center.y;
  return point(center.x + Math.round(Math.cos(angle) * x - Math.sin(angle) * y),
    center.y + Math.round(Math.sin(angle) * x + Math.cos(angle) * y));
}

for (const [angle, clockwise, x, y] of [
  [90, true, 5, 6], [90, false, 5, 2], [180, true, 3, 4], [180, false, 3, 4],
  [270, true, 5, 2], [270, false, 5, 6]
]) {
  const step = {type: 'rotation', center: centre, angle, clockwise};
  assert(geometry.samePoint(geometry.transform(point(7, 4), step), point(x, y)));
}

let count = 0;
const variants = new Set();
const angles = new Set();
const directions = new Set();
let hadPoint = false;
for (const mode of ['axis', 'central', 'translation', 'rotation', 'mixed']) {
  for (const difficulty of ['easy', 'medium', 'hard']) {
    const signatures = new Set();
    let previous = '';
    for (let i = 0; i < 550; i++) {
      const task = geometry.makeProblem(mode, difficulty, previous);
      variants.add(task.variant);
      if (task.stages[0].length === 1) hadPoint = true;
      assert.notEqual(task.signature, previous);
      signatures.add(task.signature);
      previous = task.signature;
      count++;

      for (const pts of task.stages) {
        assert(pts.every(geometry.inGrid));
        assert.equal(new Set(pts.map(({x, y}) => x + ',' + y)).size, pts.length);
      }
      task.steps.forEach((step, index) => {
        const original = task.stages[index];
        const image = task.stages[index + 1];
        assert(!geometry.sameShape(original, image));
        assert(geometry.sameShape(image, original.map(p => expectedPoint(p, step))));
        if (step.type === 'rotation') {
          angles.add(step.angle);
          directions.add(step.clockwise);
          const inverse = {...step, clockwise: !step.clockwise};
          assert(geometry.sameShape(original, image.map(p => geometry.transform(p, inverse))));
        }
        if (step.type === 'axis' || step.type === 'central') {
          assert(geometry.sameShape(original, image.map(p => geometry.transform(p, step))));
        }
      });
      if (task.variant === 'sequence') assert.equal(task.steps.length, 2);
      if (task.options) {
        assert.equal(task.options.length, 3);
        assert.equal(new Set(task.options.map(o => o.label)).size, 3);
        assert.equal(task.options.filter(o => o.correct).length, 1);
        if (task.variant === 'chooseImage') {
          const image = task.stages.at(-1);
          task.options.forEach(option => {
            assert(option.points.every(geometry.inGrid));
            assert.equal(geometry.sameShape(option.points, image), option.correct);
          });
        }
        if (task.variant === 'findAngle') {
          const step = task.steps[0];
          const image = task.stages[1];
          for (const option of task.options) {
            const original = task.stages[0];
            const candidate = original.map(p => expectedPoint(p, {...step, angle: parseInt(option.label, 10)}));
            assert.equal(geometry.sameShape(image, candidate), option.correct);
          }
        }
      }
    }
    assert(signatures.size > 90, `${mode}/${difficulty} produced only ${signatures.size} different tasks`);
  }
}
assert.deepEqual([...variants].sort(), ['chooseImage', 'draw', 'findAngle', 'findOriginal', 'findVector', 'recognize', 'sequence', 'vector']);
assert.deepEqual([...angles].sort(), [180, 270, 90]);
assert.equal(directions.size, 2);
assert(hadPoint);
console.log(`PASS: ${count} generated tasks, eight variants, exact coordinates, grid boundaries and unique answers.`);
