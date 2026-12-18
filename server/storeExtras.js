const mongoose=require('mongoose');
const {Schema}=mongoose;
const {paidStatuses,nextShipment,reviewInput,positiveId}=require('./extrasRules');
const savedSchema=new Schema({userId:{type:Schema.Types.ObjectId,required:true,unique:true},productIds:{type:[Number],default:[]}},{timestamps:true});
const reviewSchema=new Schema({userId:{type:Schema.Types.ObjectId,required:true},productId:{type:Number,required:true},rating:{type:Number,required:true,min:1,max:5},comment:{type:String,required:true,maxlength:500}},{timestamps:true});
reviewSchema.index({userId:1,productId:1},{unique:true});
reviewSchema.index({productId:1,updatedAt:-1});
const Saved=mongoose.model('ShopWishlist',savedSchema);
const Review=mongoose.model('ShopReview',reviewSchema);
const initExtras=()=>Promise.all([Saved.init(),Review.init()]);
const fail=(message,status=400)=>Object.assign(new Error(message),{status});
function mountExtras(app,Product,Order,{optionalAccount,requireAccount,requireAdmin,originGuard,noStore}){
  const account=[noStore,originGuard,optionalAccount,requireAccount];
  app.get('/api/wishlist',...account,async(req,res)=>{
    const row=await Saved.findOne({userId:req.account._id}).lean();
    res.json({ids:row?.productIds||[]});
  });
  app.put('/api/wishlist/:id',...account,async(req,res)=>{
    const id=positiveId(req.params.id);
    if(!await Product.exists({id}))throw fail('Product not found.',404);
    const userId=req.account._id;
    // Build at most one list per user, and atomically limit size.
    try{await Saved.updateOne({userId},{$setOnInsert:{userId,productIds:[]}},{upsert:true});}catch(e){if(e.code!==11000)throw e;}
    await Saved.updateOne({userId,productIds:{$ne:id},'productIds.199':{$exists:false}},{$addToSet:{productIds:id}});
    const row=await Saved.findOne({userId}).lean();
    if(!row?.productIds.includes(id))throw fail('Wishlist limit reached (200). Remove an item first.',409);
    res.json({ids:row.productIds});
  });
  app.delete('/api/wishlist/:id',...account,async(req,res)=>{
    const row=await Saved.findOneAndUpdate({userId:req.account._id},{$pull:{productIds:positiveId(req.params.id)}},{returnDocument:'after'}).lean();
    res.json({ids:row?.productIds||[]});
  });
  app.get('/api/products/:id/reviews',noStore,optionalAccount,async(req,res)=>{
    const productId=positiveId(req.params.id);
    const [summary,rows,mine,eligible]=await Promise.all([
      Review.aggregate([{$match:{productId}},{$group:{_id:null,count:{$sum:1},average:{$avg:'$rating'}}}]),
      Review.find({productId}).sort({updatedAt:-1}).limit(20).select('rating comment updatedAt').lean(),
      req.account?Review.findOne({productId,userId:req.account._id}).select('rating comment').lean():null,
      req.account?Order.exists({userId:req.account._id,status:{$in:paidStatuses},'items.productId':productId}):false
    ]);
    res.json({count:summary[0]?.count||0,average:summary[0]?.average||0,reviews:rows,mine,eligible:Boolean(eligible)});
  });
  app.put('/api/products/:id/reviews',...account,async(req,res)=>{
    const productId=positiveId(req.params.id),userId=req.account._id;
    const input=reviewInput(req.body);
    if(!await Product.exists({id:productId}))throw fail('Product not found.',404);
    if(!await Order.exists({userId,status:{$in:paidStatuses},'items.productId':productId}))throw fail('Purchase this product with your account before reviewing.',403);
    try{await Review.findOneAndUpdate({userId,productId},{$set:input},{upsert:true,runValidators:true});}
    catch(e){if(e.code!==11000)throw e;await Review.updateOne({userId,productId},{$set:input},{runValidators:true});}
    res.json({ok:true});
  });
  app.delete('/api/products/:id/reviews',...account,async(req,res)=>{
    await Review.deleteOne({userId:req.account._id,productId:positiveId(req.params.id)});
    res.json({ok:true});
  });
  app.patch('/api/admin/orders/:id/shipment',...account,requireAdmin,async(req,res)=>{
    if(!mongoose.isValidObjectId(req.params.id))throw fail('Invalid order.',400);
    const order=await Order.findById(req.params.id).select('status shipmentStatus').lean();
    if(!order)throw fail('Order not found.',404);
    const current=order.shipmentStatus||'placed',next=req.body?.status;
    if(!paidStatuses.includes(order.status)||!nextShipment(current,next))throw fail('Only paid orders can move to the next delivery stage.',409);
    const match={_id:order._id,status:order.status,...(order.shipmentStatus?{shipmentStatus:current}:{$or:[{shipmentStatus:{$exists:false}},{shipmentStatus:'placed'}]})};
    const result=await Order.updateOne(match,{$set:{shipmentStatus:next}},{runValidators:true});
    if(!result.modifiedCount)throw fail('Order changed. Refresh and try again.',409);
    res.json({id:String(order._id),shipmentStatus:next});
  });
}
module.exports={mountExtras,initExtras};
