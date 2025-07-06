import React, { useContext, useRef, useState } from 'react'
import './Navbar.css';
import logo from '../Assets/logo.png';
import cart_icon from '../Assets/cart_icon.png'
import { Link } from 'react-router-dom';
import { ShopContextData } from '../../Context/ShopContext';
import drop_down_icon from '../Assets/dropdown_icon.png'

// import { FaShoppingCart } from 'react-icons/fa';

function Navbar() {
  const [menu, setmenu] = useState("shop");
  const menuRef = useRef();
  const { getTotalCartItems } = useContext(ShopContextData);

  const dropdown_toggle = (e) => {
    menuRef.current.classList.toggle('nav-menu-visible');
    e.target.classList.toggle('open')
  }
  return (
    <div className='navbar'>
      <div className="nav-logo">
        <img src={logo} alt="Logo" className='logo' />
        <p>ShopCart</p>
      </div>
      <img src={drop_down_icon} alt="" className='nav-dropdown' onClick={dropdown_toggle} />
      <ul ref={menuRef} className="nav-menu">
        <li onClick={() => setmenu("shop")}>
          <Link style={{ textDecoration: "none" }}
            to="/">Shop
          </Link>
          {menu === "shop" && <hr />}
        </li>
        <li
          onClick={() => setmenu("mens")}>
          <Link style={{ textDecoration: "none" }}
            to="/mens">Men</Link>
          {menu === "mens" && <hr />}
        </li>
        <li onClick={() => setmenu("womens")}>
          <Link style={{ textDecoration: "none" }}
            to="/womens">Women
          </Link>
          {menu === "womens" && <hr />}
        </li>
        <li onClick={() => setmenu("kids")}>
          <Link style={{ textDecoration: "none" }}
            to="/kids">Kids
          </Link> {menu === "kids" && <hr />}
        </li>
      </ul>
      <div className="nav-login-cart">
        <Link style={{ textDecoration: "none" }} to="/login">
          <button className="login-btn">Login</button>
        </Link>
        <Link style={{ textDecoration: "none" }} to="/cart">
          <img src={cart_icon} alt="Cart" className='cart-icon' />
        </Link>
        <div className="cart-count">{getTotalCartItems()}</div>
      </div>
      {/* <div className='nav-sidebar-icon' onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
        <IoMdMenu />
      </div> */}

    </div>
  )
}

export default Navbar