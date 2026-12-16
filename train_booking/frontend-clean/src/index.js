import React from 'react';
import ReactDOM from 'react-dom/client';
// import '@fortawesome/fontawesome-free/css/all.min.css';  ← SUPPRIME cette ligne
import './index.css';
import './App.css';
import App from './App';
import { ThemeLanguageProvider } from './components/ThemeLanguageProvider';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <ThemeLanguageProvider>
      <App />
    </ThemeLanguageProvider>
  </React.StrictMode>
);