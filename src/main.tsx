import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import AtlasGate from './components/AtlasGate';
import { PreferencesProvider } from './locales/Preferences';
import './styles.css';
import './repairs.css';
import './modules.css';
import './brand.css';
import './accessibility.css';

const firebaseMode = import.meta.env.VITE_POS_AUTH_MODE === 'firebase' ||
  (import.meta.env.PROD && import.meta.env.VITE_POS_AUTH_MODE !== 'demo');
const router = createBrowserRouter([{ path: '*', ...(firebaseMode ? {
  lazy: async () => ({ Component: (await import('./components/FirebaseGate')).default }),
} : { element: <AtlasGate/> }) }]);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><PreferencesProvider><RouterProvider router={router}/></PreferencesProvider></React.StrictMode>,
);
