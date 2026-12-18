const fs=require('node:fs'),path=require('node:path');
const root=process.cwd();
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const updates={};
function change(s,re,rep,label){
 const count=[...s.matchAll(new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g'))].length;
 if(count!==1)throw Error('Expected one matching location: '+label+' (found '+count+'). No existing files changed.');
 return s.replace(re,rep);
}
try{
 const required=['server/storeExtras.js','server/extrasRules.js','src/Pages/Wishlist.jsx','src/components/Extras/Extras.jsx','src/components/Extras/extras.css'];
 required.forEach(f=>{if(!fs.existsSync(path.join(root,f)))throw Error('Missing '+f+'. Merge the ZIP contents into the project root first.');});
 let model=read('server/models.js'),accounts=read('server/accounts.js'),index=read('server/index.js'),app=read('src/App.js'),product=read('src/Pages/Product.jsx'),login=read('src/Pages/LoginSignup.jsx'),orders=read('src/Pages/AccountOrders.jsx'),admin=read('src/Pages/AdminDashboard.jsx');
 const flags=[model.includes('shipmentStatus:'),accounts.includes('mountExtras(app'),index.includes('initExtras()'),app.includes('import Wishlist'),product.includes('import {SaveProduct,Reviews}'),login.includes('to="/wishlist"'),orders.includes('import {Shipment}'),admin.includes('import {Analytics}')];
 if(flags.every(Boolean)){console.log('ShopCart 3.0 already applied.');process.exit(0);}
 if(flags.some(Boolean))throw Error('Partial ShopCart 3.0 detected. Stop and ask for help.');
 if(!index.includes('mountAccounts')||!app.includes('AccountProvider'))throw Error('ShopCart 2.0 accounts upgrade is required.');
 updates['server/models.js']=change(model,/const orderSchema\s*=\s*new Schema\(\{/,"$&\n  shipmentStatus: {type:String,enum:['placed','packed','shipped','delivered'],default:'placed'},",'shipment field');
 accounts=change(accounts,/const express\s*=\s*require\(['"]express['"]\);/,"$&\nconst {mountExtras,initExtras}=require('./storeExtras');",'extra routes import');
 accounts=change(accounts,/function orderView\(o\)\s*\{\s*return\s*\{/,"$&shipmentStatus:o.shipmentStatus||'placed',",'order view');
 const projection='items amount currency mode status createdAt paymentId';
 if(accounts.split(projection).length!==3)throw Error('Unexpected order projection. No existing files changed.');
 accounts=accounts.split(projection).join(projection+' shipmentStatus');
 accounts=change(accounts,/app\.use\(['"]\/api\/admin['"],\s*admin\);/,"$&\n  mountExtras(app,Product,Order,{optionalAccount,requireAccount,requireAdmin,originGuard,noStore});",'mount extras');
 updates['server/accounts.js']=change(accounts,/module\.exports\s*=\s*\{\s*mountAccounts,\s*User,\s*Session\s*\};/,"module.exports={mountAccounts,User,Session,initExtras};",'extra model export');
 index=change(index,/const\s*\{\s*mountAccounts,\s*User,\s*Session\s*\}\s*=\s*require\(['"]\.\/accounts['"]\);/,"const {mountAccounts,User,Session,initExtras}=require('./accounts');",'extra model import');
 updates['server/index.js']=change(index,/Session\.init\(\)/,"Session.init(),initExtras()",'extra model indexes');
 app=change(app,/import AccountOrders from ['"]\.\/Pages\/AccountOrders['"];?/,"$&\nimport Wishlist from './Pages/Wishlist';",'wishlist import');
 updates['src/App.js']=change(app,/<Route\s+path=["']\/orders["']\s+element=\{\s*<AccountOrders\s*\/\s*>\s*\}\s*\/\s*>/,"$&\n      <Route path=\"/wishlist\" element={<Wishlist/>}/>",'wishlist route');
 product=change(product,/import ProductDisplay from ['"][^'"]+['"];?/,"$&\nimport {SaveProduct,Reviews} from '../components/Extras/Extras';",'product detail extras import');
 updates['src/Pages/Product.jsx']=change(product,/<ProductDisplay\s+key=\{product\.id\}\s+product=\{product\}\s*\/\s*>/,"$&\n      <div className=\"ac-shell\" style={{minHeight:'auto',marginTop:0,marginBottom:24}}><SaveProduct id={product.id}/></div>\n      <Reviews key={product.id} id={product.id}/>",'product details extras');
 updates['src/Pages/LoginSignup.jsx']=change(login,/<Link\s+to=["']\/orders["']>[\s\S]*?<\/Link>/,"$&<Link to=\"/wishlist\"><strong>Wishlist</strong><span>View saved styles</span></Link>",'account wishlist link');
 orders=change(orders,/import ['"]\.\/account\.css['"];?/,"$&\nimport {Shipment} from '../components/Extras/Extras';",'tracking import');
 orders=change(orders,/function OrderList\(\{\s*orders\s*\}\)/,"function OrderList({orders,onUpdate})",'tracking callback');
 updates['src/Pages/AccountOrders.jsx']=change(orders,/<div className=["']ac-order-total["']>/,"<Shipment order={o} onUpdate={onUpdate}/>$&",'order tracking view');
 admin=change(admin,/import \{\s*OrderList\s*\} from ['"]\.\/AccountOrders['"];?/,"$&\nimport {Analytics} from '../components/Extras/Extras';",'analytics import');
 admin=change(admin,/<div className=["']ac-tabs["']>/,"{loaded&&<Analytics orders={orders}/>}\n    $&",'analytics chart');
 updates['src/Pages/AdminDashboard.jsx']=change(admin,/<OrderList\s+orders=\{orders\}\s*\/\s*>/,"<OrderList orders={orders} onUpdate={patch=>setOrders(prev=>prev.map(o=>o.id===patch.id?{...o,...patch}:o))}/>",'admin tracking update');
 // Only apply changes after checking every anchor.
 for(const [file,contents] of Object.entries(updates))fs.writeFileSync(path.join(root,file),contents);
 console.log('ShopCart 3.0 applied to '+Object.keys(updates).length+' files. Payment logic unchanged. Test in demo mode.');
}catch(e){console.error(e.message);process.exitCode=1;}
