import { CATALOG, type EquipmentKind } from './gym-data.ts';
export const BRANDS = [
  'Hammer Strength',
  'Technogym',
  'Life Fitness',
  'Geezers',
  'Panatta',
  'Matrix',
  'Precor',
  'Atlantis',
  'Arsenal Strength',
  'PRIME',
  'gym80',
  'Nautilus',
  'Cybex',
  'Watson',
  'Rogue',
  'Eleiko',
  'Concept2',
  'StairMaster',
  'Hoist',
  'Body-Solid',
];
const aliases: Partial<Record<EquipmentKind, string[]>> = {
  chest: ['chest press', 'iso lateral chest'],
  legpress: ['leg press', '45 degree leg press', '45° leg press'],
  hslinear: ['leg press'],
  pulldown: ['pulldown', 'lat pull down'],
  row: ['seated row', 'low row'],
  legextension: ['leg extension'],
  legcurl: ['leg curl'],
  hipthrust: ['hip thrust', 'glute drive'],
  abductor: ['abductor', 'adductor'],
  hack: ['hack squat'],
  smith: ['smith'],
  pecdeck: ['pec deck', 'pec fly', 'peck back', 'rear delt'],
  shoulder: ['shoulder press'],
  cable: ['dual adjustable pulley', 'functional trainer'],
  crossover: ['cable crossover'],
  beltsquat: ['belt squat'],
};
function normalise(text: string) {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// Search by type, maker, series or a code, including a code without its hyphen.
const terms = CATALOG.map((e) => {
  const { model, maker, labels } = e.product;
  const names = [e.name, ...(aliases[e.kind] ?? [])];
  const tokens = normalise(
    [
      maker,
      model,
      ...labels,
      ...names,
      e.detail,
      e.tag,
      e.category,
      e.kind,
    ].join(' '),
  );
  return {
    e,
    phrases: [model, ...labels, ...names].map(normalise),
    tokens,
    codes: labels.flatMap((l) => [
      normalise(l).replaceAll(' ', ''),
      ...normalise(l.replaceAll('-', '')).split(' '),
    ]),
  };
});
export function searchEquipment(text: string) {
  const words = normalise(text).split(' ');
  return new Set(
    terms
      .filter(({ tokens, codes }) =>
        words.every((w) => tokens.includes(w) || codes.includes(w)),
      )
      .map(({ e }) => e.kind),
  );
}

export function matchLabel(text: string) {
  const clean = ' ' + normalise(text) + ' ';
  const brand =
    BRANDS.find((b) => clean.includes(' ' + normalise(b) + ' ')) || '';
  const supported = CATALOG.some((e) => e.product.maker === brand);
  const matches = terms
    .filter(({ e }) => !supported || e.product.maker === brand)
    .map(({ e, phrases }) => ({
      kind: e.kind,
      score: Math.max(
        0,
        ...phrases
          .filter((a) => clean.includes(' ' + a + ' '))
          .map((a) => a.length),
      ),
    }))
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score);
  return { brand, kinds: matches.map((m) => m.kind) };
}
