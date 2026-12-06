const SVG_NS = 'http://www.w3.org/2000/svg';
const INSET = 12;
const GAP = 7;
const CHAMBER_WIDTH = 174;
const BALLS_PER_ROW = 5;
const ROW_SPACING = 34;
const BALL_RADIUS = 12;

function shape(name, attributes) {
  const element = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

export function renderBox(svg, contents, description, tuple, cover) {
  const width = 2 * INSET + tuple.length * CHAMBER_WIDTH + (tuple.length - 1) * GAP;
  const total = tuple.reduce((sum, count) => sum + count, 0);
  const rows = Math.max(2, Math.ceil(total / BALLS_PER_ROW));
  const chamberHeight = 28 + rows * ROW_SPACING;
  const height = chamberHeight + 30;
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const housing = [
    shape('rect', { x: 2, y: 6, width: width - 4, height: height - 8, rx: 22, fill: '#194631' }),
    shape('rect', { x: 1, y: 1, width: width - 2, height: height - 7, rx: 22, fill: 'url(#housing)', stroke: '#225a40', 'stroke-width': 2 }),
  ];
  const labels = [];
  const chambers = tuple.map((count, index) => {
    const x = INSET + index * (CHAMBER_WIDTH + GAP);
    const covered = cover && index === tuple.length - 1;
    const chamber = shape('g', { class: 'chamber' });
    chamber.append(shape('rect', {
      class: 'well', x, y: INSET, width: CHAMBER_WIDTH, height: chamberHeight, rx: 12,
      fill: covered ? 'url(#cover-gradient)' : 'url(#well)',
      stroke: '#23593f', 'stroke-width': 2,
    }));

    if (covered) {
      for (const offset of [-7, 0, 7]) {
        chamber.append(shape('rect', {
          x: x + CHAMBER_WIDTH / 2 - 15, y: INSET + chamberHeight / 2 - 2 + offset,
          width: 30, height: 4, rx: 2, fill: '#bae0c7',
        }));
      }
      labels.push(`Kammer ${index + 1} ist abgedeckt`);
      return chamber;
    }

    for (let ball = 0; ball < count; ball += 1) {
      chamber.append(shape('circle', {
        cx: x + 23 + (ball % BALLS_PER_ROW) * 32,
        cy: INSET + chamberHeight - 31 - Math.floor(ball / BALLS_PER_ROW) * ROW_SPACING,
        r: BALL_RADIUS,
        fill: 'url(#ball)',
        stroke: '#80530a',
        'stroke-width': 1.2,
      }));
    }
    labels.push(`Kammer ${index + 1}: ${count} ${count === 1 ? 'Kugel' : 'Kugeln'}`);
    return chamber;
  });

  contents.replaceChildren(...housing, ...chambers);
  description.textContent = labels.join('. ');
}
