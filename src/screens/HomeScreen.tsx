import { lazy, Suspense, useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Search,
  Music, PartyPopper, Mic, GraduationCap, Palette, Theater,
  Landmark, Lock, Sparkles, ChevronRight,
  Settings, Gift, Navigation, Flame, Building2, Briefcase, Trophy, Heart,
  CalendarDays, Sparkles as SparklesIcon, Timer,
} from 'lucide-react';
import { EventCard } from '@/components/EventCard';
import { NearbyEventTile } from '@/components/NearbyEventTile';
import { TrendingDeck } from '@/components/TrendingDeck';
import { FeaturedCarousel } from '@/components/FeaturedCarousel';
import {
  EventCardSkeleton,
  FeaturedCarouselSkeleton,
  TrendingDeckSkeleton,
} from '@/components/Skeleton';
import { EmptyState } from '@/components/EmptyState';
import { NotificationBell } from '@/components/NotificationBell';
import type { SeeMoreSectionType } from '@/components/SeeMoreModal';
import { UserAvatar } from '@/components/UserAvatar';
import { useNavigate } from 'react-router-dom';
import { useApp } from '@/hooks/useApp';
import { useFavorites } from '@/contexts/FavoritesContext';
import { MAIN_CATEGORIES, eventMatchesCategoryFilter, hydrateEventCategories } from '@/constants';
import type { ToastData } from '@/components/Toast';
import { haptic } from '@/hooks/useHaptics';
import {
  fetchDiscoveryEvents, fetchEventsByCategory, fetchFeaturedArtists, fetchVerifiedOrganizations,
  fetchPlatformStats, isEventTerminated, isEventActive, isRealEvent,
  subscribeToGlobalEventsLive, subscribeToPlatformStatsLive,
  type PlatformStats,
} from '@/services/events';
import { checkFollowedArtistsNewDates } from '@/services/eventReminderService';
import { getCachedHomeData, saveCachedHomeData, hydrateHomeFromIndexedDB } from '@/services/cache';
import { coreDiscoverIds } from '@/lib/rust-core';
import {
  calculateDistanceKm,
  getCurrentUserLocation,
  getEventCoordinates,
  LOME_CENTER,
  type UserLocationState,
} from '@/utils/geo';
import type { Event, Artist, Organization } from '@/types';
import { isRealArtist, isRealOrganization } from '@/features/events/status';
import type { LucideIcon } from 'lucide-react';

const GbaigbanceStatsDashboard = lazy(() =>
  import('@/components/GbaigbanceStatsDashboard').then((module) => ({
    default: module.GbaigbanceStatsDashboard,
  }))
);

// Chargement différé de la modale Voir Plus pour alléger le bundle initial de HomeScreen
const SeeMoreModal = lazy(() =>
  import('@/components/SeeMoreModal').then((module) => ({
    default: module.SeeMoreModal,
  }))
);

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Music, PartyPopper, Mic, GraduationCap, Palette, Theater, Landmark, Lock,
  Briefcase, Flame, Trophy, Heart, Sparkles,
};

interface HomeScreenProps {
  onEventClick: (event: Event) => void;
  onSearchClick: () => void;
  onOpenNotifications: () => void;
  onProfileClick: () => void;
  onArtistClick?: (artist: Artist) => void;
  onOrganizationClick?: (organization: Organization) => void;
  onToast: (toast: Omit<ToastData, 'id'>) => void;
  onBookEvent?: (event: Event) => void;
  onOpenAIAssistant?: () => void;
  onOpenAISettings?: () => void;
  onOpenSettings?: () => void;
}

export function HomeScreen({
  onEventClick,
  onSearchClick,
  onOpenNotifications,
  onProfileClick,
  onArtistClick,
  onOrganizationClick,
  onBookEvent,
  onOpenAIAssistant,
  onOpenSettings,
  onToast,
}: HomeScreenProps) {
  const navigate = useNavigate();
  const { user, theme, t } = useApp();
  const { likedEventIds, followedArtistIds, followedOrgIds } = useFavorites();

  // Instant 0ms cache loading: read synchronously from memory or storage (exclure immédiatement tout événement terminé à la une)
  const initialCache = getCachedHomeData();
  const [featured, setFeatured] = useState<Event[]>(() =>
    (initialCache.data?.featured || []).filter((e) => !isEventTerminated(e))
  );
  const [trending, setTrending] = useState<Event[]>(initialCache.data?.trending || []);
  const [nearby, setNearby] = useState<Event[]>(initialCache.data?.nearby || []);
  const [weekendEvents, setWeekendEvents] = useState<Event[]>([]);
  const [newestEvents, setNewestEvents] = useState<Event[]>([]);
  const [lastChanceEvents, setLastChanceEvents] = useState<Event[]>([]);
  const [recommendedEvents, setRecommendedEvents] = useState<Event[]>([]);
  const [freeEvents, setFreeEvents] = useState<Event[]>([]);
  const [unmissableEvents, setUnmissableEvents] = useState<Event[]>([]);
  const [artists, setArtists] = useState<Artist[]>((initialCache.data?.artists || []).filter(isRealArtist));
  const [organizations, setOrganizations] = useState<Organization[]>((initialCache.data?.organizations || []).filter(isRealOrganization));
  const [platformStats, setPlatformStats] = useState<PlatformStats | null>(() =>
    initialCache.data?.stats?.analyticsVersion === 2 ? initialCache.data.stats : null
  );
  const [allEvents, setAllEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(!initialCache.hasCache);
  const onToastRef = useRef(onToast);

  useEffect(() => {
    onToastRef.current = onToast;
  });

  // User location for spatial distance calculation
  const [userLocation, setUserLocation] = useState<UserLocationState>({
    latitude: LOME_CENTER.latitude,
    longitude: LOME_CENTER.longitude,
    isActual: false,
    status: 'idle',
    cityName: 'Lomé',
  });

  // Category filter state
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const selectedMainCategory = MAIN_CATEGORIES.find((main) =>
    main.id === selectedCategory || main.subcategories.some((sub) => sub.id === selectedCategory)
  );
  const [categoryEvents, setCategoryEvents] = useState<Event[]>([]);
  const [categoryLoading, setCategoryLoading] = useState(false);

  // Dedicated "Voir plus" modal state
  const [seeMoreType, setSeeMoreType] = useState<SeeMoreSectionType | null>(null);

  // Geolocation request with automatic Lomé fallback
  useEffect(() => {
    getCurrentUserLocation().then((loc) => {
      setUserLocation(loc);
    });
  }, []);

  // IndexedDB background fallback if localStorage was cleared
  useEffect(() => {
    if (!initialCache.hasCache) {
      hydrateHomeFromIndexedDB().then((cached) => {
        if (cached && (cached.featured.length > 0 || cached.nearby.length > 0)) {
          setFeatured((cached.featured || []).filter((e) => !isEventTerminated(e)));
          setTrending(cached.trending);
          setNearby(cached.nearby);
          setArtists((cached.artists || []).filter(isRealArtist));
          setOrganizations((cached.organizations || []).filter(isRealOrganization));
          setPlatformStats(cached.stats?.analyticsVersion === 2 ? cached.stats : null);
          setLoading(false);
        }
      });
    }
  }, [initialCache.hasCache]);

  // Stable background and foreground data refresher
  const refreshHomeData = useCallback(async (silent = true) => {
    if (!silent && !initialCache.hasCache) {
      setLoading(true);
    }

    try {
      // Charger les statistiques en indépendant : une erreur sur les cartes de découverte
      // ne doit pas empêcher la section « GBAIGBANCE en chiffres » de recevoir ses données.
      const statsPromise = fetchPlatformStats().then((stats) => {
        setPlatformStats(stats);
        return stats;
      });
      const [publishedEvents, art, orgs] = await Promise.all([
        fetchDiscoveryEvents(),
        fetchFeaturedArtists(),
        fetchVerifiedOrganizations(),
      ]);
      const stats = await statsPromise;

      // Un seul pool de candidats : toutes les rubriques sont calculées depuis la même source.
      const masterMap = new Map<string, Event>();
      publishedEvents.forEach((event) => {
        if (event && event.id && isRealEvent(event) && event.status === 'published' && !isEventTerminated(event)) {
          masterMap.set(event.id, event);
        }
      });
      const masterEvents = Array.from(masterMap.values());
      setAllEvents(masterEvents);

      const now = Date.now();
      const today = new Date(now);
      const day = today.getDay();
      const daysToFriday = day === 0 ? -2 : day === 6 ? -1 : 5 - day;
      const weekendStart = new Date(today);
      weekendStart.setDate(today.getDate() + daysToFriday);
      weekendStart.setHours(0, 0, 0, 0);
      const weekendEnd = new Date(weekendStart);
      weekendEnd.setDate(weekendStart.getDate() + 3);

      // Apprentissage léger et explicable : les catégories des événements déjà
      // aimés complètent les préférences déclarées, sans transmettre d'identité.
      const learnedCategories = masterEvents
        .filter((event) => likedEventIds.has(event.id))
        .flatMap((event) => [event.category, event.main_category, event.subcategory])
        .map((value) => String(value || '').trim())
        .filter(Boolean);
      const personalizedCategories = Array.from(new Set([
        ...(user?.preferred_genres || []),
        ...learnedCategories,
      ]));

      const discovery = await coreDiscoverIds({
        now_ms: now,
        weekend_start_ms: weekendStart.getTime(),
        weekend_end_ms: weekendEnd.getTime(),
        latitude: userLocation.isActual ? userLocation.latitude : null,
        longitude: userLocation.isActual ? userLocation.longitude : null,
        radius_km: 50,
        preferred_categories: personalizedCategories,
        followed_organizer_ids: Array.from(followedOrgIds),
        followed_artist_ids: Array.from(followedArtistIds),
        liked_event_ids: Array.from(likedEventIds),
        events: masterEvents.map((event) => ({
          id: event.id,
          category: String(event.category || ''),
          main_category: String(event.main_category || ''),
          subcategory: String(event.subcategory || ''),
          title: event.title || '',
          description: event.description || '',
          city: event.city || '',
          attendees: event.attendees_count || 0,
          views: event.views_count || 0,
          likes: event.likes_count || 0,
          recent_likes_count: event.recent_likes_count || 0,
          featured: !!event.is_featured,
          starts_at_ms: event.starts_at ? Date.parse(event.starts_at) : 0,
          created_at_ms: event.created_at ? Date.parse(event.created_at) : 0,
          ends_at_ms: event.ends_at ? Date.parse(event.ends_at) : 0,
          sales_end_at_ms: event.sales_end_at ? Date.parse(event.sales_end_at) : 0,
          active: event.status === 'published',
          terminated: isEventTerminated(event),
          price_min: Number(event.price_min ?? 0),
          is_free: !!event.is_free,
          capacity: Number(event.capacity ?? 0),
          unlimited_capacity: !!event.unlimited_capacity,
          latitude: event.latitude,
          longitude: event.longitude,
          organizer_id: event.organizer_id || '',
          artist_id: event.artist_id || '',
        })),
      });
      const byId = new Map(masterEvents.map((event) => [event.id, event]));
      const resolve = (ids: string[]) => ids.map((id) => byId.get(id)).filter((event): event is Event => !!event);

      const newFeat = resolve(discovery.featured).slice(0, 5);
      const newTrend = resolve(discovery.trending).slice(0, 5);
      const newNearby = resolve(discovery.nearby).slice(0, 6);
      const newWeekend = resolve(discovery.weekend).slice(0, 4);
      const newNewest = resolve(discovery.newest).slice(0, 4);
      const newLastChance = resolve(discovery.last_chance).slice(0, 4);
      const newRecommended = resolve(discovery.recommended).slice(0, 4);
      const newFree = resolve(discovery.free).slice(0, 4);
      const newUnmissable = resolve(discovery.unmissable).slice(0, 4);

      const cappedArtists = art.filter(isRealArtist).slice(0, 8);
      const cappedOrgs = orgs.filter(isRealOrganization).slice(0, 6);

      setFeatured(newFeat);
      setTrending(newTrend);
      setNearby(newNearby);
      setWeekendEvents(newWeekend);
      setNewestEvents(newNewest);
      setLastChanceEvents(newLastChance);
      setRecommendedEvents(newRecommended);
      setFreeEvents(newFree);
      setUnmissableEvents(newUnmissable);
      setArtists(cappedArtists);
      setOrganizations(cappedOrgs);
      setPlatformStats(stats);

      // Vérifier si de nouveaux événements annoncés concernent des artistes suivis
      checkFollowedArtistsNewDates(masterEvents, followedArtistIds);

      // Save fresh data into the 0ms synchronous cache
      saveCachedHomeData({
        featured: newFeat,
        trending: newTrend,
        nearby: newNearby,
        artists: cappedArtists,
        organizations: cappedOrgs,
        stats,
      });
    } catch {
      if (typeof navigator !== 'undefined' && !navigator.onLine && !silent) {
        onToastRef.current({
          message: t('events', 'home.offline'),
          type: 'info',
        });
      }
    } finally {
      setLoading(false);
    }
  }, [initialCache.hasCache, followedArtistIds, followedOrgIds, likedEventIds, user, userLocation, t]);

  // Initial load
  useEffect(() => {
    refreshHomeData(false);
  }, [refreshHomeData]);

  // Real-time synchronization on database changes (INSERT, UPDATE, DELETE)
  useEffect(() => {
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const handleDbChange = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        refreshHomeData(true);
      }, 500);
    };

    const unsubscribeEvents = subscribeToGlobalEventsLive(handleDbChange);
    const unsubscribeStats = subscribeToPlatformStatsLive(() => {
      fetchPlatformStats().then((newStats) => {
        if (newStats) setPlatformStats(newStats);
      }).catch(() => {});
    });

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      if (unsubscribeEvents) unsubscribeEvents();
      if (unsubscribeStats) unsubscribeStats();
    };
  }, [refreshHomeData]);

  // Proactive automatic foreground / event-based auto-refresh (Cycle 3 secondes max)
  useEffect(() => {
    const handleSyncTrigger = () => {
      refreshHomeData(true);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshHomeData(true);
      }
    };

    window.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleSyncTrigger);
    window.addEventListener('online', handleSyncTrigger);
    window.addEventListener('gba-refresh-events', handleSyncTrigger);
    window.addEventListener('gba-event-created', handleSyncTrigger);
    window.addEventListener('gba-event-updated', handleSyncTrigger);
    window.addEventListener('gba-ticket-booked', handleSyncTrigger);

    // Ticker silencieux pour purger les événements terminés (vérification propre toutes les 60 secondes sans re-renders inutiles)
    const pruneTicker = setInterval(() => {
      setFeatured((prev) => {
        const hasTerminated = prev.some((e) => isEventTerminated(e));
        return hasTerminated ? prev.filter((e) => !isEventTerminated(e)) : prev;
      });
      setTrending((prev) => {
        const hasTerminated = prev.some((e) => isEventTerminated(e));
        return hasTerminated ? prev.filter((e) => !isEventTerminated(e)) : prev;
      });
      setNearby((prev) => {
        const hasTerminated = prev.some((e) => isEventTerminated(e));
        return hasTerminated ? prev.filter((e) => !isEventTerminated(e)) : prev;
      });
      setAllEvents((prev) => {
        const hasTerminated = prev.some((e) => isEventTerminated(e));
        return hasTerminated ? prev.filter((e) => !isEventTerminated(e)) : prev;
      });
    }, 60000);

    return () => {
      window.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleSyncTrigger);
      window.removeEventListener('online', handleSyncTrigger);
      window.removeEventListener('gba-refresh-events', handleSyncTrigger);
      window.removeEventListener('gba-event-created', handleSyncTrigger);
      window.removeEventListener('gba-event-updated', handleSyncTrigger);
      window.removeEventListener('gba-ticket-booked', handleSyncTrigger);
      clearInterval(pruneTicker);
    };
  }, [refreshHomeData]);

  // Unified list of all unique active published events, hydratés pour le filtrage par catégorie
  const allActiveEvents = useMemo(() => {
    const map = new Map<string, Event>();
    [...allEvents, ...featured, ...trending, ...nearby].forEach((e) => {
      if (e && e.id && isEventActive(e) && !isEventTerminated(e)) {
        map.set(e.id, hydrateEventCategories(e));
      }
    });
    return Array.from(map.values());
  }, [allEvents, featured, trending, nearby]);
  const allActiveEventsRef = useRef(allActiveEvents);
  allActiveEventsRef.current = allActiveEvents;

  // La requête distante ne dépend que de la sélection : les mises à jour globales
  // ne relancent pas une recherche de catégorie toutes les minutes.
  useEffect(() => {
    if (!selectedCategory) {
      setCategoryEvents([]);
      setCategoryLoading(false);
      return;
    }

    let isCurrentRequest = true;
    const immediateMatches = allActiveEventsRef.current.filter((event) =>
      eventMatchesCategoryFilter(event, selectedCategory)
    );
    setCategoryEvents(immediateMatches);
    setCategoryLoading(immediateMatches.length === 0);

    fetchEventsByCategory(selectedCategory)
      .then((results) => {
        if (!isCurrentRequest) return;
        const latestMatches = allActiveEventsRef.current.filter((event) =>
          eventMatchesCategoryFilter(event, selectedCategory)
        );
        const merged = new Map(latestMatches.map((event) => [event.id, event]));
        results
          .filter((event) =>
            event.status === 'published' &&
            isEventActive(event) &&
            !isEventTerminated(event) &&
            eventMatchesCategoryFilter(event, selectedCategory)
          )
          .forEach((event) => merged.set(event.id, event));
        setCategoryEvents(Array.from(merged.values()));
      })
      .catch(() => {
        if (isCurrentRequest) setCategoryEvents(immediateMatches);
      })
      .finally(() => {
        if (isCurrentRequest) setCategoryLoading(false);
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [selectedCategory]);

  // Les nouveaux événements reçus par Realtime rejoignent la liste affichée
  // sans redéclencher la requête distante ni le skeleton.
  useEffect(() => {
    if (!selectedCategory) return;
    const matches = allActiveEvents.filter((event) =>
      eventMatchesCategoryFilter(event, selectedCategory)
    );
    setCategoryEvents((previous) => {
      const merged = new Map(
        previous
          .filter((event) =>
            isEventActive(event) &&
            !isEventTerminated(event) &&
            eventMatchesCategoryFilter(event, selectedCategory)
          )
          .map((event) => [event.id, event])
      );
      matches.forEach((event) => merged.set(event.id, event));
      return Array.from(merged.values());
    });
  }, [allActiveEvents, selectedCategory]);

  // Spatial enrichment: compute exact distance from user ONLY when GPS is real/actual!
  const allEventsWithDistance = useMemo(() => {
    return allActiveEvents.map((event) => {
      if (!userLocation.isActual) {
        return { ...event, distanceKm: undefined };
      }
      const coords = getEventCoordinates(event);
      if (!coords) return { ...event, distanceKm: undefined };
      const distanceKm = calculateDistanceKm(
        userLocation.latitude,
        userLocation.longitude,
        coords.latitude,
        coords.longitude
      );
      return { ...event, distanceKm };
    });
  }, [allActiveEvents, userLocation]);

  // Section: Proximité / Sorties locales adaptées (uniquement si l'utilisateur a autorisé la localisation)
  const nearbySectionData = useMemo(() => {
    // GPS facultatif : si l'utilisateur refuse, utiliser le centre de la ville de référence.
    const sorted = [...allEventsWithDistance]
      .filter((e) => typeof e.distanceKm === 'number')
      .sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0));
    const strictlyUnder10 = sorted.filter((e) => typeof e.distanceKm === 'number' && e.distanceKm <= 10.0);
    const cityName = userLocation.cityName || user?.city || 'Lomé';
    const cityMatches = allEventsWithDistance.filter((event) =>
      (event.city || '').toLocaleLowerCase().includes(cityName.toLocaleLowerCase())
    );
    const selected = strictlyUnder10.length > 0 ? strictlyUnder10 : cityMatches.length > 0 ? cityMatches : userLocation.isActual ? sorted : nearby;

    return {
      title: t('events', 'home.nearbyTitle'),
      subtitle: userLocation.isActual
        ? t('events', 'home.nearbyAround').replace('{city}', cityName)
        : t('events', 'home.nearbyCityFallback').replace('{city}', cityName),
      events: selected.slice(0, 12),
      isActual: userLocation.isActual,
    };
  }, [allEventsWithDistance, nearby, userLocation, user, t]);

  const getDynamicGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return t('events', 'home.greetingMorning');
    if (hour >= 12 && hour < 18) return t('events', 'home.greetingAfternoon');
    if (hour >= 18 && hour < 23) return t('events', 'home.greetingEvening');
    return t('events', 'home.greetingNight');
  };

  return (
    <div className="w-full max-w-7xl mx-auto">
      {/* En-tête modernisée style iOS avec respect de la zone de sécurité (Dynamic Island & Encoche) */}
      <header className="px-5 pt-safe-header pb-3">
        {/* Ligne Logo & Identité */}
  {/* ✅ Retour au logo w-9 h-9 et aux textes 15px / 9px d'origine */}
  <div className="flex items-center gap-2.5 mb-3.5">
    <img
      src={theme === 'dark' ? '/icon-dark.svg' : '/icon.svg'}
      alt="Gbaigbance"
      className="w-9 h-9 rounded-2xl shadow-xs object-contain ring-1 ring-black/5 dark:ring-white/10"
    />
    <div className="leading-tight">
      <p className="text-[15px] font-black text-[#171726] dark:text-white tracking-tight">GBAIGBANCE</p>
      <p className="text-[9px] font-bold text-gray-400 dark:text-gray-400 tracking-[0.16em] uppercase">{t('events', 'home.brandTagline')}</p>
    </div>
  </div>

  {/* Dynamic greeting et boutons harmonisés */}
  {/* ✅ Le salut redevient un vrai titre h1 sur sa propre ligne (avant, il était dans la ligne du logo) */}
  <div className="flex items-center justify-between mb-4 mr-2">
    <div>
      <h1 className="text-xl sm:text-2xl font-black text-[#171726] dark:text-white tracking-tight flex items-center gap-1.5">
        <span>{getDynamicGreeting()} {user?.name?.split(' ')[0] || t('events', 'home.guest')}
        <span className="text-xl"> 👋</span>
        </span>
      </h1>
      <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mt-0.5">{t('events', 'home.greetingSubtitle')}</p>
    </div>

    {/* Boutons d'actions harmonisés (Notification, Paramètres, Profil) */}
    <div className="flex items-center gap-2">
      <NotificationBell onOpen={onOpenNotifications} />

      {onOpenSettings && (
        <button
          id="home-strategic-settings-btn"
          type="button"
          onClick={onOpenSettings}
          aria-label={t('events', 'home.settings')}
          title={t('events', 'home.settings')}
          className="w-10 h-10 rounded-full bg-white/90 dark:bg-white/10 backdrop-blur-xl border border-black/5 dark:border-white/10 shadow-xs flex items-center justify-center text-[#1A1A2E] dark:text-white hover:text-[#6600FF] active:scale-90 transition-all cursor-pointer"
        >
          <Settings className="w-5 h-5 transition-transform hover:rotate-45" />
        </button>
      )}

      <button
        onClick={onProfileClick}
        className="w-10 h-10 rounded-full ring-2 ring-[#6600FF]/25 overflow-hidden shadow-xs active:scale-90 transition-all flex items-center justify-center cursor-pointer"
        aria-label={t('events', 'home.profile')}
      >
        <UserAvatar
          id={user?.id}
          src={user?.avatar_url}
          name={user?.name || t('events', 'home.guest')}
          role={user?.role || 'attendee'}
          size="sm"
          className="w-full h-full"
          eager
        />
      </button>
    </div>
  </div>

  {/* Recherche et bouton IA assistant */}
  <div className="flex items-center gap-2.5">
    <button
      type="button"
      onClick={onSearchClick}
      className="flex-1 text-left cursor-pointer"
    >
      {/* ✅ px-4 py-3, gap-3 et texte responsive d'origine */}
      <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/90 dark:bg-white/10 backdrop-blur-md border border-black/5 dark:border-white/10 shadow-xs hover:border-[#6600FF]/30 transition-all">
        <Search className="w-4 h-4 text-gray-400" />
        <span className="text-xs sm:text-sm text-gray-400 font-medium">{t('events', 'home.searchPlaceholder')}</span>
      </div>
    </button>

    {/* ✅ w-12 h-12 d'origine et onClick direct.
        Ça corrige aussi l'ancien onOpenAIAssistant() appelé sans vérification,
        alors que la prop est optionnelle. */}
    <button
      type="button"
      onClick={onOpenAIAssistant}
      className="w-12 h-12 shrink-0 rounded-2xl bg-white/90 dark:bg-white/10 backdrop-blur-md shadow-xs border border-black/5 dark:border-white/10 flex items-center justify-center text-[#6600FF] hover:bg-white dark:hover:bg-white/15 active:scale-90 transition-all relative group cursor-pointer"
      aria-label={t('events', 'home.aiAssistant')}
      title={t('events', 'home.aiAssistant')}
    >
      <div className="relative flex items-center justify-center">
        <Sparkles className="w-5 h-5 text-[#6600FF] transition-transform group-hover:scale-110" />
        <span className="absolute -top-1 -right-1 w-2 h-2 bg-emerald-500 rounded-full ring-2 ring-white dark:ring-[#1A1829] animate-pulse" />
      </div>
    </button>
  </div>
</header>

      {/* SECTION 1: Événements à la une */}
      <section className="mt-3 px-5" aria-label={t('events', 'featured')}>
        {loading && featured.length === 0 ? (
          <FeaturedCarouselSkeleton />
        ) : featured.length > 0 ? (
          <FeaturedCarousel
            events={featured}
            onEventClick={onEventClick}
            onBookEvent={onBookEvent || onEventClick}
          />
        ) : <EmptyState title={t('events', 'noEvents')} description={t('events', 'home.noDiscoveryEvents')} actionLabel={t('events', 'home.exploreAction')} onAction={() => navigate('/explore')} />}
      </section>

      {/* SECTION 2: Explorer par catégorie */}
      <section className="mt-6 mx-auto w-full max-w-[1320px] px-5" aria-label={t('events', 'home.exploreCategories')}>
        <h2 className="mb-2.5 text-center text-base font-black uppercase tracking-[-0.04em] text-[#17131d] dark:text-white sm:text-lg">
          {t('events', 'home.exploreCategories')}
        </h2>

        <div className="grid grid-cols-2 justify-center gap-2 py-1 sm:grid-cols-3 sm:gap-2.5 xl:grid-cols-6 xl:gap-3" role="group" aria-label={t('events', 'home.mainCategories')}>
          {MAIN_CATEGORIES.map((main) => {
            const Icon = CATEGORY_ICONS[main.iconName] || Palette;
            const isActive = selectedMainCategory?.id === main.id;
            return (
              <button
                key={main.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  haptic.selection();
                  setSelectedCategory(selectedCategory === main.id ? null : main.id);
                }}
                className={`flex min-h-12 w-full max-w-[280px] min-w-0 justify-self-center flex-col items-center justify-center gap-1 rounded-2xl px-2.5 py-2 transition-[background-color,color,transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none active:scale-[0.98] sm:flex-row sm:gap-2 sm:px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#17131d] cursor-pointer ${
                  isActive
                    ? 'bg-[#6600FF] text-white shadow-[0_6px_18px_rgba(102,0,255,0.22)]'
                    : 'border border-black/5 bg-white/90 text-[#6600FF] dark:border-white/10 dark:bg-white/10 dark:text-purple-300'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 sm:h-[17px] sm:w-[17px] ${isActive ? 'text-white' : 'text-[#6600FF] dark:text-purple-300'}`} strokeWidth={1.8} />
                <span className={`max-w-full min-w-0 break-words text-center text-[11px] font-semibold leading-tight sm:text-left sm:text-xs ${isActive ? 'text-white' : 'text-[#171726] dark:text-white'}`}>
                  {t('events', `explore.search.mainCategoriesLabels.${main.id}`)}
                </span>
              </button>
            );
          })}
        </div>

        {selectedMainCategory && (
          <div className="mt-2.5">
            <p className="mb-1.5 text-center text-[10px] font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {t('events', 'explore.search.subcategories').replace('{category}', t('events', `explore.search.mainCategoriesLabels.${selectedMainCategory.id}`))}
            </p>
            <div
              className="flex flex-wrap items-center justify-center gap-1.5"
              role="group"
              aria-label={t('events', 'home.subcategoriesOf').replace('{category}', t('events', `explore.search.mainCategoriesLabels.${selectedMainCategory.id}`))}
            >
              <button
                type="button"
                aria-pressed={selectedCategory === selectedMainCategory.id}
                onClick={() => setSelectedCategory(selectedMainCategory.id)}
                className={
                  'inline-flex min-h-11 max-w-full min-w-0 items-center justify-center rounded-full px-2.5 py-1.5 text-center text-[11px] font-semibold leading-tight whitespace-normal break-words transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#17131d] ' +
                  (selectedCategory === selectedMainCategory.id
                    ? 'bg-[#6600FF] text-white'
                    : 'bg-black/[0.04] text-gray-700 dark:bg-white/[0.08] dark:text-gray-200')
                }
              >
                {t('events', 'home.allSubcategories')}
              </button>
              {selectedMainCategory.subcategories.map((sub) => {
                const isSelected = selectedCategory === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedCategory(isSelected ? selectedMainCategory.id : sub.id)}
                    className={
                      'inline-flex min-h-11 max-w-full min-w-0 items-center justify-center rounded-full px-2.5 py-1.5 text-center text-[11px] font-semibold leading-tight whitespace-normal break-words transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#17131d] ' +
                      (isSelected
                        ? 'bg-[#6600FF] text-white'
                        : 'bg-black/[0.04] text-gray-700 dark:bg-white/[0.08] dark:text-gray-200')
                    }
                  >
                    {t('events', `explore.search.subcategoriesLabels.${sub.id}`)}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* RÉSULTATS CATÉGORIE SÉLECTIONNÉE */}
      {selectedCategory && (
        <section className="mt-5 px-5 animate-slide-up">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg sm:text-xl font-black tracking-[-0.04em] text-[#17131d] dark:text-white">
              {selectedCategory === selectedMainCategory?.id
                ? t('events', `explore.search.mainCategoriesLabels.${selectedMainCategory.id}`)
                : t('events', `explore.search.subcategoriesLabels.${selectedCategory}`)}
            </h2>
            <button
              type="button"
              onClick={() => setSelectedCategory(null)}
              className="text-xs font-bold text-[#6600FF] bg-[#6600FF]/10 px-3 py-1.5 rounded-full cursor-pointer"
            >
              {t('events', 'home.close')}
            </button>
          </div>
          {categoryLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {Array.from({ length: 4 }).map((_, i) => <EventCardSkeleton key={i} />)}
            </div>
          ) : categoryEvents.length === 0 ? (
            <EmptyState title={t('events', 'noEvents')} description={t('events', 'home.noCategoryEvents')} />
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {categoryEvents.map((event) => (
                <EventCard key={event.id} event={event} onClick={() => onEventClick(event)} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* SECTION 3: Tendances de la semaine (placé sous la section catégorie) */}
      <section className="mt-8 px-5 gba-section-defer" aria-label={t('events', 'trending')}>
        {loading && trending.length === 0 ? <TrendingDeckSkeleton /> : trending.length > 0
          ? <TrendingDeck events={trending} onEventClick={onEventClick} onBookEvent={onBookEvent || onEventClick} />
          : <EmptyState title={t('events', 'home.trendingNotReady')} description={t('events', 'home.noTrendData')} actionLabel={t('events', 'home.exploreAction')} onAction={() => navigate('/explore')} />}
      </section>

      {/* Rubriques temporelles alimentées par le même moteur de découverte */}
      <section className="mt-9 px-5" aria-label={t('events', 'home.weekendEvents')}>
        <div className="flex items-center gap-2.5 mb-3.5">
          <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-2xs">
            <CalendarDays className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black tracking-[-0.04em] text-[#17131d] dark:text-white">{t('events', 'home.weekendEvents')}</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">{t('events', 'home.weekendSubtitle')}</p>
          </div>
        </div>
        {weekendEvents.length > 0 ? <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {weekendEvents.map((event) => <EventCard key={event.id} event={event} onClick={() => onEventClick(event)} />)}
        </div> : <EmptyState title={t('events', 'noEvents')} description={t('events', 'home.noWeekendEvents')} actionLabel={t('events', 'home.exploreAction')} onAction={() => navigate('/explore')} />}
      </section>

      <section className="mt-9 px-5" aria-label={t('events', 'home.newestEvents')}>
        <div className="flex items-center gap-2.5 mb-3.5">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0 shadow-2xs">
            <SparklesIcon className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black tracking-[-0.04em] text-[#17131d] dark:text-white">{t('events', 'home.newestEvents')}</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">{t('events', 'home.newestSubtitle')}</p>
          </div>
        </div>
        {newestEvents.length > 0 ? <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {newestEvents.map((event) => <EventCard key={event.id} event={event} onClick={() => onEventClick(event)} />)}
        </div> : <EmptyState title={t('events', 'noEvents')} description={t('events', 'home.noNewestEvents')} actionLabel={t('events', 'home.exploreAction')} onAction={() => navigate('/explore')} />}
      </section>

      <section className="mt-9 px-5" aria-label={t('events', 'home.lastChanceEvents')}>
        <div className="flex items-center gap-2.5 mb-3.5">
          <div className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 shadow-2xs">
            <Timer className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black tracking-[-0.04em] text-[#17131d] dark:text-white">{t('events', 'home.lastChanceEvents')}</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">{t('events', 'home.lastChanceSubtitle')}</p>
          </div>
        </div>
        {lastChanceEvents.length > 0 ? <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {lastChanceEvents.map((event) => <EventCard key={event.id} event={event} onClick={() => onEventClick(event)} />)}
        </div> : <EmptyState title={t('events', 'noEvents')} description={t('events', 'home.noLastChanceEvents')} actionLabel={t('events', 'home.exploreAction')} onAction={() => navigate('/explore')} />}
      </section>

      {/* SECTION 4: Proximité / Sorties locales (Strictement masqué si la localisation n'est pas autorisée) */}
      {(
        <section className="mt-8 px-5 gba-section-defer" aria-label={nearbySectionData.title}>
          {/* En-tête aérée et ergonomique (iOS 27 - Zéro troncature) */}
          <div className="flex flex-col gap-1.5 mb-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-2xs">
                  <Navigation className="w-4 h-4" />
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-[-0.04em] text-[#17131d] dark:text-white leading-tight">
                  {nearbySectionData.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSeeMoreType('nearby')}
                className="flex items-center gap-1 text-[13px] font-bold text-[#6600FF] hover:text-[#5200cc] active:scale-95 transition-all bg-[#6600FF]/[0.08] hover:bg-[#6600FF]/15 dark:bg-[#6600FF]/20 px-3 py-1.5 rounded-full cursor-pointer shrink-0"
              >
                <span>{t('events', 'home.seeMoreLabel')}</span>
                <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.5} />
              </button>
            </div>

            <div className="flex items-center gap-2 pl-10.5">
              <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {nearbySectionData.subtitle}
              </span>
            </div>
          </div>

          {/* Tuiles défilables horizontales modernes compactes */}
          <div className="flex gap-3.5 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory py-1.5 gba-scroll-fade">
            {nearbySectionData.events.length > 0 ? nearbySectionData.events.map((event) => (
              <NearbyEventTile
                key={event.id}
                event={event}
                isActualLocation={nearbySectionData.isActual}
                onClick={() => onEventClick(event)}
                onBook={onBookEvent ? () => onBookEvent(event) : undefined}
              />
            )) : <div className="w-full"><EmptyState title={t('events', 'noEvents')} description={t('events', 'home.noNearbyEvents')} actionLabel={t('events', 'home.exploreAction')} onAction={() => navigate('/explore')} /></div>}
          </div>
        </section>
      )}

      {/* SECTION 5: Recommandé pour vous (Algorithme fondé sur les goûts, affinités et tendances) */}
      {(
        <section className="mt-9 px-5 gba-section-defer" aria-label={t('events', 'recommended')}>
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-purple-500/15 text-[#6600FF] dark:text-purple-400 flex items-center justify-center shrink-0 shadow-2xs">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black tracking-[-0.04em] text-[#17131d] dark:text-white">
                  {t('events', 'recommended')}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                  {t('events', 'home.recommendationSubtitle')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSeeMoreType('preferences')}
              className="flex items-center gap-1 text-[13px] font-bold text-[#6600FF] hover:text-[#5200cc] active:scale-95 transition-all bg-[#6600FF]/[0.08] hover:bg-[#6600FF]/15 dark:bg-[#6600FF]/20 px-3 py-1.5 rounded-full cursor-pointer shrink-0"
            >
              <span>{t('events', 'home.seeMoreLabel')}</span>
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
          </div>

          {recommendedEvents.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {recommendedEvents.slice(0, 4).map((event) => (
                <EventCard key={event.id} event={event} onClick={() => onEventClick(event)} />
              ))}
            </div>
          ) : <EmptyState title={t('events', 'noEvents')} description={t('events', 'home.noRecommendations')} actionLabel={t('events', 'home.exploreAction')} onAction={() => navigate('/explore')} />}
        </section>
      )}

      {/* SECTION 6: Événements 100% Gratuits */}
      {(
        <section className="mt-9 px-5" aria-label={t('events', 'home.freeEvents')}>
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-2xs">
                <Gift className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black tracking-[-0.04em] text-[#17131d] dark:text-white">
                  {t('events', 'home.freeEvents')}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                  {t('events', 'home.freeEventsSubtitle')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSeeMoreType('free')}
              className="flex items-center gap-1 text-[13px] font-bold text-[#6600FF] hover:text-[#5200cc] active:scale-95 transition-all bg-[#6600FF]/[0.08] hover:bg-[#6600FF]/15 dark:bg-[#6600FF]/20 px-3 py-1.5 rounded-full cursor-pointer shrink-0"
            >
              <span>{t('events', 'home.seeMoreLabel')}</span>
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
          </div>

          {freeEvents.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {freeEvents.slice(0, 4).map((event) => (
                <EventCard key={event.id} event={event} onClick={() => onEventClick(event)} />
              ))}
            </div>
          ) : <EmptyState title={t('events', 'noEvents')} description={t('events', 'home.noFreeEvents')} actionLabel={t('events', 'home.exploreAction')} onAction={() => navigate('/explore')} />}
        </section>
      )}

      {/* SECTION 7: À ne pas manquer */}
      {(
        <section className="mt-9 px-5" aria-label={t('events', 'home.unmissable')}>
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 shadow-2xs">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black tracking-[-0.04em] text-[#17131d] dark:text-white">
                  {t('events', 'home.unmissable')}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                  {t('events', 'home.unmissableSubtitle')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSeeMoreType('unmissable')}
              className="flex items-center gap-1 text-[13px] font-bold text-[#6600FF] hover:text-[#5200cc] active:scale-95 transition-all bg-[#6600FF]/[0.08] hover:bg-[#6600FF]/15 dark:bg-[#6600FF]/20 px-3 py-1.5 rounded-full cursor-pointer shrink-0"
            >
              <span>{t('events', 'home.seeMoreLabel')}</span>
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
          </div>

          {unmissableEvents.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {unmissableEvents.slice(0, 4).map((event) => (
                <EventCard key={event.id} event={event} onClick={() => onEventClick(event)} />
              ))}
            </div>
          ) : <EmptyState title={t('events', 'noEvents')} description={t('events', 'home.noUnmissableEvents')} actionLabel={t('events', 'home.exploreAction')} onAction={() => navigate('/explore')} />}
        </section>
      )}

      {/* SECTION 8: Artistes du moment (vrais comptes artistes) */}
      {artists.length > 0 && (
        <section className="mt-8" aria-label={t('events', 'home.artistsNow')}>
          <div className="px-5 flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0 shadow-2xs">
                <Music className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-xl sm:text-2xl font-black tracking-[-0.04em] text-[#17131d] dark:text-white truncate">
                  {t('events', 'home.artistsNow')}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-medium truncate">
                  {t('events', 'home.artistsSubtitle')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSeeMoreType('artists')}
              className="flex items-center gap-1 text-[13px] font-bold text-[#6600FF] hover:text-[#5200cc] active:scale-95 transition-all bg-[#6600FF]/[0.08] hover:bg-[#6600FF]/15 dark:bg-[#6600FF]/20 px-3 py-1.5 rounded-full cursor-pointer shrink-0 ml-2"
            >
              <span>{t('events', 'home.seeMoreLabel')}</span>
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
          </div>

          <div className="relative">
            <div className="flex gap-3.5 items-start overflow-x-auto no-scrollbar px-5 snap-x snap-mandatory scroll-pl-5">
              {artists.map((artist) => {
                const followersCount = artist.followers_count ?? 0;
                const fansText = followersCount > 1000
                  ? `${(followersCount / 1000).toFixed(1)}K ${t('events', 'home.fans')}`
                  : `${followersCount} ${t('events', followersCount > 1 ? 'home.fans' : 'home.fan')}`;
                return (
                  <button
                    type="button"
                    key={artist.id}
                    onClick={() => onArtistClick?.(artist)}
                    className="group flex flex-col items-center gap-2 w-20 shrink-0 snap-start active:scale-95 transition-transform duration-200 ease-out cursor-pointer text-center"
                  >
                    <UserAvatar
                      src={artist.photo_url}
                      name={artist.name}
                      role="artist"
                      size="md"
                      shape="circle"
                      isVerified={artist.is_verified}
                    />
                    <div className="w-full flex flex-col items-center gap-0.5">
                      <span className="text-[11.5px] font-bold text-[#1A1A2E] dark:text-white text-center truncate w-full leading-tight">
                        {artist.name}
                      </span>
                      <span className="text-[10px] text-gray-600 dark:text-gray-300 font-semibold text-center truncate w-full leading-tight">
                        {fansText}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 9: Organisateurs officiels (vrais comptes organisateurs) */}
      {organizations.length > 0 && (
        <section className="mt-8" aria-label={t('events', 'home.officialOrganizers')}>
          <div className="px-5 flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-pink-500/15 text-pink-600 dark:text-pink-400 flex items-center justify-center shrink-0 shadow-2xs">
                <Building2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-xl sm:text-2xl font-black tracking-[-0.04em] text-[#17131d] dark:text-white truncate">
                  {t('events', 'home.officialOrganizers')}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-medium truncate">
                  {t('events', 'home.organizersSubtitle')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSeeMoreType('organizations')}
              className="flex items-center gap-1 text-[13px] font-bold text-[#6600FF] hover:text-[#5200cc] active:scale-95 transition-all bg-[#6600FF]/[0.08] hover:bg-[#6600FF]/15 dark:bg-[#6600FF]/20 px-3 py-1.5 rounded-full cursor-pointer shrink-0 ml-2"
            >
              <span>{t('events', 'home.seeMoreLabel')}</span>
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
          </div>

          <div className="relative">
            <div className="flex gap-3.5 items-start overflow-x-auto no-scrollbar px-5 snap-x snap-mandatory scroll-pl-5">
              {organizations.map((org) => {
                const count = org.events_count ?? 0;
                const countText = `${count} ${t('events', count > 1 ? 'eventPlural' : 'event')}`;
                return (
                  <button
                    type="button"
                    key={org.id}
                    onClick={() => onOrganizationClick?.(org)}
                    className="group flex flex-col items-center gap-2 w-20 shrink-0 snap-start active:scale-95 transition-transform duration-200 ease-out cursor-pointer text-center"
                  >
                    <UserAvatar
                      src={org.logo_url}
                      name={org.name}
                      role="organizer"
                      size="md"
                      shape="squircle"
                      isVerified={org.verification_status === 'verified'}
                    />
                    <div className="w-full flex flex-col items-center gap-0.5">
                      <span className="text-[11.5px] font-bold text-[#1A1A2E] dark:text-white text-center truncate w-full leading-tight">
                        {org.name}
                      </span>
                      <span className="text-[10px] text-gray-600 dark:text-gray-300 font-semibold text-center truncate w-full leading-tight">
                        {countText}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* STATS GLOBALES GBAIGBANCE (Titre et sous-titre intacts comme demandé) */}
      <section className="mt-9 px-5">
         <div className="text-center mb-5">
            <h3 className="text-2xl font-black text-[#1A1A2E] dark:text-white tracking-[-0.01em]">
              GBAIGBANCE EN CHIFFRES</h3>
            <p className="text-[10px] font-extrabold text-[#6600FF]/80 dark:text-gray-400 tracking-[0.18em] uppercase mt-1">
              Statistiques globales de la plateforme · En Direct
            </p>
          </div>
        <Suspense
          fallback={
            <div className="min-h-64 rounded-3xl bg-white/70 dark:bg-white/5 animate-pulse" aria-label="Chargement des statistiques" />
          }
        >
          <GbaigbanceStatsDashboard platformStats={platformStats || undefined} />
        </Suspense>
      </section>

      {/* DEDICATED SEE MORE FULL SCREEN VIEW / MODAL */}
      {seeMoreType && (
        <Suspense fallback={null}>
          <SeeMoreModal
            type={seeMoreType}
            onClose={() => setSeeMoreType(null)}
            events={allEventsWithDistance}
            artists={artists}
            organizations={organizations}
            onEventClick={onEventClick}
            onArtistClick={onArtistClick}
            onOrganizationClick={onOrganizationClick}
          />
        </Suspense>
      )}
    </div>
  );
}
