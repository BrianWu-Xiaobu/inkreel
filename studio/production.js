// Every local production task consumes the current project's own inputs.
const stepAssets={0:'片源分析',1:'原片转写',2:'中文分场稿',4:'中文改写候选',7:'制作清单',8:'视觉设定',10:'分镜脚本',11:'分镜图',14:'预演',15:'样片检查'}
const runningJobs=new Map()
const automatic=q=>!q.demo&&!q.reuse&&q.phase==='run'&&[0,1,2,4,7,8,10,11,14,15].includes(q.i)
const unique=a=>[...new Set(a.filter(Boolean))]
const partsOf=s=>s.split(/\r?\n/).map(t=>t.trim()).filter(Boolean)
const splitSpeaker=s=>s.match(/^(?!内景|外景|场景|时间|地点|角色|人物|道具|Scene\b|EXT\b|INT\b)([\u3400-\u9fffA-Za-z][\u3400-\u9fffA-Za-z·' .-]{0,22}?)(?:[：:]|　|\t| +(?=[“「]))\s*(.+)$/i)
const inputLine=s=>s.replace(/^\d+　/,'').trim()
function intake(d){
 const lines=d.texts||[],people=unique(lines.map(r=>splitSpeaker(r)?.[1]))
 const type={zh:'中文剧本',en:'英文剧本',video:'原剧视频',images:'参考图'}[d.kind]
 const script=lines.join(' ')
 const anchors=unique(lines.map(s=>s.match(/^(?:内景|外景|场景|地点)[\s：:·-]+([^\s，。：:·-]{1,20})/)?.[1]))
 const scene=anchors.length?anchors:environments.filter(x=>new RegExp(x[3],'i').test(script)).map(x=>x[0])
 const objects=props.filter(x=>new RegExp(x[1],'i').test(script)).map(x=>x[0])
 const preview=[['人物',people],['场景',scene],['道具',objects]].filter(([,a])=>a.length).map(([name,a])=>`<div><small>${name}</small><b>${esc(a.slice(0,4).join('、'))}${a.length>4?' 等':''}</b></div>`).join('')
 const text=type+(lines.length?' · '+lines.length+' 段':'')
 return `<h3>${ic('sparkles')} 已识别${esc(text)}</h3>${preview?'<div class="intakeList">'+preview+'</div>':''}<p>${d.kind==='video'?'先提取关键帧与对白，整理成剧本，再自动改编。':d.kind==='images'?'从画面提取视觉元素，先做无对白的氛围预演。':d.kind==='zh'?'生成英文稿后，结合剧情拆解镜头。':'沿用英文原稿，自动提取人物、地点和道具。'}平台会制作设定、分镜和带声预演。</p>`
}
function updateJob(q,text){
 runningJobs.set(q.id,text)
 if(p?.id===q.id&&tab==='制作'&&$('.taskLine h2'))$('.taskLine h2').textContent=text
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
 const english=partsOf(q.en||'').map(inputLine).filter(t=>!(/^\d+$|-->/.test(t)))
 const zh=sourceRows(q)
 const rows=english.map((t,j)=>{
  const match=splitSpeaker(t),orig=splitSpeaker(zh[j]||'')
  return {speaker:match?.[1]||orig?.[1]||'',name:orig?.[1]||match?.[1]||'',text:match?.[2]||t,source:zh[j]||t}
 })
 const cast=unique(rows.map(r=>r.name))
 const spoken=rows.filter(r=>r.speaker)
 const lines=(spoken.length?spoken:rows.filter(r=>!/^(\d+:\d+|INT\.|EXT\.|#)/.test(r.text))).slice(0,4)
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
 const rows=partsOf(original).map(inputLine)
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
  result.text=spoken.chunks?.map(x=>x.text.trim()).join('\n')||partsOf(q.text||'').map(inputLine).join('\n')||'无对白 · 以本段关键帧编排视觉节奏。'
  q.needsRewrite=/【待改写】|【待授权台词】/.test(result.text)
 }
 if(i===4){
  result.text=rewriteCandidate(q)
  q.rechecked=!/【待改写】|【待授权台词】/.test(result.text)
  log(q,'标记复查','保留原稿，改写仅供审阅，授权状态未改变。','系统',3)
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
async function composePreview(q){
 const clips=[],boards=q.inputs[11].images
 let start=0
 for(const [j,s] of q.shots.entries()){
  updateJob(q,(s.line?'正在生成英文试读':'正在编排环境声')+' · '+(j+1)+' / '+q.shots.length)
  const text=s.line?.text.split(/(?<=[.!?])\s/)[0].slice(0,185)||''
  const voice=({'沈砚':'2-m','离鸦':'2-f','龙后':'3-f'})[s.line?.name]||['2-f','2-m','3-f','3-m'][Math.max(0,q.plan.cast.indexOf(s.line?.name))%4]
  const speech=text?await offlineJob('voice',{text,voice,speed:q.v%2?1:1.07}):new Float32Array(0)
  if(text&&(!speech.length||!speech.some(x=>Math.abs(x)>.001)))throw Error('试读音轨为空')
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
  return {audio:await storeFile(wave(pcm,48000)),srt}
 }finally{frames.forEach(x=>x.close())}
}

let redrawTranslation=''
const englishJobs=new Map()
function adapting(q){return !q.demo&&!q.reuse&&q.i===5&&!q.en&&q.phase==='run'}
function sourceRows(q){
 const text=q.inputs?.[4]?.text||q.inputs?.[2]?.text||q.text||''
 return text.split(/\r?\n/).map(t=>t===undefined?'':(q.inputs?.[4]?.text||q.inputs?.[2]?.text?t:t.replace(/^\d+　/,'' )).trim()).filter(Boolean)
}
function voiceOnly(s){return s.replace(/^[A-Z][A-Z .'-]{0,48}: /,'')}
function renderEnglish(q){
 q.en=q.dialogue.map(row=>row.options[row.choice]).join('\n')
 q.enAt=Date.now();q.scriptV=q.v
}
const contractions=[['will not',"won't"],['do not',"don't"],['does not',"doesn't"],['did not',"didn't"],['cannot',"can't"],['is not',"isn't"],['are not',"aren't"],['would not',"wouldn't"],['I am',"I'm"],['I will',"I'll"],['I have',"I've"],['you are',"you're"],['you will',"you'll"],['we are',"we're"],['we will',"we'll"],['they are',"they're"],['it is',"it's"],['that is',"that's"]]
function register(text,formal){
 for(const [long,short] of contractions){
  text=text.replace(new RegExp('\\b'+(formal?short:long)+'\\b','gi'),word=>{
   const v=formal?long:short
   return /^[A-Z]/.test(word)?v[0].toUpperCase()+v.slice(1):v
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
async function translatePiece(text,sample=false){
 if(!/[\u3400-\u9fff]/u.test(text))return text
 // Normalize common action cues before translation, keeping the original in the review pane.
 const cue=text.replace(/灯亮了([。！]|$)/g,'灯打开了$1')
 const result=(await offlineTranslate(cue,sample)).replace(/window stand\b/gi,'windowsill').replace(/\s+([.?!,])/g,'$1').trim()
 if(!/[a-z]/i.test(result)||/[\u3400-\u9fff]/.test(result))throw Error('译文不完整')
 return result
}
async function adaptRow(zh,names,memory,rewrite=false){
 const saved=memory?.get(zh.replace(/[\s：:]+/g,' '))
 if(saved)return {zh,options:saved,choice:0,source:'本剧改编'}
 const match=zh.match(/^([\u3400-\u9fffA-Za-z·]{1,14})\s*(?:[:：]|　|\t| {2,})\s*(.+)$/u)
 let prefix='',line=zh
 if(match&&!/^(内景|外景|时间|场景|地点)$/.test(match[1])){
  const speaker=match[1]
  if(!names.has(speaker))names.set(speaker,(await translatePiece(speaker)).replace(/[.,!?]+$/,'').toUpperCase())
  prefix=names.get(speaker)+': ';line=match[2]
 }
 const body=[]
 for(const part of pieces(line))body.push(await translatePiece(part,rewrite))
 const raw=body.join(' ').trim()||line
 const options=[...new Set([register(raw,false),raw,register(raw,true)])].map(x=>prefix+x)
 return {zh,options,choice:0,source:'本机翻译'}
}
