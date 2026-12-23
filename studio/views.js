const btn=(a,t,c='',disabled=false)=>`<button data-a="${a}" class="${c}" ${disabled?'disabled':''}>${t}</button>`
const icon=n=>`<img class="icon" src="${resource('art/'+n+'.svg')}" alt="">`
const img=(src,c='',alt='')=>`<img src="${esc(src)}" alt="${esc(alt)}" class="${c}">`
const heading=(t,sub='')=>`<h1>${esc(t)}</h1><p>${esc(sub)}</p>`
const checksHtml=()=>Object.entries(checks).filter(([k])=>pathFor(p).includes(k)).map(([k,v])=>`<label><input type="checkbox" name="stop" value="${k}" ${p.stops.includes(k)?'checked':''}>${v}</label>`).join('')
function navbar(){
 const active=screen==='studio'
 return `<nav>${btn('home','<span class="logo">'+img(art('614ae84a2b17601b'))+'</span>'+img(art('73a8830a73fc69ae'),'word','INKREEL'),'brand')}${active?`<strong>${esc(p.title)}</strong><div class="status">${p.completed} / ${p.total} 集　·　${stateLabel(p)}　 v${p.v}</div><div class="tools">${btn('detail','执行详情')}${btn('docs','项目文档')}</div>`:''}${btn('works',icon('6056b5cb2c901b18')+'我的作品','works')}<span class="avatar">M</span></nav>`
}
function homeView(){
 return `<main class="entry">${heading('把已有素材，变成英文仿真人短剧','上传原剧或剧本，可附参考图。AI 自动识别并沿用已有素材。')}
 <button data-a="upload" id="drop"><span class="collage"><i>${img(scene)}</i><i>${img(art('02e831effaaaeee2'))}</i><b>${icon('c5edbafc9f9b1067')}</b></span>
 <strong>点击上传，或将素材拖到这里</strong><small>支持视频、剧本和图片，可一次上传多集</small></button>
 ${btn('upload','上传素材','primary wide')}<small>视频、图片或 TXT、MD、SRT 剧本在本机处理，也可以直接体验下方示例。</small>
 <div class="examples">${['video','zh','en','mixed'].map(k=>btn('sample:'+k,types[k]+'示例')).join('')}</div></main>`
}
function setup(){
 if(p.mixed)return `<main class="entry">${heading('已识别《烬海龙誓》的已有素材','第 01 集　·　弃盟　 /　 原片、角色与场景已匹配')}${mixedGrid()}<p>原声、画面和设定直接沿用。当前只有第 1 集，其余 29 集为规划。</p><div class="actions">${btn('conflict','查看模拟冲突')+btn('start','沿用已匹配素材','primary')}</div></main>`
 const file=p.demo?p.kind==='zh'?'零点回声 · 全集剧本.txt':'Echoes at Midnight.txt':p.refs.map(f=>f.name).join('、')
 const rows=p.demo?[86,100,92,114,76,82,108,95,84,112,79,110].map((t,i)=>({name:'零点回声 第'+pad(i+1)+'集.mp4',t:time(t)})):p.refs
 return `<main class="entry setup">${heading('已识别'+types[p.kind],p.demo?'零点回声　 /　12 集　·　英文仿真人短剧　·　竖屏 9:16　·　每集 1 分钟':p.title+'　 /　首集构图预演　·　仅使用本项目素材')}
 <section class="source panel"><div class="between"><strong>${p.text&&p.kind!=='video'?esc(file):rows.length+' 份素材'}</strong><div>${p.text&&p.kind!=='video'?btn('original','预览原稿','link'):''}${!p.demo?btn('add','继续添加','link'):''}${btn('upload','更换文件','link')}</div></div>
 ${p.kind==='video'||p.kind==='images'?`<div class="filelist">${rows.map(f=>`<div>${icon('57f0e8945dbd5a19')}<span>${esc(f.name)}</span><small>${f.t||''}</small><em>${icon('e14e8238ef0a1c62')} ${p.demo?'示例':'已读取'}</em></div>`).join('')}</div>`:`<article>${esc(p.text.split('\n').slice(0,5).join('\n'))}</article>`}</section>
 <section class="stops panel"><strong>本人确认</strong>${checksHtml()}<small>首集完成后再决定是否继续</small></section>
 ${btn('start',p.demo?'开始制作第 1 集':'开始首集预演','wide primary')}
 <p class="path">${stageKeys(p).map(i=>stageName(p,i)).join('　→　')}</p>
 ${p.demo?'':`<small>${p.kind==='video'?'处理首个视频的前 60 秒。':''}首次运行将按需下载模型。输出为分镜预演，未连接正式仿真人生成服务。</small>`}</main>`
}
function rail(){
 const s=currentStage(p)
 return `<div class="rail"><ol>${stageKeys(p).map((i,j)=>`<li class="${i<s||p.node==='done'?'pass':i===s?'active':''}"><b>${i<s||p.node==='done'?icon('e69e6b545892daf8'):j+1}</b>${stageName(p,i)}</li>`).join('')}</ol></div>`
}
const mixedGrid=()=>`<div class="mixgrid">${mixedPics.map((src,i)=>btn('mix:'+i,img(src)+['沈砚 · 三视图','离鸦 · 三视图','断潮崖 · 场景','信件与道具'][i],'flat')).join('')}</div>`
const movie=(q=p)=>q.mixed?resource('episode.mp4'):q.demo?resource('echo.mp4'):previewSrc(q)
function player(q=p,cls=''){
 const v=`<video controls playsinline preload="metadata" class="${cls}" src="${esc(movie(q))}">${q.demo?'<track kind="subtitles" srclang="en" label="English" src="'+resource('en.vtt')+'" default>':''}</video>`
 if(!q.demo||!cls)return v
 return `<div class="player ${cls}">${v}${btn("playposter",icon("75e257b710a29cbd")+(cls==="first"?" 分镜预演　/　01:00":""),"movieCover")}</div>`
}
function episodes(q){
 return `<div class="episodes">${Array.from({length:q.total},(_,i)=>btn('ep:'+(i+1),pad(i+1),i+1===q.episode?'chosen':'',i>=q.completed)).join('')}</div>`
}
function worksView(){
 return `<main class="entry projects">${heading('我的作品','点击作品继续上次任务。进度与素材仅保存在当前浏览器。')}${list.length?list.slice().sort((a,b)=>b.updated-a.updated).map(q=>btn('resume:'+q.id,`<span><b>${esc(q.title)}</b><small>${types[q.kind]} · ${q.demo?'示例':q.mixed?'原片':'本机制作'} · v${q.v}</small></span><span>${q.completed} / ${q.total} 集<small>${q.status==='run'?q.demo?'当前步骤约剩 '+Math.max(1,Math.ceil((q.until-Date.now())/1000))+' 秒':'本机处理中':pendingTask(q)?'待处理 1 项':'制作人 M'}</small></span><em>${stateLabel(q)}</em>`,'project')).join(''):'<p>还没有作品，上传素材或选择示例即可开始。</p>'}${btn('home','返回创作首页','primary')}</main>`
}
const ready=k=>pathFor(p).includes(k)&&pathFor(p).indexOf(p.node==='repair'?p.returnTo:p.node)>=pathFor(p).indexOf(k)
const lookImages=()=>p.demo?[{name:'林夏 / Mia · 三视图',src:castPic},{name:'雨夜车站',src:scene},{name:'黄铜怀表',src:boards[2]}]:(p.inputs[8]?.images||[]).map(x=>({...x,src:media(x.key)}))
const gridImages=()=>p.demo?boards:(p.inputs[11]?.images||[]).map(x=>media(x.key))
const labelAt=i=>p.demo?titles[i]:p.shots?.[i]?.type||'镜头 '+pad(i+1)
function assets(){
 let a=[]
 const add=(key,name,category='文稿',pic='',sub='v'+p.v)=>a.unshift({key,name,category,pic,sub})
 if(p.mixed){
 mixedPics.forEach((pic,i)=>add('mix:'+i,['沈砚','离鸦','断潮崖','道具'][i],'画面',pic))
 add('original','中文剧本');add('play','第 01 集 · 原片','音视频',mixedPics[0]);return a
 }
 p.refs.forEach((r,i)=>add('ref:'+i,r.name,r.image?'画面':r.video?'音视频':'文稿',r.image?media(r.key):'','上传原件'))
 if(ready('speech')&&(p.demo||p.inputs[1]))add('transcript','对白转写稿')
 if(p.kind==='zh'||p.inputs[2]?.text||p.demo&&ready('parse'))add('original','中文剧本','文稿','','原稿')
 if(p.kind==='en')add('original','英文剧本','文稿','','原稿')
 if(ready('recheck')){add('revision','片段改写记录');add('revtext','中文修订稿')}
 if(ready('script')||(p.demo&&ready('translate')))add('compare','中英剧本对照')
 if(ready('look')||p.demo&&ready('cast'))add('plan','场次清单')
 if(ready('roles')){add('voice','角色与音色','音视频');lookImages().slice().reverse().forEach((r,i,a)=>add('visual:'+(a.length-1-i),r.name,'画面',r.src))}
 if(ready('grid')||p.demo&&ready('shots'))add('shots','分镜脚本')
 if(ready('board')||p.demo&&ready('grid'))add('grid:0',p.demo?'九宫格故事板':'分镜构图','画面',gridImages()[0])
 if(ready('decide')&&p.completed){if(p.demo)add('prompts','视频提示词','文稿','','6 组 · v'+p.v);add('sound','英文音轨','音视频');add('subtitles','英文字幕');add('play',p.demo?'首集预演':'本机预演','音视频',p.demo?boards[0]:gridImages()[0])}
 if(ready('promo'))add('poster','英文海报','画面',scene)
 if(ready('docs'))add('copy','发行文案')
 if(ready('final')){add('pdf:1','制作声明','文稿','','PDF · 演示版');add('pdf:0','版权认证书','文稿','','PDF · 未签发样本')}
 return a
}
const tile=a=>btn(a.key,(a.pic?img(a.pic,'thumb'):'<i>'+icon('c97627057eb58a25')+'</i>')+`<span>${esc(a.name)}<small>${esc(a.sub)}</small></span>`+icon('a5de9cdc5b41e2f8'),'tile')
function shelf(){
 const a=assets()
 return `<section class="shelf"><div class="between"><strong>已生成资产　<small>${a.length} 项</small></strong>${btn('library:全部','筛选与查看全部')}</div><div class="strip">${a.map(tile).join('')}</div></section>`
}
const meter=()=>`<div class="meter"><span class="between"><span class="job">${esc(runningJobs.get(p.id)||tasks[p.node][2])}</span><em class="pct"></em></span><progress max="100" value="1"></progress></div>`
const proofNames=['版权认证书','制作声明']
function papers(){
 return `<div class="papers">${proofNames.map((t,i)=>`<div><div class="paper"><div class="between">INKREEL <small>PDF</small></div><h2>${t}</h2><small>零点回声 / Echoes at Midnight</small>${(i?['制作过程','资产与版本记录']:['作品与权利人信息','授权来源与范围']).map((v,j)=>`<section>${v}${[0,1,2].map(k=>`<i style="--n:${3*j+k}"></i>`).join('')}</section>`).join('')}<small>演示样本　/　未签发</small></div><div class="between">${i?'正在写入制作记录':'正在整理授权信息'}<em class="paperpct"></em></div><progress max="100" value="1"></progress></div>`).join('')}</div>${btn('copy','查看已生成的发行文案','link')}`
}
function portraits(){
 return `<div class="between portraitLabel"><span>第 01 集　/　${p.demo?'01:00':'分镜预演'}</span><em id="counter"></em></div><div class="portraits">${boards.map((b,i)=>`<div><div class="portrait" style="--pic:${p.demo?'url('+b+')':'none'};--pos:${[50,12,50,50,50,50][i]}% ${[50,100,50,50,50,50][i]}%"><b>${pad(i+1)}</b><span></span><progress max="100"></progress></div><h3>${labelAt(i)}</h3><small>${p.demo?pad(i*10)+' – '+(i+1)*10+' 秒':'镜头 '+pad(i+1)}</small></div>`).join('')}</div><small>画面为分镜参考，视频将在分镜确认后生成。</small>`
}
function boardGrid(){
 return `<div class="gridcards">${gridImages().map((src,i)=>btn('grid:'+i,img(src)+`<span class="between">${pad(i+1)}　${labelAt(i)}<small>${p.demo?'10 秒':'构图'}</small></span>`,'flat')).join('')}</div>`
}
const intro='停了七年的怀表在雨夜重新走动。林夏在车站遇到了失踪的周远，对他来说，七年只过去了一瞬。'
const release='Echoes at Midnight\n零点回声　/　悬疑 · 爱情 · 时间旅行\n\n'+intro+'\n\nA watch that stopped seven years ago starts ticking again. At a rain-soaked station, Mia meets Evan, who vanished on the last train. For him, only a moment has passed.'
function accept(done){
 return `<div class="accept">${player(p,'tall')}<section><div class="between"><h1>${done?'整剧已验收':'整剧验收'}</h1><i>${done?'制作人 M　·　v'+p.v:'待本人验收'}</i></div>
 <div class="meta">${btn('poster','<span class="poster"></span>','flat')}${btn('copy','<h2>Echoes at Midnight</h2><i>零点回声　/　悬疑 · 爱情 · 时间旅行</i><p>'+intro+'</p>','flat')}</div>
 <div class="between"><strong>选集预览</strong><small>12 集　·　英语配音　/　英文字幕　/　9:16</small></div>
 ${episodes(p)}<div class="between"><strong>资产与文件</strong><small>PDF 为演示样本，未正式签发</small></div>
 <div class="filebuttons">${btn('visual:0','人物三视图')+btn('visual:1','场景图')+btn('pdf:0',proofNames[0])+btn('pdf:1',proofNames[1])}</div>
 <small>${done?'已记录本次模拟验收。':'本次验收将记录制作人和版本。'}各集共用首集预演素材，下载包仅含一份视频。</small>
 <div class="actions">${done?btn('home','返回首页')+btn('zip','重新下载交付包','primary'):btn('reject','退回片段')+btn('approve','本人验收并下载','primary')}</div></section></div>`
}
function content(){
 const k=p.node,t=tasks[k],running=p.status==='run'
 if(p.status==='error'||p.status==='issue')return `<div class="exception">${heading(p.status==='issue'?'自修一次仍未通过':'当前步骤已暂停',p.error||'仅暂停此片段。其余已完成的内容均已保留。')}<div class="actions">${btn('works','稍后处理')+btn(p.error?'retry':'reject',p.error?'重试当前步骤':'重新指定修改范围','primary')}</div></div>`
 if(k==='final'||k==='done')return accept(k==='done')
 let title=t[1],sub=t[3],body='',foot=running?meter():''
 if(!p.demo&&!p.mixed){
 if(['grid','board','shots','join'].includes(k))sub='使用本项目素材制作六个镜头的构图预演，时长按对白自动调整。'
 if(k==='grid')title='正在绘制分镜构图'
 if(k==='decide'){title='首集构图预演已生成';sub='本机未接入正式成片生成服务。可以下载预演和制作资料。'}
 if(k==='recheck')sub='已完成显式标记复查，授权情况仍需另行核实。'
 if(k==='speech')sub='识别首个视频前 60 秒的中文对白和时间码。'
 if(k==='look')sub='根据剧本和现有参考图制作本机构图草图。'
 if(k==='roles')title='请确认视觉设定与试读'
 }
 const block=html=>`<div class="panel centerPanel">${html}</div>`
 const lines=(text)=>`<article>${esc(text.slice(0,470))}</article>`
 switch(k){
 case 'speech': body=block('<h3>第 01 集　·　原声音轨</h3><div class="wave">'+Array.from({length:98},(_,i)=>`<i style="height:${(Math.abs(Math.sin(i*89)*Math.cos(i*.12))*86+11)}%"></i>`).join('')+'</div><div class="between"><small>00:00</small><small>'+(p.demo?'01:26':'01:00')+'</small></div>');break
 case 'parse':case 'translate':body=block(lines(k==='parse'?p.inputs[1]?.text||p.text:p.en||sourceRows(p).join('\n')));break
 case 'audit':case 'qa':case 'recheck':case 'rewrite':{
 let labels=k==='qa'?['画面清晰度与音画同步','英文字幕与对白','跨集剧情连续性']:k==='rewrite'?['定位问题段落','修订对白与情节','自动复审']:['情节完整性','改编风险','内容合规']
 body=block('<h3>'+t[2]+'</h3>'+labels.map((v,i)=>`<div class="between row">${v}<em>${k==='recheck'||i===0?'已通过':i===1?'检查中':'待检查'}</em></div>`).join(''));break}
 case 'script':{
 const en=partsOf(p.en),start=p.demo?2:0
 body=btn('compare',`<div class="compare"><div><h3>中文原稿</h3>${lines(partsOf(p.inputs[2]?.text||p.text).slice(start,start+2).join('\n\n'))}</div><div><h3>英文改编稿</h3>${lines(en.slice(start,start+2).join('\n\n'))}</div></div><small>第 01 集　 /　 展开对照与试听</small>`,'panel pair');break}
 case 'cast':body=block(p.demo?'<h3>车站重逢</h3><div class="row">出场人物　　 Mia、Evan</div><div class="row">场景　　　　 雨夜车站</div><div class="row">关键道具　　 黄铜怀表</div>':lines(p.en||'正在匹配已有画面与场景线索。'));break
 case 'look':case 'roles':{
 const pic=lookImages()[0],ref=references(p)[0]
 body=pic?`<div class="visual">${btn('visual:0',img(pic.src),'flat')}<div><h2>${esc(pic.name)}</h2><p>${p.demo?'正面　 /　 侧面　 /　 背面':'本机概念构图'}</p>${btn('voice','试听与选版')}${lookImages()[1]?btn('visual:1','查看场景'):''}</div></div>`:block((ref?img(media(ref.key),'refpic'):'')+lines(p.plan?.summary||'正在生成视觉设定'));break}
 case 'shots':body=portraits();foot='';break
 case 'grid':body=p.demo?`<div class="visual">${btn('grid:2',img(boards[2]),'flat')}<div><small>03 / 06　　·　10 秒</small><h2>秒针重启</h2><em>视频提示词</em><p>${prompts[2]}</p></div></div>`:block(lines(p.inputs[10]?.text||''));break
 case 'board':body=boardGrid();break
 case 'join':body=`<div class="filmstrip">${gridImages().map((b,j)=>btn('grid:'+j,img(b)+pad(j+1),'flat')).join('')}</div>`;break
 case 'decide':
 body=player(p,'first')+`<small>${p.demo?'第 '+p.completed+' 集 · 分镜预演（各集共用首集示例）。取消后可从「我的作品」继续。':'本机生成 · '+time(p.seconds)+' · 仅含本项目素材'}</small>`
 foot=`<div class="actions">${p.demo?btn('cancel','取消')+btn('next','制作第 '+(p.completed+1)+' 集')+btn('bulk','制作全部','primary'):btn('reject','退回修改')+btn('zip','下载预演包','primary')}</div>`;break
 case 'batch':case 'subs':title='第 '+(p.completed+1)+' 集 · '+(k==='subs'?'添加并校验字幕':'视频生成中');body=block('<div class="between"><h3>已完成 '+p.completed+' / 12 集</h3><em>沿用已确认资产</em></div>'+episodes(p));break
 case 'promo': body=`<div class="visual promo"><span class="poster"></span><div><h2>Echoes at Midnight</h2><p>${intro}</p><i>悬疑　/　爱情　/　时间旅行</i></div></div>`;break
 case 'docs':body=papers();foot='';break
 case 'mixed':body=`<div class="visual">${player(p,'first')}<div><h3>第 01 集　弃盟</h3>${episodes(p)}${btn('zip','下载已有资料','primary')}</div></div>`;break
 case 'repair':body=block(lines(p.change));break
 }
 if(checks[k]&&!running)foot=`<div class="actions">${btn('reject','退回修改')+btn('pass',k==='board'?'通过并制作首集':'通过并继续','primary')}</div>`
 return heading(title,sub)+body+foot
}
function render(){
 app.innerHTML=navbar()+(screen==='home'?homeView():screen==='setup'?setup():screen==='works'?worksView():rail()+`<main class="studio"><section class="stageBody" data-node="${p.node}">${content()}</section>${shelf()}</main>`)
 tick()
}
function tick(){
 if(screen!=='studio'||p.status!=='run'||dialog.open)return
 const pc=progress(p)
 if($('.meter')){
 $('.meter progress').value=pc;$('.pct').textContent=pc+'%'
 $('.job').textContent=runningJobs.get(p.id)||tasks[p.node][2]+'中'
 }
 if($('#counter')){
 const n=Math.min(5,Math.floor(pc/16.67))
 $('#counter').textContent='已完成 '+n+' / 6 段'
 all('.portrait').forEach((el,i)=>{
 el.className='portrait '+(i<n?'complete':i<n+2?'making':'queued')
 el.querySelector('span').textContent=i<n?'脚本已完成':i<n+2?'编写中':'等待编写'
 el.querySelector('progress').value=Math.min(100,Math.max(0,pc*6-i*100+(i>n?114:0)))
 })
 }
 all('.paperpct').forEach((el,i)=>{
 const v=Math.round(100*Math.pow(pc/100,i?1.39:.62))
 el.textContent=v+'%';el.parentElement.nextElementSibling.value=v
 el.closest('.papers>div').style.setProperty('--paper',v)
 })
}
setInterval(tick,160)
