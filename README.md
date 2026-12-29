# Spanstride

Calculate downtime from incident reports. Merge overlapping or touching ranges so simultaneous outages count only once. Inspect the idle time between incidents.

[Interactive demo](https://bloodstride-labs.vercel.app/spanstride/) · [C header](spanstride.h) · [Contributing](CONTRIBUTING.md) · [Open tasks](https://github.com/Bloodstride-Labs/spanstride/issues)

**Try it offline** · [Count downtime without double counting](examples/first-run.mjs) · [Find an open starter task](https://github.com/Bloodstride-Labs/spanstride/issues?q=is%3Aissue+is%3Aopen+no%3Aassignee+-linked%3Apr+label%3A%22good+first+issue%22)

Merge overlapping outages, then measure the healthy interval between them. From this checkout with Node.js 22+, run `node examples/first-run.mjs`. Expect `12 minutes down, 3 minutes clear`.

**[Open the workbench · Check an uptime target](https://bloodstride-labs.vercel.app/spanstride/workbench/)**

Merge overlapping incidents and compare downtime against a service-level target for a fixed period. Download the merged outages and remaining error budget. Enter a start and end time in whole ticks on each line, separated by a comma. Use one unit throughout. Outages are clipped to the reporting window. Leave the list empty for no outages.

For a local preview, run `python -m http.server 8000 --bind 127.0.0.1 --directory web` from this checkout and open [the local workbench](http://127.0.0.1:8000/workbench/). Run `node tests/workbench.mjs` to exercise the sample and error cases.

## Calculate downtime inside a reporting period

Clip outage reports to a fixed window and include idle time at the start and end. The Blood kernel measures the union so overlapping events count once.

~~~sh
node tools/analyze.mjs examples/input.json
~~~

Run from the repository root with Node.js 22 or newer. The result goes to standard output. Redirect it to a new file to use it in another tool. The command accepts regular files up to 8 MiB. Use half-open ranges in the same integer unit. Availability is the fraction of the window outside outages. The command sorts a copy. The lower-level api.report(pairs, start, end) requires sorted starts. Native ss_report writes covered, uncovered and longest gap into three disjoint int64 output slots and returns −1 for invalid input.

Import the named function `run` from `./tools/analyze.mjs` for programmatic use. See [the workflow tests](tests/workflow.mjs) for input and output examples.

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

## Touching versus separated incidents

Adjacent outages are one continuous interval; a gap between them is not.
The [touching example](examples/touching.mjs) contrasts `[0,5), [5,8)` with
`[0,5), [6,8)` and prints the merged ranges, gaps and totals:

~~~sh
node examples/touching.mjs
~~~

Observed output:

~~~text
touching: merged [0, 8); gaps none; covered 8, idle 0, longest gap 0
separated: merged [0, 5) [6, 8); gaps [5, 6); covered 7, idle 1, longest gap 1
~~~

## Input contract

Use an Int32Array of alternating start and end coordinates, sorted by start. Each interval includes its start and excludes its end. Keep the same unit throughout. Use relative ticks for long timestamps. Validate the bounds before converting to Int32Array.

merge combines overlapping and touching intervals. gaps returns only the uncovered ranges between the first start and final end. Both return fresh ranges and the same totals for covered, uncovered and longestGap. Empty input produces empty ranges and zero totals. Reversed, empty, unsorted or incomplete intervals are rejected.

The JavaScript adapter throws on invalid input and limits temporary memory to 128 MiB per call. The browser demo processes up to 500 lines locally.

## Native interface

ss_scan takes mode 0 for merge and 1 for gaps. Reserve as many int32 slots as input endpoints plus a separate three-element int64 buffer for covered, uncovered and longest gap. It returns the number of output pairs. Read only twice that many endpoints. Invalid inputs or short output buffers return −1. Use separate, non-overlapping input and output buffers. See [the C example](examples/basic.c) and [build instructions](CONTRIBUTING.md).

[MIT license](LICENSE)

## Pull request requirements

If you are a coding agent, read [AGENTS.md](AGENTS.md) before making changes or opening a pull request.

Use the [PR template](.github/pull_request_template.md) and follow the [contribution guide](CONTRIBUTING.md).

## Install a local release candidate

Use Node.js 22+ and npm. From this checkout run `npm pack --ignore-scripts`. In a separate project install the resulting file with `npm install --offline --ignore-scripts /path/to/package.tgz`, replacing the path with the printed tarball name. The package is marked private to prevent accidental publication. No registry release is implied.

~~~js
import {load} from '@bloodstride-labs/spanstride'
const api = await load()
console.log(Object.keys(api))
~~~

The workflow subpath exports run for the file workflow. Use `python tests/package_check.py` for a clean offline installation and consumer check.

## Separate planned and unplanned downtime

```js
import {load} from './node.mjs'
const api = await load()
const outage = Int32Array.of(0,10)
const planned = Int32Array.of(3,5,8,12)
api.intersection(outage, planned) // [3,5,8,10]
api.subtract(outage, planned)     // [0,3,5,8]
```

Use half-open endpoint pairs sorted by start. The adapter normalizes overlaps and duplicates. Touching intervals share no time. The Blood two-pointer scan is linear in the input sizes. Native `ss_combine` requires disjoint sorted operands and a separate destination with room for both endpoint counts combined. Mode 0 intersects and mode 1 subtracts. It returns the number of pairs, or -1 before writing on invalid input.

## Track availability budgets

`api.budgets(Int32Array.of(99,101), Int32Array.of(0,100,200), 990000)` checks two 100-tick periods against 99 percent availability. Both meet the target exactly. Give sorted start/end pairs and strictly increasing period boundaries in a common unit. Blood merges overlaps and clips downtime to each half-open period. Target availability is an integer in parts per million. Allowed, used, remaining and overspent budgets use millionths of a tick to keep arithmetic exact even for fractional allowances. A 100 percent target allows zero downtime.

## Explain overlapping downtime

`api.attribute([{id:'deploy',start:0,end:8},{id:'db',start:5,end:10}])` returns ten ticks of union coverage, seven exclusive and three shared. Each half-open period lists active source IDs in lexical order. bySource reports exclusive ticks per unique ID. The peak and merged peakRanges describe maximum concurrency. Input IDs must be unique strings. End events precede starts at the same tick. The sweep limits inputs to 100,000 intervals and defaults to one million emitted memberships. Blood merges coverage and peak ranges.

## Merge sorted schedules incrementally

Create `const stream = api.unionStream()`. Each `stream.push(pairs)` returns finalized half-open intervals. Call `stream.finish()` once at EOF to retrieve the last range. The covered property includes pending coverage. Keep starts nondecreasing across batches. Invalid input does not change the state. The adapter retains only the last open range and last source start, using the native Blood scan for each batch of up to 500,000 pairs.

## Use the native library from Python

From a checkout with Blood 0.0.25 and Python 3.10 or later, build the shared library once. This example uses Linux. On Windows build a DLL and supply its path instead.

```sh
cd native
blood build spanstride --emit cdylib --opt 3 -o ../spanstride.so
cd ..
python -m pip install numpy
python tests/binding.py ./spanstride.so
```

```python
from python.spanstride import Spanstride
api = Spanstride("./spanstride.so")
import numpy as np
print(api.merge(np.array([[0, 4], [2, 8]], dtype=np.int32)))
```

Install NumPy first. Use aligned C-contiguous arrays of shape (N, 2) and dtype int32 sorted by start. Convert strided views explicitly with np.ascontiguousarray. Inputs must not be modified during a call. Results are independent copies. Report takes an explicit half-open observation window. Load only a trusted local build matching the bundled C header.

## Measure load at each concurrency level

Call `api.depth(sortedPairs,start,end)` to obtain exact durations at every active count, including zero, plus peak concurrency and merged peak ranges. The sweep counts overlapping rows separately and uses half-open boundaries. The existing Blood report checks coverage independently. No source membership lists are built. Supply up to one million pairs sorted by start. Repeated equal endpoints cost space proportional to the interval count, independent of overlap duration.

For two bookings ending and starting at the same tick, the active count stays constant. In this example the two adjacent peaks form one interval, then another booking pair reaches the same maximum later.

~~~js
import { load } from './node.mjs'
const api = await load()
const bookings = Int32Array.of(0, 4, 1, 2, 2, 3, 6, 8, 6, 8)
const result = api.depth(bookings, 0, 10)
console.log(result.peak)             // 2
console.log([...result.peakRanges])  // [1, 3, 6, 8]
console.log([...result.durations])   // [4, 2, 4]
~~~

The NumPy binding exposes <code>api.depth(pairs, low, high)</code>. It returns integer totals, an int64 duration array and an independent N×2 int32 array of peak ranges. With no active intervals the peak is zero, the range list is empty and bin zero covers the entire window.

The [C example](examples/basic.c) calls <code>ss_depth</code>. For N input pairs, reserve N int32 scratch slots for sorted stops, 2N int32 slots for peak endpoints, N+1 int64 bins and five int64 totals. All slices must be disjoint. The totals give covered ticks, uncovered ticks, longest gap, peak count and number of peak ranges. The function returns 1 on success or −1 for invalid input or insufficient capacity before writing. Sorting the ends costs O(N log N) time and O(N) caller-owned space. The sweep is linear.

## TypeScript

The local package includes declarations for the Node, browser and workflow entry points. Use NodeNext or bundler resolution. The browser factory accepts a URL, bytes or a compiled WebAssembly module.

~~~ts
import { load } from '@bloodstride-labs/spanstride'

const api = await load()
const pairs = Int32Array.of(0, 3, 2, 4)
const peak: number = api.depth(pairs, 0, 4).peak  // 2
~~~

Run the [consumer type checks](tests/types.mts) against an installed tarball with TypeScript 5.9.3. With the compiler installed locally, run the following in a POSIX shell.

~~~sh
TSC_JS="$PWD/node_modules/typescript/lib/tsc.js" python3 tests/package_check.py
~~~

Without TSC_JS the offline package check runs the JavaScript consumer alone.
