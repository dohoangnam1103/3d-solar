// Thông số kỹ thuật dùng chung cho toàn bộ mô phỏng.
// Đơn vị: mét (m) cho kích thước, kW cho công suất.

// Thông số 1 tấm pin mặt trời điển hình (~580Wp).
export const PANEL = {
  width: 1.13, // bề ngang tấm pin
  height: 2.28, // chiều dài tấm pin
  thickness: 0.04,
  powerKw: 0.58, // công suất mỗi tấm (kW)
  gap: 0.03, // khe hở giữa các tấm
}

// Kích thước mẫu nhà chung chung (footprint).
export const HOUSE = {
  width: 9, // chiều ngang nhà (trục X)
  depth: 11, // chiều sâu nhà (trục Z)
  wallHeight: 6, // chiều cao tường (2 tầng)
  roofHeight: 2.4, // chiều cao phần mái dốc
}

// Các loại mái hỗ trợ.
export const ROOF_TYPES = {
  ton: {
    label: 'Mái tôn',
    color: '#9aa6b2',
    metalness: 0.55,
    roughness: 0.45,
    shape: 'mono', // mái dốc 1 phía (lệch), từ sau ra trước nhà
    mount: 'flush', // áp mái
    texture: 'metal',
  },
  ngoi: {
    label: 'Mái ngói',
    color: '#9e4a3c',
    metalness: 0.05,
    roughness: 0.85,
    shape: 'gable',
    mount: 'flush',
    texture: 'tile',
  },
  nhat: {
    label: 'Mái Nhật',
    color: '#6c7a6a',
    metalness: 0.1,
    roughness: 0.8,
    shape: 'hip', // mái dốc 4 phía
    mount: 'flush',
    texture: 'tile',
  },
  khung: {
    label: 'Khung sắt tầng thượng',
    color: '#d9d4c5',
    metalness: 0.1,
    roughness: 0.9,
    shape: 'flat', // sân thượng phẳng
    mount: 'tilt', // pin đặt nghiêng trên khung sắt
    texture: null,
  },
}

// Hệ thống: hybrid hay bám tải.
export const SYSTEM_TYPES = {
  bamtai: {
    label: 'Bám tải (hòa lưới)',
    hasBattery: false,
  },
  hybrid: {
    label: 'Hybrid (có lưu trữ)',
    hasBattery: true,
  },
}

export const TILT_ANGLE = 11 // độ nghiêng khung sắt (độ) trên mái phẳng
