# all-right-task

Take-home assignment for an Automation QA position. Playwright + TypeScript tests for the [Sauce Demo](https://www.saucedemo.com) web shop (UI) and the [Restful Booker](https://restful-booker.herokuapp.com/apidoc) API. GitHub Actions runs them on every push and pull request.

- **UI:** 15 tests. 7 cover the core flows (login, catalog, sorting, cart, checkout), 8 are negative or boundary cases.
- **API:** 7 tests. One covers the full booking lifecycle, the rest check health, authentication and authorization.
- **Bugs:** 8 bugs found, described [below](#found-bugs).
- **AI workflow:** rules for the agent are in [CLAUDE.md](CLAUDE.md). Key prompts and the agent's mistakes are in [AI_WORKLOG.md](AI_WORKLOG.md).

## Tech stack

- Node.js 22+, `@playwright/test`, TypeScript in `strict` mode.
- No other dependencies. API tests use Playwright's `request` fixture, not axios or supertest. Response bodies are checked against TypeScript interfaces with `toEqual`, without a schema library.

## Project structure

```
.github/workflows/tests.yml   CI pipeline
src/
  config.ts                   base URLs and credentials (env vars, public demo values by default)
  pages/                      Page Objects for Sauce Demo
  api/                        thin Restful Booker client, request/response types
  fixtures/                   API fixtures: client, token, booking that deletes itself after the test
  data/                       test data: products, booking factory with unique names
  utils/                      price parsing ("$29.99" -> 2999 cents)
tests/
  ui/                         UI specs and auth.setup.ts (logs in once, saves the session)
  api/                        API specs
playwright.config.ts          projects: ui-setup, ui, api
```

## How to run

You need Node.js 22 or newer.

```bash
npm ci
npx playwright install --with-deps chromium

npm test              # all tests
npm run test:ui       # UI only (the login setup runs first)
npm run test:api      # API only
npm run typecheck     # tsc --noEmit
npm run report        # open the last HTML report
```

Every setting has a default that points to the public demo sites, so no `.env` file is needed. To run against other environments, set any of: `UI_BASE_URL`, `UI_USERNAME`, `UI_PASSWORD`, `UI_LOCKED_OUT_USERNAME`, `API_BASE_URL`, `API_USERNAME`, `API_PASSWORD`.

### CI

[.github/workflows/tests.yml](.github/workflows/tests.yml) runs on `push` and `pull_request`. Steps: Node 22 with npm cache → `npm ci` → Chromium install → `npx playwright test`. The HTML report is uploaded as the `playwright-report` artifact, kept for 14 days, and uploaded even when tests fail.

In CI a failed test is retried up to 2 times, and a trace is recorded on the first retry. Locally there are no retries.

### Opening the CI report

1. Open the **Actions** tab of the repository and select a workflow run.
2. At the bottom of the run summary, under **Artifacts**, download `playwright-report` (you need to be signed in to GitHub).
3. Unzip it and open it with Playwright:

   ```bash
   npx playwright show-report path/to/playwright-report
   ```

## What is covered

### UI: Sauce Demo (`standard_user`)

The `ui-setup` project logs in once and saves the session as `storageState`. Only the login tests go through the login form. Locators use `data-test` attributes that were checked on the live site.

Core flows:

| Area | Test | What it checks |
|---|---|---|
| Login | should log in standard user and open the inventory page | redirect to `/inventory.html`, "Products" title |
| Catalog | should display 6 products with name, price and add to cart button | each of the 6 cards has a non-empty name, a `$X.XX` price and an "Add to cart" button |
| Catalog | should show the same name and price on the product details page | name and price on the details page match the list |
| Sorting | should sort products by name from Z to A | the full list matches a copy sorted in the test |
| Sorting | should sort products by price from low to high | the full list, with prices parsed to numbers |
| Cart | should add two products to the cart and remove one | badge count; exact names and prices in the cart; after removal only the other product is left |
| Checkout | should complete checkout with correct order totals | items on the overview; Item total = sum of prices; Total = Item total + Tax (compared in integer cents, Tax read from the page); confirmation message; cart badge is gone |

Negative and boundary cases:

| Area | Cases | What it checks |
|---|---|---|
| Login | locked out user, empty username, wrong password | exact error text, the user stays on the login page |
| Access control | anonymous user opens `/inventory.html` | redirect to the login page with the exact error text |
| Checkout form | empty first name, empty last name, empty postal code | exact error text, the user stays on step one |
| Checkout form | whitespace-only first name | expects the "required" error; marked `test.fail()` because of BUG-001 |

### API: Restful Booker

Each test creates its own booking with a unique name. The `existingBooking` fixture deletes it after the test, even if the test fails. Every check covers both the status code and the response body.

| Area | Test | What it checks |
|---|---|---|
| Happy flow | should create, read, update, patch and delete a booking | one test in 7 steps: auth → create → get → full update (PUT) → partial update (PATCH) → delete → GET returns `404 Not Found`. Each update is confirmed by a separate GET |
| Health | should respond 201 Created on ping | `GET /ping` |
| Auth | should not issue a token for wrong credentials | the response has no `token` |
| Authorization | PUT and DELETE, each without a token and with an invalid token (4 tests) | `403 Forbidden`, and a follow-up GET shows the booking unchanged |

**How expected values are chosen.** If `/apidoc` describes the behavior, the tests assert what it says. If it doesn't, they assert standard HTTP semantics (RFC 9110). `/apidoc` describes only success responses, so all negative cases follow RFC 9110.

Two deviations are accepted on purpose and are not reported as bugs:
- `POST /booking` returns `200`, not `201` with `Location`. `/apidoc` says `200`, and RFC 9110 only says SHOULD.
- A request without a token or with an invalid one gets `403 Forbidden`, not `401 Unauthorized`. What matters for security is that the booking is not changed or deleted, and the tests check that.

## What is intentionally not covered

**UI**
- Other demo users (`problem_user`, `visual_user`, `error_user`, `performance_glitch_user`): outside the assignment's scope.
- Sorting A→Z and price high→low. A→Z is the default order, so its test would pass even if sorting were broken. Z→A covers text sorting, and low→high covers numeric sorting and price parsing. This keeps the core flows at 7 tests.
- Login with an empty password: the same validation as an empty username.
- Checkout with an empty cart. It was reproduced by hand and reported as BUG-002. There is no test because nothing defines the correct behavior: a disabled button, an error message or a redirect.
- Burger menu (logout, reset app state), adding to cart from the product details page, footer and social links: not core flows.
- Firefox, WebKit, mobile viewports, visual regression, accessibility and performance. CI installs Chromium only.

**API**
- BUG-003 to BUG-007 are bug reports only, with no tests. The API suite has no `test.fail()` tests: `test.fail()` counts any failure as expected, including a `503` from the shared public instance. For BUG-003 the security part (no token is issued) is covered by a normal test.
- The `Authorization: Basic` header, which `/apidoc` documents as an alternative to the cookie token. All protected requests use `Cookie: token=<token>`.
- Booking search (`GET /booking` with filters), XML responses, other input validation (date order, field types), load and performance.

**Known limitations**
- Both sites are shared public demo instances. Restful Booker resets its data from time to time and can answer slowly or with `503`. CI retries cover short outages; a retried test shows up as flaky in the report.
- The saved login session (the `session-username` cookie) is valid for 600 seconds. The `ui` project must finish within 10 minutes after `ui-setup`.

## Found bugs

### UI: Sauce Demo

#### BUG-001: Checkout form accepts whitespace-only values

**Severity:** medium. **Test:** [checkout.spec.ts](tests/ui/checkout.spec.ts), `should show error for whitespace-only first name` (marked `test.fail()`).

**Steps**
1. Log in as `standard_user` / `secret_sauce`.
2. Add any product to the cart and open the cart.
3. Click **Checkout**.
4. Enter three spaces in **First Name**, `Doe` in **Last Name** and `12345` in **Postal Code**.
5. Click **Continue**.

**Expected:** the error `Error: First Name is required`, and the user stays on `/checkout-step-one.html`, the same as with an empty field.

**Actual:** no error. The user goes to `/checkout-step-two.html`. The same happens with spaces in Last Name or Postal Code, and with a tab in First Name. With spaces in all three fields, the order goes through to "Thank you for your order!".

#### BUG-002: An order can be placed with an empty cart

**Severity:** medium. **Test:** none, the correct behavior is not defined.

**Steps**
1. Log in as `standard_user` / `secret_sauce`.
2. Open the cart without adding any products.
3. Click **Checkout**.
4. Fill in First Name, Last Name and Postal Code, click **Continue**.
5. On the overview page, click **Finish**.

**Expected:** an empty order can't be placed. The **Checkout** button is disabled, or an error is shown.

**Actual:** **Checkout** is enabled. The overview shows no items, `Item total: $0` and `Total: $0.00`. **Finish** shows "Thank you for your order!". Also, `Item total: $0` is formatted differently from `Tax: $0.00`.

### API: Restful Booker

Base URL: `https://restful-booker.herokuapp.com`. Unless a step says otherwise, every request sends `Content-Type: application/json` and `Accept: application/json`. A valid token comes from `POST /auth` with `{"username":"admin","password":"password123"}` and is sent as `Cookie: token=<token>`.

#### BUG-003: Login with wrong credentials returns 200 OK

**Severity:** low. No token is issued, and a normal test checks that.

**Steps**
1. Send `POST /auth` with the body `{"username":"admin","password":"wrong-password"}`.

**Expected:** `401 Unauthorized`.

**Actual:** `200 OK` with the body `{"reason":"Bad credentials"}`. A client that checks only the status code treats the login as successful.

#### BUG-004: Creating a booking with missing required fields returns 500

**Severity:** medium.

**Steps**
1. Send `POST /booking` without `firstname` and `bookingdates`:
   `{"lastname":"QA-invalid-<unique>","totalprice":150,"depositpaid":true,"additionalneeds":"Breakfast"}`.
2. Send `GET /booking?lastname=QA-invalid-<unique>`.

**Expected:** `400 Bad Request`. The client sent invalid data; this is not a server error.

**Actual:** `500 Internal Server Error`, plain-text body `Internal Server Error`. Step 2 returns `[]`, so no booking is created. An empty body `{}` gives the same `500`.

#### BUG-005: A non-numeric `totalprice` is saved as `null`

**Severity:** medium, invalid data is stored.

**Steps**
1. Send `POST /booking` with a valid body, but with `"totalprice":"abc"`.
2. Send `GET /booking/<bookingid>` with the id from step 1.

**Expected:** `400 Bad Request`. `/apidoc` defines `totalprice` as a required `Number`.

**Actual:** `200 OK`. The booking is created with `"totalprice": null`, and step 2 returns the same `null`.

#### BUG-006: Deleting an already deleted booking returns 405

**Severity:** low.

**Steps**
1. Get a token and create a booking.
2. Send `DELETE /booking/<id>` with the token. Response: `201 Created`.
3. Send `GET /booking/<id>`. Response: `404 Not Found`.
4. Send `DELETE /booking/<id>` again with the same token.

**Expected:** `404 Not Found`, because the booking no longer exists.

**Actual:** `405 Method Not Allowed`, with no `Allow` header. RFC 9110 §15.5.6 requires the `Allow` header in every `405` response.

#### BUG-007: An unsupported `Accept` header returns 418, but the booking is still created

**Severity:** medium. The client sees an error, may retry, and creates duplicate bookings.

**Steps**
1. Send `GET /booking?firstname=<unique name>`. Response: `[]`.
2. Send `POST /booking` with a valid body that uses this `firstname`, with the header `Accept: text/plain`.
3. Send `GET /booking?firstname=<unique name>` again.

**Expected:** either `406 Not Acceptable` with nothing created, or a normal response in the default JSON format. A request without `Accept` should be answered normally, because RFC 9110 treats a missing `Accept` as "any format is acceptable".

**Actual:** `418 I'm a Teapot`, and the response has no `bookingid`. Step 3 still returns `[{"bookingid":N}]`, and `GET /booking/N` returns the full booking from step 2. Without an `Accept` header the result is the same.

#### BUG-008: `/apidoc` documents `201 Created` for DELETE and ping

**Severity:** low, documentation.

**Steps**
1. Send `DELETE /booking/<id>` with a valid token.
2. Send `GET /ping`.

**Expected:** `200 OK` or `204 No Content` for DELETE, and `200 OK` for ping. `201 Created` means that a new resource was created (RFC 9110 §15.3.2), and neither request creates one.

**Actual:** both return `201 Created` with the body `Created`, exactly as `/apidoc` says. The tests assert the documented `201`. The docs and the API should be fixed together.
