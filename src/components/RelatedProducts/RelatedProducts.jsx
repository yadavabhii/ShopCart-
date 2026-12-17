import React,{useContext} from 'react';
import './RelatedProducts.css';
import Item from '../Item/Item';
import {ShopContextData} from '../../Context/ShopContext';
const RelatedProducts = ({product}) => {
  const {all_products} = useContext(ShopContextData);
  const products = all_products.filter(p => p.category === product.category && p.id !== product.id).slice(0,4);
  return <div className="relatedproducts"><h1>Related Products</h1><hr/><div className="relatedproducts-item">{products.map(item=><Item key={item.id} {...item}/>)}</div></div>;
};
export default RelatedProducts;
