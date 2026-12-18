require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const mongoose = require('mongoose');
const { Product, Order } = require('./models');
const {mountAccounts,User,Session,initExtras}=require('./accounts');
const { fail, hash, signatureValid, rawSignatureValid, priceOrder, validateCustomer, capturedPaymentMatches } = require('./payment');
const {gatewayMode,paidStatus,loadConfig,checkLiveAmount}=require('./payment-config');
const cfg=loadConfig(process.env);
const {mode,keyId,secret,webhookSecret}=cfg;
const app=express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({origin:cfg.origin,credentials:true}));
const validToken=t=>typeof t==='string'&&/^[a-f0-9]{64}$/.test(t);
const paymentIdValid=id=>typeof id==='string'&&/^pay_[a-zA-Z0-9]+$/.test(id);
async function gateway(path,body){
  let response;
  try{
    response=await fetch('https://api.razorpay.com/v1/'+path,{
      method:body?'POST':'GET',
      headers:{Authorization:'Basic '+Buffer.from(keyId+':'+secret).toString('base64'),'Content-Type':'application/json'},
      ...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)
    });
  }catch{throw fail('Payment provider unavailable. Check status before retrying.',502);}
  if(!response.ok){console.error('Razorpay API HTTP status:',response.status);throw fail('Payment provider rejected the request. Check account, API keys and UPI settings.',502);}
  return response.json();
}
async function markPaid(order,paymentId,eventId){
  const update={status:paidStatus(order.mode),paymentId,paidAt:new Date()};
  if(eventId)update.lastWebhookEventId=eventId;
  const updated=await Order.findOneAndUpdate({_id:order._id,mode:order.mode,status:'pending'},{$set:update},{new:true,runValidators:true});
  const result=updated||await Order.findById(order._id);
  if(!result||result.paymentId!==paymentId||result.status!==paidStatus(order.mode))throw fail('Order payment conflict. Contact merchant support.',409);
  return result;
}
// Must precede express.json(): Razorpay signature is over the original bytes.
app.post('/api/razorpay/webhook',express.raw({type:'application/json',limit:'256kb'}),async(req,res)=>{
  if(!gatewayMode(mode)||!webhookSecret)return res.status(503).json({error:'Webhook not configured.'});
  if(!Buffer.isBuffer(req.body)||!rawSignatureValid(req.body,req.get('X-Razorpay-Signature'),webhookSecret))return res.status(401).json({error:'Invalid webhook signature.'});
  let event;
  try{event=JSON.parse(req.body.toString('utf8'));}catch{return res.status(400).json({error:'Invalid webhook payload.'});}
  if(event.event!=='payment.captured')return res.sendStatus(200);
  const entity=event.payload?.payment?.entity;
  if(!paymentIdValid(entity?.id)||typeof entity.order_id!=='string')return res.status(400).json({error:'Invalid payment entity.'});
  const order=await Order.findOne({gatewayOrderId:entity.order_id,mode});
  // Other orders in the same merchant account may legitimately be unrelated.
  if(!order)return res.sendStatus(200);
  if(order.status===paidStatus(mode)&&order.paymentId===entity.id)return res.sendStatus(200);
  const payment=await gateway('payments/'+encodeURIComponent(entity.id));
  if(!capturedPaymentMatches(payment,order)||payment.id!==entity.id){console.error('Webhook payment mismatch for order',order.id);return res.status(409).json({error:'Payment mismatch; review in dashboard.'});}
  await markPaid(order,payment.id,req.get('X-Razorpay-Event-Id'));
  res.sendStatus(200);
});
app.use(express.json({limit:'32kb'}));
app.use('/api/orders',rateLimit({windowMs:60000,limit:30,standardHeaders:true,legacyHeaders:false,message:{error:'Too many requests. Try again in a minute.'}}));
async function authorizedOrder(req){
  const token=req.get('X-Order-Token');
  if(!mongoose.isValidObjectId(req.params.id)||!validToken(token))throw fail('Order not found.',404);
  const order=await Order.findOne({_id:req.params.id,tokenHash:hash(token)});
  if(!order)throw fail('Order not found.',404);
  return order;
}
function publicOrder(order){
  return {id:order.id,amount:order.amount,currency:order.currency,status:order.status,mode:order.mode,paymentId:order.paymentId,items:order.items};
}
function orderResponse(order,token){
  if(order.mode!==mode)throw fail('This order belongs to another payment mode.',409);
  if(gatewayMode(mode)&&!order.gatewayOrderId)throw fail('Order setup is incomplete. No payment screen was issued; contact merchant if unsure.',409);
  return {...publicOrder(order),token,gatewayOrderId:order.gatewayOrderId,keyId:gatewayMode(mode)?keyId:undefined};
}
mountAccounts(app, Product, Order);
app.get('/api/health',(_req,res)=>res.json({ok:mongoose.connection.readyState===1,mode}));
app.get('/api/products',async(_req,res)=>res.json(await Product.find().sort({id:1}).select('-_id -__v').lean()));
app.post('/api/orders',async(req,res)=>{
  const token=req.body?.checkoutToken;
  if(!validToken(token))throw fail('Missing checkout attempt token.');
  const tokenHash=hash(token);
  const existing=await Order.findOne({tokenHash});
  if(existing)return res.json(orderResponse(existing,token));
  if(req.body.expectedMode!==mode)throw fail('Payment mode changed. Refresh checkout before submitting.',409);
  const customer=validateCustomer(req.body.customer),items=req.body.items;
  if(!Array.isArray(items)||items.length>50)throw fail('Invalid cart.');
  const products=await Product.find({id:{$in:items.map(i=>i?.productId).filter(Number.isInteger)}}).lean();
  const {amount,lines}=priceOrder(items,products);
  checkLiveAmount(amount,cfg,req.body.confirmLive);
  // Do not open a live checkout for a price the customer has not reviewed.
  if(mode==='razorpay_live'&&req.body.reviewedAmount!==amount)throw fail('Prices changed. Refresh the catalog and review the new total.',409);
  let order;
  try{
    order=await Order.create({userId:req.account?._id,tokenHash,items:lines,customer,amount,mode,...(gatewayMode(mode)?{gatewayCreationState:'creating'}:{})});
  }catch(err){
    if(err.code!==11000)throw err;
    const prior=await Order.findOne({tokenHash});
    if(!prior)throw err;
    return res.json(orderResponse(prior,token));
  }
  if(gatewayMode(mode)){
    try{
      const remote=await gateway('orders',{amount,currency:'INR',receipt:order.id,partial_payment:false});
      if(remote.amount!==amount||remote.currency!=='INR'||typeof remote.id!=='string'||!/^order_[a-zA-Z0-9]+$/.test(remote.id))throw fail('Invalid gateway order.',502);
      order.gatewayOrderId=remote.id;order.gatewayCreationState='ready';await order.save();
    }catch(err){
      await Order.updateOne({_id:order._id,gatewayOrderId:{$exists:false}},{$set:{gatewayCreationState:'uncertain'}});
      throw err;
    }
  }
  res.status(201).json(orderResponse(order,token));
});
app.post('/api/orders/:id/demo',async(req,res)=>{
  const order=await authorizedOrder(req);
  if(mode!=='demo'||order.mode!=='demo')throw fail('Demo payments disabled.',403);
  if(req.body?.result!=='success')throw fail('Simulated payment failed. No money was charged.');
  res.json(publicOrder(await markPaid(order,'demo_'+order.id)));
});
app.post('/api/orders/:id/verify',async(req,res)=>{
  const order=await authorizedOrder(req);
  if(!gatewayMode(mode)||order.mode!==mode)throw fail('Payment verification unavailable in this mode.',403);
  const {razorpay_order_id,razorpay_payment_id,razorpay_signature}=req.body||{};
  if(!order.gatewayOrderId||razorpay_order_id!==order.gatewayOrderId||!paymentIdValid(razorpay_payment_id)||!signatureValid(order.gatewayOrderId,razorpay_payment_id,razorpay_signature,secret))throw fail('Invalid payment signature.',400);
  const payment=await gateway('payments/'+encodeURIComponent(razorpay_payment_id));
  if(payment.id!==razorpay_payment_id||!capturedPaymentMatches(payment,order))throw fail('Payment not yet verified as captured. Check status before paying again.',409);
  res.json(publicOrder(await markPaid(order,payment.id)));
});
app.post('/api/orders/:id/status',async(req,res)=>{
  let order=await authorizedOrder(req);
  let retryAllowed=order.status==='pending'&&order.mode===mode;
  if(gatewayMode(mode)&&order.mode===mode&&order.status==='pending'){
    if(!order.gatewayOrderId)throw fail('Order setup incomplete. Contact merchant support.',409);
    const payments=await gateway('orders/'+encodeURIComponent(order.gatewayOrderId)+'/payments');
    const paid=payments.items?.find(p=>capturedPaymentMatches(p,order));
    if(paid)order=await markPaid(order,paid.id);
    else retryAllowed=Array.isArray(payments.items)&&payments.items.every(p=>p.status==='failed');
  }
  res.json({...publicOrder(order),retryAllowed:order.status==='pending'&&retryAllowed});
});
app.use((_req,res)=>res.status(404).json({error:'Not found.'}));
app.use((err,_req,res,_next)=>{
  if(!err.status||err.status>=500)console.error(err.name,err.code||'');
  res.status(err.status||500).json({error:err.status&&err.status<500?err.message:'Payment or server request could not be completed. Check status before retrying.'});
});
async function start(){
  await mongoose.connect(process.env.MONGODB_URI||'mongodb://127.0.0.1:27017/shopcart');
  await Promise.all([Product.init(),Order.init(),User.init(),Session.init(),initExtras()]);
  const port=Number(process.env.PORT||5000);
  app.listen(port,cfg.host,()=>console.log('ShopCart API ready on port '+port+' ('+mode+')'));
}
start().catch(e=>{console.error('Backend failed:',e.message);process.exitCode=1;});
