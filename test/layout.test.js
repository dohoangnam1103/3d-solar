import test from 'node:test'
import assert from 'node:assert/strict'

import { roofFaces } from '../src/layout.js'

test('l shaped tile roofs expose two sloped placement faces', () => {
  assert.equal(roofFaces('l').length, 4)
  assert.equal(roofFaces('l-mirror').length, 4)
})

test('t shaped tile roof exposes main faces plus centered branch faces', () => {
  const faces = roofFaces('t')

  assert.equal(faces.length, 4)
  assert.deepEqual(
    faces.map(({ areaW, areaH }) => [areaW, areaH]),
    roofFaces('l').map(({ areaW, areaH }) => [areaW, areaH]),
  )
})

test('l shaped wing face keeps slope width on areaW and branch length on areaH', () => {
  const [, , wing] = roofFaces('l')

  assert.ok(wing.areaW < wing.areaH)
})

test('l shaped roof faces use separate main and wing dimensions', () => {
  const faces = roofFaces('l', {
    width: 12,
    depth: 15,
    lMainDepth: 8,
    lWingWidth: 6,
    lWingDepth: 7,
    roofHeight: 2.4,
  })

  assert.equal(faces[0].areaW, 10.8)
  assert.equal(faces[2].areaH, 5.8)
  assert.ok(faces[2].areaW < faces[0].areaW)
})

test('t shaped roof faces use separate main and centered branch dimensions', () => {
  const faces = roofFaces('t', {
    width: 12,
    depth: 15,
    lMainDepth: 8,
    lWingWidth: 6,
    lWingDepth: 7,
    roofHeight: 2.4,
  })

  assert.equal(faces[0].areaW, 10.8)
  assert.equal(faces[2].areaH, 5.8)
  assert.ok(faces[2].areaW < faces[0].areaW)
})
