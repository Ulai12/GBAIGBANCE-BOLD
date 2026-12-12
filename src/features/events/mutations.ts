import { supabase } from '@/services/supabase';
import type { Event, EventCategory, EventStatus, EventAccessType } from '@/types';
import { injectCategoryMeta, hydrateEventCategories } from '@/constants/categories';

// ==================== IMAGE UPLOAD ====================

export async function uploadEventImage(file: File, userId: string): Promise<string | null> {
  const ext = file.name.split('.').pop() || 'jpg';
  const fileName = `${userId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from('event-images')
    .upload(fileName, file, { cacheControl: '3600', upsert: false });
  if (error) throw error;
  const { data } = supabase.storage.from('event-images').getPublicUrl(fileName);
  return data.publicUrl;
}

function normalizeAccessType(value?: EventAccessType | null): EventAccessType {
  if (value === 'whatsapp' || value === 'external' || value === 'free' || value === 'tickets') {
    return value;
  }
  return 'tickets';
}

function normalizeExternalUrl(url?: string | null): string | null {
  const raw = (url || '').trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://${raw}`;
}

// ==================== CREATE EVENT WITH COLLABORATORS ====================

export async function createEventWithCollaborators(
  eventData: {
    title: string;
    description: string;
    category: EventCategory;
    location_name: string;
    location_address?: string | null;
    city: string;
    country?: string;
    latitude?: number | null;
    longitude?: number | null;
    starts_at: string;
    ends_at?: string | null;
    price_min: number;
    cover_url: string;
    images?: string[];
    video_url?: string | null;
    capacity?: number | null;
    created_by_role: 'organizer' | 'artist';
    subcategory?: string | null;
    main_category?: string | null;
    access_type?: EventAccessType;
    whatsapp_number?: string | null;
    whatsapp_message?: string | null;
    external_ticket_url?: string | null;
    unlimited_capacity?: boolean;
  },
  collaborators: { user_id: string; role: 'co_organizer' | 'performer' }[],
  ticketOptions: { ticket_type: string; label: string; price: number; quantity_total: number; description?: string }[],
  organizerUserId: string
): Promise<Event | null> {
  if (!organizerUserId) throw new Error('Utilisateur non identifié. Reconnectez-vous.');
  if (!eventData.title.trim()) throw new Error('Le titre est obligatoire.');
  if (!eventData.starts_at) throw new Error("La date et l'heure sont obligatoires.");
  const validCollaborators = collaborators.filter((c) => c.user_id && c.user_id.trim());
  const validTicketTypes = ['free', 'standard', 'vip', 'vvip'];
  const validTickets = ticketOptions.filter((t) => t.label.trim() && validTicketTypes.includes(t.ticket_type));

  const accessType = normalizeAccessType(eventData.access_type);
  const externalUrl = normalizeExternalUrl(eventData.external_ticket_url);
  if (accessType === 'external' && !externalUrl) {
    throw new Error('Indiquez le lien de billetterie externe.');
  }
  if (accessType === 'whatsapp' && !(eventData.whatsapp_number || '').trim()) {
    throw new Error('Indiquez le numéro WhatsApp pour les réservations.');
  }

  const finalDescription = injectCategoryMeta(
    eventData.description,
    eventData.subcategory,
    eventData.main_category,
    {
      video_url: eventData.video_url,
      access_type: accessType,
      whatsapp_number: eventData.whatsapp_number,
      whatsapp_message: eventData.whatsapp_message,
      external_ticket_url: externalUrl,
      unlimited_capacity: eventData.unlimited_capacity,
    }
  );

  const { data: event, error: eventError } = await supabase
    .from('events')
    .insert({
      title: eventData.title.trim(),
      description: finalDescription || null,
      category: eventData.category,
      main_category: eventData.main_category || null,
      subcategory: eventData.subcategory || null,
      location_name: eventData.location_name || 'Lieu à définir',
      location_address: eventData.location_address || null,
      city: eventData.city,
      country: eventData.country || 'TG',
      latitude: eventData.latitude ?? null,
      longitude: eventData.longitude ?? null,
      starts_at: new Date(eventData.starts_at).toISOString(),
      ends_at: eventData.ends_at ? new Date(eventData.ends_at).toISOString() : null,
      price_min: eventData.price_min,
      cover_url: eventData.cover_url || null,
      images: eventData.images || [],
      capacity: eventData.unlimited_capacity ? null : (eventData.capacity || null),
      organizer_user_id: organizerUserId,
      created_by_role: eventData.created_by_role,
      status: validCollaborators.length > 0 ? 'pending' : 'published',
      access_type: accessType,
      external_ticket_url: externalUrl,
      whatsapp_number: (eventData.whatsapp_number || '').trim() || null,
      whatsapp_message: (eventData.whatsapp_message || '').trim() || null,
      video_url: (eventData.video_url || '').trim() || null,
      unlimited_capacity: Boolean(eventData.unlimited_capacity),
    })
    .select()
    .maybeSingle();
  if (eventError) throw new Error(eventError.message || "Erreur lors de la création de l'événement");
  const createdEvent = event as Event | null;
  if (!createdEvent) return null;

  const creationWarnings: string[] = [];

  if (validTickets.length > 0 && (accessType === 'tickets' || accessType === 'free')) {
    const optionsToInsert = validTickets.map((opt) => ({
      event_id: createdEvent.id,
      ticket_type: opt.ticket_type,
      label: opt.label.trim(),
      price: opt.price,
      quantity_total: opt.quantity_total,
      description: opt.description || null,
    }));
    const { error: optError } = await supabase.from('ticket_options').insert(optionsToInsert);
    if (optError) {
      creationWarnings.push('billets');
      // Un événement sans ses tarifs configurés ne doit pas être présenté comme prêt à la vente.
      await supabase.from('events').update({ status: 'pending' }).eq('id', createdEvent.id);
    }
  }
  if (validCollaborators.length > 0) {
    const collabsToInsert = validCollaborators.map((c) => ({
      event_id: createdEvent.id,
      user_id: c.user_id,
      role: c.role,
      invited_by: organizerUserId,
      status: 'pending' as const,
    }));
    const { error: collabError } = await supabase.from('event_collaborators').insert(collabsToInsert);
    if (collabError) creationWarnings.push('collaborateurs');
  }
  return createdEvent
    ? ({ ...hydrateEventCategories(createdEvent), creationWarnings } as Event & { creationWarnings: string[] })
    : null;
}

// ==================== UPDATE EVENT FULL ====================

export interface UpdateEventPayload {
  title: string;
  description: string;
  category: EventCategory;
  location_name: string;
  location_address?: string | null;
  city: string;
  country?: string;
  latitude?: number | null;
  longitude?: number | null;
  starts_at: string;
  ends_at?: string | null;
  price_min: number;
  cover_url: string;
  images?: string[];
  video_url?: string | null;
  capacity?: number | null;
  status?: EventStatus;
  subcategory?: string | null;
  main_category?: string | null;
  access_type?: EventAccessType;
  whatsapp_number?: string | null;
  whatsapp_message?: string | null;
  external_ticket_url?: string | null;
  unlimited_capacity?: boolean;
}

export async function updateEventFull(
  eventId: string,
  eventData: UpdateEventPayload,
  collaborators?: { user_id: string; role: 'co_organizer' | 'performer' }[],
  ticketOptions?: { id?: string; ticket_type: string; label: string; price: number; quantity_total: number; description?: string }[],
  organizerUserId?: string
): Promise<Event | null> {
  if (!eventId) throw new Error("ID d'événement manquant");
  if (!eventData.title.trim()) throw new Error('Le titre est obligatoire.');
  if (!eventData.starts_at) throw new Error("La date et l'heure sont obligatoires.");

  const accessType = normalizeAccessType(eventData.access_type);
  const externalUrl = normalizeExternalUrl(eventData.external_ticket_url);
  if (accessType === 'external' && !externalUrl) {
    throw new Error('Indiquez le lien de billetterie externe.');
  }
  if (accessType === 'whatsapp' && !(eventData.whatsapp_number || '').trim()) {
    throw new Error('Indiquez le numéro WhatsApp pour les réservations.');
  }

  const finalDescription = injectCategoryMeta(
    eventData.description,
    eventData.subcategory,
    eventData.main_category,
    {
      video_url: eventData.video_url,
      access_type: accessType,
      whatsapp_number: eventData.whatsapp_number,
      whatsapp_message: eventData.whatsapp_message,
      external_ticket_url: externalUrl,
      unlimited_capacity: eventData.unlimited_capacity,
    }
  );

  const updateFields: Record<string, unknown> = {
    title: eventData.title.trim(),
    description: finalDescription || null,
    category: eventData.category,
    main_category: eventData.main_category || null,
    subcategory: eventData.subcategory || null,
    location_name: eventData.location_name || 'Lieu à définir',
    location_address: eventData.location_address || null,
    city: eventData.city,
    country: eventData.country || 'TG',
    latitude: eventData.latitude ?? null,
    longitude: eventData.longitude ?? null,
    starts_at: new Date(eventData.starts_at).toISOString(),
    ends_at: eventData.ends_at ? new Date(eventData.ends_at).toISOString() : null,
    price_min: eventData.price_min,
    cover_url: eventData.cover_url || null,
    images: eventData.images || [],
    capacity: eventData.unlimited_capacity ? null : (eventData.capacity || null),
    updated_at: new Date().toISOString(),
    access_type: accessType,
    external_ticket_url: externalUrl,
    whatsapp_number: (eventData.whatsapp_number || '').trim() || null,
    whatsapp_message: (eventData.whatsapp_message || '').trim() || null,
    video_url: (eventData.video_url || '').trim() || null,
    unlimited_capacity: Boolean(eventData.unlimited_capacity),
  };

  if (eventData.status) {
    updateFields.status = eventData.status;
  }

  const { data: updated, error: updateError } = await supabase
    .from('events')
    .update(updateFields)
    .eq('id', eventId)
    .select()
    .maybeSingle();

  if (updateError) {
    throw new Error(updateError.message || "Erreur lors de la mise à jour de l'événement");
  }

  if (ticketOptions && Array.isArray(ticketOptions) && (accessType === 'tickets' || accessType === 'free')) {
    const validTicketTypes = ['free', 'standard', 'vip', 'vvip'];
    const validTickets = ticketOptions.filter((t) => t.label.trim() && validTicketTypes.includes(t.ticket_type));

    for (const opt of validTickets) {
      if (opt.id && !opt.id.startsWith('temp-') && !opt.id.startsWith('fallback-')) {
        await supabase
          .from('ticket_options')
          .update({
            ticket_type: opt.ticket_type,
            label: opt.label.trim(),
            price: opt.price,
            quantity_total: opt.quantity_total,
            description: opt.description || null,
          })
          .eq('id', opt.id);
      } else {
        await supabase.from('ticket_options').insert({
          event_id: eventId,
          ticket_type: opt.ticket_type,
          label: opt.label.trim(),
          price: opt.price,
          quantity_total: opt.quantity_total,
          description: opt.description || null,
        });
      }
    }
  }

  if (collaborators && Array.isArray(collaborators) && organizerUserId) {
    const validCollabs = collaborators.filter((c) => c.user_id && c.user_id.trim());
    for (const c of validCollabs) {
      const { data: existing } = await supabase
        .from('event_collaborators')
        .select('id')
        .eq('event_id', eventId)
        .eq('user_id', c.user_id)
        .maybeSingle();

      if (!existing) {
        await supabase.from('event_collaborators').insert({
          event_id: eventId,
          user_id: c.user_id,
          role: c.role,
          invited_by: organizerUserId,
          status: 'pending',
        });
      }
    }
  }

  return updated ? hydrateEventCategories(updated as Event) : null;
}


/**
 * Reprogramme immédiatement un événement terminé.
 * Seules les dates et le statut changent : les billets, ventes,
 * participants, médias et collaborateurs sont conservés.
 */
export async function rescheduleEvent(eventId: string, startsAt: string, endsAt: string): Promise<Event> {
  if (!eventId) throw new Error("ID d'événement manquant.");
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) {
    throw new Error("La nouvelle date est invalide.");
  }
  if (start.getTime() <= Date.now()) throw new Error("La nouvelle date doit être dans le futur.");
  if (end.getTime() <= start.getTime()) throw new Error("La date de fin doit suivre la date de début.");

  const { data, error } = await supabase
    .from('events')
    .update({
      starts_at: start.toISOString(),
      ends_at: end.toISOString(),
      status: 'published',
      updated_at: new Date().toISOString(),
    })
    .eq('id', eventId)
    .select('*')
    .maybeSingle();

  if (error) throw new Error(error.message || "Impossible de reprogrammer l'événement.");
  if (!data) throw new Error("Événement introuvable ou droits de modification insuffisants.");
  return hydrateEventCategories(data as Event);
}

// ==================== DELETE & CANCEL EVENT ====================

export async function fetchEventDeletionInfo(
  eventId: string
): Promise<{ ticketsCount: number; collaboratorsCount: number; ticketOptionsCount: number; likesCount: number }> {
  const [tickets, collabs, options, likes] = await Promise.all([
    supabase.from('tickets').select('id', { count: 'exact', head: true }).eq('event_id', eventId).neq('status', 'cancelled'),
    supabase.from('event_collaborators').select('id', { count: 'exact', head: true }).eq('event_id', eventId),
    supabase.from('ticket_options').select('id', { count: 'exact', head: true }).eq('event_id', eventId),
    supabase.from('event_likes').select('id', { count: 'exact', head: true }).eq('event_id', eventId),
  ]);
  return {
    ticketsCount: tickets.count || 0,
    collaboratorsCount: collabs.count || 0,
    ticketOptionsCount: options.count || 0,
    likesCount: likes.count || 0,
  };
}

export async function cancelEvent(eventId: string): Promise<void> {
  const { error } = await supabase.from('events').update({ status: 'cancelled' }).eq('id', eventId);
  if (error) throw new Error(error.message || "Erreur lors de l'annulation");
}

export async function deleteEvent(eventId: string): Promise<void> {
  const { error } = await supabase.from('events').delete().eq('id', eventId);
  if (error) throw new Error(error.message || 'Erreur lors de la suppression');
}
