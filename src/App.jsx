import React, { useState, useMemo, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import {
  OrbitControls,
  ContactShadows,
  Sky,
  Environment,
  SoftShadows,
} from '@react-three/drei'
import House from './House.jsx'
import { MOUNT_TYPES, ROOF_TYPES, SYSTEM_TYPES, PANEL } from './config.js'
import { panelCountFromKw, assignStrings, roofFaces, layoutGivenStrings } from './layout.js'
import { groundTexture } from './textures.js'

function Ground() {
  const tex = useMemo(() => groundTexture(), [])
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
      <planeGeometry args={[80, 80]} />
      <meshStandardMaterial map={tex} roughness={1} />
    </mesh>
  )
}

function Scene({ roofKey, mountKey, systemKey, count, nStrings, editMode, resetKey }) {
  const roof = ROOF_TYPES[roofKey]
  const system = SYSTEM_TYPES[systemKey]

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

      <House
        roof={roof}
        mountKey={mountKey}
        count={count}
        nStrings={nStrings}
        hasBattery={system.hasBattery}
        editable={editMode}
        resetKey={resetKey}
      />

      <ContactShadows position={[0, 0, 0]} opacity={0.5} scale={36} blur={2.4} far={14} />
      <Ground />

      <OrbitControls
        enablePan={false}
        enabled={!editMode}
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

export default function App() {
  const [kw, setKw] = useState(5)
  const [count, setCount] = useState(panelCountFromKw(5))
  const [roofKey, setRoofKey] = useState('ton')
  const [mountKey, setMountKey] = useState('flush')
  const [systemKey, setSystemKey] = useState('bamtai')
  const [nStrings, setNStrings] = useState(1)
  const [editMode, setEditMode] = useState(false)
  const [resetKey, setResetKey] = useState(0)
  const canvasRef = useRef(null)

  const roof = ROOF_TYPES[roofKey]

  // Khi đổi kW: tự tính lại số tấm gợi ý.
  const onKwChange = (val) => {
    setKw(val)
    setCount(panelCountFromKw(val))
  }

  // Công suất thực tế từ số tấm đang đặt.
  const actualKw = +(count * PANEL.powerKw).toFixed(2)

  const fit = useMemo(() => {
    const faces = roofFaces(roof.shape)
    const assign = assignStrings(count, nStrings, faces.length)
    let placed = 0
    assign.faceSizes.forEach((sizes, fi) => {
      placed += layoutGivenStrings(sizes, faces[fi].areaW, faces[fi].areaH).placed
    })
    return { ...assign, placed, nFaces: faces.length }
  }, [count, nStrings, roof.shape])

  // Xuất ảnh: vẽ lại 1 frame rồi lấy dataURL từ canvas WebGL.
  const saveImage = () => {
    const canvas = canvasRef.current?.querySelector('canvas')
    if (!canvas) return
    const link = document.createElement('a')
    link.download = `mo-phong-dien-mat-troi-${actualKw}kw.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  return (
    <div className="app">
      <div className="canvas-wrap" ref={canvasRef}>
        <Canvas
          shadows
          camera={{ position: [16, 12, 18], fov: 42 }}
          dpr={[1, 2]}
          gl={{ preserveDrawingBuffer: true, antialias: true }}
        >
          <Scene
            roofKey={roofKey}
            mountKey={mountKey}
            systemKey={systemKey}
            count={count}
            nStrings={nStrings}
            editMode={editMode}
            resetKey={resetKey}
          />
        </Canvas>
        <div className="hint">
          {editMode
            ? 'Chế độ chỉnh tay: kéo từng tấm pin để di chuyển'
            : 'Kéo để xoay · Chụm 2 ngón để zoom'}
        </div>
      </div>

      <div className="panel">
        <h1>Mô phỏng hệ điện mặt trời</h1>
        <p className="sub">Nhập thông số để xem mô hình 3D mái nhà của bạn.</p>

        <div className="field">
          <label>
            Công suất hệ: <span className="kw-value">{kw} kWp</span>
          </label>
          <input
            type="range"
            min="1"
            max="20"
            step="0.5"
            value={kw}
            onChange={(e) => onKwChange(parseFloat(e.target.value))}
          />
        </div>

        <div className="field">
          <label>
            Số tấm pin: <span className="kw-value">{count} tấm</span>{' '}
            <span style={{ color: '#6b7785', fontWeight: 400 }}>
              ≈ {actualKw} kWp
            </span>
          </label>
          <div className="stepper">
            <button onClick={() => setCount((c) => Math.max(1, c - 1))}>−</button>
            <input
              type="number"
              min="1"
              max="60"
              value={count}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10)
                if (!Number.isNaN(v)) setCount(Math.min(60, Math.max(1, v)))
              }}
            />
            <button onClick={() => setCount((c) => Math.min(60, c + 1))}>+</button>
          </div>
        </div>

        <div className="field">
          <label>
            Số chuỗi (string): <span className="kw-value">{nStrings}</span>
          </label>
          <div className="options">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className={`opt ${nStrings === n ? 'active' : ''}`}
                onClick={() => setNStrings(n)}
              >
                {n} chuỗi
              </div>
            ))}
          </div>
        </div>

        <div className="field">
          <label>Loại hệ thống</label>
          <div className="options">
            {Object.entries(SYSTEM_TYPES).map(([key, val]) => (
              <div
                key={key}
                className={`opt ${systemKey === key ? 'active' : ''}`}
                onClick={() => setSystemKey(key)}
              >
                {val.label}
              </div>
            ))}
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

        <div className="summary">
          Số tấm pin (~{PANEL.powerKw * 1000}Wp/tấm): <b>{count} tấm</b>
          <br />
          Bố trí: <b>{fit.usedStrings} chuỗi</b> ({fit.sizes.join(' + ')} tấm)
          <br />
          {fit.usedFaces > 1 && (
            <>
              Trải trên <b>{fit.usedFaces} mặt mái</b>
              <br />
            </>
          )}
          Hệ thống: <b>{SYSTEM_TYPES[systemKey].label}</b>
          <br />
          Loại mái: <b>{roof.label}</b>
          <br />
          Cách lắp: <b>{MOUNT_TYPES[mountKey].label}</b>
          {fit.placed < count && (
            <>
              <br />
              <span style={{ color: '#c0392b' }}>
                ⚠ Mái chỉ đủ chỗ cho {fit.placed}/{count} tấm. Cân nhắc giảm
                số tấm, tăng số chuỗi hoặc đổi cách lắp.
              </span>
            </>
          )}
        </div>

        <div className="field" style={{ marginTop: 18 }}>
          <label>Chỉnh vị trí tấm pin</label>
          <div className="options">
            <div
              className={`opt ${editMode ? 'active' : ''}`}
              onClick={() => setEditMode((v) => !v)}
            >
              {editMode ? '✏️ Đang chỉnh' : 'Bật chỉnh tay'}
            </div>
            <div className="opt" onClick={() => setResetKey((k) => k + 1)}>
              ↺ Sắp xếp lại
            </div>
          </div>
        </div>

        <button className="save-btn" onClick={saveImage}>
          📷 Lưu ảnh mô phỏng
        </button>

        <a className="back-link" href="/">← Về demo chính</a>
      </div>
    </div>
  )
}
