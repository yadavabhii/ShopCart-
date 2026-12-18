import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './ProductDisplay.css';
import { ShopContextData } from '../../Context/ShopContext';
import { money } from '../../api';

const ProductDisplay = ({ product }) => {
  const { addToCart, cartItems } = useContext(ShopContextData);
  const [size, setSize] = useState('');
  const [notice, setNotice] = useState('');
  const navigate = useNavigate();

  const add = buy => {
    if (!size) { setNotice('Please select a size first.'); return; }
    if ((cartItems[product.id + ':' + size] || 0) >= 10) { setNotice('Maximum 10 units per size.'); return; }
    addToCart(product.id, size);
    setNotice('Added to cart.');
    if (buy) navigate('/checkout');
  };
  return <div className="productdisplay">
    <div className="productdisplay-left"><div className="productdisplay-img"><img className="productdisplay-main-img" src={product.image} alt={product.name} /></div></div>
    <div className="productdisplay-right">
      <h1>{product.name}</h1>
      <div className="productdisplay-right-prices"><div className="productdisplay-right-price-old">{money(product.old_price)}</div><div className="productdisplay-right-price-new">{money(product.new_price)}</div></div>
      <div className="productdisplay-right-description">Choose your size and add this item to your shopping bag.</div>
      <div className="productdisplay-right-size"><h1>Select Size</h1><div className="sc-sizes">{product.sizes.map(s => <button type="button" key={s} className={s === size ? 'selected' : ''} aria-pressed={s === size} onClick={() => { setSize(s); setNotice(''); }}>{s}</button>)}</div></div>
      <div className="sc-product-actions"><button onClick={() => add(false)}>ADD TO CART</button><button onClick={() => add(true)}>BUY NOW</button></div>
      <p role="status">{notice}</p>
      <p className="productdisplay-right-category"><span>Category :</span> {product.category === 'kid' ? 'Kids' : product.category === 'men' ? 'Men' : 'Women'}</p>
    </div>
  </div>;
};
export default ProductDisplay;
