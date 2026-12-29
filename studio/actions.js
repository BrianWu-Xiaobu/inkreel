const asText=(title,s)=>pop(title,`<article>${esc(s)}</article>`)
const picView=(title,src)=>pop(title,img(src,'large')+btn('saveimg','下载图片'))
const sourceText=q=>q.inputs[2]?.text||q.text
const scriptLines=q=>cleanScriptRows(q.en||'',false)
const canEdit=(q=p)=>['script','roles','board','decide','final','repair'].includes(q.node)&&['wait','issue'].includes(q.status)
const speak=(s,rate=1,pitch=1)=>{if(!window.speechSynthesis)return toast('当前浏览器不支持语音试听');speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s.replace(/^[^:]{1,30}: /,''));u.lang='en-US';u.pitch=pitch;u.rate=rate;speechSynthesis.speak(u)}
const loud=()=>scriptLines(p).findIndex(t=>/[:：]/.test(t))
const sText=s=>`<article>${esc(s)}</article>`
function nameRegex(s){
 const body=s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
 const left=/^[A-Za-z0-9_]/.test(s)?'(?<![A-Za-z0-9_])':''
 const right=/[A-Za-z0-9_]$/.test(s)?'(?![A-Za-z0-9_])':''
 return new RegExp(left+body+right,'giu')
}
const demoCueSlots=[[22,26.9,2],[32,36.9,3],[40,44.9,5],[45,49.9,6],[51,55.9,7],[56,59.9,8]]
function demoVtt(q){
 const rows=cleanScriptRows(q.drafts?.['字幕']??q.en,false),withWho=!!q.subRenamed
 let vtt='WEBVTT\n\n'
 for(const [a,b,idx] of demoCueSlots){
  const raw=rows[idx]||'',m=splitSpeaker(raw)
  const text=withWho&&m?m[1]+': '+m[2]:(m?m[2]:raw)
  vtt+='00:00:'+pad(a)+'.000 --> 00:00:'+b.toFixed(3).padStart(6,'0')+'\n'+text+'\n\n'
 }
 return vtt
}
async function subtitleText(q){
 if(!q.demo)return q.inputs[14]?.srt||''
 if(!q.subRenamed&&q.en===enDemo)return (await fetch(resource('en.vtt'))).text()
 return demoVtt(q)
}
function syncDemoTrack(q){
 if(!q.demo)return
 if(q.subUrl)URL.revokeObjectURL(q.subUrl)
 q.subUrl=URL.createObjectURL(new Blob([demoVtt(q)],{type:'text/vtt'}))
}
function compare(){
 const zh=sourceRows(p),en=scriptLines(p),len=Math.max(zh.length,en.length)
 pop('中英剧本对照　·　v'+p.v,`<section class="parallel"><div><strong>中文原剧本</strong><strong>英文改编稿</strong></div>${Array.from({length:len},(_,i)=>`<div><article>${esc(zh[i]||'')}</article>${en[i]!==undefined?btn('line:'+i,esc(en[i]),'flat'):'<article></article>'}</div>`).join('')}</section>${btn('rename','修改角色名')}`)
}
function groupOf(key){
 const k=key.split(':')[0]
 return ['pdf','poster','copy'].includes(k)?5:['subtitles','play','sound'].includes(k)?4:['grid','shots','prompts'].includes(k)?3:['plan','voice','mix','visual'].includes(k)?2:k==='transcript'||k==='original'&&p.kind==='video'?0:k==='ref'?stageKeys(p)[0]:p.kind==='en'||p.mixed?2:1
}
const demoOptions={
 0:['EXT. RAILWAY PLATFORM — NIGHT','EXT. OLD TRAIN STATION — LATE NIGHT'],
 1:['Rain pours harder. Mia stops, staring at the pocket watch in her hand. After seven silent years, the second hand is moving.','The storm thickens. Mia halts and glances down at her palm—the watch that stopped seven years ago has begun to tick.'],
 2:['MIA: How is this watch ticking again?','MIA: Why did it start ticking again?'],
 3:['EVAN: It stopped seven years ago.','EVAN: It’s been silent for seven years.'],
 4:['Mia turns sharply. At the end of the platform, Evan lowers his black umbrella.','Startled, Mia looks back. Down the platform, Evan closes his umbrella.'],
 5:['MIA: Seven years ago, I waited for the last train till sunrise. Where were you?','MIA: I stayed on this platform until daybreak for that final train. Where did you vanish?'],
 6:['EVAN: I boarded that train. Yet the moment I stepped off, you were standing right here.','EVAN: I took that train—and when I got off onto the platform, here you were.'],
 7:['MIA: Do you remember what I said when I put this watch in your hand?','MIA: Still remember my words the night I gave you this watch?'],
 8:['EVAN: If you ever lose your way, follow its sound.','EVAN: Whenever you’re lost, just follow the watch.']
}
let options=[],rowId=0,selectedImage
function dialogueBox(i){
 rowId=i
 const line=scriptLines(p)[i]||'',curWho=splitSpeaker(line)?.[1]
 const presets=(p.demo?demoOptions[i]||[]:[]).map(s=>{
  const m=splitSpeaker(s)
  return m&&curWho?curWho+': '+m[2]:s
 })
 options=unique([line,...(p.dialogue?.[i]?.options||[]),...presets,register(line,true),register(line,false)])
 pop('对白试听与选版',options.map((s,j)=>`<div class="row">${sText(s)}${btn('listen:'+j,'试听')} ${btn('choose:'+j,j?'采用此版':'保留此版')}</div>`).join('')+`<textarea placeholder="输入其他版本"></textarea>${btn('listen:custom','试听修改')} ${btn('choose:custom','采用修改')}`)
}
const option=i=>i==='custom'?dialog.querySelector('textarea').value.replace(/\s+/g,' ').trim():options[i]
function revision(description){
 p.versions.push({en:p.en,v:p.v,note:description});p.v++;log(p,'更新工作稿',description,'制作人 M')
}
async function saveChange(note){
 if(['script','roles','board','decide','final','repair'].includes(p.node)){
 if(p.node!=='repair')p.returnTo=p.node
 p.change=note;dismiss(false);await enter(p,'repair')
 }else{await save(p);dismiss();toast('已更新工作稿')}
}
function pdfBody(i,q=p){
 return [proofNames[i],q.title+'　/　Echoes at Midnight','制作人 '+(q.creator||'M')+'　·　v'+q.v,i?'制作记录：英文剧本、角色设定、分镜、分集预演与字幕。':'授权主体与授权范围未核验。此文件不构成版权证明。','演示样本 · 未正式签发']
}
function pdf(i,q=p){
 const cv=canvasOf(1240,1754),ctx=cv.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,1240,1754);ctx.fillStyle='#222640'
 pdfBody(i,q).forEach((s,j)=>{ctx.font=(j?32:56)+'px sans-serif';ctx.fillText(s,100,200+j*160,1040)})
 const jpg=atob(cv.toDataURL('image/jpeg',.9).split(',')[1])
 let s='%PDF-1.4\n',offs=[],cmd='q 595 0 0 842 0 0 cm /Im Do Q'
 function obj(t){offs.push(s.length);s+=offs.length+' 0 obj\n'+t+'\nendobj\n'}
 obj('<< /Type /Catalog /Pages 2 0 R >>');obj('<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
 obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im 4 0 R >> >> /Contents 5 0 R >>')
 obj('<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>\nstream\n'+jpg+'\nendstream')
 obj('<< /Length '+cmd.length+' >>\nstream\n'+cmd+'\nendstream')
 const start=s.length
 s+='xref\n0 6\n0000000000 65535 f \n'+offs.map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF'
 return new Blob([Uint8Array.from(s,c=>c.charCodeAt(0))],{type:'application/pdf'})
}
function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
const fetchBlob=async url=>{const r=await fetch(resource(url));if(!r.ok)throw Error('文件读取失败');return r.blob()}
async function archive(q){
 if(q.demo&&q.node!=='done'||!q.demo&&!q.mixed&&!q.previewKey)return toast('文件尚未齐全')
 const z=new JSZip(),put=(n,url)=>z.file(n,fetchBlob(url))
 toast('正在打包已有文件…')
 put(q.demo?'第01集-分镜预演.mp4':q.mixed?'第01集-弃盟.mp4':'本机构图预演.webm',movie(q))
 if(q.en)z.file('英文剧本-工作稿.txt',q.en)
 if(sourceText(q))z.file('上传原稿.txt',sourceText(q))
 for(const [n,t] of Object.entries(q.drafts||{}))z.file(n+'-改名工作稿.txt',t)
 z.file('操作记录.json',JSON.stringify(q.history,null,2))
 if(q.demo){
 z.file('发行文案.txt',release);z.file('分镜提示词.txt',prompts.join('\n\n'))
 z.file('说明.txt','本包为演示样本，仅含首集预演。第 2–12 集为流程模拟。预置视频未按工作稿修改重新渲染。')
 z.file('英文字幕.vtt',await subtitleText(q));put('英语音轨.m4a','echo.m4a');put('人物三视图.png',castPic);put('场景图.png',scene)
 const cover=await createImageBitmap(await fetchBlob(scene)),cv=canvasOf(724,1086)
 cv.getContext('2d').drawImage(cover,1810,95,355,533,0,0,724,1086);cover.close()
 z.file('封面.jpg',await jpegOf(cv))
 boards.forEach((src,i)=>put('故事板/'+pad(i+1)+'.png',src))
 proofNames.forEach((t,i)=>z.file(t+'-未签发示例.pdf',pdf(i,q)))
 }else if(q.mixed)mixedPics.forEach((s,i)=>put(['沈砚','离鸦','断潮崖','信件与道具'][i]+'.png',s))
 else{
 if(q.inputs[14].audio)put('音轨.wav',media(q.inputs[14].audio))
 z.file('英文字幕.srt',q.inputs[14].srt||'');z.file('分镜脚本.txt',q.inputs[10].text)
 for(let i of [8,11])q.inputs[i].images.forEach((r,j)=>put('图像/'+i+'-'+j+'.jpg',media(r.key)))
 }
 const zip=await z.generateAsync({type:'blob'})
 const name=q.title+'-第01集'+(q.mixed?'原素材':'预演资料')+'.zip'
 download(zip,name)
 if(q.demo&&screen==='studio'&&p===q&&p.node==='done'){
  q.receipt={name,size:zip.size,time:new Date().toLocaleString('zh-CN')}
  await save(q)
  if(p===q&&!dialog.open)render()
 }
 toast('已生成下载包')
}
async function act(a,el){
 const [key,value]=a.split(':'),i=Number(value)
 if(key.startsWith('review-'))return reviewUI.run(key,i)
 if(key.startsWith('ws-'))return workspaceUI.action(key,value,el)
 if(key.startsWith('tool-'))return toolUI.action(key,value,el)
 if(key.startsWith('personal-'))return personalUI.action(key,value,el)
 switch(key){
 case 'home':return go('home')
 case 'works':case 'projects':case 'help':case 'records':return go(key)
 case 'upload':case 'add':adding=key==='add';picker.value='';return picker.click()
 case 'sample':return go('setup',fresh(value))
 case 'resume':{const q=list.find(k=>k.id===value);if(!q)return toast('项目不存在');await hydrate(q);go('studio',q);return processTask(q)}
 case 'conflict':return pop('素材冲突示例','<p>两张沈砚设定图的服装不同。自动沿用已匹配的原版，保留另一张参考图，不覆盖原件。</p>'+btn('close','沿用原版'))
 case 'start':{
 if(screen!=='setup'||!p||p.node||p.needsSource)return
 if(p.kind==='idea'){
  p.idea=$('#ws-idea').value.trim()
  if(!cleanScriptRows(p.idea).length)return toast('请补充故事情节或对白')
  p.text=ideaScript(p.idea)
 }
 workspaceUI.reset()
 const q=p;q.creator=personalUI.name();delete q.alternatives;q.stops=all('[name=stop]:checked').map(t=>t.value)
 log(q,'开始制作',types[q.kind]+' · 本人确认 '+(q.stops.map(k=>checks[k]).join('、')||'无中间必审项'),'制作人 M')
 screen='studio';await enter(q,pathFor(q)[0]);window.scrollTo(0,0);return}
 case 'pass':if(p.status!=='wait'||!checks[p.node])return
 log(p,'本人通过',checks[p.node],'制作人 M');return enter(p,next(p))
 case 'cancel':log(p,'暂停后续制作','保留已完成剧集','制作人 M');await save(p);return go('works')
 case 'next':case 'bulk':if(p.node!=='decide'||p.status!=='wait'||!p.demo||p.completed>=p.total)return
 p.bulk=key==='bulk';log(p,p.bulk?'制作全部':'制作第 '+(p.completed+1)+' 集','','制作人 M');return enter(p,'batch')
 case 'approve':if(p.node!=='final'||p.status!=='wait'||p.completed!==p.total||!p.demo)return
 {
  const q=p
  log(q,'本人验收','12 集演示流程 · 仅首集预演文件','制作人 M');await enter(q,'done');return archive(q)
 }
 case 'zip':return archive(p)
 case 'retry':if(p.status==='error')return enter(p,p.node);return
 case 'docs':return reviewUI.documentView()
 case 'assistant':return reviewUI.assistant()
 case 'detail':return reviewUI.execution()
 case 'version':return asText('历史工作稿 v'+p.versions[i].v,p.versions[i].en+'\n\n'+p.versions[i].note)
 case 'close':return dismiss()
 case 'library':return pop('全部资产',`<div class="filters">${['全部','文稿','画面','音视频'].map(k=>btn('library:'+k,k,k===value?'chosen':'')).join('')}</div><div class="library">${assets().filter(f=>value==='全部'||f.category===value).map(tile).join('')}</div>`)
 case 'ref':{const f=p.refs[i],url=media(f.key)
 return pop(f.name,f.image?img(url,'large'):f.video?`<video controls src="${url}"></video>`:sText(await (await fileOf(f.key)).text()))}
 case 'original':return asText(types[p.kind]==='英文剧本'?'英文原稿':'中文原稿',p.mixed?dragonScript:sourceText(p))
 case 'revtext':case 'revision':return asText('中文修订稿',p.inputs[4]?.text||'移除无关品牌露出，保留怀表线索。\n\n'+zhDemo)
 case 'transcript':return asText('对白转写稿',p.inputs[1]?.text||zhDemo)
 case 'compare':return compare()
 case 'voice':return reviewUI.voice(value===undefined?Math.max(0,loud()):i)
 case 'line':if(!p.en)return asText('角色与音色','本段无英文对白，保留画面中的环境声。')
 return dialogueBox(i)
 case 'editline':return dialogueBox(+$('#line').value)
 case 'listen':return speak(option(value)||'',value==='custom'?1:1-i*.07)
 case 'choose':{
 const v=option(value),rows=scriptLines(p)
 if(!v)return toast('请输入对白')
 if(v===rows[rowId])return dismiss()
 if(!canEdit())return toast('请在本人审核节点选版')
 const note='第 '+(rowId+1)+' 行改为 '+v
 p.repairIndex=rowId;revision(note);rows[rowId]=v;p.en=rows.join('\n')
 if(p.dialogue?.[rowId]){
  const d=p.dialogue[rowId]
  if(!d.options.includes(v))d.options.unshift(v)
  d.choice=d.options.indexOf(v)
 }
 for(const k of ['英文剧本','字幕','配音稿'])if(p.drafts?.[k]){const r=cleanScriptRows(p.drafts[k],false);if(r[rowId]!==undefined){r[rowId]=v;p.drafts[k]=r.join('\n')}}
 syncDemoTrack(p)
 return saveChange(note)}
 case 'rename':return pop('改名影响范围',`<div class="form"><label>原名<input id="before" value="${p.demo?'Mia':''}"></label><label>新名字<input id="after"></label><p>以下文件引用了角色名。修改仅写入工作稿，预置视频不会重录。</p><label><input checked type="checkbox" id="epcheck">第 01 集</label>${['英文剧本','字幕','配音稿'].map(k=>`<label><input type="checkbox" name="targets" checked value="${k}">${k}</label>`).join('')}${btn('renameGo','确认影响范围','primary')}</div>`)
 case 'renameGo':{
 if(!canEdit())return toast('请在本人审核节点修改')
 const before=$('#before').value.trim(),after=$('#after').value.trim(),targets=all('[name=targets]:checked').map(n=>n.value)
 if(!before||!after||before===after||!$('#epcheck').checked||!targets.length)return toast('请核对角色名、集数和文件')
 const re=nameRegex(before),prevEn=p.en
 const matched=targets.some(t=>new RegExp(re.source,re.flags).test(t==='英文剧本'?prevEn:p.drafts?.[t]??prevEn))
 if(!matched)return toast('请核对角色名、集数和文件')
 const note='第 01 集 · '+targets.join('、')+' · '+before+' → '+after
 revision(note);p.drafts??={}
 for(const t of ['英文剧本','字幕','配音稿']){
  if(targets.includes(t)){
   const base=t==='英文剧本'?prevEn:p.drafts[t]??prevEn
   const nextText=base.replace(re,()=>after)
   p.drafts[t]=nextText
   if(t==='英文剧本')p.en=nextText
  }else if(targets.includes('英文剧本'))p.drafts[t]??=prevEn
 }
 if(targets.includes('英文剧本')&&p.dialogue)for(const d of p.dialogue)d.options=d.options.map(o=>o.replace(re,()=>after))
 if(targets.includes('字幕')){
  p.subRenamed=true
  if(p.inputs[14]?.srt){
   p.inputs[14].srt=p.inputs[14].srt.split('\n').map(l=>{
    const t=l.trim()
    return !t||/^\d+$/.test(t)||srtTimeRe.test(t)?l:l.replace(re,()=>after)
   }).join('\n')
  }
  syncDemoTrack(p)
 }
 return saveChange(note)}
 case 'reject':return reviewUI.reject()
 case 'submit':{
 if(!canEdit())return toast('请在本人审核节点修改')
 p.repairIndex=Number($('#line').value)
 const note='第 '+pad(p.episode)+' 集 · '+$('#line').selectedOptions[0].text+' · '+$('#reason').value+' '+dialog.querySelector('textarea').value
 p.fail=$('#fail')?.checked||false;revision(note);return saveChange(note)}
 case 'plan':return asText('场次清单',p.plan?.summary||'雨夜车站 · 车站重逢\n人物　Mia、Evan\n道具　黄铜怀表、雨伞')
 case 'visual':case 'mix':{
 const r=key==='mix'?{src:mixedPics[i],name:'已匹配原图'}:lookImages()[i]
 selectedImage=r.src;return picView(r.name,r.src)}
 case 'saveimg':return download(await fetchBlob(selectedImage),'资产图.'+(p.demo||p.mixed||selectedImage.endsWith('.png')?'png':'jpg'))
 case 'prompts':return asText('视频提示词',prompts.map((s,n)=>pad(n+1)+'　'+s).join('\n\n'))
 case 'shots':return asText('分镜脚本',p.inputs[10]?.text||prompts.map((t,j)=>pad(j+1)+'　'+titles[j]+'\n'+t).join('\n\n'))
 case 'grid':case 'clip':return reviewUI.segment(i,key==='clip')
 case 'playposter':{
  const cover=el||$('.movieCover'),v=cover.closest('.player').querySelector('video')
  cover.hidden=true
  try{await v.play()}catch(e){cover.hidden=false;if(e.name!=='AbortError')toast('无法播放，请检查媒体文件')}
  return}
 case 'play':case 'ep':{
 if(i>p.completed)return
 if(i){p.episode=i;dirty=true;all('.episodes button').forEach(t=>t.classList.toggle('chosen',t.dataset.a==='ep:'+i))}
 pop('第 '+pad(p.episode)+' 集　/　'+p.title,player()+(p.demo?'<p>分镜预演 · 各集共用第 01 集示例。</p>':''))
 if(p.node==='final'||p.node==='decide')dialog.insertAdjacentHTML('beforeend',btn('reject','退回此集片段'))
 dialog.querySelector('video').play().catch(()=>{});return}
 case 'copy':return asText('发行文案',release)
 case 'poster':return pop('英文海报','<span class="poster previewCover"></span><h2>Echoes at Midnight</h2>')
 case 'sound':return pop('音轨',`<audio controls src="${p.demo?resource('echo.m4a'):media(p.inputs[14].audio)}"></audio>`)
 case 'subtitles':return asText('英文字幕',await subtitleText(p))
 case 'pdf':if(!ready('final'))return
 return reviewUI.documentSample(i)
 case 'getpdf':return download(pdf(i),proofNames[i]+'-演示.pdf')
 default:return portalAction(key,value,el)
 }
}
async function upload(files){
 try{
 const input=Array.from(files)
 if(!input.length)return
 if(adding&&p?.refs.length)input.unshift(...await Promise.all(p.refs.map(f=>fileOf(f.key))))
 adding=false;toast('正在识别素材…')
 const q=await recognize(input);toast('');go('setup',q)
 }catch(e){toast(e.message)}
}
picker.onchange=()=>upload(picker.files)
document.addEventListener('dragover',e=>{e.preventDefault();$('#drop')?.classList.add('drag')})
document.addEventListener('dragleave',()=>$('#drop')?.classList.remove('drag'))
document.addEventListener('drop',e=>{e.preventDefault();$('#drop')?.classList.remove('drag');if(dialog.open)return;if(screen==='home'||screen==='setup'){adding=false;upload(e.dataTransfer.files)}})
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-a]')
 if(!el||el.disabled||el.getAttribute('aria-busy')==='true')return
 el.setAttribute('aria-busy','true')
 act(el.dataset.a,el).catch(err=>{
  if(err.name==='AbortError')return
  console.error(err);toast(err.message)
 }).finally(()=>el.removeAttribute('aria-busy'))
})
dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()}})
render()
db('projects','getAll').then(async rows=>{
 for(const q of rows){if(list.some(item=>item.id===q.id))continue;list.push(q);if(q.demo&&(q.subRenamed||q.en!==enDemo||q.subUrl))syncDemoTrack(q);if(q.status==='run'){await hydrate(q);processTask(q)}}
 if(['works','projects'].includes(screen))render()
 if(screen==='home')refreshRecent()
}).catch(()=>toast('浏览器存储不可用，请允许本地数据访问'))
