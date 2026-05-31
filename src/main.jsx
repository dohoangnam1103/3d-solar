import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import Demo2 from './Demo2.jsx'
import './styles.css'

// Routing tối giản theo đường dẫn (không cần thư viện router).
// '/' -> Demo2 (mặc định), '/demo1' -> App cũ.
const path = window.location.pathname.replace(/\/+$/, '')
const Page = path === '/demo1' ? App : Demo2

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Page />
  </React.StrictMode>,
)
