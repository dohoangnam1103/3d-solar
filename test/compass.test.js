import test from 'node:test'
import assert from 'node:assert/strict'

import { normalizeCompassHeading } from '../src/compass.js'

test('android alpha heading keeps the existing clockwise scene convention', () => {
  assert.equal(normalizeCompassHeading({ absolute: true, alpha: 270 }), 90)
})

test('ios webkit heading is converted to the same scene convention', () => {
  assert.equal(normalizeCompassHeading({ webkitCompassHeading: 90 }), 90)
})

test('ios webkit heading is corrected for landscape screen orientation', () => {
  assert.equal(
    normalizeCompassHeading({ webkitCompassHeading: 180 }, { screenAngle: -90 }),
    90,
  )
  assert.equal(
    normalizeCompassHeading({ webkitCompassHeading: 0 }, { screenAngle: 90 }),
    90,
  )
})
