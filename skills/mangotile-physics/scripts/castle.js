import * as T from 'three'
export function rotation(y,x=0){
 return new T.Quaternion().setFromEuler(new T.Euler(x,y,0,'YXZ'))
}
export function buildCastle(add,colors){
 for(const x of [-1.5,1.5]){
  const palette=x<0?[4,3,5,1,2,0,4,3,0,1,6,5]:[5,4,3,6,3,2,0,4,4,5,0,3]
  for(let i=0;i<4;i++){
   const angle=i*Math.PI/2
   for(let j=0;j<3;j++){
    const roof=j===2,r=roof?1/3+.04:.5
    add(roof?'triangle':'square',colors[palette[j*4+i]],
     [x+r*Math.sin(angle),roof?2+Math.SQRT2/6+.056:j+.5,r*Math.cos(angle)],
     rotation(angle,roof?Math.acos(1/Math.sqrt(3)):Math.PI/2))
   }
  }
 }
 for(const x of [-.5,.5]){
  add('square',colors[x<0?3:4],[x,1,0])
  for(const z of [-.5,.5])add('square',colors[x<0?6:1],[x,1.5,z],rotation(0,Math.PI/2))
 }
 add('triangle',colors[2],[0,2+Math.sqrt(.75)/3,.5],rotation(0,Math.PI/2))
 add('square',colors[5],[-1.65,.048,1.73],rotation(-.26))
 add('triangle',colors[1],[-.48,.048,1.8],rotation(.32))
 add('square',colors[3],[1.28,.048,1.66],rotation(.3))
 add('triangle',colors[0],[2.68,.048,.5],rotation(-.55))

}
