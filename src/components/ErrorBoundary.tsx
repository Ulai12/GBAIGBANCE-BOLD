import { Component, type ReactNode, type ErrorInfo } from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';
import type { Language } from '@/types';
import { translate } from '@/locales';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ErrorBoundary caught error]:', error, errorInfo);
    // Chargement dynamique de Sentry uniquement en cas d'erreur pour alléger le bundle initial
    void import('@sentry/react')
      .then((Sentry) => {
        Sentry.captureException(error, { extra: { componentStack: errorInfo.componentStack } });
      })
      .catch(() => {
        // Sentry fallback
      });
  }

  private getLanguage(): Language {
    try {
      return localStorage.getItem('gba_lang') === 'en' ? 'en' : 'fr';
    } catch {
      return 'fr';
    }
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  handleResetCacheAndReload = () => {
    try {
      localStorage.removeItem('gba_home_cache_v1');
      localStorage.removeItem('gba_fav_events_cache');
      localStorage.removeItem('gba_liked_event_ids_v1');
      sessionStorage.clear();
    } catch {
      // Ignore
    }
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const language = this.getLanguage();
      const t = (key: string) => translate(language, 'common', `errorBoundary.${key}`);

      return (
        <div className="min-h-screen w-full flex items-center justify-center p-6 bg-[#FAF9FD] dark:bg-[#0F0D17] text-[#17131D] dark:text-white">
          <div className="max-w-md w-full p-8 rounded-[2.2rem] bg-white dark:bg-[#1A1828] border border-black/[0.06] dark:border-white/[0.08] shadow-2xl text-center">
            <div className="w-16 h-16 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto mb-5">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h1 className="text-xl font-black tracking-tight mb-2">
              {t('title')}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 font-medium leading-relaxed">
              {t('description')}
            </p>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full py-3.5 px-6 rounded-2xl bg-[#6600FF] hover:bg-[#5500DD] active:scale-95 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#6600FF]/25 transition-all cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{t('reload')}</span>
              </button>
              <button
                type="button"
                onClick={this.handleResetCacheAndReload}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-all cursor-pointer"
              >
                {t('clearCache')}
              </button>
            </div>
            {this.state.error && (
              <details className="mt-4 text-left p-3 rounded-xl bg-black/5 dark:bg-white/5 text-xs text-gray-500 max-h-36 overflow-y-auto">
                <summary className="cursor-pointer font-bold text-amber-600 dark:text-amber-400 text-[11px]">{t('technicalDetails')}</summary>
                <p className="mt-1 font-mono text-[10px] text-red-500 font-semibold break-all">{this.state.error.message}</p>
                {this.state.error.stack && (
                  <pre className="mt-1 font-mono text-[9px] text-gray-400 whitespace-pre-wrap">{this.state.error.stack.slice(0, 300)}</pre>
                )}
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
