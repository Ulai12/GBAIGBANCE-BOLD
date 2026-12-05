import { isValidElement, type ReactNode, type ComponentType } from 'react';
import { CalendarX, type LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon?: ReactNode | LucideIcon | ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  /** Contenu d'action libre (bouton custom, lien, etc.) */
  action?: ReactNode;
  /** Raccourci : bouton principal violet (recommandé pour les empty states) */
  actionLabel?: string;
  onAction?: () => void;
  actionAriaLabel?: string;
}

const EMPTY_FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#17131D]';

export function EmptyState({
  icon,
  title,
  description,
  action,
  actionLabel,
  onAction,
  actionAriaLabel,
}: EmptyStateProps) {
  const renderIcon = () => {
    if (!icon) return <CalendarX className="w-10 h-10 text-[#6600FF] dark:text-[#C4B5FD]" />;
    if (isValidElement(icon)) return icon;
    // Handle React component functions or forwardRef objects (e.g. Lucide icons with { $$typeof, render })
    if (
      typeof icon === 'function' ||
      (typeof icon === 'object' && icon !== null && ('render' in icon || '$$typeof' in icon))
    ) {
      const IconComponent = icon as ComponentType<{ className?: string }>;
      return <IconComponent className="w-10 h-10 text-[#6600FF] dark:text-[#C4B5FD]" />;
    }
    return null;
  };

  const primaryAction =
    actionLabel && onAction ? (
      <button
        type="button"
        onClick={onAction}
        aria-label={actionAriaLabel || actionLabel}
        className={`mt-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#6600FF] text-white text-xs font-bold shadow-sm hover:bg-[#5200cc] active:scale-[0.98] transition-all ${EMPTY_FOCUS_RING}`}
      >
        {actionLabel}
      </button>
    ) : null;

  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center animate-fade-in">
      <div className="w-20 h-20 rounded-full bg-[#6600FF]/10 dark:bg-[#6600FF]/15 flex items-center justify-center mb-4">
        {renderIcon()}
      </div>
      <h3 className="text-lg font-bold text-[#1A1A2E] dark:text-white mb-2">{title}</h3>
      {description && (
        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs mb-6">{description}</p>
      )}
      {primaryAction}
      {action}
    </div>
  );
}
