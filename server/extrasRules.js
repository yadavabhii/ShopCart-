const paidStatuses=['demo_paid','test_paid','live_paid'];
const stages=['placed','packed','shipped','delivered'];
const fail=message=>Object.assign(new Error(message),{status:400});
const nextShipment=(current,next)=>stages.includes(current)&&stages.indexOf(next)===stages.indexOf(current)+1;
function positiveId(value){const id=Number(value);if(!Number.isSafeInteger(id)||id<1)throw fail('Invalid product ID.');return id;}
function reviewInput(body){const {rating,comment}=body||{};if(!Number.isInteger(rating)||rating<1||rating>5||typeof comment!=='string'||!comment.trim()||comment.trim().length>500)throw fail('Choose 1–5 stars and write 1–500 characters.');return {rating,comment:comment.trim()};}
module.exports={paidStatuses,stages,nextShipment,positiveId,reviewInput};
