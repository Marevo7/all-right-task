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
│   └── data/                  # test data builders / factories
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
- Always send `Accept: application/json`. Without it the API may respond `418`.
- Every test creates its own booking with unique data (e.g. timestamp or random suffix). Never reuse or depend on existing bookings: the public instance resets data periodically and is shared with other users.
- Validate status code **and** response body (fields and values), not just `response.ok()`.
- Type request/response bodies with TypeScript interfaces in `src/api/`.

### Known API behaviors that differ from common REST expectations

Assert the **documented / expected** behavior. If the real API differs, it is a bug candidate:

| Case | Common expectation | Actual (verify!) |
|---|---|---|
| `DELETE /booking/:id` success | `200` / `204` | `201 Created` |
| `POST /auth` wrong credentials | `401` | `200` with `{"reason":"Bad credentials"}` |
| `POST /booking` invalid body | `400` | `500` |

Re-verify each row with a real request before relying on it.

## Handling found bugs

- Never weaken an assertion to make a test pass. Never change the expected value to match buggy actual behavior without asking.
- If a test fails because of a real product bug:
  1. Stop and report it to the user with the request/steps, expected and actual result.
  2. After user confirmation, keep the test asserting the **expected** behavior and mark it with `test.fail()` plus an annotation: `test.info().annotations.push({ type: 'bug', description: 'BUG-00X: <short title>' })`.
  3. The user writes the bug report in README.md.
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
- README.md, AI_WORKLOG.md, bug reports: **Ukrainian** (українською мовою).
- Replies to the user in chat: **Ukrainian**.
