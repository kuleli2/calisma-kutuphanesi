import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { LocalStore } from './lib/store';
import './styles.css';

const store = new LocalStore();
createRoot(document.getElementById('root')!).render(<StrictMode><App store={store} /></StrictMode>);

// çevrimdışı açılış için service worker; yeni sürüm gelince sessizce güncellenir
registerSW({ immediate: true });
