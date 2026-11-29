# AI_WORKLOG

## Агент та інструменти
- Агент: Claude Code
- Стек: Playwright + TypeScript, GitHub Actions

## Інструкції для агента
Повні інструкції: [CLAUDE.md](./CLAUDE.md).

## Ключові промпти
### 1. Каркас проєкту
Read CLAUDE.md fully. Task: project scaffolding only, no real test scenarios yet.
1. Check `node -v` (must be >= 20).
2. Initialize package.json. Install as devDependencies: @playwright/test, typescript, @types/node.
3. Create tsconfig.json (strict), playwright.config.ts, src/config.ts, and .gitignore
   (node_modules, test-results, playwright-report, blob-report, playwright/.auth, .env)
   exactly as described in CLAUDE.md.
4. Add npm scripts: test, test:ui, test:api, typecheck, report.
5. Add one smoke test per project:
   - ui: open the login page, assert the login button is visible
   - api: GET /ping returns the expected status
6. Verify every row of the "Known API behaviors" table in CLAUDE.md with real requests
   to restful-booker. Report the actual status codes and response bodies.
   Do not edit CLAUDE.md, just report.
7. Run typecheck and both projects, show the real output.

First show me your plan and wait for confirmation.
### 2. CI
Create .github/workflows/tests.yml following the CI rules in CLAUDE.md.
Requirements:
- runs on push and pull_request
- Node 22 with npm cache
- installs only Chromium with system deps
- runs all Playwright projects
- uploads playwright-report as an artifact even when tests fail
Do not push.
### 3. UI-тести
3.1
Read CLAUDE.md again. Task: UI foundation + login tests.

1. Open and inspect https://www.saucedemo.com.
   Verify every data-test value before using it. Do not guess.
2. Create Page Objects: LoginPage, InventoryPage (only what login tests need for now).
3. Authentication for non-login tests: create a setup project that logs in as
   standard_user once and saves storageState. The `ui` project depends on it.
   Login tests themselves must start from a clean state (no storageState).
   Explain in 2-3 lines why you chose this approach.
4. Tests in tests/ui/login.spec.ts:
   - positive: standard_user logs in, lands on /inventory.html, "Products" title visible
   - negative (parameterized, one test per case): locked_out_user, empty username,
     empty password, wrong password.
     Assert the FULL exact error text. Read the real texts from the live site first.
5. Run: npx tsc --noEmit and npx playwright test --project=ui. Show real output.

Show the plan first and wait for my confirmation.

3.2
Task: catalog and sorting tests (tests/ui/catalog.spec.ts). Use storageState.

1. Catalog test:
   - inventory shows 6 items; each has a non-empty name, a price matching $X.XX,
     and an "Add to cart" button
   - open one product: name and price on the details page match the list
2. Sorting test, parameterized over all 4 options (A-Z, Z-A, price low-high, price high-low):
   - read the FULL list of names or prices after sorting
   - prices must be parsed to numbers before comparison
   - compare against a copy of the list sorted in the test itself
   - do NOT compare only the first item, do NOT hardcode the expected order
3. Extend InventoryPage only with what is needed. Add a ProductPage if required.
4. Run typecheck and the ui project. Show real output.

Show the plan first.

3.3
Task: cart and checkout tests (tests/ui/cart.spec.ts, tests/ui/checkout.spec.ts).

1. Cart test:
   - add 2 specific products from inventory → badge shows 2
   - cart page lists exactly these 2 products with correct names and prices
   - remove one → badge shows 1, removed product is gone
2. Checkout end-to-end test (use test.step for each stage):
   - add 2 products, go to cart, checkout, fill first name / last name / postal code
   - overview: listed items match; "Item total" equals the sum of item prices;
     "Total" equals Item total + Tax (read Tax from the page, do not hardcode a rate)
   - finish → confirmation header visible, cart badge is gone
   - money comparison: parse to numbers and compare in cents (integers), not floats
3. Create CartPage and CheckoutPage(s) as needed.
4. Run typecheck and the ui project. Show real output.

If you notice behavior that looks like a product bug, do not change assertions.
Report it to me with steps, expected and actual result.

Show the plan first.
### 4. API-тести

4.0
Update CLAUDE.md, section "API test rules": add a "Source of truth" rule:
1. If behavior is described in /apidoc, assert the documented behavior.
2. If /apidoc says nothing, assert standard HTTP semantics (RFC 9110).
3. If the doc itself contradicts HTTP semantics (e.g. DELETE returns 201),
   assert the documented behavior and report the contradiction to me as a
   low-severity bug candidate. No test.fail() in this case.
Also update the "Known API behaviors" table with the real values you verified
earlier. Show the diff. Do not commit.

4.1
Read CLAUDE.md again, especially "API test rules" and "Source of truth".
Task: API foundation + happy flow test.

1. Read https://restful-booker.herokuapp.com/apidoc for: POST /auth, POST /booking,
   GET /booking/:id, PUT /booking/:id, PATCH /booking/:id, DELETE /booking/:id.
   Verify request/response shapes with real requests before writing types.
2. src/api/types.ts: interfaces for Booking, BookingDates, CreateBookingResponse,
   AuthResponse. Dates are strings in YYYY-MM-DD format.
3. src/api/BookingClient.ts: thin wrapper over APIRequestContext, one method per
   endpoint, returns APIResponse. Token passed as Cookie: token=<token>.
   No assertions inside the client.
4. src/data/booking.ts: factory that returns a valid booking with a unique
   firstname (timestamp or random suffix). Allow overrides.
5. tests/api/booking.spec.ts: ONE test, each stage in test.step:
   - auth → token is a non-empty string
   - create → status, bookingid is a number, returned booking equals the payload
   - get → booking equals the payload
   - put (full update) → returned booking equals the new payload; GET confirms it
   - patch (firstname + totalprice only) → only these fields changed; GET confirms it
   - delete → status per "Source of truth" rule
   - get after delete → 404
   Check status AND body at every step.
6. No new dependencies (no zod, no ajv). Typed interfaces + toEqual are enough.
7. Run typecheck and the api project. Show real output.

Show the plan first and wait for my confirmation.

### 5. Негативні кейси

5.1
Task: remaining negative/boundary UI tests.

1. tests/ui/checkout.spec.ts — form validation, parameterized:
   empty first name, empty last name, empty postal code.
   Assert the FULL exact error text from the live site, and that the user stays
   on the same step.
2. tests/ui/access.spec.ts — without storageState, open /inventory.html directly:
   expect redirect to the login page and the exact error message shown there.
3. Run typecheck and the ui project. Show real output.

Additionally, check these candidates manually and only REPORT results to me
(do not write tests that assert buggy behavior, do not edit README):
- can the user complete checkout with an empty cart?
- does the checkout form accept whitespace-only values?

Show the plan first.

5.2
Task: negative API tests (tests/api/booking.negative.spec.ts).

1. POST /auth with wrong credentials. Expected by HTTP semantics: 401.
2. PUT and DELETE on an existing booking, parameterized over:
   no token, invalid token. Expected: 403 (check /apidoc).
   Also verify via GET that the booking was NOT changed / NOT deleted.
   Each test creates its own booking and deletes it in cleanup
   (try/finally or afterEach with a valid token), even if the test fails.
3. POST /booking with an invalid body (e.g. missing required "firstname" and
   "bookingdates"). Expected by HTTP semantics: 400.

For every case where the real API differs from the expected result:
- stop and report it to me: request, expected, actual (status + body)
- do NOT change the expected value
- after my confirmation, mark the test with test.fail() and a bug annotation
  as described in CLAUDE.md

Run typecheck and the api project. Show real output.
Show the plan first.
## Де агент помилився
### 1. 
- **Що сталося: Підмітив версію Node 20 для GH Actions**
- **Як помітив: В репорті Claude помітив версію, яку він вирішив використовувати**
- **Що виправив: Змінив на Node 22 версію, яка є актуальною для GH Actions**

### 2. 
- **Що сталося: CLAUDE.md суперечить сам собі, в тесті закоментував "bug report only" в одному тесті мій степ, хоча в правилах стоїть використання test.fail()**
- **Як помітив: Мануально роблячи код ревью**
- **Що виправив: Додав test.fail()**

### 3. 
- **Що сталося: Claude помістив price.ts з допоміжною функцією в папку pages**
- **Як помітив: Мануальне ревью**
- **Що виправив: Перемістив price.ts до папки utils**

### 4. 
- **Що сталося: Оверінжиніринг в тестах сортування, агент написав лишні тест кейси за межами вказаних правил**
- **Як помітив: Тестовий прогон ui тестів та аналіз репорту**
- **Що виправив: Видалив лишні тести з урахуванням бізнес приоритетів**


