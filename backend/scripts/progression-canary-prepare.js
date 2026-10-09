'use strict';
// Explicit offline JSON only; never reads environment credentials or connects to services.
const fs = require('node:fs');
const canary = require('../progression/canary/preparation');
function read(file) {
  if (!file || fs.statSync(file).size > 2*1024*1024) throw new Error('BOUNDED_OFFLINE_INPUT_REQUIRED');
  return JSON.parse(fs.readFileSync(file,'utf8'));
}
try {
  const [command,file] = process.argv.slice(2);
  const input = read(file);
  const result = command === 'plan' ? canary.prepare(input) : command === 'check' ? canary.assess(input.plan,input.before,input.after,input.replay,input.health) : command === 'rollback-plan' ? canary.rollback(input) : (()=>{throw new Error('USE_PLAN_CHECK_OR_ROLLBACK_PLAN');})();
  console.log(JSON.stringify(result,null,2));
  if (result.status === 'STOP') process.exitCode = 1;
} catch (error) { console.error(JSON.stringify({status:'BLOCKED',code: /^[A-Z_]+$/.test(error.message) ? error.message : 'INVALID_OFFLINE_INPUT',liveActionsPerformed:false})); process.exitCode=1; }
