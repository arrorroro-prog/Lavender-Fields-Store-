import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Unexpected application error',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isAr =
      typeof document !== 'undefined' &&
      document.documentElement.lang === 'ar';

    return (
      <div
        style={{
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          background: '#FDFBFF',
          color: '#221D2E',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            maxWidth: '480px',
            width: '100%',
            padding: '32px',
            borderRadius: '10px',
            border: '1px solid rgba(201, 169, 110, 0.45)',
            background: '#FFFFFF',
            boxShadow: '0 20px 50px rgba(34, 29, 46, 0.08)',
          }}
        >
          <p
            style={{
              fontSize: '12px',
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: '#9F7A38',
              marginBottom: '8px',
            }}
          >
            {isAr ? 'لافندر فيلدز' : 'LAVENDER FIELDS'}
          </p>
          <h1 style={{ fontSize: '22px', marginBottom: '12px' }}>
            {isAr
              ? 'حدث خطأ غير متوقع أثناء الاتصال'
              : 'Something went wrong while syncing'}
          </h1>
          <p
            style={{
              fontSize: '14px',
              color: '#5C5470',
              marginBottom: '20px',
              lineHeight: 1.6,
            }}
          >
            {isAr
              ? 'يرجى إعادة تحميل الصفحة للمتابعة بأمان.'
              : 'Please reload the page to restore your session safely.'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn btn-primary"
          >
            {isAr ? 'إعادة تحميل المتجر' : 'Reload Storefront'}
          </button>
        </div>
      </div>
    );
  }
}
