# ORCHESTRATION_MEMORY.md

Mémoire de coordination inter-agents (Frontend / Backend / QA / Sécurité / Perf).
Ne remplace pas FRONTEND_MEMORY.md ni BACKEND_MEMORY.md — les référence uniquement.

**Dernière mise à jour** : 2027-01-02
**Branche unique autorisée** : `FRONTEND-iA`
**Commit de référence (HEAD)** : `0073826fccf512ef58527a136e8ff3232cd33a6d` (polish visuel modal de réclamation billets cadeaux sur TicketsScreen)

---

## 1. État projet (faits vérifiés)

| Élément | Valeur |
|---------|--------|
| Dépôt | Ulai12/GBAIGBANCE-BOLD |
| Branche active | FRONTEND-iA |
| main (non touchée) | 833a5bbc0dea53ff6e48f2de904ce9edc5fb646d |
| Supabase | lwwiolbofrqakvrdvbbj |
| Stack | React 18, TypeScript 5.5, Vite 8, Tailwind 3, Supabase JS 2.57, Motion 13, Express 5 |
| Architecture | Voir **ARCHITECTURE_DECISIONS.md** (ADR-001 → ADR-008) |

### Architecture shell
- `src/App.tsx` ≈ 1,3 ko → shell (préservé)
- `src/AppContent.tsx` ≈ 31,6 ko → routes, toasts, booking, deep links (préservé)
- Séparation respectée.

### Zones gelées
- **Explorer par catégorie** : aucune modification sans demande explicite.

---

## 2. Programme fonctionnel (PROJECT_MEMORY + historique)

| ID | Sujet | État |
|----|--------|------|
| A | Empty / loading + CTA → /explore | **Fait** (Home 9 states + Artist/Organizer detail + autres) |
| B | followers_count live | **Fait** |
| C | Wizard création | **Avancé** |
| D | Paiement billets | Code présent — **[Propriétaire]** |
| E | Préférences AI | **Fait** |
| F+ | Claim tickets | **Fait + polish** |
| G | Onboarding i18n + a11y | **Fait** (b27266c) |
| H | EditEventScreen i18n + skeleton + a11y KPIs | **Quasi-complet** (c1bec6f, 433fce1, restore a1e65be) |
| I | Skeletons structurés Tickets / Notifications | **Fait** (6045896 / af8771d) |
| J | Skeleton structuré grille événements ProfileScreen | **Fait** (e37b19a / a1d1143) |
| K | Skeletons structurés ArtistDetail + OrganizerDetail | **Fait** (80554d5) |
| L | Skeleton structuré BookingModal (options + quantité + paiement) | **Fait** (27f02e5 / af6054d) |
| M | HomeScreen empty states CTA « Découvrir des événements » → /explore | **Fait** (bca7271 + docs df9b691) |
| N | ArtistDetail + OrganizerDetail empty CTA → /explore | **Fait** (85f3577) |
| O | Localisation + polish BookingModal (parcours d'achat) | **Fait** (1ac07de) |
| P | a11y EventDetail description expand (min-h44 + ARIA) | **Fait** (1a9ee68) |
| Q | Password strength meter on AuthScreen signup | **Fait** (1512d74b + i18n) |
| R | Polish OrganizerDashboardScreen (skeleton structuré + empty CTA + focus-visible) | **Fait** (f7b0c39 / f943f3f) |
| S | Indicateur stock faible barre réservation EventDetail | **Fait** (b9732b7a / 1d4c5f50) |
| T | Indicateur stock faible dans BookingModal (badges + bannière) | **Fait** (e51f58d) |
| U | Mini aperçu billet sur écran de succès BookingModal | **Fait** (3e3a1eb) |
| V | Polish style billet (dashed separator, hiérarchie, alt, responsive) sur succès BookingModal | **Fait** (819631c) |
| W | Polish visuel modal réclamation (claim) billets cadeaux sur TicketsScreen | **Fait** (0073826) |

---

## 3. Priorités (architecture en tête)

### Priorité architecture
1. Cartographie documentée dans ARCHITECTURE_DECISIONS.md — **Fait**.
2. Préserver couches `features` / `services` / `screens` ; ne pas monolithe-iser plus AppContent.
3. Alignement system prompts AI — **NON VÉRIFIÉ contenu texte**.
4. Gros fichiers (wizard, BookingModal, scanner, EditEvent) : patches ciblés uniquement.

### P0 — Sécurité / paiement
1. **[Propriétaire]** `PAYMENT_WEBHOOK_SECRET` + staging.

### P1 — Fonction
1. Validation claim + like/follow non-démo (compteurs).

### P2 — Qualité
1. typecheck / lint / build — **NON VÉRIFIÉ**.
2. Polish a11y/i18n restant ciblé (Auth, etc.) si demandé.

---

## 4. Fichiers réservés / risques

| Zone | Notes |
|------|--------|
| ARCHITECTURE_DECISIONS.md | Source de vérité structure |
| FRONTEND_MEMORY / BACKEND_MEMORY | Ne pas écraser |
| Explorer | **GELÉ** |
| App.tsx / AppContent.tsx | Shell vs logique |
| Fichiers >25 ko | Risque troncature. BookingModal.tsx ~47 ko, EventDetailScreen.tsx ~54 ko — patches seulement. |

---

## 5. Actions propriétaire

- [ ] PAYMENT_WEBHOOK_SECRET
- [ ] Proxy Vercel AI prod
- [ ] Test paiement staging
- [ ] Test like/follow non-démo

---

## 6. Missions

| Mission | Statut |
|---------|--------|
| Baseline orchestration | **Fait** |
| Audit architecture + ADR | **Fait** (2026-12-07) |
| Onboarding i18n + a11y | **Fait** (b27266c) |
| EditEventScreen localisation + skeleton + KPIs | **Quasi-complet** (2026-12-14) |
| Skeletons Tickets + Notifications | **Fait** (2026-12-16) |
| Skeleton ProfileScreen events | **Fait** (2026-12-17) |
| Skeletons ArtistDetail + OrganizerDetail | **Fait** (2026-12-18) |
| Skeleton structuré BookingModal | **Fait** (2026-12-19) |
| HomeScreen empty states CTA → /explore | **Fait** (2026-12-20, bca7271 / df9b691) |
| ArtistDetail + OrganizerDetail empty CTA → /explore | **Fait** (2026-12-22, 85f3577) |
| Localisation BookingModal (FR/EN) + polish total | **Fait** (2026-12-24, 1ac07de) |
| a11y EventDetail expand button | **Fait** (2026-12-25, 1a9ee68) |
| Password strength meter AuthScreen | **Fait** (2026-12-27, 1512d74b) |
| Polish OrganizerDashboardScreen skeleton + empty + a11y | **Fait** (2026-12-28, f7b0c39) |
| Indicateur stock faible EventDetail réservation | **Fait** (2026-12-29, b9732b7a) |
| Indicateur stock faible BookingModal (badges + bannière) | **Fait** (2026-12-30, e51f58d) |
| Mini aperçu billet écran succès BookingModal | **Fait** (2026-12-31, 3e3a1eb) |
| Polish style billet (dashed, hiérarchie, alt, responsive) succès BookingModal | **Fait** (2027-01-01, 819631c) |
| Polish visuel modal réclamation (claim) TicketsScreen | **Fait** (2027-01-02, 0073826) |

---

## 7. Tests non exécutés

typecheck, lint, build, tests manuels, perf → **NON VÉRIFIÉ**.

---

## 8. Prochaines étapes

1. Propriétaire : P0 paiement.
2. Si demande : typecheck / lint ciblé, ou polish a11y restant.
3. Ne pas refactorer les gros écrans sans besoin mesurable.
4. Continuer patches ciblés uniquement.

---

## 9. Historique

- **2027-01-02** : HEAD = 0073826fccf512ef58527a136e8ff3232cd33a6d (polish visuel modal de réclamation billets cadeaux sur TicketsScreen : icône Gift, cibles min-h-48, meilleure hiérarchie, dark mode, micro-interactions. Aucun changement de logique métier. Mise à jour FRONTEND_MEMORY. Incident placeholder temporaire résolu). Activation Master Architect. Mémoire orchestration synchronisée. Aucun refactor applicatif. Explorer gelé. main intacte.
- **2027-01-01** : HEAD = eec7accb3747247c39c5989e870b4a5c894bb0e0 (docs FRONTEND_MEMORY after ticket-style polish). Commit applicatif 819631c : polish mini aperçu billet sur écran de succès BookingModal (séparateur dashed, meilleure hiérarchie, alt text, hauteur responsive) + clé i18n bookingConfirmed. Activation Master Architect. Mémoire orchestration synchronisée. Aucun refactor applicatif. Explorer gelé. main intacte.
- **2026-12-31** : HEAD = 3e3a1eb53a36e304c23608107970a27fb6f07a65 (mini aperçu billet sur écran de succès BookingModal : carte visuelle couverture + titre + date + quantité, clés i18n singular/plural). Activation Master Architect. Mémoire orchestration synchronisée. Aucun refactor applicatif. Explorer gelé. main intacte.
- **2026-12-30** : HEAD = e51f58db7af0506da432cd234c29b5dc8345a545 (indicateur stock faible dans BookingModal : badges sur options + bannière si ≤20, clés i18n bookingLowStock/bookingLastTicket). Activation Master Architect. Mémoire orchestration synchronisée. Aucun refactor applicatif. Explorer gelé. main intacte.
- **2026-12-29** : HEAD = 1d4c5f503e0eb51597735854156d60758a18c6f3 (docs FRONTEND_MEMORY after low stock badge). Commit applicatif b9732b7a : indicateur stock faible (totalRemaining ≤ 20) sur barre de réservation EventDetailScreen + clés i18n FR/EN. Patch ciblé (+7 lignes TSX). Activation Master Architect. Mémoire orchestration synchronisée. Aucun refactor applicatif. Explorer gelé. main intacte.
- **2026-12-28** : HEAD = f943f3f9df6d499f607dc5d8487be5cfd8a39f3e (docs FRONTEND_MEMORY after OrganizerDashboard polish). Commit applicatif f7b0c39 : structured skeleton (image+meta+actions), enhanced empty state with prominent CTA (min-h44 + focus-visible), consistent focus rings on action buttons. Activation Master Architect. Mémoire orchestration synchronisée. Aucun refactor applicatif. Explorer gelé. main intacte.
- **2026-12-27** : HEAD = cd48f1e716e2e6396d1144c9c4e37e8bf9b3769d (password strength meter on AuthScreen signup + docs restore FRONTEND_MEMORY). Activation Master Architect. Mémoire orchestration synchronisée. Aucun refactor applicatif. Explorer gelé. main intacte.
- **2026-12-26** : HEAD = 2802f3bcd7bd042001654dc8acdc53002a4a1cf3 (docs: note BACKEND_MEMORY restoration incident in FRONTEND_MEMORY). Activation Master Architect. Mémoire orchestration synchronisée. Incidents de placeholder sur BACKEND_MEMORY.md restaurés (commits cc7a6f70, e3e09f4e). Aucun refactor applicatif. Explorer gelé. main intacte.
- **2026-12-25** : HEAD = 1a9ee684713691a91bb269d68f73420fbe7e64fb (a11y touch target + ARIA sur bouton "Lire plus / Lire moins" EventDetailScreen). Activation Master Architect. Mémoire orchestration synchronisée. Aucun refactor applicatif. Explorer gelé. main intacte.
- **2026-12-24** : HEAD = 1ac07de41928b059ed2311c1b58725100951c994 (localisation complète BookingModal FR/EN). Activation Master Architect. Mémoire orchestration synchronisée. Aucun refactor applicatif. Explorer gelé. main intacte.
- **2026-12-23** : HEAD = 876d5b946ea5b6c0af2bb829c4dff6d0795c1f26 (docs BookingModal localization). Activation Master Architect. Mémoire orchestration synchronisée. Aucun refactor applicatif. Explorer gelé. main intacte.
- **2026-12-22** : HEAD = 85f3577727945c292f32a75f62e1f8f5cfd380e0 (feat CTA empty states ArtistDetail + OrganizerDetail → /explore). Activation Master Architect. Mémoire orchestration synchronisée. Aucun refactor applicatif. Explorer gelé. main intacte.
- **2026-12-20** : HEAD = df9b691 (docs memory after HomeScreen empty state CTAs → /explore). Mémoire orchestration synchronisée. Aucun refactor applicatif. Explorer gelé.
- **2026-12-19** : HEAD = af6054db (docs memory after structured skeleton in BookingModal). Mémoire orchestration synchronisée. Aucun refactor applicatif.
- **2026-12-18** : HEAD = 80554d59 (feat structured EventCardSkeleton on Artist and Organizer detail). Mémoire orchestration synchronisée. Aucun refactor applicatif.
- **2026-12-17** : HEAD = a1d1143a (docs memory after Profile events structured skeleton). Mémoire orchestration synchronisée. Aucun refactor applicatif.
- **2026-12-16** : HEAD = af8771d6 (docs memory after structured skeletons Tickets/Notifications). Mémoire orchestration synchronisée. Aucun refactor applicatif.
- **2026-12-15** : HEAD = ec5ae6db (docs memory after EditEvent restore + Favorites skeleton). Mémoire orchestration synchronisée. Aucun refactor applicatif. Backend CHECK événements status (007cfa9).
- **2026-12-14** : HEAD = a1e65be (restore EditEventScreen après placeholder). Skeleton + i18n KPIs + a11y action targets (c1bec6f / 433fce1). Mémoire orchestration synchronisée. Aucun refactor applicatif.
- **2026-12-08** : HEAD = b27266c (onboarding i18n + a11y).
- **2026-12-07** : ORCHESTRATION créée ; audit architecture ; ARCHITECTURE_DECISIONS.md ajouté.
