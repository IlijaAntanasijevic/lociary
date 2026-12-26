import { useEffect, useState } from 'react';
import { countNotes, loadLibrary } from './library';
import { SignOut } from './Shelf';
import { supabase } from './supabase';
import { Bar, Screen, type Shared } from './ui';

export function Settings({ toast }: Shared) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { supabase.auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? '')); }, []);

  async function download() {
    setBusy(true);
    try {
      const library = await loadLibrary(); // read again, so the file also has what was added on another device
      const url = URL.createObjectURL(new Blob([JSON.stringify(library, null, 2)], { type: 'application/json' }));
      Object.assign(document.createElement('a'), { href: url, download: `lociary-${new Date().toISOString().slice(0, 10)}.json` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 60000); // a phone may ask first where to save it
      toast(`Backup made, ${countNotes(library.notes.length)}`);
    } catch {
      toast('The backup was not made. Check your connection and try again.', 6000);
    }
    setBusy(false);
  }

  return (
    <Screen bar={<Bar title="Settings" />}>
      <div className="set">
        <h2>Account</h2>
        <p>{email}</p>
        <SignOut />
        <h2>Backup</h2>
        <p>All your books, videos, notebooks and notes in one file. Keep it somewhere safe.</p>
        <button className="b" onClick={download} disabled={busy}>{busy ? 'Preparing…' : 'Download everything'}</button>
        <h2>Look</h2>
        <p>Light or dark follows your phone or computer.</p>
        <h2>Book covers</h2>
        <p>Titles and covers come from <a href="https://openlibrary.org" target="_blank" rel="noopener noreferrer">Open Library</a>. Only the title you type is sent there, never your notes.</p>
      </div>
    </Screen>
  );
}
