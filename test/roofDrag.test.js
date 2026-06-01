import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'

import { roofFaces } from '../src/layout.js'
import {
  rayToFaceUV,
  resolveRoofDragFace,
  resolveRoofDragFromRay,
} from '../src/roofDrag.js'

test('l roof drag can move from main front face to outer wing face', () => {
  const faces = roofFaces('l')
  const result = resolveRoofDragFace({
    roofShape: 'l',
    faces,
    faceIndex: 0,
    rawUV: [-faces[0].areaW / 2 - 0.2, 0],
  })

  assert.equal(result.faceIndex, 2)
  assert.ok(result.offset[0] < faces[2].areaW / 2)
})

test('mirrored l roof drag can move from main front face to outer wing face', () => {
  const faces = roofFaces('l-mirror')
  const result = resolveRoofDragFace({
    roofShape: 'l-mirror',
    faces,
    faceIndex: 0,
    rawUV: [faces[0].areaW / 2 + 0.2, 0],
  })

  assert.equal(result.faceIndex, 2)
  assert.ok(result.offset[0] > -faces[2].areaW / 2)
})

test('l roof drag keeps existing main ridge transition', () => {
  const faces = roofFaces('l')
  const result = resolveRoofDragFace({
    roofShape: 'l',
    faces,
    faceIndex: 0,
    rawUV: [0, -faces[0].areaH / 2 - 0.2],
  })

  assert.equal(result.faceIndex, 1)
})

test('l roof drag does not switch while hovering exactly on the main to wing boundary', () => {
  const faces = roofFaces('l')
  const result = resolveRoofDragFace({
    roofShape: 'l',
    faces,
    faceIndex: 0,
    rawUV: [-faces[0].areaW / 2 - 0.02, 0],
  })

  assert.equal(result.faceIndex, 0)
})

test('t roof drag can move from main back face to left centered branch face', () => {
  const faces = roofFaces('t')
  const result = resolveRoofDragFace({
    roofShape: 't',
    faces,
    faceIndex: 1,
    rawUV: [-0.4, -faces[1].areaH / 2 - 0.2],
  })

  assert.equal(result.faceIndex, 2)
  assert.ok(result.offset[1] > 0)
})

test('t roof drag can move from main back face to right centered branch face', () => {
  const faces = roofFaces('t')
  const result = resolveRoofDragFace({
    roofShape: 't',
    faces,
    faceIndex: 1,
    rawUV: [0.4, -faces[1].areaH / 2 - 0.2],
  })

  assert.equal(result.faceIndex, 3)
  assert.ok(result.offset[1] > 0)
})

test('ray based drag switches to the adjacent roof face when the pointer is over it', () => {
  const faces = [
    { position: [0, 0, 0], rotation: [0, 0, 0], areaW: 2, areaH: 2 },
    { position: [1.2, 0, 0], rotation: [0, 0, Math.PI / 2], areaW: 2, areaH: 2 },
  ]
  const ray = new THREE.Ray(
    new THREE.Vector3(2, 0.4, 0),
    new THREE.Vector3(-1, -0.1, 0).normalize(),
  )

  assert.deepEqual(rayToFaceUV(ray, faces[0]), [-2, 0])
  const result = resolveRoofDragFromRay({
    ray,
    faces,
    currentFaceIndex: 0,
    gripOffset: [0, 0],
  })

  assert.equal(result.faceIndex, 1)
  assert.ok(Math.abs(result.offset[0]) < faces[1].areaW / 2)
})
