import '@fontsource-variable/inter';
import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const root = createRoot(document.getElementById('root')!);
import('./app/App')
  .then(({ App }) =>
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>,
    ),
  )
  .catch(() =>
    root.render(
      <main style={{ padding: 48, fontFamily: 'sans-serif' }}>
        <h1>Kanban Admin</h1>
        <p>
          Administrator configuration could not be loaded. Check the local setup guide or contact
          the operator.
        </p>
      </main>,
    ),
  );
