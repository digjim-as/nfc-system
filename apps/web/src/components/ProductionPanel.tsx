import { useEffect, useState, type FormEvent } from 'react';
import { listProductionOrders, listProducts, registerProduction } from '../data/core';
import { errorMessage } from '../data/errors';
import { buildCustomerUrl } from '../data/production';
import type { Product, ProductionOrder } from '../data/types';

export default function ProductionPanel() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<ProductionOrder[]>([]);
  const [uid, setUid] = useState('');
  const [productId, setProductId] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [productionOrderId, setProductionOrderId] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    listProducts()
      .then((data) => {
        if (active) setProducts(data);
      })
      .catch((error) => {
        if (active) setMessage(errorMessage(error));
      });
    listProductionOrders()
      .then((data) => {
        if (active) setOrders(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const unitId = crypto.randomUUID();
      const baseUrl = new URL(`${import.meta.env.BASE_URL}customer/`, window.location.origin).toString();
      await registerProduction({
        uid: uid.trim(),
        unitId,
        customerUrl: buildCustomerUrl(baseUrl, unitId),
        productId,
        serialNumber: serialNumber.trim(),
        productionOrderId: productionOrderId || undefined,
      });
      setMessage(`Produktion registreret. Enheds-id: ${unitId}`);
      setUid('');
      setSerialNumber('');
      setProductionOrderId('');
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const availableOrders = orders.filter((order) => !productId || order.productId === productId);

  return (
    <section className="panel">
      <h2>Produktion</h2>
      <p>Web registrerer produktionen med manuelt UID. Fysisk skrivning og låsning af NFC-brikken understøttes ikke i standardbrowsere.</p>
      <form onSubmit={submit}>
        <label htmlFor="production-uid">Brikkens UID</label>
        <input id="production-uid" value={uid} onChange={(event) => setUid(event.target.value)} required />
        <label htmlFor="production-product">Produkt</label>
        <select id="production-product" value={productId} onChange={(event) => setProductId(event.target.value)} required>
          <option value="">Vælg produkt</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>{product.name} ({product.sku})</option>
          ))}
        </select>
        <label htmlFor="production-serial">Serienummer</label>
        <input id="production-serial" value={serialNumber} onChange={(event) => setSerialNumber(event.target.value)} required />
        <label htmlFor="production-order">Produktionsordre (valgfri)</label>
        <select id="production-order" value={productionOrderId} onChange={(event) => setProductionOrderId(event.target.value)}>
          <option value="">Ingen</option>
          {availableOrders.map((order) => (
            <option key={order.id} value={order.id}>{order.orderNumber} ({order.producedCount}/{order.quantity})</option>
          ))}
        </select>
        <button type="submit" disabled={busy || !uid || !productId || !serialNumber}>
          {busy ? 'Registrerer …' : 'Registrer produktion'}
        </button>
      </form>
      {message && <p role="status">{message}</p>}
    </section>
  );
}
