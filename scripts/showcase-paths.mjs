import { bounds, walkable } from '../lib/gym-data.ts';

// Grid coordinates are integer half-metres. Four neighbours prevent diagonal
// shortcuts through the corner of a machine. Store the first way into each
// cell so we can reconstruct a shortest route for the illustration.
export function traceShowcase({ items, room }) {
  const key = ([x, z]) => x + ',' + z;
  const start = [0, Math.round(2 - room.depth)];
  const cells = new Map();
  const queue = [];
  function visit(point, parent) {
    const id = key(point);
    if (cells.has(id) || !walkable(point[0] / 2, point[1] / 2, items, room))
      return;
    cells.set(id, parent);
    queue.push(point);
  }
  visit(start, null);
  for (let i = 0; i < queue.length; i++) {
    const [x, z] = queue[i];
    visit([x, z + 1], queue[i]);
    visit([x, z - 1], queue[i]);
    visit([x - 1, z], queue[i]);
    visit([x + 1, z], queue[i]);
  }
  const routes = new Map();
  for (const item of items) {
    const b = bounds(item, 0.8);
    const approaches = [
      [item.x - b.x, item.z],
      [item.x + b.x, item.z],
      [item.x, item.z - b.z],
      [item.x, item.z + b.z],
    ];
    const destinations = new Set(
      approaches.map(([x, z]) => key([Math.round(x * 2), Math.round(z * 2)])),
    );
    let point = queue.find((p) => destinations.has(key(p)));
    if (!point) continue;
    const path = [];
    while (point) {
      path.push(point.map((n) => n / 2));
      point = cells.get(key(point));
    }
    routes.set(item.id, path.reverse());
  }
  return { routes, cells: queue.map(([x, z]) => [x / 2, z / 2]) };
}
