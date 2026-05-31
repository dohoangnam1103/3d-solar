import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import Demo2 from './Demo2.jsx'
import './styles.css'

// Routing tối giản theo đường dẫn (không cần thư viện router).
const path = window.location.pathname.replace(/\/+$/, '')
const Page = path === '/demo2' ? Demo2 : App

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Page />
  </React.StrictMode>,
)
