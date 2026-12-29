import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {run} from '../tools/analyze.mjs'
const raw=await readFile(new URL('../examples/input.json',import.meta.url))
const input=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(raw))

assert.deepEqual(run(input),{covered:4,uncovered:6,longestGap:4,availability:0.6})
assert.equal(run({...input,intervals:[]}).availability,1)
assert.deepEqual(run({...input,intervals:[...input.intervals].reverse()}),run(input))
assert.throws(()=>run({...input,intervals:[[0,2**32]]}))

// Split [0,100) at 50: one outage crosses the split, one ends there and one
// starts there. Covered and idle add back; the longest gap is a maximum.
const splitInput={window:[0,100],intervals:[[20,70],[40,50],[50,60]]}
const whole=run(splitInput)
const left=run({...splitInput,window:[0,50]})
const right=run({...splitInput,window:[50,100]})
assert.deepEqual(whole,{covered:50,uncovered:50,longestGap:30,availability:0.5})
assert.deepEqual(left,{covered:30,uncovered:20,longestGap:20,availability:0.4})
assert.deepEqual(right,{covered:20,uncovered:30,longestGap:30,availability:0.6})
assert.equal(left.covered+right.covered,whole.covered)
assert.equal(left.uncovered+right.uncovered,whole.uncovered)
assert.equal(Math.max(left.longestGap,right.longestGap),whole.longestGap)
assert.notEqual(left.longestGap+right.longestGap,whole.longestGap)

console.log('spanstride workflow checks passed')

// Keep the README example executable from a fresh checkout.
await import('../examples/first-run.mjs')
