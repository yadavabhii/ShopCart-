const {test}=require('node:test');
const assert=require('node:assert/strict');
const {nextShipment,reviewInput,positiveId}=require('../extrasRules');
test('shipment only advances by one stage',()=>{assert.equal(nextShipment('placed','packed'),true);assert.equal(nextShipment('shipped','delivered'),true);for(const [a,b] of [['placed','shipped'],['packed','placed'],['delivered','placed'],['unknown','placed']])assert.equal(nextShipment(a,b),false);});
test('reviews validate and ignore caller supplied identity',()=>{assert.deepEqual(reviewInput({rating:5,comment:' nice ',userId:'bad'}),{rating:5,comment:'nice'});for(const bad of [{rating:6,comment:'x'},{rating:3.2,comment:'x'},{rating:5,comment:' '},{rating:5,comment:'x'.repeat(501)}])assert.throws(()=>reviewInput(bad));});
test('product identifiers must be positive safe integers',()=>{assert.equal(positiveId('42'),42);for(const v of ['abc','0','1.5','-4','Infinity'])assert.throws(()=>positiveId(v));});
