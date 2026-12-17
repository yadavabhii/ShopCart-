import React from 'react';
import arrow_icon from '../Assets/breadcrum_arrow.png';
import './Breadcrum.css';

const Breadcrum = ({ product }) => {
  // Use optional chaining for safer access to product properties
  const category = product?.category;
  const name = product?.name;

  return (
    <div className="breadcrum">
      HOME <img src={arrow_icon} alt="Right arrow icon" /> SHOP
      <img src={arrow_icon} alt="Right arrow icon" /> {category}
      <img src={arrow_icon} alt="Right arrow icon" /> {name}
    </div>
  );
};

export default Breadcrum;