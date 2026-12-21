import { apiRequest } from '../marketplace/apiClient.js';
export const rentalsApi={
 request:(equipmentId,startAt,endAt,notes='')=>apiRequest('/rentals',{method:'POST',body:JSON.stringify({equipmentId,startAt,endAt,notes})}),
 mine:()=>apiRequest('/rentals/mine'), received:()=>apiRequest('/rentals/received'),
 status:(id,status)=>apiRequest(`/rentals/${id}/status`,{method:'PATCH',body:JSON.stringify({status})})
};
