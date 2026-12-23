import { useEffect, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import ProductionPanel from './components/ProductionPanel';
import UnitLookupPanel from './components/UnitLookupPanel';
import WarehousePanel from './components/WarehousePanel';
import { getSupabaseClient } from './data/client';
import { errorMessage } from './data/errors';
import './styles.css';

type Tab = 'production' | 'warehouse' | 'lookup';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<Tab>('production');

  useEffect(() => {
    try {
      const client = getSupabaseClient();
      client.auth.getSession().then(({ data }) => setSession(data.session));
      const { data } = client.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
      return () => data.subscription.unsubscribe();
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, []);

  async function signIn(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const { error } = await getSupabaseClient().auth.signInWithPassword({ email, password });
      if (error) throw error;
    } catch {
      setMessage('Login mislykkedes. Kontrollér e-mail og password.');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setMessage('');
    try {
      const { error } = await getSupabaseClient().auth.signOut();
      if (error) throw error;
      setSession(null);
    } catch {
      setMessage('Logout mislykkedes. Prøv igen.');
    } finally {
      setBusy(false);
    }
  }

  if (!session) {
    return (
      <main className="container">
        <h1>DigJim Digital ID</h1>
        <form onSubmit={signIn} className="card">
          <label htmlFor="email">E-mail</label>
          <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <label htmlFor="password">Password</label>
          <input id="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          <button type="submit" disabled={busy}>{busy ? 'Logger ind …' : 'Log ind'}</button>
          {message && <p role="alert">{message}</p>}
        </form>
      </main>
    );
  }

  return (
    <main className="container">
      <h1>DigJim Digital ID</h1>
      <p>Logget ind som {session.user.email}</p>
      <button type="button" onClick={signOut} disabled={busy}>
        {busy ? 'Logger ud …' : 'Log ud'}
      </button>
      {message && <p role="alert">{message}</p>}
      <nav className="tabs" aria-label="Hovedfunktioner">
        <button type="button" className={tab === 'production' ? 'tab active' : 'tab'} onClick={() => setTab('production')}>Produktion</button>
        <button type="button" className={tab === 'warehouse' ? 'tab active' : 'tab'} onClick={() => setTab('warehouse')}>Lager</button>
        <button type="button" className={tab === 'lookup' ? 'tab active' : 'tab'} onClick={() => setTab('lookup')}>Opslag</button>
      </nav>
      {tab === 'production' && <ProductionPanel />}
      {tab === 'warehouse' && <WarehousePanel />}
      {tab === 'lookup' && <UnitLookupPanel />}
    </main>
  );
}
