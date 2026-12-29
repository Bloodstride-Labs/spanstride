import type {Totals} from '../web/spanstride.mjs'
type Pair = readonly [number, number]
export function run(input: {window: Pair, intervals: readonly Pair[]}): Totals & {availability: number}
