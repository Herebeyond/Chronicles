# Chronicles Remediation Specification

Companion audit: [Project Audit Findings](PROJECT_AUDIT_FINDINGS.md)

This document defines the expected behavior and acceptance criteria for addressing the audit. Completed work is marked explicitly; unmarked sections remain specifications. Prioritize security and broken core workflows before visual cleanup.

## P0 - Security and Deployment

### Safe beings search output

Render user-supplied search text as escaped text. Preserve the intentional bold styling around the value without marking the untrusted value as HTML. Keep trusted translation markup separate from the query value.

Acceptance criteria:
- A query containing HTML tags, quotes, and script-like text is displayed literally and creates no DOM element or executable event handler.
- Normal search and the translated bold emphasis continue to work in French and English.

### Restrict Ideas to admins and define proposal traceability

Require `ROLE_ADMIN` for every Ideas route and endpoint, including listing, export, reads, create/edit/delete/duplicate, import, quick-add, and category management. Add CSRF validation to every state-changing form and AJAX request. Return appropriate 403/CSRF errors rather than success-shaped JSON for rejected requests. Add request-size and rate limits to bulk/quick-add endpoints as appropriate.

For the future traceability workflow, record Idea creator, final editor, and timestamps. An admin may finally edit or remove only their own Ideas. Other admins may submit proposed additions/revisions; proposals must not change canonical content until the original creator approves them. Record proposal author, content, submission time, decision, and decision-maker. Decide pending-proposal visibility (creator only or all admins) and how to handle unavailable creators before implementation. Do not expand access beyond admins.

Acceptance criteria:
- Anonymous and non-admin users cannot access any Ideas route or data.
- Authorized writes require valid CSRF tokens and pass validation.
- Invalid or cross-site writes do not alter database records.
- Tests cover each mutation route, not only the page GET.
- Future proposals are auditable and cannot alter canonical Ideas before creator approval.

### Keep character management explicitly deferred

Character CRUD is work in progress and not a current priority. Until scheduled, make `/admin/characters` clearly identify itself as unfinished and remove or disable controls that appear to persist changes but only show alerts. When implementation is prioritized, replace the placeholder with server-backed CRUD using validated Symfony forms and CSRF protection; retain public read-only character routes.

Acceptance criteria:
- The current placeholder is clearly marked WIP and has no misleading nonfunctional actions.
- When CRUD is scheduled, an authorized administrator can create, view, edit, and delete characters with validated Species/Race relationships.
- When CRUD is scheduled, invalid data produces visible field errors and delete requires POST and CSRF validation.

### Make the documented production stack secure and reachable

Align Caddy listeners and automatic TLS behavior with the production guide and Compose port mappings. Ensure the configured `SERVER_NAME` is used for production HTTPS, and ensure HTTP redirects or otherwise behaves intentionally. Keep local development HTTP/HTTPS behavior explicitly documented.

Remove the MySQL host port from the common/production Compose configuration. If host access is required for development, expose it only from the development override and bind to loopback. Remove committed password fallbacks for production; require secrets through environment/secrets configuration and fail fast when missing. Never log secret values.

Acceptance criteria:
- A clean production Compose deployment serves the configured HTTPS domain successfully and returns a valid certificate; the advertised HTTPS port is listening.
- Production configuration does not publish MySQL or phpMyAdmin to the public host network.
- Production cannot start with placeholder/default database credentials.
- Development remains usable with documented local ports and no accidental 5432 mapping.
- A Compose configuration check is part of the deployment verification.

### Constrain locale redirects

Accept only same-origin local paths for the locale redirect, reject protocol-relative URLs and absolute external URLs, and fall back to the homepage when invalid. Preserve the requested locale in session.

Acceptance criteria:
- Locale switching returns to the current local page.
- `https://attacker.example`, `//attacker.example`, and malformed redirect values never become the response `Location`.
- Unsupported locales remain rejected by route requirements.

## P1 - Correctness and User Access

### Correct aggregate statistics

Calculate counts independently or count distinct entity identifiers so the species/race/character joins cannot multiply totals. Use the corrected result consistently on homepage and admin dashboard.

Acceptance criteria:
- Homepage species count equals `COUNT(species.id)` for any number of races/characters.
- Race and character counts match their table counts under multiple related records.
- Add a regression test with a species containing multiple races and multiple characters.

### Make character filters composable

Apply name search and species filter together when both are selected. Preserve current behavior for either filter alone and provide a clear reset action.

Acceptance criteria:
- Querying a name plus a species returns only matching characters belonging to that species.
- A name match in a different species is excluded.
- Search and filter state remain visible after submit and pagination.

### Replace Beings with a multi-facet Bestiary

Replace the vague Beings concept with a Bestiary organized by overlapping facets: Fauna, Flora, Lithota, and Divinities. An entry may belong to several facets at once; for example, an Ent can be both Fauna and Flora. Decide how facets relate to existing Species and Race records before selecting a migration model. Do not implement facets as mutually exclusive values.

Acceptance criteria:
- Users can browse/filter by each facet; entries appear in every assigned facet.
- Admins can assign and remove multiple facets per entry.
- The Navigation search provider, page cards, labels, translations, and internal links use Bestiary terminology consistently.
- Existing Species/Race data and detail links remain reachable; if the URL changes, `/beings` redirects compatibly.
- Decide and document whether selecting multiple facets matches any selected facet or all selected facets.

### Complete account onboarding

Assign the persisted `ROLE_USER` role automatically to each new registration using the Role entity association/repository. Do not rely on `User::setRoles()`, which currently does not assign roles. Keep admin permissions separately protected and ensure new accounts can reach their profile.

Acceptance criteria:
- A newly registered account has `ROLE_USER`, can log in, and can reach its profile.
- A newly registered account cannot access admin actions.
- Role assignment is consistent across registration, entity relationships, profile, and security configuration.

### Align feature status with actual routes

Update the homepage Ideas card to link to `/ideas/` and present it as available. Remove or clearly mark genuinely unavailable sections (such as Dimensions) without presenting them as usable links. Ensure summary counts are from corrected aggregates.

Acceptance criteria:
- Every card marked available reaches a working page.
- No implemented feature is described as "in preparation" in one prominent entry point while linked as active in another.

### Consolidate species/race administration

Investigate the purpose and actual usage of `/admin/species` before changing it. Preserve the route until its inbound links and use are understood. If confirmed obsolete, migrate internal links and redirect it to the chosen canonical manager instead of abruptly breaking it. Do not retain a reachable page with placeholder data/actions.

Acceptance criteria:
- Admin dashboard, empty states, and detail-page actions point to the canonical manager.
- No reachable admin page displays hardcoded zero statistics or TODO loading states for real data.
- Existing supported URLs either work or redirect with no loss of context.

### Complete French/English map localization

Status: completed for public map pages in November 2026. Shared selectors/tooltips and detail-page controls use both catalogs; names/descriptions/types remain content.

Move all fixed map-detail interface text into the translation catalogs. Keep map names, descriptions, and type names as data/content. Check both `/map` and `/map/{id}` with each locale.

Acceptance criteria:
- The language switcher changes all fixed interface labels on both map routes.
- No hardcoded French instructional/control labels remain in the English map view, and vice versa.

## P2 - Consistency and Maintenance

### Externalize scripts and centralize styles

Status: partially completed in November 2026 for map viewing, map management navigation, editor configuration, and shared tooltips. Base navigation and other feature scripts still contain inline behavior; CSP tightening remains deferred until that behavior is externalized.

Move inline behavior to feature files under `public/js/` and reusable/page styling to the appropriate CSS files. Retain only necessary dynamic style values (for map coordinates or user-selected colors) with validation. After inline scripts/styles are removed, tighten CSP by removing `'unsafe-inline'` where feasible or use nonces for any unavoidable inline code.

Acceptance criteria:
- No inline `<script>` blocks remain in Twig templates.
- Static presentation rules are not duplicated as long inline style attributes.
- Navigation, forms, map editor, timeline, and modal behavior work with the resulting CSP.

### Fix desktop overflow and shared-header density

Status: shared masthead density/sticky behavior and map workspace responsiveness implemented in November 2026. Global non-homepage margins are now CSS-based. The full representative-page overflow acceptance matrix remains a separate check.

Adjust the shared header and page containers so typical desktop widths do not create a horizontal scrollbar. Retain responsive layouts and ensure controls remain reachable at mobile widths.

Acceptance criteria:
- At 375 px, 768 px, 1083 px, and 1440 px, `documentElement.scrollWidth` does not exceed the viewport width on representative homepage, beings, ideas, and character pages.
- Header text and controls remain legible and do not overlap.
- The masthead stays visible on scroll; an impersonation banner, when present, remains grouped with it.

### Restore map interactions and simplify map administration

Status: implemented in November 2026 without schema changes.

Acceptance criteria:
- Selecting a public layer navigates to its server-rendered `/map/{id}` page and changes its image, points, title, and shareable URL together. Browser back/forward restores the corresponding selection.
- Public points render without duplicate initialization or types/points API fetches. Existing API endpoints remain available.
- Long point tooltips wrap and remain inside the viewport below the masthead, outside clipping map/panel ancestors. Hover, focus, scrolling, and Escape work.
- Map management uses dark readable panels; non-clickable cards and their contained buttons do not shift on hover.
- Actions distinguish point placement from image/settings editing.
- Desktop point editing uses compact controls left and the map right; tablet/mobile stack without horizontal overflow. Preserve the image aspect ratio so point coordinates match image content.
- The editor back action shares the heading row; layer selection appears below its label in the controls column. Keep the map directly below the heading/zoom toolbar.
- The editor viewport has a bounded, vertically resizable height. Support 50%-400% zoom through buttons, wheel and keyboard, plus pointer panning outside Add mode. Fit/reset shows the entire image; image and persisted/new points share a transformed stage, with markers clipped outside the viewport.
- Existing points initialize before interaction, including when scripts load after DOM readiness. Add/move coordinates remain image-relative under zoom/pan. Point dragging supports mouse/touch; zoom and viewport resizing alone must not mark data unsaved.
- Version editor CSS/JS with the stable Symfony `map_editor` asset package and bump that version on changes; do not use per-request timestamps.
- Remove the duplicate type list, keep a toolbar link opening the management Types section, and replace floating help with native expandable instructions.
- Verify map navigation/history, tooltip positioning, persisted-point initialization, zoom/pan bounds and transformed point coordinates with `node --test tests\map-ui.test.cjs`, plus browser geometry checks. Admin presentation may be verified using isolated read-only Twig fixtures; do not mutate live map data for visual tests.

### Update project documentation and version sources

Align README and `.env.example` version statements with Composer constraints and supported Docker image. Update the feature list, routes, and setup notes to reflect the current pages, container responsibilities, local ports, and production differences. Remove obsolete setup snippets rather than leaving contradictory versions.

Acceptance criteria:
- One authoritative Symfony/PHP version statement matches `composer.json`, Dockerfile, and the tested runtime.
- The README accurately distinguishes the development override from production Compose.
- Feature descriptions match reachable routes and actual implementation status.

### Establish automated regression coverage

Status: focused map JavaScript tests now run with Node's built-in runner without dependencies. Symfony/PHP regression infrastructure and the security/correctness scenarios below remain pending.

Add a Symfony-compatible test setup if none exists. Prioritize tests for the P0/P1 acceptance criteria above, authorization and CSRF, route status/access, aggregate counts, filter combinations, and safe redirect behavior.

Acceptance criteria:
- A documented test command runs in CI and locally.
- New security and correctness behavior has regression tests; no test depends on mutating the developer's live database.
- Build and test failures are distinct and visible in CI.

## Delivery Order and Data Safety

1. Fix reflected XSS, Ideas write access/CSRF, locale redirects, and production network/secret/TLS configuration.
2. Assign `ROLE_USER` at registration; fix aggregate counts and combined filters.
3. Design the Bestiary multi-facet data model and migration before replacing the Beings route/navigation.
4. Investigate `/admin/species` usage; do not remove it before the compatibility decision. Keep character CRUD deferred.
5. Correct feature labels/localization, then address responsive and CSS/JavaScript cleanup.
6. Update documentation and complete regression coverage alongside the fixes rather than at the very end.

Any implementation that changes the database schema must follow the repository backup procedure in [backup instructions](../.github/copilot-instructions.md) before migrations. This specification itself makes no database or application changes.