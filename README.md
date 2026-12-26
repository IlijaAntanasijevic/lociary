# LOCIARY

A personal app for notes from books, videos and paper notebooks.

<p>
  <img src="design/screenshots/shelf.png" width="32%" alt="Home screen: search, the note of the day, and a shelf with books and videos">
  <img src="design/screenshots/book.png" width="32%" alt="A book with its notes grouped by chapter and marked by page">
  <img src="design/screenshots/note.png" width="32%" alt="One note with bold text, a list, and the book and page it comes from">
</p>
<p>
  <img src="design/screenshots/search.png" width="32%" alt="Search results for the word walk, with the found words underlined in red">
  <img src="design/screenshots/new-note.png" width="32%" alt="Writing a new note: source, page, chapter, kind and text">
  <img src="design/screenshots/notebook.png" width="32%" alt="A paper notebook with one typed note and one that exists only on paper">
</p>

The books, people and notes in the pictures are made up.

## Why it exists

Notes end up scattered: some in a book app, some in paper notebooks, some from a video. When you need one, you know neither where it is nor on which page.

The name comes from the method of loci, an old way of remembering things by giving each one a place. That is the idea here too: **every note belongs to exactly one source, and has its place in it.**

| Source | Where the note is |
| --- | --- |
| Book | page |
| Video or post | time in the video |
| Paper notebook | page |

All three are equal. A paper notebook is not an extra detail on a note from a book; it is a source of its own.

## How to use it

LOCIARY is a web app made for the phone, with a wider layout on a computer. It is online, but registration is closed: for now it has one user, its owner.

**Put it on the home screen.** On an iPhone, open the app in Safari, tap Share, then "Add to Home Screen". It then opens like any other app, without the browser bar.

**Add a note.** Tap **+** and choose the book, video or notebook, or add a new one. Enter the page, a range of pages or the time, and say what the note is:

- **Quote**: the exact words from the source
- **Text**: a longer passage or an explanation
- **My thought**: something of your own

The text can have bold, italic and lists, and "Full screen" makes room for longer writing. "Save and add next" keeps the same book and chapter, for when you are copying several notes in a row. An unfinished note stays on the phone and is there when you come back.

**Note what is only on paper.** Write just what the note is about and its page. It is marked "Only on paper", search finds it, and you can type it up later.

**Find a note.** Search goes through notes, titles, authors and chapters while you type. It matches the beginning of words and ignores accents, so `cafe` finds "Café".

**Read a book's notes.** Skim them as a list or read them in full. Notes are grouped by chapter, or by page when there are no chapters. Star the important ones and filter by them. A book or notebook with many notes also gets a map that shows which pages they come from.

**Look after the shelf.** Books are added by title, usually with their real cover; when there is none, the app draws one. Titles, covers and chapters can be changed later, and a book that was added twice can be joined into one.

**Take your notes with you.** A whole book or notebook can be exported as a document or a PDF. "Download everything" in the settings saves all of it in one file.

The app needs an internet connection to load and save notes.

## What is next

The app is now being tried out in daily use. After that comes search by meaning, where "that thing about why we put things off" finds the right note. The whole plan is in [ROADMAP.md](ROADMAP.md).

## Tech

- **App:** React, TypeScript and Vite. No router, state or component library.
- **Data and sign-in:** [Supabase](https://supabase.com) (Postgres).
- **Hosting:** static files on Cloudflare.
- **Book search and covers:** [Open Library](https://openlibrary.org). Only the typed title is sent there.

### How it works

- **There is no separate server.** The app talks to Supabase directly, so the database itself guards the data. Row level security lets each user reach only their own rows, and the links between tables include the user, so nothing can be attached to someone else's note. Tests cover both.
- **Search runs in the app**, over the notes that are already loaded. That is why it works while you type and in any language.
- **Note text is stored as Markdown** and drawn as React elements, never inserted as raw HTML.
- **The online app has a strict content security policy.** It can connect only to Supabase and Open Library.
- **[gitleaks](https://github.com/gitleaks/gitleaks) checks every commit and push** for keys and personal data.

### Run it locally

You need Node.js, Docker and gitleaks (`brew install gitleaks`).

```bash
npm install
npm run db:start
npx supabase status
```

The last command prints the address and the publishable key of the local database. Put them into `.env.development.local`, using the names from [.env.example](.env.example), then start the app:

```bash
npm run dev
```

It opens at http://127.0.0.1:5173. The local test account and its made-up notes are in [supabase/seed.sql](supabase/seed.sql).

### Commands

| Command | What it does |
| --- | --- |
| `npm test` | app tests |
| `npm run db:test` | database and access tests |
| `npm run build` | type check and build |
| `npm run db:reset` | wipes the local database and restores the sample data |

### Where things are

| Path | What is there |
| --- | --- |
| `src/` | the app |
| `supabase/` | database migrations, sample data and access tests |
| `design/` | agreed design, clickable prototype and these screenshots |
| `public/` | icons, home screen manifest and security headers |
| `scripts/` | one-time import from Bookopedia |
