import { type FormEvent, useState } from 'react';
import { supabase } from './supabase';

export function Login() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function signIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    const { error } = await supabase.auth.signInWithPassword({
      email: String(form.get('email')).trim(),
      password: String(form.get('password')),
    });
    setBusy(false);
    if (error) setError(error.code === 'invalid_credentials' ? 'Wrong email or password.' : 'Could not sign in. Check your connection and try again.');
  }

  return (
    <main>
      <header className="top">
        <h1>LOCIARY</h1>
        <p>Everything you underlined, in one place.</p>
      </header>
      <form onSubmit={signIn}>
        <div className="f">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="username" required />
        </div>
        <div className="f">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        <p className="err" role="alert">{error}</p>
        <button className="b p" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  );
}
