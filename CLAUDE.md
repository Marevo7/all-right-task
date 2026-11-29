# CLAUDE.md

Instructions for the AI agent working in this repository. Read this file fully before every task.

## Project context

This repository is a take-home assignment for an Automation QA position. Time budget: 4 hours.
The reviewer evaluates test quality, project structure, CI, and how the engineer works with an AI agent.
Prefer simple, readable, idiomatic solutions over clever abstractions. No over-engineering.

Scope:
1. **UI tests**: https://www.saucedemo.com, user `standard_user`
   - 5–7 tests for core flows: login, catalog, sorting, cart, checkout
   - 2–3 negative / boundary tests
2. **API tests**: https://restful-booker.herokuapp.com (docs: `/apidoc`)
   - Happy flow: auth → create booking → update → delete → verify it no longer exists
   - 2–3 negative cases
3. **CI**: GitHub Actions, tests run on push, HTML report uploaded as an artifact
4. **AI_WORKLOG.md**: agent instructions, key prompts, agent mistakes
5. **README.md**: how to run, what is covered, what is intentionally not covered, bug reports

## Tech stack

- Node.js 22 LTS (`engines.node: ">=22"` in package.json, `@types/node@^22`)
- `@playwright/test` (latest stable) + TypeScript, `strict: true`
- No other test frameworks, no axios/supertest. Use Playwright's `request` fixture / `APIRequestContext` for API tests.
- No extra dependencies without asking first. Every new package must be justified.

## Repository structure

```
.
├── .github/workflows/tests.yml
├── src/
│   ├── config.ts              # base URLs, credentials (env with public demo defaults)
│   ├── pages/                 # Page Objects for saucedemo
│   ├── api/                   # thin API client for restful-booker
│   ├── fixtures/              # custom Playwright fixtures
│   ├── data/                  # test data builders / factories
│   └── utils/                 # small shared helpers (e.g. price parsing)
├── tests/
│   ├── ui/
│   └── api/
├── playwright.config.ts
├── tsconfig.json
├── CLAUDE.md
├── AI_WORKLOG.md
└── README.md
```

Do not create folders outside this structure without asking.

## Commands

```bash
npm ci
npx playwright install --with-deps chromium
npx playwright test                   # all tests
npx playwright test --project=ui      # UI only
npx playwright test --project=api     # API only
npx playwright show-report
npx tsc --noEmit                      # type check
```

After every code change: run the affected project and `npx tsc --noEmit`. Report the actual result. Never claim tests pass without running them.

## Playwright config rules

- Two projects: `ui` (Chromium, `baseURL: https://www.saucedemo.com`) and `api` (no browser, `baseURL: https://restful-booker.herokuapp.com`).
- `api` project: `extraHTTPHeaders` with `Content-Type: application/json` and `Accept: application/json`.
- `fullyParallel: true`. Tests must be independent and runnable in any order.
- `retries: process.env.CI ? 2 : 0`. No retries locally.
- `reporter`: `[['list'], ['html', { open: 'never' }]]`.
- `trace: 'on-first-retry'`, `screenshot: 'only-on-failure'`.

## UI test rules (saucedemo)

- Use the Page Object pattern. Page Objects expose actions and locators; assertions stay in tests.
- Locators: prefer `getByTestId` with `testIdAttribute: 'data-test'` set in config. Then `getByRole`. Never use CSS classes, XPath, or `nth-child` if a `data-test` attribute exists.
- **Verify selectors against the live site** (Playwright codegen / inspecting the DOM) before using them. Do not guess `data-test` values.
- Use web-first assertions (`await expect(locator).toHaveText(...)`). **Never use `page.waitForTimeout`** or manual sleeps.
- Sorting tests must check the **full list** order, not only the first item. Prices must be parsed to numbers before comparing (`"$9.99"` → `9.99`).
- Tests that do not test login itself must not repeat the UI login flow in every test. Use a setup project with `storageState` or a fixture.
- Credentials: `standard_user` / `secret_sauce` (public demo values). Read them from `src/config.ts`, never hardcode in tests.
- `locked_out_user` may be used for negative login tests. Do not write tests for `problem_user`, `visual_user`, `error_user`, `performance_glitch_user` (out of scope).

## API test rules (restful-booker)

- Wrap endpoints in a thin client in `src/api/`. No business assertions inside the client.
- Auth: `POST /auth` with `{ "username": "admin", "password": "password123" }` returns `{ token }`.
  Protected requests (`PUT`, `PATCH`, `DELETE`) send the token as **`Cookie: token=<token>`**. Not `Authorization: Bearer`.
- Always send `Accept: application/json`. Without it, or with an unsupported value, the API responds `418`.
- Every test creates its own booking with unique data (e.g. timestamp or random suffix). Never reuse or depend on existing bookings: the public instance resets data periodically and is shared with other users.
- Validate status code **and** response body (fields and values), not just `response.ok()`.
- Type request/response bodies with TypeScript interfaces in `src/api/`.

### Source of truth

Pick the expected value for every assertion in this order:

1. If the behavior is described in `/apidoc`, assert the documented behavior.
2. If `/apidoc` says nothing, assert standard HTTP semantics (RFC 9110).
3. If `/apidoc` itself contradicts HTTP semantics (e.g. `DELETE` returns `201`), assert the documented behavior
   and report the contradiction to the user as a **low-severity** bug candidate. No `test.fail()` in this case.

If the real API differs from the value chosen by rule 1 or 2, it is a product bug: follow "Handling found bugs".
`/apidoc` documents success responses only, so every negative case falls under rule 2.

### Known API behaviors

Verified with real requests on 2026-11-29. Re-verify a row before relying on it.

| Case | `/apidoc` | RFC 9110 | Actual | Assert | Rule / classification |
|---|---|---|---|---|---|
| `POST /booking` success | `200` | `201` + `Location` (SHOULD) | `200` | `200` | informational: acceptable (RFC SHOULD), not a bug |
| `DELETE /booking/:id` success | `201 Created` | `200` / `204` | `201`, body `Created` | `201` | 3: low-severity doc contradiction (one report together with `GET /ping`) |
| `GET /ping` | `201 Created` | `200` | `201`, body `Created` | `201` | 3: low-severity doc contradiction (one report together with `DELETE`) |
| `GET /booking/:id` after delete | not documented | `404` | `404`, body `Not Found` | `404` | 2: matches |
| `POST /auth` wrong credentials | not documented | `401` | `200`, `{"reason":"Bad credentials"}` | body has no `token` (normal test); status not tested | 2: confirmed bug (status code only), bug report only |
| `POST /booking` missing required fields | not documented | `400` | `500`, body `Internal Server Error`; no booking created | not tested | 2: confirmed bug, bug report only |
| `PUT` / `DELETE /booking/:id` without token / invalid token | not documented | `401` | `403`, body `Forbidden`; booking unchanged | `403` | accepted deviation |
| `DELETE /booking/:id` already deleted | not documented | `404` | `405`, body `Method Not Allowed`, no `Allow` header | not tested | 2: confirmed bug, bug report only |
| Missing or unsupported `Accept` | `application/json` or `application/xml` | no `Accept`: any type is acceptable; unsupported: `406` or default type | `418`; `POST /booking` still creates the booking | not tested, the client always sends `Accept: application/json` | 2: confirmed bug, bug report only |

## Handling found bugs

- Never weaken an assertion to make a test pass. Never change the expected value to match buggy actual behavior without asking.
- If a test fails because of a real product bug:
  1. Stop and report it to the user with the request/steps, expected and actual result.
  2. After user confirmation, keep the test asserting the **expected** behavior and mark it with `test.fail()` plus an annotation: `test.info().annotations.push({ type: 'bug', description: 'BUG-00X: <short title>' })`.
  3. The user writes the bug report in README.md.
- Never use `test.fail()` on security or authorization assertions: `test.fail()` passes on ANY failure and would hide a real security regression.
  If a bug touches auth, split it: the security property (e.g. no `token` issued for wrong credentials) goes into a normal test,
  and only the non-security part (e.g. the status code) may use `test.fail()`.
- If a test fails for any other reason (selector, timing, data), fix the root cause. Do not add retries, timeouts, or `force: true` to hide it.

## CI rules (GitHub Actions)

- Trigger: `push` and `pull_request`.
- Steps: checkout → setup-node (Node 22) with npm cache → `npm ci` → `npx playwright install --with-deps chromium` → `npx playwright test`.
- Upload `playwright-report/` with `actions/upload-artifact@v7`, `if: always()`, `retention-days: 14`.
- Set `CI=true` (GitHub sets it by default). No secrets are required.

## Code style

- TypeScript strict, no `any`, no `@ts-ignore`.
- `async/await` only, no `.then()` chains.
- Test titles in English, describe behavior: `should show error for locked out user`.
- Use `test.describe` per feature. Use `test.step` for multi-step flows (checkout, API happy path) so the report is readable.
- No commented-out code, no `console.log` left in tests.
- Keep files small. No base classes or generic helpers until there are at least two real usages.

## Workflow rules for the agent

1. Before writing code for a new task, give a short plan (files to create or change, test cases) and wait for confirmation.
2. Work in small steps. One feature per step (e.g. "login tests", then "sorting tests").
3. After each step: run the tests, show the real output summary, list the changed files.
4. If something is unclear or the site behaves unexpectedly, ask. Do not invent behavior.
5. **Do not commit or push.** The user reviews and commits manually.
6. **Do not write or edit the "Agent mistakes" section of AI_WORKLOG.md.** The user writes it.
7. Do not write bug reports in README.md unless asked. Suggest bug candidates in chat instead.

## Language

- Code, test titles, comments, commit message suggestions: **English**.
- README.md, including bug reports: **English**.
- AI_WORKLOG.md: **Ukrainian** (українською мовою).
- Replies to the user in chat: **Ukrainian**.
