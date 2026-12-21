import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { EXAMPLE_LAYOUT, EXAMPLE_ZONES } from '../lib/gym-example.ts';
import { bounds } from '../lib/gym-data.ts';
import { traceShowcase } from './showcase-paths.mjs';

export function illustrateShowcase() {
  const { items, room } = EXAMPLE_LAYOUT;
  const { cells, routes } = traceShowcase(EXAMPLE_LAYOUT);
  const route = routes.get(items.find((p) => p.kind === 'smith').id);
  if (!route)
    throw new Error('The Smith machine must have a reachable approach.');
  const x = (n) => 360 + n * 20,
    y = (n) => 400 - n * 20;
  const pin = ([a, b]) => x(a) + ',' + y(b);
  const zones = EXAMPLE_ZONES.map(
    ({ area: [a, b, w, h], color, name, pieces }, i) => {
      const row = 326 + i * 54;
      const label = name.replace('&', '&amp;');
      return `<rect x="${x(a)}" y="${y(b + h)}" width="${w * 20}" height="${h * 20}" rx="9" fill="${color}" fill-opacity=".11" stroke="${color}" stroke-opacity=".35"/>
   <rect x="748" y="${row - 17}" width="18" height="18" rx="4" fill="${color}"/>
   <text x="785" y="${row}">${label}</text>
   <text x="1172" y="${row}" font-weight="bold" text-anchor="end">${pieces.length}</text>`;
    },
  ).join('\n');
  const machines = items
    .map((item) => {
      const { x: w, z: h } = bounds(item);
      const color = EXAMPLE_ZONES.find((z) =>
        z.pieces.some(([kind]) => kind === item.kind),
      ).color;
      return `<rect x="${x(item.x - w)}" y="${y(item.z + h)}" width="${w * 40}" height="${h * 40}" rx="3" fill="${color}" stroke="#101018" stroke-width="2"/>`;
    })
    .join('\n');
  const dots = cells.map(([a, b]) => `M${x(a)} ${y(b)}h.1`).join('');
  const [endX, endZ] = route.at(-1);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1220 844" width="1220" height="844" font-family="Arial, sans-serif" font-size="26" fill="#ebeaf5" role="img" aria-labelledby="title description">
 <title id="title">Paradise showcase walking routes</title>
 <desc id="description">A floor plan with six coloured zones. The path goes from the south entrance along the central aisle to the Smith machine. All ${items.length} stations have a reachable approach.</desc>
 <rect width="1220" height="844" fill="#111118"/>
 <rect x="40" y="40" width="${room.width * 20}" height="${room.depth * 20}" rx="8" stroke="#7b768c" fill="#181822" stroke-width="3"/>
 <path d="${dots}" stroke="#b2acc9" stroke-width="2.6" stroke-linecap="round" opacity=".48"/>
 ${zones}
 ${machines}
 <polyline points="${route.map(pin).join(' ')}" stroke="#faf9ff" stroke-width="6" stroke-linejoin="round" fill="none"/>
 <circle cx="${x(endX)}" cy="${y(endZ)}" r="9" fill="#12101e" stroke="white" stroke-width="5"/>
 <circle cx="360" cy="${y(route[0][1])}" r="9" fill="white"/>
 <rect x="318" y="754" width="84" height="12" fill="#111118"/>
 <text x="360" y="806" font-size="21" text-anchor="middle" letter-spacing="4" fill="#cec7dc">ENTRANCE</text>
 <text x="746" y="77" font-weight="bold" fill="#bda4ff" font-size="21" letter-spacing="3">PARADISE SHOWCASE</text>
 <text x="742" y="167" font-weight="bold" font-size="90" letter-spacing="-4">${routes.size} / ${items.length}</text>
 <text x="747" y="211" font-size="30">stations reachable</text>
 <path d="M748 261H1172M748 651H1172" stroke="#464354" stroke-width="2"/>
 <path d="M750 704h38" stroke="white" stroke-width="5"/><circle cx="788" cy="704" r="6" stroke="white" stroke-width="4" fill="#111118"/>
 <text x="811" y="712" font-size="24">Route to Smith machine</text>
 <text x="748" y="774" font-size="23" fill="#bbb6c9">${room.width} × ${room.depth} m floor   /   0.5 m grid</text>
</svg>\n`;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await writeFile(
    new URL('../docs/images/routes.svg', import.meta.url),
    illustrateShowcase(),
  );
}
