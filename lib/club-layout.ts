import { DEFAULT_DESIGN } from './gym-design.ts';
import {
  DEFAULT_LAYOUT,
  type GymLayout,
  type EquipmentKind,
  type PlacedItem,
} from './gym-data.ts';

// A clear route from the entrance to the mirror, with pairs of stations on both sides.
function station(
  kind: EquipmentKind,
  x: number,
  z: number,
  index = 1,
  rotation = 0,
): PlacedItem {
  return { id: `${kind}-${index}`, kind, x, z, rotation };
}
export const CLUB_LAYOUT: GymLayout = {
  ...DEFAULT_LAYOUT,
  design: {
    ...DEFAULT_DESIGN,
    wallFinish: 'concrete',
    lightColor: '#a558ff',
    floorColor: '#33343c',
    turfColor: '#592084',
    frameColor: '#555965',
    upholsteryColor: '#231931',
    sign: true,
    signWall: 'left',
    signText: 'GYM PARADISE',
    signColor: '#f3edff',
  },
  items: [
    station('dumbbells', -8, 11.6),
    station('dumbbells', -3.6, 11.6, 2),
    station('tgpure', -8, 9.3),
    station('bench', -5.4, 9.3, 2),
    station('bench', -2.8, 9.3, 3),
    station('rack', -8.4, 6.1),
    station('rack', -5.4, 6.1, 2),
    station('smith', -2.2, 6.1),
    station('cable', 4.8, 11.2),
    station('cable', 8.8, 11.2, 2),
    station('pulldown', 4.7, 7.4),
    station('hsrow', 8, 7.4),
    station('hslinear', 4.9, 3.5),
    station('hack', 8.1, 3.5),
    station('legpress', 4.9, -0.8, 2),
    station('hack', 8.1, -0.8, 2),
    station('shoulder', -8.4, 2.6),
    station('chest', -5.4, 2.6),
    station('hsincline', -2.2, 2.6),
    station('pecdeck', -8.4, -1),
    station('preacher', -5.4, -1),
    station('lateral', -2.2, -1),
    station('legextension', 4.9, -4.7),
    station('legcurl', 8.1, -4.7),
    station('kettlebells', -8.4, -4.7),
    station('tbar', -5.4, -4.7),
    station('beltsquat', -2.2, -4.7),
    station('tgskillmill', -8.4, -9),
    station('treadmill', -6.4, -9, 2),
    station('tgride', -4, -9),
    station('bike', -2, -9, 2),
    station('stairs', 5, -9),
    station('stairs', 7.5, -9, 2),
  ],
};
