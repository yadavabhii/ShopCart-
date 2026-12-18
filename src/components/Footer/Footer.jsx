import React from 'react';
import {Link} from 'react-router-dom';
import logo from '../Assets/logo.png';
export default function Footer(){return <footer className="sf-footer"><div className="sf-footer-inner"><div><Link className="sf-brand" to="/"><img src={logo} alt=""/>ShopCart.</Link><p>Discover styles for men, women and kids.</p></div><div><h3>Collections</h3><Link to="/mens">Men</Link><Link to="/womens">Women</Link><Link to="/kids">Kids</Link></div><div><h3>Shopping</h3><Link to="/search">All products</Link><Link to="/cart">Your bag</Link><Link to="/login">Guest shopping</Link></div><div><h3>About ShopCart</h3><p>College e-commerce demonstration.<br/>No real payments in demo mode.</p></div></div><div className="sf-footer-bottom">© {new Date().getFullYear()} ShopCart</div></footer>;}
