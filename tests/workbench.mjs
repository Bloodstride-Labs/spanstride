import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {execute} from '../web/workbench/operation.mjs'
import {config} from '../web/workbench/config.mjs'
const sample=Object.fromEntries(config.fields.map(f=>[f.id,f.value]))
const check=(values={})=>execute({...sample,sample:true,...values},url=>readFile(url))
const result=await check()
assert.ok(result.report!==undefined||result.file)

assert.equal(result.stats.Downtime,23)
assert.equal(result.report.remaining,-8.6)
assert.equal((await check({spans:'',target:100})).report.remaining,0)
assert.equal((await check({spans:'0, 1',to:100,target:99})).report.remaining,0)
await assert.rejects(check({to:0}))
await assert.rejects(check({spans:'8,5'}))

console.log('Spanstride workbench checks passed')
