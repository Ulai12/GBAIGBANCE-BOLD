import { useState, useEffect, useCallback, useId, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, Music2, Building2, Users, Heart, LogIn, Sparkles, UserCheck } from 'lucide-react';
import { useApp } from '@/hooks/useApp';
import { useFavorites } from '@/contexts/FavoritesContext';
import { supabase } from '@/services/supabase';
import {
  fetchFollowedArtists,
  fetchFollowedOrganizations,
  fetchFollowingUsers,
  fetchFollowersUsers,
  isRealArtist,
  isRealOrganization,
  isRealProfile,
} from '@/services/events';
import {
  getCachedSubscriptionsMemory,
  setCachedSubscriptionsMemory,
  clearCachedSubscriptions,
} from '@/services/cache';
import { ArtistCard } from '@/components/ArtistCard';
import { OrganizerCard } from '@/components/OrganizerCard';
import { SubscriptionsScreenSkeleton } from '@/components/Skeleton';
import { UserAvatar } from '@/components/UserAvatar';
import type { Artist, Organization, Profile } from '@/types';

export { clearCachedSubscriptions };

interface SubscriptionsScreenProps {
  onBack: () => void;
  onArtistClick: (artist: Artist) => void;
  onOrganizationClick: (org: Organization) => void;
  onUserClick: (profile: Profile) => void;
  onLogin?: () => void;
  initialTab?: 'artists' | 'organizers' | 'users' | 'followers';
}
type Tab = 'artists' | 'organizers' | 'users' | 'followers';

export function SubscriptionsScreen({
  onBack,
  onArtistClick,
  onOrganizationClick,
  onUserClick,
  onLogin,
  initialTab,
}: SubscriptionsScreenProps) {
  const { user, t } = useApp();
  const [searchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const validTabs: Tab[] = ['artists', 'organizers', 'users', 'followers'];
  const queryTab: Tab | null = requestedTab && validTabs.includes(requestedTab as Tab)
    ? (requestedTab as Tab)
    : null;
  const { followedArtistIds, followedOrgIds, followedUserIds } = useFavorites();
  const [tab, setTab] = useState<Tab>(() =>
    queryTab || (initialTab && validTabs.includes(initialTab) ? initialTab : 'artists'),
  );

  const cachedSub = user ? getCachedSubscriptionsMemory(user.id) : null;
  const hasCache = Boolean(cachedSub);
  const [artists, setArtists] = useState<Artist[]>(() => (hasCache ? cachedSub!.artists : []));
  const [orgs, setOrgs] = useState<Organization[]>(() => (hasCache ? cachedSub!.orgs : []));
  const [users, setUsers] = useState<Profile[]>(() => (hasCache ? cachedSub!.users : []));
  const [followers, setFollowers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(!hasCache);
  const [loadError, setLoadError] = useState(false);
  const currentUserId = user?.id ?? null;
  const previousUserIdRef = useRef<string | null>(currentUserId);
  const requestIdRef = useRef(0);
  const tabListId = useId();
  const tabButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (previousUserIdRef.current === currentUserId) return;
    previousUserIdRef.current = currentUserId;
    requestIdRef.current += 1;

    const nextCache = currentUserId ? getCachedSubscriptionsMemory(currentUserId) : null;
    setArtists(nextCache?.artists ?? []);
    setOrgs(nextCache?.orgs ?? []);
    setUsers(nextCache?.users ?? []);
    setFollowers([]);
    setLoadError(false);
    setLoading(true);
  }, [currentUserId]);

  useEffect(() => () => {
    requestIdRef.current += 1;
  }, []);

  useEffect(() => {
    if (queryTab) {
      setTab(queryTab);
    }
  }, [queryTab]);

  useEffect(() => {
    const handleSignedOut = () => {
      requestIdRef.current += 1;
      previousUserIdRef.current = null;
      clearCachedSubscriptions();
      setArtists([]);
      setOrgs([]);
      setUsers([]);
      setFollowers([]);
      setLoadError(false);
      setLoading(false);
    };
    window.addEventListener('gba-user-signed-out', handleSignedOut);
    return () => {
      window.removeEventListener('gba-user-signed-out', handleSignedOut);
    };
  }, []);

  const refreshSubscriptions = useCallback(() => {
    const requestId = ++requestIdRef.current;
    const requestedUserId = currentUserId;
    const isCurrentRequest = () =>
      requestId === requestIdRef.current &&
      requestedUserId === previousUserIdRef.current;

    if (!requestedUserId) {
      const artIds = Array.from(followedArtistIds);
      const orgIds = Array.from(followedOrgIds);
      const uIds = Array.from(followedUserIds);
      if (artIds.length === 0 && orgIds.length === 0 && uIds.length === 0) {
        if (!isCurrentRequest()) return;
        setArtists([]);
        setOrgs([]);
        setUsers([]);
        setFollowers([]);
        setLoadError(false);
        setLoading(false);
        return;
      }
      Promise.all([
        artIds.length > 0 ? supabase.from('artists').select('*').in('id', artIds) : Promise.resolve({ data: [] }),
        orgIds.length > 0 ? supabase.from('organizations').select('*').in('id', orgIds) : Promise.resolve({ data: [] }),
        uIds.length > 0 ? supabase.from('public_profiles').select('*').in('id', uIds) : Promise.resolve({ data: [] }),
      ])
        .then(([artRes, orgRes, uRes]) => {
          if (!isCurrentRequest()) return;
          setArtists(((artRes.data as Artist[]) || []).filter(isRealArtist));
          setOrgs(((orgRes.data as Organization[]) || []).filter(isRealOrganization));
          setUsers(((uRes.data as Profile[]) || []).filter(isRealProfile));
          setLoadError(false);
        })
        .catch(() => {
          if (isCurrentRequest()) setLoadError(true);
        })
        .finally(() => {
          if (isCurrentRequest()) setLoading(false);
        });
      return;
    }

    Promise.all([
      fetchFollowedArtists(requestedUserId),
      fetchFollowedOrganizations(requestedUserId),
      fetchFollowingUsers(requestedUserId),
      fetchFollowersUsers(requestedUserId),
    ])
      .then(([a, o, u, f]) => {
        if (!isCurrentRequest()) return;
        const cleanA = a.filter(isRealArtist);
        const cleanO = o.filter(isRealOrganization);
        const cleanU = u.filter(isRealProfile);
        const cleanF = f.filter(isRealProfile);
        setArtists(cleanA);
        setOrgs(cleanO);
        setUsers(cleanU);
        setFollowers(cleanF);
        setCachedSubscriptionsMemory(requestedUserId, {
          artists: cleanA,
          orgs: cleanO,
          users: cleanU,
        });
        setLoadError(false);
      })
      .catch(() => {
        if (isCurrentRequest()) setLoadError(true);
      })
      .finally(() => {
        if (isCurrentRequest()) setLoading(false);
      });
  }, [currentUserId, followedArtistIds, followedOrgIds, followedUserIds]);

  useEffect(() => {
    refreshSubscriptions();
  }, [refreshSubscriptions]);

  // Écoute des événements système de mise à jour des abonnements pour une synchronisation immédiate
  useEffect(() => {
    const handleFollowChange = () => {
      clearCachedSubscriptions();
      refreshSubscriptions();
    };
    window.addEventListener('gba-user-follow-changed', handleFollowChange);
    window.addEventListener('gba-follows-updated', handleFollowChange);
    return () => {
      window.removeEventListener('gba-user-follow-changed', handleFollowChange);
      window.removeEventListener('gba-follows-updated', handleFollowChange);
    };
  }, [refreshSubscriptions]);

  // Polling silencieux 3s ultra-réactif (uniquement si page active/visible)
  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        refreshSubscriptions();
      }
    }, 20000);

    const handleFocusSync = () => {
      clearCachedSubscriptions();
      refreshSubscriptions();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') handleFocusSync();
    };

    window.addEventListener('focus', handleFocusSync);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocusSync);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [refreshSubscriptions]);

  if (previousUserIdRef.current !== currentUserId) {
    return <SubscriptionsScreenSkeleton />;
  }

  if (!user && artists.length === 0 && orgs.length === 0 && users.length === 0 && followers.length === 0 && !loading && !loadError) {
    return (
      <div className="min-h-screen pb-32">
        <div className="sticky top-0 z-20 bg-white/85 dark:bg-[#14121E]/85 backdrop-blur-xl border-b border-black/[0.05] dark:border-white/[0.08]">
          <div className="max-w-md mx-auto px-5 pt-safe-header pb-4 flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label={t('settings', 'subscriptions.back')}
              className="h-11 w-11 min-h-[44px] min-w-[44px] rounded-full bg-gray-100 dark:bg-white/10 flex items-center justify-center active:scale-90 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#14121E]"
            >
              <ChevronLeft className="w-5 h-5 text-[#1A1A2E] dark:text-white" />
            </button>
            <h1 className="text-base font-black text-[#17131D] dark:text-white">{t('settings', 'subscriptions.title')}</h1>
          </div>
        </div>

        <div className="max-w-md mx-auto px-6 py-20 text-center">
          <div className="w-20 h-20 rounded-3xl bg-[#6600FF]/10 dark:bg-[#6600FF]/20 text-[#6600FF] dark:text-[#A78BFA] flex items-center justify-center mx-auto mb-4">
            <Heart className="w-10 h-10" />
          </div>
          <h2 className="text-xl font-black text-[#17131D] dark:text-white mb-2">
            {t('settings', 'subscriptions.guestTitle')}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-6 max-w-xs mx-auto leading-relaxed">
            {t('settings', 'subscriptions.guestDescription')}
          </p>
          {onLogin && (
            <button
              type="button"
              onClick={onLogin}
              className="min-h-[44px] px-6 py-3 rounded-full bg-[#6600FF] text-white font-black text-xs inline-flex items-center gap-2 shadow-md hover:bg-[#5200cc] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#14121E]"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" /> {t('settings', 'subscriptions.loginToManage')}
            </button>
          )}
        </div>
      </div>
    );
  }

  if (loading && !hasCache) {
    return <SubscriptionsScreenSkeleton />;
  }

  const tabs: { id: Tab; label: string; icon: typeof Music2; count: number }[] = [
    { id: 'artists', label: t('settings', 'subscriptions.artists') || 'Artistes', icon: Music2, count: artists.length },
    { id: 'organizers', label: t('settings', 'subscriptions.organizers') || 'Organisateurs', icon: Building2, count: orgs.length },
    { id: 'users', label: t('settings', 'subscriptions.users') || 'Abonnements', icon: Users, count: users.length },
    { id: 'followers', label: t('settings', 'subscriptions.followers'), icon: UserCheck, count: followers.length },
  ];

  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = tabs.length - 1;

    if (nextIndex === null) return;
    event.preventDefault();
    setTab(tabs[nextIndex].id);
    tabButtonRefs.current[nextIndex]?.focus();
  };

  return (
    <div className="min-h-screen bg-transparent">
      <div className="sticky top-0 z-20 bg-white/85 dark:bg-[#14121E]/85 backdrop-blur-xl border-b border-black/[0.05] dark:border-white/[0.08]">
        <div className="max-w-3xl lg:max-w-5xl mx-auto px-5 pt-safe-header pb-4 flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label={t('settings', 'subscriptions.back')}
            className="h-11 w-11 min-h-[44px] min-w-[44px] rounded-full bg-gray-100 dark:bg-white/10 flex items-center justify-center active:scale-90 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#14121E]"
          >
            <ChevronLeft className="w-5 h-5 text-[#1A1A2E] dark:text-white" />
          </button>
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-[#6600FF] dark:text-[#A78BFA]" />
            <h1 className="text-lg font-extrabold text-[#1A1A2E] dark:text-white">
              {t('settings', 'subscriptions.title')}
            </h1>
          </div>
        </div>

        {!user && (
          <div className="max-w-3xl lg:max-w-5xl mx-auto px-5 pb-2">
            <div className="flex items-center gap-2 p-2.5 rounded-2xl bg-[#6600FF]/10 dark:bg-[#6600FF]/20 text-[#6600FF] dark:text-[#A78BFA] text-xs font-semibold">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span className="flex-1">{t('settings', 'subscriptions.localOnly')}</span>
              {onLogin && (
                <button
                  type="button"
                  onClick={onLogin}
                  className="min-h-[44px] px-3 py-2 rounded-full bg-[#6600FF] text-white text-[10px] font-black shrink-0 hover:bg-[#5200cc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#14121E]"
                >
                  {t('settings', 'subscriptions.sync')}
                </button>
              )}
            </div>
          </div>
        )}

        <div
          role="tablist"
          aria-label={t('settings', 'subscriptions.tabsLabel')}
          className="max-w-3xl lg:max-w-5xl mx-auto min-w-0 px-5 pb-3 flex gap-2 overflow-x-auto overscroll-x-contain"
        >
          {tabs.map((tb, index) => {
            const Icon = tb.icon;
            const isActive = tab === tb.id;
            return (
              <button
                key={tb.id}
                ref={(element) => { tabButtonRefs.current[index] = element; }}
                type="button"
                id={`${tabListId}-tab-${tb.id}`}
                role="tab"
                aria-selected={isActive}
                aria-controls={`${tabListId}-panel`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => setTab(tb.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={`shrink-0 min-h-[44px] whitespace-nowrap flex items-center gap-1.5 px-3 py-2.5 rounded-full text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#14121E] ${
                  isActive
                    ? 'bg-[#6600FF] text-white shadow-xs'
                    : 'bg-white dark:bg-white/10 text-gray-500 dark:text-gray-400 border border-black/5 dark:border-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tb.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                    isActive ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {tb.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        id={`${tabListId}-panel`}
        role="tabpanel"
        aria-labelledby={`${tabListId}-tab-${tab}`}
        tabIndex={0}
        className="max-w-3xl lg:max-w-5xl mx-auto px-5 py-4 pb-32 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#14121E]"
      >
        {loadError && (
          <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200/70 dark:border-red-400/20 bg-red-50 dark:bg-red-400/10 px-4 py-3">
            <p className="text-xs font-medium text-red-700 dark:text-red-300">{t('settings', 'subscriptions.loadError')}</p>
            <button
              type="button"
              onClick={refreshSubscriptions}
              className="min-h-[44px] px-3 py-2 rounded-full text-xs font-bold text-red-700 dark:text-red-200 bg-white dark:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF]"
            >
              {t('settings', 'subscriptions.retry')}
            </button>
          </div>
        )}
        {tab === 'artists' ? (
          artists.length === 0 ? (
            <EmptyState
              icon={Music2}
              title={t('settings', 'subscriptions.noArtists')}
              description={t('settings', 'subscriptions.noArtistsDesc')}
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {artists.map((artist) => (
                <ArtistCard key={artist.id} artist={artist} onClick={() => onArtistClick(artist)} />
              ))}
            </div>
          )
        ) : tab === 'organizers' ? (
          orgs.length === 0 ? (
            <EmptyState
              icon={Building2}
              title={t('settings', 'subscriptions.noOrganizers')}
              description={t('settings', 'subscriptions.noOrganizersDesc')}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {orgs.map((org) => (
                <OrganizerCard key={org.id} organization={org} onClick={() => onOrganizationClick(org)} />
              ))}
            </div>
          )
        ) : tab === 'followers' ? (
          followers.length === 0 ? (
            <EmptyState
              icon={UserCheck}
              title={t('settings', 'subscriptions.noFollowers')}
              description={t('settings', 'subscriptions.noFollowersDesc')}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {followers.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onUserClick(f)}
                  className="w-full min-h-[68px] card p-4 flex items-center gap-3 hover:shadow-card-hover transition-all text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#14121E]"
                >
                  <UserAvatar
                    id={f.id}
                    src={f.avatar_url}
                    name={f.name}
                    role={f.role}
                    size="md"
                    className="shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-[#1A1A2E] dark:text-white text-sm truncate">{f.name}</p>
                    <p className="break-words text-xs text-gray-500 dark:text-gray-400">
                      {f.city || t('settings', 'subscriptions.cityUnavailable')}
                      {f.bio ? ` · ${f.bio.slice(0, 40)}${f.bio.length > 40 ? '...' : ''}` : ''}
                    </p>
                  </div>
                  <ChevronLeft className="w-4 h-4 text-gray-300 dark:text-gray-600 rotate-180 shrink-0" />
                </button>
              ))}
            </div>
          )
        ) : users.length === 0 ? (
          <EmptyState
            icon={Users}
            title={t('settings', 'subscriptions.noUsers')}
            description={t('settings', 'subscriptions.noUsersDesc')}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {users.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => onUserClick(u)}
                className="w-full min-h-[68px] card p-4 flex items-center gap-3 hover:shadow-card-hover transition-all text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#14121E]"
              >
                <UserAvatar
                  id={u.id}
                  src={u.avatar_url}
                  name={u.name}
                  role={u.role}
                  size="md"
                  className="shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1">
                    <p className="font-bold text-[#1A1A2E] dark:text-white text-sm truncate">{u.name}</p>
                  </div>
                  <p className="break-words text-xs text-gray-500 dark:text-gray-400">
                    {u.city || t('settings', 'subscriptions.cityUnavailable')}
                    {u.bio ? ` · ${u.bio.slice(0, 40)}${u.bio.length > 40 ? '...' : ''}` : ''}
                  </p>
                </div>
                <ChevronLeft className="w-4 h-4 text-gray-300 dark:text-gray-600 rotate-180 shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }: { icon: typeof Music2; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-16 text-center sm:py-20">
      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-sm dark:bg-white/10 dark:shadow-none">
        <Icon className="h-10 w-10 text-gray-300 dark:text-gray-500" aria-hidden="true" />
      </div>
      <p className="mb-1 text-base font-bold text-[#1A1A2E] dark:text-white">{title}</p>
      <p className="max-w-xs text-sm text-gray-500 dark:text-gray-400">{description}</p>
    </div>
  );
}
