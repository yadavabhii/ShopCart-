import React, {createContext, useEffect, useState} from 'react';
import {api} from '../api';
const ShopContextData = createContext(null);
const images = require.context('../components/Assets', false, /^\.\/product_\d+\.png$/);
function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem('shopcart-v2-cart') || '{}');
    return Object.fromEntries(Object.entries(saved).filter(([key,q]) => /^\d+:[\w-]+$/.test(key) && Number.isInteger(q) && q > 0 && q <= 10));
  } catch { return {}; }
}
const ShopContextProvider = ({children}) => {
  const [all_products,setProducts] = useState([]);
  const [cartItems,setCartItems] = useState(readCart);
  const [loading,setLoading] = useState(true);
  const [catalogError,setCatalogError] = useState('');
  useEffect(() => {
    let active = true;
    api('/products').then(products => {
      if (active) {
        setProducts(products.map(p => ({...p,image:images.keys().includes('./'+p.image) ? images('./'+p.image) : p.image})));
        if (!products.length) setCatalogError('Catalog is empty. Run npm.cmd run seed in the server folder.');
      }
    }).catch(() => { if(active) setCatalogError('Cannot reach the product API. Start the backend and MongoDB, then refresh.'); })
      .finally(() => {if(active) setLoading(false);});
    return () => {active=false;};
  },[]);
  useEffect(() => {localStorage.setItem('shopcart-v2-cart',JSON.stringify(cartItems));},[cartItems]);
  const addToCart = (id,size) => setCartItems(prev => {
    const key = id+':'+size;
    return {...prev,[key]:Math.min(10,(prev[key] || 0)+1)};
  });
  const removeToCart = key => setCartItems(prev => {
    const next = {...prev};
    if (next[key] > 1) next[key]--; else delete next[key];
    return next;
  });
  const removeLine = key => setCartItems(prev => {const next={...prev}; delete next[key]; return next;});
  const cartLines = Object.entries(cartItems).flatMap(([key,quantity]) => {
    const [id,size] = key.split(':');
    const product = all_products.find(p => p.id === Number(id));
    return product?.sizes.includes(size) ? [{key,product,size,quantity}] : [];
  });
  const getTotalCartAmount = () => cartLines.reduce((sum,l) => sum+l.product.new_price*l.quantity,0);
  const getTotalCartItems = () => Object.values(cartItems).reduce((sum,n) => sum+n,0);
  const clearPurchased = items => setCartItems(prev => {
    const next={...prev};
    items.forEach(i => {const key=i.productId+':'+i.size; if(next[key]>i.quantity) next[key]-=i.quantity; else delete next[key];});
    return next;
  });
  return <ShopContextData.Provider value={{all_products,cartItems,cartLines,loading,catalogError,addToCart,removeToCart,removeLine,getTotalCartAmount,getTotalCartItems,clearPurchased}}>{children}</ShopContextData.Provider>;
};
export {ShopContextProvider,ShopContextData};
