// The same hints for WW's own drawn scenes, by name. They are the same shapes at every hour, so one line does for all four.
import type { Living, Place } from '../../core/types.ts';

const band = (top: number, bottom: number, right = 100): Living => ({ wet: [[0, top], [right, top], [right, bottom], [0, bottom]] as Place[] }), dry: Living = { still: ['water'] };
export const DRAWN: Record<string, Living> = {
  arch: band(53, 86, 52), bay: { wet: [[0, 53], [58, 53], [100, 62], [100, 76], [0, 86]] }, boat: band(55, 76), chapel: band(54, 86, 42), pond: band(60, 88), willows: band(60, 86), coast: band(55, 74), lake: band(56, 86), lighthouse: band(56, 82, 58),
  elder: { wet: [[4, 76], [30, 71], [58, 76], [58, 92], [6, 94]] }, camp: band(56, 72, 66), cottage: { wet: [[0, 88], [90, 84], [90, 97], [0, 97]], fall: [70, 53, 77, 82] }, steps: { wet: [[0, 88], [84, 84], [84, 97], [0, 97]], fall: [73, 33, 81, 62] },
  gums: dry, boxes: dry, valley: dry, conservatory: dry, veranda: dry, bridge: dry, forest: dry, wildflowers: dry, baywindow: dry, starlight: dry, teahouse: dry, vines: dry, balloons: dry, blossom: { ...dry, air: 'petals' }, rainbow: { ...dry, air: 'sparkles' }, tulips: dry, windmill: dry,
};
