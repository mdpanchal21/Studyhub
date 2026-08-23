import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { SocketProvider } from './context/SocketContext'
import { ThemeProvider } from './context/ThemeContext'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <SocketProvider>
            <App />
            <Toaster
              position="top-right"
              gutter={8}
              containerStyle={{ zIndex: 9999 }}
              toastOptions={{
                className: 'toast-base',
                style: {
                  background: 'var(--surface-raised)',
                  color: 'var(--ink)',
                  border: '1px solid var(--line)',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.06), 0 8px 24px rgba(0,0,0,0.06)',
                  borderRadius: '4px',
                  fontFamily: '"DM Sans", ui-sans-serif, system-ui, sans-serif',
                  fontSize: '14px',
                  fontWeight: 500,
                },
                success: {
                  iconTheme: { primary: 'var(--success)', secondary: 'var(--surface-raised)' },
                  style: { border: '1px solid var(--success)' },
                },
                error: {
                  iconTheme: { primary: 'var(--danger)', secondary: 'var(--surface-raised)' },
                  style: { border: '1px solid var(--danger)' },
                },
              }}
            />
          </SocketProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
)
