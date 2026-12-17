import React from 'react'
import './DescriptionBox.css'

const DescriptionBox = () => {
  return (
    <div className='descriptionbox'>
      <div className="descriptionbox-navigator">
        <div className="descriptionbox-nav-box">
          Description
        </div>
        <div className="descriptionbox-nav-box fade">
          Reviews (125)
        </div>
      </div>
      <div className="descriptionbox-description">
        <p>This e-commerce website is a fully responsive online shopping platform designed to deliver a seamless user experience across devices. It allows users to browse products by category (Men, Women, Kids), view detailed product pages, add items to a shopping cart, and manage their wishlist. The site features dynamic routing, Redux-powered state management, and real-time search functionality.</p>
        <p>An e-commerce website showcases products or services through a structured and visually engaging layout that helps users explore, evaluate, and purchase items online. </p>
      </div>
    </div>
  )
}

export default DescriptionBox
