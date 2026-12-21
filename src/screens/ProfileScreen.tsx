import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Settings,
  Music2,
  ChevronRight,
  Check,
  X,
  Loader2,
  BellRing,
  Heart,
  Sparkles,
  QrCode,
  UserCheck,
  PlusCircle,
  Layers,
  Ticket,
} from 'lucide-react';
import { ProfileHeader } from '@/components/ProfileHeader';
import { EventCard } from '@/components/EventCard';
import { EditProfileModal } from '@/components/EditProfileModal';
import { SettingsModal } from '@/components/SettingsModal';
import { ProfilePictureModal } from '@/components/ProfilePictureModal';
import { Modal } from '@/components/Modal';
import { useApp } from '@/hooks/useApp';
import { useFavorites } from '@/contexts/FavoritesContext';
import { supabase } from '@/services/supabase';
import { fetchPendingInvitations, respondToInvitation } from '@/services/events';
import { ProfileScreenSkeleton, EventCardSkeleton } from '@/components/Skeleton';
import type { Event, EventCollaborator } from '@/types';
import type { ToastData } from '@/components/Toast';

interface ProfileScreenProps {
  onEventClick: (event: Event) => void;
  onLogin: () => void;
  onOrganizerDashboard: () => void;
  onOpenNotifications: () => void;
  onOpenNotificationSettings: () => void;
  onOpenSubscriptions: (initialTab?: 'artists' | 'organizers' | 'users' | 'followers') => void;
  onOpenTickets?: () => void;
  onOpenAISettings?: () => void;
  onToast: (toast: Omit<ToastData, 'id'>) => void;
}

type ProfileTab = 'events' | 'tickets' | 'invitations' | 'activity';

const PROFILE_FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#17131D]';

function getInitialMyEvents(userId?: string): Event[] {
  if (!userId || typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`gba_my_events_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage parse error
  }
  return [];
}

export function ProfileScreen({
  onEventClick,
  onLogin,
  onOrganizerDashboard,
  onOpenNotifications,
  onOpenNotificationSettings,
  onOpenSubscriptions,
  onOpenTickets,
  onOpenAISettings,
  onToast,
}: ProfileScreenProps) {
  const { user, session, refreshProfile, t } = useApp();
  const navigate = useNavigate();
  const activeUserIdRef = useRef(user?.id);
  activeUserIdRef.current = user?.id;
  const { followedArtistIds, followedOrgIds, followedUserIds } = useFavorites();
  const [myEvents, setMyEvents] = useState<Event[]>(() => getInitialMyEvents(user?.id));
  const [loading, setLoading] = useState(false);
  const [ticketsCount, setTicketsCount] = useState<number>(0);
  const [followingCount, setFollowingCount] = useState<number>(0);
  const [followersCount, setFollowersCount] = useState<number>(0);
  const [invitations, setInvitations] = useState<(EventCollaborator & { event?: Event })[]>([]);
  const [responding, setResponding] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [pictureModalOpen, setPictureModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const isCreator = user?.role === 'organizer' || user?.role === 'artist';
  const [activeTab, setActiveTab] = useState<ProfileTab>(() => (isCreator ? 'events' : 'tickets'));

  useEffect(() => {
    setActiveTab(isCreator ? 'events' : 'tickets');
  }, [isCreator]);

  const liveFollowingCount = followedArtistIds.size + followedOrgIds.size + followedUserIds.size;
  const effectiveFollowingCount = Math.max(followingCount, liveFollowingCount);

  useEffect(() => {
    const handleSignedOut = () => {
      activeUserIdRef.current = undefined;
      setResponding(null);
      setMyEvents([]);
      setTicketsCount(0);
      setFollowingCount(0);
      setFollowersCount(0);
      setInvitations([]);
      setLoading(false);
    };
    window.addEventListener('gba-user-signed-out', handleSignedOut);
    return () => window.removeEventListener('gba-user-signed-out', handleSignedOut);
  }, []);

  const refreshSilentCounts = useCallback(async () => {
    if (!user) return;
    const userId = user.id;
    try {
      const [ticketsRes, artRes, orgRes, userFollowingRes, userFollowersRes] = await Promise.all([
        supabase.from('tickets').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
        supabase.from('artist_follows').select('artist_id', { count: 'exact', head: true }).eq('user_id', user.id),
        supabase.from('organization_follows').select('organization_id', { count: 'exact', head: true }).eq('user_id', user.id),
        supabase.from('user_follows').select('id', { count: 'exact', head: true }).eq('follower_id', user.id),
        supabase.from('user_follows').select('id', { count: 'exact', head: true }).eq('following_id', user.id),
      ]);

      if (activeUserIdRef.current !== userId) return;
      setTicketsCount(ticketsRes.count || 0);
      const totalFollowing = (artRes.count || 0) + (orgRes.count || 0) + (userFollowingRes.count || 0);
      setFollowingCount(totalFollowing);
      setFollowersCount(userFollowersRes.count || 0);
    } catch {
      // En cas d'erreur de requête isolée, conserver l'état actuel
    }
  }, [user]);

  useEffect(() => {
    let isCurrent = true;

    if (!user) {
      setMyEvents([]);
      setTicketsCount(0);
      setFollowingCount(0);
      setFollowersCount(0);
      setInvitations([]);
      setResponding(null);
      setLoading(false);
      return () => {
        isCurrent = false;
      };
    }

    const cached = getInitialMyEvents(user.id);
    setMyEvents(cached);
    setTicketsCount(0);
    setFollowingCount(0);
    setFollowersCount(0);
    setInvitations([]);
    setResponding(null);
    setLoading(cached.length === 0 && (user.role === 'organizer' || user.role === 'artist'));

    supabase
      .from('events')
      .select('*')
      .eq('organizer_user_id', user.id)
      .order('created_at', { ascending: false })
      .then(
        ({ data }) => {
          if (!isCurrent) return;
          const list = (data as Event[]) || [];
          setMyEvents(list);
          try {
            localStorage.setItem(`gba_my_events_${user.id}`, JSON.stringify(list));
          } catch {
            // Storage quota
          }
          setLoading(false);
        },
        () => {
          if (isCurrent) setLoading(false);
        }
      );

    refreshSilentCounts();

    fetchPendingInvitations(user.id)
      .then((items) => {
        if (isCurrent) setInvitations(items);
      })
      .catch(() => {
        if (isCurrent) setInvitations([]);
      });

    return () => {
      isCurrent = false;
    };
  }, [user, refreshSilentCounts]);

  // Polling silencieux en arrière-plan toutes les 3 secondes max et écoute d'événements
  useEffect(() => {
    const handleSync = () => refreshSilentCounts();
    const handleFollowChanged = (e: globalThis.Event) => {
      const custom = e as CustomEvent<{ followerId: string; followingId: string; willFollow: boolean }>;
      if (custom.detail?.followingId === user?.id) {
        setFollowersCount((prev) => Math.max(0, prev + (custom.detail.willFollow ? 1 : -1)));
      }
      refreshSilentCounts();
    };

    window.addEventListener('gba-user-follow-changed', handleFollowChanged);
    window.addEventListener('gba-follows-updated', handleSync);
    window.addEventListener('gba-ticket-booked', handleSync);

    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        refreshSilentCounts();
      }
    }, 20000);

    return () => {
      window.removeEventListener('gba-user-follow-changed', handleFollowChanged);
      window.removeEventListener('gba-follows-updated', handleSync);
      window.removeEventListener('gba-ticket-booked', handleSync);
      clearInterval(interval);
    };
  }, [refreshSilentCounts, user?.id]);

  const handleRespond = async (invId: string, status: 'accepted' | 'declined') => {
    const requestUserId = user?.id;
    if (!requestUserId) return;

    setResponding(invId);
    try {
      await respondToInvitation(invId, status);
      if (activeUserIdRef.current !== requestUserId) return;
      setInvitations((current) => current.filter((invitation) => invitation.id !== invId));
      refreshProfile();
      onToast({
        message: status === 'accepted' ? t('profile', 'invitationAccepted') : t('profile', 'invitationDeclined'),
        type: 'success',
      });
    } catch {
      if (activeUserIdRef.current === requestUserId) {
        onToast({ message: t('profile', 'invitationError'), type: 'error' });
      }
    } finally {
      if (activeUserIdRef.current === requestUserId) setResponding(null);
    }
  };

  if (!session || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 pb-32">
        <div className="w-24 h-24 rounded-full bg-[#6600FF]/10 flex items-center justify-center mb-6">
          <Calendar className="w-12 h-12 text-[#6600FF]" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#1A1A2E] dark:text-white mb-2">
          {t('profile', 'welcomeTitle')}
        </h1>
        <p className="text-gray-500 text-center mb-8 max-w-xs text-sm">
          {t('profile', 'welcomeSubtitle')}
        </p>
        <button type="button" onClick={onLogin} className={`btn-purple min-h-[44px] px-8 py-3.5 max-w-xs w-full rounded-full font-bold ${PROFILE_FOCUS_RING}`}>
          {t('profile', 'loginButton')}
        </button>
      </div>
    );
  }

  if (loading && myEvents.length === 0 && !user.bio) {
    return <ProfileScreenSkeleton />;
  }

  const plural = ticketsCount > 1 ? 's' : '';

  return (
    <div className="w-full">
      <div className="max-w-2xl md:max-w-3xl lg:max-w-4xl mx-auto">
        {/* Barre d'en-tête supérieure avec bouton Paramètres Stratégique */}
        <div className="px-5 pt-safe-header flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-lg font-black text-[#17131D] dark:text-white tracking-tight">
              {t('profile', 'mySpace')}
            </span>
          </div>

          {/* Bouton Paramètres Système Stratégique (En haut à droite de l'écran Profil) */}
          <button
            id="profile-strategic-settings-btn"
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label={t('profile', 'openSettingsAria')}
            className={`w-11 h-11 rounded-full bg-white/90 dark:bg-white/10 backdrop-blur-xl border border-black/5 dark:border-white/10 shadow-xs flex items-center justify-center text-[#1A1A2E] dark:text-white hover:text-[#6600FF] active:scale-90 transition-all cursor-pointer ${PROFILE_FOCUS_RING}`}
            title={t('profile', 'settingsTitle')}
          >
            <Settings className="w-5 h-5 transition-transform hover:rotate-45" />
          </button>
        </div>

        {/* Composant Header Profil modernisé */}
        <ProfileHeader
          profile={user}
          eventsCount={myEvents.length}
          ticketsCount={ticketsCount}
          followersCount={followersCount}
          followingCount={effectiveFollowingCount}
          onEditClick={() => setEditOpen(true)}
          onAvatarClick={() => setPictureModalOpen(true)}
          onOpenQR={() => setQrOpen(true)}
          onOpenSubscriptions={onOpenSubscriptions}
          onOpenTickets={onOpenTickets}
        />

        {/* Accès rapide Espace Organisateur / Artiste (Bannière moderne) */}
        {isCreator && (
          <div className="px-5 mt-2">
            <button
              type="button"
              onClick={onOrganizerDashboard}
              className="w-full min-h-[64px] p-4 rounded-[2rem] bg-gradient-to-r from-[#6600FF] via-[#7C3AED] to-[#9333EA] text-white flex items-center justify-between shadow-[0_12px_28px_rgba(102,0,255,0.25)] active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#6600FF]"
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shrink-0">
                  {user.role === 'artist' ? <Music2 className="w-6 h-6" /> : <Layers className="w-6 h-6" />}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="font-black text-sm tracking-tight">
                      {user.role === 'artist' ? t('profile', 'artistSpace') : t('profile', 'organizerDashboard')}
                    </p>
                    <span className="px-1.5 py-0.5 rounded-full bg-white/25 text-[9px] font-black uppercase">
                      {t('profile', 'adminBadge')}
                    </span>
                  </div>
                  <p className="text-xs text-white/80">
                    {t('profile', 'manageTicketsCollab')}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-white/80" />
            </button>
          </div>
        )}

        {/* Segmented Control iOS pour organiser la page profil sans fouillis */}
        <div className="px-5 mt-6">
          <div role="group" aria-label={t('profile', 'mySpace')} className="p-1 bg-gray-200/70 dark:bg-white/10 rounded-2xl flex items-center">
            <button
              type="button"
              onClick={() => setActiveTab(isCreator ? 'events' : 'tickets')}
              aria-pressed={(isCreator && activeTab === 'events') || (!isCreator && activeTab === 'tickets')}
              className={`flex-1 min-h-[44px] px-2 py-2.5 ${PROFILE_FOCUS_RING} rounded-xl text-xs font-bold transition-all ${
                (isCreator && activeTab === 'events') || (!isCreator && activeTab === 'tickets')
                  ? 'bg-white dark:bg-[#6600FF] text-[#17131D] dark:text-white shadow-xs'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-900'
              }`}
            >
              {isCreator
                ? t('profile', 'myEventsTab').replace('{count}', String(myEvents.length))
                : t('profile', 'myTicketsTab').replace('{count}', String(ticketsCount))}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('invitations')}
              aria-pressed={activeTab === 'invitations'}
              className={`flex-1 min-h-[44px] px-2 py-2.5 ${PROFILE_FOCUS_RING} rounded-xl text-xs font-bold transition-all relative ${
                activeTab === 'invitations'
                  ? 'bg-white dark:bg-[#6600FF] text-[#17131D] dark:text-white shadow-xs'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-900'
              }`}
            >
              {t('profile', 'invitationsTab')}
              {invitations.length > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[9px] font-black">
                  {invitations.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('activity')}
              aria-pressed={activeTab === 'activity'}
              className={`flex-1 min-h-[44px] px-2 py-2.5 ${PROFILE_FOCUS_RING} rounded-xl text-xs font-bold transition-all ${
                activeTab === 'activity'
                  ? 'bg-white dark:bg-[#6600FF] text-[#17131D] dark:text-white shadow-xs'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-900'
              }`}
            >
              {t('profile', 'shortcutsTab')}
            </button>
          </div>
        </div>

        {/* CONTENU ONGLET 1 : Mes Billets (Pour participants / attendees) */}
        {!isCreator && activeTab === 'tickets' && (
          <div className="px-5 mt-5 space-y-4 animate-fade-in">
            {ticketsCount > 0 ? (
              <div className="rounded-[2.2rem] bg-white dark:bg-[#1A1829] p-6 text-center border border-black/[0.05] dark:border-white/[0.08] shadow-xs">
                <div className="w-14 h-14 rounded-2xl bg-[#6600FF]/10 text-[#6600FF] flex items-center justify-center mx-auto mb-3">
                  <Ticket className="w-7 h-7" />
                </div>
                <p className="text-base font-extrabold text-[#17131D] dark:text-white">
                  {t('profile', 'ticketsActive').replace('{count}', String(ticketsCount)).replace('{plural}', plural)}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-xs mx-auto">
                  {t('profile', 'ticketsActiveDesc')}
                </p>
                {onOpenTickets && (
                  <button
                    type="button"
                    onClick={onOpenTickets}
                    className={`mt-4 min-h-[44px] px-6 py-2.5 rounded-full bg-[#6600FF] text-white text-xs font-bold hover:bg-[#5800DC] shadow-purple transition-all inline-flex items-center gap-1.5 cursor-pointer ${PROFILE_FOCUS_RING}`}
                  >
                    <QrCode className="w-4 h-4" /> {t('profile', 'viewAllTickets')}
                  </button>
                )}
              </div>
            ) : (
              <div className="rounded-[2.2rem] bg-white dark:bg-[#1A1829] p-8 text-center border border-black/[0.05] dark:border-white/[0.08] shadow-xs">
                <div className="w-14 h-14 rounded-2xl bg-[#6600FF]/10 text-[#6600FF] flex items-center justify-center mx-auto mb-3">
                  <Ticket className="w-7 h-7" />
                </div>
                <p className="text-base font-extrabold text-[#17131D] dark:text-white">
                  {t('profile', 'noTickets')}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-xs mx-auto">
                  {t('profile', 'noTicketsDesc')}
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/explore')}
                  className={`mt-4 min-h-[44px] px-6 py-2.5 rounded-full bg-[#6600FF] text-white text-xs font-bold hover:bg-[#5800DC] shadow-purple transition-all inline-flex items-center gap-1.5 cursor-pointer ${PROFILE_FOCUS_RING}`}
                >
                  {t('profile', 'emptyTicketsAction')}
                </button>
              </div>
            )}
          </div>
        )}

        {/* CONTENU ONGLET 1 : Mes Événements (Pour créateurs / artistes / organisateurs) */}
        {isCreator && activeTab === 'events' && (
          <div className="px-5 mt-5 space-y-4 animate-fade-in">
            {loading ? (
              <div className="grid grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <EventCardSkeleton key={i} />
                ))}
              </div>
            ) : myEvents.length === 0 ? (
              <div className="rounded-[2.2rem] bg-white dark:bg-[#1A1829] p-8 text-center border border-black/[0.05] dark:border-white/[0.08] shadow-xs">
                <div className="w-14 h-14 rounded-2xl bg-[#6600FF]/10 text-[#6600FF] flex items-center justify-center mx-auto mb-3">
                  <Calendar className="w-7 h-7" />
                </div>
                <p className="text-base font-extrabold text-[#17131D] dark:text-white">
                  {t('profile', 'noEvents')}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-xs mx-auto">
                  {t('profile', 'noEventsDesc')}
                </p>
                {isCreator && (
                  <button
                    type="button"
                    onClick={onOrganizerDashboard}
                    className={`mt-4 min-h-[44px] px-5 py-2.5 rounded-full bg-[#6600FF] text-white text-xs font-bold hover:bg-[#5800DC] shadow-purple transition-all inline-flex items-center gap-1.5 ${PROFILE_FOCUS_RING}`}
                  >
                    <PlusCircle className="w-4 h-4" /> {t('profile', 'createFirstEvent')}
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
                {myEvents.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    onClick={() => onEventClick(event)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* CONTENU ONGLET 2 : Invitations */}
        {activeTab === 'invitations' && (
          <div className="px-5 mt-5 space-y-3 animate-fade-in">
            {invitations.length === 0 ? (
              <div className="rounded-[2.2rem] bg-white dark:bg-[#1A1829] p-8 text-center border border-black/[0.05] dark:border-white/[0.08] shadow-xs">
                <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-white/10 text-gray-400 flex items-center justify-center mx-auto mb-3">
                  <UserCheck className="w-7 h-7" />
                </div>
                <p className="text-sm font-extrabold text-[#17131D] dark:text-white">
                  {t('profile', 'noInvitations')}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  {t('profile', 'noInvitationsDesc')}
                </p>
              </div>
            ) : (
              invitations.map((inv) => (
                <div
                  key={inv.id}
                  className="p-4 rounded-[2rem] bg-white dark:bg-[#1A1829] border border-black/[0.05] dark:border-white/[0.08] shadow-xs"
                >
                  <div className="flex items-center gap-3.5">
                    <img
                      src={inv.event?.cover_url || ''}
                      alt=""
                      className="w-14 h-14 rounded-2xl object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-extrabold text-[#17131D] dark:text-white text-sm truncate">
                        {inv.event?.title}
                      </p>
                      <p className="text-xs text-[#6600FF] font-semibold mt-0.5">
                        {inv.role === 'performer' ? t('profile', 'invitedArtist') : t('profile', 'coOrganizer')}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3.5 pt-3 border-t border-black/[0.05] dark:border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => handleRespond(inv.id, 'accepted')}
                      disabled={responding === inv.id}
                      aria-busy={responding === inv.id}
                      className={`flex-1 min-h-[44px] py-2.5 rounded-xl bg-[#6600FF] text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all disabled:opacity-50 ${PROFILE_FOCUS_RING}`}
                    >
                      {responding === inv.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <Check className="w-4 h-4" /> {t('profile', 'accept')}
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRespond(inv.id, 'declined')}
                      disabled={responding === inv.id}
                      aria-busy={responding === inv.id}
                      className={`flex-1 min-h-[44px] py-2.5 rounded-xl bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all disabled:opacity-50 ${PROFILE_FOCUS_RING}`}
                    >
                      <X className="w-4 h-4" /> {t('profile', 'decline')}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* CONTENU ONGLET 3 : Raccourcis & Hub */}
        {activeTab === 'activity' && (
          <div className="px-5 mt-5 space-y-3 animate-fade-in">
            <div className="rounded-[2.2rem] bg-white dark:bg-[#1A1829] border border-black/[0.05] dark:border-white/[0.08] overflow-hidden divide-y divide-black/[0.04] dark:divide-white/[0.06] shadow-xs">
              {/* Abonnements */}
              <button
                type="button"
                onClick={() => onOpenSubscriptions()}
                className={`w-full min-h-[64px] p-4 flex items-center justify-between hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors text-left ${PROFILE_FOCUS_RING}`} 
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-pink-500/10 text-pink-500 flex items-center justify-center">
                    <Heart className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#17131D] dark:text-white">
                      {t('profile', 'myArtistsSubscriptions')}
                    </p>
                    <p className="text-xs text-gray-400">
                      {t('profile', 'notificationsNextDates')}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>

              {/* Alertes de billets */}
              <button
                type="button"
                onClick={onOpenNotificationSettings}
                className={`w-full min-h-[64px] p-4 flex items-center justify-between hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors text-left ${PROFILE_FOCUS_RING}`} 
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-[#6600FF] flex items-center justify-center">
                    <BellRing className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#17131D] dark:text-white">
                      {t('profile', 'ticketReminders')}
                    </p>
                    <p className="text-xs text-gray-400">
                      {t('profile', 'accessAlerts')}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>

              {/* Intelligence Artificielle */}
              <button
                type="button"
                onClick={onOpenAISettings}
                className={`w-full min-h-[64px] p-4 flex items-center justify-between hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors text-left ${PROFILE_FOCUS_RING}`} 
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#6600FF] to-[#A855F7] text-white flex items-center justify-center">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#17131D] dark:text-white">
                      {t('profile', 'aiGemini')}
                    </p>
                    <p className="text-xs text-gray-400">
                      {t('profile', 'aiAssistant')}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>

              {/* Paramètres de l'application */}
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className={`w-full min-h-[64px] p-4 flex items-center justify-between hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors text-left ${PROFILE_FOCUS_RING}`} 
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gray-500/10 text-gray-600 dark:text-gray-300 flex items-center justify-center">
                    <Settings className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#17131D] dark:text-white">
                      {t('profile', 'controlCenter')}
                    </p>
                    <p className="text-xs text-gray-400">
                      {t('profile', 'themeLangSecurity')}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modale d'édition de profil */}
      <EditProfileModal open={editOpen} onClose={() => setEditOpen(false)} onToast={onToast} />

      {/* Modale de gestion, recadrage et redimensionnement photo de profil */}
      <ProfilePictureModal
        open={pictureModalOpen}
        onClose={() => setPictureModalOpen(false)}
        onToast={onToast}
      />

      {/* Modale Paramètres Système Stratégique */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenAISettings={onOpenAISettings}
        onOpenNotifications={onOpenNotifications}
        onOpenNotificationSettings={onOpenNotificationSettings}
        onEditProfile={() => setEditOpen(true)}
      />

      {/* Modale Pass QR personnel */}
      <Modal open={qrOpen} onClose={() => setQrOpen(false)} title={t('profile', 'memberPass')}>
        <div className="p-6 text-center space-y-4">
          <div className="w-48 h-48 mx-auto bg-white p-4 rounded-3xl border-2 border-dashed border-[#6600FF]/30 flex items-center justify-center shadow-lg">
            <QrCode className="w-40 h-40 text-[#17131D]" />
          </div>
          <div>
            <p className="font-extrabold text-base text-[#17131D] dark:text-white">
              {user.name}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">
              {t('profile', 'memberId').replace('{id}', user.id.slice(0, 8).toUpperCase())}
            </p>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 max-w-xs mx-auto leading-relaxed">
            {t('profile', 'qrDesc')}
          </p>
          <button
            type="button"
            onClick={() => setQrOpen(false)}
            className={`w-full min-h-[44px] py-3.5 rounded-2xl bg-[#6600FF] text-white font-bold text-sm ${PROFILE_FOCUS_RING}`}
          >
            {t('profile', 'closePass')}
          </button>
        </div>
      </Modal>
    </div>
  );
}
