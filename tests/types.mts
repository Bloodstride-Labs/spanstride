import { load, createSpanstride } from '@bloodstride-labs/spanstride'
import { createSpanstride as browser, type Spanstride } from '@bloodstride-labs/spanstride/browser'
import { run } from '@bloodstride-labs/spanstride/workflow'

const api: Spanstride = await load()
const bytes = new Uint8Array(8)
const compiled = new WebAssembly.Module(bytes)
const initialized: Promise<Spanstride>[] = [
  browser(), browser('/kernel.wasm'), browser(bytes), browser(bytes.buffer),
  createSpanstride(new URL('https://example.org/kernel.wasm')), browser(compiled)
]

const pairs = Int32Array.of(-3, 1, 4, 5)
const union: Int32Array = api.merge(pairs).ranges
const gap: number = api.gaps(pairs).longestGap
const bins: Float64Array = api.depth(pairs, -5, 8).durations
const met: boolean = api.budgets(pairs, Int32Array.of(-5, 8), 900000)[0].met
const stream = api.unionStream()
stream.push(pairs)
const total: number = stream.covered
const uptime: number = run({window: [0, 1], intervals: []}).availability
// @ts-expect-error a normal array is not packed signed storage
api.merge([0, 1])
// @ts-expect-error unsigned endpoints are not accepted
api.gaps(new Uint32Array(2))
// @ts-expect-error coverage is derived from the stream
stream.covered = 42
// @ts-expect-error input intervals must contain both endpoints
run({window: [0, 1], intervals: [[0]]})
