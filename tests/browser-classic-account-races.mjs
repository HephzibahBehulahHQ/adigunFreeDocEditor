// Retired classic URL exercises the current private Workbench, never the historical editor.
import assert from 'node:assert/strict';
import {chromium,webkit} from '../ui-rebuild/node_modules/playwright-core/index.mjs';
import {nativeAccountServer} from './fixtures/native-staged-account-server.mjs';
const rows=[],staged=process.env.CLASSIC_STAGED_DIR||new URL('../.wrangler/account-assets/',import.meta.url).pathname;
for(const engine of(process.env.CLASSIC_ENGINES||'chromium').split(','))for(const width of [320,1440])for(const returnToLanding of [false,true]){
 console.log('BEGIN',engine,width,returnToLanding);const fixture=await nativeAccountServer(staged),browser=await(engine==='webkit'?webkit:chromium).launch({executablePath:engine==='webkit'?process.env.PRODUCT_TEST_WEBKIT:process.env.BROWSER_EXECUTABLE_PATH||'/usr/bin/chromium',args:engine==='webkit'?[]:['--no-sandbox']});
 try{
 await fixture.holdNextNoStart();const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage(),api=[];page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',async response=>{if(response.url()===fixture.url+'/api/account')try{api.push({request:response.request().postDataJSON(),response:await response.json()})}catch(error){if(!page.isClosed())errors.push('Account response decode: '+error.message)}});
 await page.goto(fixture.url+'/?classic=1');await fixture.waitForNoStartHeld();assert.equal(await page.locator('#adigun-suite-root').count(),1);assert.equal(await page.locator('#document,#workbook-title').count(),0);assert.equal(await page.locator('.file-main').count(),0);assert.equal((await context.cookies()).some(c=>c.name.includes('trial')),false);
 await page.locator('.hb-product-header>.hb-open-studio').click();if(returnToLanding){await page.locator('.hb-studio-command>a').click();assert.equal(new URL(page.url()).hash,'#landing')}
 await fixture.releaseNoStart();const responseDeadline=Date.now()+10000;while(api.length<1&&Date.now()<responseDeadline)await page.waitForTimeout(20);assert.ok(api.length>=1,'Held native Worker response completed');
 if(returnToLanding){assert.equal((await context.cookies()).some(c=>c.name.includes('trial')),false,'Returning to landing cannot mint a phantom guest lease');assert.ok(api.every(call=>call.request.allowStart===false));assert.equal(await page.locator('.studio-trial-gate').count(),0);assert.equal(await page.locator('[data-account-service]').count(),0)}
 else{await page.waitForFunction(()=>!document.querySelector('#adigun-suite-root').inert&&document.querySelector('.studio-trial-status')?.textContent.includes('Guest'));assert.ok(api.some(call=>call.request.allowStart===true&&call.response.remainingMs===240000),'Studio revalidates through actual native Worker after initial pending request');assert.ok((await context.cookies()).find(c=>c.name==='qa-adigunfreedoceditor-trial')?.httpOnly);assert.equal(await page.locator('[data-account-service]').count(),0)}
 assert.equal(await page.locator('.file-main').count(),0,'No race assigns historical/seeded private data');assert.deepEqual(errors,[]);rows.push({engine,width,returnToLanding,retiredClassic:true,heldInitialNativeResponse:true,noPhantomTrial:true,emptyPrivateWorkspace:true,requests:api.map(v=>({allowStart:v.request.allowStart,remainingMs:v.response.remainingMs}))});await context.close();console.log('PASS',engine,width,returnToLanding);
 }finally{await browser.close();await fixture.close()}
}
console.log(JSON.stringify(rows,null,2));
