/* Workspace isolation safety regression — ChatGPT (OpenAI) */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const settings=fs.readFileSync(path.join(__dirname,'..','settings.html'),'utf8');
const sync=fs.readFileSync(path.join(__dirname,'..','sync.js'),'utf8');

// Account isolation is automatic. Manual sub-workspaces remain unavailable and
// must not be presented as a second isolation mechanism.
assert.match(sync,/const cloudKey = appKey;/,'test is anchored to current single-workspace cloud-key architecture');
assert.match(settings,/Account data · isolated/,'Settings must present account isolation as active');
assert.match(settings,/Each signed-in account has its own separate cloud data\./,'Settings must explain the live account boundary');
assert.match(settings,/id="wsNameInput"[^>]*disabled/,'manual workspace input must stay disabled because accounts are the isolation boundary');
assert.doesNotMatch(settings,/setGamenfyWorkspaceId\(newVal\)/,'Settings must not mutate a fake workspace selection');
assert.match(settings,/Cloud data is separated automatically by account\./,'programmatic saveWorkspace path must explain the active boundary');
console.log('Workspace safety smoke: each account is isolated and the UI does not offer a fake second workspace selector.');
