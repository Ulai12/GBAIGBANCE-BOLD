import { useEffect, useRef, useState, useMemo } from 'react';
import {
  AlertCircle,
  Calendar,
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  Clock,
  DollarSign,
  Eye,
  Film,
  GraduationCap,
  ImagePlus,
  Info,
  Landmark,
  Loader2,
  Lock,
  MapPin,
  Mic,
  Music,
  Palette,
  PartyPopper,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Theater,
  Trophy,
  Ticket as TicketIcon,
  Trash2,
  Upload,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '@/hooks/useApp';
import { CITIES, COUNTRIES, MAIN_CATEGORIES, getMainCategoryById, getSubcategoryById, hydrateEventCategories } from '@/constants';
import type { MainCategoryId, SubCategoryId } from '@/constants/categories';
import {
  fetchEventById,
  fetchTicketOptions,
  fetchCollaborators,
  updateEventFull,
  rescheduleEvent,
  uploadEventImage,
  searchArtists,
  removeCollaborator,
  isEventTerminated,
  cancelEvent,
  deleteEvent,
} from '@/services/events';
import type { Artist, Event, EventCategory, EventStatus, EventCollaborator } from '@/types';
import type { ToastData } from '@/components/Toast';
import { formatNumber } from '@/utils/format';
import { coreStock } from '@/lib/rust-core';

interface EditEventScreenProps {
  eventId: string;
  onBack: () => void;
  onSaved: (updatedEvent: Event) => void;
  onToast: (toast: Omit<ToastData, 'id'>) => void;
}

type Tab = 'infos' | 'location_dates' | 'media' | 'tickets' | 'collabs';

interface LocalTicket {
  id?: string;
  ticket_type: string;
  label: string;
  price: string;
  quantity_total: string;
  description: string;
  quantity_sold?: number;
}

const CITY_COORDINATES: Record<string, { lat: number; lng: number; country: string }> = {
  Lomé: { lat: 6.1375, lng: 1.2123, country: 'TG' },
  Cotonou: { lat: 6.3703, lng: 2.3912, country: 'BJ' },
  Abidjan: { lat: 5.3600, lng: -4.0083, country: 'CI' },
  Accra: { lat: 5.6037, lng: -0.1870, country: 'GH' },
  Dakar: { lat: 14.6928, lng: -17.4467, country: 'SN' },
  Bamako: { lat: 12.6392, lng: -8.0029, country: 'ML' },
};

// Helper: Format ISO / date string to local "YYYY-MM-DDTHH:mm" without UTC offset issues
function toLocalDateTimeInput(dateStr?: string | null): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

// Category Icon renderer with visual fallback
function getCategoryIcon(value: string) {
  switch (value) {
    case 'cultural_artistic':
      return <Palette className="w-3.5 h-3.5" />;
    case 'commercial_professional':
      return <Landmark className="w-3.5 h-3.5" />;
    case 'festive_nightlife':
      return <PartyPopper className="w-3.5 h-3.5" />;
    case 'sports':
      return <Trophy className="w-3.5 h-3.5" />;
    case 'private_family':
      return <Lock className="w-3.5 h-3.5" />;
    case 'leisure_discovery':
      return <Sparkles className="w-3.5 h-3.5" />;
    case 'concert':
      return <Music className="w-3.5 h-3.5" />;
    case 'festival':
      return <PartyPopper className="w-3.5 h-3.5" />;
    case 'conference':
      return <Mic className="w-3.5 h-3.5" />;
    case 'formation':
      return <GraduationCap className="w-3.5 h-3.5" />;
    case 'exposition':
      return <Palette className="w-3.5 h-3.5" />;
    case 'spectacle':
      return <Theater className="w-3.5 h-3.5" />;
    case 'cultural':
      return <Landmark className="w-3.5 h-3.5" />;
    case 'private':
      return <Lock className="w-3.5 h-3.5" />;
    default:
      return <Music className="w-3.5 h-3.5" />;
  }
}

const categoryChipClass = (selected: boolean) =>
  [
    'inline-flex min-h-11 shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-bold',
    'transition-colors motion-reduce:transition-none active:scale-[0.98] motion-reduce:active:scale-100 cursor-pointer',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#1A1829]',
    selected
      ? 'bg-[#6600FF] text-white shadow-[0_6px_18px_rgba(102,0,255,0.22)]'
      : 'border border-black/[0.05] bg-black/[0.03] text-gray-700 dark:border-white/[0.08] dark:bg-white/[0.06] dark:text-gray-200',
  ].join(' ');

// Navigation clavier conforme aux groupes radio horizontaux.
function handleRadioGroupKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
  const key = event.key;
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return;

  const radioButtons = Array.from(
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]') || []
  );
  if (radioButtons.length === 0) return;

  const currentIndex = radioButtons.indexOf(event.currentTarget);
  const nextIndex =
    key === 'Home'
      ? 0
      : key === 'End'
        ? radioButtons.length - 1
        : key === 'ArrowRight'
          ? (currentIndex + 1) % radioButtons.length
          : (currentIndex - 1 + radioButtons.length) % radioButtons.length;

  event.preventDefault();
  radioButtons[nextIndex]?.focus();
  radioButtons[nextIndex]?.click();
}

// Extract YouTube ID if valid
function getYouTubeId(url: string): string | null {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : null;
}

export function EditEventScreen({ eventId, onBack, onSaved, onToast }: EditEventScreenProps) {
  const { user, t } = useApp();
  const [activeTab, setActiveTab] = useState<Tab>('infos');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);
  const [error, setError] = useState('');
  const [rawEvent, setRawEvent] = useState<Event | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<EventCategory>('concert');
  const [mainCategory, setMainCategory] = useState<MainCategoryId>('cultural_artistic');
  const [subcategory, setSubcategory] = useState<SubCategoryId>('concerts_spectacles');
  const [status, setStatus] = useState<EventStatus>('published');
  const selectedSubcategoryDefinition = getSubcategoryById(subcategory);

  // Location & Dates
  const [locationName, setLocationName] = useState('');
  const [locationAddress, setLocationAddress] = useState('');
  const [city, setCity] = useState('Lomé');
  const [country, setCountry] = useState('TG');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [capacity, setCapacity] = useState('');

  // Media
  const [coverUrl, setCoverUrl] = useState('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [newGalleryFiles, setNewGalleryFiles] = useState<{ file: File; preview: string }[]>([]);
  const [videoUrl, setVideoUrl] = useState('');

  // Tickets
  const [tickets, setTickets] = useState<LocalTicket[]>([]);

  // Collaborators
  const [existingCollabs, setExistingCollabs] = useState<EventCollaborator[]>([]);
  const [newCollabs, setNewCollabs] = useState<{ user_id: string; name: string; role: 'co_organizer' | 'performer' }[]>([]);
  const [artistSearch, setArtistSearch] = useState('');
  const [artistResults, setArtistResults] = useState<Artist[]>([]);

  // Modals & confirmation dialogs
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteMode, setDeleteMode] = useState<'cancel' | 'delete'>('cancel');
  const [deleting, setDeleting] = useState(false);

  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const subcategoryRailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (subcategoryRailRef.current) {
      subcategoryRailRef.current.scrollLeft = 0;
    }
  }, [mainCategory]);

  useEffect(() => {
    let isCancelled = false;
    async function loadData() {
      try {
        setLoading(true);
        const [eventData, ticketData, collabData] = await Promise.all([
          fetchEventById(eventId),
          fetchTicketOptions(eventId),
          fetchCollaborators(eventId),
        ]);

        if (isCancelled) return;
        if (!eventData) {
          setError(t('events', 'edit.toasts.eventNotFound'));
          return;
        }

        setRawEvent(eventData);
        setTitle(eventData.title || '');
        setDescription(eventData.description || '');
        const categorizedEvent = hydrateEventCategories(eventData);
        const resolvedMain = getMainCategoryById(categorizedEvent.main_category || '') || MAIN_CATEGORIES[0];
        const resolvedSub = getSubcategoryById(categorizedEvent.subcategory || '') || resolvedMain.subcategories[0];
        setMainCategory(resolvedMain.id);
        setSubcategory(resolvedSub.id);
        setCategory(resolvedSub.defaultLegacyCategory || eventData.category || 'concert');
        setStatus(eventData.status || 'published');
        setLocationName(eventData.location_name || '');
        setLocationAddress(eventData.location_address || '');
        setCity(eventData.city || 'Lomé');
        setCountry(eventData.country || 'TG');
        setLatitude(eventData.latitude);
        setLongitude(eventData.longitude);

        setStartsAt(toLocalDateTimeInput(eventData.starts_at));
        setEndsAt(toLocalDateTimeInput(eventData.ends_at));

        setCapacity(eventData.capacity ? String(eventData.capacity) : '');
        setCoverUrl(eventData.cover_url || '');
        setGalleryUrls(eventData.images || []);
        setVideoUrl(eventData.video_url || '');

        if (ticketData && ticketData.length > 0) {
          setTickets(
            ticketData.map((t) => ({
              id: t.id,
              ticket_type: t.ticket_type,
              label: t.label,
              price: String(t.price),
              quantity_total: String(t.quantity_total),
              description: t.description || '',
              quantity_sold: t.quantity_sold || 0,
            }))
          );
        } else {
          setTickets([
            {
              ticket_type: 'standard',
              label: t('events', 'edit.toasts.defaultTicketLabel'),
              price: String(eventData.price_min || 0),
              quantity_total: '100',
              description: t('events', 'edit.toasts.defaultTicketDesc'),
              quantity_sold: 0,
            },
          ]);
        }

        setExistingCollabs(collabData || []);
      } catch (err) {
        if (!isCancelled) {
          setError(err instanceof Error ? err.message : t('events', 'edit.toasts.loadError'));
        }
      } finally {
        if (!isCancelled) setLoading(false);
      }
    }

    loadData();
    return () => {
      isCancelled = true;
    };
  }, [eventId]);

  // Determine if this event is terminated (past date or completed status)
  const isTerminated = useMemo(() => {
    if (status === 'completed') return true;
    if (rawEvent && isEventTerminated(rawEvent)) return true;
    if (endsAt) {
      return new Date(endsAt).getTime() < Date.now();
    }
    if (startsAt) {
      // Même fenêtre que la fiche publique (6 h si l'événement n'a pas d'heure de fin).
      return new Date(startsAt).getTime() + 6 * 3600 * 1000 < Date.now();
    }
    return false;
  }, [status, rawEvent, endsAt, startsAt]);

  const [rustSoldPercent, setRustSoldPercent] = useState<number | null>(null);

  // Statistics calculation for Header KPI
  const stats = useMemo(() => {
    const totalTicketsSold = tickets.reduce((acc, t) => acc + (t.quantity_sold || 0), 0);
    const totalCapacity = Number(capacity) || tickets.reduce((acc, t) => acc + (Number(t.quantity_total) || 0), 0);
    const estimatedRevenue = tickets.reduce((acc, t) => acc + (t.quantity_sold || 0) * (Number(t.price) || 0), 0);
    const progressPercent = rustSoldPercent ?? (totalCapacity > 0 ? Math.min(100, Math.round((totalTicketsSold / totalCapacity) * 100)) : 0);

    return {
      views: rawEvent?.views_count || 0,
      likes: rawEvent?.likes_count || 0,
      ticketsSold: totalTicketsSold,
      capacity: totalCapacity,
      progressPercent,
      revenue: estimatedRevenue,
    };
  }, [tickets, capacity, rawEvent, rustSoldPercent]);

  useEffect(() => {
    const sold = tickets.reduce((acc, ticket) => acc + (ticket.quantity_sold || 0), 0);
    const cap = Number(capacity) || tickets.reduce((acc, ticket) => acc + (Number(ticket.quantity_total) || 0), 0);
    let cancelled = false;
    coreStock(sold, cap).then((result) => {
      if (!cancelled && result) setRustSoldPercent(result.percent_sold);
    });
    return () => {
      cancelled = true;
    };
  }, [tickets, capacity]);

  const handleCityChange = (cityName: string) => {
    setCity(cityName);
    const preset = CITY_COORDINATES[cityName];
    if (preset) {
      setCountry(preset.country);
      setLatitude(preset.lat);
      setLongitude(preset.lng);
    }
  };

  const handleCoverSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCoverFile(file);
      const preview = URL.createObjectURL(file);
      setCoverUrl(preview);
    }
  };

  const handleGallerySelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const newItems = files.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setNewGalleryFiles((prev) => [...prev, ...newItems]);
  };

  const removeGalleryUrl = (index: number) => {
    setGalleryUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const removeNewGalleryFile = (index: number) => {
    setNewGalleryFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // Artist search for collaborators
  useEffect(() => {
    if (!artistSearch.trim()) {
      setArtistResults([]);
      return;
    }
    const timer = setTimeout(() => {
      searchArtists(artistSearch)
        .then(setArtistResults)
        .catch(() => setArtistResults([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [artistSearch]);

  const handleAddArtistCollab = (artist: Artist) => {
    if (existingCollabs.some((c) => c.user_id === artist.id) || newCollabs.some((c) => c.user_id === artist.id)) {
      onToast({ message: t('events', 'edit.toasts.artistAlreadyAdded'), type: 'info' });
      return;
    }
    setNewCollabs((prev) => [
      ...prev,
      { user_id: artist.id, name: artist.name, role: 'performer' },
    ]);
    setArtistSearch('');
    setArtistResults([]);
    onToast({ message: t('events', 'edit.toasts.artistAdded').replace('{name}', artist.name), type: 'success' });
  };

  const handleRemoveExistingCollab = async (collabId: string) => {
    try {
      await removeCollaborator(collabId);
      setExistingCollabs((prev) => prev.filter((c) => c.id !== collabId));
      onToast({ message: t('events', 'edit.toasts.collabRemoved'), type: 'info' });
    } catch {
      onToast({ message: t('events', 'edit.toasts.collabRemoveFailed'), type: 'error' });
    }
  };

  const handleAddTicket = () => {
    setTickets((prev) => [
      ...prev,
      {
        ticket_type: 'standard',
        label: `Pass ${prev.length + 1}`,
        price: '5000',
        quantity_total: '50',
        description: '',
        quantity_sold: 0,
      },
    ]);
  };

  const handleRemoveTicket = (index: number) => {
    const target = tickets[index];
    if (target && target.quantity_sold && target.quantity_sold > 0) {
      onToast({
        message: t('events', 'edit.toasts.ticketHasSales').replace('{count}', String(target.quantity_sold)),
        type: 'error',
      });
      return;
    }
    if (tickets.length <= 1) {
      onToast({ message: t('events', 'edit.toasts.atLeastOneTicket'), type: 'error' });
      return;
    }
    setTickets((prev) => prev.filter((_, i) => i !== index));
  };

  // Persist the new edition immediately; the general Save button is not required.
  const handleExecuteReschedule = async () => {
    if (rescheduling) return;
    if (!rescheduleDate) {
      onToast({ message: t('events', 'edit.toasts.chooseFutureDate'), type: 'error' });
      return;
    }
    const chosenStart = new Date(rescheduleDate);
    if (!Number.isFinite(chosenStart.getTime()) || chosenStart.getTime() <= Date.now()) {
      onToast({ message: t('events', 'edit.toasts.dateMustBeFuture'), type: 'error' });
      return;
    }

    const chosenEnd = new Date(chosenStart.getTime() + 4 * 3600 * 1000);
    setRescheduling(true);
    try {
      const updatedEvent = await rescheduleEvent(eventId, chosenStart.toISOString(), chosenEnd.toISOString());
      setRawEvent(updatedEvent);
      setStartsAt(toLocalDateTimeInput(updatedEvent.starts_at));
      setEndsAt(toLocalDateTimeInput(updatedEvent.ends_at));
      setStatus(updatedEvent.status);
      setShowRescheduleModal(false);
      window.dispatchEvent(new CustomEvent('gba-refresh-events'));
      window.dispatchEvent(new CustomEvent('gba-event-updated', { detail: { event: updatedEvent } }));
      onToast({ message: t('events', 'edit.toasts.rescheduleSuccess'), type: 'success' });
      onSaved(updatedEvent);
    } catch (err) {
      onToast({
        message: err instanceof Error ? err.message : t('events', 'edit.toasts.saveError'),
        type: 'error',
      });
    } finally {
      setRescheduling(false);
    }
  };

  // Quick Action: Switch to Media Tab for Memoires / Aftermovie
  const handleOpenMemoriesMode = () => {
    setActiveTab('media');
    onToast({
      message: t('events', 'edit.memoriesToast'),
      type: 'info',
    });
  };

  // Confirmation of Delete / Cancel
  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      if (deleteMode === 'cancel') {
        await cancelEvent(eventId);
        setStatus('cancelled');
        onToast({ message: t('events', 'edit.toasts.eventCancelled'), type: 'info' });
      } else {
        await deleteEvent(eventId);
        onToast({ message: t('events', 'edit.toasts.eventDeleted'), type: 'success' });
        window.dispatchEvent(new CustomEvent('gba-refresh-events'));
        onBack();
        return;
      }
      setShowDeleteModal(false);
      window.dispatchEvent(new CustomEvent('gba-refresh-events'));
    } catch {
      onToast({ message: t('events', 'edit.toasts.operationError'), type: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      onToast({ message: t('events', 'creation.wizard.errors.titleRequired'), type: 'error' });
      setActiveTab('infos');
      return;
    }
    if (!startsAt) {
      onToast({ message: t('events', 'edit.toasts.startRequired'), type: 'error' });
      setActiveTab('location_dates');
      return;
    }

    // Chronological validation
    if (endsAt && new Date(endsAt).getTime() < new Date(startsAt).getTime()) {
      onToast({ message: t('events', 'edit.toasts.endAfterStart'), type: 'error' });
      setActiveTab('location_dates');
      return;
    }

    // Ticket quota validation against sold tickets
    for (const tkt of tickets) {
      const total = Number(tkt.quantity_total) || 0;
      const sold = tkt.quantity_sold || 0;
      if (total < sold) {
        onToast({
          message: `Le quota pour "${tkt.label}" (${total}) ne peut pas être inférieur aux billets vendus (${sold})`,
          type: 'error',
        });
        setActiveTab('tickets');
        return;
      }
    }

    try {
      setSaving(true);

      // 1. Upload new cover if selected
      let finalCoverUrl = coverUrl;
      if (coverFile && user) {
        const uploaded = await uploadEventImage(coverFile, user.id);
        if (uploaded) finalCoverUrl = uploaded;
      }

      // 2. Upload new gallery files if any
      const uploadedGalleryUrls: string[] = [...galleryUrls];
      if (newGalleryFiles.length > 0 && user) {
        for (const item of newGalleryFiles) {
          try {
            const up = await uploadEventImage(item.file, user.id);
            if (up) uploadedGalleryUrls.push(up);
          } catch {
            // continue with others
          }
        }
      }

      // 3. Compute accurate minimum price (fixing Math.min 0 bug!)
      const numericPrices = tickets.map((t) => Number(t.price) || 0);
      const priceMin = numericPrices.length > 0 ? Math.min(...numericPrices) : 0;

      // 4. Format tickets payload
      const ticketPayload = tickets.map((ticket) => ({
        id: ticket.id,
        ticket_type: ticket.ticket_type,
        label: ticket.label.trim() || t('events', 'edit.toasts.defaultTicketLabel'),
        price: Number(ticket.price) || 0,
        quantity_total: Number(ticket.quantity_total) || 100,
        description: ticket.description.trim() || undefined,
      }));

      // 5. Format collaborator payload
      const collabPayload = newCollabs.map((c) => ({
        user_id: c.user_id,
        role: c.role,
      }));

      const updated = await updateEventFull(
        eventId,
        {
          title: title.trim(),
          description: description.trim(),
          category,
          main_category: mainCategory,
          subcategory,
          location_name: locationName.trim() || t('events', 'edit.toasts.locationToDefine'),
          location_address: locationAddress.trim() || null,
          city,
          country,
          latitude,
          longitude,
          starts_at: new Date(startsAt).toISOString(),
          ends_at: endsAt ? new Date(endsAt).toISOString() : null,
          price_min: priceMin,
          cover_url: finalCoverUrl,
          images: uploadedGalleryUrls,
          video_url: videoUrl.trim() || null,
          capacity: capacity ? Number(capacity) : null,
          status,
        },
        collabPayload,
        ticketPayload,
        user?.id
      );

      if (updated) {
        window.dispatchEvent(new CustomEvent('gba-refresh-events'));
        window.dispatchEvent(new CustomEvent('gba-event-updated', { detail: { event: updated } }));
        onToast({ message: t('events', 'edit.toasts.updateSuccess'), type: 'success' });
        onSaved(updated);
      } else {
        window.dispatchEvent(new CustomEvent('gba-refresh-events'));
        onToast({ message: t('events', 'edit.toasts.updateSuccessShort'), type: 'success' });
        onBack();
      }
    } catch (err) {
      onToast({
        message: err instanceof Error ? err.message : t('events', 'edit.toasts.saveError'),
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const youtubeId = getYouTubeId(videoUrl);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F9FE] dark:bg-[#0D0B14] text-[#17131D] dark:text-white">
        {/* Skeleton header */}
        <header className="sticky top-0 z-40 px-5 pt-safe-header pb-3.5 bg-white/90 dark:bg-[#12101F]/90 backdrop-blur-2xl border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-black/5 dark:bg-white/10 animate-pulse" />
            <div className="space-y-1.5">
              <div className="h-3.5 w-32 bg-black/10 dark:bg-white/10 rounded animate-pulse" />
              <div className="h-2.5 w-20 bg-black/5 dark:bg-white/5 rounded animate-pulse" />
            </div>
          </div>
          <div className="h-9 w-20 bg-[#6600FF]/30 rounded-full animate-pulse" />
        </header>
        <div className="px-5 py-4 space-y-4">
          {/* Stats skeleton */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[1,2,3,4].map((i) => (
              <div key={i} className="p-2.5 rounded-2xl bg-white dark:bg-[#1A1829] border border-black/[0.04] dark:border-white/[0.06] space-y-2">
                <div className="h-2.5 w-12 mx-auto bg-black/10 dark:bg-white/10 rounded animate-pulse" />
                <div className="h-4 w-16 mx-auto bg-black/15 dark:bg-white/15 rounded animate-pulse" />
              </div>
            ))}
          </div>
          {/* Tabs skeleton */}
          <div className="flex gap-1 p-1 bg-black/[0.04] dark:bg-white/[0.06] rounded-2xl">
            {[1,2,3,4,5].map((i) => (
              <div key={i} className="flex-1 h-10 bg-white/50 dark:bg-white/5 rounded-xl animate-pulse" />
            ))}
          </div>
          {/* Form fields skeleton */}
          <div className="space-y-3">
            <div className="h-12 w-full bg-white dark:bg-[#1A1829] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl animate-pulse" />
            <div className="h-24 w-full bg-white dark:bg-[#1A1829] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl animate-pulse" />
            <div className="h-12 w-full bg-white dark:bg-[#1A1829] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl animate-pulse" />
          </div>
          <p className="text-center text-sm font-semibold text-gray-500 dark:text-gray-400 pt-4">
            {t('events', 'edit.loading')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-36 bg-[#F8F9FE] dark:bg-[#0D0B14] text-[#17131D] dark:text-white">
      {/* Top Bar iOS Apple Navigation */}
      <header className="sticky top-0 z-40 px-5 pt-safe-header pb-3.5 bg-white/90 dark:bg-[#12101F]/90 backdrop-blur-2xl border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15 transition-colors cursor-pointer active:scale-95 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#1A1829]"
            aria-label={t('common', 'back')}
          >
            <ChevronLeft className="w-5 h-5 text-[#17131D] dark:text-white" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm font-black tracking-tight leading-tight line-clamp-1">
              {t('events', 'edit.headerTitle')}
            </h1>
            <p className="text-[11px] text-gray-400 font-medium line-clamp-1">
              {title || t('events', 'edit.untitled')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="min-h-[44px] px-4 py-2 rounded-full bg-[#6600FF] text-white text-xs font-bold hover:bg-[#5200cc] transition-all shadow-sm shadow-[#6600FF]/30 active:scale-95 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#1A1829]"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{t('events', 'edit.save')}</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-xl mx-auto px-5 pt-4 space-y-4">
        {/* BANNIÈRE SPÉCIALE : Événement terminé / Passé repensé */}
        {isTerminated && (
          <div className="p-4 rounded-3xl bg-gradient-to-r from-amber-500/[0.12] via-purple-500/[0.08] to-indigo-500/[0.12] border border-amber-500/25 dark:border-amber-400/20 shadow-xs space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <CalendarCheck2 className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-xs font-black uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    {t('events', 'edit.terminatedTitle')}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                    {t('events', 'edit.terminatedBadge')}
                  </span>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">
                  {t('events', 'edit.terminatedDesc')}
                </p>
              </div>
            </div>

            {/* Actions rapides pour événement terminé */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const nextSaturday = new Date();
                  nextSaturday.setDate(nextSaturday.getDate() + ((6 - nextSaturday.getDay() + 7) % 7 || 7));
                  nextSaturday.setHours(20, 0, 0, 0);
                  setRescheduleDate(toLocalDateTimeInput(nextSaturday.toISOString()));
                  setShowRescheduleModal(true);
                }}
                className="px-3.5 py-2.5 rounded-2xl bg-[#6600FF] hover:bg-[#5200cc] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm shadow-[#6600FF]/25 active:scale-95 transition-all cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t('events', 'edit.reschedule')}</span>
              </button>

              <button
                type="button"
                onClick={handleOpenMemoriesMode}
                className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-white/10 hover:bg-black/5 text-[#17131D] dark:text-white border border-black/10 dark:border-white/10 text-xs font-bold flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
              >
                <Film className="w-3.5 h-3.5 text-[#6600FF]" />
                <span>{t('events', 'edit.addAftermovie')}</span>
              </button>
            </div>
          </div>
        )}

        {/* Live Event Performance Summary Card (New Feature) */}
        <div className="p-4 rounded-3xl bg-white dark:bg-[#14121E] border border-black/[0.06] dark:border-white/[0.08] shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#6600FF]" />
              Performances de l'événement
            </span>
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md border border-emerald-500/20">
              En direct
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-2xl bg-gray-50/80 dark:bg-white/[0.03] border border-black/[0.03] dark:border-white/[0.04]">
              <div className="flex items-center justify-center gap-1 text-gray-400 mb-0.5">
                <Eye className="w-3.5 h-3.5" />
                <span className="text-[10px] font-bold uppercase">Vues</span>
              </div>
              <p className="text-sm sm:text-base font-black text-[#17131D] dark:text-white">
                {formatNumber(stats.views)}
              </p>
            </div>

            <div className="p-2.5 rounded-2xl bg-gray-50/80 dark:bg-white/[0.03] border border-black/[0.03] dark:border-white/[0.04]">
              <div className="flex items-center justify-center gap-1 text-gray-400 mb-0.5">
                <TicketIcon className="w-3.5 h-3.5 text-[#6600FF]" />
                <span className="text-[10px] font-bold uppercase">{t('events', 'edit.ticketsSoldLabel')}</span>
              </div>
              <p className="text-sm sm:text-base font-black text-[#6600FF]">
                {stats.ticketsSold} <span className="text-[10px] text-gray-400 font-normal">/ {stats.capacity}</span>
              </p>
            </div>

            <div className="p-2.5 rounded-2xl bg-gray-50/80 dark:bg-white/[0.03] border border-black/[0.03] dark:border-white/[0.04]">
              <div className="flex items-center justify-center gap-1 text-gray-400 mb-0.5">
                <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-[10px] font-bold uppercase">{t('events', 'edit.salesLabel')}</span>
              </div>
              <p className="text-sm sm:text-base font-black text-emerald-600 dark:text-emerald-400 truncate">
                {stats.revenue > 0 ? `${formatNumber(stats.revenue)} F` : '0 F'}
              </p>
            </div>
          </div>

          {/* Progress bar of ticket sales */}
          {stats.capacity > 0 && (
            <div className="mt-3 pt-2.5 border-t border-black/[0.04] dark:border-white/[0.05]">
              <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                <span className="text-gray-400">{t('events', 'edit.fillRateLabel')}</span>
                <span className="text-[#6600FF] font-black">{stats.progressPercent}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#6600FF] to-purple-400 rounded-full transition-all duration-500"
                  style={{ width: `${stats.progressPercent}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Segmented iOS Tabs */}
        <div className="flex gap-1 p-1 bg-black/[0.04] dark:bg-white/[0.06] rounded-2xl overflow-x-auto no-scrollbar border border-black/[0.04] dark:border-white/[0.06]">
          {[
            { id: 'infos' as Tab, label: t('events', 'edit.tabs.infos') },
            { id: 'location_dates' as Tab, label: t('events', 'edit.tabs.locationDates') },
            { id: 'media' as Tab, label: t('events', 'edit.tabs.media') },
            { id: 'tickets' as Tab, label: t('events', 'edit.tabs.tickets') },
            { id: 'collabs' as Tab, label: t('events', 'edit.tabs.collabs') },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#1A1829] ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-[#6600FF] text-[#17131D] dark:text-white shadow-xs'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-sm font-medium flex items-center gap-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* TAB 1: INFOS */}
        {activeTab === 'infos' && (
          <div className="space-y-4">
            {/* Title */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                {t('events', 'edit.titleLabel')}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t('events', 'edit.titlePlaceholder')}
                className="min-h-[44px] w-full px-4 py-3.5 bg-white dark:bg-[#1A1829] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl text-sm font-bold text-[#17131D] dark:text-white placeholder-gray-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#1A1829] shadow-xs"
              />
            </div>

            {/* Taxonomie commune avec la création et Explorer */}
            <div className="space-y-3">
              <div>
                <p id="edit-main-category" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  {t('events', 'edit.mainCategoryLabel')}
                </p>
                <div
                  role="radiogroup"
                  aria-labelledby="edit-main-category"
                  className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1 no-scrollbar"
                >
                  {MAIN_CATEGORIES.map((main) => {
                    const selected = mainCategory === main.id;
                    return (
                      <button
                        key={main.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        tabIndex={selected ? 0 : -1}
                        onKeyDown={handleRadioGroupKeyDown}
                        onClick={() => {
                          const firstSub = main.subcategories[0];
                          setMainCategory(main.id);
                          if (firstSub) {
                            setSubcategory(firstSub.id);
                            setCategory(firstSub.defaultLegacyCategory);
                          }
                        }}
                        className={categoryChipClass(selected)}
                      >
                        <span aria-hidden="true">{getCategoryIcon(main.id)}</span>
                        <span>{main.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <p id="edit-subcategory" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Sous-catégorie précise *
                </p>
                <div
                  role="radiogroup"
                  aria-labelledby="edit-subcategory"
                  ref={subcategoryRailRef}
                  className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1 no-scrollbar"
                >
                  {(getMainCategoryById(mainCategory)?.subcategories || []).map((sub) => {
                    const selected = subcategory === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        tabIndex={selected ? 0 : -1}
                        onKeyDown={handleRadioGroupKeyDown}
                        onClick={() => {
                          setSubcategory(sub.id);
                          setCategory(sub.defaultLegacyCategory);
                        }}
                        className={categoryChipClass(selected)}
                      >
                        {sub.shortLabel}
                      </button>
                    );
                  })}
                </div>
                {selectedSubcategoryDefinition && (
                  <p className="mt-2 rounded-xl border border-purple-500/10 bg-purple-500/[0.04] p-2.5 text-xs leading-relaxed text-gray-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-gray-300">
                    <span className="font-semibold text-gray-900 dark:text-white">{selectedSubcategoryDefinition.label}.</span>{" "}
                    {selectedSubcategoryDefinition.description}
                  </p>
                )}
              </div>
            </div>

            {/* Lifecycle Status: All 4 statuses supported */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                Statut du cycle de vie
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'published', label: t('events', 'edit.status.published'), desc: t('events', 'edit.status.publishedDesc') },
                  { id: 'paused', label: t('events', 'edit.status.paused'), desc: t('events', 'edit.status.pausedDesc') },
                  { id: 'completed', label: t('events', 'edit.status.completed'), desc: t('events', 'edit.status.completedDesc') },
                  { id: 'cancelled', label: t('events', 'edit.status.cancelled'), desc: t('events', 'edit.status.cancelledDesc') },
                ].map((st) => {
                  const isSelected = status === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStatus(st.id as EventStatus)}
                      className={`py-2.5 px-2 rounded-2xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? st.id === 'cancelled'
                            ? 'bg-red-600 text-white border-red-600 shadow-xs'
                            : st.id === 'completed'
                            ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                            : st.id === 'paused'
                            ? 'bg-orange-500 text-white border-orange-500 shadow-xs'
                            : 'bg-[#6600FF] text-white border-[#6600FF] shadow-xs'
                          : 'bg-white dark:bg-[#1A1829] border-black/[0.07] dark:border-white/[0.08] text-gray-600 dark:text-gray-300 hover:border-black/20'
                      }`}
                    >
                      <p className="text-xs font-black">{st.label}</p>
                      <p className={`text-[9.5px] mt-0.5 leading-tight ${isSelected ? 'text-white/80' : 'text-gray-400'}`}>
                        {st.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                {t('events', 'edit.descriptionLabel')}
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('events', 'edit.descriptionPlaceholder')}
                rows={5}
                className="w-full px-4 py-3.5 bg-white dark:bg-[#1A1829] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl text-sm text-[#17131D] dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6600FF]/40 shadow-xs leading-relaxed"
              />
            </div>
          </div>
        )}

        {/* TAB 2: LIEU & DATES */}
        {activeTab === 'location_dates' && (
          <div className="space-y-4">
            {/* Location Name */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                {t('events', 'edit.locationNameLabel')}
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#6600FF] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder={t('events', 'edit.locationNamePlaceholder')}
                  className="min-h-[44px] w-full pl-11 pr-4 py-3.5 bg-white dark:bg-[#1A1829] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl text-sm font-semibold text-[#17131D] dark:text-white placeholder-gray-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#1A1829] shadow-xs"
                />
              </div>
            </div>

            {/* Location Address */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                {t('events', 'edit.locationAddressLabel')}
              </label>
              <input
                type="text"
                value={locationAddress}
                onChange={(e) => setLocationAddress(e.target.value)}
                placeholder={t('events', 'edit.locationAddressPlaceholder')}
                className="w-full px-4 py-3.5 bg-white dark:bg-[#1A1829] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl text-sm text-[#17131D] dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6600FF]/40 shadow-xs"
              />
            </div>

            {/* City & Country */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                  {t('events', 'edit.cityLabel')}
                </label>
                <select
                  value={city}
                  onChange={(e) => handleCityChange(e.target.value)}
                  className="w-full px-4 py-3.5 bg-white dark:bg-[#1A1829] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl text-sm font-semibold text-[#17131D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6600FF]/40 shadow-xs cursor-pointer"
                >
                  {CITIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.value}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                  {t('events', 'edit.countryLabel')}
                </label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-4 py-3.5 bg-white dark:bg-[#1A1829] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl text-sm font-semibold text-[#17131D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6600FF]/40 shadow-xs cursor-pointer"
                >
                  {COUNTRIES.map((cty) => (
                    <option key={cty.code} value={cty.code}>
                      {cty.flag} {cty.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Dates with validation */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                  {t('events', 'edit.startDateLabel')}
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[#6600FF] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="datetime-local"
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    className="w-full pl-11 pr-4 py-3.5 bg-white dark:bg-[#1A1829] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl text-sm font-semibold text-[#17131D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6600FF]/40 shadow-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                  {t('events', 'edit.endDateLabel')}
                </label>
                <div className="relative">
                  <Clock className="w-4 h-4 text-purple-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="datetime-local"
                    value={endsAt}
                    onChange={(e) => setEndsAt(e.target.value)}
                    className="w-full pl-11 pr-4 py-3.5 bg-white dark:bg-[#1A1829] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl text-sm font-semibold text-[#17131D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6600FF]/40 shadow-xs"
                  />
                </div>
              </div>
            </div>

            {/* Capacity */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                {t('events', 'edit.capacityLabel')}
              </label>
              <input
                type="number"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                placeholder={t('events', 'edit.capacityPlaceholder')}
                className="w-full px-4 py-3.5 bg-white dark:bg-[#1A1829] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl text-sm font-semibold text-[#17131D] dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6600FF]/40 shadow-xs"
              />
            </div>
          </div>
        )}

        {/* TAB 3: MÉDIAS & TEASER */}
        {activeTab === 'media' && (
          <div className="space-y-4">
            {/* Cover Image */}
            <div className="p-4 rounded-3xl bg-white dark:bg-[#1A1829] border border-black/[0.07] dark:border-white/[0.08] shadow-xs space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {t('events', 'edit.coverLabel')}
              </label>
              {coverUrl ? (
                <div className="relative h-48 rounded-2xl overflow-hidden border border-black/[0.08]">
                  <img src={coverUrl} alt={t('events', 'edit.coverAlt')} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-black/70 backdrop-blur-md text-white text-xs font-bold hover:bg-black/90 flex items-center gap-1.5 transition-colors cursor-pointer shadow-md"
                  >
                    <Upload className="w-3.5 h-3.5" /> {t('events', 'edit.changeCover')}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  className="w-full h-36 border-2 border-dashed border-gray-300 dark:border-white/20 rounded-2xl flex flex-col items-center justify-center gap-2 hover:border-[#6600FF] transition-colors cursor-pointer"
                >
                  <ImagePlus className="w-8 h-8 text-gray-400" />
                  <span className="text-xs font-bold text-gray-500">{t('events', 'edit.selectCover')}</span>
                </button>
              )}
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                onChange={handleCoverSelect}
                className="hidden"
              />
            </div>

            {/* Video Teaser / Aftermovie with live preview! */}
            <div className="p-4 rounded-3xl bg-white dark:bg-[#1A1829] border border-black/[0.07] dark:border-white/[0.08] shadow-xs space-y-3">
              <div className="flex items-center gap-2 text-[#6600FF] dark:text-purple-300">
                <Video className="w-4 h-4" />
                <h3 className="text-sm font-bold text-[#17131D] dark:text-white">
                  {t('events', 'edit.videoTitle')}
                </h3>
              </div>
              <p className="text-xs text-gray-400">
                {t('events', 'edit.videoDesc')}
              </p>
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder={t('events', 'edit.videoPlaceholder')}
                className="w-full px-4 py-3 bg-gray-50 dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.08] rounded-xl text-sm text-[#17131D] dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6600FF]/40 shadow-xs"
              />

              {/* YouTube Preview Card */}
              {youtubeId && (
                <div className="rounded-2xl overflow-hidden border border-black/[0.08] bg-black/5 dark:bg-black/40">
                  <div className="relative aspect-video w-full">
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${youtubeId}`}
                      title={t('events', 'edit.videoPreviewTitle')}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  </div>
                  <div className="p-2.5 flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> {t('events', 'edit.videoValidated')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setVideoUrl('')}
                      className="text-gray-400 hover:text-red-500 transition-colors"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Gallery Images */}
            <div className="p-4 rounded-3xl bg-white dark:bg-[#1A1829] border border-black/[0.07] dark:border-white/[0.08] shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Film className="w-4 h-4 text-[#6600FF]" />
                  <h3 className="text-sm font-bold text-[#17131D] dark:text-white">
                    Photos de galerie ({galleryUrls.length + newGalleryFiles.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="text-xs font-bold text-[#6600FF] dark:text-purple-400 flex items-center gap-1 hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> {t('events', 'edit.addPhotos')}
                </button>
              </div>
              <input
                ref={galleryInputRef}
                type="file"
                multiple
                accept="image/*"
                onChange={handleGallerySelect}
                className="hidden"
              />

              {/* Photos grid */}
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 pt-1">
                {galleryUrls.map((url, i) => (
                  <div key={url} className="relative aspect-square rounded-2xl overflow-hidden border border-black/[0.08] group shadow-xs">
                    <img src={url} alt={t('events', 'edit.galleryAlt').replace('{index}', String(i + 1))} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeGalleryUrl(i)}
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center hover:bg-red-700 shadow-md cursor-pointer transition-transform active:scale-90"
                      aria-label={t('events', 'edit.deleteAria')}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}

                {newGalleryFiles.map((item, i) => (
                  <div key={item.preview} className="relative aspect-square rounded-2xl overflow-hidden border-2 border-[#6600FF] group shadow-xs">
                    <img src={item.preview} alt="Nouvelle" className="w-full h-full object-cover" />
                    <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#6600FF] text-[9px] font-black text-white">
                      Nouveau
                    </span>
                    <button
                      type="button"
                      onClick={() => removeNewGalleryFile(i)}
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center hover:bg-red-700 shadow-md cursor-pointer"
                      aria-label={t('events', 'edit.deleteAria')}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="aspect-square rounded-2xl border-2 border-dashed border-gray-300 dark:border-white/20 flex flex-col items-center justify-center gap-1 text-gray-400 hover:text-[#6600FF] hover:border-[#6600FF] transition-colors cursor-pointer"
                >
                  <Plus className="w-5 h-5" />
                  <span className="text-[10px] font-bold">{t('events', 'edit.add')}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: PASS & BILLETS */}
        {activeTab === 'tickets' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-[#17131D] dark:text-white">
                  Types de billets & Tarification
                </h3>
                <p className="text-xs text-gray-400">
                  Définissez vos pass standards, VIP, tables et quotas.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddTicket}
                className="px-3.5 py-1.5 rounded-full bg-[#6600FF] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-[#6600FF]/30 cursor-pointer active:scale-95 transition-all"
              >
                <Plus className="w-3.5 h-3.5" /> Nouveau Pass
              </button>
            </div>

            {isTerminated && (
              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-300 font-medium flex items-center gap-2">
                <Info className="w-4 h-4 shrink-0" />
                <span>{t('events', 'edit.ticketsClosed')}</span>
              </div>
            )}

            <div className="space-y-3">
              {tickets.map((tkt, idx) => {
                const total = Number(tkt.quantity_total) || 0;
                const sold = tkt.quantity_sold || 0;
                const remaining = Math.max(0, total - sold);

                return (
                  <div
                    key={tkt.id || idx}
                    className="p-4 rounded-3xl bg-white dark:bg-[#1A1829] border border-black/[0.08] dark:border-white/[0.08] shadow-xs space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-xl bg-[#6600FF]/10 text-[#6600FF] flex items-center justify-center font-black text-xs">
                          {idx + 1}
                        </span>
                        <select
                          value={tkt.ticket_type}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTickets((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, ticket_type: val } : item))
                            );
                          }}
                          className="px-3 py-1.5 bg-gray-100 dark:bg-white/[0.08] rounded-xl text-xs font-bold focus:outline-none cursor-pointer"
                        >
                          <option value="free">{t('events', 'edit.ticketTypeFree')}</option>
                          <option value="standard">{t('events', 'edit.ticketTypeStandard')}</option>
                          <option value="vip">{t('events', 'edit.ticketTypeVip')}</option>
                          <option value="vvip">{t('events', 'edit.ticketTypeVvip')}</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        {tkt.quantity_sold !== undefined && (
                          <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400">
                            {sold} vendu{sold > 1 ? 's' : ''} · <strong className="text-emerald-600 dark:text-emerald-400">{remaining} restant{remaining > 1 ? 's' : ''}</strong>
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveTicket(idx)}
                          className="w-8 h-8 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 flex items-center justify-center transition-colors cursor-pointer"
                          aria-label={t('events', 'edit.deletePassAria')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="sm:col-span-1">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                          Nom du Pass
                        </label>
                        <input
                          type="text"
                          value={tkt.label}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTickets((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, label: val } : item))
                            );
                          }}
                          placeholder={t('events', 'edit.ticketLabelPlaceholder')}
                          className="w-full px-3 py-2 bg-gray-50 dark:bg-white/[0.05] border border-black/[0.06] dark:border-white/[0.06] rounded-xl text-xs font-bold text-[#17131D] dark:text-white focus:ring-1 focus:ring-[#6600FF]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                          {t('events', 'edit.priceLabel')}
                        </label>
                        <input
                          type="number"
                          value={tkt.price}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTickets((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, price: val } : item))
                            );
                          }}
                          placeholder="0"
                          className="w-full px-3 py-2 bg-gray-50 dark:bg-white/[0.05] border border-black/[0.06] dark:border-white/[0.06] rounded-xl text-xs font-bold text-[#17131D] dark:text-white focus:ring-1 focus:ring-[#6600FF]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                          Quota total (places)
                        </label>
                        <input
                          type="number"
                          value={tkt.quantity_total}
                          min={tkt.quantity_sold || 0}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTickets((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, quantity_total: val } : item))
                            );
                          }}
                          placeholder="100"
                          className="w-full px-3 py-2 bg-gray-50 dark:bg-white/[0.05] border border-black/[0.06] dark:border-white/[0.06] rounded-xl text-xs font-bold text-[#17131D] dark:text-white focus:ring-1 focus:ring-[#6600FF]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                        Inclusions & Avantages
                      </label>
                      <input
                        type="text"
                        value={tkt.description}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTickets((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, description: val } : item))
                          );
                        }}
                        placeholder="Ex: Entrée coupe-file, boisson offerte, espace salon lounge..."
                        className="w-full px-3 py-2 bg-gray-50 dark:bg-white/[0.05] border border-black/[0.06] dark:border-white/[0.06] rounded-xl text-xs text-[#17131D] dark:text-white focus:ring-1 focus:ring-[#6600FF]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 5: COLLABORATEURS & ARTISTES */}
        {activeTab === 'collabs' && (
          <div className="space-y-4">
            <div className="p-4 rounded-3xl bg-white dark:bg-[#1A1829] border border-black/[0.07] dark:border-white/[0.08] shadow-xs space-y-3">
              <h3 className="text-sm font-black text-[#17131D] dark:text-white">
                Associer des artistes & co-organisateurs
              </h3>
              <p className="text-xs text-gray-400">
                Les artistes associés apparaîtront officiellement sur l'affiche et dans les recherches.
              </p>

              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={artistSearch}
                  onChange={(e) => setArtistSearch(e.target.value)}
                  placeholder={t('events', 'edit.searchArtistPlaceholder')}
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#6600FF]/40"
                />
              </div>

              {artistResults.length > 0 && (
                <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08] max-h-48 overflow-y-auto border border-black/[0.06] dark:border-white/[0.08] rounded-2xl">
                  {artistResults.map((art) => (
                    <div
                      key={art.id}
                      className="p-3 flex items-center justify-between hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <img
                          src={art.photo_url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=100'}
                          alt={art.name}
                          className="w-9 h-9 rounded-full object-cover"
                        />
                        <div>
                          <p className="text-xs font-bold text-[#17131D] dark:text-white">{art.name}</p>
                          <p className="text-[10px] text-gray-400">{art.genres?.join(', ') || t('events', 'edit.artistFallback')}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddArtistCollab(art)}
                        className="px-3 py-1.5 rounded-full bg-[#6600FF] text-white text-[11px] font-bold hover:bg-[#5200cc] cursor-pointer active:scale-95 transition-all"
                      >
                        + Associer
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Associated Collabs with Delete capability */}
              <div className="pt-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                  Artistes et collaborateurs confirmés ({existingCollabs.length + newCollabs.length})
                </h4>
                <div className="space-y-2">
                  {existingCollabs.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 rounded-2xl bg-gray-50 dark:bg-white/[0.04] flex items-center justify-between border border-black/[0.04]"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-[#6600FF]/10 text-[#6600FF] flex items-center justify-center font-bold text-xs">
                          <UserCheck className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#17131D] dark:text-white">
                            {c.profile?.name || c.artist?.name || t('events', 'edit.confirmedArtist')}
                          </p>
                          <span className="text-[9.5px] font-bold text-[#6600FF]">
                            {c.role === 'performer' ? t('events', 'edit.invitedArtist') : t('events', 'edit.coOrganizer')}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveExistingCollab(c.id)}
                        className="w-7 h-7 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 flex items-center justify-center transition-colors cursor-pointer"
                        title={t('events', 'edit.removeCollabTitle')}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}

                  {newCollabs.map((c, i) => (
                    <div
                      key={c.user_id}
                      className="p-3 rounded-2xl bg-[#6600FF]/5 flex items-center justify-between border border-[#6600FF]/20"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-[#6600FF] text-white flex items-center justify-center font-bold text-xs">
                          <Plus className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#17131D] dark:text-white">
                            {c.name}
                          </p>
                          <span className="text-[9.5px] font-bold text-[#6600FF]">
                            {t('events', 'edit.pendingSave')}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setNewCollabs((prev) => prev.filter((_, idx) => idx !== i))}
                        className="w-7 h-7 rounded-full text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Actions: Danger zone (Cancel / Delete) */}
        <div className="pt-6 border-t border-black/[0.06] dark:border-white/[0.08]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-400">Options avancées</span>
            <button
              type="button"
              onClick={() => {
                setDeleteMode('cancel');
                setShowDeleteModal(true);
              }}
              className="text-xs font-bold text-red-500 hover:text-red-600 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t('events', 'edit.cancelOrDelete')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* MODAL : Reprogrammer une nouvelle édition pour un événement terminé */}
      {showRescheduleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-5">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#1A1829] border border-black/10 dark:border-white/10 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#6600FF]">
                <CalendarClock className="w-5 h-5" />
                <h3 className="text-base font-black text-[#17131D] dark:text-white">
                  {t('events', 'edit.rescheduleModalTitle')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRescheduleModal(false)}
                className="w-8 h-8 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              {t('events', 'edit.rescheduleModalDesc')}
            </p>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">
                {t('events', 'edit.rescheduleDateLabel')}
              </label>
              <input
                type="datetime-local"
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.08] rounded-xl text-sm font-bold text-[#17131D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6600FF]"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowRescheduleModal(false)}
                className="flex-1 min-h-[44px] py-2.5 rounded-xl border border-black/10 dark:border-white/10 text-xs font-bold hover:bg-black/5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#1A1829]"
              >
                {t('events', 'edit.rescheduleCancel')}
              </button>
              <button
                type="button"
                onClick={handleExecuteReschedule}
                disabled={rescheduling}
                className="flex-1 py-2.5 rounded-xl bg-[#6600FF] text-white text-xs font-bold hover:bg-[#5200cc] shadow-sm shadow-[#6600FF]/30 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {rescheduling ? t('events', 'edit.rescheduleSaving') : t('events', 'edit.rescheduleApply')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL : Suppression / Annulation */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-5">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#1A1829] border border-black/10 dark:border-white/10 p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5 text-red-600">
              <AlertCircle className="w-5 h-5" />
              <h3 className="text-base font-black text-[#17131D] dark:text-white">
                Gestion du statut
              </h3>
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              {t('events', 'edit.deleteModalQuestion')}
            </p>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setDeleteMode('cancel')}
                className={`w-full p-3 rounded-2xl border text-left transition-all ${
                  deleteMode === 'cancel'
                    ? 'border-amber-500 bg-amber-500/10 text-amber-900 dark:text-amber-200'
                    : 'border-black/[0.08] dark:border-white/[0.08]'
                }`}
              >
                <p className="text-xs font-black">{t('events', 'edit.markCancelled')}</p>
                <p className="text-[10px] text-gray-400">
                  {t('events', 'edit.markCancelledDesc')}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setDeleteMode('delete')}
                className={`w-full p-3 rounded-2xl border text-left transition-all ${
                  deleteMode === 'delete'
                    ? 'border-red-600 bg-red-600/10 text-red-900 dark:text-red-200'
                    : 'border-black/[0.08] dark:border-white/[0.08]'
                }`}
              >
                <p className="text-xs font-black text-red-600">{t('events', 'edit.deletePermanent')}</p>
                <p className="text-[10px] text-gray-400">
                  {t('events', 'edit.deletePermanentDesc')}
                </p>
              </button>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-black/10 dark:border-white/10 text-xs font-bold hover:bg-black/5 cursor-pointer"
              >
                {t('common', 'close')}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 shadow-sm active:scale-95 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#1A1829]"
              >
                {deleting ? t('common', 'loading') : t('events', 'edit.confirmAction')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

