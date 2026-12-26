import type { ReactNode } from 'react';
import { noteOfDay } from './grouping';
import { countNotes, countStarred } from './library';
import { plain } from './richtext';
import { supabase } from './supabase';
import { Bar, Empty, FIND, GROUPS, Icon, PLUS, Screen, type Shared, SourceCover, SourceRow, placeOf } from './ui';

export const ShelfHead = ({ children }: { children?: ReactNode }) => (
  <><div className="strip" /><header className="top"><h1 tabIndex={-1}>LOCIARY</h1>{children}</header></>
);
// On a large screen this stays on top of every screen; a phone never shows it.
export const WideHead = ({ add, onSearch }: { add: string; onSearch: () => void }) => (
  <header className="wide">
    <a href="#">LOCIARY</a>
    <a className="find" href="#search" onClick={onSearch}><Icon d={FIND} />Search all notes</a>
    <a className="b" href={add}><Icon d={PLUS} />Add a note</a>
  </header>
);
export const SignOut = () => <div className="foot"><button onClick={() => supabase.auth.signOut({ scope: 'local' })}>Sign out</button></div>;

export function Shelf({ library: { sources, notes }, onSearch }: Shared & { onSearch: () => void }) {
  const today = noteOfDay(notes);
  return (
    <Screen>
      <ShelfHead><a className="find" href="#search" onClick={onSearch}><Icon d={FIND} />Search all notes</a></ShelfHead>
      {today && (
        <a className="day" href={`#note-${today.id}`}>
          <b>Note of the day</b>
          <q>{plain(today.body)}</q>
          <small>{[sources.find((s) => s.id === today.source_id)!.title, placeOf(today)].filter(Boolean).join(', ')}</small>
        </a>
      )}
      {!sources.length && (
        <Empty title="Your shelf is empty" text="Add your first note and its book, video or notebook will appear here.">
          <a className="b p" href="#new">Add a note</a>
        </Empty>
      )}
      {GROUPS.map(([type, title]) => {
        const items = sources.filter((s) => s.type === type);
        return items.length > 0 && (
          <section key={type}>
            <div className="row"><h2>{title}</h2><a href={`#list-${type}`} aria-label={`${title}, show all`}>All ({items.length})</a></div>
            <ul className="shelf">
              {items.map((s) => (
                <li key={s.id}>
                  <a href={`#source-${s.id}`}>
                    <SourceCover source={s} />
                    <span className="cap">{type === 'video' ? s.author : countNotes(notes.filter((n) => n.source_id === s.id).length)}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <div className="foot"><a href="#settings">Settings</a></div>
    </Screen>
  );
}

export function ListScreen({ library: { sources, notes }, type, title }: Shared & { type: string; title: string }) {
  const items = sources.filter((s) => s.type === type);
  return (
    <Screen bar={<Bar title={title} />}>
      {items.map((s) => <SourceRow key={s.id} source={s} count={countStarred(notes.filter((n) => n.source_id === s.id))} />)}
      {!items.length && <Empty title="Nothing here yet" text="A source is added together with its first note." />}
    </Screen>
  );
}
