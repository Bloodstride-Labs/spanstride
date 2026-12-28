import {readFile,stat} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {createSpanstride} from '../web/spanstride.mjs'
const api=await createSpanstride(await readFile(new URL('../web/spanstride.wasm',import.meta.url)))

export function run({window,intervals}){
  const pair=a=>Array.isArray(a)&&a.length===2&&a.every(v=>Number.isInteger(v)&&v>=-2147483648&&v<=2147483647)
  if(!pair(window)||!Array.isArray(intervals)||!intervals.every(pair))throw TypeError('Expected integer endpoint pairs')
  const ordered=intervals.slice().sort((a,b)=>a[0]-b[0])
  const result=api.report(Int32Array.from(ordered.flat()),...window)
  return {...result,availability:result.uncovered/(window[1]-window[0])}
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const [source,...options]=process.argv.slice(2)
    if(!source)throw Error('Usage: node tools/analyze.mjs INPUT ')
    const info=await stat(source)
    if(!info.isFile()||info.size>8*1024*1024)throw Error('Expected a regular file within the size limit')
    const raw=await readFile(source)
    if(raw.length>8*1024*1024)throw Error('File grew beyond the size limit')
    const input=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(raw))
    console.log(JSON.stringify(run(input,...options)))
  }catch(error){
    console.error(error.message)
    process.exitCode=1
  }
}
