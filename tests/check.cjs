const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const origin=process.env.MAP_URL || require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../site/index.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
 try{
 const page=await browser.newPage({viewport:{width:1360,height:950}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin);
 const snaps=process.env.SNAPSHOTS;
 if(snaps) {
   await page.screenshot({path:snaps+'/desktop.png'});
   await page.setViewportSize({width:1200,height:630});
   await page.waitForTimeout(150);
   await page.screenshot({path:snaps+'/preview.png'});
 }
 assert.equal(await page.locator('.stop').count(),145);
 await page.locator('[data-id="1"]').hover();
 await page.locator('.preview').waitFor({state:'visible'});
 assert((await page.innerText('.preview')).includes('HappyRobot'));
 await page.keyboard.press('Escape');
 await page.locator('.preview').waitFor({state:'hidden'});
 await page.mouse.move(0,0);
 for(const width of [1360,1600,1280,1165,1080,1001,970,900,768,701,601,561,501,430,390,360,320]){
   await page.setViewportSize({width,height:900});
   await page.waitForTimeout(130);
   if(snaps&&[1080,390,768,320,1600,1165].includes(width))await page.screenshot({path:snaps+'/'+width+'.png'});
   for(const lens of ['industry','workflow','role','model']){
     await page.click('[data-by="'+lens+'"]');
     const fail=await page.evaluate(()=>{
       const bounds=el=>el.getBoundingClientRect();
       const issues=[];
       if(document.body.scrollWidth>innerWidth)issues.push('page too wide');
       if(bounds(document.querySelector('.brief-link')).height>105)issues.push('brief link wraps excessively');
       const art=bounds(document.querySelector('.art'));
       for(const text of document.querySelectorAll('.mast h1,.mast p')){
         const range=document.createRange(); range.selectNodeContents(text);
         if([...range.getClientRects()].some(r=>r.right>art.left+12))issues.push('header collision');
       }
       const stops=[...document.querySelectorAll('.stop span')];
       const boxes=stops.map(bounds);
       boxes.forEach((r,i)=>{
         const label=stops[i],track=bounds(label.closest('.track'));
         if(r.x<0||r.right>innerWidth||r.top<track.top-1||r.bottom>track.bottom+1)issues.push('bounds '+label.textContent);
         if(label.scrollWidth>label.clientWidth+1)issues.push('width '+label.textContent);
         if(boxes.slice(i+1).some(b=>b.x<r.right-1&&b.right>r.left+1&&b.top<r.bottom-1&&b.bottom>r.top+1))issues.push('overlap '+label.textContent);
       });return issues;
     });
     if(fail.length)console.log(width,lens,fail);
     errors.push(...fail);
     assert.equal(await page.locator('.stop').count(),145);
   }
   await page.click('[data-by="industry"]');
   if(width===1360&&snaps) {
     await page.locator('[data-id="1"]').click();
     await page.screenshot({path:snaps+'/profile.png',animations:'disabled'});
     await page.keyboard.press('Escape');
   }
 }
 await page.setViewportSize({width:390,height:800});
 await page.waitForTimeout(150);
 await page.fill('#search','HappyRobot');assert.equal(await page.locator('.stop').count(),1);
 await page.locator('.stop').click();
 assert.equal(await page.innerText('#panel-title'),'HappyRobot');
 await page.reload();assert.equal(await page.innerText('#panel-title'),'HappyRobot');
 await page.keyboard.press('Escape');await page.click('#clear');
 await page.click('[data-view=list]');assert.equal(await page.locator('.entry').count(),145);
 await page.selectOption('#line','Insurance');assert.equal(await page.locator('.entry').count(),13);
 await page.locator('.entry').first().click();await page.keyboard.press('ArrowRight');
 assert(await page.locator('dialog').isVisible());await page.click('#dismiss');
 await page.fill('#search','thisdoesnotexist');await page.click('[data-reset]');
 await page.click('[data-view=map]');
 await page.fill('#search','Cargofy');
 await page.locator('.stop').click();
 assert.equal(await page.locator('#panel a').count(),0);
 assert((await page.innerText('#panel')).includes('mismatch'));
 await page.keyboard.press('Escape');
 await page.click('#method');assert.equal(await page.innerText('#panel-title'),'About the map');await page.keyboard.press('Escape');
 await page.click('.brief-link');
 await page.waitForURL('**/brief.html');
 const briefURL=page.url();
 for(const width of [390,320,768,1360]){
   await page.setViewportSize({width,height:950});
   assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
   if(snaps)await page.screenshot({path:snaps+'/brief-'+width+'.png',fullPage:true});
   const chart = page.locator('#funding');
   await chart.scrollIntoViewIfNeeded();
   await page.mouse.move(0,0);
   assert.equal(await chart.locator('.band').count(),10);
   assert.equal(await chart.locator('#chart-total').textContent(),'$2.99B across 73 companies');
   if(snaps)await chart.screenshot({path:snaps+'/funding-'+width+'.png'});
   const checkMosaic=async () => {
     const geometry=await chart.evaluate(el=>{
       const horizontal = innerWidth>760;
       const rect=el.querySelector('.mosaic').getBoundingClientRect();
       const blocks=[...el.querySelectorAll('.block')];
       const area=blocks.reduce((sum,block)=>{const box=block.getBoundingClientRect();return sum+box.width*box.height},0);
       return {total:area/((horizontal ? rect.width : el.querySelector(".blocks").getBoundingClientRect().width)*rect.height),clipped:[...el.querySelectorAll('.caption')].filter(c=>{
         const r=c.getBoundingClientRect();
         return r.left<0 || r.right>innerWidth || (horizontal && r.bottom>el.querySelector('.reading').getBoundingClientRect().top);
       }).map(c=>c.textContent)};
     });
     assert.deepEqual(geometry.clipped,[],'Label outside chart at '+width+': '+geometry.clipped.join(', '));
     assert(Math.abs(geometry.total-1)<.001, String(geometry.total));
   };
   await checkMosaic();
   await chart.locator('[data-measure=count]').click();
   await checkMosaic();
   await chart.locator('[data-key="Insurance/Assistant"]').click();
   assert.match(await chart.locator('.reading').innerText(),/of .* companies/);
   assert(await chart.locator('.funders a').first().isVisible());
   await chart.locator('.contributors summary').click();
   await chart.locator('[data-measure=roundUSD]').click();
   await chart.locator('#outlier').check();
   await checkMosaic();
   assert.equal(await chart.locator('#chart-total').textContent(),'$2.44B across 72 companies');
   await chart.locator('#outlier').uncheck();
 }
 const briefLinks=await page.locator('article a[href^="index.html"]:not(.funders a)').evaluateAll(nodes=>nodes.map(a=>a.href));
 const expected=[30,78,17,20,21,14,145];
 const records=JSON.parse(require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../site/data.js'),'utf8').split('const DATA = ')[1].trim().slice(0,-1)).rows;
 const eligible=records.filter(r=>r.roundUSD);
 assert.equal(eligible.length,73);
 assert.equal(eligible.reduce((n,r)=>n+r.roundUSD,0),2991200000);
 const blocks=page.locator('.mosaic .block');
 for(const block of await blocks.all()){
   const [industry,role]=(await block.getAttribute('data-key')).split('/');
   const matching=eligible.filter(r=>r.industry===industry&&r.role===role);
   await block.focus();
   assert.deepEqual((await page.locator('.funders a span').allTextContents()).sort(),matching.map(r=>r.name+' ↗').sort());
   const money=matching.reduce((sum,r)=>sum+r.roundUSD,0);
   const actualArea=await block.evaluate(el=>{
     const box=el.getBoundingClientRect(), chart=el.closest('.mosaic').getBoundingClientRect();
     return box.width*box.height/(chart.width*chart.height);
   });
   assert(Math.abs(actualArea-money/2991200000)<0.0001);
 }
 const fundingTable=await page.locator('.funding tbody tr, .funding tfoot tr').evaluateAll(rows=>rows.map(row=>[...row.cells].map(cell=>cell.textContent)));
 assert.equal(fundingTable.length,11);
 // The curated notes put the named round first. Exclude cumulative raises.
 const hasBigRound=r=>/^\$(\d+(?:\.\d+)?)M(?:–\$[.\d]+M)? Series [ABCD]/.exec(r.funding)?.[1]>=50;
 for (const [sector,...counts] of fundingTable){
   const subset=records.filter(r=>sector==='Total'||r.industry===sector);
   assert.deepEqual(counts.map(Number),[subset.length,subset.filter(r=>/[€$]/.test(r.funding)).length,subset.filter(hasBigRound).length],sector);
 }
 const roles=['Assistant','Workflow automation','Shared system','Operator or marketplace'];
 assert.deepEqual(roles.map(role=>records.filter(r=>hasBigRound(r)&&r.role===role).length),[3,13,3,2]);
 for (const url of briefLinks){
   await page.goto(briefURL);
   await page.goto(url);
   const params=new URL(url).hash;
   if(params.includes('company=')){
     assert.equal(await page.innerText('#panel-title').then(x=>x.toLowerCase().replaceAll(' ','-')),params.split('company=')[1]);
   }else if(params.includes('about=')){
     assert.equal(await page.innerText('#panel-title'),'About the map');
   }else{
     assert.equal(await page.locator('.stop, .entry').count(),expected.shift(),url);
   }
 }
 assert.equal(expected.length,0);
 assert.equal(errors.length,0,JSON.stringify(errors.slice(0,8)));
 console.log('Map, list, layout, filters, URLs and profiles OK.');
 } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
