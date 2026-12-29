import assert from 'node:assert/strict'
import { load } from '../node.mjs'

const api = await load()
// Half-open ranges in minutes from the start of the incident.
const incidents = Int32Array.of(0, 6, 4, 9, 12, 15)
const union = api.merge(incidents)
const health = api.gaps(incidents)
assert.deepEqual([...union.ranges], [0, 9, 12, 15])
assert.deepEqual([...health.ranges], [9, 12])
assert.equal(union.covered, 12)
console.log(union.covered + ' minutes down, ' + health.longestGap + ' minutes clear')
