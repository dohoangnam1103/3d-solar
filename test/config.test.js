import test from 'node:test'
import assert from 'node:assert/strict'

import {
  FRAME_HEIGHT,
  FRAME_TILT_DIRECTION_SLIDER,
  MOUNT_TYPES,
  PANEL,
  ROOF_TYPES,
  TILT_ANGLE,
} from '../src/config.js'

test('panel string gap is two centimeters', () => {
  assert.equal(PANEL.gap, 0.02)
})

test('roof choices are only physical roof shapes including flat concrete roof', () => {
  assert.deepEqual(Object.keys(ROOF_TYPES), ['ton', 'ngoi', 'nhat', 'bang', 'chuL', 'chuLNguoc', 'chuT'])
  assert.equal(ROOF_TYPES.bang.label, 'Mái bằng')
  assert.equal(ROOF_TYPES.bang.shape, 'flat')
  assert.equal(ROOF_TYPES.chuL.label, 'Mái chữ L')
  assert.equal(ROOF_TYPES.chuL.shape, 'l')
  assert.equal(ROOF_TYPES.chuL.texture, 'tile')
  assert.equal(ROOF_TYPES.chuLNguoc.label, 'Mái chữ L ngược')
  assert.equal(ROOF_TYPES.chuLNguoc.shape, 'l-mirror')
  assert.equal(ROOF_TYPES.chuLNguoc.texture, 'tile')
  assert.equal(ROOF_TYPES.chuT.label, 'Mái chữ T')
  assert.equal(ROOF_TYPES.chuT.shape, 't')
  assert.equal(ROOF_TYPES.chuT.texture, 'tile')
})

test('mount choices are separate from roof choices', () => {
  assert.deepEqual(Object.keys(MOUNT_TYPES), ['flush', 'frame'])
  assert.equal(MOUNT_TYPES.flush.label, 'Áp mái')
  assert.equal(MOUNT_TYPES.frame.label, 'Có khung sắt')
})

test('frame height slider has bounded meter values', () => {
  assert.deepEqual(FRAME_HEIGHT, {
    min: 0.2,
    max: 5,
    step: 0.1,
    default: 0.5,
  })
})

test('frame tilt direction slider cycles through cardinal directions', () => {
  assert.deepEqual(FRAME_TILT_DIRECTION_SLIDER, {
    min: 0,
    max: 3,
    step: 1,
    default: 2,
    directions: ['east', 'west', 'south', 'north'],
  })
  assert.equal(TILT_ANGLE, 10)
})
