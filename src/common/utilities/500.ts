import mongoose from "mongoose";
const _500_error  = {
    statusCode:500,
    data:null,
    message:"Something went wrong",
    status:"faliure"
  }
   
 export  function getObjectId(_id){
   return  new mongoose.Types.ObjectId(_id); 
  }
   export  {_500_error};