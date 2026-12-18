import React,{useContext} from 'react';
import {Link} from 'react-router-dom';
import {FiArrowUpRight} from 'react-icons/fi';
import {ShopContextData} from '../Context/ShopContext';
import {HeroSlider, CollectionTiles, ProductShelf, ProductGrid} from '../components/Storefront/Storefront';
export default function Shop(){
  const {all_products,loading}=useContext(ShopContextData);
  const latest=[...all_products].sort((a,b)=>b.id-a.id);
  const [limit,setLimit]=React.useState(16);
  return <main className="sf-shell sf-home">
    <HeroSlider/>
    <CollectionTiles/>
    <ProductShelf title="New arrivals" products={latest.slice(0,8)} route="/search"/>
    <ProductShelf title="Women's favourites" products={latest.filter(p=>p.category==='women').slice(0,8)} route="/womens"/>
    <ProductShelf title="The men's edit" products={latest.filter(p=>p.category==='men').slice(0,8)} route="/mens"/>
    <ProductShelf title="Little essentials" products={latest.filter(p=>p.category==='kid').slice(0,8)} route="/kids"/>
    <section className="sf-section"><div className="sf-section-heading"><h2>Explore all products</h2><Link to="/search">Search & filter <FiArrowUpRight/></Link></div>
      {loading?<p>Loading catalog…</p>:<ProductGrid products={latest.slice(0,limit)}/>}
      {limit<latest.length&&<button className="sf-load" onClick={()=>setLimit(n=>n+16)}>Show more ({latest.length-limit} remaining)</button>}
    </section>
  </main>;
}
