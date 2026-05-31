// Static file server tối giản (zero-dependency) phục vụ thư mục dist.
// Chạy ở 127.0.0.1:PORT để Cloudflare Tunnel trỏ vào, không expose trực tiếp.
const http = require('http')
const fs = require('fs')
const path = require('path')

const PORT = process.env.PORT || 8080
const HOST = process.env.HOST || '127.0.0.1'
const ROOT = path.join(__dirname, 'dist')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
}

const server = http.createServer((req, res) => {
  try {
    const urlPath = decodeURIComponent(req.url.split('?')[0])
    let filePath = path.join(ROOT, urlPath)

    // chặn path traversal
    if (!filePath.startsWith(ROOT)) {
      res.writeHead(403)
      return res.end('Forbidden')
    }

    // nếu là thư mục hoặc không tồn tại -> fallback index.html (SPA)
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(ROOT, 'index.html')
    }

    const ext = path.extname(filePath).toLowerCase()
    const type = MIME[ext] || 'application/octet-stream'

    // cache asset có hash lâu, index.html thì không cache
    const cache = ext === '.html'
      ? 'no-cache'
      : 'public, max-age=31536000, immutable'

    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': cache })
    fs.createReadStream(filePath).pipe(res)
  } catch (e) {
    res.writeHead(500)
    res.end('Server error')
  }
})

server.listen(PORT, HOST, () => {
  console.log(`solar3d static server on http://${HOST}:${PORT}`)
})
