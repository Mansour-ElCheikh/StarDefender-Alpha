import React from 'react';

interface Props {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

/**
 * Error Boundary component to catch and handle React errors gracefully
 * Prevents the entire app from crashing when a component error occurs
 */
class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    // Update state so the next render will show the fallback UI
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    // Log the error to console in development
    console.error('ErrorBoundary caught an error:', error, errorInfo);

    // You could also log the error to an error reporting service here
    // Example: logErrorToService(error, errorInfo);

    this.setState({
      error,
      errorInfo,
    });
  }

  handleReset = (): void => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
    // Optionally reload the page or reset app state
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default fallback UI
      return (
        <div
          style={{
            width: '100vw',
            height: '100vh',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: '#000',
            color: 'white',
            fontFamily: "'Orbitron', monospace",
            textAlign: 'center',
            padding: '2rem',
          }}
        >
          <div
            style={{
              border: '2px solid #ec4899',
              padding: '2rem',
              maxWidth: '600px',
              boxShadow: '0 0 20px #ec4899',
            }}
          >
            <h1
              style={{
                fontSize: '3rem',
                color: '#ec4899',
                textShadow: '0 0 10px #ec4899',
                marginBottom: '1rem',
              }}
            >
              CRITICAL ERROR
            </h1>
            <p
              style={{
                fontSize: '1.2rem',
                color: '#06b6d4',
                marginBottom: '1rem',
              }}
            >
              Something went wrong while running the game.
            </p>
            {this.state.error && (
              <details
                style={{
                  marginTop: '1rem',
                  textAlign: 'left',
                  backgroundColor: '#1a1a1a',
                  padding: '1rem',
                  borderRadius: '4px',
                  fontSize: '0.9rem',
                }}
              >
                <summary style={{ cursor: 'pointer', marginBottom: '0.5rem' }}>
                  Error Details
                </summary>
                <pre
                  style={{
                    overflow: 'auto',
                    maxHeight: '200px',
                    fontSize: '0.8rem',
                    color: '#ff6b6b',
                  }}
                >
                  {this.state.error.toString()}
                  {this.state.errorInfo && this.state.errorInfo.componentStack}
                </pre>
              </details>
            )}
            <button
              onClick={this.handleReset}
              style={{
                marginTop: '1.5rem',
                padding: '0.75rem 2rem',
                fontSize: '1rem',
                backgroundColor: '#06b6d4',
                color: '#000',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontWeight: 'bold',
                textTransform: 'uppercase',
                boxShadow: '0 0 15px #06b6d4',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#0891b2';
                e.currentTarget.style.boxShadow = '0 0 20px #06b6d4';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#06b6d4';
                e.currentTarget.style.boxShadow = '0 0 15px #06b6d4';
              }}
            >
              Restart Game
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
