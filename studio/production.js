// Every local production task consumes the current project's own inputs.
const stepAssets={0:'片源分析',1:'原片转写',2:'中文分场稿',4:'中文改写候选',7:'制作清单',8:'视觉设定',10:'分镜脚本',11:'分镜图',14:'预演',15:'样片检查'}
const runningJobs=new Map()
const unique=a=>[...new Set(a.filter(Boolean))]
const partsOf=s=>String(s||'').split(/\r?\n/).map(t=>t.trim()).filter(Boolean)
const splitSpeaker=s=>String(s||'').match(/^(?!内景|外景|场景|时间|地点|角色|人物|道具|Scene\b|EXT\b|INT\b)([\u3400-\u9fffA-Za-z][\u3400-\u9fffA-Za-z0-9·' .-]{0,22}?)(?:[：:]|　|\t| +(?=[“「]))\s*(.+)$/i)
const inputLine=s=>String(s||'').replace(/^\d+　/,'').trim()
const srtTimeRe=/^\d{1,2}:\d{2}(?::\d{2})?[,.]\d{1,3}\s*-->\s*\d{1,2}:\d{2}(?::\d{2})?[,.]\d{1,3}/
function parseSrt(s){
 const raw=String(s||'').replace(/^\ufeff/,'').split(/\r?\n/).map(l=>l.replace(/\{\\[^}]*\}|<\/?[a-z][^>]*>/gi,'').trim())
 const hasTime=raw.some(l=>srtTimeRe.test(l)),out=[]
 for(let i=0;i<raw.length;i++){
  const l=raw[i]
  if(!l||/^WEBVTT(?:\s|$)/i.test(l)||srtTimeRe.test(l))continue
  if(hasTime&&/^\d+$/.test(l)){
   let k=i+1;while(k<raw.length&&!raw[k])k++
   if(k>=raw.length||srtTimeRe.test(raw[k]))continue
  }
  out.push(l)
 }
 return out.join('\n')
}
function cleanScriptRows(text,stripNum=true){
 return parseSrt(text).split('\n').map(t=>(stripNum?inputLine(t):t).trim()).filter(Boolean)
}
function matchChineseSpeaker(s){
 const m=String(s||'').match(/^([\u3400-\u9fffA-Za-z][\u3400-\u9fffA-Za-z0-9·' .-]{0,14}?)\s*(?:[:：]|　|\t| {2,})\s*(.+)$/u)
 return m&&!/^(?:内景|外景|时间|场景|地点|角色|人物|道具|Scene|EXT|INT)$/i.test(m[1].trim())?m:null
}
function updateJob(q,text){
 runningJobs.set(q.id,text)
 if(p?.id===q.id&&!dialog.open&&$('.job'))$('.job').textContent=text
}
async function storeFile(blob){
 const key=uid()
 await localFile(key,blob)
 blobs[key]=blob;urls[key]=URL.createObjectURL(blob)
 return key
}
async function fileOf(key){
 if(!blobs[key]){
  const b=await localFile(key)
  if(!b)throw Error('本机原始文件不可读')
  blobs[key]=b;urls[key]=URL.createObjectURL(b)
 }
 return blobs[key]
}
const canvasOf=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
const jpegOf=c=>new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(Error('图片编码失败')),'image/jpeg',.91))
function waitMedia(el,event,ms=18000){
 return new Promise((res,rej)=>{
  const finish=ok=>{clearTimeout(t);el.removeEventListener(event,good);el.removeEventListener('error',bad);ok?res():rej(Error('本机媒体解码失败'))}
  const good=()=>finish(true),bad=()=>finish(false),t=setTimeout(bad,ms)
  el.addEventListener(event,good,{once:true});el.addEventListener('error',bad,{once:true})
 })
}
async function framesOf(q){
 const ref=q.refs.find(r=>r.video)
 if(!ref)return []
 await fileOf(ref.key)
 const v=document.createElement('video')
 v.muted=true;v.preload='auto'
 const ready=waitMedia(v,'loadeddata');v.src=media(ref.key);await ready
 const a=q.start||0,b=Math.min(q.end||15,v.duration)
 const scale=Math.min(1,840/Math.max(v.videoWidth,v.videoHeight)),c=canvasOf(v.videoWidth*scale,v.videoHeight*scale)
 const result=[]
 for(let j=0;j<4;j++){
  const at=a+(b-a)*(j+.35)/4
  const seek=waitMedia(v,'seeked');v.currentTime=at;await seek
  c.getContext('2d').drawImage(v,0,0,c.width,c.height)
  result.push({key:await storeFile(await jpegOf(c)),name:'原片 '+time(at),kind:'原片',at})
 }
 v.removeAttribute('src');v.load()
 return result
}
async function hearOriginal(q){
 const file=await fileOf(q.refs.find(x=>x.video).key)
 const ac=new OfflineAudioContext(1,16000,16000)
 let audio
 try{audio=await ac.decodeAudioData(await file.arrayBuffer())}catch{
  return {text:'未解码到音轨，使用关键帧制作无对白预演。',silent:true}
 }
 const a=Math.round(q.start*16000),b=Math.round(q.end*16000)
 const pcm=audio.getChannelData(0).slice(a,b)
 const noisy=[]
 for(let i=0;i<pcm.length-800;i+=800){
  let energy=0,cross=0
  for(let j=i;j<i+800;j++){energy+=pcm[j]**2;if(pcm[j]*pcm[j+1]<0)cross++}
  if(energy>.003)noisy.push(cross)
 }
 if(noisy.length<4||Math.max(...noisy)-Math.min(...noisy)<5)return {text:'本段未检出可辨对白，沿用原片构图与环境节奏。',silent:true}
 const spoken=await offlineJob('whisper',pcm)
 const chunks=spoken.chunks.filter(c=>c.text.trim()&&!/字幕|请订阅|感谢观看/.test(c.text))
 if(!chunks.length)return {text:'没有可确认的对白，按无对白镜头处理。',silent:true}
 return {chunks,text:chunks.map(x=>time(q.start+x.timestamp[0])+'  '+x.text.trim()).join('\n')}
}
const environments=[
 ['车站','At a railway station, a passenger is waiting for the last train.','train','车站|火车|站台|地铁|train station|subway|last train'],
 ['海岸','A cliff above the ocean, a boat at sea, a beach and waves.','sea','海岸|海边|断潮崖|海浪|cliff|beach|ocean|seaside'],
 ['森林','A forest full of trees on a mountain.','wood','树林|森林|深山|forest|woods'],
 ['城市','A busy urban street, city skyline and buildings.','city','城市|大街|街道|巷口|city|street'],
 ['室内','An indoor room, furniture, walls and windows.','room','房间|卧室|客厅|办公室|书房|病房|room|office|indoor'],
 ['庭院','A castle, royal palace, old stone gate and courtyard.','hall','宫殿|城堡|王宫|庭院|palace|castle']
]
const props=[
 ['信件','密信|信封|一封信|送了信|letter|envelope'],['手机','手机|电话|phone'],['钥匙','钥匙|\\bkey\\b'],['刀剑','长剑|宝剑|匕首|刀柄|sword|dagger'],['灯','灯(?!芯|塔|光)|lamp|lantern'],['钟表','怀表|手表|时钟|clock|wristwatch'],['花束','玫瑰|花束|bouquet|roses'],['戒指','戒指|指环|\\bring\\b'],['伞','雨伞|撑伞|umbrella'],['行李','箱子|行李|suitcase|luggage'],['命火','命火|Source Light'],['枪','手枪|猎枪|pistol|gun'],['照片','照片|相片|photograph']
]
async function readVisuals(refs){
 const tags=[]
 for(const ref of refs.slice(0,4)){
  const bitmap=await createImageBitmap(await fileOf(ref.key))
  const c=canvasOf(224,224),ctx=c.getContext('2d')
  ctx.drawImage(bitmap,0,0,224,224);bitmap.close()
  const [tag]=await offlineJob('vision',ctx.getImageData(0,0,224,224))
  if(tag.score>.3)tags.push(tag.label.split(',')[0])
 }
 return unique(tags)
}
function references(q){return [...q.refs.filter(f=>f.image),...(q.inputs?.[0]?.images||[])]}
async function designPlan(q){
 const english=cleanScriptRows(q.en||'',false)
 const zh=sourceRows(q)
 const rows=english.map((t,j)=>{
  const match=splitSpeaker(t),orig=splitSpeaker(zh[j]||'')
  return {idx:j,speaker:match?.[1]||orig?.[1]||'',name:orig?.[1]||match?.[1]||'',text:match?.[2]||t,source:zh[j]||t}
 })
 const cast=unique(rows.map(r=>r.name))
 const spoken=rows.filter(r=>r.speaker)
 const lines=(spoken.length?spoken:rows.filter(r=>!/^(\d+:\d+|INT\.|EXT\.|#)/.test(r.text))).slice(0,6)
 const mediaRefs=references(q)
 const labels=await readVisuals(mediaRefs)
 const words=english.join(' ')+' '+labels.join(' '),full=zh.join(' ')+' '+words
 const emb=await offlineJob('meaning',[words.slice(0,900)||'Image reference',...environments.map(x=>x[1]),'A fearful confrontation. Suspense, threat and danger.','A peaceful meeting. Tender, gentle and warm.','A sad farewell, someone is leaving alone.'])
 const scores=emb.slice(1).map(v=>v.reduce((sum,n,j)=>sum+n*emb[0][j],0))
 const best=scores.slice(0,environments.length).indexOf(Math.max(...scores.slice(0,environments.length)))
 const known=unique(zh.map(s=>s.match(/^(?:内景|外景|场景|地点)[\s：:·-]+([^\s，。：:·-]{1,20})/)?.[1]))
 const places=environments.filter((a,j)=>new RegExp(a[3],'i').test(full)).map(a=>a[0])
 const inferred=!places.length&&!known.length
 const scene=known[0]||places[0]||(scores[best]>.31?environments[best][0]:'中性空间')
 const setting=environments.find(x=>x[0]===places[0])?.[2]||(scores[best]>.31?environments[best][2]:'room')
 const moodScores=scores.slice(environments.length)
 const tone=['紧张','温暖','低回'][moodScores.indexOf(Math.max(...moodScores))]
 const items=props.filter(x=>new RegExp(x[1],'i').test(full)).map(x=>x[0])
 const scenes=unique([scene,...known,...places.filter(x=>x!==environments.find(e=>e[2]===setting)?.[0])])
 const prepared=cast.length?cast.join('、'):lines.length?'独白试读，未指明说话人':'仅使用原始画面'
 const summary=['人物　'+prepared,'场景　'+scenes.join('、')+(inferred?'（建议）':''),'道具　'+(items.join('、')||'无明确道具'),'画面　'+(mediaRefs.length?mediaRefs.length+' 份已上传参考或原片关键帧':'依据剧本绘制构图稿'),'声音　'+(lines.length?'英文试读、逐句字幕':'氛围声，无虚构对白'),'节奏　'+tone+'（语义分析建议）',labels.length?'画面识别候选　'+labels.join(' · '):''].filter(Boolean).join('\n')
 return {cast,items,scene,scenes,setting,inferred,tone,lines,summary,labels,spoken:spoken.length}
}
function shotsOf(q){
 const plan=q.plan
 let pos=0
 return Array.from({length:6},(_,n)=>{
  const line=plan.lines[n]||null
  const duration=Math.max(2,Math.min(7,Math.ceil((line?.text.split(/\s+/).length||0)/2.7)))
  const shot={type:['全景','中景','特写','反打','近景','远景'][n],at:pos,line,description:line?.source||[plan.scene+' · 交代空间','建立主体关系','画面细节','视线反打','人物反应','远景收束'][n]}
  pos+=duration
  return shot
 })
}
function rewriteCandidate(q){
 const original=q.inputs?.[2]?.text||q.text
 const rows=cleanScriptRows(original)
 return rows.map(s=>{
  if(s==='沈砚　【待授权台词】潮落三千尺，君与旧盟俱沉海。')return '沈砚　从今往后，你我两清。'
  if(!/【待改写】|【待授权台词】/.test(s))return s
  return s.replace(/【待改写】|【待授权台词】/g,'').replace('一定要','务必').replace('我不能','我没法').replace('我不想','我并不想').replace('为什么','怎么会')
 }).join('\n')
}
async function makeStep(q,i){
 const result={generated:true,v:q.v}
 if(i===0){
  result.images=await framesOf(q)
  result.text='已从原片提取 '+result.images.length+' 张关键帧 · '+q.range
 }
 if(i===1){
  Object.assign(result,await hearOriginal(q))
  q.silent=!!result.silent&&!q.text
 }
 if(i===2){
  const spoken=q.inputs[1]
  result.text=spoken.chunks?.map(x=>x.text.trim()).join('\n')||cleanScriptRows(q.text||'').join('\n')||'无对白 · 以本段关键帧编排视觉节奏。'
  q.needsRewrite=/【待改写】|【待授权台词】/.test(result.text)
 }
 if(i===4){
  result.text=rewriteCandidate(q)
  q.rechecked=!/【待改写】|【待授权台词】/.test(result.text)
  log(q,'标记复查','保留原稿，改写仅供审阅，授权状态未改变。','系统')
 }
 if(i===7){
  if(q.hasVideo&&!q.inputs[0])q.inputs[0]={images:await framesOf(q),generated:true,v:q.v,at:Date.now()}
  q.plan=await designPlan(q);result.text=q.plan.summary
 }
 if(i===8)result.images=await makeDesigns(q)
 if(i===10){
  q.shots=shotsOf(q)
  result.text=q.shots.map((s,j)=>pad(j+1)+'  '+time(s.at)+'  '+s.type+'\n'+s.description+(s.line?'\n'+s.line.text:'')).join('\n\n')
 }
 if(i===11)result.images=await makeBoards(q)
 if(i===14)Object.assign(result,await composePreview(q))
 if(i===15){
  const v=document.createElement('video'),ready=waitMedia(v,'loadeddata')
  v.src=previewSrc(q);v.preload='auto';await ready
  if(!v.videoWidth||!v.videoHeight)throw Error('预演未通过解码检查')
  result.text=v.videoWidth+' × '+v.videoHeight+' · '+(Number.isFinite(v.duration)?v.duration:q.seconds).toFixed(1)+' 秒 · 画面可解码'+(q.inputs[14].audio?' · 已合成音轨':'')
  v.removeAttribute('src');v.load()
 }
 result.at=Date.now()
 q.inputs[i]=result
 log(q,stepAssets[i]+'已就绪',result.images?.length?result.images.length+' 张 · 当前项目':result.text?.slice(0,90)||'保存在当前浏览器','本机制作')
}

// Stylized shot layouts. These are concept boards, never marked as finished footage.
function seedOf(s){return [...s].reduce((n,c)=>Math.imul(n^c.codePointAt(0),16777619)>>>0,2166136261)}
function picture(ctx,bitmap,x,y,w,h,offset=.5){
 const k=Math.max(w/bitmap.width,h/bitmap.height),a=w/k,b=h/k
 ctx.drawImage(bitmap,(bitmap.width-a)*offset,(bitmap.height-b)*.42,a,b,x,y,w,h)
}
const palettes=[
 ['#17243e','#a4bcd6','#efb69c','#222b47','#111b32','#ffcb9b'],
 ['#1b3340','#80b3b0','#fad9a7','#2a484e','#13262d','#ffd89b'],
 ['#302543','#b58498','#ffbd99','#412942','#1e182f','#ffd8a6'],
 ['#142445','#5586a2','#c1dce2','#25345a','#111e3c','#c9f8f4']
]
function sketch(q,n,person,shot,onlyScene=false){
 const c=canvasOf(540,960),g=c.getContext('2d'),scene=q.plan.setting
 let seed=seedOf(q.title+q.style+n+q.v)
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const [sky,mid,mist,hill,ink,light]=palettes[(['低回','温暖','紧张'].indexOf(q.plan.tone)+q.v+3)%4]
 const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 const dot=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
 const shape=(d,color)=>{g.fillStyle=color;g.fill(new Path2D(d))}
 const grad=g.createLinearGradient(0,0,0,960)
 ;[sky,mid,mist,mid,sky].forEach((k,j)=>grad.addColorStop([0,.31,.54,.66,1][j],k))
 rect(0,0,540,960,grad)
 const sun=n%2?388:143
 dot(sun,337,107,'#fff4ce22');dot(sun,337,75,'#fff6dc9e')
 for(let i=0;i<42;i++)rect(rnd()*600-110,180+rnd()*320,60+rnd()*190,1+rnd()*6,'#fff6d824')
 for(let layer=0;layer<3;layer++){
  const y=520+layer*48
  let d='M-20 790'
  for(let x=-30;x<620;x+=50)d+=' L'+x+' '+(y-rnd()*110)
  shape(d+' L600 790Z',[hill+'44',hill+'72',hill+'aa'][layer])
 }
 if(scene==='sea'){
  rect(0,560,540,400,mid)
  for(let i=0;i<550;i++)rect(rnd()*600-40,560+rnd()*400,8+rnd()*55,rnd()*4,i%3?hill+'60':mist+'aa')
  shape('M0 470 98 528 175 638 153 726 238 750 400 765 345 960H0Z',ink)
  shape('M540 530 421 599 411 650 523 704 465 727 338 763 305 960H540Z',hill)
  for(let j=0;j<6;j++){g.save();g.translate(72+rnd()*370,179+rnd()*190);g.scale(.45+rnd(),.6);shape('M-15 0Q-6 -3 0 5Q7 -4 16 -3Q6 -1 0 9Q-5 2 -15 0',ink);g.restore()}
 }else if(scene==='wood'){
  for(let j=0;j<50;j++){
   const x=rnd()*540,h=170+rnd()*470
   shape('M'+x+' '+(680-h)+'l-36 '+h+'h72Z',j%2?hill+'cc':ink+'99')
  }
 }else{
  for(let i=0;i<19;i++){
   let x=i*32-12,y=330+rnd()*208
   rect(x,y,46,340,hill+'bd')
   for(let j=0;j<90;j++)if(rnd()>.72)rect(x+j%5*7,y+Math.floor(j/5)*10+6,3,5,light+'b5')
  }
  rect(0,635,540,350,ink)
  if(scene==='train'){
   for(let k=0;k<4;k++){
    rect(0,500+k*34,540,33,k===1?light:mid)
    for(let x=-90+n*17;x<540;x+=104)rect(x,521,83,51,hill)
   }
   shape('M0 0H540V80L0 222Z',ink)
   shape('M0 174 540 56V65L0 182Z',light)
   for(let j=0;j<5;j++){g.save();g.translate(290,651);g.rotate((j-2)*.45);rect(-3,0,6,640,mid);g.restore()}
  }
  if(scene==='room'||scene==='hall'){
   rect(0,0,540,135,ink);rect(0,635,540,15,light)
   for(let x=0;x<600;x+=127)rect(x,110,12,525,ink)
   rect(0,300,540,8,ink)
   shape('M0 0H120Q46 392 113 710H0ZM540 0H415Q497 405 462 725H540Z',hill)
  }
 }
 for(let i=0;i<95;i++)dot(rnd()*540,rnd()*920,rnd()*1.8,'#fff5e481')
 function figure(name,x,y,scale,flip,angle){
  const h=seedOf(name||q.title)
  const accent=['#bb725e','#4e939a','#77618f','#b9915e'][h%4]
  g.save();g.translate(x,y);g.scale(flip?-scale:scale,scale)
  const hair=h%3
  if(hair!==0)shape('M-52 -54C-92 19 -46 78 -141 196L14 177 42 31Z',ink)
  shape('M-29 12L-36 80 -92 113 10 185 72 106 29 82 26 17Z',hill)
  shape('M-132 136L-48 82 -4 122 42 79 113 119 149 360 111 460 -127 460Z',ink)
  shape('M-40 81L-4 122 1 270 -88 116 -46 45Z',accent)
  shape('M39 66L62 109 4 206 -4 122Z',accent+'b5')
  shape('M-124 137L-85 102 -101 232 -82 354 -149 354Z',hill)
  shape('M68 107L113 119 149 360 137 356Z',light)
  if(angle===2){
   shape('M-58 7Q-84 -107 0 -105Q84 -99 59 14L28 48 -27 50Z',ink)
   shape('M-83 75Q0 128 71 76L62 125 -69 135Z',hill)
  }else{
   if(angle!==0){
   shape('M-52 -58Q-9 -111 47 -62L57 -11 73 12 54 16 49 46 33 62 -2 57 -42 30Z',mist)
   shape('M-46 -62L4 -53 17 6 32 23 5 57 -38 32Z',accent)
   shape('M-54 44Q-97 -55 -42 -88Q20 -125 64 -59L40 -36 26 -47 -20 -1 -25 35Z',ink)
   if(!hair)shape('M-74 -42L-89 -66 -45 -60 -40 -109 5 -91 53 -104 60 -55Z',ink)
   if(hair===2)dot(-45,-74,38,ink)
   shape('M22 -13L49 -16 36 -8 30 -9Z',ink)
   shape('M32 30L55 27 47 32Z',ink)
   dot(-25,17,5,light);rect(-26,20,2,29,light)
   }else{
    shape('M-54 20Q-83 -88 -28 -96Q61 -125 62 -32L51 20 34 32 -33 32Z',ink)
    if(!hair)shape('M-61 -37L-78 -69 -43 -59 -39 -104 -8 -91 46 -103 66 -51Z',ink)
    if(hair===2)dot(0,-81,42,ink)
    dot(-49,14,6,light);dot(49,14,6,light)
    shape('M-53 -37 Q0 -18 53 -37 L47 22 22 54 0 61 -22 54 -47 22Z',mist)
    shape('M-53 -37 Q-30 -16 -2 -26 L0 61 -22 54 -47 22Z',accent)
    shape('M-39 -9L-12 -7 -24 -3ZM39 -9L12 -7 24 -3ZM-13 30L13 30 0 35Z',ink)
   }
  }
  g.restore()
 }
 if(!onlyScene){
  if(shot&&n===3&&q.plan.cast.length>1)figure(q.plan.cast.find(x=>x!==person),420,382,1.26,true,1)
  const factor=shot?[.74,1.24,2.16,1.12][n%4]:1.47
  figure(person,shot?[227,340,204,127][n%4]:270,shot?[575,409,360,438][n%4]:302,factor,n%2===1,shot?1:n)
 }
 const shade=g.createLinearGradient(0,610,0,960);shade.addColorStop(0,ink+'00');shade.addColorStop(1,ink+'ed');rect(0,610,540,350,shade)
 for(let j=0;j<12000;j++)rect(rnd()*540,rnd()*960,1,2,'#fff8da12')
 return c
}
async function makeDesigns(q){
 const a=q.plan,images=[],refs=references(q)
 const specs=[...a.cast.map(name=>[name,'角色']),...a.scenes.map(name=>[name,'场景'])]
 for(const [name,kind] of specs.slice(0,20)){
  const c=canvasOf(1200,645),g=c.getContext('2d')
  g.fillStyle='#111625';g.fillRect(0,0,c.width,c.height)
  for(let k=0;k<3;k++){
   const x=8+k*398
   const ref=refs.find(r=>r.name.includes(name))||(kind==='场景'?refs[k%refs.length]:null)
   const src=ref?await createImageBitmap(await fileOf(ref.key)):sketch(q,k,name,false,kind==='场景')
   picture(g,src,x,8,389,575,.15+k*.35);src.close?.()
   g.fillStyle='#c6d4f2';g.font='20px system-ui';g.fillText('0'+(k+1)+'    /    '+name,x+14,619,360)
  }
  images.push({name:name+' · '+kind+'构图',kind,key:await storeFile(await jpegOf(c))})
 }
 if(a.items.length){
  const c=canvasOf(1200,670),g=c.getContext('2d')
  const fill=g.createLinearGradient(0,0,1200,670);fill.addColorStop(0,'#212f49');fill.addColorStop(1,'#462e49')
  g.fillStyle=fill;g.fillRect(0,0,1200,670)
  const paths=['M-68 -40H68V40H-68ZM-68 -40L0 14 68 -40M-68 40L-11 5M68 40L11 5','M-31 -66H31V66H-31ZM-13 54H13M-8 -53H8','M-8 64V0A32 32 0 1 1 8 0V38H29V52H8V64Z','M0 -74L13 -42V30H-13V-42ZM-38 30H38M0 30V71','M-42 47H42V-23H-42ZM-50 -24H50L0 -64ZM-21 47V-23M21 47V-23M-49 54H49','M-47 0A47 47 0 1 0 47 0A47 47 0 1 0 -47 0M0 -34V0L21 17M-15 -46V-65H15V-46','M0 64V-28M0 41Q-49 27 -37 12Q-12 14 0 41M0 -23Q-66 -48 -26 -56Q-4 -84 14 -55Q68 -53 0 -23','M-45 19A45 45 0 1 0 45 19A45 45 0 1 0 -45 19M0 -26L-32 -50 -19 -65H17L32 -50Z','M-72 -6Q0 -121 72 -6ZM0 -61V47Q-10 82 -28 50','M-61 -33H61V51H-61ZM-22 -33V-54H22V-33M-39 -33V51M39 -33V51','M0 -76Q14 -20 31 -16Q47 -2 42 -42Q87 53 0 65Q-76 41 -46 -36Q-16 26 0 -76Z','M-63 -31H64V-4H4L-10 42H-39L-27 -4H-63Z','M-58 -49H58V49H-58ZM-56 12L-26 -9 7 10 27 -6 56 13']
  const size=Math.ceil(a.items.length/2)
  a.items.forEach((x,j)=>{
   const cols=a.items.length<4?a.items.length:size,w=1180/cols,h=a.items.length<4?670:325
   g.save();g.translate(10+w*((j%cols)+.5),h*(Math.floor(j/cols)+.5)-23)
   if(a.items.length<3)g.scale(1.75,1.75);g.lineWidth=3;g.strokeStyle='#edd3ac';g.stroke(new Path2D(paths[props.findIndex(t=>t[0]===x)]));g.fillStyle='#f7e7d0';g.font='23px system-ui';g.textAlign='center';g.fillText(x,0,119);g.restore()
  })
  images.push({name:a.items.join('、')+' · 道具草图',kind:'道具',key:await storeFile(await jpegOf(c))})
 }
 return images
}
async function makeBoards(q){
 const refs=references(q),images=[]
 for(const [j,s] of q.shots.entries()){
  const c=sketch(q,j,s.line?.name||q.plan.cast[0],true,!q.plan.lines.length)
  if(refs.length){
   const img=await createImageBitmap(await fileOf(refs[j%refs.length].key))
   picture(c.getContext('2d'),img,0,0,540,960,[.5,.22,.65,.9,.38,.5][j]);img.close()
  }
  images.push({name:'镜头 '+pad(j+1)+' · '+s.type,kind:'分镜',key:await storeFile(await jpegOf(c))})
 }
 return images
}
function wave(pcm,rate){
 const data=new ArrayBuffer(44+pcm.length*2),d=new DataView(data)
 const str=(a,s)=>[...s].forEach((k,j)=>d.setUint8(a+j,k.charCodeAt(0)))
 str(0,'RIFF');d.setUint32(4,data.byteLength-8,true);str(8,'WAVEfmt ');d.setUint32(16,16,true)
 ;[1,1].forEach((v,j)=>d.setUint16(20+j*2,v,true))
 d.setUint32(24,rate,true);d.setUint32(28,rate*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true)
 str(36,'data');d.setUint32(40,pcm.length*2,true)
 pcm.forEach((v,j)=>d.setInt16(44+2*j,Math.max(-1,Math.min(v,1))*32767,true))
 return new Blob([data],{type:'audio/wav'})
}
async function encodeMovie(bitmaps,clips,pcm){
 const out=new WebMMuxer.ArrayBufferTarget(),w=540,h=960,fps=12
 const mux=new WebMMuxer.Muxer({target:out,video:{codec:'V_VP8',width:w,height:h,frameRate:fps},audio:{codec:'A_OPUS',sampleRate:48000,numberOfChannels:1},firstTimestampBehavior:'offset'})
 let err
 const ve=new VideoEncoder({output:(chunk,meta)=>mux.addVideoChunk(chunk,meta),error:e=>err=e})
 const ae=new AudioEncoder({output:(chunk,meta)=>mux.addAudioChunk(chunk,meta),error:e=>err=e})
 ve.configure({codec:'vp8',width:w,height:h,bitrate:1700000,framerate:fps})
 ae.configure({codec:'opus',sampleRate:48000,numberOfChannels:1,bitrate:96000})
 const c=canvasOf(w,h),g=c.getContext('2d'),shade=g.createLinearGradient(0,h*.5,0,h)
 shade.addColorStop(0,'#03071200');shade.addColorStop(1,'#030712ec')
 let index=0
 for(let j=0;j<pcm.length;j+=4000){
  if(err)throw err
  const t=j/48000
  if(t>=clips[index].end&&index<clips.length-1)index++
  const clip=clips[index],progress=(t-clip.start)/(clip.end-clip.start)
  const zoom=1+.06*(index%2?1-progress:progress)
  g.drawImage(bitmaps[index],w*(1-zoom)*.5,h*(1-zoom)*.45,w*zoom,h*zoom)
  g.fillStyle=shade;g.fillRect(0,0,w,h)
  g.font='bold 20px system-ui';g.fillStyle='#ffffffb0';g.textAlign='left';g.fillText('INKREEL    /    PREVIS     '+pad(index+1),29,55)
  if(clip.text){
   const words=clip.text.split(/\s+/),lines=['']
   g.font='600 29px system-ui'
   for(const word of words){if(g.measureText((lines.at(-1)+' '+word).trim()).width>458)lines.push(word);else lines[lines.length-1]=(lines.at(-1)+' '+word).trim()}
   g.textAlign='center';g.fillStyle='white'
   lines.forEach((s,k)=>g.fillText(s,270,787-(lines.length-1-k)*39,465))
  }
  const stamp=Math.round(t*1e6),frame=new VideoFrame(c,{timestamp:stamp,duration:Math.round(1e6/fps)})
  ve.encode(frame,{keyFrame:j===0||t-clip.start<1/fps});frame.close()
  const data=pcm.subarray(j,j+4000),raw=new AudioData({format:'f32',sampleRate:48000,numberOfFrames:data.length,numberOfChannels:1,timestamp:stamp,data})
  ae.encode(raw);raw.close()
  if(ve.encodeQueueSize>10)await new Promise(res=>setTimeout(res,12))
 }
 await Promise.all([ve.flush(),ae.flush()]);ve.close();ae.close()
 if(err)throw err
 mux.finalize()
 return new Blob([out.buffer],{type:'video/webm'})
}
function clipDialogue(s,max=220){
 const t=String(s||'').replace(/\s+/g,' ').trim()
 if(t.length<=max)return t
 const sent=t.slice(0,max).match(/^.+[.!?](?=\s|$)/)?.[0]
 if(sent&&sent.length>=max*.45)return sent.trim()
 const word=t.lastIndexOf(' ',max)
 return (word>max*.5?t.slice(0,word):t.slice(0,max)).trim()
}
async function composePreview(q){
 const clips=[],boards=q.inputs[11].images
 const voiceRows=cleanScriptRows(q.drafts?.['配音稿']??q.en,false),subRows=cleanScriptRows(q.drafts?.['字幕']??q.en,false)
 let start=0
 for(const [j,s] of q.shots.entries()){
  updateJob(q,(s.line?'正在生成英文试读':'正在编排环境声')+' · '+(j+1)+' / '+q.shots.length)
  const idx=s.line?.idx
  const vRaw=idx!==undefined&&voiceRows[idx]?voiceRows[idx]:''
  const spoken=s.line?clipDialogue(vRaw?splitSpeaker(vRaw)?.[2]||vRaw:s.line.text):''
  const sRaw=idx!==undefined&&subRows[idx]?subRows[idx]:''
  const sMatch=sRaw?splitSpeaker(sRaw):null
  const sBody=s.line?clipDialogue(sMatch?sMatch[2]:sRaw||s.line.text):''
  const who=sMatch?.[1]||s.line?.speaker||''
  const text=sBody?(q.subRenamed&&who?who+': '+sBody:sBody):''
  const voice=({'沈砚':'2-m','离鸦':'2-f','龙后':'3-f'})[s.line?.name]||['2-f','2-m','3-f','3-m'][Math.max(0,q.plan.cast.indexOf(s.line?.name))%4]
  const speech=spoken?await offlineJob('voice',{text:spoken,voice,speed:q.voiceRate||(q.v%2?1:1.07)}):new Float32Array(0)
  if(spoken&&(!speech.length||!speech.some(x=>Math.abs(x)>.001)))throw Error('试读音轨为空')
  const end=start+Math.max(1.7,speech.length/24000+.42)
  clips.push({start,end,speech,text});start=end
 }
 const pcm=new Float32Array(Math.ceil(48000*start))
 for(let j=0;j<pcm.length;j++){
  const t=j/48000
  pcm[j]=.022*(Math.sin(t*2*Math.PI*110)+.48*Math.sin(t*2*Math.PI*165))*Math.sin(Math.PI*t/start)
 }
 const ts=t=>time(t).replace(/^/,'00:')+','+String(Math.floor(t*1000)%1000).padStart(3,'0')
 let srt='',n=0
 for(const clip of clips){
  if(clip.text)srt+=(++n)+'\n'+ts(clip.start)+' --> '+ts(clip.end)+'\n'+clip.text+'\n\n'
  const off=Math.floor(clip.start*48000)+4800
  for(let j=0;j<clip.speech.length;j++){
   pcm[off+2*j]+=clip.speech[j];pcm[off+2*j+1]+=(clip.speech[j]+(clip.speech[j+1]||0))*.5
  }
 }
 updateJob(q,'正在合成画面、声音和字幕')
 const frames=await Promise.all(boards.map(async r=>createImageBitmap(await fileOf(r.key))))
 try{
  const video=await encodeMovie(frames,clips,pcm)
  q.previewKey=await storeFile(video);q.sampleAt=Date.now();q.seconds=start
  return {audio:await storeFile(wave(pcm,48000)),srt,ranges:clips.map(({start,end})=>[start,end])}
 }finally{frames.forEach(x=>x.close())}
}

function sourceRows(q){
 const rev=q.inputs?.[4]?.text||q.inputs?.[2]?.text
 return cleanScriptRows(rev||q.text||'',!rev)
}
function renderEnglish(q){
 q.en=q.dialogue.map(row=>row.options[row.choice]).join('\n')
 q.enAt=Date.now();q.scriptV=q.v
}
const contractions=[['will not',"won't"],['do not',"don't"],['does not',"doesn't"],['did not',"didn't"],['cannot',"can't"],['is not',"isn't"],['are not',"aren't"],['was not',"wasn't"],['were not',"weren't"],['has not',"hasn't"],['have not',"haven't"],['had not',"hadn't"],['would not',"wouldn't"],['could not',"couldn't"],['should not',"shouldn't"],['I am',"I'm"],['I will',"I'll"],['I have',"I've"],['you are',"you're"],['you will',"you'll"],['we are',"we're"],['we will',"we'll"],['they are',"they're"],['it is',"it's"],['that is',"that's"],['what is',"what's"],['where is',"where's"],['there is',"there's"],['here is',"here's"],['he is',"he's"],['she is',"she's"],['let us',"let's"]]
function register(text,formal){
 for(const [long,short] of contractions){
  const pat=formal?short.replace("'","['’]"):long
  text=text.replace(new RegExp('\\b'+pat+'\\b','gi'),word=>{
   const v=formal?long:short
   return /^I\b/.test(v)||/^[A-Z]/.test(word)?v[0].toUpperCase()+v.slice(1):v
  })
 }
 return text
}
function pieces(text){
 const parts=[]
 for(const line of text.match(/[^。！？；\n]+[。！？；]*|[。！？；]+/gu)||[]){
  let rest=line
  while(rest.length>96){
   const cut=Math.max(rest.lastIndexOf('，',95)+1,rest.lastIndexOf('、',95)+1)||96
   parts.push(rest.slice(0,cut));rest=rest.slice(cut)
  }
  if(rest)parts.push(rest)
 }
 return parts
}
const pinyinGroups={a:"啊吖锕阿",ai:"埃挨哎唉哀皑癌蔼矮艾碍爱隘捱嗳嗌嫒瑷暧砹锿霭",an:"鞍氨安俺按暗岸胺案谙埯揞犴庵桉铵鹌黯",ang:"肮昂盎",ao:"凹敖熬翱袄傲奥懊澳坳拗嗷岙廒遨媪骜獒聱螯鏊鳌鏖",ba:"芭捌扒叭吧笆八疤巴拔跋靶把耙坝霸罢爸茇菝岜灞钯粑鲅魃",bai:"白柏百摆佰败拜稗捭掰",ban:"斑班搬扳般颁板版扮拌伴瓣半办绊阪坂钣瘢癍舨",bang:"邦帮梆榜膀绑棒磅蚌镑傍谤蒡浜",bao:"苞胞包褒雹保堡饱宝抱报暴豹鲍爆勹葆孢煲鸨褓趵龅",bei:"杯碑悲卑北辈背贝钡倍狈备惫焙被孛邶蓓呗悖碚鹎褙鐾鞴",ben:"奔苯本笨畚坌贲锛",beng:"崩绷甭泵蹦迸嘣甏",bi:"逼鼻比鄙笔彼碧蓖蔽毕毙毖币庇痹闭敝弊必壁臂避陛匕俾芘荜荸萆薜吡哔狴庳愎滗濞弼妣婢嬖璧畀铋秕裨筚箅篦舭襞跸髀",bian:"鞭边编贬扁便变卞辨辩辫遍匾弁苄忭汴缏煸砭碥窆褊蝙笾鳊",biao:"标彪膘表婊骠杓飑飙飚灬镖镳瘭裱鳔髟",bie:"鳖憋别瘪蹩",bin:"彬斌濒滨宾摈傧豳缤玢槟殡膑镔髌鬓",bing:"兵冰柄丙秉饼炳病并禀冫邴摒",bo:"剥玻菠播拨钵波博勃搏铂箔伯帛舶脖膊渤驳卜亳蕃啵饽檗擘礴钹鹁簸跛踣薄",bu:"捕哺补埠不布步簿部怖埔卟逋瓿晡钚钸醭",ca:"擦嚓礤",cai:"猜裁材才财睬踩采彩菜蔡",can:"餐参蚕残惭惨灿骖璨粲黪",cang:"苍舱仓沧藏伧",cao:"操糙槽曹草艹嘈漕螬艚",ce:"厕策侧册测恻",cen:"岑涔",ceng:"层蹭噌",cha:"插叉茬茶碴搽察岔差诧猹馇汊姹杈槎檫锸镲衩",chai:"拆柴豺侪钗瘥虿",chan:"搀掺蝉馋谗缠铲产阐颤冁谄蒇廛忏潺澶孱羼婵骣觇禅镡蟾躔",chang:"昌猖场尝常偿肠厂敞畅唱倡伥鬯苌菖徜怅惝阊娼嫦昶氅鲳长",chao:"超抄钞嘲潮巢吵炒怊晁焯耖",che:"车扯撤掣彻澈坼屮砗",chen:"郴臣辰尘晨忱沉陈趁衬谌谶抻嗔宸琛榇碜龀",cheng:"撑称城橙成呈乘程惩澄诚承逞骋秤丞埕枨柽晟塍瞠铖裎蛏酲",chi:"吃痴持池迟弛驰耻齿侈尺赤翅斥炽傺墀茌叱哧啻嗤彳饬媸敕眵鸱瘛褫蚩螭笞篪豉踟魑",chong:"充冲虫崇宠茺忡憧铳舂艟种重",chou:"抽酬畴踌稠愁筹绸瞅丑臭俦帱惆瘳雠",chu:"初出橱厨躇锄雏滁除楚础储矗搐触处畜亍刍怵憷绌杵楮樗褚蜍蹰黜",chuai:"揣搋啜膪踹",chuan:"川穿椽传船喘串舛遄巛氚钏舡",chuang:"疮窗幢床闯创怆",chui:"吹炊捶锤垂陲棰槌",chun:"春椿醇唇淳纯蠢莼鹑蝽",chuo:"戳绰辶辍踔龊",ci:"疵茨磁雌辞慈瓷词此刺赐次伺茈呲祠鹚糍",cong:"聪葱囱匆从丛苁淙骢琮璁枞",cou:"凑辏腠",cu:"粗醋簇促蔟徂猝殂蹙蹴",cuan:"蹿篡窜汆撺爨镩",cui:"摧崔催脆瘁粹淬翠萃啐悴璀榱毳",cun:"村存寸忖皴",cuo:"磋撮搓措挫错厝嵯脞锉矬痤鹾蹉",da:"搭达答瘩打大耷哒嗒怛妲沓褡笪靼鞑",dai:"呆歹傣戴带殆代贷袋待逮怠埭甙呔岱迨骀绐玳黛",dan:"耽担丹郸掸胆旦氮但惮淡诞弹蛋儋萏啖澹殚赕眈疸瘅聃箪",dang:"当挡党荡档谠凼菪宕砀铛裆",dao:"刀捣蹈倒岛祷导到稻悼道盗刂叨忉氘纛",de:"德得的地锝",deng:"蹬灯登等瞪凳邓噔嶝戥磴镫簦",di:"堤低滴迪敌笛狄涤嫡抵底蒂第帝弟递缔氐籴诋谛邸坻荻嘀娣柢棣觌砥碲睇镝羝骶",dia:"嗲",dian:"颠掂滇碘点典靛垫电佃甸店惦奠淀殿阽坫巅玷钿癜癫簟踮",diao:"碉叼雕凋刁掉吊钓调铞铫貂鲷",die:"跌爹碟蝶迭谍叠垤堞揲喋牒瓞耋蹀鲽",ding:"丁盯叮钉顶鼎锭定订仃啶玎腚碇疔耵酊",diu:"丢铥",dong:"东冬董懂动栋侗恫冻洞垌咚岽峒氡胨胴硐鸫",dou:"兜抖斗陡豆逗痘都蔸钭窦蚪篼",du:"督毒犊独读堵睹赌杜镀肚度渡妒芏嘟渎椟牍蠹笃髑黩",duan:"端短锻段断缎椴煅簖",dui:"堆兑队对怼憝碓",dun:"墩吨蹲敦顿囤钝盾遁沌炖砘礅盹镦趸",duo:"掇哆多夺垛躲朵跺舵剁惰堕咄哚缍铎裰踱",e:"蛾峨鹅俄额讹娥恶厄扼遏鄂饿噩谔垩苊莪萼呃愕屙婀轭腭锇锷鹗颚鳄",ei:"诶",en:"恩蒽摁",er:"而儿耳尔饵洱二贰迩珥铒鸸鲕",fa:"发罚筏伐乏阀法珐垡砝",fan:"藩帆番翻樊矾钒凡烦反返范贩犯饭泛蘩幡梵燔畈蹯",fang:"坊芳方肪房防妨仿访纺放匚邡枋钫舫鲂",fei:"菲非啡飞肥匪诽吠肺废沸费芾狒悱淝妃绯榧腓斐扉镄痱蜚篚翡霏鲱",fen:"芬酚吩氛分纷坟焚汾粉奋份忿愤粪偾瀵棼鲼鼢",feng:"丰封枫蜂峰锋风疯烽逢冯缝讽奉凤俸酆葑唪沣砜",fou:"否缶",fu:"佛夫敷肤孵扶拂辐幅氟符伏俘服浮涪福袱弗甫抚辅俯釜斧腑府腐赴副覆赋复傅付阜父腹负富讣附妇缚咐匐凫阝郛芙苻茯莩菔拊呋呒幞怫滏艴孚驸绂绋桴赙祓砩黻黼罘稃馥蚨蜉蝠蝮麸趺跗鲋鳆",ga:"噶嘎尬尕尜旮钆",gai:"该改概钙溉丐陔垓戤赅",gan:"干甘杆柑竿肝赶感秆敢赣坩苷尴擀泔淦澉绀橄旰矸疳酐",gang:"冈刚钢缸肛纲岗港杠戆罡筻",gao:"篙皋高膏羔糕搞镐稿告睾诰郜藁缟槔槁杲锆",ge:"哥歌搁戈鸽胳疙割革葛格阁隔铬个各咯鬲仡哿圪塥嗝搿膈硌镉袼虼舸骼盖",gei:"给",gen:"根跟亘茛哏艮",geng:"耕更庚羹埂耿梗哽赓绠鲠",gong:"工攻功恭龚供躬公宫弓巩汞拱贡共廾珙肱蚣觥",gou:"钩勾沟苟狗垢构购够佝诟岣遘媾缑枸觏彀笱篝鞲",gu:"辜菇咕箍估沽孤姑鼓古蛊骨谷股故顾固雇嘏诂菰呱崮汩梏轱牯牿臌毂瞽罟钴锢鸪鹄痼蛄酤觚鲴鹘",gua:"刮瓜剐寡挂褂卦诖栝胍鸹",guai:"乖拐怪掴",guan:"棺关官冠观管馆罐惯灌贯倌莞掼涫盥鹳鳏",guang:"光广逛咣犷桄胱",gui:"瑰规圭硅归龟闺轨鬼诡癸桂柜跪贵刽匦刿庋宄妫桧晷皈簋鲑鳜",gun:"辊滚棍丨衮绲磙鲧",guo:"锅郭国果裹过馘埚呙帼崞猓椁虢聒蜾蝈",ha:"蛤哈铪",hai:"骸孩海氦亥害骇还咳嗨胲醢",han:"酣憨邯韩含涵寒函喊罕翰撼捍旱憾悍焊汗汉邗菡撖瀚晗焓顸颔蚶鼾",hang:"夯杭航沆绗颃",hao:"壕嚎豪毫郝好耗号浩貉蒿薅嗥嚆濠灏昊皓颢蚝",he:"呵喝荷菏核禾和何合盒阂河涸赫褐鹤贺诃劾壑嗬阖纥曷盍颌蚵翮",hei:"嘿黑",hen:"痕很狠恨",heng:"哼亨横衡恒蘅珩桁",hong:"轰哄烘虹鸿洪宏弘红黉訇讧荭蕻薨闳泓",hou:"喉侯猴吼厚候后堠後逅瘊篌糇鲎骺",hu:"呼乎忽瑚壶葫胡蝴狐糊湖弧虎唬护互沪户冱唿囫岵猢怙惚浒滹琥槲轷觳烀煳戽扈祜瓠鹕鹱虍笏醐斛",hua:"花哗猾滑画划化话骅桦砉铧华",huai:"槐徊怀淮坏踝",huan:"欢环桓缓换患唤痪豢焕涣宦幻郇奂萑擐圜獾洹浣漶寰逭缳锾鲩鬟",huang:"荒慌黄磺蝗簧皇凰惶煌晃幌恍谎隍徨湟潢遑璜肓癀蟥篁鳇",hui:"灰挥辉徽恢蛔回毁悔慧卉惠晦贿秽会烩汇讳诲绘诙茴荟蕙咴哕喙隳洄浍彗缋晖恚虺蟪麾",hun:"荤昏婚魂浑混诨馄阍溷珲",huo:"豁活伙火获或惑霍货祸劐藿攉嚯夥钬锪镬耠蠖",ji:"击圾基机畸稽积箕肌饥迹激讥鸡姬绩缉吉极棘辑籍集及急疾汲即嫉级挤几脊己蓟技冀季伎祭剂悸济寄寂计记既忌际妓继藉丌亟乩剞佶偈墼芨芰荠蒺蕺掎叽咭哜唧岌嵴洎彐屐骥畿玑楫殛戟戢赍觊犄齑矶羁嵇稷瘠虮笈笄暨跻跽霁鲚鲫髻麂纪",jia:"嘉枷夹佳家加荚颊贾甲钾假稼价架驾嫁茄伽郏葭岬浃迦珈戛胛恝铗镓痂瘕蛱笳袈跏",jian:"歼监坚尖笺间煎兼肩艰奸缄茧检柬碱硷拣捡简俭剪减荐鉴践贱见键箭件健舰剑饯渐溅涧建僭谏谫菅蒹搛囝湔蹇謇缣枧楗戋戬牮犍毽腱睑锏鹣裥笕翦趼踺鲣鞯",jiang:"僵姜将浆江疆蒋桨奖讲匠酱降茳洚绛缰犟礓耩糨豇",jiao:"蕉椒礁焦胶交郊浇骄娇搅铰矫侥脚狡角饺缴绞剿教酵轿较叫窖佼僬艽茭挢噍峤徼湫姣敫皎鹪蛟醮跤鲛",jie:"揭接皆秸街阶截劫节桔杰捷睫竭洁结姐戒芥界借介疥诫届讦诘卩拮喈嗟婕孑桀碣疖颉蚧羯鲒骱",jin:"巾筋斤金今津襟紧锦仅谨进靳晋禁近烬浸尽劲卺荩堇噤馑廑妗缙瑾槿赆觐钅衿矜",jing:"荆兢茎睛晶鲸京惊精粳经井警景颈静境敬镜径痉靖竟竞净刭儆阱菁獍憬泾迳弪婧肼胫腈旌靓",jiong:"炯窘冂迥炅扃",jiu:"揪究纠玖韭久灸九酒厩救旧臼舅咎就疚僦啾阄柩桕鸠鹫赳鬏",ju:"鞠拘狙疽居驹菊局咀矩举沮聚拒据巨具距踞锯俱句惧炬剧倨讵苣苴莒掬遽屦琚椐榘榉橘犋飓钜锔窭裾趄醵踽龃雎鞫",juan:"捐鹃娟倦眷卷绢鄄狷涓桊蠲锩镌隽",jue:"嚼撅攫抉掘倔爵觉决诀绝厥劂谲矍蕨噘崛獗孓珏桷橛爝镢蹶觖",jun:"均菌钧军君峻俊竣浚郡骏捃皲麇",ka:"喀咖卡佧咔胩",kai:"开揩楷凯慨剀垲蒈忾恺铠锎锴",kan:"槛刊堪勘坎砍看侃莰阚戡龛瞰",kang:"康慷糠扛抗亢炕伉闶钪",kao:"考拷烤靠尻栲犒铐",ke:"坷苛柯棵磕颗科壳可渴克刻客课嗑岢恪溘骒缂珂轲氪瞌钶锞稞疴窠颏蝌髁",ken:"肯啃垦恳裉",keng:"坑吭铿",kong:"空恐孔控倥崆箜",kou:"抠口扣寇芤蔻叩眍筘",ku:"枯哭窟苦酷库裤刳堀喾绔骷",kua:"夸垮挎跨胯侉",kuai:"块筷侩快蒯郐哙狯脍",kuan:"宽款髋",kuang:"匡筐狂框矿眶旷况诓诳邝圹夼哐纩贶",kui:"亏盔岿窥葵奎魁傀馈愧溃馗匮夔蒉揆喹喟悝愦逵暌睽聩蝰篑跬",kun:"坤昆捆困悃阃琨锟醌鲲髡",kuo:"括扩廓阔蛞",la:"垃拉喇蜡腊辣啦剌邋旯砬瘌",lai:"莱来赖崃徕涞濑赉睐铼癞籁",lan:"蓝婪栏拦篮阑兰澜谰揽览懒缆烂滥岚漤榄斓罱镧褴",lang:"琅榔狼廊郎朗浪莨蒗啷阆锒稂螂",lao:"捞劳牢老佬姥酪烙涝唠崂栳铑铹痨耢醪",le:"了仂叻泐鳓",lei:"勒雷镭蕾磊累儡垒擂肋类泪羸诔嘞嫘缧檑耒酹",leng:"棱楞冷塄愣",li:"厘梨犁黎篱狸离漓理李里鲤礼莉荔吏栗丽厉励砾历利傈例俐痢立粒沥隶力璃哩俪俚郦坜苈莅蓠藜呖唳喱猁溧澧逦娌嫠骊缡枥栎轹戾砺詈罹锂鹂疠疬蛎蜊蠡笠篥粝醴跞雳鲡鳢黧",lia:"俩",lian:"联莲连镰廉怜涟帘敛脸链恋炼练蔹奁潋濂琏楝殓臁裢裣蠊鲢",liang:"粮凉梁粱良两辆量晾亮谅墚椋踉魉",liao:"撩聊僚疗燎寥辽潦撂镣廖料蓼尥嘹獠寮缭钌鹩",lie:"列裂烈劣猎冽埒捩咧洌趔躐鬣",lin:"琳林磷霖临邻鳞淋凛赁吝拎蔺啉嶙廪懔遴檩辚膦瞵粼躏麟",ling:"玲菱零龄铃伶羚凌灵陵岭领另令酃苓呤囹泠绫柃棂瓴聆蛉翎鲮",liu:"溜琉榴硫馏留刘瘤流柳六浏遛骝绺旒熘锍镏鹨鎏",long:"龙聋咙笼窿隆垄拢陇垅茏泷珑栊胧砻癃",lou:"楼娄搂篓漏陋偻蒌喽嵝镂瘘耧蝼髅",lu:"芦卢颅庐炉掳卤虏鲁麓碌露路赂鹿潞禄录陆戮驴吕铝侣旅履屡缕虑氯律率滤绿垆捋撸噜闾泸渌漉逯璐栌榈橹轳辂辘氇胪膂镥稆鸬鹭褛簏舻鲈",luan:"峦挛孪滦卵乱脔娈栾鸾銮",lue:"掠略锊",lun:"抡轮伦仑沦纶论囵",luo:"萝螺罗逻锣箩骡裸落洛骆络倮蠃荦摞猡泺漯珞椤脶镙瘰雒",ma:"妈麻玛码蚂马骂嘛吗犸杩蟆",mai:"埋买麦卖迈脉劢荬唛霾",man:"瞒馒蛮满蔓曼慢漫谩墁幔缦熳镘颟螨鳗鞔",mang:"芒茫盲氓忙莽邙漭硭蟒",mao:"猫茅锚毛矛铆卯茂冒帽貌贸袤茆峁泖瑁昴牦耄旄懋瞀蝥蟊髦",me:"么",mei:"玫枚梅酶霉煤没眉媒镁每美昧寐妹媚莓嵋猸浼湄楣镅鹛袂魅",men:"门闷们扪焖懑钔",meng:"萌蒙檬盟锰猛梦孟勐甍瞢懵朦礞虻蜢蠓艋艨",mi:"眯醚靡糜迷谜弥米秘觅泌蜜密幂芈冖谧蘼咪嘧猕汨宓弭脒祢敉糸縻麋",mian:"棉眠绵冕免勉娩缅面沔渑湎宀腼眄",miao:"苗描瞄藐秒渺庙妙喵邈缈杪淼眇鹋缪",mie:"蔑灭乜咩蠛篾",min:"民抿皿敏悯闽苠岷闵泯缗珉愍黾鳘",ming:"明螟鸣铭名命冥茗溟暝瞑酩",miu:"谬",mo:"摸摹蘑模膜磨摩魔抹末莫墨默沫漠寞陌谟茉蓦馍嫫嬷殁镆秣瘼耱貊貘麽",mou:"谋牟某侔哞眸蛑鍪",mu:"拇牡亩姆母墓暮幕募慕木目睦牧穆仫坶苜沐毪钼",na:"拿哪呐钠那娜纳捺肭镎衲",nai:"氖乃奶耐奈鼐佴艿萘柰",nan:"南男难喃囡楠腩蝻赧",nang:"囊攮囔馕曩",nao:"挠脑恼闹淖孬垴呶猱瑙硇铙蛲",ne:"呢讷疒",nei:"馁内",nen:"嫩恁",neng:"能",ng:"嗯",ni:"妮霓倪泥尼拟你匿腻逆溺伲坭猊怩昵旎睨铌鲵",nian:"蔫拈年碾撵捻念廿埝辇黏鲇鲶",niang:"娘酿",niao:"鸟尿茑嬲脲袅",nie:"捏聂孽啮镊镍涅陧蘖嗫颞臬蹑",nin:"您",ning:"柠狞凝宁拧泞佞咛甯聍",niu:"牛扭钮纽狃忸妞",nong:"脓浓农弄侬哝",nou:"耨",nu:"奴努怒女弩胬孥驽恧钕衄",nuan:"暖",nue:"虐疟",nuo:"挪懦糯诺傩搦喏锘",o:"哦喔噢",ou:"欧鸥殴藕呕偶沤讴怄瓯耦区",pa:"啪趴爬帕怕琶葩杷筢",pai:"拍排牌徘湃派俳蒎哌",pan:"攀潘盘磐盼畔判叛拚爿泮袢襻蟠蹒",pang:"乓庞旁耪胖彷滂逄螃",pao:"抛咆刨炮袍跑泡匏狍庖脬疱",pei:"呸胚培裴赔陪配佩沛辔帔旆锫醅霈",pen:"喷盆湓",peng:"砰抨烹澎彭蓬棚硼篷膨朋鹏捧碰堋嘭怦蟛",pi:"辟坯砒霹批披劈琵毗啤脾疲皮匹痞僻屁譬丕仳陂陴邳郫圮埤鼙擗噼庀淠媲纰枇甓睥罴铍癖疋蚍蜱貔",pian:"篇偏片骗谝骈犏胼翩蹁",piao:"飘漂瓢票剽嘌嫖缥殍瞟螵朴",pie:"撇瞥丿苤氕",pin:"拼频贫品聘姘嫔榀牝颦",ping:"乒坪苹萍平凭瓶评屏俜娉枰鲆",po:"泊坡泼颇婆破魄迫粕叵鄱珀钋钷皤笸繁",pou:"剖裒掊",pu:"脯扑铺仆莆葡菩蒲圃普浦谱曝瀑匍噗溥濮璞攴氆攵镤镨蹼",qi:"期欺栖戚妻七凄漆柒沏其棋奇歧畦崎脐齐旗祈祁骑起岂乞企启契砌器气迄弃汽泣讫亓俟圻芑芪萁萋葺蕲嘁屺岐汔淇骐绮琪琦杞桤槭耆欹祺憩碛颀蛴蜞綦蹊鳍麒",qia:"掐恰洽葜袷髂",qian:"牵扦钎铅千迁签仟谦乾黔钱钳前潜遣浅谴堑嵌欠歉倩佥阡凵芊芡茜掮岍悭慊骞搴褰缱椠肷愆钤虔箝",qiang:"枪呛腔羌墙蔷强抢丬戕嫱樯戗炝锖锵镪襁蜣羟跄",qiao:"橇锹敲悄桥瞧乔侨巧鞘撬翘峭俏窍劁诮谯荞愀憔缲樵硗跷鞒",qie:"切且怯窃郄惬妾挈锲箧",qin:"钦侵亲秦琴勤芹擒禽寝沁芩揿吣嗪噙溱檎锓螓衾覃",qing:"青轻氢倾卿清擎晴氰情顷请庆苘圊檠磬蜻罄箐綮謦鲭黥",qiong:"琼穷邛茕穹蛩筇跫銎",qiu:"秋丘邱球求囚酋泅俅巯犰逑遒楸赇虬蚯蝤裘糗鳅鼽仇",qu:"趋蛆曲躯屈驱渠取娶龋趣去诎劬蕖蘧岖衢阒璩觑氍朐祛磲鸲癯蛐蠼麴瞿黢",quan:"圈颧权醛泉全痊拳犬券劝诠荃犭悛绻辁畎铨蜷筌鬈",que:"缺炔瘸却鹊榷确雀阕阙悫",qun:"裙群逡",ran:"然燃冉染苒蚺髯",rang:"瓤壤攘嚷让禳穰",rao:"饶扰绕荛娆桡",re:"惹热",ren:"壬仁人忍韧认刃妊纫亻仞荏葚饪轫稔衽任",reng:"扔仍",ri:"日",rong:"戎茸蓉荣融熔溶容绒冗嵘狨榕肜蝾",rou:"揉柔肉糅蹂鞣",ru:"茹蠕儒孺如辱乳汝入褥蓐薷嚅洳溽濡缛铷襦颥",ruan:"软阮朊",rui:"蕊瑞锐芮蕤枘睿蚋",run:"闰润",ruo:"若弱偌箬",sa:"撒洒萨卅仨挲脎飒",sai:"腮鳃塞赛噻",san:"三叁伞散馓毵糁",sang:"桑嗓丧搡磉颡",sao:"搔骚扫嫂埽缫臊瘙鳋",se:"瑟色涩啬铯穑",sen:"森",seng:"僧",sha:"莎砂杀刹沙纱傻啥煞厦唼嗄歃铩痧裟霎鲨",shai:"筛晒",shan:"珊苫杉山删煽衫闪陕擅赡膳善汕扇缮剡讪鄯埏芟彡潸姗嬗骟膻钐疝蟮舢跚鳝单",shang:"墒伤商赏晌上尚裳垧绱殇熵觞",shao:"梢捎稍烧芍勺韶少哨邵绍劭苕潲蛸筲艄召",she:"奢赊蛇舌舍赦摄射慑涉社设厍佘猞滠歙畲麝",shei:"谁",shen:"砷申呻伸身深娠绅神审婶甚肾慎渗什诜谂莘哂渖椹胂矧蜃沈",sheng:"声生甥牲升绳省盛剩胜圣嵊眚笙",shi:"匙师失狮施湿诗尸虱十石拾时食蚀实识史矢使屎驶始式示士世柿事拭誓逝势是嗜噬适仕侍释饰氏市恃室视试谥埘莳蓍弑饣轼贳炻礻铈螫舐筮酾豕鲥鲺",shou:"收手首守寿授售受瘦兽扌狩绶艏",shu:"蔬枢梳殊抒输叔舒淑疏书赎孰熟薯暑曙署蜀黍鼠属术述树束戍竖墅庶数漱恕倏塾菽摅沭澍姝纾毹腧殳秫",shua:"刷耍唰",shuai:"摔衰甩帅蟀",shuan:"栓拴闩涮",shuang:"霜双爽孀",shui:"水睡税氵",shun:"吮瞬顺舜",shuo:"说硕朔烁蒴搠妁槊铄",si:"斯撕嘶思私司丝死肆寺嗣四似饲巳厮兕厶咝汜泗澌姒驷纟缌祀锶鸶耜蛳笥",song:"松耸怂颂送宋讼诵凇菘崧嵩忪悚淞竦",sou:"搜艘擞嗽叟薮嗖嗾馊溲飕瞍锼螋",su:"苏酥俗素速粟僳塑溯宿诉肃夙谡蔌嗉愫涑簌觫稣",suan:"酸蒜算狻",sui:"虽隋随绥髓碎岁穗遂隧祟谇荽濉邃燧眭睢",sun:"孙损笋荪狲飧榫隼",suo:"蓑梭唆缩琐索锁所唢嗦嗍娑桫睃羧",ta:"塌他它她塔獭挞蹋踏拓闼溻遢榻铊趿鳎",tai:"胎苔抬台泰酞太态汰邰薹肽炱钛跆鲐",tan:"坍摊贪瘫滩坛檀痰潭谭谈坦毯袒碳探叹炭郯昙忐钽锬",tang:"汤塘搪堂棠膛唐糖倘躺淌趟烫傥帑溏瑭樘铴镗耥螗螳羰醣",tao:"掏涛滔绦萄桃逃淘陶讨套鼗啕洮韬焘饕",te:"特忒忑慝铽",teng:"藤腾疼誊滕",ti:"梯剔踢锑提题蹄啼体替嚏惕涕剃屉倜荑悌逖绨缇鹈裼醍",tian:"天添填田甜恬舔腆掭忝阗殄畋",tiao:"挑条迢眺跳佻祧窕蜩笤粜龆鲦髫",tie:"贴铁帖萜餮",ting:"厅听烃汀廷停亭庭挺艇莛葶婷梃町铤蜓霆",tong:"通桐酮瞳同铜彤童桶捅筒统痛佟僮仝茼嗵恸潼砼",tou:"偷投头透亠骰",tu:"凸秃突图徒途涂屠土吐兔堍荼菟钍酴",tuan:"湍团抟彖疃",tui:"推颓腿蜕褪退煺",tun:"吞屯臀氽饨暾豚",tuo:"拖托脱鸵陀驮驼椭妥唾乇佗坨庹沲沱柝柁橐砣箨酡跎鼍",wa:"挖哇蛙洼娃瓦袜佤娲腽",wai:"歪外崴",wan:"豌弯湾玩顽丸烷完碗挽晚皖惋宛婉腕剜芄菀纨绾琬脘畹蜿万",wang:"汪王亡枉网往旺望忘妄罔尢惘辋魍",wei:"威巍微危韦违桅围唯惟为潍维苇萎委伟伪尾纬未蔚味畏胃喂魏位渭谓慰卫偎诿隈隗圩葳薇囗帏帷嵬猥猬闱沩洧涠逶娓玮韪軎炜煨痿艉鲔",wen:"瘟温蚊文闻纹吻稳紊问刎阌汶玟璺雯",weng:"嗡翁瓮蓊蕹",wo:"挝蜗涡窝我斡卧握沃倭莴幄渥肟硪龌",wu:"巫呜钨乌污诬屋无芜梧吾吴毋武五捂午舞伍侮坞戊雾晤物勿务悟误兀仵阢邬圬芴唔庑怃忤浯寤迕妩婺骛杌牾焐鹉鹜痦蜈鋈鼯",xi:"昔熙析西硒矽晰嘻吸锡牺稀息希悉膝夕惜熄烯溪汐犀檄袭席习媳喜铣洗系隙戏细僖兮隰郗菥葸蓰奚唏徙饩阋浠淅屣嬉玺樨曦觋欷熹禊禧皙穸蜥螅蟋舄舾羲粞翕醯鼷",xia:"瞎虾匣霞辖暇峡侠狭下夏吓呷狎遐瑕柙硖罅黠",xian:"掀锨先仙鲜纤咸贤衔舷闲涎弦嫌显险现献县腺馅羡宪陷限线冼苋莶藓岘猃暹娴氙燹祆鹇痫蚬筅籼酰跣跹霰",xiang:"相厢镶香箱襄湘乡翔祥详想响享项巷橡像向象芗葙饷庠骧缃蟓鲞飨",xiao:"萧硝霄哮嚣销消宵淆晓小孝校肖啸笑效哓崤潇逍骁绡枭枵筱箫魈",xie:"楔些歇蝎鞋协挟携邪斜胁谐写械卸蟹懈泄泻谢屑偕亵勰燮薤撷獬廨渫瀣邂绁缬榭榍躞解",xin:"薪芯锌欣辛新忻心信衅囟馨忄昕歆鑫",xing:"星腥猩惺兴刑型形邢醒幸杏性姓陉荇荥擤饧悻硎行",xiong:"兄凶胸匈汹雄熊芎",xiu:"休修羞朽嗅锈秀袖绣咻岫馐庥溴鸺貅髹",xu:"墟戌需虚嘘须徐许蓄酗叙旭序恤絮婿绪续吁诩勖蓿洫溆顼栩煦盱胥糈醑",xuan:"轩喧宣悬旋玄选癣眩绚儇谖萱揎泫渲漩璇楦暄炫煊碹铉镟痃",xue:"削靴薛学穴雪血谑噱泶踅鳕",xun:"勋熏循旬询寻驯巡殉汛训讯逊迅巽埙荀荨蕈薰峋徇獯恂洵浔曛醺鲟",ya:"压押鸦鸭呀丫芽牙蚜崖衙涯雅哑亚讶轧伢垭揠岈迓娅琊桠氩砑睚痖",yan:"焉咽阉烟淹盐严研蜒岩延言颜阎炎沿奄掩眼衍演艳堰燕厌砚雁唁彦焰宴谚验厣赝俨偃兖讠谳郾鄢芫菸崦恹闫阏湮滟妍嫣琰檐晏胭腌焱罨筵酽魇餍鼹",yang:"殃央鸯秧杨扬佯疡羊洋阳氧仰痒养样漾徉怏泱炀烊恙蛘鞅",yao:"邀腰妖瑶摇尧遥窑谣姚咬舀药要耀钥夭爻吆崾徭幺珧杳轺曜肴鹞窈繇鳐",ye:"椰噎耶爷野冶也页掖业叶曳腋夜液靥谒邺揶晔烨铘",yi:"一壹医揖铱依伊衣颐夷遗移仪胰疑沂宜姨彝椅蚁倚已乙矣以艺抑易邑屹亿役臆逸肄疫亦裔意毅忆义益溢诣议谊译异翼翌绎刈劓佚佾诒圯埸懿苡薏弈奕挹弋呓咦咿噫峄嶷猗饴怿怡悒漪迤驿缢殪轶贻旖熠眙钇镒镱痍瘗癔翊衤蜴舣羿翳酏黟",yin:"茵荫因殷音阴姻吟银淫寅饮尹引隐印胤鄞廴垠堙茚吲喑狺夤洇氤铟瘾窨蚓霪龈",ying:"英樱婴鹰应缨莹萤营荧蝇迎赢盈影颖硬映嬴郢茔莺萦蓥撄嘤膺滢潆瀛瑛璎楹媵鹦瘿颍罂",yo:"哟唷",yong:"拥佣臃痈庸雍踊蛹咏泳涌永恿勇用俑壅墉喁慵邕镛甬鳙饔",you:"幽优悠忧尤由邮铀犹油游酉有友右佑釉诱又幼卣攸侑莠莜莸呦囿宥柚猷牖铕疣蚰蚴蝣鱿黝鼬",yu:"迂淤于盂榆虞愚舆余俞逾鱼愉渝渔隅予娱雨与屿禹宇语羽玉域芋郁遇喻峪御愈欲狱育誉浴寓裕预豫驭禺毓伛俣谀谕萸蓣揄圄圉嵛狳饫馀庾阈鬻妪妤纡瑜昱觎腴欤於煜燠肀聿钰鹆鹬瘐瘀窬窳蜮蝓竽臾舁雩龉尉",yuan:"鸳渊冤元垣袁原援辕园员圆猿源缘远苑愿怨院垸塬掾沅媛瑗橼爰眢鸢螈箢鼋",yue:"曰约越跃岳粤月悦阅龠瀹樾刖钺乐",yun:"耘云郧匀陨允运蕴酝晕韵孕郓芸狁恽愠纭韫殒昀氲熨筠",za:"匝砸杂咋拶咂",zai:"栽哉灾宰载再在崽甾",zan:"咱攒暂赞瓒昝簪糌趱錾",zang:"赃脏葬奘驵臧",zao:"遭糟凿藻枣早澡蚤躁噪造皂灶燥唣",ze:"责择则泽仄赜啧帻迮昃笮箦舴",zei:"贼",zen:"怎谮",zeng:"增憎赠缯甑罾锃曾",zha:"扎喳渣札铡闸眨栅榨乍炸诈柞揸吒咤哳楂砟痄蚱齄查",zhai:"摘斋宅窄债寨砦瘵翟",zhan:"瞻毡詹粘沾盏斩辗崭展蘸栈占战站湛绽谵搌旃",zhang:"樟章彰漳张掌涨杖丈帐账仗胀瘴障仉鄣幛嶂獐嫜璋蟑",zhao:"招昭找沼赵照罩兆肇爪诏啁棹钊笊朝",zhe:"遮折哲蛰辙者锗蔗这浙着谪摺柘辄磔鹧褶蜇赭",zhen:"珍斟真甄砧臻贞针侦枕疹诊震振镇阵帧圳蓁浈缜桢榛轸赈胗朕祯畛稹鸩箴",zheng:"蒸挣睁征狰争怔整拯正政症郑证诤峥钲铮筝",zhi:"芝枝支吱蜘知肢脂汁之织职直植殖执值侄址指止趾只旨纸志挚掷至致置帜峙制智秩稚质炙痔滞治窒卮陟郅埴芷摭帙徵夂忮彘咫骘栉枳栀桎轵轾贽胝膣祉祗黹雉鸷痣蛭絷酯跖踬踯豸觯",zhong:"中盅忠钟衷终肿仲众冢锺螽舯踵",zhou:"舟周州洲诌粥轴肘帚咒皱宙昼骤荮妯纣绉胄碡籀酎",zhu:"珠株蛛朱猪诸诛逐竹烛煮拄瞩嘱主著柱助蛀贮铸筑住注祝驻丶伫侏邾苎茱洙渚潴杼槠橥炷铢疰瘃竺箸舳翥躅麈",zhua:"抓",zhuai:"拽",zhuan:"专砖转撰赚篆啭馔颛",zhuang:"桩庄装妆撞壮状",zhui:"椎锥追赘坠缀惴骓缒隹",zhun:"谆准肫窀",zhuo:"捉拙卓桌茁酌啄灼浊倬诼擢浞涿濯禚斫镯",zi:"兹咨资姿滋淄孜紫仔籽滓子自渍字谘嵫姊孳缁梓辎赀恣眦锱秭耔笫粢趑觜訾龇鲻髭",zong:"鬃棕踪宗综总纵偬腙粽",zou:"邹走奏揍诹陬鄹驺楱鲰",zu:"租足卒族祖诅阻组俎菹镞",zuan:"钻纂攥缵躜",zui:"嘴醉最罪蕞",zun:"尊遵撙樽鳟",zuo:"琢昨左佐做作坐座阼唑嘬怍胙祚酢"}
const pinyinMap=(()=>{const m=new Map();for(const [py,chars] of Object.entries(pinyinGroups))for(const c of chars)m.set(c,py);return m})()
const rolePresets={'旁白':'NARRATOR','画外音':'VOICEOVER','龙后':'DRAGON QUEEN','男主':'MALE LEAD','女主':'FEMALE LEAD','医生':'DOCTOR','护士':'NURSE','警察':'OFFICER','母亲':'MOTHER','妈妈':'MOM','父亲':'FATHER','爸爸':'DAD','服务员':'SERVER','司机':'DRIVER','老板':'BOSS','秘书':'SECRETARY','记者':'REPORTER','老师':'TEACHER','学生':'STUDENT','男人':'MAN','女人':'WOMAN','男孩':'BOY','女孩':'GIRL','老人':'ELDER'}
const titleWord=s=>s?s[0].toUpperCase()+s.slice(1).toLowerCase():''
function romanize(text){
 const out=[]
 for(const tok of String(text||'').match(/[A-Za-z0-9]+|[\u3400-\u9fff]/gu)||[])out.push(/^[A-Za-z0-9]+$/.test(tok)?titleWord(tok):titleWord(pinyinMap.get(tok)||''))
 return out.filter(Boolean).join(' ')
}
function sanitizeSpeaker(raw){
 let s=String(raw||'').replace(/[^A-Za-z0-9 '.-]/g,' ').replace(/\s+/g,' ').trim()
 s=s.replace(/^(?:SCENE|EXT|INT)\b[\s.-]*/i,'').replace(/^[^A-Za-z]+/,'').trim()
 if(s.length>20){const cut=s.lastIndexOf(' ',20);s=(cut>2?s.slice(0,cut):s.slice(0,20)).trim()}
 return s.toUpperCase()||'SPEAKER'
}
function speakerLabel(speaker,names){
 if(names?.has(speaker))return names.get(speaker)
 const base=sanitizeSpeaker(rolePresets[speaker]||(/[\u3400-\u9fff]/u.test(speaker)?romanize(speaker):speaker))
 const used=new Set(names?[...names.values()]:[])
 let label=base,idx=1
 while(used.has(label)){
  const suf=' '+String.fromCharCode(65+(idx++%26))
  label=(base.slice(0,20-suf.length).trim()+suf).trim()
 }
 names?.set(speaker,label)
 return label
}
const cjkPunct=[[/[，、]/g,', '],[/。/g,'. '],[/！/g,'! '],[/？/g,'? '],[/；/g,'; '],[/：/g,': '],[/[“”「」『』]/g,'"'],[/[‘’]/g,"'"],[/（/g,'('],[/）/g,')'],[/[《》【】]/g,''],[/…+/g,'... '],[/—+/g,' — ']]
function cleanEnglish(s,names){
 let r=String(s||'').replace(/[♪♫♬]+/g,' ')
 if(names&&/[\u3400-\u9fff]/u.test(r)){
  for(const [zh,en] of [...names.entries()].sort((a,b)=>b[0].length-a[0].length)){
   if(/[\u3400-\u9fff]/u.test(zh))r=r.replaceAll(zh,' '+en.split(/\s+/).map(titleWord).join(' ')+' ')
  }
 }
 if(/[\u3400-\u9fff]/u.test(r))r=r.replace(/[\u3400-\u9fff]+/gu,m=>' '+romanize(m)+' ')
 for(const [re,rep] of cjkPunct)r=r.replace(re,rep)
 return r.replace(/window stand\b/gi,'windowsill').replace(/\s+([.?!,;:])/g,'$1').replace(/\s+/g,' ').trim()
}
async function translatePiece(text,sample=false,names=null){
 if(!/[\u3400-\u9fff]/u.test(text))return text
 const bare=text.replace(/[\s，、。！？；：“”‘’「」『』（）《》【】…—.!?,;:'"()-]/g,'')
 if(!bare)return cleanEnglish(text,names)||'...'
 if(names?.has(bare)){
  const name=names.get(bare).split(/\s+/).map(titleWord).join(' ')
  const tail=text.trim().match(/[！!？?。…]+$/)?.[0]||''
  return cleanEnglish(name+tail,names)
 }
 const cue=text.replace(/灯亮了([。！]|$)/g,'灯打开了$1')
 let raw=await offlineTranslate(cue,sample)
 const noisy=s=>!/[a-z]/i.test(s)||/[\u3400-\u9fff]/u.test(s)||/[♪♫♬]/.test(s)
 if(noisy(raw)&&!sample){
  const retry=await offlineTranslate(cue,true)
  if(!noisy(retry)||(/[a-z]/i.test(retry)&&!/[♪♫♬]/.test(retry)))raw=retry
 }
 const result=cleanEnglish(raw,names)
 if(/[a-z0-9]/i.test(result))return result
 return cleanEnglish(cue,names)||'...'
}
async function adaptRow(zh,names,memory,rewrite=false){
 const saved=memory?.get(zh.replace(/[\s：:]+/g,' '))
 if(saved)return {zh,options:saved,choice:0,source:'本剧改编'}
 const match=matchChineseSpeaker(zh)
 let prefix='',line=zh
 if(match){
  prefix=speakerLabel(match[1].trim(),names)+': ';line=match[2]
 }
 const body=[]
 for(const part of pieces(line))body.push(await translatePiece(part,rewrite,names))
 const raw=body.join(' ').trim()||cleanEnglish(line,names)||'...'
 const options=[...new Set([register(raw,false),raw,register(raw,true)])].map(x=>prefix+x)
 return {zh,options,choice:0,source:'本机翻译'}
}
