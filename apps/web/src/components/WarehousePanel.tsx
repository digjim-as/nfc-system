import { useState, type FormEvent } from 'react';
import { registerStock } from '../data/core';
import { errorMessage } from '../data/errors';

export default function WarehousePanel() {
  const [unitId, setUnitId] = useState('');
  const [location, setLocation] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await registerStock(unitId.trim(), location.trim());
      setMessage('Lager registreret');
      setUnitId('');
      setLocation('');
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <h2>Lager</h2>
      <form onSubmit={submit}>
        <label htmlFor="warehouse-unit">Enheds-id</label>
        <input id="warehouse-unit" value={unitId} onChange={(event) => setUnitId(event.target.value)} required />
        <label htmlFor="warehouse-location">Placering</label>
        <input id="warehouse-location" value={location} onChange={(event) => setLocation(event.target.value)} required />
        <button type="submit" disabled={busy || !unitId || !location}>
          {busy ? 'Registrerer …' : 'Registrer på lager'}
        </button>
      </form>
      {message && <p role="status">{message}</p>}
    </section>
  );
}
