import {readFileSync} from 'node:fs'
import {Quaternion} from 'three'
import {Simulation,dt,shapes} from './simulation.js'
import {buildCastle} from './castle.js'

function check(ok,message){
 if(!ok)throw new Error(message)
}
function fields(value,names){
 check(value && typeof value==='object' && !Array.isArray(value),'expected an object')
 for(const name of Object.keys(value))check(names.includes(name),'unknown field '+name)
}
const vector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)

function run(input){
 fields(input,['example','tiles','gravity','strength','seconds','removeIndex'])
 const {example,tiles,gravity=9.81,strength=1,seconds=2,removeIndex}=input
 check(Number.isFinite(seconds)&&seconds>0&&seconds<=10,'seconds must be in (0,10]')
 check(Number.isFinite(gravity)&&gravity>=0&&gravity<=20,'gravity must be in [0,20]')
 check(Number.isFinite(strength)&&strength>=0&&strength<=2,'strength must be in [0,2]')
 const scene=[]
 if(example==='castle' && tiles===undefined){
  buildCastle((kind,color,p,q)=>scene.push({kind,p,q}),[])
 }else{
  check(example===undefined && Array.isArray(tiles)&&tiles.length>0&&tiles.length<=100,'use example castle or 1–100 tiles')
  for(const tile of tiles){
   fields(tile,['kind','mm','xyzw'])
   const {kind,mm,xyzw=[0,0,0,1]}=tile
   check(typeof kind==='string'&&Object.hasOwn(shapes,kind),'unknown tile kind')
   check(vector(mm,3)&&mm.every(x=>Math.abs(x)<=7500)&&mm[1]>=0,'invalid mm coordinates')
   check(vector(xyzw,4)&&Math.abs(Math.hypot(...xyzw)-1)<.001,'expected unit quaternion xyzw')
   scene.push({kind,p:mm.map(x=>x/75),q:new Quaternion(...xyzw).normalize()})
  }
 }
 check(removeIndex===undefined || (Number.isInteger(removeIndex)&&removeIndex>=0&&removeIndex<scene.length),'invalid removeIndex')
 const s=new Simulation()
 try{
  s.gravity=gravity
  s.strength=strength
  const bodies=scene.map(({kind,p,q})=>s.add(kind,p,q))
  function snapshot(){
   const tiles=[]
   for(const [index,b] of bodies.entries()){
    if(!b)continue
    const {x,y,z}=b.translation(),q=b.rotation()
    tiles.push({index,kind:scene[index].kind,mm:[x*75,y*75,z*75],xyzw:[q.x,q.y,q.z,q.w],sleeping:b.isSleeping()})
   }
   return {sleeping:tiles.filter(t=>t.sleeping).length,tiles}
  }
  const steps=Math.ceil(seconds/dt)
  function simulate(){
   for(let i=0;i<steps;i++)s.step()
   return snapshot()
  }
  const result={secondsPerPhase:steps*dt,gravity,strength,initial:snapshot(),final:simulate()}
  if(removeIndex!==undefined){
   s.remove(bodies[removeIndex])
   bodies[removeIndex]=null
   result.afterRemoval=simulate()
  }
  return result
 }finally{
  s.world.free()
 }
}

try{
 const source=readFileSync(0,'utf8')
 console.log(JSON.stringify(run(JSON.parse(source))))
}catch(error){
 console.error('Invalid scene:',error.message)
 process.exitCode=1
}
