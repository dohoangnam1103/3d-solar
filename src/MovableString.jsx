import React, { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { PANEL } from './config.js'
import { layoutBlock } from './layout.js'
import { solarTexture } from './textures.js'

// Một tấm pin (khung nhôm + mặt kính cell).
function Panel({ texture, w, h, thickness, highlight }) {
  return (
    <group>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, thickness, h]} />
        <meshStandardMaterial
          color={highlight ? '#2f6fd0' : '#c7ccd2'}
          metalness={0.9}
          roughness={0.35}
          emissive={highlight ? '#1473e6' : '#000000'}
          emissiveIntensity={highlight ? 0.35 : 0}
        />
      </mesh>
      <mesh position={[0, thickness / 2 + 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w - 0.04, h - 0.04]} />
        <meshStandardMaterial map={texture} metalness={0.5} roughness={0.22} envMapIntensity={1.1} />
      </mesh>
    </group>
  )
}

// Một CHUỖI N tấm pin di chuyển nguyên khối trên mặt mái.
//  - face: { position, rotation, areaW, areaH } của mặt mái
//  - offset: [u, v] dịch chuyển trong mặt phẳng mái (mét)
//  - spin: góc xoay quanh trục vuông góc mặt mái (radian)
//  - orientation: 'portrait' | 'landscape'
//  - count: số tấm
//  - panel: { width, height, thickness, gap } kích thước tấm pin
//  - onDragOffset(uv): callback khi kéo, trả về offset mới (đã clamp)
export default function MovableString({
  face,
  count,
  offset,
  spin,
  orientation,
  panel = PANEL,
  faceIndex = 0,
  selected,
  onSelect,
  onDragOffset,
  onGrab,
  onRelease,
}) {
  const texture = useMemo(() => solarTexture(), [])
  const planeRef = useRef(new THREE.Plane())
  const drag = useRef(null)
  const faceGroupRef = useRef()

  const lift = panel.thickness / 2 + 0.06

  const block = useMemo(
    () => layoutBlock(count, orientation, panel),
    [count, orientation, panel],
  )

  // mặt phẳng kéo theo hướng mặt mái
  const buildPlane = () => {
    const g = faceGroupRef.current
    const q = g.getWorldQuaternion(new THREE.Quaternion())
    const normal = new THREE.Vector3(0, 1, 0).applyQuaternion(q)
    const point = g.getWorldPosition(new THREE.Vector3())
    planeRef.current.setFromNormalAndCoplanarPoint(normal, point)
  }

  // giao điểm tia chuột với mặt phẳng, đổi sang toạ độ cục bộ (u, v) của face
  const hitUV = (ray) => {
    const hit = new THREE.Vector3()
    if (!ray.intersectPlane(planeRef.current, hit)) return null
    const local = faceGroupRef.current.worldToLocal(hit.clone())
    return [local.x, local.z]
  }

  const onDown = (e) => {
    e.stopPropagation()
    onSelect?.()
    onGrab?.() // khóa orbit controls trong lúc kéo
    e.target.setPointerCapture?.(e.pointerId)
    buildPlane()
    const uv = hitUV(e.ray)
    drag.current = uv
      ? { du: uv[0] - offset[0], dv: uv[1] - offset[1], fi: faceIndex }
      : { du: 0, dv: 0, fi: faceIndex }
  }

  const onMove = (e) => {
    if (!drag.current) return
    e.stopPropagation()
    // dựng lại mặt phẳng theo mặt mái HIỆN TẠI (mặt có thể đã đổi giữa chừng)
    buildPlane()
    const uv = hitUV(e.ray)
    if (!uv) return
    // nếu mặt mái vừa đổi (kéo qua nóc): tính lại điểm cầm để không bị nhảy
    if (drag.current.fi !== faceIndex) {
      drag.current.du = uv[0] - offset[0]
      drag.current.dv = uv[1] - offset[1]
      drag.current.fi = faceIndex
      return
    }
    onDragOffset?.([uv[0] - drag.current.du, uv[1] - drag.current.dv])
  }

  const onUp = (e) => {
    if (!drag.current) return
    e.stopPropagation()
    e.target.releasePointerCapture?.(e.pointerId)
    drag.current = null
    onRelease?.() // mở lại orbit controls
  }

  return (
    // group đặt tại tâm mặt mái, theo đúng hướng dốc
    <group ref={faceGroupRef} position={face.position} rotation={face.rotation}>
      {/* cụm pin: dịch theo offset, nâng khỏi mái, xoay quanh trục đứng cục bộ */}
      <group
        position={[offset[0], lift, offset[1]]}
        rotation={[0, spin, 0]}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerOver={(e) => {
          e.stopPropagation()
          document.body.style.cursor = 'grab'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto'
        }}
      >
        {block.positions.map((p, i) => (
          <group key={i} position={[p[0], 0, p[1]]}>
            <Panel
              texture={texture}
              w={block.panelW}
              h={block.panelH}
              thickness={panel.thickness}
              highlight={selected}
            />
          </group>
        ))}
      </group>
    </group>
  )
}
