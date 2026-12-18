require('dotenv').config();
const mongoose=require('mongoose');
const {User}=require('./accountModels');
const {validEmail}=require('./accountSecurity');
async function main(){
  const email=process.argv[2]?.trim().toLowerCase();
  if(!validEmail(email)||!process.env.MONGODB_URI)throw Error('Usage: node promoteAdmin.js <registered-email> (MONGODB_URI required)');
  await mongoose.connect(process.env.MONGODB_URI);
  const user=await User.findOneAndUpdate({email},{$set:{role:'admin'}},{new:true});
  if(!user)throw Error('Account not found. Register first.');
  console.log('Administrator role assigned in database:',mongoose.connection.name);
}
main().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>mongoose.disconnect());
