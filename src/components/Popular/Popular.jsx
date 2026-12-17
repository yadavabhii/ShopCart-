import React,{useContext} from 'react';
import './Popular.css';
import Item from '../Item/Item';
import {ShopContextData} from '../../Context/ShopContext';
const Popular = () => {
  const {all_products} = useContext(ShopContextData);
  const products = all_products.filter(p => p.category === 'women').slice(0,4);
  return <div className="popular"><h1>POPULAR IN WOMEN</h1><hr/><div className="popular-item">{products.map(item=><Item key={item.id} {...item}/>)}</div></div>;
};
export default Popular;
