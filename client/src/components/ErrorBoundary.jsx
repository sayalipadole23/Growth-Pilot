import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected UI error occurred.',
    };
  }

  componentDidCatch(error, info) {
    console.error('GROWTHPILOT UI ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-vh-100 d-flex align-items-center justify-content-center p-4" style={{ background: 'var(--gp-bg)' }}>
          <div className="gp-card p-4 p-md-5 text-center" style={{ maxWidth: 480 }}>
            <AlertTriangle size={36} className="text-warning mb-3" />
            <h5 className="fw-bold mb-2">Something went wrong in this view</h5>
            <p className="small text-muted mb-4">{this.state.errorMessage}</p>
            <button
              type="button"
              className="btn btn-gp-primary btn-sm"
              onClick={() => window.location.reload()}
            >
              <RefreshCw size={14} className="me-1" /> Reload GROWTHPILOT
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
