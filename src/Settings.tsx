import { useEffect, useState } from 'react';
import { SignOut } from './Shelf';
import { supabase } from './supabase';
import { Bar, Screen } from './ui';

export function Settings() {
  const [email, setEmail] = useState('');
  useEffect(() => { supabase.auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? '')); }, []);
  return (
    <Screen bar={<Bar title="Settings" />}>
      <div className="set">
        <h2>Account</h2>
        <p>{email}</p>
        <SignOut />
        <h2>Look</h2>
        <p>Light or dark follows your phone.</p>
        <h2>Book covers</h2>
        <p>Titles and covers come from <a href="https://openlibrary.org" target="_blank" rel="noopener noreferrer">Open Library</a>. Only the title you type is sent there, never your notes.</p>
      </div>
    </Screen>
  );
}
