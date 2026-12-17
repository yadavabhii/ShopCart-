import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './CartItems.css';
import { ShopContextData } from '../../Context/ShopContext';
import { money } from '../../api';
const CartItems = () => {
  const { cartLines, getTotalCartAmount, addToCart, removeToCart, removeLine, loading } = useContext(ShopContextData);
  const navigate = useNavigate();
  return <div className="cartitems sc-cart">
    <h1>Your cart</h1>
    {loading ? <p>Loading your bag…</p> : !cartLines.length ? <p>Your cart is empty. <Link to="/">Continue shopping</Link></p> : <>
      {cartLines.map(({ key, product, size, quantity }) => <div className="sc-cart-line" key={key}>
        <Link to={'/product/' + product.id}><img src={product.image} alt={product.name} /></Link>
        <div><strong>{product.name}</strong><p>Size: {size} · {money(product.new_price)}</p><button className="sc-remove" onClick={() => removeLine(key)}>Remove</button></div>
        <div className="sc-quantity"><button aria-label="Decrease quantity" onClick={() => removeToCart(key)}>−</button><span>{quantity}</span><button aria-label="Increase quantity" disabled={quantity >= 10} onClick={() => addToCart(product.id, size)}>+</button></div>
        <strong>{money(product.new_price * quantity)}</strong>
      </div>)}
      <div className="cartitems-down"><div className="cartitems-total">
        <h1>Cart Total</h1><div className="cartitems-total-item"><p>Subtotal</p><p>{money(getTotalCartAmount())}</p></div>
        <div className="cartitems-total-item"><p>Shipping</p><p>Free</p></div>
        <div className="cartitems-total-item"><h3>Total</h3><h3>{money(getTotalCartAmount())}</h3></div>
        <button onClick={() => navigate('/checkout')}>PROCEED TO CHECKOUT</button>
      </div></div>
    </>}
  </div>;
};
export default CartItems;
