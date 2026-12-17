import { supabase, isSupabaseConfigured } from '@/services/supabase';
import type { EventComment, EventReaction, EventQuestion, PublicProfile } from '@/types';

async function fetchProfilesByIds(ids: string[]): Promise<Map<string, PublicProfile>> {
  const map = new Map<string, PublicProfile>();
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return map;
  const { data } = await supabase
    .from('public_profiles')
    .select('id, name, avatar_url, role, is_demo')
    .in('id', unique);
  (data || []).forEach((p) => map.set(p.id, p as PublicProfile));
  return map;
}

function assertRpcOk(error: { message?: string } | null, data: unknown, fallback: string): Record<string, unknown> {
  if (error) throw new Error(error.message || fallback);
  if (!data || typeof data !== 'object') throw new Error(fallback);
  const rec = data as Record<string, unknown>;
  if (rec.success === false) {
    throw new Error(typeof rec.error === 'string' ? rec.error : fallback);
  }
  return rec;
}

export async function fetchEventComments(eventId: string): Promise<EventComment[]> {
  const { data, error } = await supabase
    .from('event_comments')
    .select('*')
    .eq('event_id', eventId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  const comments = (data as EventComment[]) || [];
  const profileMap = await fetchProfilesByIds(comments.map((c) => c.user_id));
  comments.forEach((c) => {
    c.profile = profileMap.get(c.user_id);
  });
  return comments;
}

export async function addEventComment(
  eventId: string,
  _userId: string,
  body: string,
  isOrganizerReply = false
): Promise<void> {
  const { error } = await supabase
    .from('event_comments')
    .insert({ event_id: eventId, body, is_organizer_reply: isOrganizerReply });
  if (error) throw new Error(error.message);
}

export async function deleteEventComment(commentId: string): Promise<void> {
  const { error } = await supabase.from('event_comments').delete().eq('id', commentId);
  if (error) throw new Error(error.message);
}

export async function fetchEventReactions(eventId: string): Promise<EventReaction[]> {
  const { data, error } = await supabase.from('event_reactions').select('*').eq('event_id', eventId);
  if (error) throw error;
  return (data as EventReaction[]) || [];
}

export async function toggleEventReaction(eventId: string, userId: string, emoji: string): Promise<void> {
  const { data: existing } = await supabase
    .from('event_reactions')
    .select('id')
    .eq('event_id', eventId)
    .eq('user_id', userId)
    .eq('emoji', emoji)
    .maybeSingle();

  if (existing) {
    const { error: delErr } = await supabase.from('event_reactions').delete().eq('id', existing.id);
    if (delErr) throw new Error(delErr.message);
  } else {
    const { error: insErr } = await supabase.from('event_reactions').insert({ event_id: eventId, emoji });
    if (insErr) throw new Error(insErr.message);
  }
}

export async function fetchEventQuestions(eventId: string): Promise<EventQuestion[]> {
  const { data, error } = await supabase
    .from('event_questions')
    .select('*')
    .eq('event_id', eventId)
    .order('answered_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  const questions = (data as EventQuestion[]) || [];
  const ids = questions.flatMap((q) => [q.user_id, q.answered_by].filter(Boolean) as string[]);
  const profileMap = await fetchProfilesByIds(ids);
  questions.forEach((q) => {
    q.profile = profileMap.get(q.user_id);
    if (q.answered_by) q.answerer = profileMap.get(q.answered_by);
  });
  return questions;
}

export async function addEventQuestion(eventId: string, _userId: string, question: string): Promise<void> {
  const { error } = await supabase.from('event_questions').insert({ event_id: eventId, question });
  if (error) throw new Error(error.message);
}

export async function answerEventQuestion(
  questionId: string,
  answer: string,
  answeredBy: string
): Promise<void> {
  const { error } = await supabase
    .from('event_questions')
    .update({ answer, answered_by: answeredBy, answered_at: new Date().toISOString() })
    .eq('id', questionId);
  if (error) throw new Error(error.message);
}

export async function toggleOrganizationFollow(organizationId: string, userId: string): Promise<boolean> {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  const sessionUserId = sessionData.session?.user?.id;
  if (sessionError || !sessionUserId || sessionUserId !== userId) {
    throw new Error('Connectez-vous pour suivre une organisation.');
  }

  const { data, error } = await supabase.rpc('toggle_organization_follow', {
    p_organization_id: organizationId,
  });
  const result = assertRpcOk(error, data, 'Impossible de mettre à jour l’abonnement');
  return result.following === true;
}

/** Favori / like evenement — RPC atomique, uniquement avec une session authentifiée. */
export async function toggleEventLike(eventId: string): Promise<boolean> {
  // 1) Lire la session locale
  let { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) {
    throw new Error(sessionError.message || 'Session indisponible. Reconnectez-vous.');
  }

  // 2) Si pas de JWT, tenter un refresh (cas fréquent sur mobile après veille)
  if (!sessionData.session?.user?.id) {
    const { data: refreshed, error: refreshError } = await supabase.auth.refreshSession();
    if (refreshError || !refreshed.session?.user?.id) {
      throw new Error('Connectez-vous pour gérer vos favoris.');
    }
    sessionData = refreshed;
  }

  // 3) Vérifier que le serveur reconnaît encore l'utilisateur
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user?.id) {
    throw new Error('Session expirée. Reconnectez-vous pour gérer vos favoris.');
  }

  const { data, error } = await supabase.rpc('toggle_event_like', {
    p_event_id: eventId,
  });

  // Messages plus précis pour le toast (au lieu de « problème réseau » générique)
  if (error) {
    const msg = error.message || '';
    const code = (error as { code?: string }).code || '';
    if (code === 'PGRST301' || /JWT|expired|session/i.test(msg)) {
      throw new Error('Session expirée. Reconnectez-vous pour gérer vos favoris.');
    }
    if (code === 'PGRST202' || /could not find.*function|does not exist/i.test(msg)) {
      throw new Error('Service favoris indisponible. Réessayez dans un instant.');
    }
    if (/network|fetch|Failed to fetch|timeout/i.test(msg)) {
      throw new Error('Problème réseau. Vérifiez votre connexion et réessayez.');
    }
    throw new Error(msg || 'Impossible de mettre en favori');
  }

  const rec = assertRpcOk(null, data, 'Impossible de mettre en favori');
  return rec.liked === true;
}

export async function toggleArtistFollow(artistId: string, userId: string): Promise<boolean> {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  const sessionUserId = sessionData.session?.user?.id;
  if (sessionError || !sessionUserId || sessionUserId !== userId) {
    throw new Error('Connectez-vous pour suivre un artiste.');
  }

  const { data, error } = await supabase.rpc('toggle_artist_follow', {
    p_artist_id: artistId,
  });
  const result = assertRpcOk(error, data, 'Impossible de mettre à jour l’abonnement');
  return result.following === true;
}

export async function isFollowingArtist(artistId: string, userId: string): Promise<boolean> {
  const { data } = await supabase
    .from('artist_follows')
    .select('artist_id')
    .eq('artist_id', artistId)
    .eq('user_id', userId)
    .maybeSingle();
  return !!data;
}

const ANALYTICS_VISITOR_KEY = 'gba_analytics_visitor_v1';

function getAnalyticsVisitorKey(): string {
  try {
    const existing = localStorage.getItem(ANALYTICS_VISITOR_KEY);
    if (existing) return existing;
    const created = crypto.randomUUID();
    localStorage.setItem(ANALYTICS_VISITOR_KEY, created);
    return created;
  } catch {
    return crypto.randomUUID();
  }
}

export async function incrementEventViews(eventId: string): Promise<void> {
  if (!isSupabaseConfigured || !eventId) return;
  try {
    const { error } = await supabase.rpc('record_event_view', {
      p_event_id: eventId,
      p_visitor_key: getAnalyticsVisitorKey(),
    });
    if (error) throw error;
  } catch (error) {
    console.warn('[event-views] Unable to record view:', error);
  }
}

export function subscribeToEventViews(eventId: string, callback: (views: number) => void) {
  if (!isSupabaseConfigured || !eventId) return () => {};
  const channel = supabase
    .channel(`event-views-${eventId}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'events', filter: `id=eq.${eventId}` },
      (payload) => {
        if (payload.new && typeof (payload.new as { views_count?: number }).views_count === 'number') {
          callback((payload.new as { views_count: number }).views_count);
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export function subscribeToEventAttendees(eventId: string, callback: (count: number) => void) {
  if (!isSupabaseConfigured || !eventId) return () => {};
  const channel = supabase
    .channel(`event-attendees-${eventId}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'events', filter: `id=eq.${eventId}` },
      (payload) => {
        if (payload.new && typeof (payload.new as { attendees_count?: number }).attendees_count === 'number') {
          callback((payload.new as { attendees_count: number }).attendees_count);
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
