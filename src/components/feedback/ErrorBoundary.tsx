import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let message = 'An unexpected error occurred while rendering this view.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed.error && parsed.operationType) {
        message = `Database ${parsed.operationType} permission error. Verify you are signed in with a verified account.`;
      }
    } catch {
      if (error.message && error.message.length < 180) {
        message = error.message;
      }
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error): void {
    console.error('VELOR ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#09090B] text-[#F4F4F6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#121216] border border-white/10 rounded-xl p-8 text-center space-y-5">
            <div className="w-12 h-12 mx-auto rounded-lg bg-[#E11D48]/15 border border-[#E11D48]/30 flex items-center justify-center text-[#E11D48] font-semibold">
              !
            </div>
            <div className="space-y-2">
              <h1 className="font-display text-xl font-semibold tracking-tight">
                Unable to load this section
              </h1>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">{this.state.message}</p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.location.assign('/')}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-[#E11D48] text-white hover:bg-[#BE123C] transition-colors cursor-pointer"
              >
                Return Home
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-colors cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
