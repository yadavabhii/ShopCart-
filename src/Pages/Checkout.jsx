import React, { useContext, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShopContextData } from '../Context/ShopContext';
import { api, money } from '../api';
const CACHE = 'shopcart-pending-v2';
function readPending() { try { return JSON.parse(sessionStorage.getItem(CACHE) || 'null'); } catch { return null; } }
function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = resolve; script.onerror = () => { script.remove(); reject(new Error('Unable to load Razorpay checkout.')); };
    document.head.appendChild(script);
  });
}
const fields = [['name', 'Full name', 'text', 100], ['email', 'Email', 'email', 150], ['phone', 'Mobile number', 'tel', 10], ['address', 'Full delivery address', 'text', 300], ['city', 'City', 'text', 100], ['pincode', 'PIN code', 'text', 6]];
export default function Checkout() {
  const { cartLines, getTotalCartAmount, clearPurchased, loading } = useContext(ShopContextData);
  const [customer, setCustomer] = useState({ name: '', email: '', phone: '', address: '', city: '', pincode: '' });
  const [pending, setPending] = useState(readPending);
  const [receipt, setReceipt] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const lock = useRef(false);
  const complete = (result) => {
    if (result.status === 'pending') { setMessage('Payment is still pending. Check again or reopen checkout.'); return; }
    sessionStorage.removeItem(CACHE);
    setPending(null); setReceipt(result); clearPurchased(result.items); setMessage('');
  };
  const action = async (fn) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setMessage('');
    try { await fn(); } catch (error) { setMessage(error.message || 'Payment could not be completed.'); }
    finally { lock.current = false; setBusy(false); }
  };
  const create = event => {
    event.preventDefault();
    action(async () => {
      const order = await api('/orders', { body: { customer, items: cartLines.map(l => ({ productId: l.product.id, size: l.size, quantity: l.quantity })) } });
      sessionStorage.setItem(CACHE, JSON.stringify(order)); setPending(order);
      if (order.mode === 'razorpay_test') await launchUPI(order);
    });
  };
  const payDemo = result => action(async () => complete(await api('/orders/' + pending.id + '/demo', { token: pending.token, body: { result } })));
  const check = () => action(async () => complete(await api('/orders/' + pending.id + '/status', { token: pending.token, body: {} })));
  const launchUPI = async order => {
    await loadRazorpay();
    await new Promise((resolve, reject) => {
      const checkout = new window.Razorpay({
        key: order.keyId, order_id: order.gatewayOrderId, amount: order.amount, currency: 'INR',
        name: 'ShopCart', description: 'Clothing order — TEST MODE', theme: { color: '#ff4141' },
        config: { display: { blocks: { upi: { name: 'Pay with UPI', instruments: [{ method: 'upi' }] } }, sequence: ['block.upi'], preferences: { show_default_blocks: false } } },
        handler: async response => {
          try { complete(await api('/orders/' + order.id + '/verify', { token: order.token, body: response })); resolve(); }
          catch (error) { reject(error); }
        },
        modal: { ondismiss: () => { setMessage('Checkout closed. Check payment status before retrying.'); resolve(); } }
      });
      checkout.on('payment.failed', () => setMessage('Test payment failed. Retry in Razorpay or close the checkout.'));
      checkout.open();
    });
  };
  const openUPI = () => action(() => launchUPI(pending));
  if (receipt) return <main className="sc-checkout sc-confirmation"><div className="sc-panel"><div className="sc-checkmark">✓</div><h1>{receipt.status === 'demo_paid' ? 'Demo order complete' : 'Test payment verified'}</h1><p>No real money was charged.</p><p>Order ID: {receipt.id}</p><p>Payment ID: {receipt.paymentId}</p>{receipt.items.map(i => <p key={i.productId + ':' + i.size}>{i.name} · {i.size} × {i.quantity}</p>)}<h2>{money(receipt.amount / 100)}</h2><Link className="sc-primary" to="/">Continue shopping</Link></div></main>;
  return <main className="sc-checkout">
    <Link to="/cart">← Back to cart</Link><h1>Checkout</h1>
    <p className="sc-test-banner">Test checkout only · No real money will be charged. Use fictional delivery details.</p>
    {message && <p className="sc-message" role="status">{message}</p>}
    {pending ? <section className="sc-panel sc-payment">
      <h2>{pending.mode === 'demo' ? 'Simulated UPI payment' : 'Razorpay • UPI test mode'}</h2><p>Order: {pending.id}</p><h2>{money(pending.amount / 100)}</h2>
      {pending.items.map(i => <p key={i.productId + ':' + i.size}>{i.name} · Size {i.size} × {i.quantity}</p>)}
      {pending.mode === 'demo' ? <>
        <p>This local simulation does not connect to any UPI app or Razorpay.</p>
        <button disabled={busy} className="sc-primary" onClick={() => payDemo('success')}>Simulate successful UPI payment</button>
        <button disabled={busy} className="sc-secondary" onClick={() => payDemo('failure')}>Simulate failure</button>
      </> : <>
        <p>Use Razorpay test UPI ID success@razorpay or failure@razorpay. Do not enter a real UPI PIN.</p>
        <button disabled={busy} className="sc-primary" onClick={openUPI}>Pay with UPI</button>
      </>}
      <button disabled={busy} className="sc-secondary" onClick={check}>Check payment status</button>
      <button disabled={busy} className="sc-secondary" onClick={() => action(async () => { const result = await api('/orders/' + pending.id + '/status', { token: pending.token, body: {} }); if (result.status !== 'pending') { complete(result); return; } sessionStorage.removeItem(CACHE); setPending(null); setMessage('Unpaid test order left pending. You can create another test order.'); })}>Leave unpaid test order</button>
    </section> : loading ? <p>Loading cart…</p> : !cartLines.length ? <p>Your cart is empty. <Link to="/">Shop now</Link></p> : <div className="sc-checkout-grid">
      <form className="sc-panel sc-address" onSubmit={create}><h2>Delivery details</h2>
        {fields.map(([key, label, type, max]) => <label key={key}>{label}<input value={customer[key]} type={type} required maxLength={max} pattern={key === 'phone' ? '[0-9]{10}' : key === 'pincode' ? '[1-9][0-9]{5}' : undefined} onChange={e => setCustomer({ ...customer, [key]: e.target.value })} /></label>)}
        <button type="submit" disabled={busy} className="sc-primary">{busy ? 'Creating order…' : 'Continue to UPI payment'}</button>
      </form>
      <aside className="sc-panel"><h2>Order summary</h2>{cartLines.map(l => <div className="sc-summary-line" key={l.key}><img src={l.product.image} alt="" /><div>{l.product.name}<small>Size {l.size} · Qty {l.quantity}</small></div><strong>{money(l.product.new_price * l.quantity)}</strong></div>)}<p>Shipping: Free</p><h2>Total {money(getTotalCartAmount())}</h2></aside>
    </div>}
  </main>;
}
