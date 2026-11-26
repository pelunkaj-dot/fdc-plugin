'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '../soustavy_rovnic.html'), 'utf8');
const firstScript = html.match(/<script>\s*("use strict";[\s\S]*?)<\/script>/)[1];
const {topics, check} = vm.runInNewContext(firstScript + '\n({topics:TOPICS,check:checkStep2})');

function evaluate(source, x, y) {
  const expression = source.replace(/−/g, '-').replace(/(\d)([xy])/g, '$1*$2');
  return Function('x', 'y', 'return ' + expression)(x, y);
}

function equation(text, x, y) {
  const [left, right] = text.split('=');
  return evaluate(left, x, y) - evaluate(right, x, y);
}

function displayed(html) {
  return html.replace(/<[^>]+>/g, '');
}

assert.equal(check('x = 3/2', 1.5, -4), 'x-found');
assert.equal(check('x = 3/2', 3, -4), 'wrong');
assert.equal(check('x = 3jablka', 3, -4), 'invalid');
assert.equal(check('x = 1,5', 1.5, -4), 'x-found');
assert.equal(check('−x + 2·y = -11', 3, -4), 'valid');
assert.equal(check('−x = 3', -3, 4), 'valid');

let count = 0;
for (const topic of topics) {
  for (const generate of topic.gen) {
    for (let i = 0; i < 180; i++) {
      const problem = generate();
      const equations = [problem.eq1text, problem.eq2text];
      const rows = equations.map(line => {
        assert(Math.abs(equation(line, problem.sx, problem.sy)) < 1e-9, topic.name);
        const offset = equation(line, 0, 0);
        return [equation(line, 1, 0) - offset, equation(line, 0, 1) - offset];
      });
      assert(Math.abs(rows[0][0] * rows[1][1] - rows[0][1] * rows[1][0]) > 1e-9,
        `${topic.name} produced a non-unique system: ${equations.join(', ')}`);
      assert(Math.abs(equation(displayed(problem.eq2html), problem.sx, problem.sy)) < 1e-9);
      if (!problem.eq1text.includes('/')) {
        assert(Math.abs(equation(displayed(problem.eq1html), problem.sx, problem.sy)) < 1e-9,
          `${topic.name} displayed ${displayed(problem.eq1html)}`);
      }
      const elimination = problem.solutionHTML.match(/Sečti: (.*?) →/);
      if (elimination) {
        assert(!elimination[1].includes('x'));
        assert(Math.abs(equation(elimination[1], problem.sx, problem.sy)) < 1e-9);
      }
      count++;
    }
  }
}
console.log(`PASS: ${count} generated systems, displayed equations, unique answers and exact elimination.`);
