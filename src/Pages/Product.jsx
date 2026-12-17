import React, { useContext } from 'react';
import { useParams } from 'react-router-dom';
import { ShopContextData } from '../Context/ShopContext';
import Breadcrum from '../components/Breadcrum/Breadcrum';
import ProductDisplay from '../components/ProductDisplay/ProductDisplay';
import RelatedProducts from '../components/RelatedProducts/RelatedProducts';

const Product = () => {
  const { all_products, loading } = useContext(ShopContextData);
  const { productId } = useParams();
  const product = all_products.find(e => e.id === Number(productId));
  if (loading) return <p className="sc-message">Loading product…</p>;
  if (!product) return <p className="sc-message">Product not found or catalog unavailable.</p>;
  return (
    <div>
      <Breadcrum product={product} />
      <ProductDisplay key={product.id} product={product} />

      <RelatedProducts product={product} />
    </div>
  );
};

export default Product;