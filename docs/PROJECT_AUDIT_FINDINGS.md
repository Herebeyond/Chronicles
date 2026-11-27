# Chronicles Project Audit Findings

Audit date: 2026-10-17

## Project Purpose and Build

Chronicles is a Symfony application for building and browsing a fantasy setting. Its current domain hierarchy is Species -> Races -> Characters. The planned Bestiary will organize entries across overlapping Fauna, Flora, Lithota, and Divinities facets. The application also includes an ideas/lore tracker, a world-events timeline, interactive maps and places, user profiles, and admin tools.

The current stack is Symfony 7.4 (runtime observed: 7.4.13), PHP 8.4 (runtime observed: 8.4.22), Doctrine ORM/DBAL, Twig, MySQL 8, and FrankenPHP with Caddy. Docker Compose runs the PHP web service, MySQL, and a development-only phpMyAdmin service. Templates use French/English translation catalogs and global/page CSS plus browser JavaScript. Main route families are `/beings`, `/characters`, `/ideas/`, `/events`, `/map`, `/hub`, `/profile`, and `/admin`.

Useful build and runtime references: [README](../README.md), [composer.json](../composer.json), [compose.yaml](../compose.yaml), [compose.override.yaml](../compose.override.yaml), [Dockerfile](../Dockerfile), [Caddyfile](../frankenphp/Caddyfile), and [route configuration](../config/routes.yaml).

## Runtime Checks

- PHP, MySQL, and phpMyAdmin containers were running; PHP and MySQL reported healthy.
- HTTP pages `/`, `/beings`, `/map`, and `/ideas/` returned 200.
- HTTPS at `https://localhost:9443` failed with `ERR_CONNECTION_CLOSED`.
- Symfony reported environment `dev`, debug enabled, Symfony 7.4.13, and PHP 8.4.22.
- All 49 Twig templates passed `lint:twig`; Symfony container lint passed; Doctrine mapping and live schema validation passed; Composer metadata validated.
- At the original audit, no `tests/` files or PHPUnit dependency were found. November 2026 adds focused Node built-in tests for map-layer navigation/history and tooltip positioning; PHP regression infrastructure remains pending.
- A read-only database count found 7 species, 4 races, and 0 characters.
- Admin-only workflows were assessed from routes/templates, not exercised through an authenticated browser session.

November 2026 map/header validation:
- Both Node map regression tests pass; all 51 Twig templates and both translation catalogs pass syntax checks.
- Layer changes load distinct images and the expected 2/1/0 points; browser back restores the correct layer.
- Public map tooltips remain within the viewport at 375, 768, 1083, and 1440px; the masthead remains at the top on scroll.
- Read-only rendered editor fixtures have no horizontal overflow at those widths; desktop controls and map are side by side. At 1440px the editor title begins at 139px and the map at approximately 298px.
- Read-only management fixtures confirm dark panel colors, stationary cards, and Types-section selection restored after reload.
- Homepage, beings, characters, and Ideas pages retain sticky-header behavior and have no horizontal overflow at the checked 1083px width. Other widths for those pages remain outside this validation.
- No live database mutations were performed.

## Findings

### P1 - Reflected HTML injection in beings search

The beings result summary inserts the request's `search` value into a translated string and marks the whole result `raw`. The translation intentionally contains a `<strong>` tag, but the placeholder is not escaped separately. A harmless `<em>AUDIT</em>` query was rendered as a real `<em>` node in the result summary. This makes the public search a reflected-XSS sink.

Evidence: [beings index template](../templates/beings/index.html.twig), [French messages](../translations/messages.fr.yaml), [English messages](../translations/messages.en.yaml).

### P1 - Public, unowned Ideas mutations

The confirmed current policy is admin-only access to Ideas, but the controller exposes listing, export, create/edit/delete/duplicate, quick-add, bulk import, and category routes without an authorization check. Anonymous visitors can therefore access and mutate shared Ideas. Standard create/edit Symfony forms use configured form CSRF protection; however, delete/duplicate and custom quick-add, bulk-import, and category mutation handlers do not validate CSRF tokens. There is no author/ownership field or moderation boundary. Future proposals must not expand access beyond admins or change canonical Ideas without approval.

Evidence: [IdeasController](../src/Controller/IdeasController.php), [security configuration](../config/packages/security.yaml), [idea card](../templates/ideas/_idea_card.html.twig).

### P2 - Character administration is a nonfunctional work-in-progress

The admin dashboard links to `/admin/characters`, but that route renders a placeholder template. Its list, search, filters, create, edit, and delete functions are TODOs or alerts; submitting the modal does not persist a character. The public character page is read-only, and no alternative character management controller was found. This is confirmed work in progress and not a current priority; until scheduled, the visible controls should not imply that they work.

Evidence: [AdminController](../src/Controller/AdminController.php), [admin character template](../templates/admin/characters.html.twig), [admin dashboard](../templates/admin/dashboard.html.twig), [public character controller](../src/Controller/CharactersController.php).

### P1 - Production HTTPS configuration does not match deployment instructions

The Caddyfile sets `auto_https off` and defines only a `:80` site. Compose nevertheless publishes container port 443, and [production.md](production.md) promises automatic HTTPS for the configured domain. The live HTTPS endpoint was unreachable. Production deployment therefore does not provide the documented HTTPS service as configured.

Evidence: [Caddyfile](../frankenphp/Caddyfile), [base Compose file](../compose.yaml), [production deployment guide](production.md).

### P1 - Production Compose exposes MySQL with known fallback credentials

The base Compose file publishes MySQL on host port 3307 and supplies committed fallback database and root passwords. The production guide's example does not override those variables, and the production overlay does not remove the database port. A production deployment using the documented command therefore exposes the database externally and can retain known credentials.

Evidence: [compose.yaml](../compose.yaml), [compose.prod.yaml](../compose.prod.yaml), [production deployment guide](production.md).

### P2 - Homepage and admin statistics overcount species

`SpeciesRepository::getStatistics()` counts species after joining both races and characters, so one species with a race is counted more than once. In the current database, the homepage displays 8 species while the actual count and beings list are 7. The same aggregate feeds the admin dashboard; race and character counts can also multiply when characters exist.

Evidence: [SpeciesRepository](../src/Repository/SpeciesRepository.php), [HomeController](../src/Controller/HomeController.php), [admin controller](../src/Controller/AdminController.php). Verified live SQL counts: actual species 7; joined species rows 8.

### P2 - Character search and species filter do not combine

The character page presents a name search and species selector in the same form, but the controller uses `if search ... elseif species`. When both fields are set, the species filter is silently ignored. This contradicts the combined-filter UI.

Evidence: [CharactersController](../src/Controller/CharactersController.php), [characters index template](../templates/characters/index.html.twig), [CharacterRepository](../src/Repository/CharacterRepository.php).

### P2 - Locale endpoint accepts an arbitrary external redirect

The locale switcher passes the current URL as a redirect, but the endpoint accepts any query-string `redirect` and returns it directly as the `Location` header. An attacker can construct a locale URL that redirects a visitor off-site.

Evidence: [LocaleController](../src/Controller/LocaleController.php), [base template](../templates/base.html.twig).

### P2 - Registration does not follow the automatic-user-role policy

The confirmed policy is to assign `ROLE_USER` automatically at registration, but `RegistrationController` currently creates users with no roles. `User::getRoles()` then returns an empty list while profile routes require `ROLE_USER`. The shared header renders a profile link for authenticated users, so new accounts can log in and reach a forbidden page. Registration must attach the persisted `ROLE_USER` through the entity relationship; `User::setRoles()` is a compatibility no-op.

Evidence: [RegistrationController](../src/Controller/RegistrationController.php), [User entity](../src/Entity/User.php), [security configuration](../config/packages/security.yaml), [SecurityController](../src/Controller/SecurityController.php), [base template](../templates/base.html.twig).

### P2 - Homepage says Ideas are not available although they are live

The homepage labels Ideas & Concepts as "in preparation", while the global Navigation menu links to a fully implemented `/ideas/` page with filters, create/import/export actions, and category management. This makes the state of the feature unclear to visitors.

Evidence: [home template](../templates/home/index.html.twig), [ideas template](../templates/ideas/index.html.twig), [base navigation](../templates/base.html.twig).

### P2 - The legacy species admin route duplicates a working page and is unfinished

`/admin/species` renders an older template with hardcoded zero statistics and placeholder loading/actions. `/admin/species-management` is the current species/race management flow and is linked from the admin dashboard. One public character-display prompt still links to the old route. The overlapping pages create inconsistent behavior and styling.

Evidence: [AdminController](../src/Controller/AdminController.php), [legacy species template](../templates/admin/species.html.twig), [current management template](../templates/admin/species_management/index.html.twig), [character display template](../templates/characters/display.html.twig).

### Resolved - P2 - Map detail page is not fully localized

Resolved in November 2026: both public map routes share translated selectors and point tooltips; fixed detail-page labels and the admin editor link use French/English catalog entries. Map names, descriptions, and type names remain user content. Admin modal/notification localization is outside this resolved public-page finding.

Evidence: [map detail template](../templates/map/view.html.twig), [map index template](../templates/map/index.html.twig), [translation catalogs](../translations/).

### P2 - Inline scripts and styles are widespread

At the original audit, seventeen Twig templates contained inline `<script>` blocks; 380 `style="..."` matches occurred across 24 templates (including some legitimate dynamic color/coordinate styles). This conflicts with the repository's external-JavaScript and centralized-CSS rules and contributes to Caddy allowing `'unsafe-inline'` for scripts and styles in its CSP. November 2026 removes inline script blocks from public map pages, map management, and the point editor; editor configuration now uses escaped data attributes. The base template and other features still need cleanup.

Evidence: [base template](../templates/base.html.twig), [Caddyfile](../frankenphp/Caddyfile), and the templates under `templates/`.

### P3 - Desktop layout has horizontal overflow

At the original audit's 1083 px viewport on the beings page, the document width was 1094 px and the header was 200 px tall. November 2026 reduces header density, makes the shared masthead sticky, and replaces static single-column inline margins with CSS. The map workspace has responsive desktop/tablet/mobile layouts. Broader page-content overflow must still be assessed separately from these header corrections.

Evidence: [global stylesheet](../public/css/style.css), [base template](../templates/base.html.twig), [beings index template](../templates/beings/index.html.twig).

### Resolved - P2 - Broken map layer switching and clipped tooltips

The main map selector previously had no change handler; its script also initialized points twice. Public pages now render points server-side and navigate to `/map/{id}` on layer changes, keeping image, points, title, and URL consistent. Browser back/forward restores the selected layer. Shared viewport-positioned tooltips live outside clipping ancestors, wrap long text, and support hover/focus.

Evidence: [map controller](../src/Controller/MapController.php), [shared selector](../templates/map/_selector.html.twig), [shared surface](../templates/map/_surface.html.twig), [map view script](../public/js/map-view.js), [tooltips](../public/js/map-tooltips.js).

### Resolved - P3 - Map administration contrast and excessive editor nesting

Map administration now uses scoped dark surfaces and stationary cards with distinct point-placement and image/settings actions. The editor removes the duplicate type list and redundant nested panel, keeps type management in the toolbar, and places compact controls beside the map on desktop. Tablet/mobile layouts stack responsively. Floating help is removed; native editor help is expandable without JavaScript.

November 25 refinement: the back action shares the heading, layers stack in the left controls, and the right map uses a height-limited, vertically resizable viewport. Image and persisted points zoom/pan together (50%-400%); clipping hides off-frame markers without changing their stored coordinates. Add/move calculations use transformed image coordinates, with pointer-based point dragging. Initialization also handles scripts loaded after DOM readiness. Browser validation reproduced stale editor assets; a stable Symfony `map_editor` asset package version prevents old CSS/JS from being paired with the new template.

Validation uses read-only Twig-rendered admin fixtures with an in-memory test identity, not authenticated admin writes. Mutation endpoint behavior is unchanged and was not exercised against the live database.

Evidence: [map management](../templates/admin/maps/index.html.twig), [point editor](../templates/admin/maps/editor.html.twig), [map CSS](../public/css/map.css), [focused tests](../tests/map-ui.test.cjs).

### P3 - Compose publishes an unused PostgreSQL port from the dev override

The development override adds a bare `5432` port mapping to the MySQL service. Docker published an ephemeral host port to container port 5432, although the service is MySQL and listens on 3306. This is a misleading, unnecessary exposure alongside the intended 3307 mapping.

Evidence: [compose.override.yaml](../compose.override.yaml). Observed mapping: host 55135 -> container 5432.

### P3 - Version and feature documentation is stale

The README and `.env.example` describe Symfony 7.3; `composer.json` requires Symfony 7.4 and the running app is 7.4.13. The homepage's 8-species count is also wrong, and the README's feature summary does not mention the current map, ideas, timeline, or navigation hub. This makes setup and feature expectations less reliable.

Evidence: [README](../README.md), [.env.example](../.env.example), [composer.json](../composer.json), [homepage template](../templates/home/index.html.twig).

## Confirmed Product Direction and Open Questions

- Ideas are admin-only now. Future traceability must record the creator and final editor; admins may finally edit/remove only their own Ideas. Other admins may propose additions or revisions, but canonical content changes only if the original creator approves.
- New registrations should receive `ROLE_USER` automatically.
- Character CRUD is work in progress and not a current priority.
- The purpose and usage of `/admin/species` are unknown. Investigate before removing or redirecting it.
- Still to decide: whether pending proposals are visible only to the original creator or all admins, how proposals are handled if the creator is unavailable, and how Bestiary facets relate to existing Species/Race records.
- Bestiary will replace the vague Beings page. Fauna, Flora, Lithota, and Divinities are overlapping facets; one entry may belong to multiple facets (for example, an Ent may be both Fauna and Flora).