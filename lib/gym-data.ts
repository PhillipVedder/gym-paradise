import {
  PRODUCTS,
  type Equipment,
  type ProductKind,
} from './product-catalogue.ts';
export type { Equipment, Category } from './product-catalogue.ts';
import {
  validateRoom,
  validateDesign,
  validColor,
  type RoomSize,
  type GymDesign,
} from './gym-design.ts';
export type EquipmentKind = ProductKind;
export type Mode = 'build' | 'explore';
export type PlacedItem = {
  id: string;
  kind: EquipmentKind;
  x: number;
  z: number;
  rotation: number;
  collectionId?: string;
  legacyFit?: true;
  frameColor?: string;
  upholsteryColor?: string;
};
export type GymLayout = {
  version: 1;
  room?: RoomSize;
  design?: GymDesign;
  name: string;
  items: PlacedItem[];
  lighting: 'violet' | 'cyan' | 'warm';
  mural: boolean;
  muralId?: string;
  floor?: 'rubber' | 'concrete';
  frame?: 'graphite' | 'silver' | 'red';
};
export const ROOM = { width: 22, depth: 26 };
export const MAX_ITEMS = 48;
export const CATALOG: readonly Equipment[] = PRODUCTS;
export const EQUIPMENT = Object.fromEntries(
  CATALOG.map((e) => [e.kind, e]),
) as Record<EquipmentKind, Equipment>;
export const DEFAULT_LAYOUT: GymLayout = {
  version: 1,
  name: 'My dream gym',
  lighting: 'violet',
  mural: true,
  items: [
    { id: 'rack-1', kind: 'rack', x: -8, z: 6, rotation: 0 },
    { id: 'rack-2', kind: 'rack', x: -5, z: 6, rotation: 0 },
    { id: 'cable-1', kind: 'cable', x: 1.5, z: 9, rotation: 0 },
    { id: 'cable-2', kind: 'cable', x: 7, z: 9, rotation: 0 },
    { id: 'db-1', kind: 'dumbbells', x: -6.5, z: 11.7, rotation: 0 },
    { id: 'db-2', kind: 'dumbbells', x: -2.2, z: 11.7, rotation: 0 },
    { id: 'bench-1', kind: 'bench', x: -6.5, z: 8.7, rotation: 0 },
    { id: 'bench-2', kind: 'bench', x: -2.6, z: 8.7, rotation: 0 },
    { id: 'bench-3', kind: 'bench', x: -8, z: 0.6, rotation: 0 },
    { id: 'chest-1', kind: 'chest', x: -3.8, z: 1.2, rotation: 0 },
    { id: 'chest-2', kind: 'chest', x: -3.8, z: -3.5, rotation: Math.PI },
    { id: 'leg-1', kind: 'legpress', x: 6.6, z: 3.6, rotation: 0 },
    { id: 'leg-2', kind: 'legpress', x: 6.6, z: -1.3, rotation: 0 },
    { id: 'pull-1', kind: 'pulldown', x: 7, z: -7, rotation: Math.PI },
    { id: 'row-1', kind: 'row', x: -6.8, z: -6.7, rotation: Math.PI },
  ],
};
// Only these v1 silhouettes grew along an axis. A crowded pre-upgrade
// room can keep its original positions, with a proportional visual fit.
const formerSizes: Partial<Record<EquipmentKind, readonly [number, number]>> = {
  boxingring: [5.4, 5.4],
  tbar: [1.5, 2.5],
  elliptical: [1, 2],
};
export function equipmentSize(item: PlacedItem) {
  const e = EQUIPMENT[item.kind],
    old = item.legacyFit && formerSizes[item.kind];
  if (!old) return e;
  const factor = Math.min(old[0] / e.width, old[1] / e.depth);
  return { width: e.width * factor, depth: e.depth * factor };
}
export function bounds(item: PlacedItem, padding = 0) {
  const e = equipmentSize(item);
  const s = Math.abs(Math.sin(item.rotation)),
    c = Math.abs(Math.cos(item.rotation));
  return {
    x: (e.width * c) / 2 + (e.depth * s) / 2 + padding,
    z: (e.depth * c) / 2 + (e.width * s) / 2 + padding,
  };
}
export function canPlace(
  item: PlacedItem,
  items: PlacedItem[],
  room: Pick<RoomSize, 'width' | 'depth'> = ROOM,
) {
  const a = bounds(item, 0.12);
  if (
    Math.abs(item.x) + a.x > room.width / 2 - 0.3 ||
    Math.abs(item.z) + a.z > room.depth / 2 - 0.3
  )
    return false;
  return !items.some((other) => {
    if (other.id === item.id) return false;
    const b = bounds(other, 0.12);
    return (
      Math.abs(item.x - other.x) < a.x + b.x &&
      Math.abs(item.z - other.z) < a.z + b.z
    );
  });
}
export function freeSpot(
  kind: EquipmentKind,
  items: PlacedItem[],
  room: Pick<RoomSize, 'width' | 'depth'> = ROOM,
): PlacedItem | null {
  if (items.length >= MAX_ITEMS) return null;
  const draft = {
    id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    kind,
    x: 0,
    z: 0,
    rotation: 0,
  };
  for (let z = -room.depth / 2 + 1; z < room.depth / 2 - 0.5; z += 0.5)
    for (let x = -room.width / 2 + 1; x < room.width / 2 - 0.5; x += 0.5) {
      const candidate = { ...draft, x, z };
      if (canPlace(candidate, items, room)) return candidate;
    }
  return null;
}
export function walkable(
  x: number,
  z: number,
  items: PlacedItem[],
  room: Pick<RoomSize, 'width' | 'depth'> = ROOM,
) {
  if (
    Math.abs(x) > room.width / 2 - 0.45 ||
    Math.abs(z) > room.depth / 2 - 0.45
  )
    return false;
  return !items.some((item) => {
    const b = bounds(item, 0.3);
    return Math.abs(x - item.x) < b.x && Math.abs(z - item.z) < b.z;
  });
}
export function validateLayout(value: unknown): GymLayout {
  if (!value || typeof value !== 'object')
    throw new Error('Choose a Gym Paradise layout file.');
  const d = value as GymLayout;
  if (
    d.version !== 1 ||
    !Array.isArray(d.items) ||
    d.items.length > MAX_ITEMS ||
    typeof d.name !== 'string' ||
    !d.name.trim() ||
    d.name.length > 60 ||
    !['violet', 'cyan', 'warm'].includes(d.lighting) ||
    typeof d.mural !== 'boolean'
  )
    throw new Error('This layout file is not supported.');
  const room = validateRoom(d.room);
  const design = d.design === undefined ? undefined : validateDesign(d.design);
  const ids = new Set<string>();
  const items: PlacedItem[] = [];
  for (const item of d.items) {
    if (
      !item ||
      typeof item.id !== 'string' ||
      !item.id ||
      item.id.length > 100 ||
      ids.has(item.id) ||
      !Object.hasOwn(EQUIPMENT, item.kind) ||
      ![item.x, item.z, item.rotation].every(
        (n) => typeof n === 'number' && Number.isFinite(n),
      ) ||
      Math.abs(item.rotation) > Math.PI * 8
    )
      throw new Error('This file contains invalid equipment.');
    const clean: PlacedItem = {
      id: item.id,
      kind: item.kind,
      x: item.x,
      z: item.z,
      rotation: item.rotation,
    };
    if (item.collectionId !== undefined) {
      if (
        typeof item.collectionId !== 'string' ||
        !/^[-a-zA-Z0-9]{1,100}$/.test(item.collectionId)
      )
        throw new Error('Invalid collection reference.');
      clean.collectionId = item.collectionId;
    }
    for (const key of ['frameColor', 'upholsteryColor'] as const) {
      if (item[key] !== undefined) {
        if (!validColor(item[key]))
          throw new Error('Invalid equipment colour.');
        clean[key] = item[key];
      }
    }
    if (item.legacyFit === true && formerSizes[item.kind])
      clean.legacyFit = true;
    ids.add(item.id);
    items.push(clean);
  }
  // Validate constrained layouts with proportional replacements. Start
  // with the tightest possible fit, then restore full size where possible.
  if (items.some((item) => !canPlace(item, items, room))) {
    const candidates = items.filter(
      (item) => formerSizes[item.kind] && !item.legacyFit,
    );
    for (const item of candidates) item.legacyFit = true;
    if (items.some((item) => !canPlace(item, items, room)))
      throw new Error(
        'This layout has overlapping equipment or items outside the room.',
      );
    for (const item of candidates) {
      delete item.legacyFit;
      if (!canPlace(item, items, room)) item.legacyFit = true;
    }
  }
  if (
    d.muralId !== undefined &&
    (typeof d.muralId !== 'string' || !/^[-a-zA-Z0-9]{1,100}$/.test(d.muralId))
  )
    throw new Error('Invalid wall art.');
  if (d.floor !== undefined && !['rubber', 'concrete'].includes(d.floor))
    throw new Error('Invalid floor.');
  if (d.frame !== undefined && !['graphite', 'silver', 'red'].includes(d.frame))
    throw new Error('Invalid frame finish.');
  return {
    version: 1,
    name: d.name.trim(),
    room,
    ...(design ? { design } : {}),
    lighting: d.lighting,
    mural: d.mural,
    items,
    ...(d.muralId ? { muralId: d.muralId } : {}),
    floor: d.floor || 'rubber',
    frame: d.frame || 'graphite',
  };
}
