const btn=(a,t,c='',disabled=false)=>`<button data-a="${a}" class="${c}" ${disabled?'disabled':''}>${t}</button>`
const icon=n=>`<img class="icon" src="${resource('art/'+n+'.svg')}" alt="">`
const img=(src,c='',alt='')=>`<img src="${esc(src)}" alt="${esc(alt)}" class="${c}">`
const heading=(t,sub='')=>`<h1>${esc(t)}</h1><p>${esc(sub)}</p>`
const checksHtml=()=>Object.entries(checks).filter(([k])=>pathFor(p).includes(k)).map(([k,v])=>`<label><input type="checkbox" name="stop" value="${k}" ${p.stops.includes(k)?'checked':''}>${v}</label>`).join('')
const mixedGrid=()=>`<div class="mixgrid">${mixedPics.map((src,i)=>btn('mix:'+i,img(src)+['沈砚 · 三视图','离鸦 · 三视图','断潮崖 · 场景','信件与道具'][i],'flat')).join('')}</div>`
const movie=(q=p)=>q.mixed?resource('episode.mp4'):q.demo?resource('echo.mp4'):previewSrc(q)
function player(q=p,cls=''){
 const v=`<video controls playsinline preload="metadata" class="${cls}" src="${esc(movie(q))}">${q.demo?'<track kind="subtitles" srclang="en" label="English" src="'+esc(q.subUrl||resource('en.vtt'))+'" default>':''}</video>`
 if(!q.demo||!cls)return v
 return `<div class="player ${cls}">${v}${btn("playposter",icon("75e257b710a29cbd")+(cls==="first"?" 分镜预演　/　01:00":""),"movieCover")}</div>`
}
function episodes(q){
 return `<div class="episodes">${Array.from({length:q.total},(_,i)=>btn('ep:'+(i+1),pad(i+1),i+1===q.episode?'chosen':'',i>=q.completed)).join('')}</div>`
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
 if(p.kind==='zh'||p.kind==='idea'||p.inputs[2]?.text||p.demo&&ready('parse'))add('original','中文剧本','文稿','','原稿')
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
const meter=()=>`<div class="meter"><span class="between"><span class="job">${esc(runningJobs.get(p.id)||tasks[p.node][2])}</span><em class="pct"></em></span><progress max="100" value="1"></progress></div>`
const proofNames=['版权认证书','制作声明']
const intro='停了七年的怀表在雨夜重新走动。林夏在车站遇到了失踪的周远，对他来说，七年只过去了一瞬。'
const release='Echoes at Midnight\n零点回声　/　悬疑 · 爱情 · 时间旅行\n\n'+intro+'\n\nA watch that stopped seven years ago starts ticking again. At a rain-soaked station, Mia meets Evan, who vanished on the last train. For him, only a moment has passed.'
function render(){
 dirty=false
 app.innerHTML=['studio','setup'].includes(screen)?workspaceUI.render():portalView()
 tick()
}
function tick(){
 if(screen!=='studio'||p.status!=='run'||dialog.open)return
 const pc=progress(p)
 if($('.meter')){
 $('.meter progress').value=pc;$('.pct').textContent=pc+'%'
 $('.job').textContent=runningJobs.get(p.id)||tasks[p.node][2]+'中'
 }
}
setInterval(tick,160)
