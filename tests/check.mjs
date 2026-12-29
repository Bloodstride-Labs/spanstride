import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createSpanstride} from '../web/spanstride.mjs'
const api=await createSpanstride(await readFile(new URL('../web/spanstride.wasm',import.meta.url)))
let seed=42
const random=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0
for(let i=0;i<1000;i++){
  const spans=Array.from({length:i%27},()=>{const a=random()%140-70;return [a,a+1+random()%18]}).sort((a,b)=>a[0]-b[0])
  const input=Int32Array.of(0,...spans.flat()).subarray(1)
  const covered=new Set()
  for(const [a,b] of spans)for(let j=a;j<b;j++)covered.add(j)
  const lo=spans[0]?.[0]??0, hi=covered.size?Math.max(...covered)+1:lo
  for(const [mode,active] of [['merge',true],['gaps',false]]){
    const expected=[]
    let longest=0, gap=0
    for(let j=lo;j<hi;j++){
      gap=covered.has(j)?0:gap+1
      longest=Math.max(gap,longest)
      if(covered.has(j)!==active)continue
      if(expected.at(-1)===j)expected[expected.length-1]=j+1
      else expected.push(j,j+1)
    }
    assert.deepEqual(api[mode](input),{ranges:Int32Array.from(expected),covered:covered.size,uncovered:hi-lo-covered.size,longestGap:longest})
    assert.deepEqual([...input],spans.flat())
  }
}
assert.equal(api.merge(Int32Array.of(-2147483648,2147483647)).covered,4294967295)
// Duplicate [0,5) appears twice. Translation must keep range lengths and totals
// and move every endpoint by the same delta; merging a union again is a no-op.
const translated=Int32Array.of(-40,-30,-30,-10,0,5,0,5,5,9)
for(let i=0;i<25;i++){
  const delta=random()%2001-1000
  const shifted=Int32Array.from(translated,value=>value+delta)
  for(const mode of ['merge','gaps']){
    const original=api[mode](translated), moved=api[mode](shifted)
    assert.equal(moved.ranges.length,original.ranges.length)
    assert.deepEqual(moved.ranges,Int32Array.from(original.ranges,value=>value+delta))
    assert.deepEqual([moved.covered,moved.uncovered,moved.longestGap],
      [original.covered,original.uncovered,original.longestGap])
  }
}
const union=api.merge(translated)
assert.deepEqual(api.merge(union.ranges).ranges,union.ranges)
for(const first of [[2,10],[2,4]]){
  const second=first[1]===10?[2,4]:[2,10]
  const input=Int32Array.from([...first,...second,3,6,10,12])
  const union=api.merge(input), gaps=api.gaps(input)
  assert.deepEqual([...union.ranges],[2,12])
  assert.deepEqual([...gaps.ranges],[])
  for(const result of [union,gaps])assert.deepEqual([result.covered,result.uncovered,result.longestGap],[10,0,0])
}
for(const bad of [[1],[1,1],[1,0],[2,3,1,5]])assert.throws(()=>api.merge(Int32Array.from(bad)))
console.log('1,000 independent union and gap checks, translation invariants, invalid and extreme inputs passed')

for(const [pairs,expected] of [[[],[0,10,10]],[[-2,2,7,8],[3,7,5]],
  [[-5,0,10,15],[0,10,10]],[[-10,20,2,5],[10,0,0]],[[3,8],[5,5,3]]]){
  assert.deepEqual(Object.values(api.report(Int32Array.from(pairs),0,10)),expected)
}
assert.throws(()=>api.report(Int32Array.of(20,23,0,2),0,10))
assert.throws(()=>api.report(new Int32Array(),4,4))
assert.equal(api.report(new Int32Array(),-2147483648,2147483647).uncovered,4294967295)

{
  const full=Int32Array.of(0,10)
  assert.deepEqual([...api.subtract(full,Int32Array.of(3,5,3,5,8,12))],[0,3,5,8])
  assert.deepEqual([...api.intersection(full,Int32Array.of(-1,0,10,12))],[])
  assert.deepEqual([...api.subtract(full,full)],[])
  assert.throws(()=>api.intersection(full,Int32Array.of(1,3,0,2)))
  const draw=()=>Int32Array.from(Array.from({length:random()%12},()=>{
    const x=random()%24-12
    return [x,x+1+random()%8]
  }).sort((a,b)=>a[0]-b[0]).flat())
  function points(xs){
    const set=new Set()
    for(let i=0;i<xs.length;i+=2)for(let x=xs[i];x<xs[i+1];x++)set.add(x)
    return [...set]
  }
  for(let i=0;i<300;i++){
    const a=draw(),b=draw(),prefix=points(a),other=new Set(points(b))
    assert.deepEqual(points(api.intersection(a,b)),prefix.filter(x=>other.has(x)))
    assert.deepEqual(points(api.subtract(a,b)),prefix.filter(x=>!other.has(x)))
  }
}

{
  const periods=Int32Array.of(0,100,200,300)
  const r=api.budgets(Int32Array.of(99,101,100,200),periods,990000)
  assert.deepEqual(r.map(v=>v.downtime),[1,100,0])
  assert.deepEqual(r.map(v=>v.met),[true,false,true])
  assert.equal(r[0].remainingMicroticks,0)
  assert.equal(r[1].overspentMicroticks,99000000)
  assert.equal(api.budgets(Int32Array.of(0,1),periods,1000000)[0].met,false)
  assert.equal(api.budgets(new Int32Array(),Int32Array.of(0,3),999999)[0].remainingMicroticks,3)
  assert.throws(()=>api.budgets(new Int32Array(),Int32Array.of(0,0),0))
}

{
  const events=[{id:'b',start:1,end:6},{id:'a',start:3,end:4},{id:'c',start:4,end:7}]
  const result=api.attribute(events)
  assert.deepEqual(result,api.attribute(events.reverse()))
  assert.deepEqual([...result.peakRanges],[3,6])
  assert.deepEqual(result.bySource,{a:0,b:2,c:1})
  assert.equal(result.union,6)
  assert.equal(result.shared,3)
  assert.equal(result.peak,2)
  assert.equal(api.attribute([]).peak,0)
  assert.throws(()=>api.attribute(events,{maxMemberships:1}))
  assert.throws(()=>api.attribute([events[0],events[0]]))
}

{
  const data=Int32Array.of(-5,1,0,4,1,3,4,5,8,12,10,14)
  const expected=api.merge(data)
  for(let k=0;k<=data.length;k+=2){
    const stream=api.unionStream()
    const ranges=[...stream.push(data.slice(0,k)),...stream.push(data.slice(k)),...stream.finish()]
    assert.deepEqual(ranges,[...expected.ranges])
    assert.equal(stream.covered,expected.covered)
    assert.equal(stream.finish().length,0)
    assert.throws(()=>stream.push(data))
  }
  const stream=api.unionStream()
  stream.push(Int32Array.of(0,10,7,9))
  assert.throws(()=>stream.push(Int32Array.of(6,8)))
  assert.throws(()=>stream.push(Int32Array.of(8,8)))
  assert.deepEqual([...stream.finish()],[0,10])
}

{
  const d=api.depth(Int32Array.of(-5,1,0,3,1,4,5,6,5,7),0,8)
  assert.deepEqual([...d.peakRanges],[0,3,5,6])
  assert.deepEqual([...d.durations],[2,2,4])
  const dense=Int32Array.from({length:40000},(_,i)=>i%2)
  assert.equal(api.depth(dense,0,1).durations[20000],1)
  assert.equal(api.depth(new Int32Array(),-2147483648,2147483647).durations[0],4294967295)
  assert.throws(()=>api.depth(Int32Array.of(1,2,0,5),0,8))
}

// A discrete reference catches ordering errors at simultaneous starts and stops.
for(let trial=0;trial<500;trial++){
  const rows=Array.from({length:trial%30},()=>{
    const a=random()%31-15
    return [a,a+1+random()%8]
  }).sort((a,b)=>a[0]-b[0])
  const packed=Int32Array.from([777,...rows.flat(),999])
  const copy=packed.slice()
  const report=api.depth(packed.subarray(1,-1),-10,12)
  const counts=Array.from({length:22},(_,i)=>rows.filter(([a,b])=>a<=i-10&&i-10<b).length)
  const peak=Math.max(...counts)
  const bins=Array(peak+1).fill(0), ranges=[]
  for(const [i,count] of counts.entries()){
    bins[count]++
    if(!count||count!==peak)continue
    if(ranges.at(-1)===i-10)ranges[ranges.length-1]++
    else ranges.push(i-10,i-9)
  }
  assert.deepEqual(packed,copy)
  assert.equal(report.peak,peak)
  assert.deepEqual([...report.durations],bins)
  assert.deepEqual([...report.peakRanges],ranges)
  assert.equal(report.uncovered,bins[0])
}
const limits=api.depth(Int32Array.of(-2147483648,0,0,2147483647),-2147483648,2147483647)
assert.deepEqual([...limits.peakRanges],[-2147483648,2147483647])
assert.deepEqual([...limits.durations],[0,4294967295])
console.log('500 depth reference cases and full-width boundary checks passed')
