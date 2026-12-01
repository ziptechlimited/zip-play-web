import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { SessionProvider } from './lib/session';
import { RoomProvider } from './lib/room';
import { AuthProvider } from './lib/auth';
import { flush } from './lib/stats';
import { unlockAudio } from './lib/sound';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <SessionProvider>
        <AuthProvider>
          <RoomProvider>
            <App />
          </RoomProvider>
        </AuthProvider>
      </SessionProvider>
    </BrowserRouter>
  </StrictMode>,
);

// Upload any plays/likes recorded while offline.
void flush();

// Browsers block audio until the first tap; unlock (and preload sounds) then.
window.addEventListener('pointerdown', unlockAudio, { once: true, capture: true });
