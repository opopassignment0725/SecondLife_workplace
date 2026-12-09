# Address hierarchy release — SecondLife

Scope: shared registration, Profile address form and Start Selling dispatch address.

- Postcode search strictly intersects state, district and selected town, even during partial numeric typing. It never widens automatically to a different town.
- Region-reset control explicitly starts an unrestricted reverse search; shared postal codes offer distinct locality and postal-town reference choices rather than silently choosing one.
- Unknown or inconsistent reference combinations are visible. A user may deliberately confirm a genuine unlisted address; explicit known district conflicts retain the existing validation policy.
- Source-attested locality examples (Lukut, Linggi, Pasir Panjang, Chuah, Siliau, Teluk Kemang) are separate from raw MCMC postal town references. These examples do not establish complete postcode boundaries.
- The overlay dropdown prevents focus-driven layout changes from stealing clicks, and keyboard navigation works.
- Indexes by state, town and postcode retain the earlier performance improvement.
- No backend changes, database migration, environment changes or Git upload. The previous API performance optimization remains intact.

## Data and verification limits

Original MCMC data: https://data.gov.my/data-catalogue/poskod ; 2,931 raw records covering 16 states/federal territories. Source-attested localities are additional selectable rows. District suggestions are derived from the existing MyGeoName / GeoNames / DOSM evidence; they are not guaranteed administrative boundaries. Last user's actual coverage output: 2,162 unique suggestions/references, 110 ambiguous, 450 N/A, 209 unresolved. Reconstructed test copy: 2,158 unique, 114 ambiguous, 450 N/A, 209 unresolved. District-name variants can alter candidate counts; no missing relations were fabricated to improve coverage. Manual address entry remains supported. These limitations prevent describing this as a verified nationwide address directory.

Lukut and Port Dickson police station address references: https://www.rmp.gov.my/content/balai-polis-lukut ; https://www.rmp.gov.my/content/balai-polis-port-dickson . Other Port Dickson examples: https://mppd.gov.my/ms/pelawat/tempat-ibadat/masjid ; https://rmp2u.rmp.gov.my/direktori/direktori-pdrm/negeri-sembilan/port-dickson .

## Regression evidence

41 Node test groups pass on the reconstructed latest source. The nationwide test additionally exercises all 2,937 selectable rows (2,931 postal rows + 6 locality examples), 865 distinct state/district/town scopes, and 9,131 exact, negative and reverse queries in that copy. These are code/data-consistency checks, not independent geospatial validation. The browser regression exercises real rendered production forms and handlers in Chromium, using an about:blank document and a mock API/history because normal sandbox navigation is blocked. Twelve browser scenarios pass, including desktop and 390px mobile viewport, registration payload, manual confirmation, address editing, Start Selling saved/new addresses and keyboard selection. It does not prove the user's shared Supabase environment or live network is correct.

Run Node regression locally: `npm test` (installer does this automatically). Optional browser regression: install Playwright and its Chromium or set `SECONDLIFE_CHROMIUM` to a compatible executable; run `python tests/address-browser-regression.py` from frontend/web. It never submits to the real backend. The installer automatically backs up changed files and the existing dist directory, performs syntax checks, Node regression, coverage and hosted build, and restores the original files if any check fails. It supports the indexed pre-locality version and the prior validated-locality version; it refuses to overwrite unexpected edits.

Pending outside this release: live Supabase address/checkout snapshots, full backend regression result after API performance optimization, source schema documentation synchronization, product self-view/stock and all later transaction and UI tasks. Do not merge to main until the applicable checks are complete.
