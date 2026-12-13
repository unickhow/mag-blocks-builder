import test from 'node:test'
import assert from 'node:assert/strict'
import {lstatSync} from 'node:fs'

test('a standalone skill contains its engine and example without external symlinks',()=>{
 for(const file of ['simulation.js','castle.js']){
  assert.ok(lstatSync(new URL(file,import.meta.url)).isFile())
 }
})
