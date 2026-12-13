import R from '@dimforge/rapier3d-compat'
import {Vector3,Quaternion} from 'three'
await R.init()

export const thickness=7.1/75
export const skin=.001
export const dt=1/720
const rectangle=(w,h)=>[[-w,-h],[w,-h],[w,h],[-w,h]].map(([x,z])=>[x/2,z/2])
const triangle=h=>[[-.5,h/3],[0,-2*h/3],[.5,h/3]]
export const shapes={
 square:rectangle(1,1), large:rectangle(2,2),
 triangle:triangle(Math.sqrt(.75)), right:[[-1/3,-2/3],[2/3,1/3],[-1/3,1/3]],
 tall:triangle(Math.sqrt(3.75)), rectangle:rectangle(2,1)
}
const vec=([x,z])=>new Vector3(x,0,z)
export const radius=.04
export function geometry(points){
 const vertices=[],sites=[]
 let area=0
 points.forEach((point,i)=>{
  const a=vec(point),b=vec(points[(i+1)%points.length])
  const edge=b.clone().sub(a),axis=edge.clone().normalize()
  area+=(a.x*b.z-a.z*b.x)/2
  const count=2*Math.round(edge.length())
  for(let j=0;j<count;j++)sites.push({pos:a.clone().lerp(b,(j+.5)/count),axis})
  // Inset corners before rounding the collider.
  const prev=vec(points.at(i-1)).sub(a).normalize()
  const inset=prev.clone().add(axis).multiplyScalar(radius/Math.sqrt(1-prev.dot(axis)**2))
  a.add(inset)
  for(const sign of [-1,1]) vertices.push(a.x,sign*(thickness/2-radius),a.z)
 })
 return {vertices:new Float32Array(vertices),sites,area}
}
export class Simulation{
 world=new R.World({x:0,y:0,z:0})
 tiles=new Map()
 connected=new Set()
 playing=true
 elapsed=0
 #gravity=9.81
 #strength=1
 get gravity(){return this.#gravity}
 set gravity(value){
  if(value===this.#gravity)return
  this.#gravity=value
  for(const b of this.tiles.keys())b.wakeUp()
 }
 get strength(){return this.#strength}
 set strength(value){
  if(value===this.#strength)return
  this.#strength=value
  for(const b of this.tiles.keys())b.wakeUp()
 }
 constructor(){
  this.world.timestep=dt
  this.world.numSolverIterations=16
  // Thin magnetic stacks need stiff contacts and a 0.075 mm margin per face.
  this.world.integrationParameters.contact_natural_frequency=1500
  this.world.integrationParameters.normalizedAllowedLinearError=.0001
  this.world.createCollider(R.ColliderDesc.cuboid(100,.1,100).setTranslation(0,-.1,0).setFriction(.55))
  // Under heavy stacks Rapier's static contacts compress. A locked support
  // 0.1125 mm below the surface adds a two-body constraint under load.
  const support=this.world.createRigidBody(R.RigidBodyDesc.dynamic().lockTranslations().lockRotations())
  this.world.createCollider(R.ColliderDesc.cuboid(100,.1,100).setTranslation(0,-.1015,0).setFriction(.55),support)
 }
 add(type,position,rotation=new Quaternion()){
  const {vertices,sites,area}=geometry(shapes[type])
  const b=this.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...position).setRotation(rotation)
   .setLinearDamping(.6).setAngularDamping(1).setCcdEnabled(true))
  this.world.createCollider(R.ColliderDesc.roundConvexHull(vertices,radius).setContactSkin(skin).setMass(.03*area)
   .setFriction(.45).setRestitution(.08),b)
  this.tiles.set(b,sites)
  return b
 }
 remove(body){
  if(this.grip?.body===body)this.release(body)
  this.connected.delete(body)
  this.tiles.delete(body)
  this.world.removeRigidBody(body)
 }
 hold(body){
  if(this.grip)this.release(this.grip.body)
  this.grip={body,target:new Vector3().copy(body.translation()),damping:body.angularDamping()}
  body.setGravityScale(0,true)
  body.setAngularDamping(32)
  body.setLinvel(new Vector3(),true)
  body.setAngvel(new Vector3(),true)
 }
 place(body,position,rotation=body.rotation()){
  const shape=body.collider(0).shape
  for(const other of this.tiles.keys()){
   if(other===body)continue
   if(shape.intersectsShape(position,rotation,other.collider(0).shape,other.translation(),other.rotation()))return false
  }
  body.setTranslation(position,true)
  body.setRotation(rotation,true)
  body.setLinvel(new Vector3(),true)
  body.setAngvel(new Vector3(),true)
  return true
 }
 moveHeld(target){
  const {body,target:goal}=this.grip
  goal.copy(target)
  if(!this.playing)return this.place(body,goal)
  return true
 }
 release(body){
  if(this.grip?.body!==body)return
  body.setGravityScale(1,true)
  body.setAngularDamping(this.grip.damping)
  body.setLinvel(new Vector3().copy(body.linvel()).clampLength(0,6),true)
  this.grip=null
 }
 advance(seconds){
  if(!this.playing)return
  this.elapsed+=Math.max(0,Math.min(.05,seconds))
  while(this.elapsed>=dt){
   this.step()
   this.elapsed-=dt
  }
 }
 step(){
  this.world.gravity={x:0,y:-this.gravity/.075,z:0}
  if(this.grip){
   // Follow the hand with bounded velocity and acceleration, leaving collision response to Rapier.
   const {body,target}=this.grip
   const v=body.linvel()
   const desired=target.clone().sub(body.translation()).multiplyScalar(48).clampLength(0,12)
   body.setLinvel(desired.sub(v).clampLength(0,900*dt).add(v),true)
  }
  if(!this.grip && [...this.tiles.keys()].every(b=>b.isSleeping())){
   this.world.step()
   return
  }
  this.connected.clear()
  // Rapier retains applied forces. Restore external loads after each magnetic step.
  const loads=new Map()
  function attract(body,force,point){
   if(!loads.has(body))loads.set(body,[body.userForce(),body.userTorque()])
   body.addForceAtPoint(force,point,false)
  }
  const entries=[]
  if(this.strength>0)for(const [b,sites] of this.tiles){
   const p=b.translation(),q=b.rotation()
   const magnets=sites.map(({pos,axis})=>({
    pos:pos.clone().applyQuaternion(q).add(p),axis:axis.clone().applyQuaternion(q)
   }))
   for(const [other,targets] of entries){
    if(magnets[0].pos.distanceToSquared(other.translation())>10)continue
    for(const a of magnets)for(const t of targets){
     const d=a.pos.distanceTo(t.pos)
     if(d>.20||Math.abs(a.axis.dot(t.axis))<.85)continue
     if(d<.08){
      this.connected.add(b)
      this.connected.add(other)
     }
     if(d<.0001 || (b.isSleeping() && other.isSleeping()))continue
     if(b.isSleeping())b.wakeUp()
     if(other.isSleeping())other.wakeUp()
     const dir=t.pos.clone().sub(a.pos).divideScalar(d)
     const speed=new Vector3().copy(other.velocityAtPoint(t.pos)).sub(b.velocityAtPoint(a.pos)).dot(dir)
     const force=Math.min(1,d/.032)*(1-d/.20)**2*14*this.strength
     const pull=dir.multiplyScalar(force+Math.max(-force,Math.min(force,speed*.95)))
     attract(b,pull,a.pos)
     attract(other,pull.negate(),t.pos)
    }
   }
   entries.push([b,magnets])
  }
  this.world.step()
  for(const [b,[force,torque]] of loads){
   b.resetForces(false)
   b.resetTorques(false)
   b.addForce(force,false)
   b.addTorque(torque,false)
  }
 }
}
