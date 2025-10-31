import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

async function main() {
  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error("Could not find root element to mount to");
  }
  const root = ReactDOM.createRoot(rootElement);

  // The App component now handles its own loading, initialization, and error states.
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

main();
