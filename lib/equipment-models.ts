import type { EquipmentKind } from './gym-data.ts';
import { freeWeights } from './free-weights.ts';
import { functionalStudies } from './functional-studies.ts';
import { cardioStudies } from './cardio-studies.ts';
import { plateStudies } from './plate-studies.ts';
import { selectorStudies } from './selector-studies.ts';
import type { Parts } from './machine-parts.ts';

import { incline, row, legPress } from './hammer-strength.ts';
import { skillmill, pureBench, ride } from './technogym.ts';

export const builders: Record<EquipmentKind, (p: Parts) => void> = {
  ...freeWeights,
  ...functionalStudies,
  ...cardioStudies,
  ...plateStudies,
  ...selectorStudies,
  hsincline: incline,
  hsrow: row,
  hslinear: legPress,
  tgskillmill: skillmill,
  tgpure: pureBench,
  tgride: ride,
};
