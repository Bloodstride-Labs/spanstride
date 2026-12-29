/** Omit the source to fetch the sibling WASM file in the browser. */
export type KernelSource = string | URL | BufferSource | (WebAssembly.Module & object)

export interface Totals {
  covered: number
  uncovered: number
  longestGap: number
}
export interface Ranges extends Totals {
  /** Alternating start and end ticks. Each end is exclusive. */
  ranges: Int32Array
}
export interface Depth extends Totals {
  peak: number
  peakRanges: Int32Array
  /** Index k gives the number of ticks with k active intervals. */
  durations: Float64Array
}
export interface Incident {
  id: string
  start: number
  end: number
}
export interface Attribution {
  periods: {start: number, end: number, sources: string[]}[]
  union: number
  exclusive: number
  shared: number
  bySource: Record<string, number>
  peak: number
  peakRanges: Int32Array
}
export interface Budget {
  start: number
  end: number
  downtime: number
  allowedMicroticks: number
  usedMicroticks: number
  remainingMicroticks: number
  overspentMicroticks: number
  met: boolean
}
export interface UnionStream {
  push(pairs: Int32Array): Int32Array
  finish(): Int32Array
  readonly covered: number
}
export interface Spanstride {
  merge(pairs: Int32Array): Ranges
  gaps(pairs: Int32Array): Ranges
  report(pairs: Int32Array, start: number, end: number): Totals
  depth(pairs: Int32Array, start: number, end: number): Depth
  intersection(left: Int32Array, right: Int32Array): Int32Array
  subtract(left: Int32Array, right: Int32Array): Int32Array
  budgets(pairs: Int32Array, bounds: Int32Array, targetPpm: number): Budget[]
  attribute(incidents: readonly Incident[], options?: {maxMemberships?: number}): Attribution
  unionStream(): UnionStream
}

export function createSpanstride(source?: KernelSource): Promise<Spanstride>
