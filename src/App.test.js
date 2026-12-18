import React from 'react';
import {render, screen, fireEvent} from '@testing-library/react';
import {TextEncoder,TextDecoder} from 'util';
global.TextEncoder=TextEncoder;
global.TextDecoder=TextDecoder;
jest.mock('react-router/dom',()=>require('../node_modules/react-router/dist/development/dom-export.js'),{virtual:true});
jest.mock('react-router-dom',()=>require('../node_modules/react-router-dom/dist/index.js'),{virtual:true});
jest.mock('./Context/ShopContext',()=>({ShopContextData:require('react').createContext(null)}));
const {MemoryRouter}=require('react-router-dom');
const {ShopContextData}=require('./Context/ShopContext');
const {HeroSlider,Catalog}=require('./components/Storefront/Storefront');
const {default:ShoppingAssistant,answerShoppingQuestion}=require('./components/Storefront/ShoppingAssistant');
const products=[
  {id:1,name:'Pink Fitted Top',category:'women',new_price:850,old_price:1200,image:'product_2.png',sizes:['M','L']},
  {id:2,name:'Blue Shirt',category:'men',new_price:1200,old_price:1400,image:'product_15.png',sizes:['L']},
  {id:3,name:'Watch',category:'men',new_price:500,old_price:700,image:'product_15.png',sizes:['One Size']}
];
const wrap=ui=>render(<MemoryRouter><ShopContextData.Provider value={{all_products:products,loading:false,catalogError:''}}>{ui}</ShopContextData.Provider></MemoryRouter>);
test('slider next and previous work',()=>{
  wrap(<HeroSlider/>);
  expect(screen.getByRole('heading',{name:/Style starts/})).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Next slide'}));
  expect(screen.getByRole('heading',{name:/Rethink your/})).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Previous slide'}));
  expect(screen.getByRole('heading',{name:/Style starts/})).toBeInTheDocument();
});
test('category search and reset preserve scope',()=>{
  wrap(<Catalog category="men"/>);
  expect(screen.getByRole('link',{name:'View Blue Shirt'})).toBeInTheDocument();
  expect(screen.queryByRole('link',{name:'View Pink Fitted Top'})).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole('textbox',{name:'Search products'}),{target:{value:'watch'}});
  expect(screen.getByRole('link',{name:'View Watch'})).toBeInTheDocument();
  expect(screen.queryByRole('link',{name:'View Blue Shirt'})).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Reset'}));
  expect(screen.getByRole('link',{name:'View Blue Shirt'})).toBeInTheDocument();
});
test('assistant matches women and budget, not men',()=>{
  expect(answerShoppingQuestion('women under 1000',products).products.map(p=>p.id)).toEqual([1]);
  expect(answerShoppingQuestion('men under 600',products).products.map(p=>p.id)).toEqual([3]);
  expect(answerShoppingQuestion('demo payment help',products).text).toMatch(/does not charge real money/);
});
test('chat prompt produces live catalog recommendations',()=>{
  wrap(<ShoppingAssistant/>);
  fireEvent.click(screen.getByRole('button',{name:'Open shopping assistant'}));
  fireEvent.click(screen.getByRole('button',{name:'Women under 1000'}));
  expect(screen.getByRole('link',{name:/Pink Fitted Top/})).toBeInTheDocument();
});
test('One Size carts persist after refresh',()=>{
  const {readCart}=require('./Context/cartStorage');
  localStorage.setItem('shopcart-v2-cart',JSON.stringify({'3:One Size':1,'4:L':2}));
  expect(readCart()).toEqual({'3:One Size':1,'4:L':2});
  localStorage.clear();
});
