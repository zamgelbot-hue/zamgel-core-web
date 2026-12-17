import {finalizePilotProvision} from "./bridge-provision-operator.mjs";
try{console.log(JSON.stringify(await finalizePilotProvision(process.env)));}catch{console.error("Provisioning not confirmed. Review request and target configuration privately; preserve same secret for retry.");process.exitCode=1;}
