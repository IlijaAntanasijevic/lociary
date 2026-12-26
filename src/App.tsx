import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import { Fragment, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { ExportScreen } from './ExportScreen';
import { type Library, loadLibrary, starNote } from './library';
import { Login } from './Login';
import { NoteForm } from './NoteForm';
import { NoteScreen } from './NoteScreen';
import { useRoute } from './route';
import { type Query, SearchScreen } from './SearchScreen';
import { ListScreen, Shelf, ShelfHead, SignOut, WideHead } from './Shelf';
import { Settings } from './Settings';
import { SourceForm } from './SourceForm';
import { SourceScreen } from './SourceScreen';
import { supabase } from './supabase';
import { Ask, Empty, GROUPS, Gone, Icon, PLUS, type Question, type Shared } from './ui';

export function App() {
  const [userId, setUserId] = useState<string | null>(); // undefined until the saved session is read
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
      // Without a connection a saved sign-in that needs renewing also arrives as "no session", but it is still there.
      if (event === 'INITIAL_SESSION' && !session && isAuthRetryableFetchError((await supabase.auth.getSession()).error)) return setOffline(true);
      setUserId(session?.user.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Trying again reloads the page, because the sign-in library repeats its last failure for a minute.
  // The key drops one account's notes from memory before another account's are shown.
  return <div className="app">{userId ? <Notes key={userId} userId={userId} /> : userId === null ? <Login /> : <Loading failed={offline} onRetry={() => location.reload()} />}</div>;
}

const Loading = ({ failed, onRetry, children }: { failed: boolean; onRetry: () => void; children?: ReactNode }) => (
  <main>
    <ShelfHead />
    {failed ? (
      <div role="alert"><Empty title="Your notes did not load" text="Check your connection and try again."><button className="b p" onClick={onRetry}>Try again</button></Empty></div>
    ) : <p className="empty" role="status">Loading your shelf…</p>}
    {children}
  </main>
);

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

  if (!library) return <Loading failed={failed} onRetry={load}><SignOut /></Loading>;

  const shared: Shared = {
    userId, library, ask: setQuestion,
    update: (change) => setLibrary((l) => l && change(l)),
    toast: (text, ms = 2600) => {
      setMessage(text);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setMessage(''), ms);
    },
    star: async ({ id, starred }) => {
      const show = (on: boolean) => shared.update((l) => ({ ...l, notes: l.notes.map((n) => (n.id === id ? { ...n, starred: on } : n)) }));
      show(!starred);
      try {
        await starNote(id, !starred);
      } catch {
        show(starred);
        shared.toast('The star was not saved. Check your connection and try again.', 6000);
      }
    },
  };

  const [, screen, id] = route.match(/^([a-z]*)-?(.*)$/)!;
  const note = library.notes.find((n) => n.id === id);
  const source = library.sources.find((s) => s.id === (note ? note.source_id : id));

  const add = screen === 'source' && source ? `#new-${source.id}` : '#new';
  const newSearch = () => setQuery(NO_QUERY);

  function show() {
    if (screen === '') return <Shelf {...shared} onSearch={newSearch} />;
    if (screen === 'search') return <SearchScreen {...shared} query={query} setQuery={setQuery} />;
    if (screen === 'source' && source) return <SourceScreen {...shared} source={source} />;
    if (screen === 'export' && source) return <ExportScreen {...shared} source={source} />;
    const group = GROUPS.find(([type]) => screen === 'list' && type === id);
    if (group) return <ListScreen {...shared} type={group[0]} title={group[1]} />;
    if (screen === 'note' && note && source) return <NoteScreen {...shared} note={note} source={source} />;
    if (screen === 'edit' && note) return <NoteForm {...shared} note={note} />;
    if (screen === 'edit' && source) return <SourceForm {...shared} source={source} />;
    if (screen === 'settings') return <Settings {...shared} />;
    if (screen === 'new') return <NoteForm {...shared} sourceId={source?.id} />;
    return <Gone />;
  }

  return (
    <>
      <WideHead add={add} onSearch={newSearch} />
      <Fragment key={route}>{show()}</Fragment>
      {!['new', 'edit', 'export', 'settings'].includes(screen!) && (
        <a className="fab" href={add} aria-label="Add a note"><Icon d={PLUS} /></a>
      )}
      <div className="toast" role="status">{message}</div>
      {question && <Ask q={question} onClose={() => setQuestion(null)} />}
    </>
  );
}
