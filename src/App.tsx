import { useEffect, useState } from 'react';
import { Login } from './Login';
import { Shelf } from './Shelf';
import { supabase } from './supabase';

export function App() {
  const [userId, setUserId] = useState<string | null>(); // undefined until the saved session is read

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  // The key drops one account's notes from memory before another account's are shown.
  return <div className="app">{userId ? <Shelf key={userId} /> : userId === null ? <Login /> : null}</div>;
}
