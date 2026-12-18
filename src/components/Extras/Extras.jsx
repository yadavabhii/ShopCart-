import React,{useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {FiHeart,FiStar,FiCheck,FiTruck} from 'react-icons/fi';
import {api,money} from '../../api';
import {useAccount} from '../../Context/AccountContext';
import './extras.css';
export function SaveProduct({id}){
  const {user,checking}=useAccount();
  const [saved,setSaved]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  useEffect(()=>{let active=true;setSaved(false);setError('');if(user)api('/wishlist').then(r=>{if(active)setSaved(r.ids.includes(id));}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[id,user]);
  const change=async()=>{setBusy(true);setError('');try{const r=await api('/wishlist/'+id,saved?{method:'DELETE'}:{method:'PUT',body:{}});setSaved(r.ids.includes(id));}catch(e){setError(e.message);}finally{setBusy(false);}};
  return <div className="ex-save">{checking?null:user?<button className="ac-secondary" aria-pressed={saved} onClick={change} disabled={busy}><FiHeart fill={saved?'currentColor':'none'}/>{saved?'Saved to wishlist':'Save to wishlist'}</button>:<Link className="ac-secondary" to="/login"><FiHeart/> Sign in to save</Link>}{error&&<p role="alert" className="ac-error">{error}</p>}</div>;
}
export function Reviews({id}){
  const {user}=useAccount();
  const [data,setData]=useState(null),[rating,setRating]=useState(5),[comment,setComment]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const load=async()=>{const d=await api('/products/'+id+'/reviews');setData(d);setRating(d.mine?.rating||5);setComment(d.mine?.comment||'');};
  useEffect(()=>{let active=true;setData(null);setError('');api('/products/'+id+'/reviews').then(d=>{if(active){setData(d);setRating(d.mine?.rating||5);setComment(d.mine?.comment||'');}}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[id,user]);
  const action=async(e,remove=false)=>{e.preventDefault();setBusy(true);setError('');try{await api('/products/'+id+'/reviews',remove?{method:'DELETE'}:{method:'PUT',body:{rating,comment}});await load();}catch(e){setError(e.message);}finally{setBusy(false);}};
  return <section className="ac-shell ex-reviews"><h2>Customer reviews</h2>{error&&<p className="ac-error" role="alert">{error}</p>}{!data?<p>Loading reviews…</p>:<><div className="ex-review-summary"><FiStar/>{data.average.toFixed(1)} / 5 <span>({data.count} reviews)</span></div><p className="ac-note">Reviews from account purchases, including demonstration orders.</p>{data.reviews.map(r=><article className="ex-review" key={r._id}><strong>{'★'.repeat(r.rating)}{'☆'.repeat(5-r.rating)}</strong><small>Verified account purchase · {new Date(r.updatedAt).toLocaleDateString('en-IN')}</small><p>{r.comment}</p></article>)}{!data.count&&<p>No reviews yet.</p>}{user&&data.eligible?<form className="ac-form ex-review-form" onSubmit={action}><h3>{data.mine?'Edit your review':'Write a review'}</h3><label>Rating<select value={rating} onChange={e=>setRating(Number(e.target.value))}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} stars</option>)}</select></label><label>Review<textarea required maxLength={500} rows={3} value={comment} onChange={e=>setComment(e.target.value)}/></label><button className="ac-primary" disabled={busy}>Save review</button>{data.mine&&<button className="ac-secondary" type="button" disabled={busy} onClick={e=>action(e,true)}>Delete my review</button>}</form>:<p className="ac-note">{user?'Purchase this product through your account to write a review.':<Link to="/login">Sign in to write a review after purchase.</Link>}</p>}</>}</section>;
}
const stages=['placed','packed','shipped','delivered'];
export function Shipment({order,onUpdate}){
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const current=order.shipmentStatus||'placed',index=stages.indexOf(current),paid=['demo_paid','test_paid','live_paid'].includes(order.status);
  const advance=async()=>{setBusy(true);setError('');try{const result=await api('/admin/orders/'+order.id+'/shipment',{method:'PATCH',body:{status:stages[index+1]}});onUpdate(result);}catch(e){setError(e.message);}finally{setBusy(false);}};
  return <div className="ex-shipment"><h4><FiTruck/> {order.mode==='razorpay_live'?'Order tracking':'Demo / test order tracking'}</h4><div className="ex-stages">{stages.map((s,i)=><div key={s} className={i<=index&&paid?'done':''}>{i<=index&&paid?<FiCheck/>:<span className="ex-dot"/>}<span>{s}</span></div>)}</div>{!paid&&<small>Awaiting payment confirmation.</small>}{onUpdate&&paid&&index<3&&<button className="ac-secondary" disabled={busy} onClick={advance}>Mark {stages[index+1]}</button>}{error&&<p className="ac-error" role="alert">{error}</p>}</div>;
}
export function Analytics({orders}){
  const modes=[['demo','Demo'],['razorpay_test','Test'],['razorpay_live','Live']];
  const values=modes.map(([mode,label])=>({label,amount:orders.filter(o=>o.mode===mode&&['demo_paid','test_paid','live_paid'].includes(o.status)).reduce((a,o)=>a+o.amount,0)/100}));
  const max=Math.max(1,...values.map(v=>v.amount));
  return <section className="ac-panel ex-analytics"><h2>Payment totals by mode</h2><p className="ac-note">Latest {orders.length} orders (up to 100). Recorded paid amounts, not net revenue. Demo and test are not actual sales.</p>{values.map(v=><div key={v.label} className="ex-chart-row"><span>{v.label}</span><div className="ex-bar-track"><div className={'ex-bar '+v.label.toLowerCase()} style={{width:(v.amount/max*100)+'%'}}/></div><strong>{money(v.amount)}</strong></div>)}</section>;
}
