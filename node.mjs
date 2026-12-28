import {readFile} from 'node:fs/promises'
import {createSpanstride} from './web/spanstride.mjs'
export {createSpanstride}
export async function load(){
  return createSpanstride(await readFile(new URL('./web/spanstride.wasm',import.meta.url)))
}
