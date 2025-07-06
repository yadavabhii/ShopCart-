import React, { useContext } from 'react';
import './CSS/ShopCategory.css';
import { ShopContextData } from '../Context/ShopContext';
import dropdown_icon from '../components/Assets/dropdown_icon.png';
import Item from '../components/Item/Item';

const ShopCategory = ({ banner, category }) => {
  const { all_products } = useContext(ShopContextData);

  return (
    <div className='shop-category'>
      <img className='shopcategory-banner' src={banner} alt={`Banner for ${category} category`} />
      <div className="shopcategory-indexSort">
        <p>
          <span>Showing 1-12</span> out of <span>{all_products.length}</span> Products
        </p>
        <div className="shopcategory-sort">
          Sort by <img src={dropdown_icon} alt="Dropdown icon for sorting" />
        </div>
      </div>
      <div className="shopcategory-products">
        {all_products.map((item) => {
          const itemCategory = item.category?.toLowerCase() || '';
          const targetCategory = category?.toLowerCase() || '';
          if (itemCategory === targetCategory) {
            return <Item key={item.id} {...item} />;
          } else {
            return null;
          }
        })}
      </div>
      <div className="shopcategory-loadmore">
        Explore More
      </div>
    </div>
  );
};

export default ShopCategory;