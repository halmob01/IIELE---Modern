// Source provenance: see README.md; revision 5d11f18f7da6e50ae033226e54fd14ad3243d156, core/market.js, blob 0caece9a6a5df6949b789ee58184ff23ff8bc949; UMD to ESM only.
/* Pure bounded exchange, no domain or IO. Quantities and monetary units are integers. */
const nonnegative=x=>Number.isSafeInteger(x)&&x>=0;
function quote({supply,demand,minPrice,maxPrice,spread,importFloor,exportCapacity,importCapacity,fee=0}){
 if(![supply,demand,minPrice,maxPrice,spread,importFloor,exportCapacity,importCapacity,fee].every(nonnegative)||minPrice<1||minPrice>maxPrice||spread<1||importFloor<=maxPrice)throw Error('Invalid quote');
 const pressure=Math.max(-1,Math.min(1,(demand-supply)/Math.max(1,demand)));
 const salePrice=Math.min(maxPrice,Math.max(minPrice,Math.round((minPrice+maxPrice)/2+pressure*(maxPrice-minPrice)/2)));
 return {salePrice,importPrice:Math.max(importFloor,salePrice+spread),exportCapacity,importCapacity,fee};
}
function settle(q,{available,need,reserve,coins,investmentReserve=0,allowSale=false,importTarget=null}){
 if(!q||![q.salePrice,q.importPrice,q.exportCapacity,q.importCapacity,q.fee,available,need,reserve,coins,investmentReserve].every(nonnegative)||q.salePrice<1||q.importPrice<=q.salePrice||coins<q.fee+investmentReserve||!(importTarget===null||nonnegative(importTarget)))throw Error('Invalid exchange');
 const budget=coins-q.fee-investmentReserve;
 const purchased=importTarget===null?0:Math.min(q.importCapacity,Math.floor(budget/q.importPrice),Math.max(0,need+importTarget-available));
 const sold=allowSale&&purchased===0?Math.min(q.exportCapacity,Math.max(0,available-need-reserve)):0;
 return {purchased,buyCost:purchased*q.importPrice,sold,grainRevenue:sold*q.salePrice,fee:q.fee};
}
export {quote,settle};
