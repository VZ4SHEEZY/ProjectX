#!/usr/bin/env node
'use strict';
/** Trigger Render redeploy for cyberdope-api-staging (no env mutation). */
const fs = require('fs');
const path = require('path');

const SERVICE = 'srv-dahgb0vqj5pc73ajc9sg';
const RENDER_KEY = fs.readFileSync(path.join(process.env.HOME, '.local/share/cybot/secrets/render-api-key'), 'utf8').trim();

async function main() {
  const commitId = process.argv[2] || process.env.DEPLOY_COMMIT || '';
  const body = commitId ? { commitId } : {};
  const trigger = await fetch(`https://api.render.com/v1/services/${SERVICE}/deploys`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${RENDER_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const dep = await trigger.json();
  if (!trigger.ok) {
    console.error(JSON.stringify({ ok: false, status: trigger.status, dep }, null, 2));
    process.exitCode = 1;
    return;
  }
  console.log(JSON.stringify({ ok: true, service: SERVICE, deployId: dep.id, status: dep.status }, null, 2));
}

main().catch(err => {
  console.error(err.message);
  process.exitCode = 1;
});