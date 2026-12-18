import React,{useState} from 'react';
import {Link} from 'react-router-dom';
import {FiUser,FiPackage,FiLogOut,FiSettings} from 'react-icons/fi';
import {useAccount} from '../Context/AccountContext';
import './account.css';
export default function LoginSignup(){
  const {user,checking,accountError,refresh,authenticate,logout}=useAccount();
  const [mode,setMode]=useState('login');
  const [form,setForm]=useState({name:'',email:'',password:''});
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const change=e=>setForm(f=>({...f,[e.target.name]:e.target.value}));
  async function submit(e){
    e.preventDefault();setBusy(true);setError('');
    try{await authenticate(mode,mode==='register'?form:{email:form.email,password:form.password});setForm(f=>({...f,password:''}));}
    catch(err){setError(err.message);}finally{setBusy(false);}
  }
  async function signout(){setBusy(true);setError('');try{await logout();}catch(e){setError(e.message);}finally{setBusy(false);}}
  if(checking)return <main className="ac-shell"><p role="status">Checking your account…</p></main>;
  if(user)return <main className="ac-shell ac-account"><div className="ac-title"><div className="ac-avatar"><FiUser/></div><h1>Welcome, {user.name}</h1><p>{user.email}</p></div>
    {error&&<p className="ac-error" role="alert">{error}</p>}
    <div className="ac-action-grid"><Link to="/orders"><FiPackage/><strong>My orders</strong><span>View order history and payment status</span></Link><Link to="/wishlist"><strong>Wishlist</strong><span>View saved styles</span></Link>{user.role==='admin'&&<Link to="/admin"><FiSettings/><strong>Admin dashboard</strong><span>Manage catalog and view orders</span></Link>}<button onClick={signout} disabled={busy}><FiLogOut/><strong>Sign out</strong><span>End this session</span></button></div><Link className="ac-link" to="/">Continue shopping →</Link></main>;
  return <main className="ac-shell ac-auth"><section className="ac-panel"><div className="ac-title"><h1>{mode==='register'?'Create your account':'Welcome back'}</h1><p>{mode==='register'?'Register for order history and a personal account.':'Sign in to view your orders.'}</p></div>
    {accountError&&<p className="ac-error">{accountError} <button className="ac-inline" onClick={refresh}>Retry</button></p>}
    {error&&<p role="alert" className="ac-error">{error}</p>}
    <form className="ac-form" onSubmit={submit}>
      {mode==='register'&&<label>Full name<input name="name" autoComplete="name" required minLength={2} maxLength={80} value={form.name} onChange={change}/></label>}
      <label>Email<input name="email" type="email" autoComplete="email" required maxLength={150} value={form.email} onChange={change}/></label>
      <label>Password<input name="password" type="password" required minLength={mode==='register'?15:undefined} maxLength={128} autoComplete={mode==='register'?'new-password':'current-password'} value={form.password} onChange={change}/>{mode==='register'&&<small>Use a unique password of at least 15 characters.</small>}</label>
      <button className="ac-primary" disabled={busy}>{busy?'Please wait…':mode==='register'?'Create account':'Sign in'}</button>
    </form>
    <p className="ac-switch">{mode==='register'?'Already registered?':'New to ShopCart?'} <button className="ac-inline" onClick={()=>{setMode(mode==='login'?'register':'login');setError('');}}>{mode==='register'?'Sign in':'Create an account'}</button></p>
    <Link className="ac-link" to="/">Continue as guest</Link>
    <p className="ac-note">College demonstration. Use fictional delivery details and a unique demo password.</p>
  </section><aside className="ac-auth-art"><div><span>SHOPCART</span><h2>Your style.<br/>Your account.</h2><p>Keep track of your shopping in one place.</p></div></aside></main>;
}
