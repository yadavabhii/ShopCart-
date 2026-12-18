const test=require('node:test');
const assert=require('node:assert/strict');
const {token,digest,validPassword,hashPassword,verifyPassword,parseToken,productInput}=require('../accountSecurity');
test('password hashes salted; correct and invalid password checked',async()=>{
  const p='a long demo password';
  const a=await hashPassword(p),b=await hashPassword(p);
  assert.notEqual(a,b);
  assert.equal(await verifyPassword(p,a),true);
  assert.equal(await verifyPassword('different password',a),false);
  assert.equal(await verifyPassword(p,null),false);
  assert.equal(validPassword('short'),false);
});
test('session tokens use random 256 bits and cookie parsing rejects bad values',()=>{
  const a=token();assert.match(a,/^[a-f0-9]{64}$/);assert.notEqual(a,token());assert.notEqual(a,digest(a));
  assert.equal(parseToken('x=1; shopcart_session='+a,'shopcart_session'),a);
  assert.equal(parseToken('shopcart_session=bad','shopcart_session'),null);
});
test('product payload allowlist rejects price and bad category and ignores supplied IDs',()=>{
  const p={id:6,category:'men',name:' Sample ',image:'https://example.com/p.png',new_price:900,old_price:1000,sizes:['M','M','One Size'],role:'admin'};
  const result=productInput(p);assert.equal(result.name,'Sample');assert.deepEqual(result.sizes,['M','One Size']);assert.equal(result.id,undefined);assert.equal(result.role,undefined);
  assert.throws(()=>productInput({...p,new_price:-1}));assert.throws(()=>productInput({...p,category:'admin'}));assert.throws(()=>productInput({...p,image:'javascript:alert(1)'}));
});
