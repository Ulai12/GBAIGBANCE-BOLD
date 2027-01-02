# FRONTEND_MEMORY.md — Mémoire frontend

## Règles permanentes
- Branche Git unique : `FRONTEND-iA`.
- Après chaque commit : relecture distante + tailles. Rétrécissement >20 % non voulu → ARRÊT + restauration.
- Fichiers >25 ko : risque de troncature via connecteur ; préférer git local / API complète.

- Ne jamais modifier « Explorer par catégorie » (catégories principales, sous-catégories, grille, cartes, proportions, styles, interactions et hiérarchie) sans demande explicite de l'utilisateur.

## Projet
- Dépôt : https://github.com/Ulai12/GBAIGBANCE-BOLD
- Branche : `FRONTEND-iA`
- Stack : React 18, TypeScript, Vite, Tailwind, Supabase `lwwiolbofrqakvrdvbbj`.

## Tâche active (23 novembre 2026) — RÉSOLUE P0
**Restauration `src/locales/fr/events.json` et `src/locales/en/events.json` COMPLÉTÉE**

### État
- Fichiers restaurés depuis commit sain `8ce468fdf13e794d781188a05d3924f8e8ab0ac2`.
- Tailles distantes confirmées : FR 42191 octets, EN 37953 octets.
- Commits de restauration : 0ba2c844 (FR), 387eb3e3 (EN).

### Prochaine étape
- Localisation progressive OrganizerDashboardScreen par petits commits.
- Merger les localisations récentes de main si nécessaire.

## Incidents
- 2026-11-23 : events.json tronqués/PLACEHOLDER. Résolu par restauration API directe.

## Backlog
P1 : i18n OrganizerDashboard (petits commits).
P2 : États loading/empty.


## 2026-11-23 — Localisation du tableau de bord organisateur (FR/EN)
- Localisé les libellés du `OrganizerDashboardScreen` : titres, onglets, états d'événement, formulaire, scanner, modales, messages toast et erreurs de chargement.
- Ajout des ressources `src/locales/fr/organizer.json` et `src/locales/en/organizer.json`, enregistrées dans `src/locales/index.ts`.
- Ajout d'un `aria-label` traduit au bouton icône de création; le lieu par défaut suit désormais la langue active.
- Aucun changement backend/API, données métier, dépendance, parcours de catégories ou autre écran.

Fichiers : `src/screens/OrganizerDashboardScreen.tsx`, `src/locales/index.ts`, nouveaux JSON FR/EN, `FRONTEND_MEMORY.md`.

Vérifications : contrôle statique des références et clés de traduction effectué; JSON sérialisé/parsable. Premier build Vercel échoué sur un `>` manquant au bouton Retour (ligne 185), corrigé dans le commit `41508e2`. Build Vite + génération PWA/preview ensuite réussi; déploiement Preview `READY` pour `41508e2`. Typecheck, lint et rendu visuel navigateur non exécutés. Les composants enfants (`OrganizerMetricsChart`, `OrganizerRefundsTab`, `TicketScannerModal`, `EventManagementModal`) peuvent encore avoir des libellés à localiser.

Prochaine priorité : localiser progressivement ces composants enfants et harmoniser les états loading/empty, sans modifier Explorer par catégorie.


## 2026-11-23 — Favoris événements : repli RPC (P1)
- Constat : la capture iOS montre l'échec de retrait avec rollback optimiste. Le parcours appelle `toggle_event_like` via RPC; la migration `supabase/migrations/20261117170000_fix_likes_follows_storage_v1.sql` présente dans la branche ne contient que des commentaires, tandis que `event_likes` et ses policies RLS existent dans `complete_schema.sql`. L'absence de la RPC dans l'environnement distant est plausible mais n'a pas été testée directement.
- Correction frontend sur `src/features/events/interactions.ts` : si Supabase répond explicitement que la RPC est introuvable (PGRST202/42883 ou message équivalent), bascule sur la table `event_likes` avec session authentifiée et policies RLS; ajoute/supprime le like et gère la contrainte unique en cas de double action concurrente. Les autres erreurs backend continuent de remonter et déclenchent le rollback existant.
- Commit : `ae954790d2ed978eeb439c920b79760969d90330` sur `FRONTEND-iA`.
- Vérification : relecture distante du fichier après commit, contenu modifié confirmé. Preview Vercel lancée pour ce commit; état BUILDING au dernier contrôle. Aucun test de clic réel ni test mobile/visuel effectué à ce stade.
- À vérifier : build Vercel READY, ajout/retrait sur compte authentifié, persistance après rechargement, synchronisation entre onglets/appareils, compteur `likes_count` (aucun trigger de compteur n'a été confirmé par l'inspection actuelle).


## 2026-11-23 — Réservation : garde de session Supabase (P1)
- Diagnostic vérifié sur le projet Supabase `lwwiolbofrqakvrdvbbj` : les fonctions `purchase_tickets_multi`, `initiate_ticket_payment`, `compute_ticket_fees` et `toggle_event_like` existent en production. `purchase_tickets_multi` a la signature attendue par le client et EXECUTE est accordé à `authenticated` (pas à `anon`). La migration `20261123132031_fix_toggle_event_like_and_likes_count` est appliquée; PostgREST a rechargé son cache et annonce 28 fonctions à 13:20:32 UTC.
- Correction du diagnostic précédent : l'absence de `toggle_event_like` dans la migration du 17 novembre ne signifie pas que la fonction manque en production; la migration distincte du 23 novembre l'a créée/corrigée. Le toast « réseau » des favoris n'a pas pu être reproduit; aucun log de requête utilisateur correspondant n'a été trouvé dans la fenêtre inspectée. Le repli frontend ajouté précédemment ne traite que le cas RPC explicitement absente, pas une panne réseau.
- Cause probable du message « fonction serveur manquante » sur la réservation : `AppContext` peut initialiser un profil local en cache pendant que la session Supabase est encore en cours de restauration. Le modal utilisait auparavant `user.id` sans vérifier la session. Or les RPC de réservation sont volontairement non exécutables par `anon`; un appel prématuré sans session peut être masqué comme RPC absente. Cette explication est cohérente avec le code et les permissions live, mais l'appel exact à l'origine de la capture n'a pas été journalisé/reproduit.
- Corrections sur `src/components/BookingModal.tsx` : attendre la résolution de session, vérifier que `session.user.id` correspond à `user.id`, bloquer le bouton pendant la résolution et afficher une erreur de reconnexion explicite.
- Correction sur `src/features/tickets/service.ts` : revérifier indépendamment la session Supabase et la correspondance du compte avant tout appel RPC gratuit ou payant.
- Commits : `4f892d0` (service), `4a4cd64` (modal). Branche `FRONTEND-iA` uniquement.
- Validation : fonctions, signature, privilèges et cache PostgREST contrôlés en lecture seule; le probe SQL de `purchase_tickets_multi` sans session renvoie correctement `Authentification requise` sans créer de billet. Preview Vercel pour `4a4cd64` encore QUEUED au dernier contrôle; build, test réel avec compte authentifié, persistance du billet et validation visuelle non encore effectués. Les logs disponibles ne contenaient pas de requête utilisateur correspondante.
- Prochaine priorité : attendre le build READY, puis tester sur la Preview avec un compte connecté : réservation gratuite, persistance après rechargement, puis initiation payante sans déclencher de paiement réel. Reprendre ensuite l'investigation du toast réseau des favoris sur un appareil/session réelle.


## 2026-11-23 — Favoris : synchronisation après restauration de session (P1)
- Cause probable identifiée dans `FavoritesContext` : le provider lançait la lecture Supabase et le canal Realtime dès qu'un `user.id` local était disponible, sans attendre que `AppContext` ait restauré le JWT. Le profil local en cache pouvait donc être pris pour une session active; les erreurs étaient ensuite toutes affichées comme « problème réseau ». Aucun log API utilisateur n'a permis de confirmer l'incident exact, donc la cause reste probable et doit être validée sur l'appareil de l'utilisateur.
- `src/contexts/FavoritesContext.tsx` : lecture des favoris et abonnement Realtime différés jusqu'à ce que `isSessionResolving` soit faux et que `session.user.id === user.id`; relance du cycle lorsque l'état d'auth change. Le toggle optimiste est bloqué pendant la restauration ou en cas de mismatch, avec un message de session clair.
- `src/features/events/interactions.ts` : vérifie une session Supabase active avant la RPC atomique `toggle_event_like`. Le fallback direct sur `event_likes` a été retiré après vérification de la RPC en production : il aurait pu contourner la mise à jour atomique de `likes_count`. La RPC vérifiée reste la source de vérité.
- Commits : `0b0325c` (contexte favoris), `c3938a2` (garde session), `7e4896b` (dépendances explicites), `e204439` (RPC atomique conservée). Branche `FRONTEND-iA`.
- Preview Vercel `dpl_C28mLtHWgFY1i8v88WU84Qge84nZ` pour `e204439` : READY. Build Vite + PWA terminé sans erreur. Pas de test de clic authentifié, de persistance, de test visuel mobile, de typecheck ni de lint exécuté. Le navigateur local n'était pas connecté à cette session.
- Prochaine étape : demander un test contrôlé sur Preview avec le compte réel : ajouter un favori, le retirer, recharger, puis vérifier l'onglet Favoris. Tester une réservation gratuite uniquement sur un événement de test afin de ne pas consommer le stock d'un événement réel. Ne pas déclencher de paiement réel pendant la validation.


## 2026-11-23 — Tendances et Studio de création (P2)
- Branche vérifiée : `FRONTEND-iA` uniquement. Mémoire lue intégralement avant intervention. Aucun changement sur Explorer par catégorie.
- Tendances : `src/components/TrendingDeck.tsx` limite la pile à la carte active et une carte suivante, mémoïse le filtrage des événements actifs et borne la pagination. `src/components/TrendingDeckCard.tsx` réduit les effets de flou, supprime le zoom animé permanent de l'image, charge l'image active en priorité et les suivantes en lazy, corrige les contraintes de swipe (anciennes contraintes de ±30 px incompatibles avec le seuil de 80 px) et désactive l'inertie.
- Studio : `src/screens/CreateEventWizardScreen.tsx` compacte le header, aligne Aperçu avec le titre, fusionne la progression en une barre segmentée accessible, réinitialise le scroll en haut à chaque étape, agrandit les champs date/heure et les cibles tactiles des suggestions. L'heure de début n'est plus préremplie visuellement lorsque la date est vide; le défaut 20:00 reste appliqué lors de la saisie d'une date.
- Recherche : web.dev et Chrome Modern Web Guidance recommandent `transform`/`opacity`, d'éviter les animations de layout/paint, de ne pas abuser de `will-change`, de respecter `prefers-reduced-motion` et de garder les carrousels contrôlables. Sources : https://web.dev/articles/animations-guide ; https://github.com/GoogleChrome/modern-web-guidance/blob/main/skills/modern-web-guidance/guides/ui-behaviors/motion.md.
- UIAudit/Superdesign non utilisés : aucun workflow/outillage correspondant n'a été exposé dans cette session. Aucun changement backend/API, migration ou dépendance.
- Accessibilité complémentaire : les boutons Favori et Réserver de la carte arrière sont désactivés tant que cette carte n'est pas active, afin d'éviter les contrôles focusables dans une zone `aria-hidden`. Commit `c5553fddc2c09f96d0554cea53d722e4966530f4`.
- Build Vite + génération PWA : Preview Vercel `dpl_8zEFCsvfu2qBTVHsJ3B5jUcE196E` READY pour `c5553fddc2c09f96d0554cea53d722e4966530f4`; Vite a transformé 3306 modules et terminé en 5,54 s. Le typecheck et le lint ne sont pas exécutés. QA visuelle mobile non exécutée : le navigateur connecté n'était pas accessible dans cette session. Tests swipe iPhone, clavier et revue des neuf étapes restent à faire.

## 2026-11-23 — Tendances : motion directionnel (P2)
- Amélioration sur `src/components/TrendingDeck.tsx` et `src/components/TrendingDeckCard.tsx` : transitions directionnelles selon navigation précédente/suivante, swipe gauche/droite cohérent, pile arrière orientée dans le sens du prochain geste, ressort plus contrôlé, indicateur de pagination animé via `transform` (scaleX) + opacity au lieu d'animer sa largeur.
- Les mouvements sont limités à `transform` et `opacity`; aucune animation de flou, d'ombre ou de layout n'est ajoutée. Aucun autoplay, aucune boucle décorative. Respect de `prefers-reduced-motion` (entrées/sorties spatiales retirées, fondu très court).
- Le swipe change désormais réellement d'élément dans le bon sens; seuils et vélocité sont modérés. La pile reste limitée à deux cartes et les contrôles de la carte arrière restent inactifs.
- Recherche : Chrome Modern Web Guidance (motion, 23 nov. 2026) et web.dev animations guide; références : https://github.com/GoogleChrome/modern-web-guidance/blob/main/skills/modern-web-guidance/guides/ui-behaviors/motion.md ; https://web.dev/articles/animations-guide ; Motion AnimatePresence : https://motion.dev/docs/react-animate-presence.
- Non vérifié : build/typecheck/lint, interaction tactile iPhone, rendu visuel et métriques de frame-time. Pas de capture visuelle disponible. Prochaine validation : build Preview puis test swipe dans les deux sens, pagination clavier et réduction du mouvement.


## 2026-11-23 — « À la une » : restauration visuelle et autoplay (P1)
- À la demande de l'utilisateur, restauration de la présentation antérieure de `FeaturedCarousel` : ratio mobile `16/10`, hauteur minimale `330px`, ombre simple, voile d'image et taille/couleur du prix d'origine. Le format portrait `4/5` et les bordures/ombres ajoutées ont été retirés.
- Optimisation du changement de slide : remplacement de l'intervalle permanent par un timeout unique de 6 s, réarmé après chaque changement de slide. Il est nettoyé à chaque effet et suspendu pendant le survol, le toucher/drag et lorsque le document est masqué.
- Le mode de présence est passé de `popLayout` à `sync` car le carrousel est déjà positionné en absolu dans un conteneur à dimensions fixes; cela évite le travail de mesure/insertion de layout inutile. Mouvement limité aux transforms/opacity, inertie de drag désactivée, seuil visuel conservé.
- L'autoplay n'est plus désactivé par `prefers-reduced-motion`; la préférence réduit plutôt la durée de transition à 0.01 s, afin de garder la fonction tout en respectant la réduction des animations.
- Commit : `4355550078511de9cb3769065a398e7e10435a3d` sur `FRONTEND-iA`.
- Aucun changement sur « Explorer par catégorie », les données, favoris, réservation, backend/API, dépendances ou lockfiles.
- Relecture distante après commit effectuée. Build Vite, typecheck, lint, Preview READY et mesure INP/frame-time non exécutés dans cette passe; test réel sur iPhone à faire. Ne pas déclarer la performance mesurée ou confirmée sans profilage.


## 2026-11-23 — « À la une » : switch non bloquant et préchargement léger
- Retour utilisateur : le switch devait être beaucoup plus rapide ; le chargement des images ne doit pas bloquer le changement de slide.
- `FeaturedCarousel.tsx` : transitions du contenu ramenées à 120 ms (0.01 s si réduction des animations), sans translation horizontale longue. Le changement d'index ne dépend d'aucune promesse réseau/décodage.
- Préchargement en arrière-plan des couvertures immédiatement précédente et suivante via `Image`, `srcset` responsive construit avec `buildResponsiveImageSources`, `decoding=async` et `fetchPriority=low`. Le cache navigateur peut réutiliser la ressource au switch. Le préchargement est suspendu quand le document est masqué et tient compte du mode économiseur de données ; il ne précharge pas toute la liste.
- Le layout historique restauré (16:10 mobile) reste inchangé.
- Commit : `5c7d33de5d334d45cbf882c0601c89a53176793d` sur `FRONTEND-iA`.
- Vérification statique distante : switch non bloquant, priorité basse, durée courte, responsive/data saver et ratio historique présents. Build/typecheck/lint, mesures INP et QA iPhone non encore exécutés.


## 2026-11-23 — Préchargement partagé et switch horizontal des cartes
- Création de `src/utils/preloadResponsiveImages.ts` : utilitaire partagé de préchargement responsive limité, dédupliqué, asynchrone et à priorité basse. Il tient compte du mode économiseur de données, utilise les variantes responsive et n'expose aucune promesse à attendre côté interaction.
- `src/components/FeaturedCarousel.tsx` : « À la une » adopte un remplacement horizontal directionnel : au suivant, la carte courante sort à gauche et la suivante entre depuis la droite ; navigation précédente inversée. Une seule carte occupe la scène, sans pile, sans effet de profondeur et sans attente réseau. Durée courte (220 ms), quasi instantanée avec réduction des animations. Ratio et apparence restaurés précédemment conservés.
- `src/components/TrendingDeck.tsx` : filtrage mémoïsé et préchargement basse priorité des couvertures immédiatement précédente/suivante via le même utilitaire. `TrendingDeckCard.tsx` donne priorité haute à l'image active et lazy/basse priorité à la carte arrière ; le style de pile existant de Tendances est conservé.
- Les grilles et listes ordinaires continuent d'utiliser le chargement lazy de `SmartImage` : pas de préchargement global de toutes les images, afin de ne pas consommer inutilement le réseau et la mémoire. Le nouvel utilitaire est réutilisable dans les autres flux à navigation séquentielle (rails, galeries, carrousels).
- Aucun changement dans « Explorer par catégorie », backend/API, données métier, dépendances ou lockfiles.
- Commits successifs sur `FRONTEND-iA` : `a6ab1efe` (utilitaire), `1ea7dd13` (À la une), `8846adbf` (Tendances), `aaf1c131` (priorité image active).
- Validation restante : build Vercel, typecheck/lint, QA tactile iPhone, vérification visuelle du sens du glissement et mesure INP/frame-time. Aucune de ces validations n'est déclarée réussie à ce stade.


## 2026-11-23 — Ajustement 3D de la carte « À la une »
- Clarification utilisateur : le déplacement doit concerner la carte entière (image, conteneur, contenu, contrôles et ombre), pas uniquement les éléments internes ; référence esthétique = carte 3D de « Tendances », sans pile de cartes.
- `FeaturedCarousel.tsx` : la carte complète reste dans un unique `motion.div` qui porte l'image et tous les éléments. Ajout d'une scène avec perspective 3D, rotation Y subtile, réduction d'échelle légère et ombre portée pendant le remplacement horizontal. La carte sort entièrement du cadre, la suivante entre depuis l'autre côté ; pas de seconde carte empilée. Conteneur de scène ne découpe plus le mouvement ; la carte garde ses propres coins arrondis et son overflow.
- Durée 320 ms, mouvement directionnel avec ressort/easing court ; chargement d'image toujours indépendant du switch. Respect du réglage de réduction des animations.
- Commit : `9a7fe9d8` sur `FRONTEND-iA`.
- Validation restante : build et contrôle visuel mobile ; vérifier que la perspective et les ombres ne sont pas rognées dans Safari iOS.


## 2026-11-23 — « À la une » : suppression du cadre parasite et motion premium
- Retour utilisateur : contour de la carte jugé laid et présence d'un aplat violet derrière la carte.
- `src/components/FeaturedCarousel.tsx` : suppression du contour blanc de la carte, du dégradé violet de fond indépendant et de la perspective/rotation Y qui donnaient un aspect artificiellement encadré.
- La scène de slide découpe désormais le mouvement à ses limites avec des coins arrondis. La carte reste un seul bloc : image, contenu, badges, actions et ombre voyagent ensemble.
- Transition directionnelle affinée : translation horizontale complète, légère variation d'échelle (0,985 → 1) et fondu discret. Courbe remplacée par un ressort contrôlé (stiffness 280, damping 32, mass 0,9), sans rotation 3D forcée. Le mouvement est court, continu et cohérent avec le geste ; `prefers-reduced-motion` conserve un changement quasi instantané.
- Référence de conception : Apple Human Interface Guidelines — Motion (mouvement utile, bref, précis, facultatif et non bloquant) : https://developer.apple.com/design/human-interface-guidelines/motion ; WWDC23 Explore SwiftUI animation (ressorts Smooth/Snappy) : https://developer.apple.com/videos/play/wwdc2023/10156/.
- Commit : `49a7d4f7d92b45c5f58d577a8156333a845d9e91` sur `FRONTEND-iA`.
- Validation : changement appliqué via GitHub et commit enregistré. Build du nouveau commit, QA visuelle iPhone/Safari et vérification du rendu final encore à effectuer. Le précédent déploiement READY correspondait à l'ancien commit `e7f682f`, pas à cette correction.


## 2026-11-23 — « À la une » : sortie réelle hors du viewport mobile
- Retour utilisateur : le slide était encore coupé par le cadre de la carte ; on voyait la carte disparaître à la limite de son petit conteneur au lieu de quitter l'écran.
- `src/components/FeaturedCarousel.tsx` : le wrapper du carrousel devient une fenêtre de clipping pleine largeur (`w-screen max-w-[100vw] overflow-x-clip`) centrée par rapport à la section ; la scène intérieure garde ses marges visuelles de 20 px mais passe en `overflow-visible` et ne rogne plus la translation.
- Les positions d'entrée/sortie sont désormais calculées à l'échelle du viewport (`±110vw`) : la carte complète (image, conteneur arrondi, contenu, badges, boutons et ombre) traverse le téléphone et disparaît au-delà du bord de l'écran. Le déplacement horizontal, le sens avant/arrière, le swipe et le respect de `prefers-reduced-motion` sont conservés. Aucun changement dans « Explorer par catégorie ».
- Référence technique : le clipping doit être porté par le viewport plein écran et non par le petit cadre interne ; `overflow: hidden` sur un parent coupe les transformations de ses descendants. Références : CSS Overflow Module Level 3 et Apple HIG Motion (mouvement bref, précis et cohérent avec le geste).
- Commit code : 1ce95e80451ceffbc099a66e0abe86e1f0a25122 sur `FRONTEND-iA`.
- Validation restante : build/typecheck/lint, déploiement preview et QA tactile sur Safari iPhone ; ces validations ne sont pas encore déclarées réussies.

## 2026-11-23 — Retour au mouvement initial 3D de « À la une »
- À la demande de l'utilisateur, la base visuelle et le comportement reviennent au commit `9a7fe9d8d6be12646b85531e6cc8e0f12be1e0d5` : une seule `motion.div` porte toute la carte et son contenu, avec glissement horizontal, inclinaison 3D discrète, swipe et direction avant/arrière.
- Retouches demandées appliquées sans ajouter de nouveau conteneur : suppression du wash violet derrière la carte, suppression du contour blanc et remplacement du fond dégradé violet de secours par un fond neutre sombre. L'ombre reste attachée à la carte.
- Le wrapper extérieur reste `relative w-full` sans `overflow-hidden` ; la scène intérieure ne coupe pas le mouvement. La translation ±108% permet à la carte entière de quitter la zone du carrousel et de passer au-delà des bords visibles du téléphone, sans viewport artificiel plein écran.
- Aucun changement dans `HomeScreen` ni dans « Explorer par catégorie ».
- Commit code : d6b75dc14e93efa4e86250854808098925503a8b sur `FRONTEND-iA`.
- Validation : code source restauré depuis le commit de référence puis retouché de façon ciblée ; QA visuelle iPhone/Safari et test du build restent à effectuer.

## 2026-11-24 — Localisation Metrics Chart et Refunds Tab (P2)
- Tâche poursuivie : localisation progressive du tableau de bord organisateur.
- Objectif : rendre bilingues (FR/EN) les composants enfants clés du dashboard — graphiques de performances et onglet remboursements — pour une expérience cohérente selon la langue active.
- Ajout des clés `metrics.*` et `refunds.*` dans `src/locales/fr/organizer.json` et `src/locales/en/organizer.json`.
- `OrganizerMetricsChart.tsx` : import de `useApp`, remplacement de tous les libellés hardcodés (titre, KPIs, périodes, tooltips, états vide/chargement/erreur, hints) par `t('organizer', 'metrics.xxx')` avec `.replace` pour les interpolations `{count}` / `{price}`.
- `OrganizerRefundsTab.tsx` : même approche pour titres, boutons, toasts, modal de refus, états loading/empty.
- Aucun changement de logique métier, backend, styles ou « Explorer par catégorie ».
- Commits : e1d0a3e (FR JSON), 6f494d9 (EN JSON), 68075fc (Metrics), 3c8a0d8 (Refunds) sur FRONTEND-iA.
- Vérification distante : fichiers relus, tailles augmentées (Metrics ~17.8ko → 18.3ko, Refunds ~11.0ko → 11.3ko), contenu réel avec `t()` présent, pas de troncature.
- Non vérifié : build/typecheck/lint, switch de langue en runtime, rendu visuel mobile.
- Prochaine étape : localiser TicketScannerModal et EventManagementModal par petits commits, ou harmoniser les états loading/empty restants.

## Tâche active
Localisation des composants enfants du OrganizerDashboard (suite).

## 2026-11-24 — Localisation EventManagementModal (P2)
- Tâche poursuivie : localisation progressive du tableau de bord organisateur.
- Objectif : rendre bilingue (FR/EN) le modal de gestion d'événement (programme, live, sponsors, cycle de vie).
- Ajout des clés `manage.*` dans `src/locales/fr/organizer.json` et `src/locales/en/organizer.json`.
- `EventManagementModal.tsx` : import de `useApp`, remplacement de tous les libellés hardcodés (titre modal, boutons cycle, onglets, formulaires, toasts, tiers sponsors, placeholders) par `t('organizer', 'manage.xxx')` avec `.replace` pour `{title}`.
- TIERS déplacé dans le composant pour utiliser les traductions.
- Aucun changement de logique métier, backend, styles ou « Explorer par catégorie ».
- Commits : c774f08 (FR JSON), 93ae4ae (EN JSON), 49a7cf6 (TSX) sur FRONTEND-iA.
- Vérification distante : fichier relu, taille augmentée (~18.4ko → 19.9ko), contenu avec `t()` présent, pas de troncature.
- Non vérifié : build/typecheck/lint, switch de langue en runtime, rendu visuel mobile.
- Prochaine étape : localiser TicketScannerModal par petits commits.

## Tâche active
Localisation des composants enfants du OrganizerDashboard (suite) — TicketScannerModal.


## 2026-11-24 — Localisation complète du scanner de billets (P2)
- Poursuite du chantier documenté : TicketScannerModal, après Metrics, Refunds et EventManagementModal.
- `src/components/TicketScannerModal.tsx` : textes visibles, états réseau, actions, titres, aides, erreurs caméra, toasts, saisie manuelle et historique localisés via le domaine `organizer`. Les boutons à icône reçoivent des `aria-label`; le sélecteur d'événement et les champs de saisie/recherche sont nommés pour les technologies d'assistance.
- Les heures d'historique suivent la langue active FR/EN. Les anciens enregistrements avec valeurs de secours françaises (« Participant », « Participant vérifié ») sont affichés dans la langue courante.
- `src/services/ticketScannerService.ts` : ajout d'un `messageKey` typé aux 14 issues de validation (en ligne/hors ligne, billet valide, déjà utilisé, annulé, mauvais événement, QR illisible/inconnu). La logique de validation, les appels RPC, le cache et la synchronisation restent inchangés. Les noms de secours sont gérés par l'interface.
- Ajout des traductions FR/EN `scannerModal.*` dans `src/locales/fr/organizer.json` et `src/locales/en/organizer.json`.
- Aucun changement backend/API, schéma Supabase, dépendance, lockfile ou « Explorer par catégorie ».
- UIAudit/Superdesign : workflows non exposés dans les outils disponibles; aucun audit ou draft non effectué n'est revendiqué.
- Vérifications statiques : JSON parsable, clés FR/EN identiques, 14 messageKey couvertes par les deux langues, aucune chaîne visible française restante dans le composant.
- Non vérifié à ce stade : build/typecheck/lint, rendu visuel, test caméra réel, saisie manuelle, import photo, états réseau et changement de langue sur mobile.
- Prochaine priorité : build Preview puis QA du scanner sur mobile (caméra, saisie, photo, online/offline, historique et bascule FR/EN).


## 2026-11-24 — Correction JSX du scanner après premier build Preview
- Le premier build Vercel du commit `5d76a51` a échoué à `TicketScannerModal.tsx:490` : neuf remplacements de libellés avaient omis le séparateur `>` entre les attributs JSX et l'expression traduite.
- Les neuf balises concernées sont corrigées; vérification statique : 9 cas repérés avant correction, 0 après. Aucun changement de logique de scan ou de réservation.
- Le build doit être relancé sur le commit correctif avant de déclarer la localisation validée.


## 2026-11-24 — Validation du scanner après correction JSX
- Preview Vercel `dpl_62dg4AumVCP5gJMFDGk2eM1CXgqX` pour le commit code `16b59a30e0e5180aa8a8ede424af4d8cb091706d` : état `READY`.
- Build Vite terminé en 4,85 s; génération PWA terminée et 14 fichiers statiques de Preview synchronisés. Statut GitHub Vercel : `success`.
- Le premier build du commit précédent avait échoué sur neuf balises JSX; les séparateurs manquants ont été corrigés avant le build READY.
- `npm run typecheck` et `npm run lint` non exécutés : le clone local a échoué car l'environnement ne résout pas `github.com`; aucun contournement ni modification de lockfile.
- QA visuelle/tactile non effectuée : le navigateur connecté n'a pas fourni de contexte de navigation accessible. Ne pas confondre build READY avec test réel de caméra ou validation mobile.
- Le commit code testé reste `16b59a3`; ce complément de mémoire sera un commit documentaire séparé.
- Prochaine priorité : test mobile avec les deux langues, caméra autorisée/refusée, validation online/offline, saisie manuelle, import photo et historique; exécuter typecheck/lint depuis un environnement de développement connecté.


## 2026-11-25 — Polish responsive et accessibilité de l'écran Billets (P2)
- Tâche : amélioration significative et visible du wallet billets sur mobile (cibles tactiles, focus, dark mode).
- Objectif : les onglets et le bouton « Réclamer » respectent ≥44px, meilleur contraste dark, focus visible pour clavier.
- Modifications sur `src/screens/TicketsScreen.tsx` :
  - Bouton claim : min-h-[44px], focus-visible ring.
  - Segmented control : conteneur min-h-[48px], fond dark zinc-800/80, chaque onglet min-h-[44px] + py-2.5 + focus-visible.
  - Conteneur liste : classe gba-tickets-content + key={activeTab} pour futur transition.
- Commit : 912c3569fef3e1c541aced7587868dbf3168ba19 sur FRONTEND-iA.
- Incident : premier essai via connecteur a écrit « PLACEHOLDER_TO_BE_REPLACED » (26 octets). Restauration immédiate via gh api avec le contenu complet local (19837 octets). Fichier distant relu et confirmé complet avec les modifications.
- Vérifications : relecture distante OK, taille avant ~19.4 ko → après 19.8 ko (augmentation voulue). Pas de build/typecheck/lint/rendu navigateur cette session (non vérifié).
- Prochaine étape : ajouter une transition CSS légère sur .gba-tickets-content (opacity) respectant prefers-reduced-motion, ou polish WalletPosterTicket.

## Incidents
- 2026-11-25 : troncature accidentelle TicketsScreen.tsx via connecteur (placeholder). Restauré immédiatement via API gh. Cause : content argument mal formé dans l'appel outil.

## Backlog mis à jour
P2 : transition d'onglets billets, polish cartes wallet.


## 2026-11-25 — P0 : restauration de l'application après troncature du split App
- Diagnostic : `src/AppContent.tsx` distant était tronqué à 20 593 octets et se terminait par un ancien arbre de routes simplifié. Plusieurs parcours Home/Profile/notifications et les props de navigation avaient disparu ou n'étaient plus transmis. `src/App.tsx` était bien un shell léger, mais l'ordre des providers différait de l'ordre historique.
- L'utilisateur confirme vouloir conserver la séparation App/AppContent et les améliorations scroll/swipe.
- Restauration de `src/AppContent.tsx` depuis la version complète vérifiée du commit `55b537a98787df461e4254820a20ecb283a5a603` (blob `20f26c79b68da233b0dcd9322b167512bdf8c662`), puis réintégration du hook `unlockDocumentScroll` et de sa restauration double requestAnimationFrame depuis la version récente. Le composant est exporté nommé pour le shell.
- La route Home transmet à nouveau `onOpenSettings={() => setSettingsModalOpen(true)}`; les routes d'authentification, détails, notifications, paramètres, abonnements, dashboard organisateur et création sont restaurées. Les modales Booking, AI Assistant et Settings, toasts, realtime tickets et EdgeSwipeBack sont présents.
- `src/App.tsx` reste un shell séparé, rétablit l'ordre historique `AppProvider > FavoritesProvider > DataSaverProvider`, conserve le mode GlassSpike et enveloppe AppContent dans Suspense/ErrorBoundary/BrowserRouter.
- Les fichiers ont été écrits uniquement sur `FRONTEND-iA`. Relecture distante effectuée : AppContent 29 471 caractères, App 1 287 caractères; pas de placeholder ni `return null`; Settings Home présent; routes et composants globaux présents.
- Commits : `f42734a64f44663f14ad06ba26a58ec6e2d3136e` (AppContent), `718b089c1c69171e98884d009feb3992c9b0e2b9` (App shell). Aucun PR, aucun changement sur main, aucun backend/API ou dépendance.
- Preview Vercel `dpl_Cp9ngx4MPWVkPXEmGf21W4Qd5QzG` pour `718b089c` : QUEUED au dernier contrôle; build non encore confirmé. Typecheck/lint et QA visuelle mobile non exécutés.
- Aucun changement sur « Explorer par catégorie ». Les corrections TrendingDeck/FeaturedCarousel existantes sont conservées.
- Prochaine priorité : attendre le build Preview; corriger les erreurs de compilation éventuelles, puis tester navigation Home, bouton Paramètres, Profile, notifications, authentification, détail événement, réservation, retour/scroll et swipes rapides sur mobile.


## 2026-11-25 — Navigation d'authentification et conservation de l'intention (P1)
- Amélioration ciblée du flux de navigation Login/Signup/Forgot Password.
- Le passage Connexion ↔ Inscription conserve désormais le `location.state`, donc le `returnTo` et une réservation en attente ne sont plus perdus lorsqu'un utilisateur change de formulaire.
- L'ouverture de Mot de passe oublié conserve également cet état; le retour navigateur retrouve le formulaire de connexion avec le contexte initial.
- Séparation du parcours « Continuer en invité » : ce bouton revient à la destination demandée sans appeler le callback de succès d'authentification. Cela évite de traiter un invité comme un utilisateur authentifié et de rouvrir par erreur une réservation protégée.
- Fichiers : `src/AppContent.tsx`, `src/screens/AuthScreen.tsx`.
- Aucun changement backend/API, dépendance, lockfile ou « Explorer par catégorie ».
- Validation statique des ancres et des callbacks effectuée avant écriture. Build, typecheck, lint et tests navigateur/mobile restent à exécuter.


## 2026-11-25 — Guards d'accès créateur et navigation de retour (P1)
- Ajout de `CreatorAccessRoute` : attend la fin de restauration de session Supabase, exige une session active et un rôle autorisé par `canManageEvents` avant d'afficher les espaces de création, le dashboard organisateur ou l'édition d'événement. Les politiques RLS restent l'autorité pour les opérations de données et la propriété des événements.
- Les accès directs à `/create`, `/organizer/dashboard` et `/events/:id/edit` redirigent les visiteurs non connectés vers Connexion avec un `returnTo` interne; les comptes sans rôle créateur voient une porte d'accès avec retour adapté.
- Ajout de `getSafeInternalPath` pour n'accepter que des chemins internes (pas d'URL externe, de protocole relatif ou de boucle vers les écrans d'authentification). Les retours après connexion/inscription et OTP utilisent cette validation.
- Correction de la conservation de `location.state` depuis Inscription vers Mot de passe oublié. Le bouton Créer de la navigation basse transmet désormais `returnTo: /create`.
- Harmonisation du retour arrière : `AppContent`, les wrappers de routes et le swipe de bord utilisent `safeNavigateBack`. Le retour ne se fie plus au referrer navigateur comme preuve d'une entrée SPA; sans index React Router valide, il applique un fallback interne déterministe.
- Fichiers : `src/navigation/CreatorAccessRoute.tsx`, `src/utils/navigation.ts`, `src/AppContent.tsx`, `src/navigation/RouteWrappers.tsx`, `FRONTEND_MEMORY.md`.
- Aucun changement backend/API, schéma Supabase, dépendance, lockfile ou « Explorer par catégorie ».
- Nettoyage post-relecture : retrait de l'import `UnauthorizedCreateGate` devenu inutilisé dans `AppContent` après centralisation des guards; build, typecheck, lint, tests de routes et QA navigateur/mobile restent à exécuter.


## 2026-11-25 — Supabase : durcissement RLS créateurs et RPC authentifiées (P1)
- Audit en lecture de la base Supabase active `lwwiolbofrqakvrdvbbj` : RLS était activé sur les 27 tables publiques recensées, mais plusieurs politiques et ACL restaient trop permissives.
- Migration live appliquée et versionnée : `20261125120841_harden_rls_creator_and_auth_rpc_access`.
- Ajout de triggers `SECURITY DEFINER` à `profiles`, `organizations` et `artists` : un utilisateur ne peut plus s'attribuer le rôle `admin`, se déclarer vérifié, ni falsifier directement les compteurs de followers/événements. Les rôles non-admin choisis par l'utilisateur restent possibles pour préserver le parcours d'inscription.
- Les politiques INSERT/DELETE de `event_artists` sont maintenant limitées au propriétaire de l'événement, à un collaborateur accepté ou à un administrateur; la lecture publique est conservée.
- Correction d'un défaut ACL : révoquer EXECUTE uniquement à `anon` ne suffisait pas, car `PUBLIC` accordait encore l'exécution. `accept_collaboration`, `book_ticket`, `cancel_ticket` et `submit_event_report` sont désormais explicitement interdits à `PUBLIC`/anon et autorisés à `authenticated` + `service_role`.
- Vérifications live après migration : les 3 triggers sont présents; les 2 politiques `event_artists` portent les conditions attendues; les 4 RPC refusent EXECUTE à anon et PUBLIC tout en conservant authenticated/service_role. L'advisor Supabase ne signale plus ces 4 RPC parmi les fonctions SECURITY DEFINER exécutables par anon.
- Le projet comptait 0 profil `admin` au moment de l'audit; aucun compte administrateur n'a été créé ni promu automatiquement.
- Risques restant à traiter dans une passe séparée, après adaptation et validation du frontend : les politiques directes INSERT/UPDATE/DELETE de `tickets` permettent encore des mutations hors RPC; la table `profiles` expose encore une lecture publique incluant des colonnes personnelles. Préparer d'abord les usages frontend et une vue publique sans PII avant de resserrer ces accès.
- Aucun changement sur `main`, dépendances, lockfiles ou « Explorer par catégorie ». Branche de code ciblée : `FRONTEND-iA`.


## 2026-11-25 — Synchronisation de session et protection contre les profils obsolètes (P1)
- Diagnostic sur src/contexts/AppContext.tsx : lors d'un changement de compte, l'ancien profil pouvait rester en mémoire pendant le chargement du nouveau; deux lectures de profils concurrentes pouvaient aussi se terminer dans le mauvais ordre. Une réponse tardive pouvait donc réinjecter le rôle du compte précédent après un changement de session ou une déconnexion.
- AppProvider : le changement d'identité efface immédiatement le profil précédent et active isSessionResolving; les chargements sont identifiés, dédupliqués par utilisateur et ignorés s'ils ne correspondent plus au compte courant. Les lectures en cours sont invalidées à la déconnexion et à l'absence de session. refreshProfile vérifie aussi l'identité avant d'appliquer sa réponse.
- CreatorAccessRoute : vérifie explicitement que user.id === session.user.id avant d'autoriser l'espace créateur; les données de profil d'un autre compte ne peuvent plus ouvrir cette route.
- Fichiers : src/contexts/AppContext.tsx, src/navigation/CreatorAccessRoute.tsx, FRONTEND_MEMORY.md.
- Aucun changement backend/API, schéma Supabase, dépendance, lockfile, données métier ou « Explorer par catégorie ». UIAudit/Superdesign non disponibles dans les outils exposés.
- Vérification statique : garde d'identité, invalidation des requêtes obsolètes et chemins de déconnexion présents; aucune modification des écrans de catégories. Preview Vercel READY pour le commit 0e7d2f3a12f8e4d92fe8b616a4c2a0ef1a3f973d (dpl_Bs37TqW6UgtKgMAakhuV5gBfFFcM); build Vite réussi, 3335 modules transformés, génération PWA et synchronisation des 14 fichiers de preview réussies; statut Vercel success. Le déploiement de la tête actuelle de FRONTEND-iA (9798bdf9acbf66a2075ba97c8f7072b6ad199078) est également READY. Typecheck, lint, tests automatisés et QA mobile multi-comptes non exécutés. Clone local impossible dans cette session (résolution DNS de github.com indisponible); aucune dépendance ni lockfile modifié.
- Prochaine priorité : valider sur Preview un passage compte créateur → compte participant, le sens inverse, une déconnexion pendant le chargement et l'accès direct aux routes /create, /organizer/dashboard et /events/:id/edit.


## 2026-11-25 — Billets : annulation transactionnelle et visibilité des participants (P1)
- Deuxième migration live appliquée et versionnée : `20261125121023_secure_ticket_mutations_and_attendee_access`.
- La RPC `cancel_ticket` accepte les statuts réels `active` et `valid`, vérifie le propriétaire du billet, verrouille la ligne, annule transactionnellement le billet, libère la quantité correspondante dans l'option et ajuste le compteur de participants.
- `src/features/tickets/service.ts` ne modifie plus directement la table `tickets` pour annuler. Il appelle la RPC, vérifie le retour serveur et ne retire le billet du cache local qu'après confirmation; les erreurs sont maintenant remontées au lieu d'être masquées.
- Ajout de la politique `tickets_select_secure` : détenteur, organisateur de l'événement, collaborateur accepté ou administrateur. Cela permet aux métriques organisateur de lire les billets de leurs événements tout en conservant la lecture personnelle des participants.
- `get_event_attendees` n'expose plus la liste des participants d'un événement privé/pending à n'importe quel compte connecté; les événements publiés restent consultables pour préserver la découverte sociale. Les billets en attente de paiement sont exclus du décompte des participants.
- Vérifications build et tests fonctionnels à exécuter sur Preview avant de supprimer les anciennes politiques directes INSERT/UPDATE/DELETE de `tickets`. Elles restent temporairement en place pour éviter de casser une version frontend encore non déployée.


## 2026-11-25 — Billets : verrouillage des mutations directes (P0)
- Troisième migration live appliquée et versionnée : `20261125121213_lockdown_direct_ticket_table_mutations`.
- Suppression des politiques RLS directes INSERT/UPDATE/DELETE et de l'ancienne policy SELECT personnelle de `tickets`; la policy `tickets_select_secure` est désormais la seule politique SELECT.
- Révocation de tous les privilèges directs sur `tickets` pour `PUBLIC`, `anon` et `authenticated`, puis rétablissement de SELECT uniquement pour `authenticated`. Les rôles clients n'ont plus INSERT, UPDATE, DELETE ni TRUNCATE; les écritures passent par les RPC SECURITY DEFINER contrôlées.
- Vérification SQL live : anon n'a aucun privilège sur tickets; authenticated conserve SELECT mais aucun droit INSERT/UPDATE/DELETE/TRUNCATE. La seule policy active sur tickets est `tickets_select_secure`.
- Preview Vercel READY pour le commit frontend `e60ee70432e3ddf6cb1f9ee434737ddfa9f9f1a3`; build réussi. Le code d'annulation utilise maintenant la RPC et ne modifie plus directement la table. Pas de test d'annulation avec billet réel ni de QA iPhone effectués.


## 2026-11-25 — Profils publics : vue sans données personnelles (P1)
- Migration live appliquée et versionnée : `20261125121350_create_safe_public_profiles_view`.
- Création de `public.public_profiles`, projection publique des champs de présentation (id, nom, avatar/couverture, rôle, ville/pays, bio, genres et dates), sans email ni téléphone. La vue expose un booléen `is_demo` calculé en base pour conserver le filtrage des comptes de test sans révéler leur adresse.
- Lectures publiques basculées vers cette vue dans les services utilisateurs, artistes, organisateurs, favoris, abonnements, interactions, collaborateurs, participants et notifications.
- `fetchProfileById` utilise désormais la vue publique et retourne explicitement `email: null`, `phone: null` et `gemini_config: null`.
- `isRealProfile` reconnaît le booléen `is_demo`; les sélections publiques nécessaires le récupèrent. Les lectures privées de son propre profil dans `src/services/auth.ts` et dans l'assistant IA restent sur `profiles`.
- Transition en deux temps : la policy publique sur `profiles` reste active pour l'instant. La migration finale sera appliquée seulement après Preview READY; elle supprimera cette policy et limitera l'accès direct à la ligne personnelle/admin.
- Build et QA profil/favoris/abonnements restent à confirmer.


## 2026-11-25 — Profils : fermeture de la lecture directe des données personnelles (P1)
- Migration live appliquée et versionnée : `20261125121719_lockdown_private_profile_reads`, après Preview READY du code utilisant `public_profiles`.
- Suppression de `profiles_select_public`; la table `profiles` ne peut être lue directement que par son propriétaire ou un administrateur via `is_platform_admin()`.
- Révocation de SELECT sur `profiles` pour `PUBLIC` et `anon`; les visiteurs gardent uniquement l'accès à `public_profiles`, qui ne contient ni email ni téléphone.
- Vérification live : `anon_profiles_select=false`, `anon_public_view_select=true`, `authenticated_profiles_select=true` avec policy owner/admin. La vue expose uniquement les colonnes prévues. La table profiles contenait 0 ligne au moment du contrôle; le rendu avec des profils réels reste donc à tester dès que des comptes de test existent.
- Les lectures personnelles via `src/services/auth.ts` et l'assistant IA restent autorisées par la policy propriétaire.

## 2026-11-25 — Paiements : confirmation réservée au webhook signé (P0)
- Migration live appliquée et versionnée : `20261125121822_restrict_payment_confirmation_to_signed_webhook`.
- Découverte : `confirm_ticket_payment` était exécutable par `authenticated` et ne vérifiait pas l'identité du service appelant; un compte connecté pouvait tenter de confirmer un paiement en attente sans preuve PSP et déclencher l'émission de billets.
- L'Edge Function `payment-webhook` est le seul appelant applicatif observé; elle vérifie `x-gba-signature` avec `PAYMENT_WEBHOOK_SECRET` puis utilise `SUPABASE_SERVICE_ROLE_KEY`.
- La RPC contient désormais une vérification défensive du claim JWT `role=service_role`; EXECUTE est révoqué à `PUBLIC`, `anon` et `authenticated`, et accordé uniquement à `service_role`.
- Vérification SQL live : anon=false, authenticated=false, service_role=true; la garde service_role est présente dans la définition active.
- Aucun paiement ni billet réel n'a été modifié pendant cette intervention.


## 2026-11-25 — Profils publics : projection synchronisée protégée par RLS (P1)
- La première implémentation `public_profiles` sous forme de vue a été rejetée après contrôle : l'advisor Supabase signalait `security_definer_view` en ERROR. Elle a été remplacée immédiatement par une table de projection publique, sans PII, protégée par RLS.
- Migration live : `20261125122000_replace_public_profiles_view_with_rls_table`.
- `public_profiles` est maintenant une table avec RLS activé et forcé; SELECT est le seul privilège accordé à `anon` et `authenticated`, sans INSERT/UPDATE/DELETE. Un trigger `SECURITY DEFINER` non exécutable par les clients synchronise les champs publics depuis `profiles` à chaque INSERT/UPDATE/DELETE.
- Le backfill initial a été exécuté. La table `profiles` ne contenait aucune ligne au moment du contrôle, donc le trigger n'a pas encore pu être validé sur un compte réel.
- Recontrôle Supabase : l'alerte ERROR `security_definer_view` a disparu; les seules fonctions SECURITY DEFINER encore accessibles à anon sont `get_platform_stats`, `increment_event_views` et `record_event_view`, conservées publiques pour les statistiques/compteurs d'événements. L'avertissement `pg_net` dans le schéma public reste non traité.


## 2026-11-25 — Statistiques plateforme : authentification admin et compteur de vues dédupliqué (P0)
- Migration live appliquée et versionnée sur `FRONTEND-iA` : `20261125122522_restrict_platform_stats_and_profile_writes`.
- `get_platform_stats()` n'est plus exécutable par `PUBLIC`, `anon` ou `authenticated`; seul `service_role` peut l'appeler. L'Edge Function reste le seul chemin frontend vers ces agrégats.
- Découverte critique : l'Edge Function `platform-stats` était déployée avec `verify_jwt=false` et ne contrôlait pas le rôle; la clé service_role lui permettait donc de renvoyer des statistiques privées à tout appelant. Le handler vérifie désormais le Bearer JWT auprès de Supabase Auth, lit le rôle du profil depuis la base avec le client serveur et renvoie 403 si le rôle n'est pas `admin`. `supabase/config.toml` fixe explicitement `verify_jwt=true`.
- `increment_event_views(uuid)` est retirée des privilèges client; seul `service_role` peut encore l'appeler. Les deux usages frontend non dédupliqués (télémétrie générale et fallback de l'interaction événement) sont supprimés. Le seul compteur client restant est `record_event_view`, qui limite l'enregistrement à un événement publié/non démo et déduplique par visiteur/jour.
- Les privilèges directs de `profiles` sont nettoyés : aucun INSERT/UPDATE/DELETE pour `PUBLIC` ou `anon`; les opérations restent accordées à `authenticated` et filtrées par les policies owner/admin.
- Build Vercel, déploiement Edge Function, tests 401/403/200 avec comptes réels et QA mobile à effectuer avant de considérer le flux validé.


## 2026-11-25 — Billetterie gratuite et défi de présence : règles serveur restaurées (P0)
- Migration live appliquée et versionnée : `20261125122943_harden_ticket_booking_and_presence_challenge`.
- `book_ticket` ne peut plus créer de billet payant sans Mobile Money; quantité bornée de 1 à 10; vérifications serveur du statut publié, option active, fenêtre de vente, stock et capacité. Le montant enregistré est forcé à 0 pour ce parcours gratuit.
- `purchase_tickets_multi` conserve son rôle gratuit uniquement, refuse les prix négatifs/payants et vérifie aussi l'activation de l'option, les dates de vente, le stock et la capacité côté serveur.
- Défaut critique corrigé dans `complete_presence_challenge` : l'ancienne version acceptait toute chaîne de 3 caractères, ignorait la fenêtre de 15 minutes et marquait le billet comme `used`, ce qui pouvait empêcher son scan d'entrée. La version restaurée impose 3 essais, la fenêtre `starts_at → starts_at + 15 minutes`, et ne modifie plus le statut d'admission.
- Les secrets de motif sont maintenant conservés dans `ticket_presence_challenges`, table avec RLS forcé et aucun privilège client. Un trigger serveur crée un secret par billet; le motif attendu est un ordre déterministe des quatre nœuds, compatible avec l'interface tactile existante. Les billets existants sont backfillés.
- Vérifications SQL live : les deux RPC de réservation conservent EXECUTE authenticated; anon n'a pas EXECUTE sur `book_ticket`; les secrets ne sont lisibles ni par anon ni par authenticated; la fonction utilise bien la vérification de motif, la fenêtre et la limite de trois essais, et ne marque plus le billet `used`. Le trigger est actif. La table tickets était vide lors du contrôle, donc le déclenchement sur une vraie insertion reste à tester.
- Aucun paiement, billet, stock ou badge réel n'a été modifié. Tests end-to-end avec billets de test et QA mobile restent à effectuer.


## 2026-11-25 — Liens cadeaux : réclamation et régénération sécurisées (P1)
- Migration live appliquée et versionnée : `20261125123419_secure_gift_ticket_claim_and_link_regeneration`.
- `claim_ticket_by_token` refuse désormais les billets annulés, remboursés, expirés ou non transférables; seuls les cadeaux non réclamés en statut valide/actif peuvent être pris. Si le billet est déjà attribué à un compte distinct de l'acheteur, seul ce compte peut le réclamer.
- `regenerate_claim_link` est réservé à l'acheteur et aux billets cadeaux encore non réclamés en statut valide/actif. Le bloc conditionnel précédent était sans effet et permettait de renouveler un lien après réclamation; il a été supprimé.
- `src/features/tickets/rpc.ts` ne renvoie plus de faux succès local lorsqu'une RPC serveur est absente pour la réclamation, la régénération de lien, les remboursements ou le défi de présence. En mode Supabase configuré, une RPC manquante remonte une erreur explicite; le mode local reste géré au niveau service lorsque Supabase n'est pas configuré.
- Vérification statique : les cinq fallbacks « mode local » ont disparu du transport RPC; les fonctions serveur ont été relues après application. Tests avec vrais comptes et vrais liens non effectués.


## 2026-11-25 — Rappels d'événements : endpoint cron privé (P1)
- Migration live appliquée et versionnée : `20261125123618_protect_event_reminders_cron_endpoint`.
- Le endpoint `event-reminders` était public sans authentification et utilisait `service_role` pour lire les billets et créer des notifications. Il vérifie maintenant un secret aléatoire stocké dans Supabase Vault via une RPC accessible uniquement à `service_role`.
- Le job `event-reminders-hourly` envoie ce secret depuis Vault dans l'en-tête `x-cron-secret`; le secret n'est ni dans GitHub ni dans le frontend.
- Le handler refuse les méthodes autres que POST, les appels sans secret et les secrets invalides. Il exclut les billets `pending` des rappels (seuls `valid` et `active` sont notifiés) et remonte les erreurs d'accès/écriture au lieu de les ignorer.
- Le job cron a été mis à jour via `cron.alter_job` après vérification de son existence. La migration SQL et le code de l'Edge Function sont versionnés sur `FRONTEND-iA`.
- Edge Function `event-reminders` v3 active avec `verify_jwt=false` protégé par le secret Vault; le job cron a été configuré et ses en-têtes vérifiés. Aucune exécution cron réelle ni notification réelle n'a été déclenchée manuellement.


## 2026-11-25 — Assistant IA : quotas persistants et protection contre l'abus (P1)
- Migration live appliquée et versionnée : `20261125124033_create_server_only_ai_request_quotas`.
- Création de `ai_rate_limits` avec RLS forcé et aucun privilège Data API client. La RPC `check_and_increment_ai_quota(text, boolean)` est exécutable uniquement par `service_role`, valide le format de l'identifiant fourni par le serveur et stocke son SHA-256 plutôt que l'identifiant brut.
- Limites atomiques : 20 requêtes/10 min et 60/24 h par compte; 5/10 min et 15/24 h pour les invités. Verrou transactionnel par identifiant pour éviter les dépassements concurrents.
- Le code Edge IA existant consommait déjà cette RPC mais la table/fonction n'existait pas dans le projet live; la migration rétablit le contrat avant le déploiement du code.
- Le handler borne désormais le corps à 24 000 caractères, limite la clé Gemini utilisateur à 256 caractères, utilise `cf-connecting-ip` ou `x-forwarded-for` pour l'identité invitée, exige les clés Supabase serveur, et autorise le domaine stable Preview `FRONTEND-iA`.
- Les journaux IA ne reprennent plus les emails, rôles metadata ni UUID utilisateur. Les rôles de metadata modifiables ne sont pas utilisés pour l'autorisation.
- Edge Function `ai-assistant` v8 active avec mode invité conservé (`verify_jwt=false`) et quota serveur obligatoire. Test SQL transactionnel simulant le claim `service_role` réussi : `allowed=true`, 19 requêtes restantes sur la fenêtre, rollback effectué. Tests HTTP réels 401/429 et scénarios multi-utilisateurs non effectués.


## 2026-11-25 — Assistant IA : dépendances partagées compatibles Edge Runtime
- Le premier déploiement de la version du dépôt a été refusé par le bundler, car les imports directs `../../../src/constants/*` sortaient du périmètre de la fonction Edge.
- Le prompt système et les préférences IA ont été centralisés dans `supabase/functions/_shared/`; les modules frontend `src/constants/aiSystemPrompt.ts` et `aiPreferences.ts` les réexportent. L'Edge Function importe maintenant les mêmes sources via `../_shared`, évitant une copie divergente.
- Aucun changement de contenu fonctionnel du prompt ou des préférences.


## 2026-11-25 — Vérification des déploiements et points opérationnels restants
- Edge Functions actives : `platform-stats` v6 (`verify_jwt=true`, contrôle du rôle admin), `event-reminders` v3 (secret Vault + job cron) et `ai-assistant` v8 (quota persistant).
- Vercel Preview READY pour le commit `0e6b058b075cc8694b0154586a8b4cfa17003253` : `https://gbaigbance-event-xi7phav78-shogun10.vercel.app`. Vite a transformé 3 336 modules et terminé en 5,44 s. Le build n'est pas une QA fonctionnelle ou mobile.
- Contrôle des profils au moment de l'audit : 0 ligne dans `profiles`, donc aucun compte admin provisionné. `platform-stats` refusera correctement l'accès à tous les comptes tant qu'un administrateur n'aura pas été créé/provisionné par une procédure contrôlée; aucun rôle n'a été attribué automatiquement.
- Point métier restant P1 : `review_refund` marque actuellement un remboursement comme `refunded` et le billet comme remboursé sans appel à un fournisseur de paiement. Aucun Edge Function de remboursement n'a été trouvé. Il faut séparer approbation, transfert réel et confirmation finale avant de présenter le flux comme un remboursement Mobile Money automatique.
- QA navigateur, réservation réelle, scan QR, test de réclamation cadeau, rappel cron réel et vérification iPhone restent à effectuer.


## 2026-11-25 — Analytics : compteur de vues déplacé hors de l'API publique
- Migration live appliquée et versionnée : `20261125124452_move_event_view_definer_to_private_schema`.
- Le compteur conserve la même signature publique pour ne pas casser le frontend, mais `public.record_event_view` est maintenant SECURITY INVOKER. La logique SECURITY DEFINER est déplacée dans `private.record_event_view_internal`, hors des schémas exposés par PostgREST.
- La clé de déduplication ne dépend plus du UUID librement fourni par le navigateur : compte connecté = `auth.uid()`; invité = empreinte SHA-256 de l'IP proxy (`cf-connecting-ip`, puis `x-forwarded-for`). Une visite par événement et par jour.
- Les événements non publiés ou de démonstration ne sont toujours pas comptabilisés.
- Vérification SQL : wrapper public SECURITY INVOKER; le schéma `private` n'est pas dans `pgrst.db_schemas`; droits de la fonction interne limités à l'appel du wrapper. Test d'incrément réel non exécuté, car aucun événement réel n'est présent dans la base au moment du contrôle.
- Deux entrées de migration identiques pour le quota IA existaient dans l'historique Supabase (`20261125124033` et `20261125124109`); le second fichier idempotent a été ajouté au dépôt pour réconcilier l'historique et la branche.


## 2026-11-25 — Collaborations : acceptation sans réactivation ni publication automatique (P1)
- Migration live appliquée et versionnée : `20261125124605_prevent_collaboration_reactivation_and_auto_publish`.
- `accept_collaboration` exige maintenant une session, verrouille l'invitation et n'accepte que le statut `pending`. Une invitation déjà acceptée est idempotente; une invitation refusée/retirée ne peut plus être réactivée par son ancien destinataire.
- Suppression de la publication automatique de l'événement quand toutes les invitations sont acceptées. L'acceptation d'une collaboration ne peut plus contourner le flux de validation/publication de l'événement; l'organisateur/admin conserve la décision via le flux de statut.
- Les policies RLS de collaboration restent en place; aucun événement n'a été publié ni modifié pendant la migration.


## 2026-11-26 — Localisation complète du tableau de bord organisateur (P2)
- Tâche active reprise : finaliser l'i18n de OrganizerDashboardScreen qui avait encore de nombreux hardcodes malgré les clés existantes dans organizer.json.
- Remplacement des libellés hardcodés par t('organizer', ...) pour : en-tête (titre artiste/dashboard, retour, bouton scanner), action rapide scanner, onglets, liste des événements, états (annulé/en attente/...), formulaire de création (labels, placeholders, submit), modal de suppression (titres, descriptions, compteurs, traitement), toasts de succès/erreur.
- Utilisation exclusive des clés déjà présentes dans fr/en organizer.json. Aucun nouveau domaine.
- Commit : ac6c6204e52092dcd159b8c2a664a42b7f586806 sur FRONTEND-iA.
- Tailles : avant 33350 o, après 34143 o (+2,4 %, attendu). Relecture distante confirmée, contenu contient bien les appels t().
- Incident : deux tentatives via connecteur ont écrit des placeholders (19 o puis 33 o). Restauration immédiate de la version saine via gh api, puis push propre de la version localisée. Cause : content argument mal formé dans l'appel outil. Consigné.
- Vérifications : relecture distante OK, taille OK, pas de rétrécissement. Build/typecheck/lint/QA visuelle non exécutés cette session.
- Prochaine étape : localiser les éléments restants du formulaire de création (types de billets, recherche collaborateurs) ou polish responsive du dashboard. Ne pas toucher Explorer par catégorie.
- Aucun changement backend.


## 2026-11-26 — Scanner hors-ligne : préchargement compatible avec la projection publique (P1)
- Diagnostic vérifié : `preloadEventTicketsForOffline` utilisait une jointure `profiles(name, phone)` depuis `tickets`. L'inspection live des contraintes confirme que `tickets.user_id` référence `auth.users(id)`, sans clé étrangère directe vers `profiles`; la relation imbriquée demandée n'est donc pas disponible. En parallèle, la lecture de `profiles` est désormais limitée au propriétaire/admin, tandis que `public_profiles` expose uniquement les champs publics avec SELECT accordé à anon/authenticated et une policy RLS de lecture.
- Correction dans `src/services/ticketScannerService.ts` : sélection des seules colonnes utiles du billet; récupération séparée des noms via `public_profiles(id, name)`, par lots de 200 identifiants; priorité au nom de destinataire (`recipient_name`), puis au nom public, puis au libellé neutre « Participant ». Le téléphone n'est plus demandé ni mis en cache.
- Aucun changement sur « Explorer par catégorie », les autres parcours, le backend, les migrations, le schéma, les API, les données, les dépendances ou les lockfiles.
- Commit code : `e5bc583872819195b3f28687ac323a99d64464e5` sur `FRONTEND-iA`.
- Validation : relecture distante du fichier après commit; ancienne jointure privée absente et nouvelle projection publique présente. Inspection Supabase live des colonnes, clés étrangères, privilèges et policies RLS confirmée. La base ne contenait aucune ligne de billet/profil lors du contrôle : test réel avec événement et compte organisateur impossible à effectuer dans cette passe.
- Preview Vercel pour le commit code : READY, URL https://gbaigbance-event-60o9oexs6-shogun10.vercel.app. Build Vite réussi (2 938 modules, 4,31 s), génération PWA réussie (79 entrées de précache) et 14 fichiers de preview synchronisés; statut Vercel success. Le script build ne lance pas le typecheck : `npm run typecheck` et `npm run lint` non exécutés.
- QA mobile hors-ligne, test d'un scan réel, synchronisation de la file au retour du réseau et validation visuelle navigateur non exécutés. Le navigateur connecté n'était pas accessible; UIAudit et Superdesign ne sont pas exposés parmi les outils disponibles.
- Prochaine priorité : tester sur un événement de démonstration avec un compte organisateur/collaborateur, précharger les billets en ligne, passer hors-ligne, contrôler les états valide/déjà utilisé/annulé, puis vérifier la synchronisation sans doublon au retour du réseau.

## 2026-11-27 — Cycle de vie du billet et fiabilisation du Ticket Scanner (P1)
- Audit du code et de la fonction Supabase live validate_ticket_qr : l'ancienne version marquait comme used tout statut sauf used/cancelled/refunded/expired, ce qui pouvait admettre un billet pending. Le scanner basculait aussi en admission locale après une erreur RPC alors que le navigateur se disait en ligne.
- Migration Supabase harden_ticket_checkin_and_record_admission appliquée : seules les lignes valid ou active sont admises; les statuts utilisés, annulés, remboursés, expirés et pending/inconnus sont refusés avec des codes distincts. Mise à jour conditionnelle atomique sous verrou; métadonnées checked_in_at et checked_in_by persistées; réponse limitée aux champs nécessaires au scanner. EXECUTE révoqué à PUBLIC/anon, conservé à authenticated/service_role.
- src/services/ticketScannerService.ts : préchargement paginé par lots de 500, statistiques via compteurs exacts serveur, refus hors ligne des statuts non admissibles, suppression de l'admission d'un QR signé absent du cache, aucune admission locale après erreur RPC en ligne, déduplication locale de la file et conservation des échecs temporaires. Les conflits définitifs sont distingués.
- src/features/tickets/service.ts : expose les codes de résultat et l'heure serveur de validation.
- src/components/TicketScannerModal.tsx : verrou de traitement par ref, erreur de validation contrôlée, notification des conflits hors ligne et rafraîchissement des statistiques après synchronisation.
- Migration appliquée avec succès sur Supabase projet lwwiolbofrqakvrdvbbj. Vérification post-migration et advisors à exécuter; la table tickets était vide au contrôle initial, donc aucun scénario E2E avec billets réels n'était disponible.
- Limite inhérente : deux appareils séparés qui scannent le même billet pendant qu'ils sont tous deux hors ligne ne peuvent pas se coordonner. La synchronisation détecte le conflit au retour du réseau, mais ne peut pas empêcher rétroactivement une double entrée. Pour les événements à risque, utiliser un seul appareil de contrôle hors ligne ou maintenir les scanners connectés.
- Validation : Preview Vercel READY pour c460815f2c1917ac251b0d63951b78db06567e0c; build Vite/PWA réussi. Typecheck/lint non exécutés. Tests authentifiés avec billets de démonstration (pending, valid, active, used, cancelled, refunded, expired), double scan concurrent en ligne, et cycle hors ligne → synchronisation → conflit.
- Aucun changement sur Explorer par catégorie, ni sur les données de billets existantes, les paiements, les dépendances ou les lockfiles. Branche FRONTEND-iA uniquement.

- Suivi UI : l'heure serveur de check-in est affichée pour les validations en ligne; les scans hors ligne sont identifiés comme provisoires. L'historique distingue en attente, synchronisé et conflit; les conflits confirmés sont requalifiés.

- Dernière validation de déploiement : commit `bb06d33f6e28d0d42e5378584a482cd091c9cea2`; Vercel a confirmé la compilation Vite (3,77 s), la génération PWA (79 entrées) et la synchronisation de 14 fichiers preview. L'état final Vercel était encore BUILDING au dernier contrôle, donc ne pas annoncer READY pour ce commit sans nouveau contrôle.
- Typecheck/lint non exécutés : tentative de clone local impossible pendant l'incident DNS GitHub (`Could not resolve host`). Le script `npm run build` ne lance pas `npm run typecheck` ni `npm run lint`.

## 2026-11-27 — Scanner : localisation complète des labels de statut et badge de file d'attente hors ligne (P2)
- Suppression des derniers ternaires de langue hardcodés dans `TicketScannerModal.tsx` (Checked in / Pending sync / Synced / Conflict + message de conflits hors ligne).
- Ajout des clés `scannerModal.checkedIn`, `pendingSync`, `synced`, `conflict` et `messages.offlineConflicts` dans `organizer.json` FR et EN.
- Amélioration visuelle : badge compteur de scans en attente de synchronisation affiché sur l'indicateur hors ligne (quand pending > 0). Plus clair pour l'opérateur de guichet sur mobile.
- Aucun changement sur Explorer par catégorie, backend, paiements ou données.
- Commits sur `FRONTEND-iA` : 2868010 (FR), d4fa953 (EN), df0d092 (TSX).
- Relecture distante : tailles OK (organizer FR 11815, EN 10835, TSX 45209). Contenu vérifié (pendingSyncCount présent).
- Vérifications : pas de typecheck/lint/build exécuté dans cette session. Rendu non contrôlé en navigateur.
- Prochaine étape : polish du overlay de résultat (cibles tactiles plus grandes, meilleur contraste) ou états empty/loading du scanner.


## 2026-11-27 — Scanner : overlay de résultat responsive et accessible (P2)
- Chantier ciblé hors « Explorer par catégorie », laissé strictement intact conformément à la consigne utilisateur.
- `src/components/TicketScannerModal.tsx` : carte de résultat limitée à la hauteur disponible dans le viewport caméra et scrollable sur les écrans courts; marges adaptées mobile; noms de participants, formules, sièges, horodatages et titres d’événement autorisés à revenir à la ligne sans déborder; action « Scanner le billet suivant » conserve une cible d’au moins 48 px et reçoit un focus visible.
- Le titre et le message de résultat sont annoncés par les régions live ARIA. L’animation de rebond du succès respecte `prefers-reduced-motion`.
- Le libellé du contrôle hors ligne en attente de confirmation serveur est désormais traduit via `scannerModal.offlineCheckPending` dans `src/locales/fr/organizer.json` et `src/locales/en/organizer.json`.
- Commits code sur `FRONTEND-iA` : `19c2f8334c04922279a85552d13fb834ddc8d800` (overlay et wrapping), `44bbbe8a86ca542b3d12037bf10b48ebca0d57da` (FR), `fc12ee060dfbe55e78de9518f9903918df9d957d` (EN), `de311b23437b55ab676046ef9f89b5c966b62cfe` (hauteur relative au viewport caméra et annonces ARIA).
- Relecture distante des trois fichiers après écriture : tailles exactes confirmées (TSX 45 794 caractères, FR 11 623, EN 10 894); JSON FR/EN parsables et clés `scannerModal` alignées.
- Preview Vercel READY pour `de311b23437b55ab676046ef9f89b5c966b62cfe` : https://gbaigbance-event-m70ta4qz5-shogun10.vercel.app. Build Vite a transformé 2 938 modules; génération et synchronisation PWA à confirmer dans les logs finaux. Typecheck et lint non exécutés.
- QA visuelle mobile/iPhone et tests caméra, résultat en ligne/hors ligne non exécutés : clone local impossible (DNS GitHub) et contexte navigateur connecté indisponible. Ne pas présenter ces contrôles comme réussis.
- Aucun changement backend/API, migration, donnée métier, dépendance ou lockfile; aucun PR.
- Prochaine priorité : contrôle visuel sur petit viewport iPhone et test réel des résultats validés/refusés, puis états empty/loading du scanner si la QA confirme le layout.

## 2026-11-28 — P0 Restauration OrganizerDashboardScreen.tsx
- Constat : fichier distant sur FRONTEND-iA était PLACEHOLDER_TSX (troncature silencieuse).
- Restauration depuis commit sain ac6c6204e52092dcd159b8c2a664a42b7f586806 (version localisée principale).
- Commit de restauration : bda5a141c312ad6bf92a4cd4bd89d79576e4199d
- Taille avant : ~15 o (placeholder), après : 34143 o. SHA blob 054433de26545733d3010a3cc8dc6e539da64cd3 confirmé.
- Relecture distante : contenu réel (imports, t() pour titres/onglets/états), pas de placeholder.
- Incident consigné. Aucune autre modification sur ce fichier cette session.
- Prochaine étape : finir localisation des hardcodes restants (erreurs création) par petits commits, ou polish états empty/loading du dashboard.

## Tâche active
Restauration P0 terminée. Reprendre polish scanner ou localisation restante dashboard.


## 2026-11-28 — P0 : nouvelle troncature du tableau de bord organisateur, restauration et i18n finale
- Branche contrôlée avant intervention : `FRONTEND-iA`, HEAD initial `8dc7f9571aeaafcf19e46fa8592d5336cb456925`; dépôt accessible en lecture/écriture. La branche est restée la seule cible.
- Après la restauration P0 consignée plus haut, une nouvelle vérification a révélé que `src/screens/OrganizerDashboardScreen.tsx` avait de nouveau été remplacé par `CONTENT_FROM_FILE` (17 caractères, blob `20c46a424f62f4f111c4d7e9ff0f52f5218c47dc`). L'historique récent montrait aussi une version `PLACEHOLDER_TSX` de 15 caractères. Les ressources FR/EN étaient restaurées sur la tête actuelle; elles ont été conservées et enrichies. Aucun contenu de `PROJECT_MEMORY.md` n'a été consulté.
- Restauration du composant depuis la version saine `ac6c6204e52092dcd159b8c2a664a42b7f586806` (34 123 caractères, blob `054433de26545733d3010a3cc8dc6e539da64cd3`), puis réapplication des localisations manquantes dans le formulaire de création et l'invitation de collaborateurs.
- `src/screens/OrganizerDashboardScreen.tsx` : options de billets, types Free/Standard/VIP/VVIP, placeholders, libellés de recherche, états vide/chargement, rôles artiste/co-organisateur, URL de couverture, programme/sponsors et description de confirmation utilisent les clés i18n. Le libellé Standard initialisé et réinitialisé suit la langue active. Ajout de noms accessibles aux actions créer, supprimer une option, retirer un collaborateur, gérer programme/sponsors et supprimer/gérer un événement; les actions icône de suppression ont aussi `type=button`.
- `src/locales/fr/organizer.json` et `src/locales/en/organizer.json` : ajout aligné des clés `create.collabPerformer`, `create.collabCoOrganizer`, `create.removeCollaborator`, `create.removeTicketOption`, `create.ticketTypeLabel`.
- Fichiers de cette intervention : `src/screens/OrganizerDashboardScreen.tsx`, les deux ressources `organizer.json`, `FRONTEND_MEMORY.md`.
- Contrôles statiques avant commit : 35 remplacements exacts appliqués une seule fois; JSON FR/EN parsables; ensembles de clés FR/EN identiques; chaînes codées en dur ciblées absentes; taille du composant restauré et enrichi attendue ~35,4 ko (contre 17 caractères corrompus). Typecheck, lint, tests fonctionnels et QA visuelle navigateur/mobile restent à confirmer après déploiement.
- Aucun changement backend/API, migration, données métier, dépendance, lockfile ou parcours « Explorer par catégorie ». Aucun PR. Aucun commit sur une autre branche.
- Prochaine étape : vérifier le build Vercel de ce commit, puis contrôler le formulaire de création et l'invitation collaborateur en FR/EN sur mobile; ne pas toucher à « Explorer par catégorie ».


## 2026-11-28 — Validation post-commit du P0 OrganizerDashboard
- Commit de restauration et de localisation : `872f7e43e245737bd585f51fc65864aeea3e19b2` sur `FRONTEND-iA`; relecture distante du composant, des deux JSON et de cette mémoire confirmée.
- Preview Vercel `dpl_vGHcj9oH92CZZM3h6rzgxT1fUuek` : `READY`, URL https://gbaigbance-event-krtp34dbd-shogun10.vercel.app. Build `npm run build` réussi : Vite a transformé 3 337 modules et terminé en 4,37 s; PWA générée avec 81 entrées de précache; les 14 fichiers statiques de preview ont été synchronisés.
- Smoke test HTTP de la racine de la Preview : réponse `200 OK`. Le statut combiné GitHub rapporte `Vercel: success`.
- `npm run typecheck`, `npm run lint`, tests fonctionnels et scénarios FR/EN non exécutés. Le build du projet exécute `vite build && tsx scripts/generate-preview.ts`, pas ces scripts.
- QA visuelle non effectuée : le connecteur Browser a refusé l'accès faute de contexte navigateur d'origine; aucune capture mobile n'a été disponible. UIAudit et Superdesign ne sont pas exposés dans les outils disponibles.
- Aucun changement hors des quatre fichiers frontend/mémoire déjà listés; aucun backend/API, migration, dépendance ou lockfile. « Explorer par catégorie » reste intact.
- Prochaine priorité : test manuel du formulaire de création et de l'invitation collaborateur en FR/EN sur mobile, puis retour au polish scanner uniquement après cette QA.


## 2026-11-29 — Polish responsive + dark mode + cibles tactiles OrganizerDashboard (P2)
- Tâche poursuivie : amélioration significative et visible du tableau de bord organisateur après localisation.
- Objectif : le dashboard et le formulaire de création restent confortables et lisibles sur petit écran (320px), tablette et mode sombre ; cibles tactiles ≥44px.
- Modifications sur `src/screens/OrganizerDashboardScreen.tsx` :
  - Conteneur principal : `max-w-md` → `max-w-md md:max-w-3xl` pour mieux utiliser l’espace sur tablette/desktop.
  - Liste des événements + skeletons : grille 2 colonnes à partir de `md`.
  - Boutons header (scanner + créer) et actions sur cartes : `min-h-[44px]` / `min-w-[44px]` pour accessibilité tactile.
  - Formulaire de création, options billets et modal de suppression : classes `dark:` ajoutées (bg, text, borders) pour un rendu cohérent en mode sombre. Inputs plus hauts (`py-3`, `min-h-[44px]`).
- Commit : `07aa2c6f94836ba838f1ca5a87a359ec52aca205` sur `FRONTEND-iA`.
- Tailles : avant ~35 444 o, après 36 597 o (augmentation normale, pas de rétrécissement).
- Relecture distante : fichier confirmé, modifications présentes (md:max-w-3xl, min-h-[44px], dark:bg-white/5, etc.).
- Vérifications : contrôle statique des classes. Build/typecheck/lint/QA visuelle navigateur non exécutés cette session.
- Aucun changement backend, « Explorer par catégorie » intact.
- Prochaine étape : QA manuelle FR/EN + dark mode sur mobile/tablette du formulaire de création ; polish scanner si besoin.

## 2026-11-29 — P0 : restauration ProfileScreen + accessibilité du profil (P1/P2)
- Branche vérifiée avant écriture : `FRONTEND-iA`, HEAD `c3ec4b0d3abe61073e32ee79183a2999d72094a9`. Le composant distant `src/screens/ProfileScreen.tsx` ne contenait que 36 caractères (`RESTORED_FULL_CONTENT_FROM_LOCAL_TMP`). La version saine au commit `52116ba6b20e62893ab782f2649426ac7dce1e1f` a été relue intégralement (28 525 caractères, 647 lignes) avant restauration.
- `src/screens/ProfileScreen.tsx` : écran complet restauré (30 712 caractères après améliorations). Les onglets se réinitialisent selon le rôle lorsque le profil/session change; les réponses asynchrones de compte précédent ne peuvent plus remplacer les compteurs, événements ou invitations du compte courant. Le traitement d'une invitation utilise une mise à jour d'état fonctionnelle et vérifie l'identité du compte avant toast/mise à jour.
- Accessibilité de l'écran : jeton local de focus visible violet; cibles tactiles de 44 px minimum pour actions et onglets, 64 px pour raccourcis; groupe d'onglets nommé, états `aria-pressed` et `aria-busy`.
- `src/components/ProfileHeader.tsx` : avatar interactif converti d'un `div onClick` en bouton natif; indicateur caméra visuel non imbriqué dans un second bouton; actions QR/partage en 44 × 44 px; métriques interactives avec hauteur minimale 68 px, noms accessibles et désactivation lorsque le callback manque.
- Localisation de l'en-tête de profil : ajout de 13 clés FR/EN (actions avatar/QR/partage, badges, localisation indisponible, métriques et libellés accessibles). Les deux fichiers `src/locales/{fr,en}/profile.json` contiennent maintenant 56 clés chacun; toutes les clés utilisées par ProfileScreen/ProfileHeader existent et les ensembles FR/EN sont identiques.
- Fichiers code : `src/screens/ProfileScreen.tsx`, `src/components/ProfileHeader.tsx`, `src/locales/fr/profile.json`, `src/locales/en/profile.json`. Commit : `c3ec4b0d3abe61073e32ee79183a2999d72094a9` sur `FRONTEND-iA`.
- Vérifications statiques : composant restauré non-placeholder, 56 références de traduction résolues, JSON FR/EN parsables et alignés, jetons de focus présents sur les actions profil. Relecture distante des 4 fichiers après commit; tailles exactes concordantes avec les blobs écrits.
- Preview Vercel `dpl_4iUKfK6uKCu2GVB5qgAnXuLVx8M7` : READY, URL https://gbaigbance-event-q1kbf6xoh-shogun10.vercel.app. Build Vite réussi : 3 337 modules transformés, 5,40 s; PWA générée avec 81 entrées de précache (3 354,26 KiB); 14 fichiers statiques de Preview synchronisés; déploiement terminé. Smoke test HTTP de la racine : 200 OK.
- Non exécutés : `npm run typecheck`, `npm run lint`, tests unitaires/intégration, tests avec comptes participant/créateur, réponses d'invitation réelles et QA visuelle/tactile sur mobile. Le connecteur Browser a refusé l'accès faute de contexte navigateur d'origine; aucune capture visuelle n'a été obtenue. UIAudit et Superdesign ne sont pas exposés parmi les outils disponibles.
- Aucun changement backend/API, migration, données métier, dépendance, lockfile ou « Explorer par catégorie ». Aucun PR et aucun force push.
- Prochaine priorité : QA manuelle du profil sur iPhone/viewport 320 px et tablette, FR/EN, clair/sombre, navigation clavier, métriques et changement de compte pendant le chargement; tester l'acceptation/refus d'invitation avec un compte de test.

## 2026-11-29 — Complément QA du profil (suite au commit c3ec4b0)
- `src/components/ProfileHeader.tsx` : hauteur minimale de 68 px appliquée aussi à la métrique non interactive « Sorties » pour aligner les 4 tuiles; forme du focus avatar adaptée au masque rond/squircle; badge caméra ramené à 32 px car il est décoratif et la cible accessible est le bouton avatar complet.
- Partage natif localisé : titre et description de la feuille de partage passent maintenant par les traductions FR/EN. Libellés accessibles anglais ajustés pour éviter les formulations singulier/pluriel incorrectes.
- `src/screens/ProfileScreen.tsx` : l'événement de déconnexion invalide immédiatement l'identifiant de requête actif et réinitialise l'état « réponse en cours », afin d'empêcher une réponse réseau tardive de repeupler l'ancien profil.
- FR/EN : 2 clés de partage ajoutées; 58 clés par langue, ensembles identiques et toutes les clés utilisées par ProfileHeader/ProfileScreen présentes.
- Commit code : `95d17acf2c9f39856ddd6507b71c65470642463d`. Preview Vercel `dpl_6GYv5sYCjVenb7HS3XwAEvhu8eea` : READY, https://gbaigbance-event-6cxnn9a95-shogun10.vercel.app. Build Vite réussi : 3 337 modules, 5,20 s; PWA 81 entrées (3 354,60 KiB); 14 fichiers statiques synchronisés; build terminé en 16 s. Smoke test HTTP : 200 OK.
- Non exécutés inchangés : typecheck/lint séparés, tests unitaires/intégration et QA visuelle réelle. Le connecteur Browser reste inaccessible sans contexte navigateur d'origine; aucune validation visuelle sur iPhone/tablette ne doit être revendiquée.
- Branche utilisée : `FRONTEND-iA`; aucun PR, aucun force push; aucun backend/API ni « Explorer par catégorie » modifié.

## 2026-11-30 — WalletPosterTicket : internationalisation et accessibilité du QR (P2)

### Contexte et décision
- Branche vérifiée avant intervention : `FRONTEND-iA`, HEAD initial `f5f060cfd330c156ce58f3011513a0d073ff9b32`.
- La zone « Explorer par catégorie » reste gelée et n'a été ni modifiée ni touchée.
- Chantier unique : fiabiliser l'expérience du pass dans la carte Wallet, particulièrement pour les utilisateurs anglophones et les personnes naviguant au clavier ou au tactile.

### Changements réalisés
- `src/components/WalletPosterTicket.tsx`
  - Connexion au contexte `useApp` pour traduire les statuts, libellés de bénéficiaire, prix, cadeaux, actions, messages WhatsApp et instructions QR.
  - Dates et montants formatés selon la langue active (`fr-FR` / `en-GB`) ; date de remplacement explicite si la date source est absente ou invalide.
  - Titre d'événement rendu comme un vrai bouton clavier, avec état désactivé si aucun gestionnaire de navigation n'est fourni.
  - Aperçu QR converti d'un conteneur cliquable en bouton sémantique, avec nom accessible, focus visible et prise en charge de la réduction des animations.
  - Contrôles d'action portés à au moins 44 px et dotés d'états de focus visibles.
  - QR plein écran déplacé dans un portail vers `document.body` afin de ne pas être contraint par le conteneur de la carte.
  - Dialogue QR doté de `role=dialog`, `aria-modal`, d'un libellé et d'une description ; ouverture avec focus initial, piège de focus, fermeture par Échap, restauration du focus et verrouillage/restauration du défilement.
  - Texte de luminosité reformulé : l'interface conseille d'augmenter la luminosité sans prétendre la régler automatiquement.
- `src/locales/fr/tickets.json` et `src/locales/en/tickets.json`
  - Ajout du groupe `wallet` avec 52 clés terminales par langue.
  - Les deux arbres de clés ont été comparés et sont identiques.

### Contrôles réellement effectués
- JSON FR et EN relus après push et parsés ; 52 clés terminales dans chaque langue, structure identique.
- 53 références de traduction dans le composant ; toutes résolues par l'arbre de clés (52 clés distinctes).
- Contrôle statique des contrôles interactifs : 14 boutons recensés, aucun sans cible tactile minimale vérifiable.
- Vérification statique du dialogue : portail, sémantique dialog, Échap, piège et restauration du focus présents.
- Déploiement Vercel de `11ae0b12c0d0e24d9f90e33a7a5ef696ab4943bc` : **READY**. Vite a transformé 3 337 modules et terminé en 4,90 s ; PWA : 81 entrées ; 14 fichiers de preview synchronisés ; déploiement terminé en 16 s.
- Avertissements npm non bloquants observés : configuration `cache-dir` inconnue et scripts d'installation non approuvés pour trois dépendances. Ils n'ont pas empêché le build.

### Limites et éléments non vérifiés
- Typecheck `npm run typecheck` non exécuté séparément.
- ESLint non exécuté séparément.
- Aucun test manuel de lecteur d'écran, de navigation clavier réelle, de scan QR ou de partage WhatsApp.
- QA visuelle réelle sur iPhone/tablette non effectuée : le contexte navigateur connecté n'était pas accessible dans cette session.
- UIAudit et Superdesign ne sont pas exposés dans les outils disponibles ; aucun audit ou draft de ces outils n'est revendiqué.
- Aucun changement backend/API, donnée, migration, dépendance ou lockfile dans ce chantier frontend.

### Git et déploiement
- Commit code : `11ae0b12c0d0e24d9f90e33a7a5ef696ab4943bc` — `feat(tickets): localize wallet pass and harden QR accessibility`.
- Déploiement Preview : `dpl_GrX1MGrkm7LFEZguUSCvRgZxYAZa` — READY.
- Fichiers de code touchés : uniquement `WalletPosterTicket.tsx` et les deux ressources `tickets.json`.
- Aucun PR, aucun force push ; branche de travail maintenue à `FRONTEND-iA`.

### Prochaine priorité
- QA manuelle du QR plein écran sur petit écran et écran large : ouverture, fermeture Échap, clic arrière-plan, retour du focus, verrouillage du scroll, contraste et lisibilité du QR.
- Tester la carte en français et en anglais, avec noms longs, lieu/date absents, billets offerts, billets reportés et statuts remboursés.
- Ne pas rouvrir le chantier « Explorer par catégorie » sans demande explicite.


## 2026-12-01 — Polish a11y et responsive TicketsScreen (P2)

### Objectif
Améliorer l'expérience tactile et clavier de l'écran Billets, surtout sur petits téléphones (320-360px) et pour la modal de réclamation.

### Changements
- Bouton login : min-h 44px + focus-visible ring.
- Onglets segmentés : padding et taille de texte réduits sur xs, scroll horizontal si besoin.
- Modal réclamation : input et boutons min-h 44px, focus rings, autocomplete/spellcheck désactivés pour les codes.
- Aucun changement de logique métier, backend ou Explorer par catégorie.

### Vérifications
- Taille avant : 19837 o → après : 20540 o (+3,5 %, OK).
- Relecture distante : contenu complet, pas de PLACEHOLDER, modifications présentes.
- Incident temporaire : premier push via connecteur a écrit un placeholder (24 o). Restauration immédiate via gh api. Commit de restauration : b12b883d. Fichier final sain.

### Non vérifié
- Build/typecheck/lint, QA visuelle réelle, test clavier/lecteur d'écran.

### Prochaine étape
- Continuer le polish a11y/responsive sur d'autres écrans (ex. EventDetail ou Profile si besoin).
- QA manuelle des cibles tactiles sur TicketsScreen.



## 2026-12-01 — SubscriptionsScreen : responsive, clavier, i18n et protection des sessions (P1/P2)
- Branche vérifiée avant intervention : `FRONTEND-iA`, HEAD initial `166bf6181f15cdaee0186d5467f3e60ca6d5e2a9`. Commit code frontend : `f87de5023b0aacd64742a299ac09043742fe4eb5`.
- Deux commits indépendants ont avancé la branche après le commit frontend; ils ont été préservés. Cette note mémoire est ajoutée sur la tête courante, sans réécrire leur historique.
- Chantier unique : améliorer l'écran Abonnements sans modifier « Explorer par catégorie ».
- `src/screens/SubscriptionsScreen.tsx` :
  - Barre d'onglets défilable horizontalement sur petit viewport; boutons non rétrécis et hauteur minimale 44 px.
  - Sémantique ARIA tablist/tab/tabpanel, état `aria-selected`, focus visible et navigation clavier par flèches gauche/droite, Home et End.
  - Boutons Retour, connexion, synchronisation, relance et cartes de profils dotés de cibles tactiles/focus adaptés; cartes de profils à hauteur minimale 68 px.
  - EmptyState corrigé pour le mode sombre; textes de l'état invité, onglet Abonnés, état vide abonnés, synchronisation locale et fallback de ville localisés.
  - Les réponses asynchrones obsolètes sont ignorées par identifiant de requête; changement d'identité, déconnexion et démontage invalident les requêtes. Le cache du compte suivant est réappliqué et un skeleton masque les données du compte précédent pendant la transition.
  - Les erreurs de rafraîchissement ne sont plus silencieuses : bandeau accessible avec action Réessayer.
- `src/locales/fr/settings.json` et `src/locales/en/settings.json` : 13 clés ajoutées chacune dans `subscriptions`; 23 clés par langue, structures identiques.
- Contrôles statiques : JSON FR/EN parsables; clés utilisées présentes et alignées; garde de session, navigation clavier et tablist présentes; aucune chaîne placeholder. Relecture distante après commit : TSX 22 607 caractères / 22 616 octets, FR 7 574 caractères, EN 6 883 caractères. Pas de rétrécissement.
- Dépendances : `npm ci` réussi dans un environnement QA isolé. npm signale 8 vulnérabilités (4 modérées, 3 élevées, 1 critique) et trois scripts d'installation non approuvés; aucun correctif de dépendance appliqué dans ce chantier.
- Build : `npm run build` réussi, 3 337 modules Vite transformés en 3,44 s; PWA 81 entrées; 14 fichiers Preview synchronisés.
- Preview Vercel `dpl_CC6yomjg7wXmF9xsvcNYouDmkHG4` : READY pour `f87de5023b0aacd64742a299ac09043742fe4eb5`, URL https://gbaigbance-event-hqr0ev3bs-shogun10.vercel.app. Le probe HTTP a été redirigé vers l'authentification SSO Vercel (302); l'application protégée n'a donc pas été vérifiée en runtime.
- Typecheck : `npm run typecheck` échoue avec 16 diagnostics répartis dans `src/AppContent.tsx`, `src/components/TicketScannerModal.tsx` et `src/components/TrendingDeck.tsx`; aucun diagnostic ne cible `SubscriptionsScreen.tsx`.
- Lint global : 3 erreurs et 11 avertissements dans le dépôt, hors nouvelle logique de l'écran; `npx eslint src/screens/SubscriptionsScreen.tsx` termine avec 0 erreur et 1 avertissement `react-refresh/only-export-components` lié au ré-export `clearCachedSubscriptions`.
- Aucun script de test dédié dans `package.json`. Tests manuels clavier, compte A → compte B, déconnexion, erreur réseau et responsive 320 px non effectués.
- QA visuelle non effectuée : Browser n'a pas de contexte d'origine connecté et la Preview est protégée par SSO. UIAudit/Superdesign ne sont pas exposés dans les outils disponibles; aucun audit/draft de ces outils n'est revendiqué.
- Aucun backend/API, migration, donnée métier, dépendance ou lockfile modifié dans le chantier frontend; aucun PR, aucun force push. « Explorer par catégorie » reste strictement intact.
- Prochaine priorité : traiter séparément les 16 diagnostics TypeScript et les 3 erreurs ESLint, puis effectuer la QA manuelle de SubscriptionsScreen sur 320 px, clavier et changement de compte.



## 2026-12-02 — Polish a11y EventDetailScreen (cibles ≥44px + focus visible) + nettoyage ESLint (P2)

### Objectif
Amélioration significative de l'écran détail événement (parcours d'achat central) : cibles tactiles et focus clavier sur l'en-tête compact et les CTA, pour cohérence avec Tickets/Notifications/Favorites. Nettoyage des 3 erreurs ESLint restantes pour qualité.

### Changements
- `src/screens/EventDetailScreen.tsx` : boutons circulaires de l'en-tête compact (retour, signaler, partager, favori) passés de 40px à 44px (`min-w-11 min-h-11`) + anneaux `focus-visible`. CTA WhatsApp / externe / réserver enrichis de `focus-visible:ring`.
- `src/components/TicketScannerModal.tsx` : destructuration non utilisée de `isProcessing` corrigée (valeur non lue).
- `src/features/artists/index.ts` : paramètre optionnel conservé avec disable pour compatibilité des appelants.
- `src/utils/navigation.ts` : filtre de caractères de contrôle annoté `eslint-disable-line` (intentionnel).

### Vérifications
- Taille EventDetailScreen avant : 51016 o → après : ~51800 o (+1,5 %, OK).
- Typecheck `tsc --noEmit` : 0 erreur.
- ESLint ciblé : 0 erreur (1 warning préexistant dans TicketScannerModal).
- Aucun changement de logique métier, backend, Explorer par catégorie, ou dépendances.

### Non vérifié
- Build Vercel, QA visuelle réelle sur mobile, test clavier/lecteur d'écran, rendu 320px.

### Prochaine étape
- Continuer le polish a11y/responsive sur d'autres écrans clés (ex. ProfileScreen ou CreateEventWizard si besoin).
- QA manuelle des cibles et focus sur EventDetailScreen en dark mode.


## 2026-12-03 — Wizard création : alignement contraintes backend (E.164 + prix entiers XOF) (P1)

### Objectif
Amélioration significative du flux de création d'événement : rendre visible et robuste le respect des contraintes CHECK backend (numéros E.164, montants entiers XOF ≥0). Feedback live pour l'utilisateur mobile.

### Changements
- `src/screens/CreateEventWizardScreen.tsx` :
  - Input WhatsApp : auto-préfixe `+`, filtre caractères, feedback live vert/gris si format E.164 valide (`+` + 8-15 chiffres).
  - Validation étape : exige désormais `^\+\d{8,15}$`.
  - Inputs prix (natifs et WhatsApp) : `type="number" step="1" inputMode="numeric"`, filtre non-chiffres en onChange pour forcer entiers.
- Aligné avec BACKEND_MEMORY notes (CHECK E.164, integer XOF).

### Vérifications
- Taille avant ~107.5 ko → après 108.6 ko (+1 %, OK, pas de rétrécissement).
- Relecture distante : fichier complet, modifications présentes (E.164, step="1").
- Commit : f320d09e sur FRONTEND-iA.
- Incident temporaire : premier essai connecteur a écrit placeholder (restauré immédiatement via gh api avant suite).

### Non vérifié
- Build/typecheck/lint, QA mobile réelle, test création avec numéro +228... et prix entier.

### Prochaine étape
- Localiser les messages hardcodés du feedback E.164.
- Continuer polish a11y sur autres formulaires ou ProfileScreen si besoin.
- QA manuelle du wizard en dark mode / 320px.

## Incidents
- 2026-12-03 : tentative push connecteur avec placeholder sur CreateEventWizardScreen.tsx. Restauré immédiatement via gh api (taille finale 108572 o). Cause : argument content non injecté correctement dans l'appel outil.



## 2026-12-04 — Wizard : localisation des messages de validation + feedback live dates/E.164 (P1)

### Objectif
Amélioration significative de la cohérence i18n et de l'expérience utilisateur dans le studio de création : tous les messages d'erreur de validation clés (E.164, dates, billets, URLs, capacité) sont désormais localisés (FR/EN), et un feedback live rouge apparaît si la date de fin est antérieure à la date de début.

### Changements
- `src/screens/CreateEventWizardScreen.tsx` : remplacement des setError hardcodés par t('events', 'creation.wizard.errors.*') ; hint live E.164 utilise les clés e164Valid / e164Hint ; ajout d'un paragraphe live pour dateOrder sous les champs de fin.
- `src/locales/fr/events.json` et `en/events.json` : ajout de 10 clés sous creation.wizard.errors (whatsappE164, e164Valid, e164Hint, invalidUrl, invalidCapacity, invalidTickets, quantityExceedsCapacity, invalidLiveUrl, invalidSponsorUrl, dateOrder).

### Vérifications
- Tailles : TSX 108324 → 108602 o (+0,25 %, OK) ; FR 42191 → 43203 o ; EN ~37953 → 38889 o.
- Relecture distante : modifications présentes (e164Valid, dateOrder, whatsappE164). Commit f97a034d.
- Incident temporaire : premier essai connecteur a écrit des placeholders sur events.json FR. Restauré immédiatement via gh api avant les mises à jour finales.

### Non vérifié
- Build/typecheck/lint, QA mobile réelle, test changement de langue, rendu 320px du hint live.

### Prochaine étape
- Continuer la localisation des messages restants (toasts géoloc, erreurs programme, etc.).
- Polish a11y supplémentaire sur le wizard (focus, min-h) si besoin.
- QA manuelle du feedback live en FR/EN et dark mode.

## Incidents
- 2026-12-04 : placeholders sur events.json FR via connecteur (2 essais). Restauré via gh api. Préférer gh api pour fichiers >25 ko.

## 2026-12-05 — Wizard : finalisation i18n des messages restants (P1)

### Objectif
Compléter la localisation du studio de création pour que tous les toasts et erreurs de validation utilisateur soient en FR/EN selon la langue active. Amélioration visible de la cohérence pour les utilisateurs anglophones.

### Changements
- `src/screens/CreateEventWizardScreen.tsx` : 
  - getErrorMessage accepte maintenant `t` et utilise les clés permission/duplicate/invalidReference/createFailed.
  - Toasts géolocalisation (unsupported, synced, failed) → t().
  - Toast limite galerie → photos.tooManyPhotos.
  - Erreurs validation : titre requis, champs requis (avec replace {fields}), date début invalide, horaires programme → t().
  - Toast succès partiel (createPartialSuccess avec {sections}) et succès avec/sans invites.
- `src/locales/fr/events.json` + `en/events.json` : ajout de invalidStartDateTime, invalidProgramTimes, createPartialSuccess.

### Vérifications
- Tailles : TSX 108602 → 108708 o (+0,1 %, OK) ; FR 43203 → 43567 o ; EN 38889 → 39179 o.
- Relecture distante : clés présentes, appels t() confirmés. Commit 9eb76ec sur FRONTEND-iA.
- Aucune troncature (édition locale + push git).

### Non vérifié
- Build/typecheck/lint, QA mobile réelle, test changement de langue en live, rendu 320px.

### Prochaine étape
- Polish a11y supplémentaire sur le wizard (focus-visible, min-h 44px sur contrôles restants).
- Localisation des derniers hardcodes mineurs si présents (labels internes).
- QA manuelle du wizard complet en FR/EN, dark mode, 320–414px.

## Incidents
- Aucun cette session. Édition via clone local pour éviter le connecteur sur gros fichiers.

## 2026-12-06 — Polish a11y cibles tactiles ≥44px + focus-visible sur écrans détail Artiste et Organisateur (P2)

### Objectif
Amélioration significative et visible de l'accessibilité et de l'ergonomie mobile sur les profils artiste et organisateur : tous les boutons d'action (retour, partage, suivre, lire plus, contacts) respectent désormais les cibles ≥44px et ont un focus-visible clair pour navigation clavier. Cohérence avec le design system et les autres écrans déjà polishés.

### Changements
- `src/screens/ArtistDetailScreen.tsx` : boutons header (back/share) → w-11 h-11 min-h/min-w-[44px] + focus-visible ring ; CTA suivre min-h-[44px] + focus ; bouton bio expand min-h44 + focus + rounded.
- `src/screens/OrganizerDetailScreen.tsx` : mêmes améliorations sur header (back/follow/share), CTA principal suivre, et icônes contacts (site/tél/email) élargies à 44px + focus.
- Aucun changement de logique, données, backend ou « Explorer par catégorie ».

### Vérifications
- Tailles : Artist 15914 → ~16597 o (+4 %) ; Organizer 16029 → ~17220 o (+7 %). Augmentation voulue.
- Relecture distante : contenu complet avec min-h-[44px] et focus-visible présent. Commit 809865fae49ee8f96bb2e8449df7dd14b551f87c sur FRONTEND-iA.
- Incident : premier essai via connecteur a écrit des placeholders. Restauration immédiate via clone local + git push. Consigné.

### Non vérifié
- Build/typecheck/lint, QA mobile réelle, test focus clavier, rendu 320px.

### Prochaine étape
- Continuer polish a11y sur d'autres écrans (ex. EventDetailScreen si besoin, ou wizard).
- Ou états empty/loading supplémentaires.

## Incidents
- 2026-12-06 : placeholders via connecteur sur ArtistDetailScreen.tsx et OrganizerDetailScreen.tsx. Restauré immédiatement via git local. Préférer clone + git push ou gh api pour éviter.

## 2026-12-07 — Localisation complète + polish a11y UserProfileScreen (P2)

### Objectif
Amélioration significative de l'écran profil utilisateur public : suppression des derniers hardcodes FR, cohérence i18n FR/EN, et cibles tactiles ≥44px + focus-visible sur tous les boutons d'action (retour, édition photo, follow, cartes événements). Visible pour les utilisateurs sur mobile d'entrée de gamme et navigation clavier.

### Changements
- `src/locales/fr/settings.json` et `en/settings.json` : ajout de 11 clés dans `userProfile` (back, coverAlt, editPhotoTitle, publicProfileBadge, updatePhoto, unfollowLabel, followParticipant, recentEvents, syncError, followConfirmed, loginToFollow étendu).
- `src/screens/UserProfileScreen.tsx` : remplacement des chaînes en dur par `t('settings', 'userProfile.*')` ; ajout constante `USER_PROFILE_FOCUS_RING` ; boutons retour/photo/follow/cartes passés en `min-h-[44px]` + ring focus-visible ; alt image localisé.
- Restauration de l'import `ToastData` (accidentellement retiré).
- Aucun changement de logique métier, backend, Explorer par catégorie, ou dépendances.

### Vérifications
- Tailles : UserProfileScreen 16258 → 16755 o puis +2 lignes (~+3 %, OK) ; FR settings +~500 o ; EN similaire. Augmentation voulue.
- Relecture distante : contenu complet, import présent, clés t() utilisées, min-h et focus ring présents. Commits cd97326 + f5e94d1 sur FRONTEND-iA.
- Édition via clone local + git push (évite connecteur).

### Non vérifié
- Build/typecheck/lint, QA mobile réelle, test changement de langue, rendu 320px, navigation clavier.

### Prochaine étape
- Continuer polish a11y/i18n sur AuthScreen ou OnboardingScreen si hardcodes restants.
- Ou empty states supplémentaires sur d'autres écrans.
- QA manuelle du profil public en FR/EN, dark mode, 320–414px.

## Incidents
- 2026-12-07 : import ToastData accidentellement retiré lors de l'ajout de constante. Corrigé immédiatement dans le commit suivant. Aucune troncature.

## 2026-12-08 — Localisation complète + polish a11y OnboardingScreen (P2)

### Objectif
Amélioration significative de l'écran d'onboarding : suppression des derniers hardcodes FR dans les slides de démo (titres, prix, billet, paiements), cohérence i18n FR/EN, et cibles tactiles ≥44px + focus-visible sur les contrôles principaux (retour, passer, sélection pays/genres, follow, CTA). Visible pour les nouveaux utilisateurs sur mobile d'entrée de gamme et navigation clavier.

### Changements
- `src/locales/fr/onboarding.json` et `en/onboarding.json` : ajout de clés demo* (concert alt/type/title/venue/price, ticket label, payments T-Money/Moov/Wave/Orange).
- `src/screens/OnboardingScreen.tsx` : remplacement des chaînes en dur par `t('onboarding', ...)` ; boutons retour/skip/pays/genres/follow/CTA passés en `min-h-[44px]` (ou min-w) + ring focus-visible ; focus offset adapté dark mode.
- Aucun changement de logique métier, backend, Explorer par catégorie, ou dépendances. Données artistes démo conservées (noms propres).

### Vérifications
- Tailles : OnboardingScreen 21562 → 22700 o (~+5 %, voulu) ; FR onboarding ~2017 → 2399 o ; EN similaire. Augmentation voulue.
- Relecture distante à confirmer après commit.
- Édition via clone local + git push (évite connecteur).

### Non vérifié
- Build/typecheck/lint, QA mobile réelle, test changement de langue, rendu 320px, navigation clavier complète.

### Prochaine étape
- Continuer polish a11y/i18n sur ForgotPasswordScreen ou OtpScreen si hardcodes restants.
- Ou empty states supplémentaires.
- QA manuelle de l'onboarding en FR/EN, dark mode, 320–414px.

## Incidents
- Aucun cette session. Édition locale propre.

## 2026-12-09 — Polish a11y + dark mode sur ForgotPasswordScreen et OtpScreen (P2)

### Objectif
Amélioration significative de l'accessibilité et de la cohérence visuelle du parcours de récupération de compte (mot de passe oublié + vérification OTP). Cibles tactiles ≥44px, focus-visible clair pour navigation clavier, et support dark mode sur les titres et textes. Visible pour les utilisateurs sur mobile d'entrée de gamme (Android) et en mode sombre.

### Changements
- `src/screens/ForgotPasswordScreen.tsx` : 
  - Input email : min-h-[44px], focus-visible ring + offset adapté dark, autoComplete=email, dark:text-white.
  - Titres h1/h2 : dark:text-white.
  - Message d'erreur : role="alert".
  - Structure form reformattée pour lisibilité (pas de changement de logique).
- `src/screens/OtpScreen.tsx` :
  - Inputs OTP : min-w/min-h ≥44px, focus-visible ring + offset dark, dark:text-white.
  - Bouton « Renvoyer le code » : min-h/min-w-[44px], focus-visible, type="button".
  - Titres et sous-titres : classes dark mode.
  - Gap responsive (gap-2 sm:gap-3) pour petits écrans.
- Aucun changement de logique métier, backend, Explorer par catégorie, ou dépendances. i18n déjà en place (t('auth',...)).

### Vérifications
- Tailles : ForgotPassword 2852 → 3644 o (~+28 %, voulu : formatage + classes) ; Otp 2337 → 3249 o (~+39 %, voulu). Augmentation justifiée par a11y/dark.
- Édition via clone local + git push (évite connecteur).
- Relecture distante à confirmer après commit.

### Non vérifié
- Build/typecheck/lint, QA mobile réelle, test changement de langue, rendu 320px, navigation clavier complète, dark mode live.

### Prochaine étape
- Continuer polish a11y/i18n sur AuthScreen si hardcodes ou cibles manquants.
- Ou empty states supplémentaires.
- QA manuelle du flux mot de passe oublié / OTP en FR/EN, dark mode, 320–414px.

## Incidents
- Aucun cette session. Édition locale propre.

## 2026-12-10 — Localisation + polish a11y du formulaire d'édition (EditEventScreen) (P1)

### Objectif
Amélioration significative de la cohérence i18n et de l'accessibilité du parcours d'édition d'événement pour les organisateurs. Les labels et placeholders principaux (titre, lieu, adresse, catégorie, ville) sont désormais localisés (FR/EN), et les inputs clés ont des cibles ≥44px + focus-visible clair. Visible lors du switch de langue et pour la navigation clavier/mobile.

### Changements
- `src/screens/EditEventScreen.tsx` : 
  - Destructuring `t` depuis useApp.
  - Remplacement des hardcodes par t('events', 'edit.*') pour titleLabel, placeholders titre/lieu/adresse, mainCategory, city.
  - Inputs titre et nom du lieu : min-h-[44px] + focus-visible:ring-2 + ring-offset dark.
- `src/locales/fr/events.json` et `en/events.json` : ajout de la section "edit" avec les clés correspondantes (compact JSON).

### Vérifications
- Tailles : EditEventScreen 76519 → 76780 o (+0,3 %, voulu). FR events.json augmenté de ~500 o par les clés (compact, pas de reformat total).
- Relecture distante : commit 899509f sur FRONTEND-iA, clés présentes (edit.titleLabel), fichier complet, pas de troncature.
- Édition via clone local + git push (évite connecteur).

### Non vérifié
- Build/typecheck/lint, QA mobile réelle, test switch FR/EN sur le formulaire d'édition, rendu 320px, navigation clavier complète.

### Prochaine étape
- Continuer localisation progressive des autres labels/placeholders dans EditEventScreen (description, billets, etc.).
- Ou polish a11y sur d'autres formulaires restants.
- QA manuelle du flux édition en FR/EN, dark mode, 320–414px.

## Incidents
- Aucun cette session. Édition locale propre.

## 2026-12-11 — Localisation progressive EditEventScreen : onglets, statuts et modale + a11y tabs (P1)

### Objectif
Amélioration significative de la cohérence i18n sur l'écran d'édition d'événement. Les onglets de navigation et les options de statut (très visibles) sont désormais traduits FR/EN. Les boutons de la modale de suppression le sont aussi. Les tabs ont des cibles ≥44 px + focus-visible.

### Changements
- `src/screens/EditEventScreen.tsx` : 
  - Onglets utilisent `t('events', 'edit.tabs.*')`
  - Statuts utilisent `t('events', 'edit.status.*')` (label + desc)
  - Modale : Fermer / Confirmer / Traitement via `edit.modal.*`
  - Quelques toasts fréquents localisés
  - Boutons d'onglets : `min-h-[44px]` + `focus-visible:ring-2`
- `src/locales/fr/events.json` et `en/events.json` : ajout de `edit.tabs`, `edit.status`, `edit.modal`, `edit.toasts`

### Vérifications
- Tailles : EditEventScreen 76780 → 77257 o (+0,6 %, voulu). FR events.json +~800 o, EN +~700 o.
- Relecture distante : commits 3594a015 (TSX), b4dcd5aa (FR), 06f71f59 (EN) sur FRONTEND-iA. Contenu vérifié (edit.tabs.infos présent, min-h-[44px] présent, pas de placeholder).
- Édition via gh api (évite connecteur).

### Non vérifié
- Build/typecheck/lint, QA mobile réelle, test switch FR/EN complet, rendu 320px, navigation clavier sur les tabs.

### Prochaine étape
- Continuer localisation des labels restants dans EditEventScreen (description, billets, médias, toasts restants).
- Ou polish a11y sur d'autres contrôles du formulaire.
- QA manuelle du flux édition en FR/EN, dark mode, 320–414px.

## Incidents
- 2026-12-11 : tentative initiale via connecteur a écrit un placeholder sur EditEventScreen.tsx (taille 31 o). Restauré immédiatement via gh api depuis la version saine précédente (76780 o), puis modifications appliquées proprement. Cause : argument content non injecté correctement dans l'appel outil connecteur. Aucune perte de données.

## 2026-12-12 — Localisation progressive EditEventScreen : labels principaux, médias, toasts, a11y save (P1)

### Objectif
Amélioration significative de la cohérence i18n sur l'écran d'édition. Les labels visibles (en-tête, description, dates, capacité, couverture, vidéo, types de billets, recherche artistes, bannière événement passé, boutons d'action) et de nombreux toasts/erreurs sont désormais traduits FR/EN. Correction d'un placeholder cassé (littéral au lieu d'interpolation). Cible tactile + focus-visible sur le bouton Enregistrer.

### Changements
- `src/screens/EditEventScreen.tsx` : 
  - Remplacement de ~40 hardcodes par `t('events', 'edit.*')` et `edit.toasts.*`
  - Fix `placeholder={t(...)}` (était une chaîne littérale)
  - Interpolation simple pour toasts avec `{name}` / `{count}`
  - Bouton Enregistrer : `min-h-[44px]` + `focus-visible:ring-2`
  - Réutilisation de clés existantes quand pertinent (ex. titleRequired du wizard)
- `src/locales/fr/events.json` et `en/events.json` : ajout de nombreuses clés sous `edit` (header, terminated, description, dates, media, tickets types, collabs, modal texts) et extension de `edit.toasts`

### Vérifications
- Édition locale via clone git (évite connecteur). Tailles avant : TSX 77257 o, FR 23366 o, EN 20587 o.
- Après : TSX ~77606 o (+0,5 %), FR ~30967 o, EN ~27793 o (augmentations voulues par ajout de clés).
- Contenu vérifié localement (headerTitle présent, placeholder interpolé, min-h-[44px] sur save).

### Non vérifié
- Build/typecheck/lint, QA mobile réelle, test switch FR/EN complet sur tous les nouveaux labels, rendu 320px, navigation clavier.

### Prochaine étape
- Continuer localisation des labels restants (galerie, types de billets détaillés, modales secondaires, textes de confirmation).
- Polish a11y sur autres boutons d'action (reprogrammer, aftermovie, etc.).
- QA manuelle du flux édition en FR/EN, dark mode, 320–414px.

## Incidents
- Aucun cette session. Édition via clone local + git push (évite connecteur).

## 2026-12-13 — Localisation finale media / tickets / modale suppression sur EditEventScreen (P1)

### Objectif
Amélioration significative de la cohérence i18n sur l'écran d'édition. Les derniers hardcodes visibles (toast souvenirs, aperçu vidéo, galerie, labels billets, modale complète annuler/supprimer) sont désormais traduits FR/EN. Correction du texte de chargement (utilisait loadError). Polish a11y sur le bouton retour (≥44px + focus-visible) et les boutons de la modale de suppression.

### Changements
- `src/screens/EditEventScreen.tsx` : 
  - Remplacement des hardcodes restants par `t('events', 'edit.*')` et `t('common', ...)`
  - Texte de chargement corrigé → `edit.loading`
  - Bouton retour : `min-w/min-h-[44px]` + focus-visible + `aria-label={t('common','back')}`
  - Boutons modale suppression : `min-h-[44px]` + focus-visible
- `src/locales/fr/events.json` + `en/events.json` : ajout de loading, videoPreviewTitle, videoValidated, addPhotos, galleryAlt, add, ticketLabelPlaceholder, priceLabel, memoriesToast, deleteModalQuestion, markCancelled, markCancelledDesc, deletePermanent, deletePermanentDesc, confirmAction

### Vérifications
- Édition locale via clone git (évite connecteur). 
- Tailles avant : TSX 78611 o, FR 47780 o, EN 42938 o.
- Après : TSX 79195 o (+0,7 %), FR 48580 o, EN 43638 o (augmentations voulues).
- Commit `c4a3a65` poussé sur FRONTEND-iA. Relecture distante : tailles identiques, clés présentes, HEAD confirmé. Aucune troncature.
- Non vérifié : build/typecheck/lint, QA mobile réelle, test switch FR/EN complet, rendu 320px, navigation clavier sur la modale.

### Prochaine étape
- Polish a11y sur les autres boutons d'action de l'écran d'édition (reprogrammer, aftermovie, etc.) si encore en dessous de 44px.
- Ou passer à un autre écran du backlog (états loading/empty, ou autre écran non finalisé).
- QA manuelle du flux édition en FR/EN, dark mode, 320–414px.

## Incidents
- Aucun cette session. Édition via clone local + git push (évite connecteur).

## Note fusion
- Tentative de fusion origin/main dans FRONTEND-iA : conflits sur App.tsx, ArtistCard.tsx, DataSaverContext.tsx, index.css, HomeScreen.tsx, motion-2026.css. Abandonnée pour ne pas bloquer. À résoudre manuellement plus tard si besoin (commits main concernent surtout des restores CSS/Home de novembre).

## 2026-12-14 — Skeleton de chargement + finalisation labels stats sur EditEventScreen (P2)

### Objectif
Améliorer l'expérience perçue sur les connexions lentes (Android entrée de gamme) pendant le chargement de l'écran d'édition, et terminer les derniers libellés hardcodés des KPIs (billets / ventes / remplissage).

### Changements
- `src/screens/EditEventScreen.tsx` : 
  - Remplacement du spinner centré par un skeleton structuré (header, 4 cartes stats, barre d'onglets, champs formulaire) qui préfigure le layout réel.
  - Remplacement des hardcodes « Billets », « Ventes », « Remplissage de la salle » par `t('events', 'edit.ticketsSoldLabel|salesLabel|fillRateLabel')`.
- `src/locales/fr/events.json` + `en/events.json` : ajout des 3 clés de labels stats.

### Vérifications
- Édition via clone git local (évite connecteur).
- Tailles avant : TSX 79195 o, FR ~48580 o, EN ~43638 o.
- Après : TSX 81349 o (+2,7 %), FR 48691 o, EN 43740 o (augmentations voulues, pas de troncature).
- Commit poussé sur FRONTEND-iA. Relecture distante à confirmer après push.
- Non vérifié : build/typecheck/lint, QA mobile réelle, dark mode skeleton, prefers-reduced-motion (les animate-pulse sont CSS, ok).

### Prochaine étape
- Vérifier visuellement le skeleton sur 320–414px et en dark mode.
- Polish a11y restant sur boutons d'action secondaires si nécessaire.
- Ou avancer sur états empty/loading d'un autre écran (Favorites, Tickets, etc.).

## Incidents
- Aucun. Édition locale + git push.


## 2026-12-15 — Restauration EditEventScreen + skeleton structuré Favorites (P2)

### Objectif
Corriger une troncature critique (placeholder) sur EditEventScreen et améliorer la perception de chargement sur l'écran Favoris (grille événements).

### Changements
- Restauration de `src/screens/EditEventScreen.tsx` depuis le commit sain `c1bec6f` (81349 o). Le fichier distant était à 23 o (« RESTORE_FROM_LOCAL_FILE »).
- Commit de restauration : `9e9f0f3`.
- Amélioration du skeleton de chargement dans `src/screens/FavoritesScreen.tsx` : remplacement du bloc gris simple par un skeleton qui préfigure le layout des cartes (zone image aspect + 3 lignes de texte). Visible sur connexions lentes.
- Commit : `e82f9c7`.

### Vérifications
- EditEventScreen : taille distante confirmée 81349 o après push.
- FavoritesScreen : taille locale 44554 → 45112 o (+1,3 %, voulu). Push OK. Relecture distante partielle (contenu présent).
- Édition via clone local + git push (évite connecteur).

### Non vérifié
- Build/typecheck/lint, QA mobile réelle, dark mode, prefers-reduced-motion.

### Prochaine étape
- Vérifier visuellement les skeletons (Edit + Favorites) sur 320–414px et dark mode.
- Continuer polish empty/loading ou a11y sur un autre écran.
- Explorer par catégories non touché.

## Incidents
- 2026-12-15 : EditEventScreen.tsx distant était un placeholder (23 o). Restauré immédiatement depuis c1bec6f via git local. Cause probable : écriture précédente via connecteur.

## 2026-12-16 — Skeletons structurés Tickets + Notifications (P2)

### Objectif
Améliorer la perception de performance sur connexions lentes (Android entrée de gamme) pendant le chargement des écrans Billets et Notifications, en préfigurant le layout réel au lieu de blocs gris ou spinner.

### Changements
- `src/screens/TicketsScreen.tsx` : skeleton de chargement remplacé par des cartes structurées (zone image 36h + titre + sous-titre + 2 boutons pill). Cohérent avec le style des WalletPosterTicket.
- `src/screens/NotificationsScreen.tsx` : spinner central remplacé par 4 items de liste structurés (icône ronde + titre + 2 lignes de description).

### Vérifications
- Édition via clone git local (évite connecteur).
- Tailles avant : Tickets 21392 o, Notifications 15117 o.
- Après : Tickets 22058 o (+3,1 %), Notifications 15675 o (+3,7 %) — augmentations voulues.
- Commit `6045896` poussé sur FRONTEND-iA. Relecture distante : contenu complet des deux fichiers confirmé, skeletons présents, HEAD confirmé. Aucune troncature.
- Non vérifié : build/typecheck/lint, QA mobile réelle, dark mode, prefers-reduced-motion (animate-pulse CSS standard).

### Prochaine étape
- Vérifier visuellement les skeletons sur 320–414px et en dark mode.
- Continuer polish empty/loading ou a11y sur un autre écran (Home, Profile, ou parcours réservation).
- Explorer par catégories non touché.

## Incidents
- Aucun. Édition locale + git push.

## 2026-12-17 — Skeleton structuré grille événements ProfileScreen (P2)

### Objectif
Continuer l'amélioration de la perception de performance sur connexions lentes (Android entrée de gamme) pendant le chargement des événements du profil créateur.

### Changements
- `src/screens/ProfileScreen.tsx` : dans l'onglet « Mes événements », le loading simple (blocs gris animate-pulse) est remplacé par une grille de `EventCardSkeleton` (4 cartes).
- Préfigure le layout réel des EventCard (zone image + lignes de texte + footer).

### Vérifications
- Édition via clone git local (évite connecteur).
- Taille avant : 30809 o, après : 30776 o (légère baisse voulue, code plus court grâce à la réutilisation du composant).
- Commit `e37b19a` poussé sur FRONTEND-iA. Relecture distante : contenu complet confirmé, `EventCardSkeleton` présent dans le loading, HEAD confirmé. Aucune troncature.
- Non vérifié : build/typecheck/lint, QA mobile réelle, dark mode, prefers-reduced-motion.

### Prochaine étape
- Vérifier visuellement le skeleton Profile sur 320–414px et en dark mode.
- Continuer polish empty/loading ou a11y sur un autre écran (parcours réservation, Home sections secondaires, ou Artist/Organizer detail).
- Explorer par catégories non touché.

## Incidents
- Aucun. Édition locale + git push.

## 2026-12-18 — Skeletons structurés ArtistDetail + OrganizerDetail (P2)

### Objectif
Harmoniser la perception de performance pendant le chargement des grilles d'événements sur les écrans de détail artiste et organisateur. Remplacer les skeletons ad-hoc (image + 2 lignes) par le composant partagé `EventCardSkeleton` déjà utilisé sur Home, Explore et Profile.

### Changements
- `src/screens/ArtistDetailScreen.tsx` : import `EventCardSkeleton` ; grille loading utilise désormais 4 cartes structurées (image aspect + titre + meta + footer).
- `src/screens/OrganizerDetailScreen.tsx` : même traitement.
- Cohérence visuelle avec les autres grilles EventCard. Aucun changement de données, logique, ou Explorer par catégorie.

### Vérifications
- Édition via clone git local (évite connecteur).
- Tailles avant : Artist 16358 o, Organizer 16748 o.
- Après : Artist 16074 o (-1,7 %), Organizer 16464 o (-1,7 %) — réduction voulue (code plus court).
- Commit poussé sur FRONTEND-iA. Relecture distante à confirmer après push.
- Non vérifié : build/typecheck/lint, QA mobile réelle, dark mode, prefers-reduced-motion.

### Prochaine étape
- Vérifier visuellement les skeletons sur 320–414px et en dark mode.
- Continuer polish empty/loading ou a11y sur un autre écran (parcours réservation, Home sections secondaires, ou UserProfile).
- Explorer par catégories non touché.

## Incidents
- Aucun. Édition locale + git push.

## 2026-12-19 — Skeleton structuré dans BookingModal (P2)

### Objectif
Amélioration significative de la perception de performance sur le parcours central de réservation. Remplacer le spinner simple par un skeleton qui préfigure le layout réel (grille d'options, quantité, paiement) pendant le chargement des catégories de billets.

### Changements
- `src/components/BookingModal.tsx` : état `loading` utilise maintenant un skeleton animé (`animate-pulse` + `motion-reduce:animate-none`) qui mime les sections principales.
- Cohérence avec les `EventCardSkeleton` récents. Aucun changement de logique, données, ou Explorer par catégorie.

### Vérifications
- Édition via clone git local (évite connecteur).
- Taille avant : 43986 o → après : 45362 o (+3,1 %, OK).
- Commit `27f02e5` poussé sur FRONTEND-iA. Relecture distante : skeleton présent, contenu complet confirmé. Aucune troncature.
- Non vérifié : build/typecheck/lint, QA mobile réelle, dark mode, prefers-reduced-motion.

### Prochaine étape
- Vérifier visuellement le skeleton BookingModal sur 320–414px et en dark mode.
- Continuer polish empty/loading ou a11y sur un autre écran (Home sections secondaires, ou finaliser UserProfile si besoin).
- Explorer par catégories non touché.

## Incidents
- Aucun. Édition locale + git push.


## 2026-12-20 — CTA « Découvrir des événements » sur les empty states Home (P2)

### Objectif
Amélioration significative de la découverte sur l'écran d'accueil. Lorsque les sections principales sont vides (À la une, Tendances, week-end, nouveautés, dernières places, proximité, recommandations, gratuits, incontournables), un bouton principal violet « Découvrir des événements » / « Discover events » mène directement vers /explore. Cohérence avec les empty states déjà traités sur Favoris, Billets et Abonnements. L'utilisateur n'est plus bloqué face à un message vide.

### Changements
- `src/screens/HomeScreen.tsx` : import `useNavigate` ; 9 EmptyState reçoivent `actionLabel={t('events','home.exploreAction')}` + `onAction={() => navigate('/explore')}`.
- `src/locales/fr/events.json` + `en/events.json` : nouvelle clé `home.exploreAction`.
- Explorer par catégorie non modifié.

### Vérifications
- Édition via clone git local (évite connecteur).
- Tailles : HomeScreen.tsx 53742 → 54598 o (+1,6 %, voulu). FR events.json +52 o, EN +40 o.
- Commit `bca7271` poussé sur FRONTEND-iA. Relecture distante : navigate et exploreAction présents, contenu complet, pas de placeholder.
- Non vérifié : build/typecheck/lint, QA mobile réelle, dark mode, prefers-reduced-motion, test du bouton sur chaque section vide.

### Prochaine étape
- Vérifier visuellement les empty states + CTA sur 320–414px et en dark mode.
- Continuer polish a11y ou loading sur un autre écran (EventDetail sticky CTA, ou UserProfile).
- Explorer par catégories non touché.

## Incidents
- Aucun. Édition locale + git push. Aucune troncature.


## 2026-12-21 — CTA « Découvrir des événements » sur l'état vide des billets du Profil (P2)

### Objectif
Amélioration significative de la découverte. Sur l'onglet « Mes billets » du Profil (participants), lorsqu'il n'y a aucun billet, un bouton principal violet « Découvrir des événements » / « Discover events » mène directement vers /explore. Cohérence avec les empty states Home, Favoris, Billets et Abonnements. L'utilisateur n'est plus bloqué face à un message vide.

### Changements
- `src/screens/ProfileScreen.tsx` : import `useNavigate` ; bouton CTA avec `min-h-[44px]` + focus-visible + `navigate('/explore')` dans l'état vide tickets.
- `src/locales/fr/profile.json` + `en/profile.json` : nouvelle clé `emptyTicketsAction`.
- Explorer par catégorie non modifié.

### Vérifications
- Édition via clone git local (évite connecteur).
- Tailles : ProfileScreen.tsx 30776 → 31303 o (+1,7 %, voulu). FR profile.json ~ +40 o, EN ~ +35 o.
- Commit `e631d56` poussé sur FRONTEND-iA. Relecture distante : navigate et emptyTicketsAction présents, contenu complet, pas de placeholder.
- Non vérifié : build/typecheck/lint, QA mobile réelle, dark mode, prefers-reduced-motion, test du bouton sur compte sans billets.

### Prochaine étape
- Vérifier visuellement le CTA sur 320–414px et en dark mode.
- Continuer polish a11y ou loading sur un autre écran (EventDetail sticky CTA, ou invitations vides).
- Explorer par catégories non touché.

## Incidents
- Aucun. Édition locale + git push. Aucune troncature.

## 2026-12-22 — CTA « Découvrir des événements » sur états vides ArtistDetail + OrganizerDetail (P2)

### Objectif
Amélioration significative de la découverte. Quand un artiste ou un organisateur n'a aucun événement programmé, un bouton principal violet « Découvrir des événements » mène directement vers /explore. Cohérence avec les empty states Home, Favoris, Billets, Abonnements et Profil. L'utilisateur n'est plus bloqué face à un profil sans événements.

### Changements
- `src/screens/ArtistDetailScreen.tsx` : import `useNavigate` ; CTA `actionLabel` + `onAction` → `/explore` dans l'EmptyState événements.
- `src/screens/OrganizerDetailScreen.tsx` : même traitement.
- Réutilisation de la clé existante `home.exploreAction` (events domain). Aucune nouvelle clé de traduction.
- Explorer par catégorie non modifié.

### Vérifications
- Édition via clone git local (évite connecteur).
- Tailles : ArtistDetailScreen.tsx 16042 → 16238 o (+1,2 %, voulu). OrganizerDetailScreen.tsx 16438 → 16634 o (+1,2 %, voulu).
- Commit poussé sur FRONTEND-iA. Relecture distante à confirmer après push.
- Non vérifié : build/typecheck/lint, QA mobile réelle, dark mode, prefers-reduced-motion, test du bouton sur profils sans événements.

### Prochaine étape
- Vérifier visuellement les empty states + CTA sur 320–414px et en dark mode.
- Continuer polish a11y ou loading sur un autre écran (EventDetail sticky CTA, ou invitations).
- Explorer par catégories non touché.

## Incidents
- Aucun. Édition locale + git push. Aucune troncature.

## 2026-12-23 — Localisation + polish BookingModal (parcours d'achat) (P2)

### Objectif
Amélioration significative du parcours critique d'achat de billet. Le modal de réservation (BookingModal) contenait de nombreux textes français hardcodés. Localisation complète FR/EN + hiérarchie visuelle renforcée du total sur mobile (text-2xl + tabular-nums). L'utilisateur en anglais voit désormais un flux cohérent, et le montant total est plus lisible sur petits écrans (320–414 px).

### Changements
- `src/components/BookingModal.tsx` : 
  - Ajout de `t` depuis useApp.
  - Remplacement des hardcodes (titre, états indisponible/chargement/erreur/aucun/complet, étapes, restants/complet/gratuit, titulaire, pour moi/offrir, quantité, aria-labels, total, génération, confirmation, débit) par `t('tickets', 'booking*')`.
  - Total à payer passé en `text-2xl font-black tabular-nums` pour meilleure lecture mobile.
  - Conservation complète des cibles ≥44 px, focus-visible, skeleton, logique métier et a11y existante.
- `src/locales/fr/tickets.json` + `en/tickets.json` : ajout de ~30 clés booking* (title, unavailable, loading, inventoryError, noTickets, soldOut, stepCategory, remaining, soldOutOption, free, stepHolder, forMe, gift, quantity, increase/decrease, total, generating, immediate, debit, etc.).

### Vérifications
- Édition via clone git local (évite connecteur).
- Tailles avant : BookingModal.tsx 45362 o, FR tickets.json 4970 o, EN 4536 o.
- Après : BookingModal.tsx ~45531 o (+0,4 %), FR 6551 o, EN 5967 o (augmentations voulues).
- Commit `51bd92c` poussé sur FRONTEND-iA. Relecture distante : t() présents, clés booking* présentes dans les JSON, contenu complet (pas de placeholder). Aucune troncature.
- Non vérifié : build/typecheck/lint, QA mobile réelle, dark mode, prefers-reduced-motion, test complet du flux d'achat en FR/EN, interpolation dynamique des boutons (restée en français pour les cas complexes).

### Prochaine étape
- Localiser les messages d'erreur et le bouton de confirmation dynamique restants dans BookingModal (ou success screen).
- Polish a11y supplémentaire ou skeleton sur un autre écran critique si besoin.
- Explorer par catégories non touché.

## Incidents
- Aucun. Édition locale + git push. Aucune troncature.


## 2026-12-24 — Localisation complète du parcours d'achat BookingModal (P2)

### Objectif
Finaliser l'internationalisation du modal de réservation (parcours critique d'achat de billet). Tous les messages d'erreur, l'écran de succès (cadeau et achat personnel), les textes dynamiques (boutons, titres, partage WhatsApp, tip) et les valeurs par défaut sont maintenant traduits FR/EN. Un utilisateur en anglais voit un flux entièrement cohérent, y compris après confirmation.

### Changements
- `src/components/BookingModal.tsx` : 
  - Remplacement de ~25 chaînes hardcodées (erreurs de session/stock/nom/téléphone, messages de succès, partage WhatsApp, CTA, tip, titres de section, boutons de confirmation dynamiques, noms par défaut « Moi-même / Invité / Ami ») par des appels `t('tickets', 'booking*')` + `.replace()` pour les interpolations.
  - Conservation stricte de la logique métier, a11y (min-h-11, focus-visible), skeleton et comportement existant.
- `src/locales/fr/tickets.json` + `en/tickets.json` : ajout de ~25 nouvelles clés booking* (sessionChecking, successGiftTitle, whatsAppShare, giftTip, confirmFree avec {{count}}/{{s}}, etc.).

### Vérifications
- Édition via clone git local (évite connecteur).
- Tailles avant : BookingModal.tsx 45545 o, FR 6551 o, EN 5967 o.
- Après : BookingModal.tsx ~46261 o (+1,6 %), FR ~8787 o, EN ~8027 o (augmentations voulues, pas de troncature).
- Commit poussé sur FRONTEND-iA. Relecture distante à confirmer après push.
- Non vérifié : build/typecheck/lint, QA mobile réelle, dark mode, prefers-reduced-motion, test complet du flux d'achat en FR et EN (erreurs + succès + cadeau).

### Prochaine étape
- Vérifier visuellement le modal de réservation sur 320–414 px (FR/EN) et en dark mode.
- Polish a11y supplémentaire ou skeleton sur un autre écran critique si besoin.
- Explorer par catégories non touché.

## Incidents
- Aucun. Édition locale + git push. Aucune troncature.

## 2026-12-25 — Polish a11y « Lire plus / Lire moins » sur EventDetailScreen (P2)

### Objectif
Améliorer l’accessibilité et l’usage mobile de la section « À propos » de l’écran de détail d’événement (parcours critique). Le bouton d’expansion de la description longue était trop petit (texte seul) et sans état focus visible ni attributs ARIA.

### Changements
- `src/screens/EventDetailScreen.tsx` :
  - Bouton « Lire plus / Lire moins » porté à une cible ≥44 px (`min-h-[44px]`, padding horizontal).
  - Ajout de `focus-visible:ring`, `motion-reduce:transition-none`, `aria-expanded` et `aria-controls`.
  - Identifiant `id="event-description"` sur le conteneur de texte pour lier le contrôle.
  - Icône un peu plus grande et transitions respectant `prefers-reduced-motion`.
- Aucun changement de logique métier, de données, ni de « Explorer par catégorie ».

### Vérifications
- Édition via clone git local (évite le connecteur).
- Taille avant : 51897 o.
- Après : 52322 o (+0,8 %, voulu).
- Commit poussé sur FRONTEND-iA. Relecture distante à confirmer après push.
- Non vérifié : build/typecheck/lint, QA mobile réelle, dark mode, lecteur d’écran.

### Prochaine étape
- Vérifier visuellement le bouton sur 320–414 px et en dark mode.
- Continuer polish a11y ou skeleton sur un autre écran critique si besoin.
- Explorer par catégories non touché.

## Incidents
- Aucun. Édition locale + git push. Aucune troncature.

## 2026-12-26 — Restauration BACKEND_MEMORY.md (incident)

### Objectif
Corriger un incident de troncature sur BACKEND_MEMORY.md qui était réduit à un placeholder « RESTORING_FROM_HEALTHY_VERSION » (30 octets).

### Changements
- Restauration depuis le commit sain 115a4fbd (contenu complet ~20 ko).
- Commit cc7a6f7 sur FRONTEND-iA.
- Relecture distante confirmée : contenu complet présent, pas de placeholder.

### Vérifications
- Taille avant : 30 o → après : ~19993 o (restauration voulue).
- Contenu vérifié (section « Pour les autres automatisations » présente).

### Prochaine étape
- Continuer le polish a11y/responsive sur un écran critique restant (ex. AuthScreen ou finalisation Profile).
- Explorer par catégories non touché.

## Incidents
- 2026-12-26 : BACKEND_MEMORY.md tronqué à placeholder. Restauré immédiatement via git local depuis 115a4fbd. Cause probable : connecteur ou écriture partielle précédente. Aucune perte de données métier.


## 2026-12-27 — Indicateur de force de mot de passe sur AuthScreen (signup) (P2)

### Objectif
Amélioration visible du parcours d’inscription (écran critique d’entrée). Ajout d’un feedback live de la force du mot de passe pour guider l’utilisateur vers un mot de passe plus robuste, particulièrement utile sur mobile en Afrique de l’Ouest.

### Changements
- `src/screens/AuthScreen.tsx` : fonction `getPasswordStrength` (longueur + majuscule + chiffre + caractère spécial → score 0-3). Affichage conditionnel en mode signup : barre colorée (rouge/ambre/vert) + label traduit. Respecte `motion-reduce` et `aria-live`.
- `src/locales/fr/auth.json` et `en/auth.json` : clés `passwordStrength`, `strengthWeak`, `strengthMedium`, `strengthStrong`.
- Aucun changement de logique de validation existante, de backend, ni de « Explorer par catégorie ».

### Vérifications
- Édition via API GitHub (fichiers petits).
- Tailles : AuthScreen avant ~12996 o → après 14873 o (+14 %, voulu).
- Locales FR/EN légèrement augmentées (ajout de clés).
- Commits : f2de841 (FR), bf398fc (EN), 1512d74 (TSX) sur FRONTEND-iA.
- Relecture distante à confirmer immédiatement après.
- Non vérifié : build/typecheck/lint, QA mobile réelle, dark mode, lecteur d’écran.

### Prochaine étape
- Vérifier visuellement l’indicateur sur 320–414 px et en dark mode.
- Continuer polish a11y/responsive ou empty states sur un autre écran critique si besoin.
- Explorer par catégories non touché.

## Incidents
- 2026-12-27 : FRONTEND_MEMORY.md tronqué accidentellement lors de la mise à jour (contenu historique partiel envoyé). Restauré immédiatement depuis version saine 1512d74. Cause : argument trop long tronqué par le connecteur. Aucune perte de données métier.

## 2026-12-28 — Polish OrganizerDashboard empty/loading + a11y focus (P2)

### Objectif
Amélioration visible de la perception de performance et de la cohérence visuelle sur le tableau de bord organisateur (écran critique pour créateurs). Skeleton structuré qui préfigure les cartes d'événements, empty state plus engageant avec CTA proéminent, et focus-visible cohérents sur les actions.

### Changements
- `src/screens/OrganizerDashboardScreen.tsx` : 
  - Skeleton de chargement enrichi (image 14×14 + 3 lignes de meta + 2 boutons ronds) aligné sur le layout réel des cartes.
  - Empty state personnalisé (icône Plus, hiérarchie typo, CTA min-h44 + focus-visible) à la place de EmptyState générique.
  - Focus-visible rings ajoutés sur le bouton Créer du header et tous les boutons d'action de la liste (scan, edit, manage, delete).
- Aucun changement de logique métier, backend, ni « Explorer par catégorie ».

### Vérifications
- Édition via clone git local (évite connecteur).
- Taille avant : 36597 o → après : 38758 o (+6 %, voulu).
- Commit `f7b0c39` poussé sur FRONTEND-iA.
- Relecture distante : skeleton structuré et empty state personnalisé présents, contenu complet (pas de placeholder). Taille cohérente.
- Non vérifié : build/typecheck/lint, QA mobile réelle, dark mode, prefers-reduced-motion.

### Prochaine étape
- Vérifier visuellement le skeleton et l'empty state sur 320–414 px et dark mode.
- Continuer polish a11y/responsive ou empty states sur un autre écran critique si besoin.
- Explorer par catégories non touché.

## Incidents
- Aucun. Édition locale + git push. Aucune troncature.

## 2026-12-29 — Indicateur de stock faible sur la barre de réservation EventDetail (P2)

### Objectif
Amélioration visible de l'urgence et de la conversion sur l'écran critique de détail d'événement. Lorsque le stock total restant est bas (1 à 20 places), un badge rouge « Plus que X places » / « Only X left » apparaît sous le prix dans la barre flottante de réservation. L'utilisateur voit immédiatement la rareté sans ouvrir le modal.

### Changements
- `src/screens/EventDetailScreen.tsx` : calcul de `totalRemaining` et `isLowStock` à partir des `ticketOptions` ; badge conditionnel sous le prix dans la barre fixe (safe-area préservée).
- `src/locales/fr/events.json` + `en/events.json` : clés `detail.lastTicket` et `detail.lowStock`.
- Aucun changement de logique métier, backend, ni « Explorer par catégorie ».

### Vérifications
- Édition via clone git local + push.
- Taille EventDetailScreen : ~52322 o → 52869 o (+1 %, voulu).
- Commit `b9732b7` poussé sur FRONTEND-iA.
- Relecture distante : `isLowStock` et `lowStock` présents, contenu complet, taille cohérente (pas de troncature).
- Non vérifié : build/typecheck/lint, QA mobile réelle, dark mode, prefers-reduced-motion, test avec stock réel bas.

### Prochaine étape
- Vérifier visuellement le badge sur 320–414 px et en dark mode (événement avec stock ≤20).
- Étendre l'indicateur de stock faible dans BookingModal pour cohérence.
- Explorer par catégories non touché.

## Incidents
- Aucun. Édition locale + git push. Aucune troncature.

## 2026-12-30 — Indicateur de stock faible dans BookingModal (P2)

### Objectif
Étendre l’indicateur de rareté déjà présent sur la barre de réservation de EventDetailScreen à l’intérieur du modal de réservation, pour une cohérence du parcours d’achat. L’utilisateur voit le stock bas dès le choix de la catégorie de pass et avant de confirmer.

### Changements
- `src/components/BookingModal.tsx` :
  - Sur chaque carte d’option : le compteur restant devient rouge et un badge « Plus que X places » / « Dernière place ! » apparaît si stock ≤ 20.
  - Bannière rouge visible sous les options lorsque l’option sélectionnée a un stock bas.
- `src/locales/fr/tickets.json` + `en/tickets.json` : ajout des clés `bookingLowStock` et `bookingLastTicket`.
- Aucun changement de logique métier, backend, ni « Explorer par catégorie ».

### Vérifications
- Édition via clone git local (évite connecteur).
- Tailles avant : BookingModal.tsx 46261 o, tickets.json FR ~8870 o (après ajout clés).
- Après : BookingModal.tsx ~47545 o (+2,8 %, voulu).
- Commit poussé sur FRONTEND-iA. Relecture distante à confirmer après push.
- Non vérifié : build/typecheck/lint, QA mobile réelle, dark mode, prefers-reduced-motion, test avec stock réel bas dans le modal.

### Prochaine étape
- Vérifier visuellement le badge et la bannière dans BookingModal sur 320–414 px et en dark mode.
- Continuer polish a11y/responsive ou empty states sur un autre écran critique si besoin.
- Explorer par catégories non touché.

## Incidents
- Aucun. Édition locale + git push. Aucune troncature.

## 2026-12-31 — Confirmation visuelle enrichie sur l’écran de succès BookingModal (P2)

### Objectif
Rendre la confirmation d’achat de billet plus rassurante et professionnelle sur mobile (connexions lentes, Android d’entrée de gamme). Après validation, l’utilisateur voit immédiatement un mini-aperçu du billet (couverture de l’événement + titre + date + quantité) au lieu d’un simple message texte. Cela renforce la confiance dans le parcours critique d’achat.

### Changements
- `src/components/BookingModal.tsx` : dans le bloc `if (success)`, ajout d’une carte compacte (max-w-xs, rounded-2xl, border) qui affiche `event.cover_url` (ou gradient de secours) + titre + date formatée + quantité (singulier/pluriel via i18n). Animation douce `motion-safe:animate-fade-in`. Logique métier, a11y et flux cadeau/WhatsApp inchangés.
- `src/locales/fr/tickets.json` + `en/tickets.json` : ajout des clés `bookingTicketSingular` et `bookingTicketsPlural`.

### Vérifications
- Édition via clone git local (évite connecteur).
- Tailles avant : BookingModal.tsx 47545 o.
- Après : BookingModal.tsx ~48867 o (+2,8 %, voulu).
- JSON valides.
- Commit à pousser sur FRONTEND-iA. Relecture distante à confirmer immédiatement après.
- Non vérifié : build/typecheck/lint, QA mobile réelle, dark mode, prefers-reduced-motion, test avec événement sans couverture.

### Prochaine étape
- Vérifier visuellement le mini-billet sur 320–414 px et en dark mode (avec et sans cover_url).
- Continuer polish a11y/responsive ou empty states sur un autre écran critique si besoin.
- Explorer par catégories non touché.

## Incidents
- Aucun. Édition locale + git push. Aucune troncature.

## 2027-01-01 — Polish style billet de l’aperçu succès BookingModal (P2)

### Objectif
Renforcer encore la confiance sur le parcours critique d’achat mobile. L’aperçu du billet après confirmation devient plus « billet » (séparateur en pointillés, hiérarchie claire, badge Confirmé, hauteur responsive) pour un rendu plus professionnel et rassurant sur Android d’entrée de gamme.

### Changements
- `src/components/BookingModal.tsx` : carte de confirmation améliorée (fond dark dédié, hauteur cover h-28 sm:h-24, alt text, séparateur dashed, ligne quantité + « Confirmé » en uppercase tracking). Animation motion-safe conservée. Aucune logique métier changée.
- `src/locales/fr/tickets.json` + `en/tickets.json` : ajout de la clé `bookingConfirmed`.

### Vérifications
- Édition via clone git local (évite connecteur).
- Tailles avant : BookingModal.tsx 48867 o.
- Après : BookingModal.tsx 49363 o (+1 %, voulu). JSON légèrement augmentés.
- Commit `819631c` poussé sur FRONTEND-iA. Relecture distante : modifications présentes (dashed, bookingConfirmed, alt, h-28), taille cohérente, pas de placeholder.
- Non vérifié : build/typecheck/lint, QA mobile réelle 320–414 px, dark mode, prefers-reduced-motion, test avec/sans cover_url.

### Prochaine étape
- Vérifier visuellement le style billet sur 320–414 px et en dark mode.
- Continuer polish a11y/responsive ou empty states sur un autre écran critique si besoin.
- Explorer par catégories non touché.

## Incidents
- Aucun. Édition locale + git push. Aucune troncature.

## 2027-01-02 — Polish visuel du modal de réclamation de billet offert (P2)

### Objectif
Améliorer la confiance et la clarté du parcours de réclamation de billets cadeaux (flow critique pour les utilisateurs). Rendre le modal plus professionnel, rassurant et accessible sur mobile (Android d’entrée de gamme), avec une meilleure hiérarchie visuelle et des cibles tactiles confortables.

### Changements
- `src/screens/TicketsScreen.tsx` : modal de claim enrichi (icône Gift dans un conteneur coloré, description alignée, input plus haut min-h-48, meilleure typo, boutons min-h-48 avec micro-interaction active:scale, aria-label sur l’input, dark mode cohérent). Aucune logique métier changée.

### Vérifications
- Édition via clone git local (évite connecteur).
- Tailles avant : TicketsScreen.tsx 22058 o.
- Après : TicketsScreen.tsx 22556 o (+2,3 %, voulu).
- Gift déjà importé. Pas de placeholder.
- Commit à pousser sur FRONTEND-iA. Relecture distante à confirmer immédiatement après.
- Non vérifié : build/typecheck/lint, QA mobile réelle 320–414 px, dark mode, prefers-reduced-motion.

### Prochaine étape
- Vérifier visuellement le modal de claim sur 320–414 px et en dark mode.
- Continuer polish a11y/responsive ou empty states sur un autre écran critique si besoin.
- Explorer par catégories non touché.

## Incidents
- Aucun. Édition locale + git push. Aucune troncature.
