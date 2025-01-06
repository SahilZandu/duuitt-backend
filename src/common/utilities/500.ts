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

  export  const transformSpecifiedTimings = (data: any) => {

   // console.log(data)
   const specifiedTimings = data.restaurant.timings?.specified;

//    Create a new array based on the structure
    const newSpecifiedTimings = Object.keys(specifiedTimings).map(dayIndex => {
      const dayData = specifiedTimings[dayIndex];
      return {
        outlet_status: dayData.outlet_status,
        timings: dayData.timings.map(timing => ({
          is_edit_delete: timing.is_edit_delete,
          open_times: timing.open_times,
          close_time: timing.close_time,
          days_of_week:timing.days_of_week
        }))
      };
    });
  
    // Replace the original specified structure with the new one
    data.restaurant.timings.specified = newSpecifiedTimings;
    
    return data;
  };
  