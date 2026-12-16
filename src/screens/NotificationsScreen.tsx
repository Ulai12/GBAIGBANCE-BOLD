import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  Bell,
  Check,
  MessageCircle,
  MessageSquare,
  HelpCircle,
  UserPlus,
  CheckCheck,
  LogIn,
} from 'lucide-react';
import {
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  type Notification,
} from '@/services/events';
import { useApp } from '@/hooks/useApp';
import type { ToastData } from '@/components/Toast';

interface NotificationsScreenProps {
  onBack: () => void;
  onToast: (toast: Omit<ToastData, 'id'>) => void;
  onLogin?: () => void;
}

const NOTIF_FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#17131D]';

function getIcon(type: string) {
  switch (type) {
    case 'comment_reply':
      return MessageCircle;
    case 'new_comment':
      return MessageSquare;
    case 'new_question':
    case 'question_answered':
      return HelpCircle;
    case 'new_follower':
    case 'artist_follow':
    case 'organization_follow':
    case 'user_follow':
      return UserPlus;
    case 'invite_accepted':
      return Check;
    default:
      return Bell;
  }
}

function getIconColor(type: string) {
  switch (type) {
    case 'comment_reply':
      return 'bg-blue-500/10 text-blue-500 dark:bg-blue-500/20 dark:text-blue-400';
    case 'new_comment':
      return 'bg-purple-500/10 text-purple-600 dark:bg-purple-500/20 dark:text-purple-400';
    case 'new_question':
      return 'bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400';
    case 'question_answered':
      return 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400';
    case 'new_follower':
    case 'artist_follow':
    case 'organization_follow':
    case 'user_follow':
      return 'bg-pink-500/10 text-pink-600 dark:bg-pink-500/20 dark:text-pink-400';
    default:
      return 'bg-[#6600FF]/10 text-[#6600FF] dark:bg-[#6600FF]/20 dark:text-[#A78BFA]';
  }
}

export function NotificationsScreen({ onBack, onToast, onLogin }: NotificationsScreenProps) {
  const { user, language, t } = useApp();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  useEffect(() => {
    const handleSignedOut = () => {
      setNotifications([]);
      setLoading(false);
    };
    window.addEventListener('gba-user-signed-out', handleSignedOut);
    return () => window.removeEventListener('gba-user-signed-out', handleSignedOut);
  }, []);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setLoading(false);
      return;
    }
    fetchNotifications(user.id)
      .then((data) => setNotifications(data || []))
      .catch(() => onToast({ message: t('notifications', 'loadError'), type: 'error' }))
      .finally(() => setLoading(false));
  }, [user, onToast, t]);

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      setNotifications(notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    } catch {
      onToast({ message: t('notifications', 'error'), type: 'error' });
    }
  };

  const handleMarkAllRead = async () => {
    if (!user) return;
    try {
      await markAllNotificationsRead(user.id);
      setNotifications(notifications.map((n) => ({ ...n, is_read: true })));
      onToast({ message: t('notifications', 'allReadToast'), type: 'success' });
    } catch {
      onToast({ message: t('notifications', 'error'), type: 'error' });
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const displayedNotifications = filter === 'unread' ? notifications.filter((n) => !n.is_read) : notifications;

  // Redirection directe vers l'endroit exact concerné par la notification (événement, profil, billet, etc.)
  const handleNotificationClick = (n: Notification) => {
    if (!n.is_read) {
      handleMarkRead(n.id);
    }

    if (n.entity_type === 'event' && n.entity_id) {
      navigate(`/events/${n.entity_id}`);
    } else if (
      (n.entity_type === 'user' || n.entity_type === 'profile' || n.type === 'new_follower') &&
      (n.entity_id || n.actor_id)
    ) {
      navigate(`/users/${n.entity_id || n.actor_id}`);
    } else if (n.entity_type === 'artist' && n.entity_id) {
      navigate(`/artists/${n.entity_id}`);
    } else if ((n.entity_type === 'organizer' || n.entity_type === 'organization') && n.entity_id) {
      navigate(`/organizers/${n.entity_id}`);
    } else if (n.type.includes('ticket') || n.entity_type === 'ticket') {
      navigate('/tickets');
    } else if (n.entity_id) {
      navigate(`/events/${n.entity_id}`);
    } else if (n.actor_id) {
      navigate(`/users/${n.actor_id}`);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen pb-32 gba-screen-optimized">
        {/* Header harmonisé style Favoris & Tickets */}
        <div className="max-w-2xl mx-auto px-5 pt-safe-header pb-2">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onBack}
              className={`min-w-[44px] min-h-[44px] rounded-2xl bg-gray-100 dark:bg-white/10 flex items-center justify-center text-[#17131D] dark:text-white active:scale-90 transition-transform cursor-pointer ${NOTIF_FOCUS_RING}`}
              aria-label={t('notifications', 'back')}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <p className="text-xs uppercase tracking-[0.16em] text-[#6600FF] dark:text-[#A78BFA] font-black">
              {t('notifications', 'eyebrow')}
            </p>
            <div className="w-10" />
          </div>

          <div className="flex items-center justify-between mt-2">
            <h1 className="text-2xl sm:text-3xl font-black text-[#17131D] dark:text-white tracking-tight">
              {t('notifications', 'title')}
            </h1>
            <span className="px-3 py-1 rounded-full bg-[#6600FF]/10 dark:bg-[#6600FF]/25 text-[#6600FF] dark:text-[#A78BFA] text-xs font-black">
              0
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {t('notifications', 'description')}
          </p>
        </div>

        <div className="max-w-md mx-auto px-6 py-16 text-center">
          <div className="w-20 h-20 rounded-3xl bg-[#6600FF]/10 dark:bg-[#6600FF]/20 text-[#6600FF] dark:text-[#A78BFA] flex items-center justify-center mx-auto mb-4">
            <Bell className="w-10 h-10" />
          </div>
          <h2 className="text-xl font-black text-[#17131D] dark:text-white mb-2">
            {t('notifications', 'loginTitle')}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-6 max-w-xs mx-auto leading-relaxed">
            {t('notifications', 'loginDescription')}
          </p>
          {onLogin && (
            <button
              type="button"
              onClick={onLogin}
              className={`min-h-[44px] px-6 py-3.5 rounded-full bg-[#6600FF] text-white font-black text-xs inline-flex items-center gap-2 shadow-md hover:bg-[#5200cc] transition-all ${NOTIF_FOCUS_RING}`}
            >
              <LogIn className="w-4 h-4" /> {t('notifications', 'loginButton')}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-32">
      {/* Header harmonisé style Favoris & Tickets */}
      <div className="max-w-2xl mx-auto px-5 pt-safe-header pb-2">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className={`min-w-[44px] min-h-[44px] rounded-2xl bg-gray-100 dark:bg-white/10 flex items-center justify-center text-[#17131D] dark:text-white active:scale-90 transition-transform cursor-pointer ${NOTIF_FOCUS_RING}`}
            aria-label={t('notifications', 'back')}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <p className="text-xs uppercase tracking-[0.16em] text-[#6600FF] dark:text-[#A78BFA] font-black">
            {t('notifications', 'eyebrow')}
          </p>
          {unreadCount > 0 ? (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className={`flex items-center gap-1 min-h-[44px] px-3 py-1.5 rounded-full bg-[#6600FF]/10 hover:bg-[#6600FF]/20 text-xs font-bold text-[#6600FF] dark:text-[#A78BFA] active:scale-95 transition-all cursor-pointer ${NOTIF_FOCUS_RING}`}
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>{t('notifications', 'markAllRead')}</span>
            </button>
          ) : (
            <div className="w-10" />
          )}
        </div>

        <div className="flex items-center justify-between mt-2">
          <h1 className="text-2xl sm:text-3xl font-black text-[#17131D] dark:text-white tracking-tight">
            {t('notifications', 'title')}
          </h1>
          <span className="px-3 py-1 rounded-full bg-[#6600FF]/10 dark:bg-[#6600FF]/25 text-[#6600FF] dark:text-[#A78BFA] text-xs font-black">
            {unreadCount > 0
              ? t('notifications', 'unreadCount').replace('{count}', String(unreadCount))
              : t('notifications', 'receivedCount').replace('{count}', String(notifications.length))}
          </span>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          {t('notifications', 'description')}
        </p>
      </div>

      <div className="max-w-2xl mx-auto px-5 py-3">
        {/* Segmented filter style Apple HIG */}
        <div className="p-1 bg-gray-200/80 dark:bg-white/10 rounded-2xl flex items-center mb-4 min-h-[48px]">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`flex-1 min-h-[44px] py-2 rounded-xl text-xs font-black transition-all ${NOTIF_FOCUS_RING} ${
              filter === 'all'
                ? 'bg-white dark:bg-[#6600FF] text-[#17131D] dark:text-white shadow-xs'
                : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            {t('notifications', 'all').replace('{count}', String(notifications.length))}
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`flex-1 min-h-[44px] py-2 rounded-xl text-xs font-black transition-all ${NOTIF_FOCUS_RING} ${
              filter === 'unread'
                ? 'bg-white dark:bg-[#6600FF] text-[#17131D] dark:text-white shadow-xs'
                : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            {t('notifications', 'unread').replace('{count}', String(unreadCount))}
          </button>
        </div>

        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-start gap-3.5 p-4 rounded-3xl bg-white dark:bg-white/5 border border-black/[0.04] dark:border-white/[0.06] animate-pulse">
                <div className="w-10 h-10 rounded-2xl bg-gray-200/80 dark:bg-white/10 flex-shrink-0" />
                <div className="flex-1 space-y-2 min-w-0">
                  <div className="h-3.5 w-2/3 bg-gray-200/80 dark:bg-white/10 rounded" />
                  <div className="h-3 w-full bg-gray-200/60 dark:bg-white/8 rounded" />
                  <div className="h-3 w-4/5 bg-gray-200/50 dark:bg-white/6 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : displayedNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-18 h-18 rounded-3xl bg-white dark:bg-white/10 shadow-xs flex items-center justify-center mb-3">
              <Bell className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-sm font-black text-[#17131D] dark:text-white mb-1">
              {filter === 'unread'
                ? t('notifications', 'emptyUnreadTitle')
                : t('notifications', 'emptyTitle')}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 max-w-xs leading-relaxed">
              {filter === 'unread'
                ? t('notifications', 'emptyUnreadDescription')
                : t('notifications', 'emptyDescription')}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {displayedNotifications.map((n) => {
              const Icon = getIcon(n.type);
              const actionLabel = t('notifications', `actions.${n.type}`);
              return (
                <div
                  key={n.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleNotificationClick(n)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleNotificationClick(n);
                    }
                  }}
                  className={`flex items-start gap-3.5 p-4 rounded-3xl cursor-pointer transition-all active:scale-[0.98] border border-black/[0.04] dark:border-white/[0.06] ${NOTIF_FOCUS_RING} ${
                    n.is_read
                      ? 'bg-white/70 dark:bg-white/5 opacity-85'
                      : 'bg-white dark:bg-[#1A1829] shadow-sm ring-1 ring-[#6600FF]/20'
                  }`}
                >
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${getIconColor(n.type)}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {n.actor && (
                        <span className="text-xs font-black text-[#17131D] dark:text-white truncate">
                          {n.actor.name}
                        </span>
                      )}
                      {actionLabel !== `actions.${n.type}` && (
                        <span className="text-xs text-gray-500 dark:text-gray-400 truncate">
                          {actionLabel}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-[#17131D] dark:text-white mt-1 leading-snug">
                      {n.title}
                    </p>
                    {n.body && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2 leading-relaxed font-normal">
                        {n.body}
                      </p>
                    )}
                    <p className="text-[10px] font-semibold text-gray-400 mt-1.5">
                      {new Date(n.created_at).toLocaleString(language === 'fr' ? 'fr-FR' : 'en-US', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  {!n.is_read && (
                    <div className="w-2.5 h-2.5 rounded-full bg-[#6600FF] shrink-0 mt-2" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
