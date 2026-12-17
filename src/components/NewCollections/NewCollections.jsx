import React,{useContext} from 'react';
import './NewCollections.css';
import Item from '../Item/Item';
import {ShopContextData} from '../../Context/ShopContext';
const NewCollections = () => {
  const {all_products} = useContext(ShopContextData);
  const products = all_products.filter(p => [12,35,14,8,15,2,17,28].includes(p.id));
  return <div className="new-collections"><h1>NEW COLLECTIONS</h1><hr/><div className="collections">{products.map(item=><Item key={item.id} {...item}/>)}</div></div>;
};
export default NewCollections;
