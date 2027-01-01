import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
if (process.env.E2E_LIVE_DEMO !== 'existing-quota-approved' || !process.env.CONTEXTDESK_URL) {
  throw new Error('Check provider quota, then set CONTEXTDESK_URL and E2E_LIVE_DEMO=existing-quota-approved.');
}
(async()=>{const base=new URL(process.env.CONTEXTDESK_URL).origin,b=await chromium.launch({headless:true,args:['--no-sandbox']});let ctx,p,phase='start',results=[],checks=[];
try{
 ctx=await b.newContext({viewport:{width:1440,height:900}});p=await ctx.newPage();p.setDefaultTimeout(60000);let errors=[];p.on('pageerror',e=>errors.push(e.name));
 await p.goto(base,{waitUntil:'networkidle'});await p.getByRole('heading',{name:/Ask your documents/}).waitFor();
 assert.equal((await ctx.request.get(base+'/api/workspaces')).status(),401);checks.push('public landing and private API');
 let pending=p.waitForResponse(r=>r.url().includes('/api/demo/start')&&r.request().method()==='POST',{timeout:180000});
 await p.getByRole('button',{name:/Try demo/}).click();assert.equal((await pending).status(),200);
 await p.getByRole('heading',{name:'Start with a question'}).waitFor();checks.push('guest demo opened');
 const list=await(await ctx.request.get(base+'/api/workspaces')).json();assert.equal(list.workspaces.length,2);
 const fixture=JSON.parse(fs.readFileSync(new URL('../fixtures/rag-cases.json', import.meta.url),'utf8'));
 async function ask(label,question,expected){phase=label;let t=Date.now();const next=p.waitForResponse(r=>r.url().includes('/api/chat')&&r.request().method()==='POST',{timeout:200000});
 await p.getByLabel('Ask a question').fill(question);await p.getByRole('button',{name:'Send ↑'}).click();let r=await next;let a=await r.json();
 results.push({label,question,expected,status:r.status(),latencyMs:Date.now()-t,answer:a.answer||null,citations:(a.citations||[]).map(c=>c.filename),retrieved:(a.retrieval?.chunks||[]).map(c=>c.filename),tools:(a.toolCalls||[]).map(c=>({name:c.name,status:c.status,simulated:!!c.result?.simulated}))});
 fs.writeFileSync(new URL('../../reports/production-smoke.json', import.meta.url),JSON.stringify({checks,results},null,2));
 assert.ok(r.ok());await p.waitForFunction(()=>!document.querySelector('.composer button')?.textContent?.includes('Working'),{timeout:180000});return a;
 }
 let c=fixture.find(x=>x.workspace==='Acme Technologies'&&x.fact==='24');let a=await ask('dataset-direct',c.question,{source:c.source,fact:c.fact});assert.ok(a.citations.length);
 let missing=fixture.find(x=>!x.source&&x.workspace==='Acme Technologies');await ask('dataset-missing',missing.question,{outOfScope:true});
 phase='switch';await p.getByLabel('Select workspace').selectOption(list.workspaces.find(w=>w.name==='Nova Industries').id);await p.getByRole('heading',{name:'Start with a question'}).waitFor();
 c=fixture.find(x=>x.workspace==='Nova Industries'&&x.fact==='18');a=await ask('dataset-other-workspace',c.question,{source:c.source,fact:c.fact});assert.ok(a.citations.length);
 a=await ask('task','Create a task to review the leave policy.',{tool:'save_task'});assert.ok(a.toolCalls.some(t=>t.name==='save_task'&&t.status==='success'));
 const box=p.locator('.task-list input[type=checkbox]').first();await box.waitFor();
 let patch=p.waitForResponse(r=>r.url().includes('/api/tasks/')&&r.request().method()==='PATCH');await box.check();assert.equal((await patch).status(),200);
 p.once('dialog',d=>d.accept());let del=p.waitForResponse(r=>r.url().includes('/api/tasks/')&&r.request().method()==='DELETE');await p.locator('.task-list button').first().click();assert.equal((await del).status(),200);checks.push('task completion and deletion');
 a=await ask('summary','Prepare a summary of the leave policy.',{tool:'send_channel_summary'});assert.ok(a.toolCalls.some(t=>t.name==='send_channel_summary'&&t.status==='success'&&t.result.simulated));
 checks.push('summary simulated');
 assert.equal((await ctx.request.post(base+'/api/demo/reset',{headers:{Origin:base}})).status(),200);checks.push('reset');
 await p.getByRole('button',{name:'Exit demo'}).click();await p.getByRole('heading',{name:/Ask your documents/}).waitFor();assert.equal((await ctx.request.get(base+'/api/workspaces')).status(),401);checks.push('exit and private API');assert.deepEqual(errors,[]);checks.push('no page errors');
 console.log('Production browser passed, '+results.length+' cases.');
}catch(e){console.log('Production stopped at '+phase+' '+e.name+' '+String(e.message).slice(0,160));process.exitCode=1}
finally{fs.writeFileSync(new URL('../../reports/production-smoke.json', import.meta.url),JSON.stringify({checks,results},null,2));if(ctx){try{await ctx.request.post(base+'/api/demo/exit',{headers:{Origin:base}})}catch{}await ctx.close()}await b.close()}
})();