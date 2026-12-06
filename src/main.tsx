import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { PreferencesProvider } from './locales/Preferences';
import './styles.css';
import './repairs.css';
import './modules.css';
import './brand.css';
import './accessibility.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><BrowserRouter><PreferencesProvider><App /></PreferencesProvider></BrowserRouter></React.StrictMode>,
);
