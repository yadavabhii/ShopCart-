import React,{useContext,useState} from 'react';
import {Link,NavLink,useNavigate} from 'react-router-dom';
import {FiSearch,FiShoppingBag,FiUser,FiMenu,FiX} from 'react-icons/fi';
import {ShopContextData} from '../../Context/ShopContext';
import {useAccount} from '../../Context/AccountContext';
import logo from '../Assets/logo.png';
export default function Navbar(){
  const {getTotalCartItems}=useContext(ShopContextData);
  const {user}=useAccount();
  const [search,setSearch]=useState('');
  const [open,setOpen]=useState(false);
  const navigate=useNavigate();
  const submit=e=>{e.preventDefault();navigate('/search?q='+encodeURIComponent(search.trim()));setOpen(false);};
  return <header className="sf-header"><div className="sf-nav">
    <Link className="sf-brand" to="/" onClick={()=>setOpen(false)}><img src={logo} alt=""/><span>ShopCart<span>.</span></span></Link>
    <button className="sf-menu-toggle" aria-label={open?'Close menu':'Open menu'} aria-expanded={open} onClick={()=>setOpen(o=>!o)}>{open?<FiX/>:<FiMenu/>}</button>
    <nav aria-label="Main navigation" className={'sf-navlinks '+(open?'open':'')}>{[['/','Shop'],['/mens','Men'],['/womens','Women'],['/kids','Kids']].map(([route,label])=><NavLink key={route} end={route==='/'} to={route} onClick={()=>setOpen(false)}>{label}</NavLink>)}</nav>
    <form className="sf-navsearch" onSubmit={submit}><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search for styles, products…" aria-label="Search entire store"/><button aria-label="Search"><FiSearch/></button></form>
    <div className="sf-nav-actions"><Link to="/login" aria-label={user?'My account':'Sign in'}><FiUser/><span>{user?'Account':'Sign in'}</span></Link><Link to="/cart" aria-label={'Bag, '+getTotalCartItems()+' items'} className="sf-bag"><FiShoppingBag/><span>Bag</span><b>{getTotalCartItems()}</b></Link></div>
  </div></header>;
}
