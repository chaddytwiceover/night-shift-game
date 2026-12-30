import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class WebGLErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'WebGL viewport failed to initialize.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[WebGLErrorBoundary]', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex items-center justify-center bg-[#0B0D0F] p-6 text-[#E6E8EA]">
          <div className="w-full max-w-md border border-white/15 bg-[#12161A] p-8">
            <p className="font-mono text-xs text-[#9AA3AD]">Meridian Floor 14 · Viewport Recovery</p>
            <h1 className="mt-2 font-[var(--font-display)] text-3xl font-semibold tracking-wide text-[#E6E8EA]">
              3D Renderer Interrupted
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#9AA3AD]">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 bg-[#D99B38] px-5 py-2.5 text-sm font-semibold text-[#0B0D0F] transition-colors hover:bg-[#E5AA4A]"
            >
              Reload Viewport
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
