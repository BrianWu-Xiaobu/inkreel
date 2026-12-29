// Portal chrome and creation modes share the same project and media store as the studio.
const portalIcons={
 "PanelLeftClose": "4028537f83da5ca7",
 "House": "63b53185d9f1e883",
 "Clapperboard": "d1565e32bc24bfad",
 "FileVideoCamera": "58427e6f0f4c5921",
 "ShieldCheck": "1b02ac5807b0155a",
 "Languages": "f8273e76f58d49fd",
 "ListTree": "2a25e75e34897493",
 "Images": "199ef5133ad7801f",
 "GalleryVerticalEnd": "f43dc603bcfa9b82",
 "FolderOpen": "8efca6a4e5d5702e",
 "History": "66aba21eff5c8a69",
 "ListChecks": "aeb79aa62c2b741d",
 "CircleHelp": "1eac43f16a42264a",
 "ChevronDown": "d84a969b238de5f4",
 "Overview": "7093fe41441333d7",
 "Coins": "209ffdff8170e7da",
 "Crown": "234a62dbec5f492a",
 "Bell": "bcce0471a1fa8b17",
 "Sparkles": "cde6d45961c4adcb",
 "FileText": "9b4a202e6f00b1fc",
 "Video": "eab95d2e01fe90d6",
 "Globe2": "cc37388632890552",
 "UserRound": "df92deb8922a3d24",
 "Frame": "6eada87604a119f5",
 "ChevronDown1": "a13b140ad6617380",
 "Play": "6b22370fcd8e5b37",
 "ArrowUpRight": "89319e282fc66b87",
 "ShieldCheck1": "269a35832fab4084",
 "Users": "4107afac2f404585",
 "MapPin": "007b663fc4a0e5a6",
 "Package": "e472faf74d606473",
 "ChevronLeft": "2888cefe6d79a089",
 "ChevronRight": "d5d4e2a5fa9fd265",
 "Play1": "22ae8320bbb36460"
}
const portalIcon=name=>icon(portalIcons[name])
const toolCatalog=[
 ['剧本反推','从视频提取分场剧本和对白','FileVideoCamera'],
 ['剧本审核','定位剧情漏洞与改编风险','ShieldCheck'],
 ['剧本翻译','将中文剧本改编为英文对白','Languages'],
 ['剧本拆解','提取角色、场景与道具清单','ListTree'],
 ['资产生成','生成角色三视图或场景设定图','Images'],
 ['剧壳制作','生成英文剧名、简介和封面','GalleryVerticalEnd']
]
const officialClips=[
 ['The Last Train','末班车进站前，她听见身后的脚步。',scene,617.28,142.45,-104.32,-14.39,0,36],
 ['A Broken Oath','她摘下王冠，当众撕毁了盟约。',art('ef90508383e25221'),161.29,198.41,-24.68,-15.28,0,48],
 ['The Stranger','伞下的陌生人，叫出了她的旧名。',boards[3],793.65,307.69,-346.83,-206.15,28,32],
 ['The Black Tower','熄灭十年的灯塔，今夜再次亮起。',art('e3bd709dd4bf44cc'),314.47,122.4,-2.2,-2.94,0,26],
 ['Frozen in Time','怀表停在了父亲失踪的那一分钟。',boards[1],793.65,307.69,-633.33,-206.15,15,45]
]
const cropArt=(src,w,h,x,y)=>`<img alt="" src="${esc(src)}" style="width:${w}%;height:${h}%;left:${x}%;top:${y}%">`
const miaImage=art('ac3a1a80d1e841a1')
const avatarView=()=>`<span class="ink-avatar">${cropArt(miaImage,688.4,384.22,-526.25,-8.42)}</span>`
const navItem=(action,ic,label,active=action===screen,badge=false)=>`<button title="${label}" data-a="${action}" class="ink-item${active?' selected':''}" ${active?'aria-current="page"':''}>${portalIcon(ic)}<span>${label}</span>${badge?'<b class="ink-dot"></b>':''}</button>`
let toolIndex=0,creationMode='script',pasteMode=false
const draftsHome={idea:'',script:''}
function portalView(){
 const badges=list.some(pendingTask),avatar=avatarView()
 const account=esc(personalUI.name())
 const content=screen==='home'?homeView():['tool','records'].includes(screen)?toolUI.render():personalUI.render()
 return `<div class="ink-shell">
 <button data-a="togglemenu" class="ink-dimmer" aria-label="关闭导航"></button>
 <aside class="ink-side">
  <div class="ink-brand">
   <button class="flat" data-a="home" title="INKREEL 首页"><span>${cropArt(art('614ae84a2b17601b'),250,180.95,-75,-40.14)}</span>${img(art('0a7865752d24aba5'),'ink-word','INKREEL')}</button>
   <button class="flat" data-a="togglemenu" title="展开或收起导航">${portalIcon('PanelLeftClose')}</button>
  </div>
  <div class="ink-nav">
   ${navItem('home','House','首页')}${navItem('projects','Clapperboard','漫剧制作')}
   <h3>创作工具</h3>
   ${toolCatalog.map(([name,,ic],i)=>navItem('openTool:'+i,ic,name,screen==='tool'&&toolIndex===i)).join('')}
   <h3>我的空间</h3>
   ${navItem('works','FolderOpen','我的作品')}${navItem('records','History','工具记录')}${navItem('personal-task','ListChecks','任务中心',false,badges)}
  </div>
  <div class="ink-bottom">
   ${navItem('overview','Overview','流程总览  ↗')}${navItem('help','CircleHelp','帮助中心')}
   <button class="ink-profile" title="${account}" data-a="personal-account">${avatar}<span>${account}</span>${portalIcon('ChevronDown')}</button>
  </div>
 </aside>
 <div class="ink-main">
  <div class="ink-head">
   <button data-a="togglemenu" class="ink-mobile-nav flat" aria-label="展开导航">${portalIcon('PanelLeftClose')}</button>
   <button data-a="personal-plan:2" class="flat ink-credit" title="积分详情">${portalIcon('Coins')}${personalUI.guest()?"0":"2,480"}</button>
   ${btn('personal-plan',portalIcon('Crown')+'升级套餐','ink-upgrade')}
   <button data-a="personal-task" class="flat ink-bell" title="任务中心">${portalIcon('Bell')}${badges?'<b class="ink-dot"></b>':''}</button>
   <button data-a="personal-account" class="flat" title="账户设置">${avatar}</button>
  </div>
  ${content}
 </div></div>`
}
function uploadIllustration(){
 return `<span class="ink-upload-art"><span class="ink-paper"></span><span class="ink-crop">${cropArt(scene,614.12,159.22,-103.53,-29.61)}</span></span>`
}
function creationForm(){
 const idea=creationMode==='idea',video=creationMode==='video',text=idea||!video&&pasteMode
 const prompt=idea?'描述故事设定、人物和冲突，或写下一个灵感…':'粘贴中文或英文剧本，自动识别语言…'
 return `<div class="ink-modes">${[['idea','Sparkles','从创意开始'],['script','FileText','上传剧本'],['video','Video','上传原剧']].map(([m,ic,s])=>`<button data-a="mode:${m}" aria-pressed="${creationMode===m}">${portalIcon(ic)}${s}</button>`).join('')}</div>
 <div id="drop" class="${text?'ink-writing':''}">
 ${text?`<textarea id="homeText" aria-label="${idea?'原创故事':'剧本文本'}" placeholder="${prompt}">${esc(draftsHome[creationMode])}</textarea>
 ${idea?btn('inspiration','试试示例','link'):btn('paste','改为上传','link')}`:
 `${uploadIllustration()}<div>${btn('upload',video?'上传原剧':'上传剧本')}${video?btn('sample:video','试试示例'):btn('paste','粘贴文本')}</div>
 <small>${video?'拖入中文原剧，自动转写对白':'拖入中文或英文剧本，自动识别语言'}</small>`}
 </div>
 <div class="ink-options">
 <span>${portalIcon('Globe2')}英语</span><span>${portalIcon('UserRound')}仿真人</span>
 ${btn('format',portalIcon('Frame')+'9:16'+portalIcon('ChevronDown1'),'flat')}
 ${btn('create','开始创作','primary',!text||!draftsHome[creationMode].trim())}
 </div>`
}
function toolArt(i){
 const card=(name,inside='')=>`<span class="ink-sticker ${name}">${inside}</span>`
 const lines='<span class="ink-lines"></span>'
 let html
 switch(i){
 case 0:html=card('ink-film',cropArt(miaImage,371.8,305.81,-259.83,-.97)+portalIcon('Play'))+card('ink-blue',lines);break
 case 1:html=card('ink-green',lines)+card('ink-shield',portalIcon('ShieldCheck1'));break
 case 2:html=card('ink-cn','文')+card('ink-en','A');break
 case 3:html=card('ink-orange',lines)+['Users','MapPin','Package'].map(k=>card('ink-tag',portalIcon(k))).join('');break
 case 4:html=card('ink-land',cropArt(art('e3bd709dd4bf44cc'),327.87,181.82,-6.56,-21.82))+card('ink-cast',cropArt(castPic,145.99,100,-1.46,0));break
 case 5:html=card('ink-rain',cropArt(boards[1],816.27,305.81,-361.58,-.97))+card('ink-oath',img(art('8eb18eb185115054')))+card('ink-poster',img(art('ef90508383e25221')))
 }
 return `<span class="ink-art" aria-hidden="true">${html}</span>`
}
function recentView(){
 if(!list.length)return ''
 const projects=list.slice().sort((a,b)=>b.updated-a.updated).slice(0,3)
 return `<section class="ink-section"><div class="between"><h3>最近创作</h3>${btn('works','全部作品'+portalIcon('ChevronRight'),'flat')}</div>
 <div class="ink-grid">${projects.map(q=>{
 const mins=Math.floor((Date.now()-q.updated)/60000)
 const when=mins<1?'刚刚':mins<60?mins+' 分钟前':mins<1440?Math.floor(mins/60)+' 小时前':new Date(q.updated).toLocaleDateString()
 const cover=q.mixed?cropArt(art('8eb18eb185115054'),102.46,192.31,-1.23,-.38):q.demo?cropArt(miaImage,440.53,307.69,-308.81,-1.23):portalIcon('Clapperboard')
 return btn('resume:'+q.id,`<span class="ink-cover">${cover}</span><span><span class="ink-info"><b>${esc(q.title)}</b><em class="${q.status}">${esc(stateLabel(q))}</em></span><small>第 ${q.episode} 集　·　${when}</small></span>`,'ink-recent')
 }).join('')}</div></section>`
}
function refreshRecent(){
 const block=$('#recent')
 if(block)block.innerHTML=recentView()
 for(const el of all('.ink-bell,.ink-item[data-a="personal-task"]')){
  const dot=el.querySelector('.ink-dot')
  if(list.some(pendingTask)){if(!dot)el.insertAdjacentHTML('beforeend','<b class="ink-dot"></b>')}else dot?.remove()
 }
}
function homeView(){
 return `<main class="ink-home">
 <h1>今天，想创作什么故事？</h1>
 <div class="ink-create">${creationForm()}</div>
 <section class="ink-section"><h3>创作工具</h3>
 <div class="ink-grid">${toolCatalog.map(([title,caption],i)=>btn('openTool:'+i,toolArt(i)+`<span class="ink-tooltext">${title}<small>${caption}</small></span>`+portalIcon('ArrowUpRight'),'ink-tool')).join('')}</div>
 </section>
 <div id="recent">${recentView()}</div>
 <section class="ink-section">
 <div class="between"><h3>精彩片段</h3><div class="ink-controls">
 <button data-a="rotate:-1" title="上一组">${portalIcon('ChevronLeft')}</button>
 <button data-a="rotate:1" title="下一组">${portalIcon('ChevronRight')}</button></div></div>
 <div class="ink-clips">${officialClips.map(([name,line,src,w,h,x,y,start,dur],i)=>btn('watch:'+i,`<span class="ink-thumb">${cropArt(src,w,h,x,y)}<span>${portalIcon('Play1')}${time(dur)}</span></span><b>${name}</b><small>${line}</small>`,'flat ink-clip')).join('')}</div></section>
 <section class="ink-section ink-samples"><h3>体验制作流程</h3><div>${['video','zh','en','mixed'].map(k=>btn('sample:'+k,types[k]+'示例')).join('')}</div></section>
 </main>`
}

function refreshCreation(){
 const form=$('.ink-create')
 if(!form)return
 form.innerHTML=creationForm()
 $('#homeText')?.focus({preventScroll:true})
}
document.addEventListener('input',e=>{
 if(e.target.id!=='homeText')return
 draftsHome[creationMode]=e.target.value
 $('.ink-options [data-a="create"]').disabled=!e.target.value.trim()
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!dialog.open)document.body.classList.remove('mobile-menu')
})
const ideaScript=text=>text.split(/\n|(?<=[。！？])(?=[^”’」])/u).map(s=>s.trim()).filter(Boolean).join('\n')
function portalAction(key,value){
 switch(key){
 case 'togglemenu':{
  const mobile=matchMedia('(max-width: 840px)').matches
  document.body.classList.toggle(mobile?'mobile-menu':'ink-collapsed')
  return
 }
 case 'openTool':toolIndex=Number(value);return go('tool')
 case 'overview':return flowMap()
 case 'flow':dismiss();return act(value.replace('/',':'))
 case 'mode':
  creationMode=value
  if(dialog.open)dismiss()
  if(screen!=='home')go('home')
  return refreshCreation()
 case 'paste':pasteMode=!pasteMode;return refreshCreation()
 case 'inspiration':
  if(draftsHome.idea.trim())return toast('请先清空输入框，以免覆盖你的创意')
  draftsHome.idea='《零点回声》\n雨夜的车站，停了七年的怀表突然开始走动。\n林夏：这块表，怎么又走了？\n周远：它停了整整七年。'
  return refreshCreation()
 case 'format':return pop('制作规格','<p>当前制作方向为英语配音、仿真人风格、9:16 竖屏。上传的原片会保留其原有画幅。</p>')
 case 'create':{
  const text=draftsHome[creationMode]?.trim()
  if(!text)return toast('请先添加素材')
  if(!cleanScriptRows(text,true).length)return toast('请补充故事情节或对白')
  if(creationMode==='script')return upload([new File([text],'粘贴的剧本.txt',{type:'text/plain'})])
  const q=fresh('idea',false)
  q.idea=text
  q.title=(text.match(/《([^》\n]+)》/)?.[1]||text.split(/[。！？\n]/)[0]||'原创故事').slice(0,28)
  q.text=ideaScript(text)
  return go('setup',q)
 }
 case 'rotate':{
  const clips=$('.ink-clips')
  if(Number(value)>0)clips.append(clips.firstElementChild)
  else clips.prepend(clips.lastElementChild)
  clips.scrollLeft=0
  return
 }
 case 'watch':{
  const i=Number(value),clip=officialClips[i],src=resource(i===1?'episode.mp4':'echo.mp4')
  pop(clip[0],`<video controls playsinline src="${src}"></video><small>平台样片　·　${i===1?'《烬海龙誓》原片':'《零点回声》分镜预演'}</small>`,'ink-watch')
  return playRange(dialog.querySelector('video'),clip[7],clip[7]+clip[8])
 }
 }
}
async function playRange(video,start,end){
 video.currentTime=start
 video.onplay=()=>{if(video.currentTime>=end||video.currentTime<start)video.currentTime=start}
 video.ontimeupdate=()=>{if(video.currentTime>=end&&!video.paused)video.pause()}
 try{await video.play()}catch(e){if(e.name!=='AbortError')toast('请点击播放，或检查浏览器的视频格式支持')}
}
// The map opens available artifacts without moving a project's production cursor.
function flowMap(){
 const hasProject=screen==='studio'
 const open=(key,name,when=true)=>btn(key,name+'<span>›</span>','',!when)
 const sources=['video','zh','en','idea','mixed']
 const gates=[
  ['创作入口',sources.map(k=>open(k==='idea'?'mode:idea':'sample:'+k,k==='idea'?'从创意开始':types[k]+'示例'))],
  ['剧本制作',[['transcript','对白转写','speech'],['original','整理中文稿','parse'],['revision','局部改写与复审','recheck'],['compare','翻译与校对','script'],['ws-stage:script','确认英文剧本','script']]],
  ['视觉与分镜',[['plan','提取资产','look'],['ws-stage:roles','角色与场景','roles'],['voice','角色音色','roles'],['shots','分镜脚本','grid'],['ws-stage:board','确认分镜包','board']]],
  ['视频制作',[['ws-stage:decide','首集预览','decide'],['clip:0','视频片段','decide'],['sound','配音与混音','decide'],['subtitles','英文字幕','decide'],['ws-episodes','分集合成','decide']]],
  ['成片交付',[['detail','整剧质检','qa'],['poster','发行物料','promo'],['pdf:1','制作声明','final'],['ws-stage:final','验收清单','final'],['zip','下载交付包','done']]]
 ]
 const columns=gates.map(([name,links],i)=>`<section><h3>${'ABCDE'[i]}　${name}</h3>${i===0?links.join(''):links.map(([k,label,t])=>{
  let allowed=hasProject&&ready(t)
  if(k==='original')allowed=hasProject&&!!p.text&&p.kind!=='en'
  if(k==='ws-stage:script'&&hasProject&&p.kind==='en')allowed=true
  return open('flow:'+k.replace(':','/'),label,allowed)
 }).join('')}</section>`).join('')
 const nav=[['projects','项目列表'],['works','我的作品'],['records','工具记录'],['personal-task','任务中心'],['help','帮助中心']]
 if(hasProject)nav.unshift(['docs','项目文档'],['detail','执行详情'],['assistant','制作助手'])
 pop('INKREEL　/　页面流转总览',`<div class="flow-columns">${columns}</div>
 <div class="flow-nav">${nav.map(([k,name])=>open(k,name)).join('')}</div>
 <p>${hasProject?'仅可查看本项目已经生成的内容。首列的示例将开启新项目，当前进度会保留。':'选择示例体验制作流程，或从项目列表继续创作。制作中可以从这里查看已生成的内容。'}</p>
 <small>退回修改　→　选择范围　→　局部修改　→　版本复核。独立工具的结果保存在工具记录。</small>`,'ink-map')
}
