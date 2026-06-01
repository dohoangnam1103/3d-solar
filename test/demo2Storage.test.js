import test from 'node:test'
import assert from 'node:assert/strict'

import {
  DEFAULT_DEMO2_STATE,
  nextStringId,
  normalizeDemo2State,
  parseDemo2State,
} from '../src/demo2Storage.js'

test('parseDemo2State restores saved user controls', () => {
  const state = parseDemo2State(JSON.stringify({
    roofKey: 'bang',
    mountKey: 'frame',
    frameHeight: 1.2,
    frameTiltDirectionStep: 3,
    frameTiltDirection: 'north',
    width: 12,
    depth: 14,
    lMainWidth: 10,
    lMainDepth: 7,
    lWingWidth: 5,
    lWingDepth: 6,
    panelLen: 2200,
    panelWid: 1100,
    inputCount: 12,
    targetFace: 1,
    selectedId: 7,
    houseRotation: 45,
    strings: [{
      id: 7,
      count: 10,
      offset: [1.5, -0.5],
      spin: 0.4,
      orientation: 'landscape',
      faceIndex: 1,
    }],
  }))

  assert.equal(state.roofKey, 'bang')
  assert.equal(state.mountKey, 'frame')
  assert.equal(state.frameHeight, 1.2)
  assert.equal(state.frameTiltDirection, 'south')
  assert.equal(state.width, 12)
  assert.equal(state.depth, 14)
  assert.equal(state.lMainWidth, 10)
  assert.equal(state.lMainDepth, 7)
  assert.equal(state.lWingWidth, 5)
  assert.equal(state.lWingDepth, 6)
  assert.equal(state.panelLen, 2200)
  assert.equal(state.panelWid, 1100)
  assert.equal(state.inputCount, 12)
  assert.equal(state.targetFace, 1)
  assert.equal(state.selectedId, 7)
  assert.equal(state.houseRotation, 45)
  assert.deepEqual(state.strings[0].offset, [1.5, -0.5])
  assert.equal(state.strings[0].orientation, 'landscape')
})

test('parseDemo2State falls back to defaults for invalid storage', () => {
  assert.deepEqual(parseDemo2State('{bad json'), DEFAULT_DEMO2_STATE)
})

test('normalizeDemo2State accepts building dimensions up to one hundred meters', () => {
  const state = normalizeDemo2State({
    width: 100,
    depth: 100,
    lMainWidth: 100,
    lMainDepth: 100,
    lWingWidth: 100,
    lWingDepth: 100,
  })

  assert.equal(state.width, 100)
  assert.equal(state.depth, 100)
  assert.equal(state.lMainWidth, 100)
  assert.equal(state.lMainDepth, 100)
  assert.equal(state.lWingWidth, 100)
  assert.equal(state.lWingDepth, 100)
})

test('normalizeDemo2State drops missing selected strings and clamps controls', () => {
  const state = normalizeDemo2State({
    roofKey: 'bad',
    mountKey: 'bad',
    width: 99,
    depth: -1,
    lMainWidth: 5,
    lMainDepth: 99,
    lWingWidth: 12,
    lWingDepth: -1,
    selectedId: 100,
    strings: [{ id: 2, count: 99, offset: ['x', 200], spin: 99 }],
  })

  assert.equal(state.roofKey, DEFAULT_DEMO2_STATE.roofKey)
  assert.equal(state.mountKey, DEFAULT_DEMO2_STATE.mountKey)
  assert.equal(state.width, 99)
  assert.equal(state.depth, 4)
  assert.equal(state.lMainWidth, 5)
  assert.equal(state.lMainDepth, 99)
  assert.equal(state.lWingWidth, 5)
  assert.equal(state.lWingDepth, 3)
  assert.equal(state.selectedId, null)
  assert.equal(state.strings[0].count, 40)
  assert.deepEqual(state.strings[0].offset, [0, 100])
  assert.equal(state.strings[0].spin, Math.PI)
})

test('nextStringId continues after restored strings', () => {
  assert.equal(nextStringId([{ id: 3 }, { id: 8 }]), 9)
  assert.equal(nextStringId([]), 1)
})
