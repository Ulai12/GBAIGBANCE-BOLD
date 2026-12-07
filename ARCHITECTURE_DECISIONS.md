# ARCHITECTURE_DECISIONS.md

Décisions et cartographie architecture — GBAIGBANCE-BOLD
Branche de référence : `FRONTEND-iA`
Date d’audit : 2026-12-07
Commit d’observation : `311832b` (puis commits docs suivants)

Ce fichier décrit **ce qui existe** et les **contraintes à respecter**. Ce n’est pas une invitation à tout réécrire.

---

## ADR-001 — Shell vs logique applicative

**Contexte** : un seul gros `App.tsx` mélange providers, routes et UI → difficile à maintenir et risque de troncature.

**Décision** :
- `src/App.tsx` (~1,3 ko) : providers globaux + `ErrorBoundary` + `BrowserRouter` + lazy spike Liquid Glass.
- `src/AppContent.tsx` (~32 ko) : routes, onglets, toasts, booking modal, deep links, rappels billets, View Transitions.

**Conséquence** : ne pas réinjecter la logique métier dans `App.tsx`. Préserver la séparation.

**Sources** : code distant vérifié 2026-12-07.

---

## ADR-002 — Organisation par couches + domaines

**Couches observées** :

| Couche | Dossier | Rôle |
|--------|---------|------|
| Entrée | `main.tsx`, `App.tsx` | Bootstrap, PWA, Sentry différé, MotionConfig |
| Shell UI | `app-shell/` | Auth, BottomNav, Theme, Toast, Router exports |
| Écrans | `screens/` | Pages plein écran (lazy dans AppContent) |
| Composants UI | `components/` | Cartes, modales, carousel, scanner… |
| Domaines métier | `features/` | events, tickets, artists, organizers, profiles, users, notifications, ai |
| Services transverses | `services/` | auth, supabase client, AI, rappels, scanner, cache |
| Infra | `infrastructure/` | supabase client setup, cache, pwa, sentry, analytics |
| Sécurité | `security/` | RBAC (`canManageEvents`) |
| Navigation | `navigation/` | RouteWrappers, CreatorAccessRoute |
| i18n | `locales/` | domaines FR/EN |
| Types | `types/` | modèles partagés |
| Utils / lib | `utils/`, `lib/` | navigation safe, rpcErrors, rust-core WASM |

**Backend côté app** :
- `server.ts` (Express local / API)
- `api/` (handlers Vercel : ai, events)
- `supabase/` (migrations, edge functions)

**Décision** : le métier billets/événements vit dans `features/*` (queries, mutations, RPC, payment). Les écrans orchestrent ; ils ne doivent pas devenir le seul endroit où vit la logique métier.

---

## ADR-003 — Domaines métier prioritaires

| Domaine | Emplacement principal | Notes |
|---------|----------------------|--------|
| Événements | `features/events/` | queries, mutations, interactions (likes), reports, status, collaborators |
| Billets / paiement | `features/tickets/` | service, rpc, payment |
| Artistes / orgs / profils / users | `features/*` | follows, stats |
| AI | `features/ai` + `services/ai*` + `api/ai*` + edge Supabase | triple surface (client, proxy Vercel, edge) |
| Auth / session | `contexts/AppContext` + `services/auth` + Supabase Auth | session JWT source de vérité pour RPC |
| Favoris | `contexts/FavoritesContext` + RPC toggles | attendre session résolue |

---

## ADR-004 — Chargement et performance

**Décisions observées** :
- Lazy loading des écrans et modales lourdes dans `AppContent`.
- CSS modulaire : `index.css` + `motion-2026.css` + `perf-mobile.css`.
- Sentry initialisé en différé (`requestIdleCallback`).
- PWA via `vite-plugin-pwa` + événements custom de mise à jour.
- `MotionConfig reducedMotion="user"`.
- Classes feed : `gba-feed-item`, content-visibility (mémoires antérieures).

**Risque** : certains écrans/modales restent très gros (wizard ~109 ko, BookingModal ~44 ko, scanner ~46 ko). Toute modification doit être **patch ciblé**, jamais remplacement tronqué.

---

## ADR-005 — Front ↔ Supabase

**Décision** :
- Client Supabase dans `services/supabase` / `infrastructure/supabase`.
- Mutations sensibles via **RPC SECURITY DEFINER** (book, payment, toggles) avec `EXECUTE` retiré pour `anon` quand auth requise.
- Contraintes CHECK en base (XOF entier, E.164, dates, claim_token, free⇒price 0, etc.) — le front doit envoyer des données conformes.

**Conséquence** : une UI qui « a l’air de marcher » ne prouve pas le flux ; toujours vérifier session + RPC + RLS.

---

## ADR-006 — Zones gelées et fichiers critiques

| Zone | Règle |
|------|--------|
| Explorer par catégorie | **GELÉE** sans demande explicite |
| `App.tsx` / `AppContent.tsx` | Séparation shell / logique |
| Fichiers > ~25 ko | Patch ciblé ; vérifier taille après commit |
| Secrets / clés | Jamais dans le frontend, logs ou commits |

---

## ADR-007 — Points de tension architecture (faits + hypothèses)

**Faits** :
1. `AppContent.tsx` concentre routes + toasts + booking + deep links + rappels → fichier central, sensible.
2. Double surface services : `src/services/*` et `src/features/*/service|rpc` — historique acceptable si les features restent la source métier.
3. AI multi-chemins (client stream, `api/`, edge Supabase, `server.ts`) → risque de divergence system prompt (déjà noté dans AGENTS.md).
4. Gros écrans monolithes (wizard, edit event) → dette de maintenabilité, pas un bug fonctionnel prouvé.

**Hypothèses (NON VÉRIFIÉ en runtime)** :
- Alignement strict des trois system prompts AI (server / constants / edge).
- Couverture complète des routes lazy sans crash de chunk.

---

## ADR-008 — Ce qu’on ne fait PAS sans besoin prouvé

- Pas de migration vers un autre framework.
- Pas de découpage massif d’écrans « pour la beauté ».
- Pas de fusion `features` + `services` globale.
- Pas de toucher Explorer par catégorie.
- Pas de merge vers main sans demande.

Toute évolution structurelle doit : besoin vérifié, plan minimal, tests, mise à jour de ce fichier.

---

## Historique

- **2026-12-07** : Première cartographie Master Architect (observation code + arborescence). Aucun refactor applicatif.
