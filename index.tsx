import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { loadGameConfig, loadLevels } from './src/config';
import { useGameStore } from './contexts/GameContext';

const ErrorDisplay: React.FC<{ title: string; message: string; }> = ({ title, message }) => (
    <div style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#000',
        color: 'white',
        fontFamily: "'Orbitron', sans-serif",
        textAlign: 'center',
        padding: '2rem'
    }}>
        <div style={{
            border: '2px solid #ec4899', // pink-500
            padding: '2rem',
            boxShadow: '0 0 20px #ec4899'
        }}>
            <h1 style={{
                fontSize: '3rem',
                color: '#ec4899', // pink-500
                textShadow: '0 0 10px #ec4899',
                marginBottom: '1rem'
            }}>{title}</h1>
            <p style={{
                fontSize: '1.2rem',
                color: '#06b6d4' // cyan-400
            }}>{message}</p>
        </div>
    </div>
);


async function main() {
  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error("Could not find root element to mount to");
  }
  const root = ReactDOM.createRoot(rootElement);

  try {
    // Wait for all configurations to be loaded before rendering the app
    const [config] = await Promise.all([
      loadGameConfig(),
      loadLevels()
    ]);

    // Now that config is loaded, initialize the store with it.
    useGameStore.getState().initializeFromConfig(config);

    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
  } catch (error) {
      console.error("Failed to initialize the game:", error);
      root.render(
        <ErrorDisplay 
            title="INITIALIZATION FAILED"
            message="Could not load critical game files. Please try refreshing the page."
        />
      );
  }
}

main();