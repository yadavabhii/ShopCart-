const {test}=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const {loadConfig,checkLiveAmount,paidStatus}=require('../payment-config');
const {rawSignatureValid,capturedPaymentMatches}=require('../payment');
const env={PAYMENT_MODE:'razorpay_live',RAZORPAY_KEY_ID:'rzp_live_example',RAZORPAY_KEY_SECRET:'fake-key-secret',RAZORPAY_WEBHOOK_SECRET:'fake-separate-webhook-secret-long',LIVE_PAYMENTS_ENABLED:'true',LIVE_LOCAL_PILOT:'true'};
test('live is guarded and requires mode-matched credentials',()=>{
  assert.throws(()=>loadConfig({...env,LIVE_PAYMENTS_ENABLED:'false'}));
  assert.throws(()=>loadConfig({...env,RAZORPAY_KEY_ID:'rzp_test_example'}));
  assert.throws(()=>loadConfig({...env,RAZORPAY_WEBHOOK_SECRET:''}));
  assert.throws(()=>loadConfig({...env,LIVE_LOCAL_PILOT:'false'}));
  assert.throws(()=>loadConfig({...env,HOST:'0.0.0.0'}));
  assert.equal(loadConfig(env).mode,'razorpay_live');
  assert.equal(loadConfig({}).mode,'demo');
  assert.equal(loadConfig({...env,LIVE_LOCAL_PILOT:'false',CLIENT_ORIGIN:'https://shop.example.com'}).mode,'razorpay_live');
});
test('live requires confirmation and caps server amount',()=>{
  const cfg=loadConfig(env);
  assert.throws(()=>checkLiveAmount(10000,cfg,false));
  assert.throws(()=>checkLiveAmount(200001,cfg,true));
  assert.doesNotThrow(()=>checkLiveAmount(200000,cfg,true));
  assert.equal(paidStatus('razorpay_live'),'live_paid');
  assert.equal(paidStatus('razorpay_test'),'test_paid');
});
test('raw webhook HMAC validates exact bytes and rejects changed payloads',()=>{
  const secret='webhook-secret';
  const body=Buffer.from('{"event":"payment.captured","payload":{}}');
  const sig=crypto.createHmac('sha256',secret).update(body).digest('hex');
  assert.equal(rawSignatureValid(body,sig,secret),true);
  assert.equal(rawSignatureValid(Buffer.from(body+' '),sig,secret),false);
  assert.equal(rawSignatureValid(body,sig,'wrong-secret'),false);
  assert.equal(rawSignatureValid(body,'bad',secret),false);
});
test('captured payment must include valid provider ID',()=>{
  const order={gatewayOrderId:'order_a',amount:100,currency:'INR'};
  const payment={order_id:'order_a',amount:100,currency:'INR',status:'captured',method:'upi'};
  assert.equal(capturedPaymentMatches(payment,order),false);
  assert.equal(capturedPaymentMatches({...payment,id:'pay_a'},order),true);
});
