import type { ReactNode } from 'react';
import { countNotes } from './library';
import { supabase } from './supabase';
import { Empty, FIND, GROUPS, Icon, Screen, type Shared, SourceCover } from './ui';

const WIDTH = { book: 100, video: 208, notebook: 124 };

export const ShelfHead = ({ children }: { children?: ReactNode }) => <header className="top"><h1 tabIndex={-1}>LOCIARY</h1>{children}</header>;
export const SignOut = () => <div className="foot"><button onClick={() => supabase.auth.signOut({ scope: 'local' })}>Sign out</button></div>;

export function Shelf({ library: { sources, notes }, onSearch }: Shared & { onSearch: () => void }) {
  return (
    <Screen>
      <ShelfHead><a className="find" href="#search" onClick={onSearch}><Icon d={FIND} />Search all notes</a></ShelfHead>
      {!sources.length && (
        <Empty title="Your shelf is empty" text="Add your first note and its book, video or notebook will appear here.">
          <a className="b p" href="#new">Add a note</a>
        </Empty>
      )}
      {GROUPS.map(([type, title]) => {
        const items = sources.filter((s) => s.type === type);
        return items.length > 0 && (
          <section key={type}>
            <div className="row"><h2>{title}</h2></div>
            <ul className="shelf">
              {items.map((s) => (
                <li key={s.id} style={{ width: WIDTH[type] }}>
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
      <SignOut />
    </Screen>
  );
}
