# Spanstride

Calculate downtime from incident reports. Merge overlapping or touching ranges so simultaneous outages count only once. Inspect the idle time between incidents.

[Interactive demo](https://bloodstride-labs.vercel.app/spanstride/) · [C header](spanstride.h) · [Contributing](CONTRIBUTING.md) · [Open tasks](https://github.com/Bloodstride-Labs/spanstride/issues)

## Quickstart

Use Node.js 22 or newer. The compiled WebAssembly module is included.

~~~sh
git clone https://github.com/Bloodstride-Labs/spanstride.git
cd spanstride
node tests/check.mjs
node tests/demo.mjs
~~~

Save this as example.mjs in the checkout and run node example.mjs.

~~~js
import {readFile} from 'node:fs/promises'
import {createSpanstride} from './web/spanstride.mjs'
const api = await createSpanstride(await readFile('./web/spanstride.wasm'))
const spans = Int32Array.of(0, 5, 3, 7, 10, 13)
console.log([...api.merge(spans).ranges]) // [0, 7, 10, 13]
console.log([...api.gaps(spans).ranges]) // [7, 10]
console.log(api.merge(spans).covered) // 10
~~~

## Input contract

Use an Int32Array of alternating start and end coordinates, sorted by start. Each interval includes its start and excludes its end. Keep the same unit throughout. Use relative ticks for long timestamps. Validate the bounds before converting to Int32Array.

merge combines overlapping and touching intervals. gaps returns only the uncovered ranges between the first start and final end. Both return fresh ranges and the same totals for covered, uncovered and longestGap. Empty input produces empty ranges and zero totals. Reversed, empty, unsorted or incomplete intervals are rejected.

The JavaScript adapter throws on invalid input and limits temporary memory to 128 MiB per call. The browser demo processes up to 500 lines locally.

## Native interface

ss_scan takes mode 0 for merge and 1 for gaps. Reserve as many int32 slots as input endpoints plus a separate three-element int64 buffer for covered, uncovered and longest gap. It returns the number of output pairs. Read only twice that many endpoints. Invalid inputs or short output buffers return −1. Use separate, non-overlapping input and output buffers. See [the C example](examples/basic.c) and [build instructions](CONTRIBUTING.md).

[MIT license](LICENSE)
