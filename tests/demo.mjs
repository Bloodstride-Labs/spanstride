import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const page=await readFile(new URL('../web/index.html',import.meta.url),'utf8')
const initial=page.match(/<textarea[^>]*>([^<]*)<\/textarea>/)[1]
const fields={input:{value:initial},preview:{},status:{},run:{},reset:{},width:{value:'60000'}}
globalThis.document={getElementById:id=>fields[id]}
globalThis.fetch=async url=>new Response(await readFile(url))
await import('../web/demo.mjs')
assert.equal(fields.status.textContent,'10 covered · 3 idle · longest gap 3')
fields.input.value='5, 3'
fields.run.onclick()
assert.match(fields.status.textContent,/Line 1/)
assert.match(fields.status.textContent,/start must be before end/)
assert.equal(fields.preview.textContent,'')
fields.input.value='0, 5\n-1, 3'
fields.run.onclick()
assert.match(fields.status.textContent,/Line 2/)
assert.match(fields.status.textContent,/starts must not descend/)
assert.equal(fields.preview.textContent,'')
fields.input.value='0, 5\n0, 3'
fields.run.onclick()
assert.equal(fields.status.textContent,'5 covered · 0 idle · longest gap 0')
fields.input.value='bad'
fields.run.onclick()
assert.match(fields.status.textContent,/line 1/)
assert.equal(fields.preview.textContent,'')
fields.reset.onclick()
assert.equal(fields.input.value,initial)
assert.equal(fields.status.textContent,'10 covered · 3 idle · longest gap 3')
console.log('Demo initial output, row errors, duplicate starts, error recovery and reset passed')
