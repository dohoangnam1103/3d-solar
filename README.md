# 3d-solar

Mô phỏng 3D hệ điện mặt trời trên nền web — giúp khách hàng hình dung hệ khung và tấm pin trên mái nhà trước khi lắp đặt.

## Tính năng

- Dựng mô hình 3D ngôi nhà với nhiều kiểu mái: mái tôn (dốc 1 phía), mái ngói, mái Nhật, mái bằng, mái chữ L/L ngược và mái chữ T.
- Chọn cách lắp áp mái hoặc lắp thêm khung sắt đỡ tấm pin.
- Sinh lưới tấm pin theo công suất (kW) và số chuỗi (string), tự bố trí trên các mặt mái.
- Vật liệu chân thực (tôn sóng, ngói, kính pin) bằng texture sinh trong code, chạy offline.
- Xoay/zoom bằng chuột và cảm ứng.

### Demo 2 (`/demo2`)
- Nhập kích thước nhà, kích thước tấm pin.
- Thêm nhiều chuỗi pin độc lập, kéo-thả từng chuỗi trên mái, xoay/đổi hướng dọc-ngang.
- Tự chuyển mái khi kéo chuỗi qua nóc.
- La bàn theo cảm biến thiết bị (cần HTTPS), xoay nhà theo hướng thực tế.
- Giao diện mobile: 3D full màn hình + form cài đặt dạng bottom sheet.

## Công nghệ

- React + Vite
- Three.js qua React Three Fiber + drei

## Phát triển

```bash
npm install
npm run dev      # chạy dev server (http://localhost:5173)
npm run build    # build production vào dist/
npm run preview  # xem thử bản build
```
