/* Body sítě mají počátek vlevo nahoře. Druhá složka roste směrem dolů. */
const FajnZobrazeni = (() => {
  'use strict';

  const width = 12;
  const height = 8;
  const directions = {v: 'svislá', h: 'vodorovná', d45: 'šikmá', d135: 'šikmá'};
  const names = {axis: 'Osová souměrnost', central: 'Středová souměrnost',
    translation: 'Posunutí', rotation: 'Otočení'};
  const shapes = [
    [[0, 0]], [[0, 0], [2, 1]],
    [[0, 0], [2, 0], [1, 2]], [[0, 0], [3, 0], [0, 2]],
    [[0, 0], [2, 0], [3, 1], [1, 2]], [[0, 0], [2, 0], [2, 1], [0, 2]],
    [[0, 0], [3, 0], [3, 1], [1, 1], [1, 2], [0, 2]],
    [[0, 0], [2, 0], [3, 1], [2, 2], [0, 2]]
  ];
  const pick = values => values[Math.floor(Math.random() * values.length)];
  const integer = (from, to) => from + Math.floor(Math.random() * (to - from + 1));
  const signed = max => pick([-1, 1]) * integer(1, max);
  const samePoint = (a, b) => a.x === b.x && a.y === b.y;
  const sameShape = (a, b) => a.length === b.length && a.every((p, i) => samePoint(p, b[i]));
  const inGrid = ({x, y}) => Number.isInteger(x) && Number.isInteger(y) &&
    x >= 0 && x <= width && y >= 0 && y <= height;

  function translate({x, y}, {dx, dy}) {
    return {x: x + dx, y: y + dy};
  }

  function rotate(point, center, angle, clockwise) {
    const x = point.x - center.x;
    const y = point.y - center.y;
    const turn = (angle / 90 * (clockwise ? 1 : -1) + 4) % 4;
    const offsets = [[x, y], [-y, x], [-x, -y], [y, -x]];
    const [dx, dy] = offsets[turn];
    return translate(center, {dx, dy});
  }

  function transform(point, step) {
    const {x, y} = point;
    if (step.type === 'translation') return translate(point, step);
    if (step.type === 'rotation') return rotate(point, step.center, step.angle, step.clockwise);
    if (step.type === 'central') return rotate(point, step.center, 180, true);
    const {axis, position: k} = step;
    if (axis === 'v') return {x: 2 * k - x, y};
    if (axis === 'h') return {x, y: 2 * k - y};
    if (axis === 'd45') return {x: y - k, y: x + k};
    return {x: k - y, y: k - x};
  }

  function vectorText({dx, dy}) {
    const distance = value => value === 1 ? '1 dílek' : `${value} dílky`;
    const parts = [];
    if (dx) parts.push(`o ${distance(Math.abs(dx))} ${dx > 0 ? 'doprava' : 'doleva'}`);
    if (dy) parts.push(`o ${distance(Math.abs(dy))} ${dy > 0 ? 'dolů' : 'nahoru'}`);
    return parts.join(' a ');
  }

  function directionText(clockwise) {
    return clockwise ? 've směru hodinových ručiček' : 'proti směru hodinových ručiček';
  }

  function describe(step, vectorOnGrid = false) {
    if (step.type === 'axis') return `Zobraz útvar v osové souměrnosti podle vyznačené osy (${directions[step.axis]}).`;
    if (step.type === 'central') return 'Zobraz útvar ve středové souměrnosti podle středu S.';
    if (step.type === 'translation') return vectorOnGrid
      ? 'Posuň útvar podle vyznačeného vektoru u.'
      : `Posuň vzor ${vectorText(step)}.`;
    return `Otoč vzor kolem středu O o ${step.angle}° ${directionText(step.clockwise)}.`;
  }

  function tip(step, inverse = false) {
    if (step.type === 'axis') return 'Od bodu veď kolmici k ose. Na druhé straně odměř stejnou vzdálenost od osy. Bod na ose zůstane na místě.';
    if (step.type === 'central') return 'Spoj bod se středem S. Pokračuj po stejné přímce za S o stejnou vzdálenost.';
    if (step.type === 'translation') return inverse
      ? 'Od zobrazeného bodu se vrať po síti o stejný počet kroků opačným směrem.'
      : 'Sleduj jeden odpovídající vrchol. Spočítej vodorovné a svislé kroky zvlášť. U všech bodů musí vyjít stejný posun.';
    return inverse
      ? 'Od obrazu se otoč kolem O o stejný úhel v opačném směru.'
      : 'Představ si úsečku od O k bodu. Otoč ji po čtvrtotáčkách zadaným směrem. Délka úsečky se nemění.';
  }

  function makeStep(type, difficulty) {
    if (type === 'axis') {
      const axes = difficulty === 'easy' ? ['v', 'h']
        : difficulty === 'medium' ? ['v', 'h', 'd45'] : ['v', 'h', 'd45', 'd135'];
      const axis = pick(axes);
      const position = {v: integer(4, 8), h: integer(3, 5), d45: integer(-3, 1), d135: integer(7, 12)}[axis];
      return {type, axis, position};
    }
    if (type === 'translation') {
      if (difficulty === 'easy') {
        return Math.random() < .5 ? {type, dx: signed(4), dy: 0} : {type, dx: 0, dy: signed(3)};
      }
      return {type, dx: signed(4), dy: signed(3)};
    }
    const center = {x: integer(4, 8), y: integer(3, 5)};
    if (type === 'central') return {type, center};
    const angle = difficulty === 'easy' ? 90 : pick(difficulty === 'medium' ? [90, 180] : [90, 180, 270]);
    return {type, center, angle, clockwise: Math.random() < .5};
  }

  function makeShape(difficulty, pointAllowed) {
    const sets = {easy: pointAllowed ? [0, 0, 1, 2, 3] : [2, 3],
      medium: [2, 3, 4, 5], hard: [3, 4, 5, 6, 7]};
    const shape = shapes[pick(sets[difficulty])];
    const mirrored = pick([-1, 1]);
    const angle = pick([0, 90, 180, 270]);
    const origin = {x: integer(0, width), y: integer(0, height)};
    return shape.map(([x, y]) => {
      const offset = rotate({x: x * mirrored, y}, {x: 0, y: 0}, angle, true);
      return translate(origin, {dx: offset.x, dy: offset.y});
    });
  }

  function shuffle(values) {
    for (let i = values.length - 1; i > 0; i--) {
      const j = integer(0, i);
      [values[i], values[j]] = [values[j], values[i]];
    }
    return values;
  }

  function otherImages(image) {
    const translations = [{dx: 1, dy: 0}, {dx: -1, dy: 0}, {dx: 0, dy: 1}, {dx: 0, dy: -1},
      {dx: 2, dy: 0}, {dx: -2, dy: 0}, {dx: 0, dy: 2}, {dx: 0, dy: -2}];
    return shuffle(translations).map(vector => image.map(p => translate(p, vector)))
      .filter(candidate => candidate.every(inGrid)).slice(0, 2);
  }

  function selectVariant(mode, difficulty) {
    if (mode === 'translation' && difficulty === 'hard') return pick(['vector', 'vector', 'findVector']);
    if (mode === 'rotation' && difficulty === 'hard') return pick(['draw', 'draw', 'findAngle']);
    if (mode !== 'mixed') return 'draw';
    if (difficulty === 'easy') return 'recognize';
    if (difficulty === 'medium') return pick(['chooseImage', 'findOriginal']);
    return pick(['sequence', 'sequence', 'findOriginal']);
  }

  function makeSteps(mode, difficulty, variant) {
    if (variant === 'sequence') {
      return shuffle([makeStep('translation', difficulty), makeStep(pick(['axis', 'rotation']), difficulty)]);
    }
    if (mode !== 'mixed') return [makeStep(mode, difficulty)];
    const type = variant === 'recognize' ? pick(['axis', 'translation', 'rotation']) : pick(Object.keys(names));
    return [makeStep(type, difficulty)];
  }

  function makeProblem(mode, difficulty, previous = '') {
    const variant = selectVariant(mode, difficulty);
    let candidate;
    for (let attempt = 0; attempt < 250; attempt++) {
      const steps = makeSteps(mode, difficulty, variant);
      const original = makeShape(difficulty, mode === 'translation' || mode === 'rotation');
      if (!original.every(inGrid)) continue;
      const stages = [original];
      for (const step of steps) stages.push(stages.at(-1).map(p => transform(p, step)));
      if (!stages.every(points => points.every(inGrid))) continue;
      if (steps.some((step, i) => sameShape(stages[i], stages[i + 1]))) continue;
      if (variant === 'findAngle' && original.some(p => samePoint(p, steps[0].center))) continue;
      if (['recognize', 'findVector', 'findAngle'].includes(variant) &&
          original.some(p => stages.at(-1).some(q => samePoint(p, q)))) continue;
      const signature = JSON.stringify([variant, steps, stages]);
      candidate = {variant, steps, stages, signature};
      if (signature !== previous) break;
    }
    // Pevný, přesně řešitelný příklad pro krajní případ opakovaně nevyhovujících náhodných voleb.
    if (!candidate) {
      const central = {type: 'central', center: {x: 6, y: 4}};
      const rotation = {type: 'rotation', center: {x: 6, y: 4}, angle: 90, clockwise: true};
      const axis = {type: 'axis', axis: 'v', position: 6};
      const translation = {type: 'translation', dx: 3, dy: difficulty === 'easy' ? 0 : 1};
      const steps = variant === 'sequence' ? [translation, rotation]
        : [{axis, central, translation, rotation, mixed: axis}[mode]];
      const stages = [[{x: 2, y: 1}, {x: 4, y: 1}, {x: 2, y: 3}]];
      for (const step of steps) stages.push(stages.at(-1).map(p => transform(p, step)));
      candidate = {variant, steps, stages, signature: JSON.stringify([variant, steps, stages])};
    }

    const {steps, stages} = candidate;
    const [step] = steps;
    const image = stages.at(-1);
    if (variant === 'recognize') {
      candidate.options = shuffle(['axis', 'translation', 'rotation']).map(type => ({label: names[type], correct: type === step.type}));
    } else if (variant === 'findVector') {
      candidate.options = shuffle([step, {...step, dx: -step.dx}, {...step, dy: -step.dy}])
        .map(vector => ({label: vectorText(vector), correct: vector === step}));
    } else if (variant === 'findAngle') {
      candidate.options = [90, 180, 270].map(angle => ({label: `${angle}°`, correct: angle === step.angle}));
    } else if (variant === 'chooseImage') {
      candidate.options = shuffle([image, ...otherImages(image)])
        .map((points, i) => ({label: `Obraz ${i + 1}`, points, correct: points === image}));
    }
    return candidate;
  }

  return {width, height, inGrid, samePoint, sameShape, transform, makeProblem, describe, directionText, tip};
})();
