import assert from 'node:assert/strict'
import {load} from '@bloodstride-labs/spanstride'
const api=await load()
assert.equal(api.merge(Int32Array.of(0,3,2,4)).covered,4)
import {run} from '@bloodstride-labs/spanstride/workflow'
assert.equal(typeof run,'function')
