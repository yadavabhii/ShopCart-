import React from 'react';
import {Catalog} from '../components/Storefront/Storefront';
export default function ShopCategory({category}){return <Catalog key={category} category={category}/>;}
