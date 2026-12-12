/**
 * Pont vers le cœur Rust (WebAssembly).
 * Stats, fusion des billets, classement et stock ne sont plus recalculés
 * de deux façons différentes dans l'interface.
 */

export interface RustTicket {
  id: string;
  price_paid: number;
  quantity?: number;
  status: string;
  created_at_ms: number;
  event_id: string;
  ticket_type?: string;
  source: 'server' | 'local';
}

export interface RustEvent {
  id: string;
  category?: string;
  main_category?: string;
  subcategory?: string;
  attendees?: number;
  views?: number;
  likes?: number;
  recent_likes_count?: number;
  featured?: boolean;
  starts_at_ms?: number;
  created_at_ms?: number;
  active?: boolean;
  terminated?: boolean;
  title?: string;
  city?: string;
  description?: string;
  location?: string;
}

export interface DiscoveryEvent extends RustEvent {
  created_at_ms?: number;
  ends_at_ms?: number;
  sales_end_at_ms?: number;
  price_min?: number;
  is_free?: boolean;
  capacity?: number;
  unlimited_capacity?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  organizer_id?: string | null;
  artist_id?: string | null;
}

export interface DiscoveryInput {
  events: DiscoveryEvent[];
  now_ms?: number;
  weekend_start_ms?: number;
  weekend_end_ms?: number;
  latitude?: number | null;
  longitude?: number | null;
  radius_km?: number;
  preferred_categories?: string[];
  followed_organizer_ids?: string[];
  followed_artist_ids?: string[];
  liked_event_ids?: string[];
}

export interface DiscoveryResult {
  featured: string[];
  trending: string[];
  upcoming: string[];
  weekend: string[];
  free: string[];
  newest: string[];
  last_chance: string[];
  nearby: string[];
  recommended: string[];
  unmissable: string[];
  candidate_count: number;
}

export interface CategoryShare {
  id: string;
  count: number;
  amount: number;
  percent: number;
}

export interface PlatformCoreStats {
  total_tickets: number;
  total_revenue: number;
  total_events: number;
  total_views: number;
  total_users: number;
  category_basis: 'revenue' | 'events';
  category_shares: CategoryShare[];
  timeline: Array<{ created_at_ms: number; price_paid: number; event_id: string }>;
}

export interface TimelineBucket {
  year: number;
  month: number;
  week: number | null;
  tickets: number;
  revenue: number;
  attendees: number;
  events: number;
}

export interface OrganizerPoint {
  year: number;
  month: number;
  day: number;
  tickets_sold: number;
  revenue: number;
  cumulative_tickets: number;
  cumulative_revenue: number;
}

interface WasmExports {
  memory: WebAssembly.Memory;
  gba_alloc: (len: number) => number;
  gba_exec: (ptr: number, len: number) => number;
  gba_last_len: () => number;
  gba_free: (ptr: number, len: number) => void;
}

let loading: Promise<WasmExports> | null = null;
let engine: 'rust' | 'js' = 'js';

export function statsEngine(): 'rust' | 'js' {
  return engine;
}

function wasmUrl(): string {
  const base = import.meta.env.BASE_URL || '/';
  return `${base}wasm/gbaigbance-core.wasm`;
}

export function initGbaCore(): Promise<void> {
  return load().then(() => undefined).catch(() => undefined);
}

async function load(): Promise<WasmExports | null> {
  if (typeof WebAssembly === 'undefined') return null;
  if (!loading) {
    loading = (async () => {
      const response = await fetch(wasmUrl());
      if (!response.ok) throw new Error('wasm');
      const { instance } = await WebAssembly.instantiate(await response.arrayBuffer(), {});
      engine = 'rust';
      return instance.exports as unknown as WasmExports;
    })().catch((error) => {
      loading = null;
      engine = 'js';
      throw error;
    });
  }
  try {
    return await loading;
  } catch {
    return null;
  }
}

async function exec<T>(payload: unknown): Promise<T | null> {
  const wasm = await load();
  if (!wasm) return null;
  let ptr = 0;
  let inLen = 0;
  let outPtr = 0;
  let outLen = 0;
  try {
    const bytes = new TextEncoder().encode(JSON.stringify(payload));
    inLen = bytes.length;
    ptr = wasm.gba_alloc(inLen);
    new Uint8Array(wasm.memory.buffer, ptr, inLen).set(bytes);
    outPtr = wasm.gba_exec(ptr, inLen);
    outLen = wasm.gba_last_len();
    wasm.gba_free(ptr, inLen);
    ptr = 0;
    const copy = new Uint8Array(outLen);
    copy.set(new Uint8Array(wasm.memory.buffer, outPtr, outLen));
    wasm.gba_free(outPtr, outLen);
    outPtr = 0;
    return JSON.parse(new TextDecoder().decode(copy)) as T;
  } catch {
    return null;
  } finally {
    if (ptr !== 0 && inLen > 0) {
      try { wasm.gba_free(ptr, inLen); } catch { /* ignore */ }
    }
    if (outPtr !== 0 && outLen > 0) {
      try { wasm.gba_free(outPtr, outLen); } catch { /* ignore */ }
    }
  }
}

export function tzOffsetMin(): number {
  return -new Date().getTimezoneOffset();
}

export async function corePlatformStats(input: {
  tickets: RustTicket[];
  events: RustEvent[];
  users: number;
}): Promise<PlatformCoreStats | null> {
  if (input.tickets.some((ticket) => (ticket.quantity ?? 1) > 1)) return null;
  return exec<PlatformCoreStats>({ op: 'platform_stats', ...input });
}

export async function coreTimeline(input: {
  period: 'current_month' | 'last_month' | 'quarter';
  nowMs: number;
  tickets: Array<{ id: string; created_at_ms: number; price_paid: number; quantity: number; status: string }>;
  events: Array<{ id: string; starts_at_ms: number; attendees: number }>;
}): Promise<TimelineBucket[] | null> {
  if (input.tickets.some((ticket) => ticket.quantity > 1)) {
    return timelineWithQuantities(input);
  }

  const result = await exec<{ buckets: TimelineBucket[] }>({
    op: 'timeline',
    period: input.period,
    now_ms: input.nowMs,
    tz_offset_min: tzOffsetMin(),
    tickets: input.tickets,
    events: input.events,
  });
  return result?.buckets ?? null;
}

function timelineWithQuantities(input: {
  period: 'current_month' | 'last_month' | 'quarter';
  nowMs: number;
  tickets: Array<{ created_at_ms: number; price_paid: number; quantity: number }>;
  events: Array<{ starts_at_ms: number; attendees: number }>;
}): TimelineBucket[] {
  const offsetMs = tzOffsetMin() * 60_000;
  const now = new Date(input.nowMs + offsetMs);
  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth();
  const quarter = input.period === 'quarter';
  const start = new Date(Date.UTC(
    currentYear,
    currentMonth + (quarter ? -2 : input.period === 'last_month' ? -1 : 0),
    1,
  ));
  const monthCount = quarter ? 3 : 1;
  const buckets: TimelineBucket[] = [];

  for (let index = 0; index < monthCount; index++) {
    const date = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + index, 1));
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + 1;
    const weeks = quarter ? [null] : [0, 1, 2, 3];
    for (const week of weeks) {
      buckets.push({ year, month, week, tickets: 0, revenue: 0, attendees: 0, events: 0 });
    }
  }

  const bucketFor = (timestamp: number): TimelineBucket | undefined => {
    if (!Number.isFinite(timestamp) || timestamp <= 0) return undefined;
    const date = new Date(timestamp + offsetMs);
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + 1;
    const monthBucket = buckets.find((bucket) => bucket.year === year && bucket.month === month);
    if (!monthBucket) return undefined;
    if (quarter) return monthBucket;
    const day = date.getUTCDate();
    const week = Math.min(3, Math.floor((day - 1) / 7));
    return buckets.find((bucket) => bucket.year === year && bucket.month === month && bucket.week === week);
  };

  for (const ticket of input.tickets) {
    const bucket = bucketFor(ticket.created_at_ms);
    if (!bucket) continue;
    bucket.tickets += Math.max(1, Math.floor(ticket.quantity || 1));
    bucket.revenue += Math.max(0, ticket.price_paid || 0);
  }
  for (const event of input.events) {
    const bucket = bucketFor(event.starts_at_ms);
    if (!bucket) continue;
    bucket.events += 1;
    bucket.attendees += Math.max(0, event.attendees || 0);
  }
  return buckets;
}

export async function coreMergeIds(serverIds: string[], localIds: string[], dropIds: string[]): Promise<string[] | null> {
  const result = await exec<{ ids: string[] }>({
    op: 'merge',
    server_ids: serverIds,
    local_ids: localIds,
    drop_ids: dropIds,
  });
  return result?.ids ?? null;
}

export async function coreRankIds(events: RustEvent[]): Promise<string[] | null> {
  const result = await exec<{ ids: string[] }>({ op: 'rank', events });
  return result?.ids ?? null;
}

export async function coreSearchIds(query: string, events: RustEvent[]): Promise<string[] | null> {
  const result = await exec<{ ids: string[] }>({ op: 'search', query, min_score: 1, events });
  return result?.ids ?? null;
}

export async function coreTrendIds(events: RustEvent[], nowMs = Date.now()): Promise<string[] | null> {
  if (events.length === 0) return null;
  const result = await exec<{ ids: string[] }>({ op: 'trend', now_ms: nowMs, events });
  return result?.ids ?? null;
}


function discoveryFallback(input: DiscoveryInput): DiscoveryResult {
  const now = input.now_ms ?? Date.now();
  const unique = new Map(input.events.filter((event) => !!event.id && event.active === true && !event.terminated &&
    (!(event.ends_at_ms && event.ends_at_ms > 0) || event.ends_at_ms > now)).map((event) => [event.id, event]));
  const candidates = [...unique.values()];
  const weekendStart = input.weekend_start_ms ?? 0;
  const weekendEnd = input.weekend_end_ms ?? 0;
  const distance = (a: number, b: number, c: number, d: number) => {
    const rad = (v: number) => v * Math.PI / 180;
    const x = Math.sin(rad(c-a)/2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d-b)/2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1-x));
  };
  const rank = (list: DiscoveryEvent[], score: (event: DiscoveryEvent) => number, limit = 8) =>
    list.map((event) => ({ event, score: score(event) }))
      .sort((a,b) => b.score-a.score || a.event.id.localeCompare(b.event.id))
      .map(({event}) => event.id).slice(0,limit);
  const active = candidates;
  const curated = active.filter((event) => event.featured);
  const featuredFallback = active.filter((event) => !event.featured);
  const featuredScore = (event: DiscoveryEvent) => {
    const completeness = ((event.title ?? '').trim() ? 3 : 0) +
      ((event.city ?? '').trim() ? 1 : 0) + ((event.description ?? '').trim() ? 1 : 0);
    const starts = event.starts_at_ms ?? 0;
    const upcomingScore = starts >= now && starts > 0 ? 24 : 0;
    const engagementScore = Math.log1p(Math.max(0,event.likes ?? 0)*3 +
      Math.max(0,event.attendees ?? 0)*4 + Math.max(0,event.views ?? 0)*0.5) * 3;
    const ageDays = event.created_at_ms ? Math.min(365,Math.max(0,now-event.created_at_ms)/86400000) : 180;
    return completeness + upcomingScore + engagementScore + 12/(1+ageDays/30);
  };
  const featuredIds = [
    ...rank(curated, (event) => -(event.starts_at_ms ?? 0)),
    ...rank(featuredFallback, featuredScore),
  ].slice(0,8);
  const upcoming = active.filter((event) => (event.starts_at_ms ?? 0) >= now && (event.starts_at_ms ?? 0) > 0);
  const trendScore = (event: DiscoveryEvent) => {
    const likes = Math.max(0,event.likes ?? 0);
    const recentLikes = Math.max(0,event.recent_likes_count ?? 0);
    const attendees = Math.max(0,event.attendees ?? 0);
    const views = Math.max(0,event.views ?? 0);
    const lifetime = likes*3 + attendees*5 + views*0.35;
    const ageDays = event.created_at_ms && now > 0
      ? Math.min(365,Math.max(1,(now-event.created_at_ms)/86400000)) : 180;
    const daysToStart = event.starts_at_ms && now > 0
      ? (event.starts_at_ms-now)/86400000 : 30;
    return Math.log1p(recentLikes/7)*18 + Math.log1p(lifetime/Math.sqrt(ageDays))*10 +
      Math.log1p(attendees)*4 + (daysToStart >= 0 && daysToStart <= 7 ? 8 : 0);
  };
  const trendCandidates = active.filter((event) =>
    (event.likes ?? 0) > 0 || (event.attendees ?? 0) > 0 ||
    (event.views ?? 0) > 0 || (event.recent_likes_count ?? 0) > 0
  );
  const diversity = (ids: string[]) => {
    const selected: string[] = [], orgCount = new Map<string,number>(), catCount = new Map<string,number>();
    const deferred: string[] = [];
    for (const id of ids) {
      const event = candidates.find((candidate) => candidate.id === id);
      if (!event) continue;
      const org = event.organizer_id || ("event:" + event.id), cat = event.main_category || event.category || "other";
      if ((orgCount.get(org) ?? 0) >= 2 || (catCount.get(cat) ?? 0) >= 3) { deferred.push(id); continue; }
      selected.push(id); orgCount.set(org,(orgCount.get(org) ?? 0)+1); catCount.set(cat,(catCount.get(cat) ?? 0)+1);
      if (selected.length >= 8) return selected;
    }
    return [...selected,...deferred].slice(0,8);
  };
  const pref = (input.preferred_categories ?? []).map((value) => value.toLowerCase());
  const followedOrgs = new Set(input.followed_organizer_ids ?? []);
  const followedArtists = new Set(input.followed_artist_ids ?? []);
  const liked = new Set(input.liked_event_ids ?? []);
  const distanceEvents = input.latitude != null && input.longitude != null
    ? active.filter((event) => event.latitude != null && event.longitude != null &&
      distance(input.latitude!,input.longitude!,event.latitude!,event.longitude!) <= (input.radius_km ?? 50))
    : [];
  return {
    featured: featuredIds,
    trending: diversity(rank(trendCandidates, trendScore)),
    upcoming: diversity(rank(upcoming, (event) => 1000/(1+Math.max(0,(event.starts_at_ms ?? now)-now)/3600000))),
    weekend: diversity(rank(active.filter((event) => {
      const starts = event.starts_at_ms ?? 0, ends = event.ends_at_ms ?? 0;
      return weekendStart > 0 && weekendEnd > weekendStart && starts > 0 && starts < weekendEnd &&
        (starts >= weekendStart || (ends > 0 && ends >= weekendStart));
    }), (event) => (event.likes ?? 0)*2 + (event.attendees ?? 0)*3 +
      Math.log1p(Math.max(0,event.recent_likes_count ?? 0)/7)*2 +
      ((event.starts_at_ms ?? 0) >= weekendStart ? 5 : 0))),
    free: diversity(rank(active.filter((event) => event.is_free || (event.price_min ?? 0) <= 0),
      (event) => -(event.starts_at_ms ?? 0))),
    newest: diversity(rank(active, (event) => event.created_at_ms ?? event.starts_at_ms ?? 0)),
    last_chance: diversity(rank(active.filter((event) => {
      const capacity = event.capacity ?? 0, remaining = Math.max(0,capacity-Math.max(0,event.attendees ?? 0));
      const low = !event.unlimited_capacity && capacity > 0 && remaining > 0 && remaining/capacity <= 0.15;
      const closing = (event.sales_end_at_ms ?? 0) > now && (event.sales_end_at_ms ?? 0)-now <= 72*3600000;
      return low || closing;
    }), (event) => {
      const capacity = event.capacity ?? 0, remaining = Math.max(0,capacity-Math.max(0,event.attendees ?? 0));
      const low = !event.unlimited_capacity && capacity > 0 && remaining > 0 && remaining/capacity <= 0.15;
      const closing = (event.sales_end_at_ms ?? 0) > now && (event.sales_end_at_ms ?? 0)-now <= 72*3600000;
      return (closing ? 100 : 0) + (low ? 60+(1-remaining/capacity)*20 : 0);
    })),
    nearby: diversity(rank(distanceEvents, (event) => 1000-distance(
      input.latitude!,input.longitude!,event.latitude!,event.longitude!))),
    recommended: diversity(rank(active, (event) => {
      const category = (event.category ?? "").toLowerCase();
      const mainCategory = (event.main_category ?? "").toLowerCase();
      const subcategory = (event.subcategory ?? "").toLowerCase();
      const affinity = pref.some((value) => value && (category.includes(value) || mainCategory.includes(value) || subcategory.includes(value))) ? 35 : 0;
      const social = (event.organizer_id && followedOrgs.has(event.organizer_id)) ||
        (event.artist_id && followedArtists.has(event.artist_id)) ? 40 : 0;
      const freshnessDays = event.created_at_ms ? Math.min(365,Math.max(0,now-event.created_at_ms)/86400000) : 180;
      const freshness = 18/(1+freshnessDays/14);
      const soon = (event.starts_at_ms ?? 0) >= now && (event.starts_at_ms ?? 0)>0 ? 12 : 0;
      const engagement = Math.log1p(Math.max(0,event.likes ?? 0)*3 + Math.max(0,event.attendees ?? 0)*5 + Math.max(0,event.views ?? 0)*0.35);
      const recentMomentum = Math.log1p(Math.max(0,event.recent_likes_count ?? 0))*4;
      return affinity+social+(liked.has(event.id)?8:0)+recentMomentum+engagement*2+freshness+soon;
    })),
    unmissable: diversity(rank(active, (event) =>
      ((event.title ?? "").trim()?2:0)+((event.city ?? "").trim()?1:0)+
      ((event.description ?? "").trim()?1:0)+
      ((event.starts_at_ms ?? 0)>=now && (event.starts_at_ms ?? 0)>0?10:0)+
      Math.log1p(Math.max(0,event.likes ?? 0)+Math.max(0,event.attendees ?? 0)*2))),
    candidate_count: candidates.length,
  };
}

export async function coreDiscoverIds(input: DiscoveryInput): Promise<DiscoveryResult> {
  const result = await exec<DiscoveryResult & { error?: string }>({ op: "discover", ...input });
  if (result && !result.error && Array.isArray(result.recommended)) return result;
  return discoveryFallback(input);
}

export async function coreOrganizerSeries(days: number, tickets: RustTicket[]): Promise<{
  points: OrganizerPoint[];
  tickets: number;
  revenue: number;
  by_type: Array<{ key: string; count: number; revenue: number }>;
} | null> {
  if (tickets.some((ticket) => (ticket.quantity ?? 1) > 1)) return null;
  return exec({
    op: 'organizer_series',
    days,
    now_ms: Date.now(),
    tz_offset_min: tzOffsetMin(),
    tickets,
  });
}

export async function coreStock(sold: number, capacity: number): Promise<{ remaining: number; percent_sold: number } | null> {
  return exec({ op: 'stock', sold, capacity });
}

export interface NearbyGeoEvent {
  id: string;
  latitude?: number | null;
  longitude?: number | null;
  title?: string;
  city?: string;
  category?: string;
  starts_at?: string;
  location_name?: string;
  price_min?: number | null;
  currency?: string | null;
}

export interface NearbyGeoResult {
  id: string;
  distance_km: number;
  road_distance_km?: number;
  travel_minutes?: number | null;
  title: string;
  city: string;
  category: string;
  starts_at: string;
  location_name: string;
  price_min: number | null;
  currency: string | null;
}

export async function coreHaversineDetails(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): Promise<{ distance_km: number; road_distance_km: number; travel_minutes: number | null }> {
  const res = await exec<{ distance_km: number; road_distance_km?: number; travel_minutes?: number | null }>({
    op: 'haversine',
    lat1,
    lng1,
    lat2,
    lng2,
  });
  if (res && typeof res.distance_km === 'number') {
    const roadKm =
      typeof res.road_distance_km === 'number'
        ? res.road_distance_km
        : Math.round(res.distance_km * (res.distance_km < 35 ? 1.28 : 1.15) * 10) / 10;
    return {
      distance_km: res.distance_km,
      road_distance_km: roadKm,
      travel_minutes: res.travel_minutes ?? null,
    };
  }
  const distKm = coreHaversineDistanceFallback(lat1, lng1, lat2, lng2);
  const roadKm = Math.round(distKm * (distKm < 35 ? 1.28 : 1.15) * 10) / 10;
  return {
    distance_km: distKm,
    road_distance_km: roadKm,
    travel_minutes: roadKm <= 60 ? Math.max(2, Math.round((roadKm / 24) * 60 + 4)) : null,
  };
}

export async function coreHaversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): Promise<number | null> {
  const details = await coreHaversineDetails(lat1, lng1, lat2, lng2);
  return details.distance_km;
}

export async function coreNearbyEvents(
  lat: number,
  lng: number,
  radiusKm = 25,
  limit = 10,
  events: NearbyGeoEvent[] = []
): Promise<{ count: number; radius_km: number; events: NearbyGeoResult[] }> {
  const res = await exec<{ count: number; radius_km: number; events: NearbyGeoResult[] }>({
    op: 'nearby_events',
    lat,
    lng,
    radius_km: radiusKm,
    limit,
    events,
  });
  if (res && Array.isArray(res.events)) return res;

  // Fallback JS
  const filtered = events
    .filter((e) => typeof e.latitude === 'number' && typeof e.longitude === 'number')
    .map((e) => {
      const d = (coreHaversineDistanceFallback(lat, lng, e.latitude!, e.longitude!));
      return {
        id: e.id,
        distance_km: d,
        title: e.title || '',
        city: e.city || '',
        category: e.category || '',
        starts_at: e.starts_at || '',
        location_name: e.location_name || '',
        price_min: e.price_min ?? null,
        currency: e.currency ?? 'XOF',
      };
    })
    .filter((e) => e.distance_km <= radiusKm)
    .sort((a, b) => a.distance_km - b.distance_km)
    .slice(0, limit);

  return { count: filtered.length, radius_km: radiusKm, events: filtered };
}

function coreHaversineDistanceFallback(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(6371 * c * 10) / 10;
}

export interface TicketSignatureResult {
  signature: string;
  qr_payload: string;
  short_code: string;
  valid: boolean;
}

export async function coreSignTicket(
  ticketId: string,
  eventId: string,
  tier = 'standard',
  createdAtMs = Date.now(),
  secretSalt?: string
): Promise<TicketSignatureResult> {
  const res = await exec<TicketSignatureResult>({
    op: 'ticket_signature',
    ticket_id: ticketId,
    event_id: eventId,
    tier,
    created_at_ms: createdAtMs,
    secret_salt: secretSalt,
  });
  if (res && res.qr_payload) return res;

  // Fallback signature
  const sig = `sig_${ticketId.slice(0, 8)}_${eventId.slice(0, 4)}`;
  return {
    signature: sig,
    qr_payload: `GBA-1:${ticketId}:${eventId}:${tier}:${createdAtMs}:${sig}`,
    short_code: `GBA-${ticketId.slice(0, 4).toUpperCase()}`,
    valid: true,
  };
}

export interface VerifyQrResult {
  valid: boolean;
  ticket_id?: string;
  event_id?: string;
  tier?: string;
  created_at_ms?: number;
  signature?: string;
  reason?: string | null;
  legacy?: boolean;
}

export async function coreVerifyQr(
  payload: string,
  eventId?: string,
  secretSalt?: string
): Promise<VerifyQrResult> {
  const res = await exec<VerifyQrResult>({
    op: 'verify_qr',
    payload,
    event_id: eventId,
    secret_salt: secretSalt,
  });
  if (res && typeof res.valid === 'boolean') return res;

  // Fallback basic check
  const trimmed = (payload || '').trim();
  if (!trimmed) return { valid: false, legacy: false, reason: 'QR Code vide' };
  if (trimmed.startsWith('GBA-1:')) {
    const parts = trimmed.split(':');
    if (parts.length !== 6) {
      return { valid: false, legacy: false, reason: 'Payload QR code invalide ou incomplet' };
    }
    const ticketId = parts[1].trim();
    const payloadEventId = parts[2].trim();
    const tier = parts[3].trim();
    const ts = Number(parts[4].trim());
    const sig = parts[5].trim();
    if (!ticketId || !payloadEventId || !Number.isFinite(ts)) {
      return { valid: false, legacy: false, reason: 'Payload QR code corrompu' };
    }
    if (!/^[a-f0-9]{24}$/i.test(sig) && !sig.startsWith('sig_')) {
      return { valid: false, legacy: false, reason: 'Format de signature invalide' };
    }
    if (eventId && eventId.trim() && eventId.trim() !== payloadEventId) {
      return {
        valid: false,
        legacy: false,
        ticket_id: ticketId,
        event_id: payloadEventId,
        reason: 'Ce billet appartient à un autre événement',
      };
    }
    return { valid: true, legacy: false, ticket_id: ticketId, event_id: payloadEventId, tier, created_at_ms: ts };
  }
  if (trimmed.length < 8) {
    return { valid: false, legacy: false, reason: 'Format de QR code non reconnu' };
  }
  return { valid: true, ticket_id: trimmed, event_id: eventId, tier: 'standard', legacy: true };
}

export interface FinancialFeesResult {
  total_amount: number;
  platform_fee: number;
  operator_fee: number;
  organizer_payout: number;
  fee_percent: number;
  fixed_fee: number;
  currency: string;
}

export async function coreFinancialFees(
  pricePaid: number,
  quantity = 1,
  paymentMethod: 'mobile_money' | 'card' | 'free' = 'mobile_money'
): Promise<FinancialFeesResult> {
  const res = await exec<FinancialFeesResult>({
    op: 'financial_fees',
    price_paid: pricePaid,
    quantity,
    payment_method: paymentMethod,
  });
  if (res && typeof res.total_amount === 'number') return res;

  // Fallback JS
  const total = pricePaid * quantity;
  const pct = paymentMethod === 'card' ? 0.035 : paymentMethod === 'free' ? 0 : 0.025;
  const fixed = paymentMethod === 'card' ? 100 : paymentMethod === 'free' ? 0 : 50;
  const platformFee = total > 0 ? Math.round(total * pct + fixed) : 0;
  const operatorFee = total > 0 ? Math.round(total * 0.012) : 0;
  return {
    total_amount: total,
    platform_fee: platformFee,
    operator_fee: operatorFee,
    organizer_payout: Math.max(0, total - platformFee),
    fee_percent: Math.round(pct * 100),
    fixed_fee: fixed,
    currency: 'XOF',
  };
}

export async function coreFuzzySearch(
  query: string,
  events: RustEvent[]
): Promise<string[] | null> {
  const result = await exec<{ ids: string[] }>({ op: 'fuzzy_search', query, events });
  return result?.ids ?? null;
}

