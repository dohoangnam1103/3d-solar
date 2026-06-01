import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const demo2Source = readFileSync(new URL('../src/Demo2.jsx', import.meta.url), 'utf8')
const stylesSource = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')

test('house dimension inputs are grouped in a compact two-column grid', () => {
  assert.match(demo2Source, /className="dimension-grid two"/)
  assert.match(stylesSource, /\.dimension-grid\s*{/)
  assert.match(stylesSource, /\.dimension-grid\.two\s*{/)
})

test('selected string panel does not include manual roof face selector', () => {
  assert.doesNotMatch(demo2Source, /Mặt mái của chuỗi đang chọn/)
})

test('dimension inputs keep a draft value so users can clear and type multi digit sizes', () => {
  assert.match(demo2Source, /const \[draft, setDraft\]/)
  assert.match(demo2Source, /value=\{draft\}/)
  assert.match(demo2Source, /onBlur=\{/)
})

test('frame mount controls can compact and restore steel frames', () => {
  assert.match(demo2Source, /const \[frameCoverageMode, setFrameCoverageMode\]/)
  assert.match(demo2Source, /Xoá khung sắt dư thừa/)
  assert.match(demo2Source, /Hiện toàn bộ khung sắt/)
  assert.match(demo2Source, /setFrameCoverageMode\('compact'\)/)
  assert.match(demo2Source, /setFrameCoverageMode\('full'\)/)
  assert.match(stylesSource, /\.frame-actions\s*{/)
})
