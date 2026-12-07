import React from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';
import { clearAllCachedData } from '../utils/cache';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    // Keep error handling silent in production UI while ensuring state recovery works
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught error:', error);
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, message: '' });
  };

  handleResetAndReload = () => {
    clearAllCachedData();
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] bg-[#0d1117] text-[#e6edf3] flex items-center justify-center p-6 pt-safe pb-safe">
          <div className="max-w-md w-full rounded-2xl bg-[#161b22] border border-[#30363d] p-6 space-y-5 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#f85149]/15 text-[#f85149] border border-[#f85149]/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base font-bold text-white">Something went wrong</h1>
                <p className="text-xs text-[#8b949e] mt-0.5">
                  The workspace encountered an unexpected error and paused safely.
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#0d1117] border border-[#30363d] text-xs font-mono text-[#f85149] break-words">
              {this.state.message}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={this.handleRetry}
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#58a6ff] text-[#04121f] font-semibold text-sm hover:bg-[#79b8ff] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Try Again</span>
              </button>

              <button
                type="button"
                onClick={this.handleResetAndReload}
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#21262d] text-[#e6edf3] border border-[#30363d] font-medium text-sm hover:bg-[#30363d] transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4 text-[#f85149]" />
                <span>Reset Local Cache</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
