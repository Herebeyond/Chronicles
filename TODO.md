# Chronicles TODO

## Completed
- [x] Reworked `.github/copilot-instructions.md`
- [x] Created and separated `docs/DATABASE_SCHEMA.md`
- [x] Created `public/js/navigation.js`
- [x] Created `public/js/password-utils.js`
- [x] Removed iframe-based edit modal flow from beings/species management (2026-04-25)
- [x] Added Navigation page (`/hub`) with base provider-based search architecture
- [x] Added fixed-text translation infrastructure and FR/EN locale switcher in header

---

## Priority 1 - Fix Soon

### Security (Critical)
- [x] Set a strong `APP_SECRET` in `.env`
- [x] Replace default Mercure JWT secret in `.env` and `compose.yaml`
- [x] Remove hardcoded DB password from `scripts/backup.ps1` and use env vars
- [x] Add login rate limiting / brute-force protection in `security.yaml`
- [x] Add missing security headers (CSP, X-Frame-Options, etc.)
- [x] Enforce `isActive` account checks during login
- [ ] Assign the persisted `ROLE_USER` role automatically to new registrations through the Role association (not the compatibility no-op `setRoles()`)
- [ ] Restrict all Ideas routes and data, including list/export and every mutation, to `ROLE_ADMIN`
- [ ] Add CSRF validation to custom Ideas writes: delete, duplicate, quick-add, bulk import, and category add/delete

### Bestiary / Characters UX Rework
- [ ] Replace the vague Beings page and user-facing labels with Bestiary terminology
- [ ] Rework Bestiary and Characters pages together (shared structure, shared UX issues)
- [ ] Define overlapping Bestiary facets: Fauna, Flora, Lithota, Divinities; one entry may have multiple facets (e.g. an Ent is Fauna and Flora)
- [ ] Decide whether facets belong to Species, Races, or a new Bestiary entry model before designing database changes
- [ ] Decide whether selecting multiple facets matches any selected facet or all selected facets
- [ ] Add multi-facet assignment and filtering to public Bestiary browsing and admin management
- [ ] Preserve existing Species/Race records and detail links; redirect `/beings` compatibly if the canonical URL changes
- [ ] Update translations, navigation cards, links, and search-provider labels to Bestiary terminology
- [ ] Remove redundant `Voir les details` button (card click already opens details)
- [ ] Improve race count label grammar (`race` vs `races`)
- [ ] Reduce Beings page visual clutter and improve scan flow
- [ ] Align Characters page visual hierarchy with Beings rework
- [ ] Audit other public pages for similar clutter issues

### Species / Races Display Rework
- [ ] Redesign species detail page race blocks (cleaner grouping, spacing, borders)
- [ ] Remove character-count display from race cards in species page
- [ ] Improve overall eye-path and information hierarchy on species pages
- [ ] Add species image full-view behavior (lightbox/modal like map place gallery)
- [ ] If full-screen is too heavy, at least provide very large preview mode

### Modal / Layering Fixes
- [ ] Fix `Gerer les especes` popup being overlapped by header
- [ ] Review global modal z-index/layering consistency across project

---

## Priority 2 - Navigation System Expansion

### Navigation Page (Hub) Scope Expansion
- [ ] Add all existing pages as direct clickable entries on Navigation page
- [ ] Ensure Navigation search supports all pages listed there
- [ ] Add future Navigation pages for Items and Materials
- [ ] Define hierarchy for Items search (example: groups -> types -> items)
- [ ] Define hierarchy for Materials search (example: groups -> types -> materials)

### Provider Integrations
- [ ] Add Ideas provider (title-only first)
- [ ] Add World Events provider (title-only first)
- [ ] Add Maps provider with dedicated strategy (maps are structurally different)
- [ ] Define map indexing scope: map names, place names, place types, optional layers
- [ ] Define map ranking/priority rules compatible with other entities

### Generalized Search Architecture
- [ ] Keep provider-based approach as mandatory extension pattern
- [ ] Add per-page local search mode (page searches only its own hierarchy)
- [ ] Add cross-page global mode (Navigation searches selected pages)
- [ ] Add configurable page rank model based on access hierarchy
- [ ] Ignore header shortcuts in page-rank calculations
- [ ] Add configurable per-type weights (example: group > item)
- [ ] Add configurable depth visuals (indentation + palette)
- [ ] Add aliases/synonyms for page redirect queries (`being`, `chars`, etc.)
- [ ] Add locale-aware normalization (accents/plurals)
- [ ] Add caching for suggestion nodes to reduce DB reads

### Localization Follow-up
- [ ] Define and implement a strategy to translate flexible texts stored in database fields (user/admin-entered content)

### Search Quality Improvements
- [ ] Improve typo tolerance / near-match scoring
- [ ] Add exact-order phrase bonuses
- [ ] Add optional transliteration-aware matching
- [ ] Add fallback behavior when no results are found
- [ ] Add optional category filtering in suggestions

### Navigation UI/UX
- [ ] Add keyboard shortcut to focus search (`/`)
- [ ] Add arrow/Enter usage hint under search field
- [ ] Add grouped suggestion headers when multiple types are mixed
- [ ] Add a display strategy for multiple cultures/clans in Navigation suggestions/cards
- [ ] Improve mobile/compact suggestion display
- [ ] Add loading/skeleton state during search requests

### Validation
- [ ] Add unit tests for scoring/token-order logic
- [ ] Add integration tests for `/hub/suggestions`
- [ ] Add functional tests for page-type redirect
- [ ] Benchmark large dataset behavior

---

## Priority 3 - Admin UX Simplification
- [ ] Review admin IA (too many pages and unclear flow)
- [ ] Identify root cause: page count vs grouping vs naming vs navigation
- [ ] Simplify species/races admin experience for readability at a glance
- [ ] Propose and implement clearer admin section organization
- [ ] Add audit logging for sensitive admin actions

---

## Priority 4 - JavaScript Migration Cleanup

### Remaining Inline Scripts to Extract
- [ ] `templates/ideas/index.html.twig` -> `public/js/ideas-management.js`
- [ ] `templates/beings/index.html.twig` -> `public/js/beings-display.js`
- [ ] `templates/admin/species_management/index.html.twig` -> `public/js/species-management.js`
- [ ] `templates/admin/world_events/index.html.twig` -> `public/js/world-events-inline-edit.js`
- [ ] `templates/admin/species.html.twig` -> `public/js/admin-species.js`

### Placeholder Script Removals
- [ ] Remove TODO `alert()` placeholders from `templates/admin/dashboard.html.twig`
- [ ] Remove TODO `alert()` placeholders from `templates/characters/display.html.twig`
- [ ] Remove TODO `alert()` placeholders from `templates/characters/show.html.twig`

### Review Items
- [ ] Verify whether `templates/admin/characters.html.twig` still needs modal logic
- [ ] Keep character CRUD identified as WIP and low priority; remove or disable placeholder controls that imply persistence
- [ ] Decide whether beings display smooth-scroll script should stay or be removed

### Template Wiring After Migration
- [ ] Ensure `templates/base.html.twig` includes `public/js/navigation.js`
- [ ] Ensure `templates/registration/register.html.twig` includes `public/js/password-utils.js`
- [ ] Wire new JS files per migrated template

---

## Priority 5 - Infrastructure / Reliability

### Backups
- [ ] Create differential backup behavior:
  - [ ] only write new backup if different from previous backup
  - [ ] split checks for DB and images independently
  - [ ] if images are unchanged but DB changed, create DB backup only
- [ ] Add backup integrity checks
- [ ] Add backup restore script
- [ ] Evaluate offsite backup strategy (S3/Azure/etc.)

### Deployment / CI
- [ ] Add GitHub Actions CI/CD workflow
- [ ] Add automated tests in CI
- [ ] Create `.env.prod` template with safe placeholders
- [ ] Document production deployment workflow
- [ ] Add health-check endpoint for monitoring

### Runtime / Platform
- [ ] Add ngrok setup/documentation
- [ ] Decide if MySQL port `3307` should remain exposed in production
- [ ] Resolve phpMyAdmin docs/config mismatch (documented but not configured)
- [ ] Investigate the purpose and actual usage of `/admin/species` before redirecting/removing it; preserve compatibility until its remaining links and need are understood

---

## Priority 6 - Feature Backlog

### Auth / Accounts
- [ ] Add 2FA support
- [ ] Add OAuth login providers
- [ ] Add password reset by email
- [ ] Add email verification
- [ ] Add account lockout after failed attempts
- [ ] Add active sessions view for users

### Data / Performance
- [ ] Add DB indexes for frequent search/filter paths
- [ ] Evaluate Redis/Memcached for sessions/cache
- [ ] Add pagination where still missing
- [ ] Evaluate soft-delete strategy

### Product Features
- [ ] Character relationship mapping (family/alliance/rivalry)
- [ ] Interactive map links for characters/events
- [ ] Character lifetime overlays on world-events timeline
- [ ] Add Idea traceability: creator, final editor, timestamps, and version history
- [ ] Add admin-only proposed Idea additions/revisions; proposals cannot change canon before approval by the original creator
- [ ] Decide whether pending Idea proposals are visible only to the original creator or to all admins
- [ ] Decide how to resolve proposals if the original creator is unavailable or their account is removed/deactivated
- [ ] Define the Idea ownership transfer policy before enabling admins to edit/remove only their own Ideas
- [ ] Add general entity version history/changelog
- [ ] Character sheet PDF export
- [ ] JSON import/export
- [ ] Cross-entity tagging/labels
- [ ] Global search across all entities
- [ ] Notes/comments attached to entities
- [ ] Collaborative editing with attribution

---

## Maintenance / Quick Cleanup
- [ ] Review project files and update `.gitignore` where needed
- [ ] Fix world-events `edit event dates` workflow
- [ ] Rework timeline zoom behavior for world events
- [ ] Remove debug `console.log` left in templates
- [ ] Replace remaining user-facing `alert()` calls with proper notifications
- [ ] Harden file upload validation with content-based checks (magic bytes)
- [ ] Add explicit session cookie security config in `framework.yaml`
