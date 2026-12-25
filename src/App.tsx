import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { type Library, loadLibrary } from './library';
import { Login } from './Login';
import { NoteForm } from './NoteForm';
import { NoteScreen } from './NoteScreen';
import { useRoute } from './route';
import { type Query, SearchScreen } from './SearchScreen';
import { Shelf, ShelfHead, SignOut } from './Shelf';
import { SourceScreen } from './SourceScreen';
import { supabase } from './supabase';
import { Ask, Empty, Gone, Icon, type Question, type Shared } from './ui';

export function App() {
  const [userId, setUserId] = useState<string | null>(); // undefined until the saved session is read

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  // The key drops one account's notes from memory before another account's are shown.
  return <div className="app">{userId ? <Notes key={userId} userId={userId} /> : userId === null ? <Login /> : null}</div>;
}

const NO_QUERY: Query = { text: '', type: 'all' };

function Notes({ userId }: { userId: string }) {
  const route = useRoute();
  const [library, setLibrary] = useState<Library>();
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState(NO_QUERY); // kept here, so going back from a note returns to the same results
  const [message, setMessage] = useState('');
  const [question, setQuestion] = useState<Question | null>(null);
  const timer = useRef(0);

  const load = useCallback(() => {
    setFailed(false);
    loadLibrary().then(setLibrary, () => setFailed(true));
  }, []);
  useEffect(load, [load]);

  if (!library)
    return (
      <main>
        <ShelfHead />
        {failed ? (
          <div role="alert"><Empty title="Your notes did not load" text="Check your connection and try again."><button className="b p" onClick={load}>Try again</button></Empty></div>
        ) : <p className="empty" role="status">Loading your shelf…</p>}
        <SignOut />
      </main>
    );

  const shared: Shared = {
    userId, library, ask: setQuestion,
    update: (change) => setLibrary((l) => l && change(l)),
    toast: (text, ms = 2600) => {
      setMessage(text);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setMessage(''), ms);
    },
  };

  const [, screen, id] = route.match(/^([a-z]*)-?(.*)$/)!;
  const note = library.notes.find((n) => n.id === id);
  const source = library.sources.find((s) => s.id === (note ? note.source_id : id));

  function show() {
    if (screen === '') return <Shelf {...shared} onSearch={() => setQuery(NO_QUERY)} />;
    if (screen === 'search') return <SearchScreen {...shared} query={query} setQuery={setQuery} />;
    if (screen === 'source' && source) return <SourceScreen {...shared} source={source} />;
    if (screen === 'note' && note && source) return <NoteScreen {...shared} note={note} source={source} />;
    if (screen === 'edit' && note) return <NoteForm {...shared} note={note} />;
    if (screen === 'new') return <NoteForm {...shared} sourceId={source?.id} />;
    return <Gone />;
  }

  return (
    <>
      <Fragment key={route}>{show()}</Fragment>
      {screen !== 'new' && screen !== 'edit' && (
        <a className="fab" href={screen === 'source' && source ? `#new-${source.id}` : '#new'} aria-label="Add a note"><Icon d="M12 5v14M5 12h14" /></a>
      )}
      <div className="toast" role="status">{message}</div>
      {question && <Ask q={question} onClose={() => setQuestion(null)} />}
    </>
  );
}
