# ORCHESTRATION_MEMORY.md

Mémoire de coordination inter-agents (Frontend / Backend / QA / Sécurité / Perf).
Ne remplace pas FRONTEND_MEMORY.md ni BACKEND_MEMORY.md — les référence uniquement.

**Dernière mise à jour** : 2026-12-07
**Branche unique autorisée** : `FRONTEND-iA`
**Commit de référence (HEAD)** : `2b9b7dc51601ff0ebfd6e8f7b5614fa1c8959b1d`

---

## 1. État projet (faits vérifiés)

| Élément | Valeur |
|---------|--------|
| Dépôt | Ulai12/GBAIGBANCE-BOLD |
| Branche active | FRONTEND-iA |
| SHA HEAD | 2b9b7dc51601ff0ebfd6e8f7b5614fa1c8959b1d |
| Dernier commit | docs: create ORCHESTRATION_MEMORY.md — baseline audit 2026-12-07 |
| main (non touchée) | 833a5bbc0dea53ff6e48f2de904ce9edc5fb646d |
| Supabase | lwwiolbofrqakvrdvbbj |
| Stack | React 18, TypeScript, Vite 8, Tailwind 3, Supabase JS, Motion, Express (server.ts) |

### Architecture shell
- `src/App.tsx` ≈ 1,3 ko → shell (préservé)
- `src/AppContent.tsx` ≈ 31,6 ko → logique applicative (préservé)
- Séparation respectée.

### Zones gelées
- **Explorer par catégorie** : aucune modification structure / apparence / interactions / données sans demande explicite.

---

## 2. Programme fonctionnel (PROJECT_MEMORY)

| ID | Sujet | État |
|----|--------|------|
| A | Empty / loading + CTA → /explore | **Fait** |
| B | followers_count live | **Fait** |
| C | Wizard création | **Avancé** (confirmation FR/EN à valider) |
| D | Paiement billets | Code présent — **[Propriétaire]** secret + staging |
| E | Préférences AI | **Fait** |
| F+ | Claim tickets | **Fait + polish** (normalize + login guard) |

---

## 3. Priorités ordonnées (P0 → P4)

### P0 — Sécurité / paiement / données
1. **[Propriétaire]** Configurer `PAYMENT_WEBHOOK_SECRET` + test flux initiate/confirm/webhook en staging.
2. Ne jamais confirmer un paiement sans preuve PSP vérifiée (déjà dans BACKEND_MEMORY).

### P1 — Fonction majeure
1. Validation manuelle claim ticket (URL collée + deep link + non connecté).
2. Validation like / follow non-démo (compteurs COUNT source de vérité).

### P2 — Bugs / intégrité
1. Audit ESLint + typecheck léger (non exécuté dans cet audit).
2. Presence badges polish si besoin.

### P3 — UX / perf
1. Continuer a11y cibles ≥44px là où des hardcodes restent.
2. Perf déjà partiellement en place (motion-2026, content-visibility, gba-feed-item).

### P4 — Amélioration
1. Décision : compteurs sur `profiles` (followers/following) — A VALIDER.
2. Déplacer extension pg_net hors public (limitation native).

---

## 4. Fichiers réservés / risques conflits

| Zone | Responsable | Notes |
|------|-------------|--------|
| FRONTEND_MEMORY.md | Frontend | Ne pas écraser |
| BACKEND_MEMORY.md | Backend | Ne pas écraser |
| PROJECT_MEMORY.md | Lecture seule côté agents (sur main aussi) |
| Explorer / catégories | **GELÉ** | — |
| App.tsx / AppContent.tsx | Shell vs logique | Préserver séparation |
| Fichiers >25 ko | Tous | Risque troncature connecteur → préférer gh api / patch ciblé |

---

## 5. Actions propriétaire (non automatisables)

- [ ] `PAYMENT_WEBHOOK_SECRET` dans dashboard Supabase
- [ ] Confirmer proxy Vercel `/api/ai/assistant/stream` en production
- [ ] Tester paiement Mobile Money en staging (pas de débit réel en validation)
- [ ] Tester like événement + follow artiste/org non-démo

---

## 6. Missions actives

| Mission | Objectif | Statut |
|---------|----------|--------|
| Baseline orchestration | Créer ce fichier + état réel | **Fait** (commit 2b9b7dc) |
| Aucune autre mission concurrente | — | — |

---

## 7. Tests non exécutés dans cet audit

- `npm run typecheck`
- `npm run lint`
- Build Vite / Preview Vercel
- Tests manuels authentifiés (like, claim, réservation gratuite)
- Mesures perf (INP, LCP)

→ Marqués **NON VÉRIFIÉ**.

---

## 8. Prochaines étapes recommandées (ordre)

1. **Propriétaire** : secrets paiement + test staging (P0).
2. Agent : lancer `typecheck` + `lint` en lecture seule si environnement dispo, sinon documenter.
3. Agent : si demande utilisateur → polish presence badges OU finaliser messages confirmation wizard (C).
4. Ne pas toucher Explorer par catégorie.

---

## 9. Historique orchestration

- **2026-12-07** : Création initiale ORCHESTRATION_MEMORY.md (commit 2b9b7dc). Branche FRONTEND-iA. Audit structure + mémoires + package.json. Aucune modification code applicatif.
