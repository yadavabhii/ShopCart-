import React from 'react'
import './Footer.css';
import footer_logo from '../Assets/logo_big.png'
import instagram_icon from '../Assets/instagram_icon.png'
import pinterest_icon from '../Assets/pintester_icon.png'
import whatsapp_icon from '../Assets/whatsapp_icon.png'

const Footer = () => {
  const currentYear = new Date().getFullYear(); // Get current year dynamically

  return (
    <div className='footer'>
      <div className="footer-logo">
        <div className="footer-img">
          <img src={footer_logo} alt="ShopCart Logo" />
          <span>ShopCart</span>
        </div>
        <ul className="footer-links">
          <li><a href="#company" aria-label="Company Information">Company</a></li>
          <li><a href="#products" aria-label="Our Products">Products</a></li>
          <li><a href="#about" aria-label="About Us">About Us</a></li>
          <li><a href="#contact" aria-label="Contact Information">Contact</a></li>
          <li><a href="#offices" aria-label="Our Offices">Offices</a></li>
        </ul>
        <div className="footer-social-icon">
          <div className="footer-icons-container">
            <img src={instagram_icon} alt="Instagram icon" />
          </div>
          <div className="footer-icons-container">
            <img src={pinterest_icon} alt="Pinterest icon" />
          </div>
          <div className="footer-icons-container">
            <img src={whatsapp_icon} alt="Whatsapp icon" />
          </div>
        </div>
      </div>
      <div className="footer-copyright">
        <hr />
        <p>&copy; {currentYear} E-Commerce. All rights reserved.</p>
      </div>
    </div>
  )
}

export default Footer;