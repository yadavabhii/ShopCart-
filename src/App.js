import React, { useContext, useEffect } from 'react';
import { ShopContextData } from './Context/ShopContext';
import Checkout from './Pages/Checkout';
import './checkout.css';
import './App.css';
import './components/Storefront/storefront.css';
import Navbar from './components/Navbar/Navbar';
import { BrowserRouter, Routes, Route, useLocation, Link } from 'react-router-dom';
import ShopCategory from './Pages/ShopCategory';
import Product from './Pages/Product';
import Cart from './Pages/Cart';
import Shop from './Pages/Shop';
import LoginSignup from './Pages/LoginSignup';
import AdminDashboard from './Pages/AdminDashboard';
import AccountOrders from './Pages/AccountOrders';
import Wishlist from './Pages/Wishlist';
import { AccountProvider } from './Context/AccountContext';
import Footer from './components/Footer/Footer';
import { Catalog } from './components/Storefront/Storefront';
import ShoppingAssistant from './components/Storefront/ShoppingAssistant';
function ScrollTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
function App() {
  const { catalogError, loading } = useContext(ShopContextData);
  return <div className="App"><BrowserRouter><ScrollTop /><Navbar />
    {catalogError && <p role="alert" className="sc-message">{catalogError}</p>}
    {loading && <p className="sc-message">Loading catalog…</p>}
    <Routes>
      <Route path="/" element={<Shop />} />
      <Route path="/mens" element={<ShopCategory category="men" />} />
      <Route path="/womens" element={<ShopCategory category="women" />} />
      <Route path="/kids" element={<ShopCategory category="kid" />} />
      <Route path="/search" element={<Catalog searchPage />} />
      <Route path="/product/:productId" element={<Product />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/checkout" element={<Checkout />} />
      <Route path="/login" element={<LoginSignup />} />
      <Route path="/orders" element={<AccountOrders/>}/>
      <Route path="/wishlist" element={<Wishlist/>}/>
      <Route path="/admin" element={<AdminDashboard/>}/>
      <Route path="*" element={<main className="sf-shell sf-empty"><h1>Page not found</h1><Link to="/">Return to ShopCart</Link></main>} />
    </Routes><Footer /><ShoppingAssistant />
  </BrowserRouter></div>;
}
export default function AppWithAccount(){return <AccountProvider><App/></AccountProvider>;}
