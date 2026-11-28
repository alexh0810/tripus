import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './map/setupWorker';
import App from './App';
import { TripProvider } from './store/useTrip';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TripProvider>
      <App />
    </TripProvider>
  </StrictMode>,
);
