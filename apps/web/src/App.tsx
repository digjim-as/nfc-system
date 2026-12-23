import { useEffect, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { getSupabaseClient } from './data/client';
import { listUnitEvents, lookupUnit } from './data/core';
import { DataError } from './data/errors';
import type { UnitEvent, UnitLookup } from './data/types';
import './styles.css';

function errorMessage(error: unknown): string {
  return error instanceof DataError ? error.message : 'Der opstod en fejl. Prøv igen.';
}

function UnitLookupPanel() {
  const [uid, setUid] = useState('');
  const [unit, setUnit] = useState<UnitLookup | null>(null);
  const [events, setEvents] = useState<UnitEvent[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function search(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const result = await lookupUnit(uid.trim());
      setUnit(result);
      setEvents(await listUnitEvents(result.unitId));
    } catch (error) {
      setUnit(null);
      setEvents([]);
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h2>Opslag</h2>
      <form onSubmit={search}>
        <label htmlFor="uid">Brikkens UID</label>
        <input id="uid" value={uid} onChange={(event) => setUid(event.target.value)} required />
        <button type="submit" disabled={busy}>{busy ? 'Slår op …' : 'Slå op'}</button>
      </form>
      {message && <p role="alert">{message}</p>}
      {unit && (
        <div className="result">
          <h3>{unit.productName}</h3>
          <dl>
            <dt>Serienummer</dt><dd>{unit.serialNumber}</dd>
            <dt>Status</dt><dd>{unit.unitStatus}</dd>
            <dt>Produktionsdato</dt><dd>{unit.productionDate}</dd>
            <dt>Placering</dt><dd>{unit.location ?? 'Ikke registreret'}</dd>
          </dl>
          <h3>Hændelser</h3>
          <ul>
            {events.map((event) => (
              <li key={event.eventId}>
                {event.occurredAt} · {event.type} · {event.actorName}
                {event.location ? ` · ${event.location}` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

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
      <UnitLookupPanel />
    </main>
  );
}
