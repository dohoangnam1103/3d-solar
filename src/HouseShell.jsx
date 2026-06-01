import React, { useMemo } from 'react'
import * as THREE from 'three'
import { FRAME_HEIGHT, HOUSE, TILT_ANGLE } from './config.js'
import SteelFrame, { SurfaceSteelFrame } from './SteelFrame.jsx'
import {
  adjustedFrameHeightForClearance,
  frameTiltRotation,
} from './frameGeometry.js'
import { metalRoofMaps, tileRoofMaps, wallTexture } from './textures.js'

function toWorldPoint(position, rotation, point) {
  const v = new THREE.Vector3(...point).applyEuler(new THREE.Euler(...rotation))
  return [v.x + position[0], v.y + position[1], v.z + position[2]]
}

function frameBaseSamples(face) {
  const halfW = face.areaW / 2
  const halfH = face.areaH / 2
  return [
    [-halfW, 0.06, -halfH],
    [halfW, 0.06, -halfH],
    [-halfW, 0.06, halfH],
    [halfW, 0.06, halfH],
    [0, 0.06, -halfH],
    [0, 0.06, halfH],
  ].map((point) => toWorldPoint(face.position, face.rotation, point))
}

// Mesh đa giác phẳng từ danh sách điểm 3D, có tính UV theo mét.
export function RoofPolygon({ points, color, metalness, roughness, map, normalMap }) {
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    const vp = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
    const e1 = new THREE.Vector3().subVectors(vp[1], vp[0]).normalize()
    const tmp = new THREE.Vector3().subVectors(vp[2], vp[0])
    const normal = new THREE.Vector3().crossVectors(e1, tmp).normalize()
    const e2 = new THREE.Vector3().crossVectors(normal, e1).normalize()
    const uv2 = vp.map((v) => {
      const d = new THREE.Vector3().subVectors(v, vp[0])
      return [d.dot(e1), d.dot(e2)]
    })
    const verts = []
    const uvs = []
    for (let i = 1; i < vp.length - 1; i++) {
      verts.push(vp[0].x, vp[0].y, vp[0].z)
      verts.push(vp[i].x, vp[i].y, vp[i].z)
      verts.push(vp[i + 1].x, vp[i + 1].y, vp[i + 1].z)
      uvs.push(uv2[0][0], uv2[0][1])
      uvs.push(uv2[i][0], uv2[i][1])
      uvs.push(uv2[i + 1][0], uv2[i + 1][1])
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    geo.computeVertexNormals()
    return geo
  }, [points])

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial
        color={color}
        metalness={metalness}
        roughness={roughness}
        map={map || null}
        normalMap={normalMap || null}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

function Window({ position }) {
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[0.06, 1.3, 1.1]} />
        <meshStandardMaterial color="#3a4654" roughness={0.7} />
      </mesh>
      <mesh position={[0.04, 0, 0]}>
        <boxGeometry args={[0.02, 1.1, 0.9]} />
        <meshStandardMaterial color="#bcd6e8" metalness={0.4} roughness={0.1} envMapIntensity={1.2} />
      </mesh>
    </group>
  )
}

function Walls({ texture, dims }) {
  const { width, depth, wallHeight } = dims
  const x = width / 2 + 0.001
  return (
    <group>
      <mesh position={[0, wallHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, wallHeight, depth]} />
        <meshStandardMaterial map={texture} roughness={0.92} />
      </mesh>
      <Window position={[x, wallHeight * 0.72, -2.5]} />
      <Window position={[x, wallHeight * 0.72, 2.5]} />
      <Window position={[x, wallHeight * 0.3, 2.5]} />
      <mesh position={[x, 1.1, -2.5]}>
        <boxGeometry args={[0.08, 2.2, 1.2]} />
        <meshStandardMaterial color="#5a3a22" roughness={0.6} />
      </mesh>
    </group>
  )
}

export function Equipment({ hasBattery, dims }) {
  const { width, wallHeight } = dims
  const x = -width / 2 - 0.05
  return (
    <group>
      <mesh position={[x, wallHeight * 0.45, 2]} castShadow>
        <boxGeometry args={[0.16, 0.7, 0.5]} />
        <meshStandardMaterial color="#3a4250" metalness={0.4} roughness={0.5} />
      </mesh>
      {hasBattery && (
        <mesh position={[x, wallHeight * 0.3, 3]} castShadow>
          <boxGeometry args={[0.24, 1.1, 0.6]} />
          <meshStandardMaterial color="#1473e6" metalness={0.3} roughness={0.5} />
        </mesh>
      )}
    </group>
  )
}

// Tính hình học mái + danh sách MẶT lắp pin theo loại mái.
// dims: { width, depth, wallHeight, roofHeight } — mặc định lấy từ HOUSE.
export function useHouseGeometry(
  roofShape,
  dims = HOUSE,
  mountKey = 'flush',
  frameHeight = FRAME_HEIGHT.default,
  frameTiltDirection = 'roof',
) {
  const { width, depth, wallHeight, roofHeight } = dims
  const yTop = wallHeight
  const yRidge = wallHeight + roofHeight

  return useMemo(() => {
    const meshes = []
    const faceList = []
    let frameInfo = []
    const frameTilt = (TILT_ANGLE * Math.PI) / 180

    if (roofShape === 'mono') {
      const theta = Math.atan2(roofHeight, depth)
      const slopeLen = Math.hypot(depth, roofHeight)
      meshes.push({
        key: 'slope',
        points: [
          [-width / 2, yTop, depth / 2],
          [width / 2, yTop, depth / 2],
          [width / 2, yRidge, -depth / 2],
          [-width / 2, yRidge, -depth / 2],
        ],
      })
      meshes.push({
        key: 'sideL',
        points: [
          [-width / 2, yTop, depth / 2],
          [-width / 2, yTop, -depth / 2],
          [-width / 2, yRidge, -depth / 2],
        ],
        wall: true,
      })
      meshes.push({
        key: 'sideR',
        points: [
          [width / 2, yTop, depth / 2],
          [width / 2, yRidge, -depth / 2],
          [width / 2, yTop, -depth / 2],
        ],
        wall: true,
      })
      meshes.push({
        key: 'backFill',
        points: [
          [-width / 2, yTop, -depth / 2],
          [width / 2, yTop, -depth / 2],
          [width / 2, yRidge, -depth / 2],
          [-width / 2, yRidge, -depth / 2],
        ],
        wall: true,
      })
      faceList.push({
        position: [0, yTop + roofHeight / 2, 0],
        rotation: [theta, 0, 0],
        areaW: width - 1.2,
        areaH: slopeLen - 1.6,
      })
    } else if (roofShape === 'gable') {
      const theta = Math.atan2(roofHeight, depth / 2)
      const slopeLen = Math.hypot(depth / 2, roofHeight)
      meshes.push({
        key: 'front',
        points: [
          [-width / 2, yTop, depth / 2],
          [width / 2, yTop, depth / 2],
          [width / 2, yRidge, 0],
          [-width / 2, yRidge, 0],
        ],
      })
      meshes.push({
        key: 'back',
        points: [
          [-width / 2, yTop, -depth / 2],
          [-width / 2, yRidge, 0],
          [width / 2, yRidge, 0],
          [width / 2, yTop, -depth / 2],
        ],
      })
      meshes.push({
        key: 'gableL',
        points: [
          [-width / 2, yTop, depth / 2],
          [-width / 2, yRidge, 0],
          [-width / 2, yTop, -depth / 2],
        ],
        wall: true,
      })
      meshes.push({
        key: 'gableR',
        points: [
          [width / 2, yTop, depth / 2],
          [width / 2, yTop, -depth / 2],
          [width / 2, yRidge, 0],
        ],
        wall: true,
      })
      faceList.push({
        position: [0, yTop + roofHeight / 2, depth / 4],
        rotation: [theta, 0, 0],
        areaW: width - 1.2,
        areaH: slopeLen - 1.2,
      })
      faceList.push({
        position: [0, yTop + roofHeight / 2, -depth / 4],
        rotation: [-theta, 0, 0],
        areaW: width - 1.2,
        areaH: slopeLen - 1.2,
      })
    } else if (roofShape === 'hip') {
      const ridgeLen = width * 0.4
      const theta = Math.atan2(roofHeight, depth / 2)
      const slopeLen = Math.hypot(depth / 2, roofHeight)
      meshes.push({
        key: 'front',
        points: [
          [-width / 2, yTop, depth / 2],
          [width / 2, yTop, depth / 2],
          [ridgeLen / 2, yRidge, 0],
          [-ridgeLen / 2, yRidge, 0],
        ],
      })
      meshes.push({
        key: 'back',
        points: [
          [-width / 2, yTop, -depth / 2],
          [-ridgeLen / 2, yRidge, 0],
          [ridgeLen / 2, yRidge, 0],
          [width / 2, yTop, -depth / 2],
        ],
      })
      meshes.push({
        key: 'left',
        points: [
          [-width / 2, yTop, depth / 2],
          [-ridgeLen / 2, yRidge, 0],
          [-width / 2, yTop, -depth / 2],
        ],
      })
      meshes.push({
        key: 'right',
        points: [
          [width / 2, yTop, depth / 2],
          [width / 2, yTop, -depth / 2],
          [ridgeLen / 2, yRidge, 0],
        ],
      })
      faceList.push({
        position: [0, yTop + roofHeight / 2, depth / 4],
        rotation: [theta, 0, 0],
        areaW: width - 2.4,
        areaH: slopeLen - 1.2,
      })
      faceList.push({
        position: [0, yTop + roofHeight / 2, -depth / 4],
        rotation: [-theta, 0, 0],
        areaW: width - 2.4,
        areaH: slopeLen - 1.2,
      })
    } else {
      meshes.push({
        key: 'deck',
        points: [
          [-width / 2, yTop, depth / 2],
          [width / 2, yTop, depth / 2],
          [width / 2, yTop, -depth / 2],
          [-width / 2, yTop, -depth / 2],
        ],
      })
      const areaW = width - 1.2
      const areaH = depth - 1.2
      if (mountKey === 'frame') {
        const direction = frameTiltDirection === 'roof' ? 'south' : frameTiltDirection
        faceList.push({
          position: [0, yTop + frameHeight, 0],
          rotation: frameTiltRotation(direction, frameTilt),
          areaW,
          areaH,
        })
        frameInfo = [{
          mode: 'surface',
          position: [0, yTop, 0],
          rotation: [0, 0, 0],
          areaW,
          areaH,
          railOffset: frameHeight,
          topCenter: [0, yTop, 0],
          topTilt: frameTilt,
          tiltDirection: direction,
        }]
      } else {
        faceList.push({ position: [0, yTop + 0.03, 0], rotation: [0, 0, 0], areaW, areaH })
      }
    }

    if (mountKey === 'frame' && roofShape !== 'flat') {
      frameInfo = faceList.map((face) => {
        const railOffset = frameTiltDirection === 'roof'
          ? frameHeight
          : adjustedFrameHeightForClearance({
            requestedHeight: frameHeight,
            bases: frameBaseSamples(face),
            center: face.position,
            tilt: frameTilt,
            direction: frameTiltDirection,
            clearance: 0.2,
          })

        return {
          mode: 'surface',
          position: face.position,
          rotation: face.rotation,
          areaW: face.areaW,
          areaH: face.areaH,
          railOffset,
          topCenter: face.position,
          topTilt: frameTilt,
          tiltDirection: frameTiltDirection,
        }
      })
      faceList.forEach((face) => {
        const frame = frameInfo[faceList.indexOf(face)]
        face.position = [face.position[0], face.position[1] + frame.railOffset, face.position[2]]
        if (frameTiltDirection !== 'roof') {
          face.rotation = frameTiltRotation(frameTiltDirection, frameTilt)
        }
      })
    }

    return { roofMeshes: meshes, faces: faceList, frames: frameInfo, yTop }
  }, [
    roofShape,
    mountKey,
    frameHeight,
    frameTiltDirection,
    width,
    depth,
    roofHeight,
    yTop,
    yRidge,
  ])
}

// Vỏ nhà: tường + mái + lan can + giàn khung sắt (không gồm tấm pin).
export default function HouseShell({
  roof,
  geometry,
  dims = HOUSE,
  hasBattery = false,
  showEquipment = true,
}) {
  const { width, depth } = dims
  const { roofMeshes, frames = [], yTop } = geometry
  const wallTex = useMemo(() => wallTexture(), [])
  const roofMaps = useMemo(() => {
    if (roof.texture === 'metal') return metalRoofMaps()
    if (roof.texture === 'tile') return tileRoofMaps()
    return null
  }, [roof.texture])

  return (
    <group>
      <Walls texture={wallTex} dims={dims} />
      {roofMeshes.map((m) => (
        <RoofPolygon
          key={m.key}
          points={m.points}
          color={m.wall ? '#ded8cc' : roof.color}
          metalness={m.wall ? 0.05 : roof.metalness}
          roughness={m.wall ? 0.9 : roof.roughness}
          map={m.wall ? null : roofMaps?.color}
          normalMap={m.wall ? null : roofMaps?.normal}
        />
      ))}

      {roof.shape === 'flat' && (
        <group>
          {[
            [0, depth / 2 - 0.05],
            [0, -depth / 2 + 0.05],
          ].map((p, i) => (
            <mesh key={i} position={[0, yTop + 0.45, p[1]]}>
              <boxGeometry args={[width, 0.9, 0.1]} />
              <meshStandardMaterial color="#dcdcdc" roughness={0.8} />
            </mesh>
          ))}
        </group>
      )}

      {frames.map((frame, i) =>
        frame.mode === 'flatTilt' ? (
          <SteelFrame
            key={`frame-${i}`}
            areaW={frame.areaW}
            areaH={frame.areaH}
            tilt={frame.tilt}
            centerY={frame.centerY}
            deckY={yTop}
          />
        ) : (
          <SurfaceSteelFrame
            key={`frame-${i}`}
            areaW={frame.areaW}
            areaH={frame.areaH}
            railOffset={frame.railOffset}
            position={frame.position}
            rotation={frame.rotation}
            topCenter={frame.topCenter}
            topTilt={frame.topTilt}
            tiltDirection={frame.tiltDirection}
          />
        ),
      )}

      {showEquipment && <Equipment hasBattery={hasBattery} dims={dims} />}
    </group>
  )
}
