import {runWatchers} from "../src/lib/watchers/runner";
const result=await runWatchers();
console.log(JSON.stringify(result,null,2));
if(result.results.some(x=>x.status==="failed"))process.exitCode=1;
