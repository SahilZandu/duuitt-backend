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
    if (dto.timings && dto.timings.is_all_day === false) {
      // Iterate over the specified days and set is_edit_delete to true for each timing
      dto.timings.specified?.forEach(day => {
        day.timings.forEach(timing => {
           
          if (timing.is_edit_delete === false) {
            timing.is_edit_delete = true;
          }
        });
      });
    }
    
//    console.log(dto.timings.specified[0]);
    return dto; // Returning the modified DTO
  }
  
  