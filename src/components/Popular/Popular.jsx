import React from 'react';
import './Popular.css';
import data_product from '../Assets/data';
import Item from '../Item/Item';

const Popular = () => (
  <div className="popular">
    <h1>POPULAR IN WOMEN</h1>
    <hr />
    <div className="popular-item">
      {data_product.map((item, index) => (
        <Item key={index} {...item} />
      ))}
    </div>
  </div>
);

export default Popular;