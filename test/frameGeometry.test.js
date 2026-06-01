import test from 'node:test'
import assert from 'node:assert/strict'

import {
  adjustedFrameHeightForClearance,
  effectiveFrameTiltDirection,
  frameTiltRotation,
  frameTiltVector,
  localTiltDirectionForWorld,
  maxFrameRailOffset,
  worldVerticalPost,
  worldVerticalTop,
} from '../src/frameGeometry.js'

test('surface frame post rises vertically from the roof contact point', () => {
  const base = [1.2, 6.4, -2.1]
  const post = worldVerticalPost(base, 0.8)

  assert.deepEqual(post.a, base)
  assert.deepEqual(post.b, [1.2, 7.2, -2.1])
})

test('south frame tilt raises the north side and lowers the south side', () => {
  const northBase = [0, 8, -2]
  const southBase = [0, 6, 2]
  const tilt = Math.atan(0.25)

  const northTop = worldVerticalTop(northBase, {
    height: 1,
    center: [0, 6, 0],
    tilt,
    direction: 'south',
  })
  const southTop = worldVerticalTop(southBase, {
    height: 1,
    center: [0, 6, 0],
    tilt,
    direction: 'south',
  })

  assert.equal(northTop[1], 7.5)
  assert.equal(southTop[1], 6.5)
})

test('cardinal frame tilt presets map to panel rotations', () => {
  assert.deepEqual(frameTiltRotation('south', Math.PI / 8), [Math.PI / 8, 0, 0])
  assert.deepEqual(frameTiltRotation('north', Math.PI / 8), [-Math.PI / 8, 0, 0])
  assert.deepEqual(frameTiltRotation('east', Math.PI / 8), [0, 0, -Math.PI / 8])
  assert.deepEqual(frameTiltRotation('west', Math.PI / 8), [0, 0, Math.PI / 8])
})

test('world south tilt is compensated when the house rotates east', () => {
  const localDirection = localTiltDirectionForWorld('south', 90)

  assert.equal(localDirection, 'west')
})

test('frame tilt direction follows manual house rotation only', () => {
  assert.equal(effectiveFrameTiltDirection('south', 0), 0)
  assert.equal(effectiveFrameTiltDirection('south', 90), -Math.PI / 2)
})

test('frame tilt can compensate non-cardinal compass heading continuously', () => {
  const localAngle = effectiveFrameTiltDirection('south', 30)
  const [dx, , dz] = frameTiltVector(localAngle)
  const groupAngle = (30 * Math.PI) / 180
  const worldDx = dx * Math.cos(groupAngle) + dz * Math.sin(groupAngle)
  const worldDz = -dx * Math.sin(groupAngle) + dz * Math.cos(groupAngle)

  assert.ok(Math.abs(worldDx) < 1e-12)
  assert.ok(Math.abs(worldDz - 1) < 1e-12)
})

test('frame height auto increases when roof slope conflicts with frame tilt', () => {
  const height = adjustedFrameHeightForClearance({
    requestedHeight: 0.5,
    bases: [
      [0, 8, -2],
      [0, 6, 2],
    ],
    center: [0, 7, 0],
    tilt: Math.atan(0.25),
    direction: 'south',
    clearance: 0.2,
  })

  assert.equal(height, 0.7)
})

test('max frame rail offset returns the effective height used by geometry', () => {
  const height = maxFrameRailOffset([
    { railOffset: 0.5 },
    { railOffset: 0.9 },
  ])

  assert.equal(height, 0.9)
})
