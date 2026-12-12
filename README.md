# Mieter Buddy — Digitale Miet-Akte

A documentation tool for tenants with a housing defect: record what happened and when, get prompted for the acts that matter, and hand an adviser a file they can read with nothing installed. Users see it as **"Digitale Miet-Akte"**; "Mieter Buddy" is the internal name.

| | |
|---|---|
| **[`docs/product-brief.md`](docs/product-brief.md)** | The product record: vision, users and business model, standing constraints, legal framework, the target product, the pilot build, decisions, risks and open questions. Start here. |
| **`openspec/`** | The specifications. `specs/` is the current capability baseline and holds the binding requirements; `changes/` holds the change in flight (`harden-sign-in-codes`), and `changes/archive/` how the specs got where they are. |
| **`src/`** | The application. Next.js (App Router) + TypeScript + shadcn; see the brief, §7.2 D8. |

## Running it

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # Jest
npm run lint
npm run build   # also runs the TypeScript check
```

Copy `.env.example` to `.env.local` and fill in real values before the sign-in/reminder routes will do anything beyond stub responses. In `npm run dev` with no mail provider configured, the sign-in code is printed to the dev server console instead of being sent.

Every deployment currently runs **demo-only** (`NEXT_PUBLIC_DEMO_ONLY`, see the brief §7.6): a landing page leads into a fictional sample case, and sign-in, reminders and every endpoint are unreachable. Unset the flag to run the full application.

Deploying to Vercel? Besides the environment variables in `.env.example`, the project needs the per-IP rate limit on sign-in code requests in its firewall. That lives in the Vercel project, not in this repo's config. Stage it with `scripts/vercel-firewall-sign-in-rate-limit.sh`, then publish it with `vercel firewall publish`.

Schema changes are applied by hand, not on deploy. **Before merging a change that adds a file to `supabase/migrations/`, run that file in the Supabase SQL editor of every project the app is deployed against.** Otherwise the deployed code hits a missing column and sign-in answers with the generic "code could not be sent" error. Keep migrations idempotent (`if not exists`) so a re-run is harmless.

**What gates real tenants using this** is listed in the brief, §12.1: transactional email with SPF/DKIM/DMARC, the published firewall rule, a domain review of the bundled damp playbook, the participant notice, and a proofread of the German, among others. The pilot build is explicitly non-evidential and says so in its own UI and exports.

## Licence

This repository is licensed in two parts, both for **non-commercial use only**:

| What | Licence |
|---|---|
| Documentation and specifications: `docs/` (including the AI-generated demo picture in `docs/assets/`), `openspec/`, and this README | [Creative Commons Attribution-NonCommercial 4.0 International](LICENSES/CC-BY-NC-4.0.txt) (CC BY-NC 4.0) |
| Everything else, i.e. the source code, tests, configuration and scripts | [PolyForm Noncommercial License 1.0.0](LICENSES/PolyForm-Noncommercial-1.0.0.md) |

See [`LICENSE.md`](LICENSE.md) for the required notice. Third-party parts keep their own licences: the components in `src/components/ui/` were generated with [shadcn/ui](https://ui.shadcn.com) (MIT), the Inter and Space Grotesk fonts are fetched at build time under the SIL Open Font License, and npm dependencies carry their own licences.

For commercial use, get in touch.
