import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

function run(scene){
 return spawnSync(process.execPath,[fileURLToPath(new URL('./run.js',import.meta.url))],{
  input:JSON.stringify(scene),encoding:'utf8'
 })
}

test('reports millimetres before and after removing the bottom tile',()=>{
 const result=run({tiles:[0,1].map(i=>({kind:'square',mm:[0,3.625+i*7.25,0]})),removeIndex:0})
 assert.equal(result.status,0,result.stderr)
 const {initial,final,afterRemoval}=JSON.parse(result.stdout)
 assert.equal(initial.tiles.length,2)
 assert.equal(final.sleeping,2)
 assert.ok(Math.abs(final.tiles[1].mm[1]-10.8)<.2)
 assert.equal(afterRemoval.tiles[0].index,1)
 assert.ok(Math.abs(afterRemoval.tiles[0].mm[1]-3.55)<.2)
})

test('the built-in castle is simulated without a browser',()=>{
 const result=run({example:'castle'})
 assert.equal(result.status,0,result.stderr)
 const {final}=JSON.parse(result.stdout)
 assert.equal(final.sleeping,35)
 assert.ok(final.tiles.filter(t=>t.mm[1]>150).length>=8)
})

test('rejects unsupported shapes, bad rotation, unknown options and invalid duration',()=>{
 for(const scene of [{tiles:[{kind:'toString',mm:[0,4,0]}]},
  {tiles:[{kind:'square',mm:[0,4,0],xyzw:[0,0,0,0]}]},
  {example:'castle',mass:1},{example:'castle',seconds:-1}]){
  const result=run(scene)
  assert.notEqual(result.status,0)
  assert.match(result.stderr,/Invalid scene/)
 }
})
