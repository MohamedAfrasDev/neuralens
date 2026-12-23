# AWS Amplify Gen 3 integration

**Status, 2026-12-23: deployed to preview and production (https://neuralens-ys3ra4.amplify.app).**
The design and the data it stores were approved by the owner before implementation.

## Architecture

```
Browser ── Amplify Gen 3 hosting, ap-south-1 (Next.js adapter: static page and assets)
   └── only for account users: Amplify Gen 3 backend
         ├── email and password sign-in
         └── Data API ── managed PostgreSQL with row-level security
```

The frontend was not rebuilt. It gained an account section in the Journal and a "Save comparison" button that only
signed-in people see.

| File | Purpose |
|---|---|
| `amplify.jsonc` | Build and sign-in settings |
| `migrations/*.sql` | Two tables, grants, policies, limits |
| `lib/account.ts` | Lazy-loaded client, sign-in, sync |
| `lib/saved.ts` | What may be stored, and validation of what is read back |
| `components/account-panel.tsx` | Account UI |
| `next.config.ts` | Passes the backend URL and publishable key to the browser |

A build without those two variables has no account UI. The app is otherwise unchanged.

## Anonymous access

Every lesson works without an account. The SDK is downloaded, and the backend called, only when someone opens the
sign-in form, follows an account email link, or returns with an existing session.

## Stored data

| Stored | Not stored |
|---|---|
| Email address (by the sign-in service); a fixed display name, "Learner" | Real names |
| Ids of scenarios and experiments visited | Scores, timings, results |
| Saved comparisons: scenario, name, routine numbers, chosen paths | The lab switch cost (`measured`), journal entries, notes, self-ratings |

Routine numbers may reflect a person's habits (for example sleep and scrolling). They are sent only when the person
presses **Save comparison**.

## Security

- Row-level security on both tables, owner-only. Nothing is granted to `anon`.
- Saved comparisons cannot be edited; only their content columns can be inserted.
- Database limits: 20 comparisons per account, bounded field sizes, and a constraint that rejects a lab measurement.
- Email verification required; passwords of 12 characters or more.
- Only the publishable key reaches the browser. No server code holds database access.
- A foreign origin receives no CORS permission.
- **Delete saved data** removes a person's rows. The app cannot delete the account itself; the owner can with
  `aws amplifygen3 backend user delete --env <env> --email <email>`, which also removes the rows.

## Test results

| Test | Where | Result |
|---|---|---|
| Unit tests (96), type check, lint, build | Local | Pass |
| Two-user access checks, 16 cases (`tools/check-access.mjs`) | Local stack | Pass |
| Database lint | Local, preview | No findings (preview skipped plpgsql function checks) |
| Sign-in, save, reload, reopen, progress, delete data, sign-out | Local browser | Pass |
| Sign-up with email confirmation; password reset | Local browser, captured email | Pass |
| Backend stopped | Local browser | "Saving is unavailable just now. The lessons all still work." |
| Anonymous visit makes no backend request | Local browser, preview | Pass |
| 86 public files identical to the repository (47.3 MB) | Preview | Pass |
| Anonymous table reads and writes | Preview | Refused (401) |
| Every module, 4 scenarios in 3 modes, experiment routes | Preview | Loaded; no script errors or failed requests |
| Axial cross-section, anatomy list, one full reaction-time run | Preview | Pass |
| Two-user access checks, 16 cases, with sign-in (two temporary accounts, approved, then deleted) | Preview | Pass |
| Deleting an account removes its rows | Preview | Pass (0 rows in both tables afterwards) |
| "Email confirmed" and expired-link messages | Preview | Pass |
| **Sign-up, confirmation email, password reset and sign-in through the page** | **Preview** | **Not run** |
| **Email delivery to a real inbox** | **Preview** | **Not run** |

### Production, checked without signing in

| Test | Result |
|---|---|
| Site answers without credentials | 200 |
| 86 public files identical to the repository | Pass |
| 20 routes: modules, 4 scenarios in 3 modes, 5 experiments | Opened; no script errors, failed requests or calls to other hosts |
| Anonymous table reads and writes; foreign origin | Refused (401); no CORS permission |
| Migration and database lint | Applied; no findings (plpgsql function checks skipped) |

No account was created on production, so sign-up and sign-in there have **not** been tested.

The deployed site keeps its session differently from the local stack (token mode, not a cookie), so staying signed in
after a reload, and arriving from an email link already signed in, still need checking on a deployed site.

Not covered: other browsers, phones, screen readers, Stroop, memory, switching and focus runs to completion, and
the sagittal and coronal cuts.

## Remaining limitations

- A backend on the Basic plan can pause (inactivity or compute limit), which stops saving but not the lessons.
- The shared email sender allows 100 messages a day.
- Sync is one way at a time: progress is merged when you sign in and as you explore; there is no live update between
  two open devices.
- Explored lessons are listed in the account section; they do not mark the lessons themselves.
- `npm audit` reports a high advisory in `better-auth` (GHSA-q747-mqgr-4gh7, phone number verification), a
  dependency of the SDK with no fix available. Phone sign-in is not enabled here.

## Lifestyle Lab, 2026-12-23

**On preview and production** (https://neuralens-ys3ra4.amplify.app). Production deployment `s7revzkcux` was made after
the owner's approval, from the same code as preview. All 72 browser checks passed on it. The deployment before it is
`n3ri9p4k11`.

A second production deployment, `ne2afeyne4`, followed the same day with the owner's approval. It changes only the
background of the first two introduction sections, and went straight to production without a preview. All 72 browser
checks passed on it. Preview does not have this change.

- No table, permission, setting or AWS service was added. The Lifestyle Lab does not use the backend: plans, days and
  records stay in the browser.
- The first deployment was refused (`MIGRATION_FAILED`). Git on Windows had rewritten the applied migration with
  Windows line endings, which changed its checksum but not its SQL. Both environments had recorded the original. The
  file was restored, `.gitattributes` now keeps its line endings, and a test checks its checksum. No database change
  was made: the next deployment applied 0 migrations and skipped 1.
- The Explorer header overlap listed here before is fixed.
