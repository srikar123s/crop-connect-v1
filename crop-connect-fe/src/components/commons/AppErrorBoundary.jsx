import React from 'react';

class AppErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error, info) {
        console.error('Crop Connect render error:', error, info);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '24px', textAlign: 'center' }}>
                    <div>
                        <h1>Something went wrong</h1>
                        <p>The application encountered an unexpected error. Reload the page or return to the store.</p>
                        <button className="btn btn-success me-2" onClick={() => window.location.reload()}>
                            Reload
                        </button>
                        <button className="btn btn-secondary" onClick={() => window.location.assign('/')}>
                            Go Home
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default AppErrorBoundary;
