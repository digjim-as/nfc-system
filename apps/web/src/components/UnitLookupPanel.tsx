import { useState, type FormEvent } from 'react';
import { listUnitEvents, lookupUnit } from '../data/core';
import { errorMessage } from '../data/errors';
import { formatDate, formatDateTime } from '../data/format';
import type { UnitEvent, UnitLookup } from '../data/types';

export default function UnitLookupPanel() {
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
    <section className="panel">
      <h2>Opslag</h2>
      <form onSubmit={search}>
        <label htmlFor="lookup-uid">Brikkens UID</label>
        <input id="lookup-uid" value={uid} onChange={(event) => setUid(event.target.value)} required />
        <button type="submit" disabled={busy}>{busy ? 'Slår op …' : 'Slå op'}</button>
      </form>
      {message && <p role="alert">{message}</p>}
      {unit && (
        <div className="result">
          <h3>{unit.productName}</h3>
          <dl>
            <dt>Serienummer</dt><dd>{unit.serialNumber}</dd>
            <dt>Status</dt><dd>{unit.unitStatus}</dd>
            <dt>Produktionsdato</dt><dd>{formatDate(unit.productionDate)}</dd>
            <dt>Placering</dt><dd>{unit.location ?? 'Ikke registreret'}</dd>
          </dl>
          <h3>Hændelser</h3>
          <ul>
            {events.map((event) => (
              <li key={event.eventId}>
                {formatDateTime(event.occurredAt)} · {event.type} · {event.actorName}
                {event.location ? ` · ${event.location}` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
