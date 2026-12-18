import React from 'react';
import {Link} from 'react-router-dom';
import {FiArrowUpRight} from 'react-icons/fi';
import {money} from '../../api';
export default function Item({id,name,image,new_price,old_price,category}){
  const discount=old_price>new_price?Math.round((1-new_price/old_price)*100):0;
  return <article className="sf-product">
    <Link to={'/product/'+id} className="sf-product-link" aria-label={'View '+name}>
      <div className={'sf-product-image '+(/^https:\/\//.test(image)?'external':'')}><img loading="lazy" src={image} alt={name} onError={e=>{e.currentTarget.onerror=null;e.currentTarget.style.visibility='hidden';}}/>{discount>0&&<span className="sf-discount">{discount}% off</span>}<span className="sf-product-arrow"><FiArrowUpRight/></span></div>
      <div className="sf-product-body"><h3>{name}</h3><div className="sf-price"><strong>{money(new_price)}</strong>{old_price>new_price&&<del>{money(old_price)}</del>}</div></div>
    </Link>
  </article>;
}
