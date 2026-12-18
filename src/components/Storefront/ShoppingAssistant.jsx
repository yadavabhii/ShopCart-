import React,{useContext,useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {FiMessageCircle,FiX,FiSend} from 'react-icons/fi';
import {ShopContextData} from '../../Context/ShopContext';
import {money} from '../../api';

const initial={role:'assistant',text:'Hi! I’m your ShopCart shopping assistant. Ask me for products, sizes, prices or help with demo checkout.'};
export function answerShoppingQuestion(message,products,loading=false){
  const q=message.toLowerCase().trim();
  if(/\b(payment|upi|pay|checkout|order|refund|razorpay)\b|payment|paise/.test(q))
    return {text:'This is a college demo store. Demo checkout does not charge real money. For a test order, choose a product and size, add it to your bag, then follow checkout instructions.',link:['View bag','/cart']};
  if(/\b(delivery|shipping|return|exchange)\b/.test(q)) return {text:'This project simulates shopping and order placement. It does not dispatch physical products or process real returns.'};
  if(/\b(hello|hi|hey|namaste)\b/.test(q)&&q.split(/\s+/).length<=2) return {text:'Hello! Try “women under 1000”, “men shirts” or “kids size M”. I can recommend products from the current catalog.'};
  if(loading) return {text:'The catalog is still loading. Please try again in a moment.'};
  const category=/\b(women|womens|woman|ladies|girls|female|ladki)\b/.test(q)?'women':/\b(kids|kid|children|child|boys|bachche)\b/.test(q)?'kid':/\b(men|mens|man|male|gentlemen|ladke)\b/.test(q)?'men':null;
  const numeric=q.match(/(?:under|below|upto|up to|budget|less than|₹|rs\.?|inr)\s*([\d,]+)\s*(k)?/)||q.match(/([\d,]+)\s*(k)?\s*(?:ke andar|se kam)/);
  const budget=numeric?Number(numeric[1].replace(/,/g,''))*(numeric[2]?1000:1):Infinity;
  const size=q.match(/\bsize\s+(xxl|xl|xs|s|m|l|\d+|one size)\b/);
  const terms=q.match(/\b(shirts?|t-shirts?|tops?|dresses?|shoes?|sneakers?|bags?|watches?|jackets?|jeans?|pants?|jewellery|jewelry|hoodies?|skirts?|sweaters?)\b/g)||[];
  const stem=t=>t.replace(/(?:es|s)$/,'');
  const matches=products.filter(p=>(!category||p.category===category)&&p.new_price<=budget&&(!size||(p.sizes||[]).some(s=>s.toLowerCase()===size[1]))&&(!terms.length||terms.some(t=>p.name.toLowerCase().includes(stem(t))))).sort((a,b)=>a.new_price-b.new_price);
  if(!category&&!numeric&&!size&&!terms.length&&!/\b(products?|recommend|shop|fashion|show|find|clothes|collection)\b/.test(q))
    return {text:'I can help you explore the ShopCart products, sizes, budget options and demo checkout. Try “men shirts under 1500”.',link:['Browse products','/search']};
  return matches.length?{text:'I found '+matches.length+' matching '+(matches.length===1?'product':'products')+'. Here are some options:',products:matches.slice(0,4)}:{text:'No products match those filters right now. Try another size, category or budget.',link:['Browse all products','/search']};
}
export default function ShoppingAssistant(){
  const {all_products,loading}=useContext(ShopContextData);
  const [open,setOpen]=useState(false);
  const [messages,setMessages]=useState([initial]);
  const [draft,setDraft]=useState('');
  const log=useRef(null);
  useEffect(()=>{if(open&&log.current)log.current.scrollTop=log.current.scrollHeight;},[messages,open]);
  function send(value){const message=value.trim();if(!message)return;setMessages(m=>[...m,{role:'user',text:message},{role:'assistant',...answerShoppingQuestion(message,all_products,loading)}]);setDraft('');}
  return <aside className="sf-assistant" aria-label="Shopping assistant">
    {open&&<section className="sf-chat-panel" aria-label="Chat with ShopCart assistant"><div className="sf-chat-header"><div><strong>ShopCart Assistant</strong><small>Catalog & demo order help</small></div><button aria-label="Close chat" onClick={()=>setOpen(false)}><FiX/></button></div>
      <div ref={log} className="sf-chat-log" role="log" aria-live="polite">{messages.map((m,i)=><div key={i} className={'sf-chat-msg '+m.role}><p>{m.text}</p>{m.link&&<Link to={m.link[1]} onClick={()=>setOpen(false)}>{m.link[0]} →</Link>}{m.products&&<div className="sf-chat-products">{m.products.map(p=><Link to={'/product/'+p.id} onClick={()=>setOpen(false)} key={p.id}><img src={p.image} alt=""/><span>{p.name}<strong>{money(p.new_price)}</strong></span></Link>)}</div>}</div>)}</div>
      <div className="sf-chat-prompts">{['Women under 1000','Men shirts','Demo payment help'].map(p=><button key={p} onClick={()=>send(p)}>{p}</button>)}</div>
      <form className="sf-chat-form" onSubmit={e=>{e.preventDefault();send(draft);}}><input aria-label="Chat message" maxLength={200} placeholder="Ask about products…" value={draft} onChange={e=>setDraft(e.target.value)}/><button disabled={!draft.trim()} aria-label="Send message"><FiSend/></button></form>
    </section>}
    <button className="sf-chat-launcher" aria-expanded={open} aria-label={open?'Close shopping assistant':'Open shopping assistant'} onClick={()=>setOpen(x=>!x)}>{open?<FiX/>:<FiMessageCircle/>}{!open&&<span>Ask ShopCart</span>}</button>
  </aside>;
}
