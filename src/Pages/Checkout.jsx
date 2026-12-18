import React,{useContext,useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {ShopContextData} from '../Context/ShopContext';
import {api,money} from '../api';
const CACHE='shopcart-pending-v2', ATTEMPT='shopcart-checkout-attempt';
const gatewayMode=m=>m==='razorpay_test'||m==='razorpay_live';
function readPending(){try{return JSON.parse(sessionStorage.getItem(CACHE)||'null');}catch{return null;}}
function attemptToken(){
  let token=sessionStorage.getItem(ATTEMPT);
  if(!token){token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');sessionStorage.setItem(ATTEMPT,token);}
  return token;
}
function loadRazorpay(){
  if(window.Razorpay)return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src='https://checkout.razorpay.com/v1/checkout.js';
    script.onload=()=>window.Razorpay?resolve():reject(new Error('Razorpay unavailable.'));
    script.onerror=()=>{script.remove();reject(new Error('Unable to load Razorpay checkout.'));};
    document.head.appendChild(script);
  });
}
const fields=[['name','Full name','text',100],['email','Email','email',150],['phone','Mobile number','tel',10],['address','Full delivery address','text',300],['city','City','text',100],['pincode','PIN code','text',6]];
export default function Checkout(){
  const {cartLines,getTotalCartAmount,clearPurchased,loading}=useContext(ShopContextData);
  const [customer,setCustomer]=useState({name:'',email:'',phone:'',address:'',city:'',pincode:''});
  const [pending,setPending]=useState(readPending);
  const [receipt,setReceipt]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const [mode,setMode]=useState(null),[confirmLive,setConfirmLive]=useState(false),[recover,setRecover]=useState(()=>!!sessionStorage.getItem(ATTEMPT));
  const lock=useRef(false), completed=useRef(new Set());
  useEffect(()=>{
    let active=true;
    api('/health').then(r=>{if(active&&r.ok&&['demo','razorpay_test','razorpay_live'].includes(r.mode))setMode(r.mode);else if(active)setMessage('Backend not ready.');}).catch(()=>{if(active)setMessage('Cannot reach backend. Start it and refresh.');});
    return()=>{active=false;};
  },[]);
  const shownMode=pending?.mode||receipt?.mode||mode;
  const live=shownMode==='razorpay_live';
  const complete=result=>{
    const paid={demo:'demo_paid',razorpay_test:'test_paid',razorpay_live:'live_paid'}[result.mode];
    if(result.status!==paid){setMessage('Payment is pending. Check status before retrying; do not pay a second time if debited.');return false;}
    if(completed.current.has(result.id))return true;
    completed.current.add(result.id);sessionStorage.removeItem(CACHE);sessionStorage.removeItem(ATTEMPT);
    setRecover(false);setPending(null);setReceipt(result);clearPurchased(result.items);setMessage('');return true;
  };
  const action=async fn=>{
    if(lock.current)return;
    lock.current=true;setBusy(true);setMessage('');
    try{await fn();}catch(error){setMessage(error.message||'Payment unavailable. Check status before retrying.');}
    finally{lock.current=false;setBusy(false);}
  };
  const status=order=>api('/orders/'+order.id+'/status',{token:order.token,body:{}});
  const launchUPI=async order=>{
    if(order.mode!==mode)throw Error('Order belongs to another payment mode. Contact merchant if needed.');
    const checked=await status(order);
    if(checked.status!=='pending'){complete(checked);return;}
    if(!checked.retryAllowed)throw Error('A payment may be in progress. Check status later; do not pay again if debited.');
    await loadRazorpay();
    await new Promise((resolve,reject)=>{
      const checkout=new window.Razorpay({
        key:order.keyId,order_id:order.gatewayOrderId,amount:order.amount,currency:order.currency,
        name:'ShopCart',description:order.mode==='razorpay_live'?'Clothing order — real payment':'Clothing order — TEST MODE',theme:{color:'#ff4141'},
        config:{display:{blocks:{upi:{name:'Pay with UPI',instruments:[{method:'upi'}]}},sequence:['block.upi'],preferences:{show_default_blocks:false}}},
        handler:async response=>{
          try{complete(await api('/orders/'+order.id+'/verify',{token:order.token,body:response}));resolve();}
          catch(error){reject(error);}
        },
        modal:{ondismiss:()=>{setMessage('Checkout closed. Check payment status before retrying.');resolve();}}
      });
      checkout.on('payment.failed',()=>setMessage('Payment attempt failed. Check status before retrying if money was debited.'));
      checkout.open();
    });
  };
  const create=event=>{
    event.preventDefault();
    action(async()=>{
      if(!mode)throw Error('Payment mode unavailable.');
      if(mode==='razorpay_live'&&!confirmLive)throw Error('Confirm the real payment amount.');
      const token=attemptToken();setRecover(true);
      const order=await api('/orders',{body:{checkoutToken:token,expectedMode:mode,confirmLive,reviewedAmount:Math.round(getTotalCartAmount()*100),customer,items:cartLines.map(l=>({productId:l.product.id,size:l.size,quantity:l.quantity}))}});
      sessionStorage.setItem(CACHE,JSON.stringify(order));setPending(order);
      if(order.status!=='pending'){complete(order);return;}
      // New live orders show the authoritative total before the shopper opens checkout.
      if(order.mode==='razorpay_test')await launchUPI(order);
    });
  };
  const payDemo=result=>action(async()=>complete(await api('/orders/'+pending.id+'/demo',{token:pending.token,body:{result}})));
  const check=()=>action(async()=>complete(await status(pending)));
  const openUPI=()=>action(()=>launchUPI(pending));
  if(receipt)return <main className="sc-checkout sc-confirmation"><div className="sc-panel"><div className="sc-checkmark">✓</div><h1>{receipt.status==='demo_paid'?'Demo order complete':receipt.status==='live_paid'?'Payment verified':'Test payment verified'}</h1><p>{receipt.mode==='razorpay_live'?'Your UPI payment has been captured.':'No real money was charged.'}</p><p>Order ID: {receipt.id}</p><p>Payment ID: {receipt.paymentId}</p>{receipt.items.map(i=><p key={i.productId+':'+i.size}>{i.name} · {i.size} × {i.quantity}</p>)}<h2>{money(receipt.amount/100)}</h2><Link className="sc-primary" to="/">Continue shopping</Link></div></main>;
  return <main className="sc-checkout">
    <Link to="/cart">← Back to cart</Link><h1>Checkout</h1>
    <p className="sc-test-banner">{live?'LIVE PAYMENT · Real money will be charged. Review your order before paying.':shownMode?'Test checkout only · No real money will be charged. Use fictional delivery details.':'Checking payment mode…'}</p>
    {message&&<p className="sc-message" role="status">{message}</p>}
    {pending?<section className="sc-panel sc-payment">
      <h2>{pending.mode==='demo'?'Simulated UPI payment':live?'Razorpay • Live UPI payment':'Razorpay • UPI test mode'}</h2><p>Order: {pending.id}</p><h2>{money(pending.amount/100)}</h2>
      {pending.items.map(i=><p key={i.productId+':'+i.size}>{i.name} · Size {i.size} × {i.quantity}</p>)}
      {pending.mode==='demo'?<>
        <p>This local simulation does not connect to any UPI app or Razorpay.</p>
        <button disabled={busy||mode!==pending.mode} className="sc-primary" onClick={()=>payDemo('success')}>Simulate successful UPI payment</button>
        <button disabled={busy||mode!==pending.mode} className="sc-secondary" onClick={()=>payDemo('failure')}>Simulate failure</button>
      </>:<>
        <p>{live?'Real money: pay only once via a supported UPI app or QR offered by Razorpay. Never share your UPI PIN.':'Use success@razorpay or failure@razorpay where offered. Do not use a real UPI PIN.'}</p>
        <button disabled={busy||mode!==pending.mode||!gatewayMode(mode)} className="sc-primary" onClick={openUPI}>{live?'Pay '+money(pending.amount/100)+' with UPI':'Pay with UPI'}</button>
      </>}
      <button disabled={busy} className="sc-secondary" onClick={check}>Check payment status</button>
      {!live&&<button disabled={busy} className="sc-secondary" onClick={()=>action(async()=>{const result=await status(pending);if(result.status!=='pending'){complete(result);return;}sessionStorage.removeItem(CACHE);sessionStorage.removeItem(ATTEMPT);setRecover(false);setPending(null);setMessage('Unpaid test order left pending.');})}>Leave unpaid test order</button>}
      {live&&<p>Keep your order ID. If debited but not confirmed, contact the merchant with this ID rather than creating another order.</p>}
    </section>:loading?<p>Loading cart…</p>:!cartLines.length?<p>Your cart is empty. <Link to="/">Shop now</Link></p>:<div className="sc-checkout-grid">
      <form className="sc-panel sc-address" onSubmit={create}><h2>Delivery details</h2>
        {fields.map(([key,label,type,max])=><label key={key}>{label}<input value={customer[key]} type={type} required maxLength={max} pattern={key==='phone'?'[0-9]{10}':key==='pincode'?'[1-9][0-9]{5}':undefined} onChange={e=>setCustomer({...customer,[key]:e.target.value})}/></label>)}
        {live&&<label style={{display:'flex',alignItems:'center',gap:8}}><input style={{width:'auto'}} type="checkbox" checked={confirmLive} onChange={e=>setConfirmLive(e.target.checked)} required/> I understand this is a real payment of {money(getTotalCartAmount())}.</label>}
        <button type="submit" disabled={busy||!mode||(live&&!confirmLive)} className="sc-primary">{busy?'Creating order…':recover?'Resume order setup':'Continue to UPI payment'}</button>
        {recover&&<><p>If setup failed before any payment screen opened, you can reset this attempt. Do not reset after paying.</p><button type="button" disabled={busy} className="sc-secondary" onClick={()=>{sessionStorage.removeItem(ATTEMPT);setRecover(false);setMessage('Order setup reset. Review details before continuing.');}}>Reset incomplete setup</button></>}
      </form>
      <aside className="sc-panel"><h2>Order summary</h2>{cartLines.map(l=><div className="sc-summary-line" key={l.key}><img src={l.product.image} alt=""/><div>{l.product.name}<small>Size {l.size} · Qty {l.quantity}</small></div><strong>{money(l.product.new_price*l.quantity)}</strong></div>)}<p>Shipping: Free</p><h2>Total {money(getTotalCartAmount())}</h2></aside>
    </div>}
  </main>;
}
