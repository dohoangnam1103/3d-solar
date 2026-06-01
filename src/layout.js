import { PANEL, HOUSE } from './config.js'

// Tính số lượng tấm pin cần thiết từ công suất mong muốn (kW).
export function panelCountFromKw(kw) {
  return Math.max(1, Math.round(kw / PANEL.powerKw))
}

// Bố trí các tấm pin thành lưới (rows x cols) vừa với một vùng mái
// có kích thước areaW x areaH (mét). Trả về mảng vị trí cục bộ (x, y)
// trong mặt phẳng mái, cùng số tấm thực sự đặt được.
//
// Tấm pin đặt "dọc" (portrait): bề ngang = PANEL.width, cao = PANEL.height.
export function layoutPanels(count, areaW, areaH) {
  const stepX = PANEL.width + PANEL.gap
  const stepY = PANEL.height + PANEL.gap

  const maxCols = Math.max(1, Math.floor(areaW / stepX))
  const maxRows = Math.max(1, Math.floor(areaH / stepY))
  const capacity = maxCols * maxRows

  const placed = Math.min(count, capacity)

  // Số cột thực dùng: cố gắng lấp đầy theo hàng.
  const cols = Math.min(maxCols, placed)
  const rows = Math.ceil(placed / cols)

  const gridW = cols * stepX - PANEL.gap
  const gridH = rows * stepY - PANEL.gap

  const positions = []
  let remaining = placed
  for (let r = 0; r < rows; r++) {
    const inRow = Math.min(cols, remaining)
    // căn giữa hàng cuối nếu thiếu tấm
    const rowW = inRow * stepX - PANEL.gap
    for (let c = 0; c < inRow; c++) {
      const x = -rowW / 2 + stepX / 2 + c * stepX
      const y = -gridH / 2 + stepY / 2 + r * stepY
      positions.push([x, y])
    }
    remaining -= inRow
  }

  return { positions, placed, capacity, cols, rows, gridW, gridH }
}

// Chia tổng số tấm thành n chuỗi đều nhau nhất.
// VD: (9, 2) -> [5, 4];  (10, 3) -> [4, 3, 3]
export function distributeStrings(count, nStrings) {
  const sizes = []
  const base = Math.floor(count / nStrings)
  const rem = count % nStrings
  for (let i = 0; i < nStrings; i++) {
    sizes.push(base + (i < rem ? 1 : 0))
  }
  return sizes
}

// Bố trí pin theo CHUỖI (string) trên MỘT mặt mái.
//  - Nhận sẵn danh sách kích thước các chuỗi `sizes` (vd [5, 4]).
//  - Mỗi chuỗi là 1 KHỐI; nếu dài quá bề ngang mái thì tự xuống hàng,
//    các hàng trong cùng chuỗi nằm SÁT nhau.
//  - Các chuỗi khác nhau cách nhau 1 KHOẢNG HỞ để tách rời rõ ràng.
export function layoutGivenStrings(sizes, areaW, areaH) {
  const stepX = PANEL.width + PANEL.gap
  const stepY = PANEL.height + PANEL.gap
  const stringGap = PANEL.height * 0.5 // khoảng hở giữa 2 chuỗi

  const maxCols = Math.max(1, Math.floor(areaW / stepX)) // tấm tối đa mỗi hàng

  // mỗi chuỗi -> danh sách các hàng (mỗi hàng tối đa maxCols tấm)
  const blocks = sizes.map((size) => {
    const rows = []
    let remaining = size
    while (remaining > 0) {
      const n = Math.min(maxCols, remaining)
      rows.push(n)
      remaining -= n
    }
    return rows
  })

  // làm phẳng thành danh sách hàng, đánh dấu hàng đầu mỗi chuỗi (chèn khoảng hở)
  const rowDescs = []
  blocks.forEach((rows, si) => {
    rows.forEach((rowCount, ri) => {
      rowDescs.push({
        count: rowCount,
        gapBefore: ri === 0 && si > 0 ? stringGap : 0,
      })
    })
  })

  // chọn các hàng vừa với chiều cao mái (greedy), tính tâm Y theo chiều dọc
  const kept = []
  let runningCenter = 0
  for (let i = 0; i < rowDescs.length; i++) {
    const rd = rowDescs[i]
    const center =
      kept.length === 0 ? stepY / 2 : runningCenter + stepY + rd.gapBefore
    const spanFromTop = center + stepY / 2
    if (spanFromTop > areaH + 0.01 && kept.length > 0) break
    runningCenter = center
    kept.push({ ...rd, center })
  }

  const totalSpan = kept.length ? kept[kept.length - 1].center + stepY / 2 : 0
  const offset = -totalSpan / 2

  const positions = []
  let placed = 0
  for (const row of kept) {
    const rowW = row.count * stepX - PANEL.gap
    const y = offset + row.center
    for (let c = 0; c < row.count; c++) {
      const x = -rowW / 2 + stepX / 2 + c * stepX
      positions.push([x, y])
      placed++
    }
  }

  return { positions, placed, maxCols }
}

// Phân bổ các chuỗi ra các MẶT mái khả dụng.
//  - nFaces: số mặt dốc lắp được của mái (1 cho mái tôn/sân thượng, 2 cho ngói/Nhật)
//  - Nếu chỉ 1 chuỗi: dồn lên 1 mặt. Nhiều chuỗi: trải đều ra các mặt.
export function assignStrings(count, nStrings, nFaces) {
  const usedStrings = Math.max(1, Math.min(nStrings, count))
  const sizes = distributeStrings(count, usedStrings)
  const usedFaces = Math.max(1, Math.min(usedStrings, nFaces))
  const faceSizes = Array.from({ length: usedFaces }, () => [])
  sizes.forEach((s, i) => {
    faceSizes[i % usedFaces].push(s)
  })
  return { usedStrings, sizes, usedFaces, faceSizes }
}

// Bố trí pin theo chuỗi (giữ lại cho tương thích): chia đều rồi xếp trên 1 mặt.
export function layoutStrings(count, nStrings, areaW, areaH) {
  const usedStrings = Math.max(1, Math.min(nStrings, count))
  const sizes = distributeStrings(count, usedStrings)
  const res = layoutGivenStrings(sizes, areaW, areaH)
  return { ...res, sizes, usedStrings }
}
// Bố trí N tấm thành 1 KHỐI chuỗi (cho demo2), tự chọn số cột để khối cân đối,
// hoặc ép số cột theo `cols`. orientation: 'portrait' (dọc) | 'landscape' (ngang).
// panel: { width, height, gap } — mặc định lấy từ PANEL.
// Trả về vị trí cục bộ [x, y] của từng tấm, tâm khối tại gốc.
export function layoutBlock(n, orientation = 'portrait', panel = PANEL, cols = null) {
  const pw = orientation === 'portrait' ? panel.width : panel.height
  const ph = orientation === 'portrait' ? panel.height : panel.width
  const stepX = pw + panel.gap
  const stepY = ph + panel.gap

  // mặc định: cả chuỗi nằm trên 1 HÀNG thẳng (không tự bẻ xuống hàng).
  // truyền `cols` nếu muốn ép số cột cụ thể.
  const nCols = cols && cols > 0 ? Math.min(cols, n) : n
  const nRows = Math.ceil(n / nCols)
  const gridH = nRows * stepY - panel.gap

  const positions = []
  let remaining = n
  for (let r = 0; r < nRows; r++) {
    const inRow = Math.min(nCols, remaining)
    const rowW = inRow * stepX - panel.gap
    for (let c = 0; c < inRow; c++) {
      const x = -rowW / 2 + stepX / 2 + c * stepX
      const y = -gridH / 2 + stepY / 2 + r * stepY
      positions.push([x, y])
    }
    remaining -= inRow
  }
  return { positions, panelW: pw, panelH: ph, nCols, nRows }
}

// Số MẶT dốc lắp pin được của mỗi loại mái, kèm kích thước vùng đặt [areaW, areaH].
// Mái ngói/Nhật có 2 mặt dốc → 2 chuỗi sẽ chia ra 2 bên.
export function roofFaces(roofShape, dims = HOUSE) {
  const { width, depth, roofHeight } = dims
  if (roofShape === 'flat') {
    return [{ areaW: width - 1.2, areaH: depth - 1.2 }]
  }
  if (roofShape === 'mono') {
    const slope = Math.hypot(depth, roofHeight)
    return [{ areaW: width - 1.2, areaH: slope - 1.6 }]
  }
  if (roofShape === 'l' || roofShape === 'l-mirror' || roofShape === 't') {
    const mainDepth = dims.lMainDepth ?? depth * 0.55
    const wingWidth = dims.lWingWidth ?? width * 0.48
    const wingDepth = dims.lWingDepth ?? depth * 0.45
    const mainSlope = Math.hypot(mainDepth / 2, roofHeight)
    const sideSlope = Math.hypot(wingWidth / 2, roofHeight)
    return [
      { areaW: width - 1.2, areaH: mainSlope - 1.2 },
      { areaW: width - 1.2, areaH: mainSlope - 1.2 },
      { areaW: sideSlope - 1.2, areaH: wingDepth - 1.2 },
      { areaW: sideSlope - 1.2, areaH: wingDepth - 1.2 },
    ]
  }
  // gable & hip: 2 mặt dốc (trước & sau)
  const slope = Math.hypot(depth / 2, roofHeight)
  const w = roofShape === 'hip' ? width - 2.4 : width - 1.2
  return [
    { areaW: w, areaH: slope - 1.2 },
    { areaW: w, areaH: slope - 1.2 },
  ]
}

// Trả về [width, height] của vùng đặt (mét).
export function roofArea(roofShape) {
  const margin = 0.6 // chừa mép mái
  if (roofShape === 'flat') {
    // sân thượng: dùng gần hết footprint
    return [HOUSE.width - margin * 2, HOUSE.depth - margin * 2]
  }
  if (roofShape === 'mono') {
    // mái tôn dốc 1 phía: mặt dốc trải dài hết chiều sâu nhà
    const slope = Math.hypot(HOUSE.depth, HOUSE.roofHeight)
    return [HOUSE.width - margin * 2, slope - margin * 2]
  }
  if (roofShape === 'hip') {
    // mái Nhật dốc 4 phía: mặt dốc nhỏ hơn
    const slope = Math.hypot(HOUSE.depth / 2, HOUSE.roofHeight)
    return [HOUSE.width - margin * 2.5, slope - margin]
  }
  if (roofShape === 'l' || roofShape === 'l-mirror' || roofShape === 't') {
    const slope = Math.hypot(HOUSE.depth / 2, HOUSE.roofHeight)
    return [HOUSE.width - margin * 2, slope - margin]
  }
  // gable (ngói): 1 mặt dốc
  const slope = Math.hypot(HOUSE.depth / 2, HOUSE.roofHeight)
  return [HOUSE.width - margin * 2, slope - margin]
}
