import test from 'node:test'
import assert from 'node:assert/strict'
import {Simulation,dt,thickness,skin} from 'mangotile-physics'
import {RigidBodyType} from '@dimforge/rapier3d-compat'

test('gravity drops a tile onto the floor without penetration',()=>{
 const s=new Simulation()
 const b=s.add('square',[0,2,0])
 s.step()
 assert.ok(b.translation().y<2)
 for(let i=0;i<240;i++) s.step()
 assert.ok(Math.abs(b.translation().y-.0473)<.005)
})
test('nearby edges pull together and distant tiles stay still',()=>{
 const s=new Simulation()
 s.gravity=0
 const a=s.add('square',[0,1,0]), b=s.add('square',[1.06,1,0]), c=s.add('square',[3,1,0])
 s.step()
 assert.ok(a.linvel().x>0 && b.linvel().x<0)
 assert.equal(c.linvel().x,0)
 for(let i=0;i<120;i++)s.step()
 assert.ok(Math.abs(b.translation().x-a.translation().x-1)<.01)
})
test('switching off magnets releases the connection',()=>{
 const s=new Simulation()
 s.gravity=0
 s.strength=0
 const a=s.add('square',[0,1,0])
 s.add('square',[1.05,1,0])
 s.step()
 assert.equal(a.linvel().x,0)
})

import {buildCastle} from 'mangotile-physics/castle'
test('both pyramid roofs remain standing for two seconds under gravity',()=>{
 const s=new Simulation(), roof=[]
 buildCastle((kind,c,p,q)=>{
  const b=s.add(kind,p,q)
  if(kind==='triangle' && p[1]>2 && Math.abs(p[0])>1)roof.push(b)
 },[])
 assert.equal(roof.length,8)
 for(let i=0;i<2/dt;i++)s.step()
 for(const b of roof)assert.ok(b.translation().y>2)
})

test('frame updates drop new tiles by default and respect explicit pause',()=>{
 const s=new Simulation()
 const b=s.add('square',[0,2,0])
 s.advance(1/60)
 assert.ok(b.translation().y<2)
 s.playing=false
 const height=b.translation().y
 s.advance(1/60)
 assert.equal(b.translation().y,height)
 s.playing=true
 for(let i=0;i<30;i++)s.advance(1/60)
 assert.ok(Math.abs(b.translation().y-.0473)<.005)
})

test('holding a tile suspends gravity only for that tile until release',()=>{
 const s=new Simulation()
 const held=s.add('square',[0,1,0])
 const free=s.add('square',[3,2,0])
 s.hold(held)
 s.moveHeld({x:0,y:2,z:0})
 for(let i=0;i<20;i++)s.advance(1/60)
 assert.ok(Math.abs(held.translation().y-2)<.001)
 assert.ok(free.translation().y<.06)
 s.release(held)
 for(let i=0;i<20;i++)s.advance(1/60)
 assert.ok(held.translation().y<.06)
})

test('a fast drag pushes a loose tile along its path instead of crossing it',()=>{
 const s=new Simulation()
 s.strength=0
 const a=s.add('square',[-1.5,.048,0]),b=s.add('square',[0,.048,0])
 s.hold(a)
 s.moveHeld({x:1.5,y:.048,z:0})
 s.step()
 assert.ok(a.translation().x<-1.4)
 for(let i=0;i<120;i++)s.step()
 assert.ok(b.translation().x>1)
 assert.ok(b.translation().x>a.translation().x)
})

test('a moving tile carries bounded momentum when released',()=>{
 const s=new Simulation()
 const a=s.add('square',[0,2,0])
 s.hold(a)
 s.moveHeld({x:10,y:2,z:0})
 s.advance(1/60)
 s.release(a)
 const x=a.translation().x
 s.advance(1/60)
 assert.ok(a.translation().x>x && a.translation().x-x<.12)
 assert.ok(a.translation().y<2)
})

test('slightly skewed edges self-align on the floor and separate when pulled apart',()=>{
 const s=new Simulation()
 const a=s.add('square',[0,.048,0])
 const b=s.add('square',[1.09,.048,.045],{x:0,y:Math.sin(.04),z:0,w:Math.cos(.04)})
 for(let i=0;i<360;i++)s.step()
 assert.ok(Math.abs(a.rotation().y-b.rotation().y)<.01)
 assert.ok(s.connected.has(b))
 s.hold(b)
 s.moveHeld({x:4,y:.048,z:0})
 for(let i=0;i<.5/dt;i++)s.step()
 assert.ok(a.translation().x>2.9 && s.connected.has(b))
 a.setBodyType(RigidBodyType.Fixed,true)
 s.moveHeld({x:6,y:.048,z:0})
 for(let i=0;i<.5/dt;i++)s.step()
 assert.ok(b.translation().x>5.9 && !s.connected.has(b))
})

test('twelve stacked squares keep their full thickness under magnetic load',()=>{
 const s=new Simulation()
 const stack=Array.from({length:12},(_,i)=>s.add('square',[0,(i+.5)*7.1/75,0]))
 for(let i=0;i<1/dt;i++)s.step()
 assert.ok(stack[0].translation().y*75>=3.50)
 for(let i=1;i<stack.length;i++){
  const gap=(stack[i].translation().y-stack[i-1].translation().y)*75
  assert.ok(gap>=7.1 && gap<7.4, 'layer spacing in mm: '+gap)
 }
})
test('dropping a fifth tile from 120 mm keeps layers separated for every shape',()=>{
 for(const kind of ['square','large','triangle','right','tall','rectangle']){
  const s=new Simulation()
  const stack=Array.from({length:5},(_,i)=>s.add(kind,[0,(i+.5)*7.1/75+(i===4?1.6:0),0]))
  for(let i=0;i<.75/dt;i++){
   s.step()
   for(let j=1;j<stack.length;j++){
    const gap=(stack[j].translation().y-stack[j-1].translation().y)*75
    assert.ok(gap>=7.1,kind+' spacing in mm: '+gap)
   }
  }
  assert.ok(stack[4].translation().y*75<34)
  runSeconds(s,2.25)
  assert.ok(stack.every(b=>b.isSleeping()),kind+' should settle')
 }
})
test('paused editing rejects an occupied pose but allows a free one',()=>{
 const s=new Simulation()
 s.playing=false
 s.add('square',[0,.048,0])
 const b=s.add('triangle',[0,.2,0])
 s.hold(b)
 s.moveHeld({x:0,y:.048,z:0})
 assert.ok(b.translation().y>.14)
 s.moveHeld({x:2,y:.048,z:0})
 assert.equal(b.translation().x,2)
})

test('stacking different centered shapes preserves layer order and thickness',()=>{
 const s=new Simulation()
 const bs=['large','rectangle','square','triangle'].map((kind,i)=>s.add(kind,[0,(i+.5)*7.1/75,0]))
 for(let i=0;i<1/dt;i++)s.step()
 for(let i=1;i<bs.length;i++){
  assert.ok((bs[i].translation().y-bs[i-1].translation().y)*75>=7.1)
 }
})

test('initial clearance prevents transient compression when resuming a twelve-tile stack',()=>{
 const s=new Simulation()
 const bs=Array.from({length:12},(_,i)=>s.add('square',[0,(i+.5)*(thickness+2*skin),0]))
 for(let i=0;i<1/dt;i++){
  s.step()
  for(let j=1;j<bs.length;j++)assert.ok((bs[j].translation().y-bs[j-1].translation().y)*75>=7.1)
 }
})

function runSeconds(s,seconds){
 for(let i=0;i<Math.round(seconds/dt);i++)s.step()
}

test('the supported castle sleeps without positional or rotational drift',()=>{
 const s=new Simulation()
 buildCastle((kind,c,p,q)=>s.add(kind,p,q),[])
 runSeconds(s,2)
 const bodies=[...s.tiles.keys()]
 assert.ok(bodies.every(b=>b.isSleeping()))
 const poses=()=>bodies.map(b=>[b.translation(),b.rotation()])
 const resting=poses()
 runSeconds(s,1)
 assert.deepEqual(poses(),resting)
 const roof=bodies.filter(b=>b.translation().y>2)
 assert.ok(roof.length>=8)
 s.strength=0
 runSeconds(s,.5)
 assert.ok(roof.some(b=>b.translation().y<1))
})

test('removing a sleeping support makes the tile above fall',()=>{
 const s=new Simulation()
 const base=s.add('square',[0,.048,0])
 const top=s.add('square',[0,.145,0])
 runSeconds(s,2)
 assert.ok(top.isSleeping() && base.isSleeping())
 s.remove(base)
 runSeconds(s,.3)
 assert.ok(top.translation().y<.05)
})

test('a magnetic neighbor wakes a resting tile before contact',()=>{
 const s=new Simulation()
 const b=s.add('square',[0,.048,0])
 runSeconds(s,2)
 assert.ok(b.isSleeping())
 s.add('square',[1.06,.048,0])
 s.step()
 assert.ok(!b.isSleeping() && b.linvel().x>0)
})

test('restoring gravity wakes a suspended resting body',()=>{
 const s=new Simulation()
 s.gravity=0
 const b=s.add('square',[0,2,0])
 runSeconds(s,2)
 assert.ok(b.isSleeping())
 s.gravity=9.81
 runSeconds(s,.3)
 assert.ok(b.translation().y<.05)
})

test('external forces persist across steps without accumulating magnetic loads',()=>{
 const s=new Simulation()
 s.gravity=0
 const b=s.add('square',[0,1,0])
 s.add('square',[1.06,1,0])
 b.addForce({x:0,y:1,z:0},true)
 s.step()
 s.step()
 assert.equal(b.userForce().y,1)
 assert.equal(b.userForce().x,0)
 assert.ok(b.linvel().y>0)
})
