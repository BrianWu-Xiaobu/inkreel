const asText=(title,s)=>pop(title,`<article>${esc(s)}</article>`)
const picView=(title,src)=>pop(title,img(src,'large')+btn('saveimg','下载图片'))
const sourceText=q=>q.inputs[2]?.text||q.text
const scriptLines=q=>q.en.split('\n')
const speak=(s,rate=1)=>{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s.replace(/^[^:]{1,30}: /,''));u.lang='en-US';u.rate=rate;speechSynthesis.speak(u)}
const loud=()=>scriptLines(p).findIndex(t=>/[:：]/.test(t))
const sText=s=>`<article>${esc(s)}</article>`
function compare(){
 const zh=sourceText(p).split('\n')
 pop('中英剧本对照　·　v'+p.v,`<section class="parallel"><div><strong>中文原剧本</strong><strong>英文改编稿</strong></div>${scriptLines(p).map((l,i)=>`<div><article>${esc(zh[i])}</article>${btn('line:'+i,esc(l),'flat')}</div>`).join('')}</section>${btn('rename','修改角色名')}`)
}
function drawer(){
 pop('项目文档',stageKeys(p).map(i=>`<details ${i===currentStage(p)?'open':''}><summary>${stageName(p,i)}</summary>${assets().filter(a=>groupOf(a.key)===i).map(tile).join('')||'<small>暂无文件</small>'}</details>`).join('')+btn('library:全部','查看全部文件')+btn('detail','版本与操作记录'),'drawer')
}
function groupOf(key){
 const k=key.split(':')[0]
 return ['pdf','poster','copy'].includes(k)?5:['subtitles','play','sound'].includes(k)?4:['grid','shots','prompts'].includes(k)?3:['plan','voice','mix','visual'].includes(k)?2:k==='transcript'||k==='original'&&p.kind==='video'?0:k==='ref'?stageKeys(p)[0]:p.kind==='en'||p.mixed?2:1
}
function detail(){
 const t=tasks[p.node]
 pop('执行详情',`<h3>${t[2]} Skill　/　${stageName(p,currentStage(p))} Agent</h3><p>${t[3]}</p><small>${p.demo?'演示流程 · 预设执行与审核结果，不代表正式授权。':'浏览器本机处理，检查仅覆盖显式标记与文件解码。'}</small><h3>版本与操作记录</h3>${p.versions.map((v,i)=>btn('version:'+i,'查看 v'+v.v)).join('')}${p.history.map(h=>`<section class="row"><b>${esc(h.title)}　·　v${h.v}</b><small>${esc(h.info)}</small><small>${h.who}　 ${h.time}</small></section>`).join('')}`,'drawer')
}
let options=[],rowId=0,selectedImage
function dialogueBox(i){
 rowId=i
 const line=scriptLines(p)[i]||''
 options=unique([line,...(p.dialogue?.[i]?.options||[]),...(p.demo?({
 2:['MIA: How is this watch ticking again?','MIA: Why did it start ticking again?'],
 3:['EVAN: It stopped seven years ago.','EVAN: It’s been silent for seven years.']
 }[i]||[]):[]),register(line,true),register(line,false)])
 pop('对白试听与选版',options.map((s,j)=>`<div class="row">${sText(s)}${btn('listen:'+j,'试听')} ${btn('choose:'+j,j?'采用此版':'保留此版')}</div>`).join('')+`<textarea placeholder="输入其他版本"></textarea>${btn('listen:custom','试听修改')} ${btn('choose:custom','采用修改')}`)
}
const option=i=>i==='custom'?$('textarea').value.trim():options[i]
function revision(description){
 p.versions.push({en:p.en,v:p.v,note:description});p.v++;log(p,'更新工作稿',description,'制作人 M')
}
function reject(){
 const key=p.node==='repair'?p.returnTo:p.node
 pop('指定修改范围',`<p>仅返修选中内容，已通过的其他片段保持原版。</p>
 <div class="form">${key==='script'?`<label>英文对白<select id="line">${scriptLines(p).map((s,i)=>`<option value="${i}">${esc(s)}</option>`).join('')}</select></label>${btn('editline','选句与试听')}${btn('rename','查看改名影响')}`:`<label>第 ${pad(p.episode)} 集<select id="line">${(key==='roles'?['角色形象','场景设定','音色']:titles.map((t,j)=>'镜头 '+pad(j+1)+(p.demo?'　'+t:''))).map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select></label>`}
 <label>问题说明<select id="reason"><option>对白语气不自然</option><option>角色形象不一致</option><option>镜头衔接不连贯</option><option>口型与声音不同步</option></select></label>
 <textarea placeholder="补充修改要求（可选）"></textarea>${p.demo?'<label><input id="fail" type="checkbox">模拟自动返修一次仍失败</label>':''}
 <small>意见会写入记录。示例模拟局部返修，预置画面和音频不会重新生成。</small>${btn('submit','提交局部修改','primary')}</div>`)
}
async function saveChange(note){
 if(['script','roles','board','decide','final','repair'].includes(p.node)){
 if(p.node!=='repair')p.returnTo=p.node
 p.change=note;dismiss(false);await enter(p,'repair')
 }else{await save(p);dismiss();toast('已更新工作稿')}
}
function pdfBody(i){
 return [proofNames[i],p.title+'　/　Echoes at Midnight','制作人 M　·　v'+p.v,i?'制作记录：英文剧本、角色设定、分镜、分集预演与字幕。':'授权主体与授权范围未核验。此文件不构成版权证明。','演示样本 · 未正式签发']
}
function pdf(i){
 const cv=canvasOf(1240,1754),ctx=cv.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,1240,1754);ctx.fillStyle='#222640'
 pdfBody(i).forEach((s,j)=>{ctx.font=(j?32:56)+'px sans-serif';ctx.fillText(s,100,200+j*160,1040)})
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
 put('英文字幕.vtt','en.vtt');put('英语音轨.m4a','echo.m4a');put('人物三视图.png',castPic);put('场景图.png',scene)
 const cover=await createImageBitmap(await fetchBlob(scene)),cv=canvasOf(724,1086)
 cv.getContext('2d').drawImage(cover,1810,95,355,533,0,0,724,1086);cover.close()
 z.file('封面.jpg',await jpegOf(cv))
 boards.forEach((src,i)=>put('故事板/'+pad(i+1)+'.png',src))
 proofNames.forEach((t,i)=>z.file(t+'-未签发示例.pdf',pdf(i)))
 }else if(q.mixed)mixedPics.forEach((s,i)=>put(['沈砚','离鸦','断潮崖','信件与道具'][i]+'.png',s))
 else{
 if(q.inputs[14].audio)put('音轨.wav',media(q.inputs[14].audio))
 z.file('英文字幕.srt',q.inputs[14].srt||'');z.file('分镜脚本.txt',q.inputs[10].text)
 for(let i of [8,11])q.inputs[i].images.forEach((r,j)=>put('图像/'+i+'-'+j+'.jpg',media(r.key)))
 }
 download(await z.generateAsync({type:'blob'}),q.title+'-第01集'+(q.mixed?'原素材':'预演资料')+'.zip');toast('已生成下载包')
}
async function act(a){
 const [key,value]=a.split(':'),i=Number(value)
 switch(key){
 case 'home':return go('home')
 case 'works':return go('works')
 case 'upload':case 'add':adding=key==='add';picker.value='';return picker.click()
 case 'sample':return go('setup',fresh(value))
 case 'resume':{const q=list.find(k=>k.id===value);await hydrate(q);go('studio',q);return processTask(q)}
 case 'conflict':return pop('素材冲突示例','<p>两张沈砚设定图的服装不同。自动沿用已匹配的原版，保留另一张参考图，不覆盖原件。</p>'+btn('close','沿用原版'))
 case 'start':{
 const q=p;q.stops=all('[name=stop]:checked').map(t=>t.value)
 if(q.node)return
 log(q,'开始制作',types[q.kind]+' · 本人确认 '+(q.stops.map(k=>checks[k]).join('、')||'无中间必审项'),'制作人 M')
 screen='studio';await enter(q,pathFor(q)[0]);window.scrollTo(0,0);return}
 case 'pass':if(p.status!=='wait'||!checks[p.node])return
 log(p,'本人通过',checks[p.node],'制作人 M');return enter(p,next(p))
 case 'cancel':log(p,'暂停后续制作','保留已完成剧集','制作人 M');await save(p);return go('works')
 case 'next':case 'bulk':if(p.node!=='decide'||!p.demo||p.completed>=p.total)return
 p.bulk=key==='bulk';log(p,p.bulk?'制作全部':'制作第 '+(p.completed+1)+' 集','','制作人 M');return enter(p,'batch')
 case 'approve':if(p.node!=='final'||p.status!=='wait'||p.completed!==p.total||!p.demo)return
 log(p,'本人验收','12 集演示流程 · 仅首集预演文件','制作人 M');await enter(p,'done');return archive(p)
 case 'zip':return archive(p)
 case 'retry':return enter(p,p.node)
 case 'docs':return drawer()
 case 'detail':return detail()
 case 'version':return asText('历史工作稿 v'+p.versions[i].v,p.versions[i].en+'\n\n'+p.versions[i].note)
 case 'close':return dismiss()
 case 'library':return pop('全部资产',`<div class="filters">${['全部','文稿','画面','音视频'].map(k=>btn('library:'+k,k,k===value?'chosen':'')).join('')}</div><div class="library">${assets().filter(f=>value==='全部'||f.category===value).map(tile).join('')}</div>`)
 case 'ref':{const f=p.refs[i],url=media(f.key)
 return pop(f.name,f.image?img(url,'large'):f.video?`<video controls src="${url}"></video>`:sText(await (await fileOf(f.key)).text()))}
 case 'original':return asText(types[p.kind]==='英文剧本'?'英文原稿':'中文原稿',p.mixed?dragonScript:sourceText(p))
 case 'revtext':case 'revision':return asText('中文修订稿',p.inputs[4]?.text||'移除无关品牌露出，保留怀表线索。\n\n'+zhDemo)
 case 'transcript':return asText('对白转写稿',p.inputs[1]?.text||zhDemo)
 case 'compare':return compare()
 case 'voice':case 'line':if(!p.en)return asText('角色与音色','本段无英文对白，保留画面中的环境声。')
 return dialogueBox(key==='line'?i:Math.max(0,loud()))
 case 'editline':return dialogueBox(+$('#line').value)
 case 'listen':return speak(option(value)||'',value==='custom'?1:1-i*.07)
 case 'choose':{
 const v=option(value),rows=scriptLines(p)
 if(!v)return toast('请输入对白')
 if(v===rows[rowId])return dismiss()
 if(!['script','roles','board','decide','final','repair'].includes(p.node))return toast('请在本人审核节点选版')
 const note='第 '+(rowId+1)+' 行改为 '+v
 revision(note);rows[rowId]=v;p.en=rows.join('\n');return saveChange(note)}
 case 'rename':return pop('改名影响范围',`<div class="form"><label>原名<input id="before" value="${p.demo?'Mia':''}"></label><label>新名字<input id="after"></label><p>以下文件引用了角色名。修改仅写入工作稿，预置视频不会重录。</p><label><input checked type="checkbox" id="epcheck">第 01 集</label>${['英文剧本','字幕','配音稿'].map(k=>`<label><input type="checkbox" name="targets" checked value="${k}">${k}</label>`).join('')}${btn('renameGo','确认影响范围','primary')}</div>`)
 case 'renameGo':{
 const before=$('#before').value.trim(),after=$('#after').value.trim(),targets=all('[name=targets]:checked').map(n=>n.value)
 if(!before||!after||!$('#epcheck').checked||!targets.length||!p.en.toLowerCase().includes(before.toLowerCase()))return toast('请核对角色名、集数和文件')
 const note='第 01 集 · '+targets.join('、')+' · '+before+' → '+after
 revision(note);const changed=p.en.replaceAll(new RegExp(Array.from(before).map(c=>'\\u{'+c.codePointAt(0).toString(16)+'}').join(''),'giu'),()=>after)
 p.drafts??={};for(const t of targets)p.drafts[t]=changed
 if(targets.includes('英文剧本'))p.en=changed
 return saveChange(note)}
 case 'reject':return reject()
 case 'submit':{
 const note='第 '+pad(p.episode)+' 集 · '+$('#line').selectedOptions[0].text+' · '+$('#reason').value+' '+$('textarea').value
 p.fail=$('#fail')?.checked||false;revision(note);return saveChange(note)}
 case 'plan':return asText('场次清单',p.plan?.summary||'雨夜车站 · 车站重逢\n人物　Mia、Evan\n道具　黄铜怀表、雨伞')
 case 'visual':case 'mix':{
 const r=key==='mix'?{src:mixedPics[i],name:'已匹配原图'}:lookImages()[i]
 selectedImage=r.src;return picView(r.name,r.src)}
 case 'saveimg':return download(await fetchBlob(selectedImage),'资产图.'+(p.demo||p.mixed||selectedImage.endsWith('.png')?'png':'jpg'))
 case 'prompts':return asText('视频提示词',prompts.map((s,n)=>pad(n+1)+'　'+s).join('\n\n'))
 case 'shots':return asText('分镜脚本',p.inputs[10]?.text||prompts.map((t,j)=>pad(j+1)+'　'+titles[j]+'\n'+t).join('\n\n'))
 case 'grid':return pop('镜头 '+pad(i+1)+'　·　'+labelAt(i),img(gridImages()[i],'large')+'<p>'+esc(p.demo?prompts[i]:p.shots[i].description)+'</p><div class="filters">'+gridImages().map((s,j)=>btn('grid:'+j,pad(j+1),i===j?'chosen':'')).join('')+'</div>')
 case 'playposter':{const v=$('.player video');$('.movieCover').remove();return v.play()}
 case 'play':case 'ep':{
 if(i>p.completed)return
 if(i){p.episode=i;all('.episodes button').forEach(t=>t.classList.toggle('chosen',+t.textContent===i))}
 pop('第 '+pad(p.episode)+' 集　/　'+p.title,player()+(p.demo?'<p>分镜预演 · 各集共用第 01 集示例。</p>':''))
 if(p.node==='final')dialog.insertAdjacentHTML('beforeend',btn('reject','退回此集片段'))
 dialog.querySelector('video').play().catch(()=>{});return}
 case 'copy':return asText('发行文案',release)
 case 'poster':return pop('英文海报','<span class="poster previewCover"></span><h2>Echoes at Midnight</h2>')
 case 'sound':return pop('音轨',`<audio controls src="${p.demo?resource('echo.m4a'):media(p.inputs[14].audio)}"></audio>`)
 case 'subtitles':return asText('英文字幕',p.demo?await (await fetch(resource('en.vtt'))).text():p.inputs[14].srt)
 case 'pdf':if(!ready('final'))return
 return pop(proofNames[i],sText(pdfBody(i).join('\n\n'))+btn('getpdf:'+i,'下载演示 PDF','primary'))
 case 'getpdf':return download(pdf(i),proofNames[i]+'-演示.pdf')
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
document.addEventListener('drop',e=>{e.preventDefault();if(screen==='home'||screen==='setup'){adding=false;upload(e.dataTransfer.files)}})
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-a]')
 if(el&&!el.disabled)act(el.dataset.a).catch(err=>{console.error(err);toast(err.message)})
})
dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()}})
render()
db('projects','getAll').then(async rows=>{
 for(const q of rows){list.push(q);if(q.status==='run'){await hydrate(q);processTask(q)}}
 if(screen==='works')render()
}).catch(()=>toast('浏览器存储不可用，请允许本地数据访问'))
