# ALX Feedback Engine (dashboard)

Staff-only dashboard that turns learner survey responses into CSAT/NPS, pillar scores and AI-written themes.

## How the pieces fit
```
Google Sheets --(Apps Script sync)--> Supabase: survey_onboarding, survey_eop
Zoom webhook --> /api/webhooks/zoom --> zoom_pending_jobs --(Render /collect-zoom-data, hourly)--> survey_events
Dashboard (this repo, Vercel) --> "Summarize" button --> Render /summarize --> ai_thematic_summaries
GitHub Actions (feedback_summarizer repo) --> Render /generate-headlines (weekly) --> weekly_headlines --> ticker
```
The AI summarizer lives in the separate repo `feedback_summarizer` (FastAPI on Render).

## Where things are
- `app/page.tsx` – the dashboard page (single-program and cross-program views)
- `app/components/` – PillarExplorer, Ticker, SummaryControls (button + countdown), ui.tsx (cards, filters, charts)
- `lib/dashboard/` – `periods.ts` (Year / Sprint / Month logic), `pillars.ts` (question categories per program), `data.ts` (database reads), `extras.ts` (answer breakdowns), `theme.ts` (ALX palette)
- `lib/auth.ts`, `proxy.ts` – staff-only Google sign-in (@alxafrica.com)

## Environment variables (Vercel)
| Name | Used for |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `..._ANON_KEY`) | Google sign-in |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | reading survey data (server only) |
| `INTERNAL_API_SECRET` | proves to the Render backend that a request comes from this app |
| `RENDER_BACKEND_URL` | optional; defaults to the Render service URL |
| `ZOOM_WEBHOOK_SECRET` | verifies Zoom's webhook signature |

## Adding a program or a survey question
Programs: add the name to `PROGRAMS` in `lib/dashboard/data.ts` (and to `HEADLINE_PROGRAMS` in the summarizer's `main.py`).
Scored questions: add them to the category lists in `lib/dashboard/pillars.ts`.
