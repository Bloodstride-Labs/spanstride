import {readFile} from 'node:fs/promises'
import {createSpanstride} from '../web/spanstride.mjs'

const api=await createSpanstride(await readFile(new URL('../web/spanstride.wasm',import.meta.url)))
const format=ranges=>Array.from({length:ranges.length/2},(_,i)=>'['+ranges[2*i]+', '+ranges[2*i+1]+')').join(' ')||'none'
for(const [label,pairs,merged,gaps,covered,uncovered,longestGap] of [
  ['touching',[0,5,5,8],[0,8],[],8,0,0],
  ['separated',[0,5,6,8],[0,5,6,8],[5,6],7,1,1],
]){
  const input=Int32Array.from(pairs), union=api.merge(input), idle=api.gaps(input)
  if(JSON.stringify([...union.ranges])!==JSON.stringify(merged)||
    JSON.stringify([...idle.ranges])!==JSON.stringify(gaps)||
    union.covered!==covered||union.uncovered!==uncovered||union.longestGap!==longestGap)
    throw Error(label+': unexpected result')
  console.log(label+': merged '+format(union.ranges)+'; gaps '+format(idle.ranges)+
    '; covered '+union.covered+', idle '+union.uncovered+', longest gap '+union.longestGap)
}
