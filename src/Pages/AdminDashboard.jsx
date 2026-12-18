import React,{useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {FiEdit2,FiTrash2,FiPlus,FiPackage,FiRefreshCw} from 'react-icons/fi';
import {api,money} from '../api';
import {useAccount} from '../Context/AccountContext';
import {OrderList} from './AccountOrders';
import {Analytics} from '../components/Extras/Extras';
import './account.css';
const initial={name:'',category:'men',image:'',new_price:'',old_price:'',sizes:'S, M, L, XL'};
const fromProduct=p=>({name:p.name,category:p.category,image:p.image,new_price:p.new_price,old_price:p.old_price,sizes:p.sizes.join(', ')});
export default function AdminDashboard(){
  const {user,checking}=useAccount();
  const [products,setProducts]=useState([]);
  const [orders,setOrders]=useState([]);
  const [form,setForm]=useState(initial);
  const [editing,setEditing]=useState(null);
  const [tab,setTab]=useState('products');
  const [query,setQuery]=useState('');
  const [busy,setBusy]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  const [confirmId,setConfirmId]=useState(null);
  async function refresh(){
    setBusy(true);setError('');
    try{const [p,o]=await Promise.all([api('/products'),api('/admin/orders')]);setProducts(p);setOrders(o);setLoaded(true);}
    catch(e){setError(e.message);}finally{setBusy(false);}
  }
  useEffect(()=>{if(user?.role!=='admin')return;let active=true;setProducts([]);setOrders([]);setLoaded(false);setBusy(true);
    Promise.all([api('/products'),api('/admin/orders')]).then(([p,o])=>{if(active){setProducts(p);setOrders(o);setLoaded(true);}}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setBusy(false);});
    return()=>{active=false;};
  },[user]);
  const change=e=>setForm(f=>({...f,[e.target.name]:e.target.value}));
  const cancel=()=>{setEditing(null);setForm(initial);};
  async function save(e){
    e.preventDefault();setBusy(true);setError('');setMessage('');
    try{
      const body={...form,new_price:Number(form.new_price),old_price:Number(form.old_price),sizes:form.sizes.split(',').map(s=>s.trim()).filter(Boolean)};
      const result=await api(editing?'/admin/products/'+editing:'/admin/products',{method:editing?'PUT':'POST',body});
      setProducts(p=>editing?p.map(x=>x.id===editing?result:x):[...p,result]);setMessage(editing?'Product updated.':'Product added.');cancel();
    }catch(err){setError(err.message);}finally{setBusy(false);}
  }
  async function remove(id){
    setBusy(true);setError('');setMessage('');
    try{await api('/admin/products/'+id,{method:'DELETE'});setProducts(p=>p.filter(x=>x.id!==id));setMessage('Product removed from catalog.');if(editing===id)cancel();}
    catch(e){setError(e.message);}finally{setBusy(false);setConfirmId(null);}
  }
  if(checking)return <main className="ac-shell">Checking access…</main>;
  if(user?.role!=='admin')return <main className="ac-shell"><h1>Administrator access required</h1><p>Sign in with an authorized account.</p><Link to="/login" className="ac-primary">Go to account</Link></main>;
  const results=products.filter(p=>p.name.toLowerCase().includes(query.toLowerCase())||String(p.id).includes(query));
  return <main className="ac-shell ac-dashboard">
    <div className="ac-dashboard-head"><div><p className="ac-label">SHOPCART ADMIN</p><h1>Store dashboard</h1></div><button className="ac-secondary" onClick={refresh} disabled={busy}><FiRefreshCw/> Refresh</button></div>
    <div className="ac-stats"><div><span>Catalog products</span><strong>{loaded?products.length:'—'}</strong></div><div><span>Recent orders (max 100)</span><strong>{loaded?orders.length:'—'}</strong></div><div><span>Recent paid orders (all modes)</span><strong>{loaded?orders.filter(o=>['demo_paid','test_paid','live_paid'].includes(o.status)).length:'—'}</strong></div></div>
    {loaded&&<Analytics orders={orders}/>}
    <div className="ac-tabs"><button className={tab==='products'?'active':''} onClick={()=>setTab('products')}><FiPlus/> Products</button><button className={tab==='orders'?'active':''} onClick={()=>setTab('orders')}><FiPackage/> Orders</button></div>
    {message&&<p role="status" className="ac-success">{message} Refresh the public catalog to see changes.</p>}{error&&<p role="alert" className="ac-error">{error}</p>}
    {tab==='orders'?<><h2>Recent orders</h2><p className="ac-note">Read-only payment status. No manual payment confirmation or refunds from this dashboard.</p>{busy&&!loaded?'Loading…':<OrderList orders={orders} onUpdate={patch=>setOrders(prev=>prev.map(o=>o.id===patch.id?{...o,...patch}:o))}/>}</>:
      <div className="ac-admin-grid"><section className="ac-panel"><h2>{editing?'Edit product':'Add product'}</h2><form className="ac-form" onSubmit={save}>
        <label>Name<input name="name" required maxLength={150} value={form.name} onChange={change}/></label>
        <label>Category<select name="category" value={form.category} onChange={change}><option value="men">Men</option><option value="women">Women</option><option value="kid">Kids</option></select></label>
        <label>Image (HTTPS URL or product_N.png)<input name="image" required value={form.image} onChange={change}/></label>
        <div className="ac-field-row"><label>Selling price (₹)<input type="number" min="1" step="0.01" max="100000" name="new_price" required value={form.new_price} onChange={change}/></label><label>Original price (₹)<input type="number" min="1" step="0.01" max="100000" name="old_price" required value={form.old_price} onChange={change}/></label></div>
        <label>Sizes, comma separated<input name="sizes" required value={form.sizes} onChange={change}/></label>
        <button className="ac-primary" disabled={busy}>{editing?'Save changes':'Add product'}</button>{editing&&<button type="button" className="ac-secondary" onClick={cancel} disabled={busy}>Cancel edit</button>}
      </form></section><section className="ac-panel"><h2>Manage products</h2><input className="ac-input" aria-label="Search admin products" placeholder="Search name or ID" value={query} onChange={e=>setQuery(e.target.value)}/>
        <div className="ac-product-list">{results.map(p=><div className="ac-product-row" key={p.id}><div><strong>{p.name}</strong><small>#{p.id} · {p.category} · {money(p.new_price)}</small></div><button aria-label={'Edit '+p.name} disabled={busy} onClick={()=>{setEditing(p.id);setForm(fromProduct(p));setMessage('');}}><FiEdit2/></button><button aria-label={'Delete '+p.name} disabled={busy} onClick={()=>setConfirmId(p.id)}><FiTrash2/></button></div>)}
        {!results.length&&<p className="ac-note">No matching products.</p>}</div>
        {confirmId!==null&&<div className="ac-error"><p>Remove product #{confirmId}? Existing orders retain their saved item details.</p><button className="ac-primary" onClick={()=>remove(confirmId)} disabled={busy}>Confirm removal</button><button className="ac-secondary" onClick={()=>setConfirmId(null)}>Cancel</button></div>}
      </section></div>}
  </main>;
}
