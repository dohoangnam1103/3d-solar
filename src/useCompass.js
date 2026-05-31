import { useState, useEffect, useRef, useCallback } from 'react'

// Hook xử lý cảm biến la bàn (DeviceOrientation).
//  - supported: thiết bị có vẻ hỗ trợ (mobile/tablet có cảm biến)
//  - active: đang nhận dữ liệu hướng
//  - heading: góc la bàn (độ, 0 = Bắc, tăng theo chiều kim đồng hồ)
//  - error: thông báo lỗi nếu có
//  - request(): xin quyền & bắt đầu lắng nghe (gọi trong sự kiện click)
export default function useCompass() {
  const [supported, setSupported] = useState(false)
  const [active, setActive] = useState(false)
  const [heading, setHeading] = useState(0)
  const [error, setError] = useState(null)
  const lastRef = useRef(0)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const hasOrientation = 'DeviceOrientationEvent' in window
    // chỉ coi là "có cảm biến" khi là thiết bị cảm ứng (loại bớt desktop)
    const isTouch =
      'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0
    setSupported(hasOrientation && isTouch)
  }, [])

  const onOrientation = useCallback((e) => {
    let h = null
    // iOS: webkitCompassHeading (đã là hướng la bàn thực, CW từ Bắc)
    if (typeof e.webkitCompassHeading === 'number') {
      h = e.webkitCompassHeading
    } else if (e.absolute && typeof e.alpha === 'number') {
      // Android (absolute): alpha quay ngược chiều kim đồng hồ
      h = 360 - e.alpha
    } else if (typeof e.alpha === 'number') {
      h = 360 - e.alpha
    }
    if (h == null || Number.isNaN(h)) return
    h = (h + 360) % 360
    // chỉ cập nhật khi đổi đáng kể để giảm re-render
    if (Math.abs(h - lastRef.current) < 1) return
    lastRef.current = h
    setActive(true)
    setHeading(h)
  }, [])

  const start = useCallback(() => {
    const evtName =
      'ondeviceorientationabsolute' in window
        ? 'deviceorientationabsolute'
        : 'deviceorientation'
    window.addEventListener(evtName, onOrientation, true)
  }, [onOrientation])

  const request = useCallback(async () => {
    setError(null)
    try {
      const Ev = window.DeviceOrientationEvent
      if (Ev && typeof Ev.requestPermission === 'function') {
        // iOS 13+: phải gọi trong cử chỉ người dùng
        const res = await Ev.requestPermission()
        if (res !== 'granted') {
          setError('Bạn đã từ chối quyền truy cập cảm biến la bàn.')
          return
        }
      }
      start()
      // nếu sau 2s không có dữ liệu -> báo không khả dụng
      setTimeout(() => {
        if (lastRef.current === 0 && !activeRef.current) {
          setError('Không nhận được dữ liệu la bàn từ thiết bị.')
        }
      }, 2000)
    } catch (err) {
      setError('Thiết bị không hỗ trợ cảm biến la bàn.')
      console.warn('compass error', err)
    }
  }, [start])

  // ref để dùng trong setTimeout mà không cần thêm dependency
  const activeRef = useRef(false)
  useEffect(() => {
    activeRef.current = active
  }, [active])

  useEffect(() => {
    return () => {
      window.removeEventListener('deviceorientationabsolute', onOrientation, true)
      window.removeEventListener('deviceorientation', onOrientation, true)
    }
  }, [onOrientation])

  return { supported, active, heading, error, request }
}
