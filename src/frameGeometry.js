export function worldVerticalPost(base, height) {
  return {
    a: base,
    b: [base[0], base[1] + height, base[2]],
  }
}

export function frameTiltRotation(direction, tilt) {
  if (typeof direction === 'number') {
    return [
      Math.cos(direction) * tilt,
      0,
      -Math.sin(direction) * tilt,
    ]
  }
  if (direction === 'north') return [-tilt, 0, 0]
  if (direction === 'east') return [0, 0, -tilt]
  if (direction === 'west') return [0, 0, tilt]
  return [tilt, 0, 0]
}

export function frameTiltVector(direction) {
  if (typeof direction === 'number') return [Math.sin(direction), 0, Math.cos(direction)]
  if (direction === 'north') return [0, 0, -1]
  if (direction === 'east') return [1, 0, 0]
  if (direction === 'west') return [-1, 0, 0]
  return [0, 0, 1]
}

const DIRECTION_ANGLES = {
  south: 0,
  east: Math.PI / 2,
  north: Math.PI,
  west: -Math.PI / 2,
}

function normalizedAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle))
}

export function directionAngle(direction) {
  if (typeof direction === 'number') return direction
  return DIRECTION_ANGLES[direction] ?? DIRECTION_ANGLES.south
}

export function localTiltDirectionForWorld(worldDirection, houseRotationDeg) {
  const localAngle = localTiltAngleForWorld(worldDirection, houseRotationDeg)
  const directions = [
    ['south', 0],
    ['east', Math.PI / 2],
    ['north', Math.PI],
    ['west', -Math.PI / 2],
  ]
  return directions.reduce((best, current) => {
    const [, angle] = current
    const diff = Math.abs(normalizedAngle(localAngle - angle))
    return diff < best.diff ? { key: current[0], diff } : best
  }, { key: 'south', diff: Infinity }).key
}

export function localTiltAngleForWorld(worldDirection, houseRotationDeg) {
  return normalizedAngle(directionAngle(worldDirection) - (houseRotationDeg * Math.PI) / 180)
}

export function effectiveFrameTiltDirection(worldDirection, houseRotationDeg) {
  return localTiltAngleForWorld(worldDirection, houseRotationDeg)
}

export function worldVerticalTop(base, { height, center, tilt, direction }) {
  const [dx, , dz] = frameTiltVector(direction)
  const alongTilt = (base[0] - center[0]) * dx + (base[2] - center[2]) * dz
  const extraY = -alongTilt * Math.tan(tilt)
  return [base[0], center[1] + height + extraY, base[2]]
}

export function adjustedFrameHeightForClearance({
  requestedHeight,
  bases,
  center,
  tilt,
  direction,
  clearance = 0.2,
}) {
  const requiredHeight = bases.reduce((height, base) => {
    const topAtRequested = worldVerticalTop(base, {
      height: requestedHeight,
      center,
      tilt,
      direction,
    })
    const deficit = base[1] + clearance - topAtRequested[1]
    return Math.max(height, requestedHeight + deficit)
  }, requestedHeight)

  return Math.round(requiredHeight * 1000) / 1000
}

export function maxFrameRailOffset(frames = []) {
  return frames.reduce((max, frame) => Math.max(max, frame.railOffset ?? 0), 0)
}
