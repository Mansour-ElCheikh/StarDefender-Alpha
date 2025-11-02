import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import './src/styles.css';

async function main() {
  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error('Could not find root element to mount to');
  }
  const root = ReactDOM.createRoot(rootElement);

  // The App component now handles its own loading, initialization, and error states.
  // Wrapped with ErrorBoundary to catch and handle any React errors gracefully
  root.render(
    <React.StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </React.StrictMode>
  );
}

main();
