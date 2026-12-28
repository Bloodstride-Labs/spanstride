import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {run} from '../tools/analyze.mjs'
const raw=await readFile(new URL('../examples/input.json',import.meta.url))
const input=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(raw))

assert.deepEqual(run(input),{covered:4,uncovered:6,longestGap:4,availability:0.6})
assert.equal(run({...input,intervals:[]}).availability,1)
assert.deepEqual(run({...input,intervals:[...input.intervals].reverse()}),run(input))
assert.throws(()=>run({...input,intervals:[[0,2**32]]}))

console.log('spanstride workflow checks passed')
