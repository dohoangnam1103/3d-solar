import React, { useState, useMemo, useRef, useEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import {
  OrbitControls,
  ContactShadows,
  Sky,
  Environment,
  SoftShadows,
} from '@react-three/drei'
import HouseShell, { useHouseGeometry } from './HouseShell.jsx'
import MovableString from './MovableString.jsx'
import CompassRose from './CompassRose.jsx'
import useCompass from './useCompass.js'
import { effectiveFrameTiltDirection, maxFrameRailOffset } from './frameGeometry.js'
import {
  FRAME_HEIGHT,
  FRAME_TILT_DIRECTION_SLIDER,
  FRAME_TILT_DIRECTIONS,
  MOUNT_TYPES,
  ROOF_TYPES,
  HOUSE,
  PANEL,
} from './config.js'
import { groundTexture } from './textures.js'

import * as THREE from 'three'

// Hướng nhìn chuẩn để đọc la bàn (gần như từ trên xuống, hơi nghiêng).
// Chỉ dùng làm HƯỚNG, khoảng cách (zoom) giữ nguyên theo hiện tại.
const ALIGNED_DIR = [0, 20, 15]

function Ground() {
  const tex = useMemo(() => groundTexture(), [])
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
      <planeGeometry args={[80, 80]} />
      <meshStandardMaterial map={tex} roughness={1} />
    </mesh>
  )
}

// Điều khiển camera: đưa view về góc nhìn chuẩn khi bấm hiệu chỉnh,
// giữ nguyên khoảng cách (zoom) hiện tại.
function CameraController({ controlsRef, recalibrateKey }) {
  const { camera } = useThree()

  // đưa camera về HƯỚNG nhìn chuẩn mỗi khi recalibrateKey đổi,
  // nhưng GIỮ NGUYÊN khoảng cách (zoom) hiện tại.
  useEffect(() => {
    if (recalibrateKey === 0) return
    const ctrl = controlsRef.current
    const target = ctrl ? ctrl.target : new THREE.Vector3(0, 4, 0)
    const dist = camera.position.distanceTo(target)
    const dir = new THREE.Vector3(...ALIGNED_DIR).normalize()
    camera.position.copy(target).addScaledVector(dir, dist)
    if (ctrl) ctrl.update()
  }, [recalibrateKey, camera, controlsRef])

  return null
}

function Scene({
  geometry,
  panel,
  strings,
  selectedId,
  onSelect,
  onDragOffset,
  onGrab,
  onRelease,
  dragging,
  compassActive,
  showCompass,
  roseHeading,
  appliedHeading,
  houseRotation,
  controlsRef,
  recalibrateKey,
}) {
  const faces = geometry.faces

  return (
    <>
      <SoftShadows size={28} samples={12} focus={0.6} />
      <Sky sunPosition={[12, 9, 6]} turbidity={4} rayleigh={1.2} />
      <hemisphereLight args={['#cfe6ff', '#b9c7a6', 0.55]} />
      <directionalLight
        position={[14, 18, 8]}
        intensity={2.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-bias={-0.0003}
      />
      <Environment preset="city" />

      {/* group xoay cả nhà + pin theo hướng nhà của khách.
          appliedHeading: heading la bàn được áp dụng (đóng băng khi user xoay view). */}
      <group
        rotation={[
          0,
          ((houseRotation + appliedHeading) * Math.PI) / 180,
          0,
        ]}
      >
        <HouseShell roof={geometry.roof} geometry={geometry} dims={geometry.dims} showEquipment={false} />

        {strings.map((s) => {
          const face = faces[s.faceIndex] || faces[0]
          return (
            <MovableString
              key={s.id}
              face={face}
              count={s.count}
              offset={s.offset}
              spin={s.spin}
              orientation={s.orientation}
              panel={panel}
              faceIndex={s.faceIndex}
              selected={s.id === selectedId}
              onSelect={() => onSelect(s.id)}
              onDragOffset={(uv) => onDragOffset(s.id, uv)}
              onGrab={onGrab}
              onRelease={onRelease}
            />
          )
        })}
      </group>

      <ContactShadows position={[0, 0, 0]} opacity={0.5} scale={36} blur={2.4} far={14} />
      <Ground />

      {showCompass && <CompassRose heading={roseHeading} radius={9} />}

      <CameraController
        controlsRef={controlsRef}
        recalibrateKey={recalibrateKey}
      />

      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enabled={!dragging}
        enableRotate={!compassActive}
        minDistance={10}
        maxDistance={42}
        maxPolarAngle={Math.PI / 2.1}
        target={[0, 4, 0]}
        enableDamping
        dampingFactor={0.08}
      />
    </>
  )
}

let nextId = 1

export default function Demo2() {
  const [roofKey, setRoofKey] = useState('ton')
  const [mountKey, setMountKey] = useState('flush')
  const [frameHeight, setFrameHeight] = useState(FRAME_HEIGHT.default)
  const [frameTiltDirectionStep, setFrameTiltDirectionStep] = useState(
    FRAME_TILT_DIRECTION_SLIDER.default,
  )
  const [frameTiltDirection, setFrameTiltDirection] = useState(
    FRAME_TILT_DIRECTION_SLIDER.directions[FRAME_TILT_DIRECTION_SLIDER.default],
  )
  const [width, setWidth] = useState(HOUSE.width)
  const [depth, setDepth] = useState(HOUSE.depth)
  // kích thước tấm pin nhập theo mm (dài x rộng)
  const [panelLen, setPanelLen] = useState(2278)
  const [panelWid, setPanelWid] = useState(1133)
  const [inputCount, setInputCount] = useState(9)
  const [targetFace, setTargetFace] = useState(0) // mặt mái cho chuỗi mới
  const [strings, setStrings] = useState([]) // [{id, count, offset, spin, orientation, faceIndex}]
  const [selectedId, setSelectedId] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [panelOpen, setPanelOpen] = useState(false)
  const [houseRotation, setHouseRotation] = useState(0) // hướng nhà (độ)
  const [recalibrateKey, setRecalibrateKey] = useState(0)
  const controlsRef = useRef(null)
  const canvasRef = useRef(null)

  const compass = useCompass()

  // Có quyền la bàn -> nhà bám heading, hiện phương hướng, khoá vuốt-xoay.
  const appliedHeading = compass.active ? compass.heading : 0
  const showCompass = compass.active

  // Khi vừa được cấp quyền la bàn -> đưa view về góc nhìn chuẩn.
  const prevActive = useRef(false)
  useEffect(() => {
    if (compass.active && !prevActive.current) {
      setRecalibrateKey((k) => k + 1)
    }
    prevActive.current = compass.active
  }, [compass.active])

  // Bấm icon la bàn -> hiệu chỉnh: đưa view về góc nhìn chuẩn (giữ zoom).
  const recalibrate = () => {
    setRecalibrateKey((k) => k + 1)
  }

  const dims = useMemo(
    () => ({ width, depth, wallHeight: HOUSE.wallHeight, roofHeight: HOUSE.roofHeight }),
    [width, depth],
  )

  const roof = ROOF_TYPES[roofKey]
  const sceneFrameTiltDirection = useMemo(
    () => effectiveFrameTiltDirection(
      frameTiltDirection,
      houseRotation + appliedHeading,
    ),
    [frameTiltDirection, houseRotation, appliedHeading],
  )
  const baseGeometry = useHouseGeometry(
    roof.shape,
    dims,
    mountKey,
    frameHeight,
    sceneFrameTiltDirection,
  )
  // gắn kèm roof + dims để Scene/HouseShell dùng lại
  const geometry = useMemo(
    () => ({ ...baseGeometry, roof, dims }),
    [baseGeometry, roof, dims],
  )
  useEffect(() => {
    if (mountKey !== 'frame') return
    const effectiveHeight = maxFrameRailOffset(baseGeometry.frames)
    if (effectiveHeight > frameHeight) setFrameHeight(effectiveHeight)
  }, [baseGeometry.frames, frameHeight, mountKey])

  const faceCount = baseGeometry.faces.length
  const faceLabels = faceCount > 1 ? ['Mái trái', 'Mái phải'] : ['Mái']
  const sliderDirection = FRAME_TILT_DIRECTION_SLIDER.directions[frameTiltDirectionStep]

  const setFrameDirection = (direction) => {
    setFrameTiltDirection(direction)
    const step = FRAME_TILT_DIRECTION_SLIDER.directions.indexOf(direction)
    if (step >= 0) setFrameTiltDirectionStep(step)
  }

  // đổi mm -> m cho mô hình 3D (độ dày cố định, không cho nhập)
  const panel = useMemo(
    () => ({
      width: panelWid / 1000,
      height: panelLen / 1000,
      thickness: PANEL.thickness,
      gap: PANEL.gap,
    }),
    [panelLen, panelWid],
  )

  const selected = strings.find((s) => s.id === selectedId) || null

  // Thêm 1 chuỗi mới lên mặt mái đang chọn, lệch nhẹ để không chồng khít.
  const addString = () => {
    const id = nextId++
    const faceIndex = Math.min(targetFace, faceCount - 1)
    const sameFace = strings.filter((s) => s.faceIndex === faceIndex).length
    setStrings((prev) => [
      ...prev,
      {
        id,
        count: inputCount,
        offset: [0, ((sameFace % 4) - 1.5) * 1.2],
        spin: 0,
        orientation: 'portrait',
        faceIndex,
      },
    ])
    setSelectedId(id)
  }

  const updateSelected = (patch) => {
    if (selectedId == null) return
    setStrings((prev) =>
      prev.map((s) => (s.id === selectedId ? { ...s, ...patch } : s)),
    )
  }

  const setOffsetOf = (id, rawUV) => {
    const faces = baseGeometry.faces
    setStrings((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s
        let fi = s.faceIndex < faces.length ? s.faceIndex : 0
        let [u, v] = rawUV
        const halfH = faces[fi].areaH / 2

        // Kéo qua NÓC mái -> tự nhảy sang mái bên kia (chỉ khi có 2 mặt).
        // Quy ước: face 0 (mái trái) nóc ở v = -halfH; face 1 (mái phải) nóc ở v = +halfH.
        if (faces.length > 1) {
          if (fi === 0 && v < -halfH) {
            const overshoot = -halfH - v
            fi = 1
            v = faces[1].areaH / 2 - overshoot
          } else if (fi === 1 && v > halfH) {
            const overshoot = v - halfH
            fi = 0
            v = -faces[0].areaH / 2 + overshoot
          }
        }

        // clamp trong mặt mái hiện tại
        const nf = faces[fi]
        const nHalfW = nf.areaW / 2
        const nHalfH = nf.areaH / 2
        u = Math.max(-nHalfW, Math.min(nHalfW, u))
        v = Math.max(-nHalfH, Math.min(nHalfH, v))
        return { ...s, faceIndex: fi, offset: [u, v] }
      }),
    )
  }

  const deleteSelected = () => {
    if (selectedId == null) return
    setStrings((prev) => prev.filter((s) => s.id !== selectedId))
    setSelectedId(null)
  }

  const clearAll = () => {
    setStrings([])
    setSelectedId(null)
  }

  const saveImage = () => {
    const canvas = canvasRef.current?.querySelector('canvas')
    if (!canvas) return
    const link = document.createElement('a')
    link.download = `demo2-${strings.length}chuoi.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  const totalPanels = strings.reduce((a, s) => a + s.count, 0)

  return (
    <div className={`app ${panelOpen ? 'panel-open' : ''}`}>
      <div className="canvas-wrap" ref={canvasRef}>
        <Canvas
          shadows
          camera={{ position: [16, 12, 18], fov: 42 }}
          dpr={[1, 2]}
          gl={{ preserveDrawingBuffer: true, antialias: true }}
        >
          <Scene
            geometry={geometry}
            panel={panel}
            strings={strings}
            selectedId={selectedId}
            dragging={dragging}
            onSelect={setSelectedId}
            onDragOffset={setOffsetOf}
            onGrab={() => setDragging(true)}
            onRelease={() => setDragging(false)}
            compassActive={compass.active}
            showCompass={showCompass}
            roseHeading={compass.heading}
            appliedHeading={appliedHeading}
            houseRotation={houseRotation}
            controlsRef={controlsRef}
            recalibrateKey={recalibrateKey}
          />
        </Canvas>
        <div className="hint">
          {strings.length > 0
            ? 'Chạm vào chuỗi pin để kéo · chạm chỗ trống để xoay góc nhìn'
            : 'Kéo để xoay góc nhìn · Chụm 2 ngón để zoom'}
        </div>

        {/* slider chỉnh hướng nhà + nút la bàn, nổi trên đầu vùng 3D */}
        <div className="house-dir-overlay">
          <div className="house-dir-row">
            <div className="house-dir-label">
              <span>🧭 Hướng nhà</span>
              <b>{houseRotation}°</b>
            </div>
            {compass.supported &&
              (!compass.active ? (
                <button className="compass-btn" onClick={compass.request}>
                  Bật la bàn
                </button>
              ) : (
                <button
                  className={`compass-btn ${compass.active ? 'on' : ''}`}
                  onClick={recalibrate}
                  title="Hiệu chỉnh về đúng hướng la bàn"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
                  </svg>
                  Hiệu chỉnh
                </button>
              ))}
          </div>
          <input
            type="range"
            aria-label="Chỉnh hướng nhà"
            min="0"
            max="360"
            step="1"
            value={houseRotation}
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onChange={(e) => setHouseRotation(parseInt(e.target.value, 10))}
          />
          {compass.error && <p className="compass-err-overlay">{compass.error}</p>}
        </div>

        {/* nút mở form cài đặt (mobile) */}
        <button
          className="settings-fab"
          onClick={() => setPanelOpen(true)}
          aria-label="Mở cài đặt"
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </div>

      {/* nền mờ, chạm để đóng form (mobile) */}
      <div className="panel-backdrop" onClick={() => setPanelOpen(false)} />

      <div className="panel">
        {/* nút đóng form (mobile) */}
        <button
          className="panel-close"
          onClick={() => setPanelOpen(false)}
          aria-label="Đóng cài đặt"
        >
          ✕
        </button>

        <div className="panel-header">
          <h1>Demo 2 · Đặt chuỗi pin thủ công</h1>
        </div>
        <p className="sub">Nhập số tấm, bấm Thêm. Mỗi chuỗi giữ độc lập.</p>

        <div className="field">
          <label>
            Chiều rộng nhà: <span className="kw-value">{width} m</span>
          </label>
          <div className="stepper">
            <input
              type="range"
              min="4"
              max="20"
              step="0.5"
              value={width}
              onChange={(e) => setWidth(parseFloat(e.target.value))}
            />
            <input
              type="number"
              min="4"
              max="20"
              step="0.5"
              value={width}
              onChange={(e) => {
                const v = parseFloat(e.target.value)
                if (!Number.isNaN(v)) setWidth(Math.min(20, Math.max(4, v)))
              }}
              style={{ maxWidth: 70 }}
            />
          </div>
        </div>

        <div className="field">
          <label>
            Chiều dài nhà: <span className="kw-value">{depth} m</span>
          </label>
          <div className="stepper">
            <input
              type="range"
              min="4"
              max="24"
              step="0.5"
              value={depth}
              onChange={(e) => setDepth(parseFloat(e.target.value))}
            />
            <input
              type="number"
              min="4"
              max="24"
              step="0.5"
              value={depth}
              onChange={(e) => {
                const v = parseFloat(e.target.value)
                if (!Number.isNaN(v)) setDepth(Math.min(24, Math.max(4, v)))
              }}
              style={{ maxWidth: 70 }}
            />
          </div>
        </div>

        <div className="field">
          <label>Loại mái</label>
          <div className="options">
            {Object.entries(ROOF_TYPES).map(([key, val]) => (
              <div
                key={key}
                className={`opt ${roofKey === key ? 'active' : ''}`}
                onClick={() => setRoofKey(key)}
              >
                {val.label}
              </div>
            ))}
          </div>
        </div>

        <div className="field">
          <label>Cách lắp</label>
          <div className="options">
            {Object.entries(MOUNT_TYPES).map(([key, val]) => (
              <div
                key={key}
                className={`opt ${mountKey === key ? 'active' : ''}`}
                onClick={() => setMountKey(key)}
              >
                {val.label}
              </div>
            ))}
          </div>
        </div>

        {mountKey === 'frame' && (
          <>
            <div className="field">
              <label>Hướng nghiêng khung sắt</label>
              <div className="options">
                {FRAME_TILT_DIRECTION_SLIDER.directions.map((key) => (
                  <div
                    key={key}
                    className={`opt ${frameTiltDirection === key ? 'active' : ''}`}
                    onClick={() => setFrameDirection(key)}
                  >
                    {FRAME_TILT_DIRECTIONS[key].label}
                  </div>
                ))}
              </div>
            </div>

            <div className="field">
              <label>
                Chỉnh hướng nghiêng:{' '}
                <span className="kw-value">
                  {FRAME_TILT_DIRECTIONS[sliderDirection].label}
                </span>
              </label>
              <input
                type="range"
                min={FRAME_TILT_DIRECTION_SLIDER.min}
                max={FRAME_TILT_DIRECTION_SLIDER.max}
                step={FRAME_TILT_DIRECTION_SLIDER.step}
                value={frameTiltDirectionStep}
                onChange={(e) => {
                  const step = parseInt(e.target.value, 10)
                  setFrameTiltDirectionStep(step)
                  setFrameTiltDirection(FRAME_TILT_DIRECTION_SLIDER.directions[step])
                }}
              />
            </div>

            <div className="field">
              <label>
                Độ cao khung sắt:{' '}
                <span className="kw-value">{frameHeight.toFixed(1)} m</span>
              </label>
              <input
                type="range"
                min={FRAME_HEIGHT.min}
                max={FRAME_HEIGHT.max}
                step={FRAME_HEIGHT.step}
                value={frameHeight}
                onChange={(e) => setFrameHeight(parseFloat(e.target.value))}
              />
            </div>
          </>
        )}

        <div className="field">
          <label>Kích thước tấm pin (mm)</label>
          <div className="dim-grid two">
            <div className="dim-cell">
              <span>Dài</span>
              <input
                type="number"
                min="500"
                max="2600"
                value={panelLen}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10)
                  if (!Number.isNaN(v)) setPanelLen(v)
                }}
              />
            </div>
            <div className="dim-cell">
              <span>Rộng</span>
              <input
                type="number"
                min="300"
                max="1500"
                value={panelWid}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10)
                  if (!Number.isNaN(v)) setPanelWid(v)
                }}
              />
            </div>
          </div>
        </div>

        {faceCount > 1 && (
          <div className="field">
            <label>Đặt chuỗi mới lên</label>
            <div className="options">
              {faceLabels.map((lbl, i) => (
                <div
                  key={i}
                  className={`opt ${targetFace === i ? 'active' : ''}`}
                  onClick={() => setTargetFace(i)}
                >
                  {lbl}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="field">
          <label>Số tấm pin trong chuỗi mới</label>
          <div className="stepper">
            <button onClick={() => setInputCount((c) => Math.max(1, c - 1))}>−</button>
            <input
              type="number"
              min="1"
              max="40"
              value={inputCount}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10)
                if (!Number.isNaN(v)) setInputCount(Math.min(40, Math.max(1, v)))
              }}
            />
            <button onClick={() => setInputCount((c) => Math.min(40, c + 1))}>+</button>
          </div>
        </div>

        <div className="field">
          <div className="options">
            <div className="opt active" onClick={addString}>
              ＋ Thêm chuỗi {inputCount} tấm
            </div>
            <div className="opt" onClick={clearAll}>
              🗑 Xoá tất cả
            </div>
          </div>
        </div>

        {/* danh sách chuỗi đã thêm */}
        {strings.length > 0 && (
          <div className="field">
            <label>Các chuỗi ({strings.length})</label>
            <div className="string-list">
              {strings.map((s, i) => (
                <div
                  key={s.id}
                  className={`string-item ${s.id === selectedId ? 'active' : ''}`}
                  onClick={() => setSelectedId(s.id)}
                >
                  Chuỗi {i + 1}: {s.count} tấm ({s.orientation === 'portrait' ? 'dọc' : 'ngang'})
                  {faceCount > 1 && ` · ${faceLabels[s.faceIndex] || ''}`}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* điều khiển chuỗi đang chọn */}
        {selected && (
          <>
            <div className="field">
              <label>Hướng tấm pin (chuỗi đang chọn)</label>
              <div className="options">
                <div
                  className={`opt ${selected.orientation === 'portrait' ? 'active' : ''}`}
                  onClick={() => updateSelected({ orientation: 'portrait' })}
                >
                  ↕ Dọc
                </div>
                <div
                  className={`opt ${selected.orientation === 'landscape' ? 'active' : ''}`}
                  onClick={() => updateSelected({ orientation: 'landscape' })}
                >
                  ↔ Ngang
                </div>
              </div>
            </div>

            {faceCount > 1 && (
              <div className="field">
                <label>Mặt mái của chuỗi đang chọn</label>
                <div className="options">
                  {faceLabels.map((lbl, i) => (
                    <div
                      key={i}
                      className={`opt ${selected.faceIndex === i ? 'active' : ''}`}
                      onClick={() => updateSelected({ faceIndex: i, offset: [0, 0] })}
                    >
                      {lbl}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="field">
              <label>
                Xoay chuỗi:{' '}
                <span className="kw-value">
                  {Math.round((selected.spin * 180) / Math.PI)}°
                </span>
              </label>
              <input
                type="range"
                min="-180"
                max="180"
                step="1"
                value={Math.round((selected.spin * 180) / Math.PI)}
                onChange={(e) =>
                  updateSelected({ spin: (parseFloat(e.target.value) * Math.PI) / 180 })
                }
              />
            </div>

            <div className="field">
              <div className="options single">
                <div className="opt" onClick={deleteSelected}>
                  🗑 Xoá chuỗi này
                </div>
              </div>
            </div>
          </>
        )}

        <div className="summary">
          Tổng: <b>{strings.length} chuỗi</b> · <b>{totalPanels} tấm</b>
          {selected && (
            <>
              <br />
              Đang chọn chuỗi {strings.findIndex((s) => s.id === selectedId) + 1}: vị trí{' '}
              <b>
                {selected.offset[0].toFixed(1)}, {selected.offset[1].toFixed(1)}
              </b>{' '}
              m
            </>
          )}
        </div>

        <button className="save-btn" onClick={saveImage}>
          📷 Lưu ảnh mô phỏng
        </button>

        <a className="back-link" href="/demo1">← Xem demo 1</a>
      </div>
    </div>
  )
}
