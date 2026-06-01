import React, { useMemo } from 'react'
import { assignStrings } from './layout.js'
import SolarArray from './SolarArray.jsx'
import HouseShell, { useHouseGeometry } from './HouseShell.jsx'

// Demo 1: nhà + mái + pin bố trí tự động theo số tấm & số chuỗi.
export default function House({
  roof,
  mountKey,
  count,
  nStrings,
  hasBattery,
  editable,
  resetKey,
}) {
  const geometry = useHouseGeometry(roof.shape, undefined, mountKey)
  const { faces } = geometry

  const assign = useMemo(
    () => assignStrings(count, nStrings, faces.length),
    [count, nStrings, faces.length],
  )

  return (
    <group>
      <HouseShell roof={roof} geometry={geometry} hasBattery={hasBattery} />

      {faces.map((face, fi) =>
        assign.faceSizes[fi] && assign.faceSizes[fi].length > 0 ? (
          <SolarArray
            key={fi}
            sizes={assign.faceSizes[fi]}
            areaW={face.areaW}
            areaH={face.areaH}
            position={face.position}
            rotation={face.rotation}
            editable={editable}
            resetKey={resetKey}
          />
        ) : null,
      )}
    </group>
  )
}
