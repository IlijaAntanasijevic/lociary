# LOCIARY

Instructions for the agent working on this project. Read them before every change.

## What this is

LOCIARY is a personal app for notes from books, videos and paper notebooks. The problem it solves: notes are scattered, so you know neither where one is nor on which page. The name comes from the method of loci: every note has its place.

- It is used mainly on a phone, as a web app.
- The first user is the project owner. The database is ready for more users from the start, and registration is closed.
- Notes can be in any language. The interface is in English only.

**The core idea, do not change it:** every note belongs to exactly one source. A source is a book, a video or a paper notebook, and all three are equal. Books and notebooks place a note by page, videos by time. A notebook is never an extra field on a note from a book or video.

A note may have a title and no text yet. For a notebook that means "Only on paper".

## Where things are

- `ROADMAP.md`: order of work. Work only on the current phase.
- `design/DESIGN.md`: agreed features and look.
- `design/prototype.html`: live prototype. The app follows its look and behavior.
- `README.md`: what the app is and how to use it. Its pictures are in `design/screenshots/`: dark theme, made-up notes only.
- `src/`: the app.
- `scripts/`: the one-time import from Bookopedia. Its input and output stay in `import/`, which git ignores.
- `supabase/migrations/`: the database. `supabase/tests/`: database tests.
- `public/`: icons, the home screen manifest and `_headers`, which limits what the online app may load and connect to.
- `.githooks/`: secret protection.

## Technology

React, Vite, TypeScript and Supabase. There is no separate server: the app talks to Supabase directly, so RLS is the only thing protecting the data.

Search runs in the app over the loaded notes, not in the database. That way it works while you type, in any language and without accents.

## Commands

```bash
npm install          # also turns on secret protection
npm run db:start     # local database, needs Docker
npm run dev          # the app
npm test             # app tests
npm run db:test      # database and access tests
npm run db:types     # after every migration: types from the database
npm run db:reset     # wipes the local database and restores sample data
npm run build        # type check and build
npx wrangler deploy  # after a build: puts dist/ online on Cloudflare, only when the owner asks
```

The local test account is in `supabase/seed.sql`. `npm run dev` uses the local database: its address and public key go into `.env.development.local`, and `npx supabase status` prints them. `.env.local` holds the online project and is what `npm run build` uses.

## Rules

### Language

- Everything in the repository is in English: code, comments, file names, documents, interface text and commit messages.
- Talk to the owner in Serbian, in Latin script.

### Secrets and personal data

- Keys, passwords and tokens never go into code, documents, tests or commit messages. They go into `.env.local` or `.env.development.local`, which git ignores.
- `.env.example` holds variable names only, no values.
- Anything starting with `VITE_` ends up in the browser, where anyone can read it. A secret key (`sb_secret_...`, `service_role`) never gets that prefix and is never used in `src/`.
- Real notes and the Bookopedia export never enter the repository. Use made-up ones for samples and tests.
- Do not bypass the protection: no `--no-verify` and no disabled hooks. If it flags harmless text, ask the owner before adding an exception to `.gitleaks.toml`.
- If a key does leak, first tell the owner to revoke it. Deleting it from the code is not enough.

### Database

- Every table has `user_id`, RLS turned on, and a test that another user can neither see nor change its rows.
- Links between tables include `user_id`, so nobody can attach to someone else's row.
- A database change is always a new migration. Never edit a migration that has been applied online.
- Ask the owner before a migration that deletes or changes existing data.

### Code

- The smallest change that solves the task. No options or layers for later.
- Add a library only when there is no reasonable way without it. Say why.
- A comment explains only what the code cannot show.
- Note text is stored as Markdown (bold, italic, list). Always sanitize it before display; never insert it as raw HTML.
- Logic with branches gets a test: search, styled text, time, grouping.

### Look

- The "Pencil" direction: blue squared-paper header; red only for underlines, stars and deletion.
- Check at 375 px and at 1440 px wide, in light and dark. The large-screen layout starts at 900 px and never changes the phone. Buttons at least 44 px, input text at least 16 px.
- No emoji icons and no gradients.

### Work

- Mark an item in `ROADMAP.md` when it is done.
- Before a commit, `npm test` and `npm run build` must pass, plus `npm run db:test` for a database change.
- When a phase is finished and the checks pass, commit and push it. Then stop: the next phase starts only after the owner approves it. Otherwise commit and push only when the owner asks.
- If a task is outside the current phase or changes what `design/DESIGN.md` says, ask first.
