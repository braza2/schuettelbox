const SVG_NS = 'http://www.w3.org/2000/svg';
const INSET = 12;
const GAP = 7;
const CHAMBER_WIDTH = 174;
const CHAMBER_HEIGHT = 96;
const BALL_RADIUS = 12;

function shape(name, attributes) {
  const element = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

export function renderBox(svg, contents, description, tuple, cover) {
  const width = 2 * INSET + tuple.length * CHAMBER_WIDTH + (tuple.length - 1) * GAP;
  svg.setAttribute('viewBox', `0 0 ${width} 126`);
  const housing = [
    shape('rect', { x: 2, y: 6, width: width - 4, height: 118, rx: 22, fill: '#194631' }),
    shape('rect', { x: 1, y: 1, width: width - 2, height: 119, rx: 22, fill: 'url(#housing)', stroke: '#225a40', 'stroke-width': 2 }),
  ];
  const labels = [];
  const chambers = tuple.map((count, index) => {
    const x = INSET + index * (CHAMBER_WIDTH + GAP);
    const covered = cover && index === tuple.length - 1;
    const chamber = shape('g', { class: 'chamber' });
    chamber.append(shape('rect', {
      class: 'well', x, y: INSET, width: CHAMBER_WIDTH, height: CHAMBER_HEIGHT, rx: 12,
      fill: covered ? 'url(#cover-gradient)' : 'url(#well)',
      stroke: '#23593f', 'stroke-width': 2,
    }));

    if (covered) {
      for (const offset of [-7, 0, 7]) {
        chamber.append(shape('rect', {
          x: x + CHAMBER_WIDTH / 2 - 15, y: 58 + offset, width: 30, height: 4, rx: 2, fill: '#bae0c7',
        }));
      }
      labels.push(`Kammer ${index + 1} ist abgedeckt`);
      return chamber;
    }

    for (let ball = 0; ball < count; ball += 1) {
      chamber.append(shape('circle', {
        cx: x + 23 + (ball % 5) * 32,
        cy: ball < 5 ? 77 : 43,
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
