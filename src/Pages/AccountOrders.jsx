import React,{useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {useAccount} from '../Context/AccountContext';
import {api,money} from '../api';
import './account.css';
import {Shipment} from '../components/Extras/Extras';
export function OrderList({orders,onUpdate}){
  if(!orders.length)return <p className="ac-note">No orders found.</p>;
  return <div className="ac-orders">{orders.map(o=><article key={o.id} className="ac-order">
    <div className="ac-order-head"><div><strong>Order #{o.id.slice(-8).toUpperCase()}</strong><small>{o.createdAt?new Date(o.createdAt).toLocaleString('en-IN'):''}</small></div><span className={'ac-status '+(o.status==='pending'?'pending':'paid')}>{({pending:'Payment pending',demo_paid:'Demo paid',test_paid:'Test paid',live_paid:'Live payment verified'})[o.status]||o.status}</span></div>
    <div>{o.items.map((p,i)=><p key={p.productId+':'+p.size+':'+i}>{p.name} · {p.size} × {p.quantity} <span>{money(p.unitAmount*p.quantity/100)}</span></p>)}</div>
    <Shipment order={o} onUpdate={onUpdate}/><div className="ac-order-total"><span>{o.mode==='demo'?'Demo order — no real payment':o.mode==='razorpay_live'?'Live order':'Test order'}</span><strong>{money(o.amount/100)}</strong></div>
  </article>)}</div>;
}
export default function AccountOrders(){
  const {user,checking}=useAccount();
  const [orders,setOrders]=useState([]);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);
  useEffect(()=>{if(!user)return;let active=true;setOrders([]);setLoading(true);setError('');
    api('/my-orders').then(data=>{if(active)setOrders(data);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[user]);
  if(checking)return <main className="ac-shell">Checking account…</main>;
  if(!user)return <main className="ac-shell"><h1>My orders</h1><p>Sign in to view orders placed through your account.</p><Link className="ac-primary" to="/login">Sign in</Link></main>;
  return <main className="ac-shell"><div className="ac-title"><h1>My orders</h1><p>Orders placed while signed in. Guest orders are not automatically linked.</p></div>{error&&<p role="alert" className="ac-error">{error}</p>}{loading?'Loading orders…':<OrderList orders={orders}/>}<Link to="/" className="ac-link">Continue shopping →</Link></main>;
}
