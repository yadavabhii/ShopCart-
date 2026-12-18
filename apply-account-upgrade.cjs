// Compatibility installer v2: demo/test-only and three-mode payment backend.
// Run from the existing project root after merging the previous account-upgrade ZIP.
const fs=require('node:fs');
const path=require('node:path');
const root=process.cwd();
function read(file){return fs.readFileSync(path.join(root,file),'utf8');}
function change(text,pattern,replacement,label){
  const matches=text.match(new RegExp(pattern.source,pattern.flags.includes('g')?pattern.flags:pattern.flags+'g'));
  if(!matches||matches.length!==1)throw Error('Expected exactly one matching location: '+label+'. No changes applied.');
  return text.replace(pattern,replacement);
}
try{
  const updates={};
  let model=read('server/models.js');
  let server=read('server/index.js');
  let api=read('src/api.js');
  let app=read('src/App.js');
  let nav=read('src/components/Navbar/Navbar.jsx');
  const marks=[model.includes('userId: { type: Schema.Types.ObjectId'),server.includes('mountAccounts(app, Product, Order);'),api.includes("credentials: 'include'"),app.includes('AppWithAccount'),nav.includes('useAccount()')];
  if(marks.every(Boolean)){console.log('Account upgrade already applied.');process.exit(0);}
  if(marks.some(Boolean))throw Error('Partial upgrade detected. Stop and ask for help; no changes applied.');
  const extended=server.includes("require('./payment-config')")&&server.includes("rawSignatureValid")&&server.includes("checkLiveAmount");
  if(!extended&&!server.includes('Only demo and Razorpay test mode are supported.'))throw Error('Unrecognized payment backend. No changes applied.');
  if(extended&&(!model.includes("'razorpay_live'")||!model.includes("'live_paid'")))throw Error('Payment model does not match extended backend. No changes applied.');
  const required=['server/accounts.js','server/accountModels.js','src/Context/AccountContext.jsx','src/Pages/AdminDashboard.jsx','src/Pages/AccountOrders.jsx'];
  for(const f of required)if(!fs.existsSync(path.join(root,f)))throw Error('Missing '+f+'. Merge ZIP contents first.');
  updates['server/models.js']=change(model,/const orderSchema\s*=\s*new Schema\(\{/,"const orderSchema = new Schema({\n  userId: { type: Schema.Types.ObjectId, ref: 'ShopUser', index: true },",'Order model');
  server=change(server,/const \{ Product, Order \}\s*=\s*require\('\.\/models'\);/,"$&\nconst { mountAccounts, User, Session } = require('./accounts');",'server imports');
  if(extended)server=change(server,/app\.use\(cors\(\{\s*origin:\s*cfg\.origin\s*\}\)\);/,"app.use(cors({origin:cfg.origin,credentials:true}));",'CORS (extended backend)');
  else server=change(server,/app\.use\(cors\(\{\s*origin:\s*process\.env\.CLIENT_ORIGIN\s*\|\|\s*'http:\/\/localhost:3000'\s*\}\)\);/,"app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:3000', credentials: true }));",'CORS');
  server=change(server,/app\.get\('\/api\/health'/,"mountAccounts(app, Product, Order);\napp.get('/api/health'",'account routes');
  if(extended)server=change(server,/Order\.create\(\{\s*tokenHash,/,"Order.create({userId:req.account?._id,tokenHash,",'new order ownership (extended backend)');
  else server=change(server,/new Order\(\{\s*tokenHash:/,"new Order({userId: req.account?._id, tokenHash:",'new order ownership');
  server=change(server,/Promise\.all\(\[Product\.init\(\),\s*Order\.init\(\)\]\)/,"Promise.all([Product.init(),Order.init(),User.init(),Session.init()])",'model indexes');
  updates['server/index.js']=server;
  api=change(api,/const API\s*=\s*process\.env\.REACT_APP_API_URL\s*\|\|\s*'http:\/\/localhost:5000\/api';/,"const API = process.env.REACT_APP_API_URL || (process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:5000/api');",'API base');
  api=change(api,/const response\s*=\s*await fetch\(API\s*\+\s*path,\s*\{/,"$&\n    credentials: 'include',",'API credentials');
  updates['src/api.js']=api;
  app=change(app,/import LoginSignup from '\.\/Pages\/LoginSignup';/,"$&\nimport AdminDashboard from './Pages/AdminDashboard';\nimport AccountOrders from './Pages/AccountOrders';\nimport { AccountProvider } from './Context/AccountContext';",'App imports');
  app=change(app,/<Route\s+path=["']\/login["']\s+element=\{\s*<LoginSignup\s*\/>\s*\}\s*\/>/,"$&\n      <Route path=\"/orders\" element={<AccountOrders/>}/>\n      <Route path=\"/admin\" element={<AdminDashboard/>}/>",'account routes');
  app=app.replace(/useEffect\(\(\)\s*=>\s*window\.scrollTo\(0,\s*0\),\s*\[pathname\]\)/,"useEffect(()=>{window.scrollTo(0,0);},[pathname])");
  updates['src/App.js']=change(app,/export default App;/,"export default function AppWithAccount(){return <AccountProvider><App/></AccountProvider>;}",'App account provider');
  nav=change(nav,/import \{ShopContextData\} from '\.\.\/\.\.\/Context\/ShopContext';/,"$&\nimport {useAccount} from '../../Context/AccountContext';",'Navbar imports');
  nav=change(nav,/const \{getTotalCartItems\}=useContext\(ShopContextData\);/,"$&\n  const {user}=useAccount();",'Navbar account');
  nav=change(nav,/aria-label="Guest account"/,"aria-label={user?'My account':'Sign in'}",'Navbar label');
  updates['src/components/Navbar/Navbar.jsx']=change(nav,/<span>Guest<\/span>/,"<span>{user?'Account':'Sign in'}</span>",'Navbar link');
  if(extended){
    let orders=read('src/Pages/AccountOrders.jsx');
    orders=change(orders,/test_paid:'Test paid'/,"test_paid:'Test paid',live_paid:'Live payment verified'",'live order status');
    orders=change(orders,/'Demo order — no real payment':'Test order'/,"'Demo order — no real payment':o.mode==='razorpay_live'?'Live order':'Test order'",'order mode label');
    updates['src/Pages/AccountOrders.jsx']=orders;
    let admin=read('src/Pages/AdminDashboard.jsx');
    admin=change(admin,/Recent completed demos\/tests/,'Recent paid orders (all modes)','admin payment label');
    admin=change(admin,/\['demo_paid','test_paid'\]\.includes/,"['demo_paid','test_paid','live_paid'].includes",'admin payment count');
    admin=change(admin,/Read-only payment status\. No live payments or manual payment confirmation\./,'Read-only payment status. No manual payment confirmation or refunds from this dashboard.','admin payment capability');
    updates['src/Pages/AdminDashboard.jsx']=admin;
  }
  // The older test fixture omitted payment.id, required by the stricter extended verifier.
  // Update the test only if the original fixture is present; never weaken payment checks.
  if(extended&&fs.existsSync(path.join(root,'server/test/payment.test.js'))){
    const fixture=read('server/test/payment.test.js');
    if(fixture.includes("const payment={order_id:'order_a',amount:49950,currency:'INR',status:'captured',method:'upi'};")){
      let revised=change(fixture,/const payment=\{order_id:'order_a',amount:49950,currency:'INR',status:'captured',method:'upi'\};/,"const payment={id:'pay_a',order_id:'order_a',amount:49950,currency:'INR',status:'captured',method:'upi'};",'payment test fixture');
      revised=revised.replace(/\{method:'card'\}\]\)assert\.equal/, "{method:'card'},{id:undefined},{id:'invalid'},{amount_refunded:1}])assert.equal");
      updates['server/test/payment.test.js']=revised;
    }
  }
  // Keep existing Vercel options. Add the backend proxy before SPA fallback.
  const config=fs.existsSync(path.join(root,'vercel.json'))?JSON.parse(read('vercel.json')):{rewrites:[{source:'/(.*)',destination:'/index.html'}]};
  const rewrite={source:'/api/:path*',destination:'https://shopcart-backend-mwp4.onrender.com/api/:path*'};
  if(config.routes)throw Error('Existing Vercel routes configuration needs manual merge. No changes applied.');
  config.rewrites=[rewrite,...(config.rewrites||[]).filter(r=>r.source!==rewrite.source)];
  updates['vercel.json']=JSON.stringify(config,null,2)+'\n';
  for(const [file,contents] of Object.entries(updates))fs.writeFileSync(path.join(root,file),contents);
  console.log('Account upgrade applied to '+Object.keys(updates).length+' existing files. Existing storefront and payment verification preserved. Test with PAYMENT_MODE=demo before deployment.');
}catch(error){console.error(error.message);process.exitCode=1;}
