import React, { useMemo, useRef, useState, useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { PANEL } from './config.js'
import { layoutGivenStrings } from './layout.js'
import { solarTexture } from './textures.js'

const PANEL_Y = PANEL.thickness / 2 + 0.06

// Một tấm pin đơn: khung nhôm sáng + mặt kính cell pin có texture.
function Panel({ texture, highlight }) {
  const { width, height, thickness } = PANEL
  const frame = 0.04

  return (
    <group>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width, thickness, height]} />
        <meshStandardMaterial
          color={highlight ? '#2f6fd0' : '#c7ccd2'}
          metalness={0.9}
          roughness={0.35}
          emissive={highlight ? '#1473e6' : '#000000'}
          emissiveIntensity={highlight ? 0.4 : 0}
        />
      </mesh>
      <mesh
        position={[0, thickness / 2 + 0.003, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[width - frame, height - frame]} />
        <meshStandardMaterial
          map={texture}
          metalness={0.5}
          roughness={0.22}
          envMapIntensity={1.1}
        />
      </mesh>
    </group>
  )
}

// Lưới tấm pin đặt trên một MẶT mái, theo danh sách chuỗi `sizes` cho sẵn.
// editable=true cho phép kéo thả từng tấm trên mặt phẳng mái.
export default function SolarArray({
  sizes,
  areaW,
  areaH,
  position,
  rotation,
  editable = false,
  resetKey = 0,
}) {
  const texture = useMemo(() => solarTexture(), [])
  const groupRef = useRef()

  const base = useMemo(
    () => layoutGivenStrings(sizes, areaW, areaH).positions,
    [sizes, areaW, areaH],
  )

  // Vị trí do người dùng kéo (ghi đè vị trí mặc định), keyed theo index.
  const [custom, setCustom] = useState({})
  // Reset khi cấu hình đổi hoặc khi bấm nút reset.
  useEffect(() => {
    setCustom({})
  }, [sizes, areaW, areaH, resetKey])

  const [hover, setHover] = useState(null)

  const plane = useRef(new THREE.Plane())
  const drag = useRef(null) // { i, dx, dz }

  // Tính mặt phẳng kéo trong không gian thế giới từ hướng của giàn pin.
  const buildPlane = () => {
    const g = groupRef.current
    const q = g.getWorldQuaternion(new THREE.Quaternion())
    const normal = new THREE.Vector3(0, 1, 0).applyQuaternion(q)
    const point = g.localToWorld(new THREE.Vector3(0, PANEL_Y, 0))
    plane.current.setFromNormalAndCoplanarPoint(normal, point)
  }

  const hitLocal = (ray) => {
    const hit = new THREE.Vector3()
    if (!ray.intersectPlane(plane.current, hit)) return null
    return groupRef.current.worldToLocal(hit.clone())
  }

  const onDown = (i) => (e) => {
    if (!editable) return
    e.stopPropagation()
    e.target.setPointerCapture?.(e.pointerId)
    buildPlane()
    const local = hitLocal(e.ray)
    const cur = custom[i] ?? base[i]
    if (local) drag.current = { i, dx: local.x - cur[0], dz: local.z - cur[1] }
    else drag.current = { i, dx: 0, dz: 0 }
  }

  const onMove = (e) => {
    if (!drag.current) return
    e.stopPropagation()
    const local = hitLocal(e.ray)
    if (!local) return
    const { i, dx, dz } = drag.current
    setCustom((c) => ({ ...c, [i]: [local.x - dx, local.z - dz] }))
  }

  const onUp = (e) => {
    if (!drag.current) return
    e.stopPropagation()
    e.target.releasePointerCapture?.(e.pointerId)
    drag.current = null
  }

  const positions = base.map((p, i) => custom[i] ?? p)

  return (
    <group ref={groupRef} position={position} rotation={rotation}>
      {positions.map((p, i) => (
        <group
          key={i}
          position={[p[0], PANEL_Y, p[1]]}
          onPointerDown={onDown(i)}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerOver={(e) => {
            if (!editable) return
            e.stopPropagation()
            setHover(i)
            document.body.style.cursor = 'grab'
          }}
          onPointerOut={() => {
            if (!editable) return
            setHover(null)
            document.body.style.cursor = 'auto'
          }}
        >
          <Panel texture={texture} highlight={editable && hover === i} />
        </group>
      ))}
    </group>
  )
}
