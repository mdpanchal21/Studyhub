import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { SocketProvider } from './context/SocketContext'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <App />
          <Toaster
            position="top-right"
            gutter={8}
            containerStyle={{ zIndex: 9999 }}
            toastOptions={{
              style: {
                background: '#FFFFFF',
                color: '#0D0E0B',
                border: '1px solid rgba(13,14,11,0.12)',
                boxShadow: '0 1px 2px rgba(13,14,11,0.06), 0 8px 24px rgba(13,14,11,0.06)',
                borderRadius: '4px',
                fontFamily: '"DM Sans", ui-sans-serif, system-ui, sans-serif',
                fontSize: '14px',
                fontWeight: 500,
              },
              success: {
                iconTheme: { primary: '#427558', secondary: '#FFFFFF' },
                style: { border: '1px solid rgba(66,117,88,0.4)' },
              },
              error: {
                iconTheme: { primary: '#B32925', secondary: '#FFFFFF' },
                style: { border: '1px solid rgba(179,41,37,0.4)' },
              },
            }}
          />
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
)
