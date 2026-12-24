import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

// Register Service Worker safely after mount so restricted iframes/WebViews never block rendering
try {
  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    registerSW({
      immediate: true,
      onRegisterError() {
        // Silently ignore SW registration errors in restricted shared-app frames or WebViews
      },
    });
  }
} catch {
  // Ignore SecurityError when third-party storage/SW access is restricted
}
