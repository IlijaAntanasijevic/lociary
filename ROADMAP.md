# LOCIARY roadmap

This file tracks what is done and what comes next. Work goes in order, one phase at a time. A phase is finished only when everything under "Done when" is true.

**Now:** phase 6, online and checked on the phone, a week of daily use runs until 2 January 2027

Marks: `[x]` done, `[ ]` not done, `(owner)` a step only the project owner can do.

## Phase 0: Design and protection

- [x] Features and look agreed ([design/DESIGN.md](design/DESIGN.md))
- [x] Clickable prototype ([design/prototype.html](design/prototype.html))
- [x] Public repository on GitHub, so it holds no keys and no real notes
- [x] Secret protection on commit, on push and on GitHub
- [x] Rules for the agent ([CLAUDE.md](CLAUDE.md))

**Done when:** a test key can be neither committed nor pushed.

## Phase 1: Foundation

- [x] Project: React, Vite, TypeScript
- [x] Database: sources (books, videos, notebooks), chapters, notes
- [x] Everyone sees only their own data (RLS), with tests
- [x] Sign-in, no open registration
- [x] Shelf that reads real data
- [x] (owner) Create the Supabase project and your own account in it
- [x] Connect the app to that project and check access there

**Done when:** you sign in and see your own empty shelf, and tests confirm that another account cannot see your data.

## Phase 2: Notes

- [x] New note: pick or add a book, video or notebook, then the page or time
- [x] Styled text: bold, italic, list, full screen
- [x] "Save and add next"
- [x] An unfinished note is never lost
- [x] View, edit and delete a note
- [x] One source screen for books, videos and notebooks
- [x] Search across everything, ignoring accents
- [x] Open a video at the saved time

**Done when:** you can stop writing in Bookopedia.

## Phase 3: Heavily underlined books

- [x] "Text" as a third kind of note, next to a quote and a thought
- [x] Chapters
- [x] Stars and filter
- [x] Page map and search inside a source
- [x] Skim and read modes
- [x] Note of the day
- [x] "All" list for books, videos and notebooks
- [x] Export a book or notebook as a document and PDF

**Done when:** a book with 300 notes stays clear and fast on a phone.

## Phase 4: Books and shelf editing

- [x] Add a book by title, with its real cover
- [x] Drawn cover when there is no real one
- [x] Edit and delete a book, video, notebook or chapter
- [x] Join a book, video or notebook that was added twice
- [x] Settings and sign-out

**Done when:** a wrong title or a duplicate book can be fixed inside the app.

## Phase 5: Old notes

- [x] Get the data from Bookopedia: read from a copy of its database on the owner's Mac, no export needed
- [x] One-time import ([scripts/bookopedia.mjs](scripts/bookopedia.mjs)), comparing the number of notes before and after
- [x] Full backup in one file: decided and added to settings

**Done when:** everything from Bookopedia can be found in search.

## Phase 6: On the phone

- [x] Put the app online: https://lociary.lociary.workers.dev
- [x] Ready for the home screen: icon, name, no browser bar
- [x] Check in an iPhone simulator: keyboard, writing, scrolling
- [x] (owner) Add it to the phone's home screen and check there: keyboard, writing, scrolling
- [ ] (owner) One week of daily use and a list of complaints

**Done when:** you use it every day instead of Bookopedia and leafing through notebooks.

### Complaints from daily use

The items marked done are online since 26 December 2026.

- [x] A note cannot be given a page range (e.g. 26-29). Imported Bookopedia notes already show one ("Pages 25-26") and that display is fine, but there is no way to enter it. Done: a second, optional field "To"; imported notes stay as they are.
- [x] Book covers sometimes load, disappear, then load again and stay. Can this be fixed? A loaded cover now moves from screen to screen instead of loading again. Confirmed by the owner.
- [x] Move the alerts (saved, error and so on) to the top center of the screen.
- [x] On a laptop or larger monitor the app should fit that screen instead of imitating a phone. The phone look stays exactly as it is now. First a plan with realistic visual examples, then the owner decides. Two proposals are in [design/desktop.html](design/desktop.html); the owner chose B, wide pages.
- [x] On a large screen, move the search, star, Skim, Read and page map from the side to above the notes, keep them there while scrolling, and give the notes the full width.
- [x] Removing the app from the phone's recent apps signs the owner out. Can the sign-in be kept? Found: after an hour the sign-in has to be renewed, and without a connection the app showed the sign-in screen although the sign-in was still saved. It now offers "Try again". Confirmed by the owner.
- [ ] Last of all: registration form, sign in with Google, forgotten password. (Registration is also listed in phase 8.)

## Phase 7: Search by meaning

- [ ] Choose an AI service that handles several languages, with a cost estimate
- [ ] (owner) Agree to send note text to that service
- [ ] "That thing about why we put things off" finds the note

## Phase 8: Other users

- [ ] Check the trademark and domain for the name LOCIARY
- [ ] Registration, first visit, account deletion
- [ ] Privacy policy and terms
- [ ] Terms of the book database if the app is paid
- [ ] App Store and Google Play

## Open questions

- The free Supabase plan pauses a project after a week without use. The paid plan does not.
- Serbian editions in Open Library: a handful of well-known titles were all found, but most had no cover, so the app draws one. The service is free and sometimes refuses for a minute; a cover can be added later from the edit screen.
