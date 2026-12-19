// Product envelopes are given in metres. Geometry is an independent visual study.
import type { Equipment } from './gym-data.ts';

export const MAKERS = ['Hammer Strength', 'Technogym'] as const;
export type Maker = (typeof MAKERS)[number];

export type Product = {
  maker: Maker;
  height: number;
  source: string;
  labels: readonly string[];
};

export const PRODUCTS = [
  {
    kind: 'hsincline',
    name: 'Iso-Lateral Incline Press',
    category: 'Machines',
    width: 1.4,
    depth: 1.17,
    tag: 'CHEST',
    detail: 'Plate-loaded · independent pressing arms · six storage horns',
    product: {
      maker: MAKERS[0],
      height: 1.91,
      source:
        'https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-incline-press',
      labels: ['IL-IP', 'ILIP', 'iso lateral incline press'],
    },
  },
  {
    kind: 'hsrow',
    name: 'Iso-Lateral Row',
    category: 'Machines',
    width: 1.27,
    depth: 1.55,
    tag: 'BACK',
    detail: 'Plate-loaded · chest support · four grip positions per side',
    product: {
      maker: MAKERS[0],
      height: 1.32,
      source:
        'https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-row',
      labels: ['IL-ROW', 'ILROW', 'iso lateral row'],
    },
  },
  {
    kind: 'hslinear',
    name: 'Linear Leg Press',
    category: 'Machines',
    width: 1.65,
    depth: 2.41,
    tag: 'LEGS',
    detail: 'Plate-loaded · inclined twin rails · four storage horns',
    product: {
      maker: MAKERS[0],
      height: 1.45,
      source:
        'https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-linear-leg-press',
      labels: ['linear leg press'],
    },
  },
  {
    kind: 'tgskillmill',
    name: 'Skillmill',
    category: 'Cardio',
    width: 0.89,
    depth: 1.91,
    tag: 'RUN',
    detail: 'Curved treadmill · slatted belt · dual handlebars',
    product: {
      maker: MAKERS[1],
      height: 1.54,
      source: 'https://www.technogym.com/en-INT/product/skillmill_DJK0.html',
      labels: ['skillmill', 'skill mill', 'DJK0'],
    },
  },
  {
    kind: 'tgpure',
    name: 'Adjustable Bench Pure',
    category: 'Free weights',
    width: 0.51,
    depth: 1.328,
    tag: 'BENCH',
    detail: 'Adjustable backrest · transport wheels · shown at an incline',
    product: {
      maker: MAKERS[1],
      height: 1.318,
      source:
        'https://www.technogym.com/en-US/product/adjustable-bench_PG04.html',
      labels: ['PG04', 'adjustable bench pure', 'pure adjustable bench'],
    },
  },
  {
    kind: 'tgride',
    name: 'Technogym Ride',
    category: 'Cardio',
    width: 0.642,
    depth: 1.545,
    tag: 'CYCLE',
    detail: 'Indoor bike · drop bars · 22-inch touchscreen',
    product: {
      maker: MAKERS[1],
      height: 1.42,
      source:
        'https://www.technogym.com/en-US/product/technogym-ride_DGC03U.html',
      labels: ['technogym ride', 'DGC03U'],
    },
  },
] as const satisfies (Omit<Equipment, 'kind'> & {
  kind: string;
  product: Product;
})[];
export type ProductKind = (typeof PRODUCTS)[number]['kind'];

export function isProduct(kind: string): kind is ProductKind {
  return PRODUCTS.some((entry) => entry.kind === kind);
}
