# Origami

Sketch-to-3D studio: Next.js 14 + React Three Fiber frontend, FastAPI backend that sends the sketch to Gemini for conditioning, then to a Hugging Face Space (Hunyuan3D-2.1, falling back to TripoSG) for mesh reconstruction.

## Commands

- Frontend: `npm run dev` (root proxies to `Origami/frontend`, port 3000).
- Backend: the launchers use a repo-root venv (`.venv`, gitignored, from `Origami/backend/requirements.txt`). On Linux/WSL after creating it: `.venv/bin/uvicorn app.main:app --app-dir Origami/backend --reload --port 8000`. Ignore `npm run backend`; it points at a nonexistent `Origami\.venv`.
- Backend tests: `npm run test:backend` (pytest, `Origami/backend/tests`).
- Frontend has no test runner. Verify UI in a browser at `localhost:3000`, with the backend up.

## Map

- `Origami/backend/app/main.py` — routes `GET /api/health`, `POST /api/generate-3d`; `PipelineError` handler.
- `Origami/backend/app/pipeline.py` — Gemini describe (optional) → HF Space shades outline sketches → HF Space generate → GLB. Every stage degrades to a fallback; keep it that way when editing.
- `Origami/backend/app/schemas.py` — request/response contract shared with the frontend.
- `Origami/frontend/src/app/page.tsx` — studio page, calls the API via `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`).
- `Origami/frontend/src/components/` — `DrawingCanvas` (2D input), `Viewport3D` / `ModelViewer` (R3F), `site/` (marketing sections).
- `Origami/frontend/public/samples/` — GLB samples the viewport loads.

## Rules

- Backend secrets live in `Origami/backend/.env` (template: `.env.example`). Never inline keys; never commit `.env`.
- Sample assets and model downloads stay in `Origami/frontend/public/samples/`; no binaries elsewhere in git.
- Long generation calls stay async; do not block the FastAPI event loop with sync SDK calls.

## Skills

Read the skill before working in its branch (`skill://<name>` resolves):

- `vercel-react-best-practices` — editing R3F/React components or chasing render cost.
- `vercel-composition-patterns` — splitting or refactoring components under `src/components/`.
- `impeccable` — visual polish, critique, or new UI surface.
- `web-design-guidelines` — UI, UX, or accessibility review of the frontend.
- `anthropic-webapp-testing` — driving the running studio in a browser to prove a change.
- `matt-pocock-tdd` — bug fixes and new backend behavior, test-first in `backend/tests`.
- `pstack-typescript-best-practices` — non-trivial TypeScript types, especially the API contract.
