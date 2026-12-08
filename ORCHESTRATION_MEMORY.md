# ORCHESTRATION_MEMORY.md

Mémoire de coordination inter-agents (Frontend / Backend / QA / Sécurité / Perf).
Ne remplace pas FRONTEND_MEMORY.md ni BACKEND_MEMORY.md — les référence uniquement.

**Dernière mise à jour** : 2026-12-08
**Branche unique autorisée** : `FRONTEND-iA`
**Commit de référence (HEAD)** : `b27266cfc46cd7c5ef93940e41050add6efa87d9` (feat(onboarding): i18n demo content + a11y polish)

---

## 1. État projet (faits vérifiés)

| Élément | Valeur |
|---------|--------|
| Dépôt | Ulai12/GBAIGBANCE-BOLD |
| Branche active | FRONTEND-iA |
| main (non touchée) | 833a5bbc0dea53ff6e48f2de904ce9edc5fb646d |
| Supabase | lwwiolbofrqakvrdvbbj |
| Stack | React 18, TypeScript, Vite 8, Tailwind 3, Supabase JS, Motion, Express (server.ts) |
| Architecture | Voir **ARCHITECTURE_DECISIONS.md** (ADR-001 → ADR-008) |

### Architecture shell
- `src/App.tsx` ≈ 1,3 ko → shell (préservé)
- `src/AppContent.tsx` ≈ 31,6 ko → routes, toasts, booking, deep links (préservé)
- Séparation respectée.

### Zones gelées
- **Explorer par catégorie** : aucune modification sans demande explicite.

---

## 2. Programme fonctionnel (PROJECT_MEMORY)

| ID | Sujet | État |
|----|--------|------|
| A | Empty / loading + CTA → /explore | **Fait** |
| B | followers_count live | **Fait** |
| C | Wizard création | **Avancé** |
| D | Paiement billets | Code présent — **[Propriétaire]** |
| E | Préférences AI | **Fait** |
| F+ | Claim tickets | **Fait + polish** (normalizeClaimToken) |
| G | Onboarding i18n + a11y | **Fait** (b27266c) |

---

## 3. Priorités (architecture en tête)

### Priorité architecture (demande 2026-12-07)
1. Cartographie documentée dans ARCHITECTURE_DECISIONS.md — **Fait**.
2. Préserver couches `features` / `services` / `screens` ; ne pas monolithe-iser plus AppContent.
3. Aligner system prompts AI (server / constants / edge) si divergence prouvée — **NON VÉRIFIÉ contenu texte**.
4. Gros fichiers (wizard, BookingModal, scanner) : patches ciblés uniquement.

### P0 — Sécurité / paiement
1. **[Propriétaire]** `PAYMENT_WEBHOOK_SECRET` + staging.

### P1 — Fonction
1. Validation claim + like/follow non-démo.

### P2 — Qualité
1. typecheck / lint — **NON VÉRIFIÉ**.

---

## 4. Fichiers réservés / risques

| Zone | Notes |
|------|--------|
| ARCHITECTURE_DECISIONS.md | Source de vérité structure |
| FRONTEND_MEMORY / BACKEND_MEMORY | Ne pas écraser |
| Explorer | **GELÉ** |
| App.tsx / AppContent.tsx | Shell vs logique |
| Fichiers >25 ko | Risque troncature |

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
| Onboarding i18n + a11y | **Fait** (b27266c, 2026-12-08) |

---

## 7. Tests non exécutés

typecheck, lint, build, tests manuels, perf → **NON VÉRIFIÉ**.

---

## 8. Prochaines étapes

1. Propriétaire : P0 paiement.
2. Si demande : vérifier alignement prompts AI (lecture seule) ou typecheck.
3. Ne pas refactorer les gros écrans sans besoin mesurable.
4. Continuer polish a11y/i18n ciblé si besoin (AuthScreen, etc.).

---

## 9. Historique

- **2026-12-08** : HEAD = b27266c (onboarding i18n + a11y). Mémoire orchestration mise à jour. Aucun refactor applicatif.
- **2026-12-07** : ORCHESTRATION créée ; audit architecture ; ARCHITECTURE_DECISIONS.md ajouté. Aucun refactor applicatif.
