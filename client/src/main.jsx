import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import AccessGate from './components/AccessGate.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AccessGate />
  </StrictMode>
);
