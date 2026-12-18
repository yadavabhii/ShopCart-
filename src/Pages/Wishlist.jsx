import React,{useContext,useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {FiTrash2} from 'react-icons/fi';
import {ShopContextData} from '../Context/ShopContext';
import {useAccount} from '../Context/AccountContext';
import {api} from '../api';
import Item from '../components/Item/Item';
import './account.css';
import '../components/Extras/extras.css';
export default function Wishlist(){
 const {user,checking}=useAccount(),{all_products,loading:catalogLoading}=useContext(ShopContextData);
 const [ids,setIds]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(null);
 useEffect(()=>{let active=true;setIds([]);setError('');setLoading(true);if(user)api('/wishlist').then(r=>{if(active)setIds(r.ids);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[user]);
 const remove=async id=>{setBusy(id);setError('');try{const r=await api('/wishlist/'+id,{method:'DELETE'});setIds(r.ids);}catch(e){setError(e.message);}finally{setBusy(null);}};
 if(checking)return <main className="ac-shell">Checking your account…</main>;
 if(!user)return <main className="ac-shell"><h1>Your wishlist</h1><Link className="ac-primary" to="/login">Sign in</Link></main>;
 return <main className="ac-shell"><div className="ac-title"><h1>Your wishlist</h1><p>Saved styles · {ids.length} items</p></div>{error&&<p role="alert" className="ac-error">{error}</p>}{loading||catalogLoading?<p>Loading saved styles…</p>:ids.length?<div className="sf-grid">{ids.map(id=>{const p=all_products.find(p=>p.id===id);return <div className="ex-wish-card" key={id}>{p?<Item {...p}/>:<p>This product is no longer available.</p>}<button className="ac-secondary" disabled={busy!==null} onClick={()=>remove(id)}><FiTrash2/> Remove</button></div>;})}</div>:<p>Your wishlist is empty. Open a product to save it.</p>}<Link className="ac-link" to="/">Continue shopping →</Link></main>;
}
