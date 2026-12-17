// import React, { Children } from 'react'
import { Link } from 'react-router-dom';
import './Item.css';
import {money} from '../../api';

const Item = ({ id, name, image, new_price, old_price }) => {
  return (
    <div className='item'>
      <Link to={`/product/${id}`}> <img onClick={() => window.scrollTo(0, 0)} src={image} alt={name} /></Link>
      <p className='item-name'>{name}</p>
      <div className="item-prices">
        <div className="item-price-new">
          {money(new_price)}
        </div>
        <div className="item-price-old">
          {money(old_price)}
        </div>
      </div>
    </div >
  )
}

export default Item
