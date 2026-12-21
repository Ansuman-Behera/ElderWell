import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { ToastProvider } from './context/ToastContext';
import { UserSidebarProvider } from './context/UserSidebarContext';
import App from './App.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AccessibilityProvider>
        <ToastProvider>
          <AuthProvider>
            <UserSidebarProvider>
              <App />
            </UserSidebarProvider>
          </AuthProvider>
        </ToastProvider>
      </AccessibilityProvider>
    </BrowserRouter>
  </StrictMode>
);