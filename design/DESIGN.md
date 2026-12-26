# LOCIARY: agreed design

Name: LOCIARY (loci + library). Check the trademark and domain before launch. The whole interface is in English.

## Scope
- One user first; the database separates data by user from the start, registration is closed.
- Notes in any language. Search matches the start of words everywhere; word forms are added language by language.
- Web app for the phone first, with its own layout on a large screen; app stores later.

## Sources
- A source is a book, a video or post, or a paper notebook. All three are equal, and every note belongs to exactly one.
- Books and notebooks place a note by page or a range of pages (26–29), videos by time. A range sorts by its first page.
- A notebook has a name and a cover color. Its page is required, because that is how the note is found on paper.
- A notebook note can hold just what it is about, marked "Only on paper", and be typed up later.

## First version
- Home: search, note of the day, then the shelf (Books, Videos and posts, Notebooks).
- Note of the day: one per day, picked from starred notes first, otherwise from all notes with text.
- A note is a quote, a text or my thought. A text is a plain passage or an explanation, often long. It never appears on the home screen, not as the note of the day and not under "Recently added"; search finds it when you type. Lists show its first three lines.
- Books: added by title search, with real covers; a cover is drawn when none exists. A book already on the shelf is not added twice. Only the typed title is sent to the book database.
- Writing: typing only. Bold, italic, list, full screen, "Save and add next" (keeps the source and chapter).
- A star on every note, a count and filter inside a source, a thicker line on the page map.
- Chapters in books: created while writing, never required. Without chapters, notes are grouped by page. Search also finds chapter names.
- Editing a book, video or notebook: title, author, link or color, cover, chapter names. Chapters follow the pages of their notes, so their order is not set by hand. Deleting a chapter keeps its notes; deleting a source deletes them, and the question says how many. Two copies of the same source can be joined.
- Settings: the signed-in account, sign-out, backup and where covers come from.
- Export: a whole book or notebook as a document (copy, or PDF through the browser's print).
- One-time import from Bookopedia: its notes become texts, its quotes stay quotes.
- Backup: everything in one file, from settings.

## Look: direction A, Pencil
- Ink blue squared-paper header (home, book, video, notebook); reading and writing on plain white or dark.
- Red pencil: underlined name, found words, lines on the page map, star.
- Type: Figtree for the interface, Literata for note text.
- Alerts (saved, error) appear at the top center, below the bar.
- Light and dark follow the phone or computer.
- Large screen (from 900 px wide): the same screens across the full width. The name, search and "Add a note" stay on top, the shelf wraps into rows, a book has its search, page map and chapters above the notes, where they stay while scrolling, and a note is written with its details on the left and the text on the right. The phone look does not change. Started from proposal B in [desktop.html](desktop.html), which still shows them in a side column.
- Live prototype: [prototype.html](prototype.html). The three directions compared: [directions.html](directions.html).

## Not drawn yet
- Sign-in, settings and editing a source: built in the app, not in the prototype.

## Open
- Book data comes from Open Library. It knows Serbian titles, but often has no cover for them.

## Later
Search by meaning, topics, photographing pages, a quote as an image, app stores, public registration.
