const {fail} = require('./payment');
const MODES = ['demo','razorpay_test','razorpay_live'];
function gatewayMode(mode){return mode==='razorpay_test'||mode==='razorpay_live';}
function paidStatus(mode){return {demo:'demo_paid',razorpay_test:'test_paid',razorpay_live:'live_paid'}[mode];}
function loadConfig(env){
  const mode=env.PAYMENT_MODE||'demo',keyId=(env.RAZORPAY_KEY_ID||'').trim(),secret=(env.RAZORPAY_KEY_SECRET||'').trim();
  const webhookSecret=(env.RAZORPAY_WEBHOOK_SECRET||'').trim();
  const origin=env.CLIENT_ORIGIN||'http://localhost:3000';
  const host=env.HOST||'127.0.0.1';
  if(!MODES.includes(mode))throw Error('Invalid PAYMENT_MODE.');
  if(gatewayMode(mode)){
    const prefix=mode==='razorpay_live'?'rzp_live_':'rzp_test_';
    if(!keyId.startsWith(prefix)||keyId.length<=prefix.length||!secret)throw Error('Use matching Razorpay '+(mode==='razorpay_live'?'LIVE':'TEST')+' credentials.');
  }
  let maxLiveAmount=0;
  if(mode==='razorpay_live'){
    if(env.LIVE_PAYMENTS_ENABLED!=='true')throw Error('Live payments disabled. Set LIVE_PAYMENTS_ENABLED=true only after reviewing the live checklist.');
    if(webhookSecret.length<24||webhookSecret===secret)throw Error('Set a separate random RAZORPAY_WEBHOOK_SECRET (24+ characters).');
    maxLiveAmount=Number(env.LIVE_MAX_AMOUNT_PAISE||200000);
    if(!Number.isSafeInteger(maxLiveAmount)||maxLiveAmount<100||maxLiveAmount>100000000)throw Error('Invalid LIVE_MAX_AMOUNT_PAISE.');
    if(env.LIVE_LOCAL_PILOT==='true'){
      if(host!=='127.0.0.1'||origin!=='http://localhost:3000')throw Error('Local live pilot must bind to 127.0.0.1 with localhost frontend.');
    }else{
      const url=new URL(origin);
      if(url.protocol!=='https:'||['localhost','127.0.0.1','[::1]'].includes(url.hostname)||url.origin!==origin)throw Error('Live deployment requires a public HTTPS CLIENT_ORIGIN, or an explicitly enabled local pilot.');
    }
  }
  return {mode,keyId,secret,webhookSecret,origin,host,maxLiveAmount};
}
function checkLiveAmount(amount,cfg,confirmed){
  if(cfg.mode==='razorpay_live'){
    if(confirmed!==true)throw fail('Confirm that this order will charge real money.');
    if(amount>cfg.maxLiveAmount)throw fail('Order exceeds merchant live payment limit.');
  }
}
module.exports={gatewayMode,paidStatus,loadConfig,checkLiveAmount};
