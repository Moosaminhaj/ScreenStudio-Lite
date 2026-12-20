import test from 'node:test'
import assert from 'node:assert/strict'
import { camera, demo, dimensions, pointer, stamp } from '../src/model'

test('portrait, landscape and original proportions yield even video sizes', () => {
  assert.deepEqual(dimensions('16:9', demo, 1920), [1920, 1080])
  assert.deepEqual(dimensions('9:16', demo, 1920), [1080, 1920])
  assert.deepEqual(dimensions('Source', demo, 1280), [1280, 800])
  assert.deepEqual(dimensions('1:1', demo, 800), [800, 800])
})

test('overlapping clicks keep the entire crop inside the source', () => {
  const markers = [
    { x: 0, y: 0, t: 1 },
    { x: 1, y: 1, t: 1.3 },
  ]
  for (let t = 0; t <= 4; t += 0.01) {
    const { x, y, scale } = camera(markers, t, 2.25)
    assert.ok(scale >= 1 && scale <= 2.25)
    const r = 0.5 / scale
    assert.ok(x >= r && x <= 1 - r && y >= r && y <= 1 - r)
  }
  assert.equal(camera(markers, 1, 2).scale, 2)
  assert.deepEqual(camera(markers, 4, 2), { x: 0.5, y: 0.5, scale: 1 })
})

test('pointer interpolates samples, smooths spikes and keeps clicks precise', () => {
  const p = [
    { x: 0, y: 0, t: 0 },
    { x: 1, y: 1, t: 0.05 },
    { x: 0, y: 0, t: 0.1 },
  ]
  assert.equal(pointer(p, 0.025, 0).x, 0.5)
  assert.ok(pointer(p, 0.05, 100).x < 1)
  assert.equal(pointer([{ ...p[1], click: true }, p[2]], 0.05, 100).x, 1)
  assert.equal(pointer(p, 2, 80).x, 0)
})

test('clock handles rounding across a minute boundary', () => {
  assert.equal(stamp(59.999), '01:00:00')
  assert.equal(stamp(3.107), '00:03:11')
})
