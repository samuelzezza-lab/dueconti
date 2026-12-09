import { checkTariffariDocuments } from "../src/lib/watchers/tariffari";
const result=await checkTariffariDocuments();
console.log(JSON.stringify(result,null,2));
if(result.results.some(x=>x.status==="failed"))process.exitCode=1;
