// Run the bundled local demo with networking disabled; shorten demo timers only.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const page=await browser.newPage({viewport:{width:1440,height:960},acceptDownloads:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 await page.context().setOffline(true)
 const bundlePath=path.resolve(__dirname,'../build/INKREEL-2.0-零点回声-本地演示.html')
 await page.goto(pathToFileURL(bundlePath).href)
 const click=async key=>page.locator('dialog[open] [data-a="'+key+'"],body:not(:has(dialog[open])) [data-a="'+key+'"]').first().click({timeout:5000})
 const at=async (key,timeout=30000)=>page.waitForSelector('.stageBody[data-node="'+key+'"]',{timeout})
 const speed=()=>page.evaluate(()=>Object.keys(duration).forEach(k=>duration[k]=k==='docs'?900:120))
 const readZip=async dl=>{
  const b64=fs.readFileSync(await dl.path()).toString('base64')
  return page.evaluate(async raw=>{
   const z=await JSZip.loadAsync(raw,{base64:true}),out={}
   for(const [name,entry] of Object.entries(z.files))if(!entry.dir&&/\.(txt|srt|vtt|json)$/i.test(name))out[name]=await entry.async('string')
   return out
  },b64)
 }
 await speed()
 assert.equal(await page.evaluate(()=>document.querySelectorAll('script[type="text/plain"]').length),5,'all 5 license blocks must be safely embedded')
 assert.equal(await page.evaluate(()=>!!document.getElementById('file:sample.mp4')),false,'unused sample.mp4 must not be embedded')

 // 1. Built-in demo branches + dialogue options + no audio overlap + modal fail recovery + rename word-boundary & done lock
 for(const kind of ['zh','en','video']){
 await click('sample:'+kind)
 assert.equal(await page.locator('.stops input').count(),kind==='en'?2:3)
 if(kind==='en')await page.uncheck('[value=board]')
 await click('start')
 await at(kind==='en'?'roles':'script')
 if(kind!=='en'){
  await click('compare')
  if(kind==='zh'){
   for(const idx of [2,3,5,6,7,8]){
    await click('line:'+idx)
    const count=await page.locator('dialog[open] [data-a^="choose:"]').count()
    assert.ok(count>=4,'expected >=3 candidate rows plus custom on line '+idx+', got '+count)
    if(idx===3){
     const texts=await page.locator('dialog[open] .row article').allTextContents()
     assert.ok(texts.some(t=>t.includes('has not ticked')),'curly apostrophe hasn’t should expand to has not')
    }
    await click('close')
    await click('compare')
   }
  }
  await click('close');await click('pass');await at('roles')
 }
 await click('pass')
 if(kind!=='en'){await at('board');await click('ws-group:2');await click('grid:2');await click('close');await click('pass')}
 await at('decide')
 await click('playposter')
 await page.waitForFunction(()=>document.querySelector('video').currentTime>0)
 assert.equal(await page.locator('video').evaluate(v=>v.duration),60)
 if(kind!=='video'){await click('home');continue}
 await click('next')
 await page.waitForFunction(()=>p.completed===2&&p.node==='decide')
 await click('review-trial')
 await page.waitForFunction(()=>dialog.querySelector('video')?.currentTime>=22)
 await click('close')
 await click('cancel')
 await page.reload()
 await speed()
 assert.equal(await page.evaluate(()=>document.querySelectorAll('script[type="text/plain"]').length),5,'all 5 license blocks must be safely embedded')
 assert.equal(await page.evaluate(()=>!!document.getElementById('file:sample.mp4')),false,'unused sample.mp4 must not be embedded')
 await click('works')
 await page.locator('.project').filter({hasText:'中文原剧'}).first().click()
 await at('decide')
 await click('bulk')
 await at('docs')
 assert.equal(await page.locator('[data-a="pdf:0"]').count(),0)
 await at('final')

 // Play inline video on final page, then open ep:5 modal -> underlying video must pause (no overlapping audio)
 assert.match(await page.evaluate(()=>getComputedStyle(document.querySelector('.poster')).backgroundImage),/blob:/,'deduplicated CSS poster art must resolve via blob URL')
 await click('playposter')
 await page.waitForFunction(()=>{const v=document.querySelector('.accept video');return v&&!v.paused&&v.currentTime>0})
 await click('ep:5')
 await page.waitForFunction(()=>{const dv=document.querySelector('dialog[open] video');return dv&&!dv.paused})
 assert.equal(await page.evaluate(()=>document.querySelector('.accept video').paused),true,'underlying video must pause when modal opens')

 // Submit simulated failing repair, then open drawer BEFORE failure settles -> closing drawer must render .exception
 await click('reject')
 await page.check('#fail');await click('submit')
 await page.waitForFunction(()=>p.node==='repair'&&p.status==='run')
 await click('detail')
 await page.waitForFunction(()=>dialog.open&&p.node==='repair'&&p.status==='issue')
 await click('close')
 await page.waitForSelector('.stageBody[data-node="repair"][data-status="issue"] .exception [data-a="reject"]')
 assert.equal(await page.locator('[data-a=approve]').count(),0)
 await click('reject');await click('submit');await at('final')

 // Word-boundary character rename (Mia -> Eva -> Clara without corrupting EVAN; Evan -> An -> Leo without corrupting and/hand) + subtitle sync
 for(const [from,to] of [['Mia','Eva'],['Eva','Clara'],['Evan','An'],['An','Leo']]){
  await click('compare');await click('rename')
  await page.fill('#before',from);await page.fill('#after',to)
  await click('renameGo')
  await page.waitForFunction(()=>p.node==='final'&&p.status==='wait')
 }
 const renamedEn=await page.evaluate(()=>p.en)
 assert.ok(!renamedEn.includes('ClaraN'),'Eva -> Clara must not corrupt EVAN into ClaraN')
 assert.ok(renamedEn.includes('stops and looks')&&renamedEn.includes('second hand'),'An -> Leo must not corrupt ordinary words and/hand')
 assert.ok(renamedEn.includes('Clara:')&&renamedEn.includes('Leo:'),'renamed speakers must appear in script')
 await click('subtitles')
 const subPreview=await page.locator('dialog[open] article').textContent()
 assert.ok(subPreview.includes('Clara:')&&subPreview.includes('Leo:'),'subtitle preview must reflect renamed characters')
 await click('close')

 const download=page.waitForEvent('download')
 await click('approve')
 const demoDl=await download
 assert.equal(await demoDl.failure(),null)
 const demoZip=await readZip(demoDl)
 assert.ok(demoZip['英文字幕.vtt'].includes('Clara:')&&demoZip['英文字幕.vtt'].includes('Leo:'),'exported VTT must reflect renamed characters')
 await at('done')
 await click('review-receipt')
 assert.match(await page.locator('dialog').innerText(),/\.zip/)
 await click('close')

 // Done state must lock character renaming and dialogue selection
 const snapDone=await page.evaluate(()=>({v:p.v,en:p.en}))
 await click('compare');await click('rename')
 await page.fill('#before','Clara');await page.fill('#after','Tampered')
 await click('renameGo')
 assert.deepEqual(await page.evaluate(()=>({v:p.v,en:p.en,node:p.node,status:p.status})),{...snapDone,node:'done',status:'done'})
 await click('close')
 await click('home')
 }

 // 2. Real uploaded Chinese script with blank lines, risk rewrite tag, "周远" speaker, 6 dialogue lines, multi-sentence line & repair sync
 const zhUpload=[
  '外景 · 火车站 · 夜',
  '',
  '',
  '林夏：这块表怎么又走了？',
  '',
  '周远：它停了整整七年。我一直在这里等你。',
  '',
  '',
  '林夏：【待改写】我不能忘记那一班车。',
  '',
  '周远：雨停之后，我们就出发。',
  '',
  '林夏：你还留着那把旧伞吗？',
  '',
  '周远：要是迷路了，就跟着钟声走。',
  '',
  ''
 ].join('\n')
 await page.locator('#picker').setInputFiles({name:'雨夜重逢.txt',mimeType:'text/plain',buffer:Buffer.from(zhUpload,'utf8')})
 await page.waitForSelector('.entry.setup')
 assert.ok(!(await page.locator('.setup .path').textContent()).includes('成片交付'),'non-demo setup path must omit unreachable 成片交付')
 await click('start')
 await at('script',120000)
 assert.ok(!(await page.locator('.rail').textContent()).includes('成片交付'),'non-demo rail must omit unreachable 成片交付')
 const transCheck=await page.evaluate(()=>({
  en:p.en,
  zhRows:sourceRows(p),
  enRows:scriptLines(p),
  speakersOk:scriptLines(p).slice(1).every(l=>!!splitSpeaker(l))
 }))
 assert.equal(transCheck.zhRows.length,7)
 assert.equal(transCheck.enRows.length,7)
 assert.ok(!/[♪♫♬\u3400-\u9fff]/u.test(transCheck.en),'translation must contain no lyrics symbols or leftover CJK: '+transCheck.en)
 assert.ok(transCheck.en.includes('ZHOU YUAN:'),'Chinese speaker 周远 must map cleanly to ZHOU YUAN')
 assert.equal(transCheck.speakersOk,true,'all 6 translated dialogue rows must pass splitSpeaker')

 await click('compare')
 const parallelRows=await page.locator('dialog[open] .parallel > div').count()
 assert.equal(parallelRows,8,'bilingual compare must have 1 header + 7 strictly aligned rows')
 const rowTexts=await page.evaluate(()=>Array.from(document.querySelectorAll('dialog[open] .parallel > div')).slice(1).map(d=>[d.querySelector('article')?.textContent,d.querySelector('button')?.textContent]))
 assert.ok(rowTexts.every(([z,e])=>z&&e),'every compare row must have non-empty aligned zh and en text')
 assert.ok(!rowTexts[3][0].includes('【待改写】')&&rowTexts[3][0].includes('我没法'),'compare must prefer risk-rewritten Chinese script')
 assert.ok(rowTexts[6][0].includes('跟着钟声走'),'trailing Chinese lines after blank lines must not be truncated')
 await click('close')

 await click('pass');await at('roles',90000)
 await click('pass');await at('board',90000)
 const shotCount=await page.evaluate(()=>p.shots.filter(s=>s.line&&s.line.text).length)
 assert.equal(shotCount,6,'all 6 shots must receive dialogue lines')
 await click('pass');await at('decide',180000)
 const srtBefore=await page.evaluate(()=>p.inputs[14].srt)
 assert.ok(srtBefore.includes('\n6\n')||srtBefore.startsWith('6\n')||/\b6\r?\n00:/.test(srtBefore),'SRT must contain all 6 dialogue cues')
 const cue2=(srtBefore.split(/\n\n+/)[1]||'')
 assert.ok((cue2.match(/[.!?]/g)||[]).length>=2,'two-sentence dialogue line must not lose its second sentence: '+cue2)

 // Trigger rename + repair on real uploaded project and assert downstream SRT, storyboard script, preview & ZIP sync
 const prevPreviewKey=await page.evaluate(()=>p.previewKey)
 await click('compare');await click('rename')
 await page.fill('#before','Zhou Yuan');await page.fill('#after','Victor')
 await click('renameGo')
 await page.waitForFunction(()=>p.node==='decide'&&p.status==='wait',null,{timeout:180000})
 const afterRepair=await page.evaluate(()=>({
  previewKey:p.previewKey,
  srt:p.inputs[14].srt,
  shotsText:p.inputs[10].text,
  en:p.en
 }))
 assert.notEqual(afterRepair.previewKey,prevPreviewKey,'real repair must regenerate preview WebM')
 assert.ok(afterRepair.en.includes('Victor:')&&!afterRepair.en.includes('ZHOU YUAN'))
 assert.ok(afterRepair.srt.includes('Victor:'),'regenerated SRT must include renamed speaker')
 const realDlPromise=page.waitForEvent('download')
 await click('zip')
 const realZip=await readZip(await realDlPromise)
 assert.ok(realZip['英文字幕.srt'].includes('Victor:')&&realZip['英文剧本-工作稿.txt'].includes('Victor:'))

 // Also verify background error recovery while a modal is open
 await page.evaluate(()=>{
  pop('项目检查','<p>保持弹窗开启</p>')
  p.status='error';p.error='模拟后台异常';redraw(p)
 })
 await click('close')
 await page.waitForSelector('.stageBody[data-status="error"] .exception [data-a="retry"]')
 await click('home')

 // 3. .srt subtitle upload parsing (sequence numbers, timestamps and HTML tags stripped across translate/compare/shots)
 const srtUpload=[
  '1',
  '00:00:01,000 --> 00:00:03,500',
  '<i>林夏：谁在站台那边？</i>',
  '',
  '2',
  '00:00:04,000 --> 00:00:07,200',
  '周远：是我，别怕。'
 ].join('\n')
 await page.locator('#picker').setInputFiles({name:'station.srt',mimeType:'application/x-subrip',buffer:Buffer.from(srtUpload,'utf8')})
 await page.waitForSelector('.entry.setup')
 await page.uncheck('[value=script]');await page.uncheck('[value=roles]')
 await click('start')
 await at('board',120000)
 const srtParsed=await page.evaluate(()=>({
  zh:sourceRows(p),
  en:scriptLines(p),
  descriptions:p.shots.slice(0,2).map(s=>s.description)
 }))
 assert.deepEqual(srtParsed.zh,['林夏：谁在站台那边？','周远：是我，别怕。'])
 assert.equal(srtParsed.en.length,2)
 assert.ok(srtParsed.descriptions.every(d=>d!=='1'&&!d.includes('-->')),'shot descriptions must not contain SRT numbers or timestamps')
 await click('home')

 // 4. 390px narrow viewport & mixed sample missing-episodes check
 await page.setViewportSize({width:390,height:844})
 await click('sample:mixed');await click('start');await at('mixed')
 assert.equal(await page.locator('.episodes button:disabled').count(),29)
 assert.equal(await page.evaluate(()=>document.body.scrollWidth),390)
 assert.deepEqual(errors,[])
 console.log('PASS · demos, dialogue variants, no audio overlap, modal error/issue recovery, rename bounds & done lock, real zh blank-line & repair inference, SRT upload, 390px')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
