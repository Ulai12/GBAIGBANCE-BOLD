import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Ticket as TicketIcon, 
  QrCode, 
  Gift,
  History
} from 'lucide-react';
import { useApp } from '@/hooks/useApp';
import { haptic } from '@/hooks/useHaptics';
import {
  subscribeToUserTicketsLive,
  subscribeToGlobalEventsLive,
} from '@/services/events';
import {
  fetchUserTickets,
} from '@/features/tickets/service';
import {
  getCachedUserTickets,
  saveCachedUserTickets,
  getCachedTicketsMemory,
  setCachedTicketsMemory,
  clearCachedTicketsMemory,
  getSyncCachedUserTickets,
} from '@/services/cache';
import { claimTicketByToken, regenerateClaimLink } from '@/features/tickets/service';
import { WalletPosterTicket } from '@/components/WalletPosterTicket';
import { RefundRequestModal } from '@/components/RefundRequestModal';
import { PresenceChallengeModal } from '@/components/PresenceChallengeModal';
import { EmptyState } from '@/components/EmptyState';
import { Modal } from '@/components/Modal';
import { TicketsScreenSkeleton } from '@/components/Skeleton';
import type { Event, Ticket } from '@/types';
import type { ToastData } from '@/components/Toast';

export { clearCachedTicketsMemory };

/** Extrait un token de claim depuis un code brut ou une URL collée (#claim= / claim_token=). */
function normalizeClaimToken(raw: string): string {
  const value = raw.trim();
  if (!value) return '';
  const claimHash = value.match(/[#&?]claim=([^&\s#]+)/i);
  if (claimHash?.[1]) return decodeURIComponent(claimHash[1]).trim();
  const claimQuery = value.match(/[?&]claim_token=([^&\s#]+)/i);
  if (claimQuery?.[1]) return decodeURIComponent(claimQuery[1]).trim();
  if (value.includes('claim=')) {
    const part = value.split('claim=')[1]?.split(/[&\s#]/)[0];
    if (part) return decodeURIComponent(part).trim();
  }
  return value;
}

interface TicketsScreenProps {
  onEventClick: (event: Event) => void;
  onLogin: () => void;
  onToast: (toast: Omit<ToastData, 'id'>) => void;
}

export function TicketsScreen({ onEventClick, onLogin, onToast }: TicketsScreenProps) {
  const { session, user, isSessionResolving, t } = useApp();
  const navigate = useNavigate();
  const cached = user ? getCachedTicketsMemory(user.id) : null;
  const initialTickets = user
    ? (cached ?? getSyncCachedUserTickets(user.id))
    : [];
  const hasCache = initialTickets.length > 0;
  
  const [tickets, setTickets] = useState<(Ticket & { event?: Event })[]>(initialTickets);
  const [loading, setLoading] = useState(() => !!user && !hasCache);
  const [activeTab, setActiveTab] = useState<'my_tickets' | 'gifted' | 'history'>('my_tickets');

  const [selectedRefundTicket, setSelectedRefundTicket] = useState<Ticket | null>(null);
  const [selectedChallengeTicket, setSelectedChallengeTicket] = useState<Ticket | null>(null);
  const [claimTokenInput, setClaimTokenInput] = useState('');
  const [isClaiming, setIsClaiming] = useState(false);
  const [showClaimModal, setShowClaimModal] = useState(false);

  useEffect(() => {
    const handleSignedOut = () => {
      clearCachedTicketsMemory();
      setTickets([]);
      setLoading(false);
    };
    window.addEventListener('gba-user-signed-out', handleSignedOut);
    return () => {
      window.removeEventListener('gba-user-signed-out', handleSignedOut);
    };
  }, []);

  // Ouvrir automatiquement uniquement sur un véritable lien cadeau (#claim=TOKEN).
  // Ne jamais analyser window.location.href : sans paramètre claim, l'URL entière
  // était prise pour un token, ce qui ouvrait le modal à chaque visite de Mes billets.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const token = (hashParams.get('claim') || hashParams.get('claim_token') || '').trim();
    if (!token) return;

    setClaimTokenInput(token);
    setShowClaimModal(true);
  }, []);

  // Fermer le modal doit aussi neutraliser le lien cadeau pour éviter sa réouverture
  // lors d'un remontage de l'écran ou d'un retour dans l'historique.
  const handleCloseClaimModal = useCallback(() => {
    setShowClaimModal(false);
    setClaimTokenInput('');
    if (typeof window !== 'undefined' && /(?:^#|[&#])claim(?:=|_token=)/i.test(window.location.hash)) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  const refreshTickets = useCallback(() => {
    if (!user) return;
    fetchUserTickets(user.id, user.phone, user.name)
      .then((data) => {
        const list = (data as unknown as (Ticket & { event?: Event })[]) || [];
        setTickets(list);
        setCachedTicketsMemory(user.id, list);
        saveCachedUserTickets(user.id, list).catch(() => {});
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('gba-tickets-count-changed', {
              detail: { count: list.filter((t) => t.status === 'valid' || t.status === 'pending').length },
            })
          );
        }
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user) {
      setTickets([]);
      setLoading(false);
      return;
    }

    let isMounted = true;
    let networkDone = false;
    getCachedUserTickets(user.id).then((storedTickets) => {
      if (!isMounted || networkDone || !storedTickets || storedTickets.length === 0) return;
      setCachedTicketsMemory(user.id, storedTickets);
      setTickets(storedTickets);
      setLoading(false);
    });

    fetchUserTickets(user.id, user.phone, user.name)
      .then((data) => {
        if (!isMounted) return;
        networkDone = true;
        const list = (data as unknown as (Ticket & { event?: Event })[]) || [];
        setTickets(list);
        setCachedTicketsMemory(user.id, list);
        saveCachedUserTickets(user.id, list).catch(() => {});
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('gba-tickets-count-changed', {
              detail: { count: list.filter((t) => t.status === 'valid' || t.status === 'pending').length },
            })
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    const unsubRealtime = subscribeToUserTicketsLive(user.id, {
      onTicketCreated: () => refreshTickets(),
      onTicketUpdated: (updatedTicket) => {
        refreshTickets();
        if (updatedTicket.status === 'used') {
          onToast({ message: t('tickets', 'toastScanned'), type: 'info' });
        }
      },
      onTicketCancelled: () => refreshTickets(),
    });

    const unsubGlobalEvents = subscribeToGlobalEventsLive(({ eventType, new: newEvt }) => {
      if (eventType === 'UPDATE' && newEvt?.id) {
        setTickets((prev) =>
          prev.map((t) => (t.event_id === newEvt.id ? { ...t, event: newEvt as unknown as Event } : t))
        );
      }
    });

    const handleTicketBooked = () => refreshTickets();
    window.addEventListener('gba-ticket-booked', handleTicketBooked);

    return () => {
      isMounted = false;
      if (unsubRealtime) unsubRealtime();
      if (unsubGlobalEvents) unsubGlobalEvents();
      window.removeEventListener('gba-ticket-booked', handleTicketBooked);
    };
  }, [user, refreshTickets, onToast, t]);

  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      if (
        typeof document !== 'undefined' &&
        document.visibilityState === 'visible' &&
        window.location.pathname === '/tickets'
      ) {
        refreshTickets();
      }
    }, 20000);
    return () => clearInterval(interval);
  }, [user, refreshTickets]);

  // Réclamation d'un billet offert par un ami
  const handleClaimTicket = async () => {
    const token = normalizeClaimToken(claimTokenInput);
    if (!token) return;
    if (!user) {
      onToast({ message: t('tickets', 'toastClaimLoginRequired'), type: 'info' });
      return;
    }
    setIsClaiming(true);
    haptic.selection();

    try {
      const res = await claimTicketByToken(token);
      if (!res.success) {
        onToast({ message: res.error || t('tickets', 'toastInvalidToken'), type: 'error' });
        setIsClaiming(false);
        return;
      }

      onToast({ message: res.message || t('tickets', 'toastClaimSuccess'), type: 'success' });
      setShowClaimModal(false);
      setClaimTokenInput('');
      if (typeof window !== 'undefined' && window.location.hash.includes('claim=')) {
        window.history.replaceState(null, '', window.location.pathname);
      }
      refreshTickets();
    } catch {
      onToast({ message: t('tickets', 'toastClaimError'), type: 'error' });
    } finally {
      setIsClaiming(false);
    }
  };

  const handleRegenerateClaimLink = async (ticket: Ticket) => {
    haptic.selection();
    try {
      const res = await regenerateClaimLink(ticket.id);
      if (res.success && res.claim_token) {
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        const url = `${origin}/#claim=${res.claim_token}`;
        navigator.clipboard.writeText(url);
        onToast({ message: t('tickets', 'toastLinkCopied'), type: 'success' });
      } else {
        onToast({ message: res.error || t('tickets', 'toastRegenerateError'), type: 'error' });
      }
    } catch {
      onToast({ message: t('tickets', 'toastConnectionError'), type: 'error' });
    }
  };

  const handlePostponedDecision = (ticket: Ticket, decision: 'keep' | 'refund_requested') => {
    haptic.medium();
    if (decision === 'keep') {
      setTickets((prev) =>
        prev.map((t) => (t.id === ticket.id ? { ...t, postponed_decision: 'keep' } : t))
      );
      onToast({ message: t('tickets', 'toastKeepPostponed'), type: 'success' });
    }
  };

  if (isSessionResolving && !user) {
    return <TicketsScreenSkeleton />;
  }

  if (!session && !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 pb-32 text-center">
        <div className="w-16 h-16 rounded-full bg-[#6600FF]/10 flex items-center justify-center mb-4">
          <TicketIcon className="w-8 h-8 text-[#6600FF]" />
        </div>
        <h2 className="text-xl font-bold text-[#17131D] dark:text-white mb-2">{t('tickets', 'loginTitle')}</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs mb-6">
          {t('tickets', 'loginDescription')}
        </p>
        <button
          onClick={onLogin}
          className="btn-purple min-h-[44px] px-6 py-3 rounded-2xl text-sm font-semibold active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2"
        >
          {t('tickets', 'loginButton')}
        </button>
      </div>
    );
  }

  const isGiftedToFriend = (t: Ticket & { event?: Event }) => {
    if (!user?.id) return false;
    const isBuyer = t.buyer_user_id === user.id;
    const isExplicitlyForFriend = t.is_for_me === false;
    const isDifferentUser = t.user_id && t.user_id !== user.id;
    const hasOtherRecipient = t.recipient_name && t.recipient_name !== 'Moi-même' && t.recipient_name !== user?.name;
    return isBuyer && (isExplicitlyForFriend || isDifferentUser || hasOtherRecipient);
  };

  const myActiveTickets = tickets.filter(
    (t) => (t.status === 'valid' || t.status === 'pending' || t.status === 'frozen') && !isGiftedToFriend(t)
  );

  const giftedTickets = tickets.filter(
    (t) => isGiftedToFriend(t) && t.status !== 'refunded' && t.status !== 'expired'
  );

  const pastTickets = tickets.filter(
    (t) => t.status === 'used' || t.status === 'refunded' || t.status === 'expired'
  );

  const displayedTickets =
    activeTab === 'my_tickets'
      ? myActiveTickets
      : activeTab === 'gifted'
      ? giftedTickets
      : pastTickets;

  return (
    <div className="w-full max-w-4xl mx-auto gba-screen-optimized">
      <div className="px-5 pt-safe-header pb-2">
        <div className="flex items-center justify-between">
          <p className="text-[11px] uppercase tracking-wider text-[#6600FF] dark:text-[#A78BFA] font-black">
            {t('tickets', 'walletPass')}
          </p>
          <button
            type="button"
            onClick={() => setShowClaimModal(true)}
            className="min-h-[44px] px-3.5 py-2 rounded-full bg-[#6600FF]/10 hover:bg-[#6600FF]/20 text-[#6600FF] dark:text-[#A78BFA] text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF]/50"
          >
            <Gift className="w-3.5 h-3.5" />
            {t('tickets', 'claimPass')}
          </button>
        </div>

        <div className="flex items-center justify-between mt-1">
          <h1 className="text-2xl sm:text-3xl font-black text-[#17131D] dark:text-white tracking-tight">
            {t('tickets', 'title')}
          </h1>
          <span className="px-2.5 py-0.5 rounded-full bg-[#6600FF]/10 dark:bg-[#6600FF]/25 text-[#6600FF] dark:text-[#A78BFA] text-xs font-bold">
            {myActiveTickets.length > 1
              ? t('tickets', 'activeCountPlural').replace('{count}', String(myActiveTickets.length))
              : t('tickets', 'activeCount').replace('{count}', String(myActiveTickets.length))}
          </span>
        </div>
      </div>

      {typeof navigator !== 'undefined' && !navigator.onLine && tickets.length > 0 && (
        <div className="mx-5 mb-3 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center gap-2.5 text-xs text-emerald-800 dark:text-emerald-300">
          <QrCode className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span className="font-medium">{t('tickets', 'offlineBanner')}</span>
        </div>
      )}

      <div className="px-5 mt-2">
        <div className="p-1 bg-gray-200/80 dark:bg-zinc-800/80 rounded-2xl flex items-center gap-0.5 sm:gap-1 min-h-[48px] overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => {
              haptic.selection();
              setActiveTab('my_tickets');
            }}
            className={`flex-1 min-h-[44px] px-1 sm:px-2 py-2.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF]/40 ${
              activeTab === 'my_tickets'
                ? 'bg-white dark:bg-[#6600FF] text-[#17131D] dark:text-white shadow-xs'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-800'
            }`}
          >
            {t('tickets', 'tabMyTickets').replace('{count}', String(myActiveTickets.length))}
          </button>

          <button
            type="button"
            onClick={() => {
              haptic.selection();
              setActiveTab('gifted');
            }}
            className={`flex-1 min-h-[44px] px-1 sm:px-2 py-2.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF]/40 ${
              activeTab === 'gifted'
                ? 'bg-white dark:bg-[#6600FF] text-[#17131D] dark:text-white shadow-xs'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-800'
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            {t('tickets', 'tabGifted').replace('{count}', String(giftedTickets.length))}
          </button>

          <button
            type="button"
            onClick={() => {
              haptic.selection();
              setActiveTab('history');
            }}
            className={`flex-1 min-h-[44px] px-1 sm:px-2 py-2.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF]/40 ${
              activeTab === 'history'
                ? 'bg-white dark:bg-[#6600FF] text-[#17131D] dark:text-white shadow-xs'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-800'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            {t('tickets', 'tabHistory').replace('{count}', String(pastTickets.length))}
          </button>
        </div>
      </div>

      <div className="px-5 mt-4 gba-tickets-content" key={activeTab}>
        {loading ? (
          <div className="space-y-3.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-3xl overflow-hidden bg-white dark:bg-white/5 border border-black/[0.04] dark:border-white/[0.06] animate-pulse">
                <div className="h-36 bg-gray-200/80 dark:bg-white/10" />
                <div className="p-4 space-y-2.5">
                  <div className="h-4 w-3/4 bg-gray-200/80 dark:bg-white/10 rounded-lg" />
                  <div className="h-3 w-1/2 bg-gray-200/60 dark:bg-white/8 rounded" />
                  <div className="flex gap-2 pt-1">
                    <div className="h-8 w-20 bg-gray-200/70 dark:bg-white/10 rounded-full" />
                    <div className="h-8 w-24 bg-gray-200/70 dark:bg-white/10 rounded-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : displayedTickets.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              title={
                activeTab === 'my_tickets'
                  ? t('tickets', 'emptyMyTitle')
                  : activeTab === 'gifted'
                  ? t('tickets', 'emptyGiftedTitle')
                  : t('tickets', 'emptyHistoryTitle')
              }
              description={
                activeTab === 'my_tickets'
                  ? t('tickets', 'emptyMyDescription')
                  : activeTab === 'gifted'
                  ? t('tickets', 'emptyGiftedDescription')
                  : t('tickets', 'emptyHistoryDescription')
              }
              icon={
                activeTab === 'gifted'
                  ? <Gift className="w-12 h-12 text-[#6600FF]/40" />
                  : <TicketIcon className="w-12 h-12 text-[#6600FF]/40" />
              }
              actionLabel={activeTab === 'my_tickets' ? t('tickets', 'emptyMyAction') : undefined}
              onAction={activeTab === 'my_tickets' ? () => navigate('/explore') : undefined}
            />
          </div>
        ) : (
          <div className="space-y-3.5">
            {displayedTickets.map((ticket) => (
              <WalletPosterTicket
                key={ticket.id}
                ticket={ticket}
                isBuyerOnly={activeTab === 'gifted'}
                onOpenRefundModal={(t) => setSelectedRefundTicket(t)}
                onOpenChallengeModal={(t) => setSelectedChallengeTicket(t)}
                onPostponedDecision={handlePostponedDecision}
                onRegenerateClaimLink={handleRegenerateClaimLink}
                onEventClick={(t) => t.event && onEventClick(t.event)}
              />
            ))}
          </div>
        )}
      </div>

      <Modal open={showClaimModal} onClose={handleCloseClaimModal} title={t('tickets', 'claimModalTitle')}>
        <div className="space-y-5 text-sm">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-2xl bg-[#6600FF]/10 dark:bg-[#6600FF]/20 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5 text-[#6600FF] dark:text-[#A78BFA]" />
            </div>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed pt-1">
              {t('tickets', 'claimModalDescription')}
            </p>
          </div>

          <input
            type="text"
            value={claimTokenInput}
            onChange={(e) => setClaimTokenInput(e.target.value)}
            placeholder={t('tickets', 'claimPlaceholder')}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className="w-full min-h-[48px] px-4 py-3.5 rounded-2xl bg-gray-100 dark:bg-white/10 text-[#17131D] dark:text-white border border-gray-200 dark:border-white/15 outline-none font-mono text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF]/50 focus-visible:border-[#6600FF]/40"
            aria-label={t('tickets', 'claimPlaceholder')}
          />

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={handleCloseClaimModal}
              className="flex-1 min-h-[48px] py-3.5 rounded-2xl bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-300 font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 active:scale-[0.98] transition-transform"
            >
              {t('tickets', 'cancel')}
            </button>
            <button
              type="button"
              onClick={handleClaimTicket}
              disabled={isClaiming || !claimTokenInput.trim()}
              className="flex-1 min-h-[48px] py-3.5 rounded-2xl bg-[#6600FF] hover:bg-[#5200cc] text-white font-bold disabled:opacity-50 transition-all shadow-md shadow-purple-900/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#6600FF] active:scale-[0.98]"
            >
              {isClaiming ? t('tickets', 'claiming') : t('tickets', 'claimButton')}
            </button>
          </div>
        </div>
      </Modal>

      {selectedRefundTicket && (
        <RefundRequestModal
          ticket={selectedRefundTicket}
          isOpen={!!selectedRefundTicket}
          onClose={() => setSelectedRefundTicket(null)}
          onSuccess={() => {
            onToast({ message: t('tickets', 'toastRefundSuccess'), type: 'success' });
            refreshTickets();
          }}
        />
      )}

      {selectedChallengeTicket && (
        <PresenceChallengeModal
          ticket={selectedChallengeTicket}
          isOpen={!!selectedChallengeTicket}
          onClose={() => setSelectedChallengeTicket(null)}
          onSuccess={() => {
            onToast({ message: t('tickets', 'toastBadgeUnlocked'), type: 'success' });
            setSelectedChallengeTicket(null);
            refreshTickets();
          }}
        />
      )}
    </div>
  );
}
