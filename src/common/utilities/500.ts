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

   export function transformSpecifiedTimings(dto: any) {
    if (dto.timings) {
      if (dto.timings.all_days) {
        dto.timings.all_days.timings.forEach(timing => {
          if (timing.is_edit_delete !== undefined) {
            timing.is_edit_delete = true; // Set is_edit_delete to true for all timings in all_days
          }
        });
      }
      // Iterate over the specified days and set is_edit_delete to true for each timing
      if (dto.timings.specified) {
      dto.timings.specified?.forEach(day => {
        day.timings.forEach(timing => {
           
          if (timing.is_edit_delete === false) {
            timing.is_edit_delete = true;
          }
        });
      });
    }
    }

//    console.log(dto.timings.specified[0]);
    return dto; // Returning the modified DTO
  }

  export async function vendorWithRestaurant(vendorModel,vendor_id){
   
    return  await vendorModel.aggregate([
      {
        $match: { "_id": new mongoose.Types.ObjectId(vendor_id) } // Match by order _id
      },
        {$lookup:{
          "from":"restaurants",
          "localField":"_id",
          "foreignField":"vendor_id",
          "as":"restaurant"
        }},
  
  {
      $unwind: {
        path: "$restaurants",
        preserveNullAndEmptyArrays: true // In case the vendor has no restaurants
      }
    }
      ])
  }
  
  