import React, { useContext, useState } from 'react';
import './CSS/ShopCategory.css';
import { ShopContextData } from '../Context/ShopContext';
import Item from '../components/Item/Item';
const ShopCategory = ({ banner, category }) => {
  const { all_products, loading } = useContext(ShopContextData);
  const [sort, setSort] = useState('default');
  const products = all_products.filter(p => p.category === category);
  if (sort === 'asc') products.sort((a, b) => a.new_price - b.new_price);
  if (sort === 'desc') products.sort((a, b) => b.new_price - a.new_price);
  return <div className="shop-category"><img className="shopcategory-banner" src={banner} alt={category + ' collection'} />
    <div className="shopcategory-indexSort"><p>{loading ? 'Loading…' : products.length + ' products'}</p><select className="shopcategory-sort" aria-label="Sort products" value={sort} onChange={e => setSort(e.target.value)}><option value="default">Sort by</option><option value="asc">Price: low to high</option><option value="desc">Price: high to low</option></select></div>
    <div className="shopcategory-products">{products.map(p => <Item key={p.id} {...p} />)}</div>
  </div>;
};
export default ShopCategory;
