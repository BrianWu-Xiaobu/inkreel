// Project management and viewing share the project's live data. The selected
// episode on this page must never change the editor's current episode.
const personalUI=(()=>{
 const icons={
 "slate": "0c0ad00880a916a9",
 "clock": "e9251c254342724a",
 "search": "b9cf1782bc1c64d1",
 "down": "9cd837d106274f45",
 "more": "46a097b469e476c5",
 "prev": "9f1f7f3cac014818",
 "next": "fa9152259a17ca45",
 "play": "a7a3b84993d472dc",
 "active": "76c6f9e5932ee03e",
 "download": "c76123ef727e7a3e",
 "start": "bbdbaeaa0256fd6c",
 "volume": "eeb0be3922b35283",
 "captions": "94c794b7bbe38dec",
 "fullscreen": "421761f38d8b9bd5",
 "list": "a12cebe7c4c3e4e2",
 "audio": "bb00850aced15dd3",
 "save": "c98f907d4806db07",
 "exit": "3ccc785ca7a41a2b",
 "shield": "d7d71da03e207778",
 "back": "7c01a046ca3df8bb",
 "history": "66aba21eff5c8a69",
 "coins": "209ffdff8170e7da",
 "close": "6cc8e61f7af97207",
 "user": "458d890ee27e5500",
 "right": "e184504981059adb",
 "crown": "39d1b7396d19395c",
 "balance": "b828e15c88888d18",
 "logout": "06608904eca1c641",
 "make": "96e94f66cbf1893a",
 "images": "646ff5ace83e8b14",
 "subtitles": "d1fed65592e6d539",
 "open": "359a2272f300d3fe",
 "up": "350fa598dc620bb7"
}
 const ico=k=>icon(icons[k])
 const iconBtn=(a,k,t,c='')=>`<button data-a="${a}" class="me-icon ${c}" aria-label="${t}" title="${t}">${ico(k)}</button>`
 const title=t=>`<h1>${t}</h1>`
 const search=(label,value='')=>`<label class="me-search">${ico('search')}<input type="search" placeholder="${label}" aria-label="${label}" value="${esc(value)}" autocomplete="off"></label>`
 const tabs=(labels,index,id)=>`<div class="me-tabs">${labels.map((l,i)=>`<button data-a="personal-${id}:${i}" aria-pressed="${index===i}">${l}</button>`).join('')}</div>`
 const sortDate=(a,b)=>b.updated-a.updated
 const matches=(t,v)=>t.toLowerCase().includes(v.trim().toLowerCase())
 const playable=q=>q.completed>0&&(q.demo||q.mixed||q.previewKey)
 const date=t=>new Date(t).toLocaleDateString('zh-CN',{month:'short',day:'numeric'})
 const ago=t=>{
  const n=Math.floor((Date.now()-t)/60000)
  return n<1?'刚刚':n<60?n+' 分钟前':n<1440?Math.floor(n/60)+' 小时前':date(t)
 }
 const clip=(src,cls='')=>`<span class="me-clip ${cls}">${img(src)}</span>`
 const preview=q=>{
  if(q.demo)return clip(boards[4],'me-mia')
  if(q.mixed)return clip(art('8eb18eb185115054'))
  const key=q.inputs[11]?.images?.[0]?.key||q.refs.find(r=>r.image)?.key
  return key&&urls[key]?clip(media(key)):`<span class="me-clip me-placeholder">${ico('slate')}</span>`
 }
 let tab,page,sort,query,chosen,episode,reverse,faq,activeQuestion,taskTab
 function reset(){
  tab=sort=faq=taskTab=0;page=episode=1;chosen='';query='';reverse=false;activeQuestion=-1
 }
 reset()
 function blank(isWork){
  const drawing=isWork?`<div class="me-reel">${clip(boards[0])+clip(boards[1])+clip(boards[4])}<span>${ico('play')}</span></div>`:
    `<div class="me-cards">${clip(boards[0])+clip(boards[3])+clip(boards[4])+ico('slate')}</div>`
  return `<section class="me-empty">
   <div class="me-illustration ${isWork?'reel':''}" aria-hidden="true">${drawing}</div>
   <h3>${isWork?'还没有可播放的成片':'创建你的第一部漫剧'}</h3>
   <p>${isWork?'完成单集制作后，就可以在这里选集、播放和下载。':'从一句创意开始，也可以上传剧本或原剧。项目进度会保存在这里。'}</p>
   ${isWork?btn('personal-projects','前往漫剧制作','primary'):btn('home','新建漫剧','primary')}
  </section>`
 }
 const status=q=>q.status==='run'?1:q.status==='issue'||q.status==='error'?3:q.node==='done'||q.previewKey&&q.status==='wait'&&q.node==='decide'?4:2
 const category=q=>q.draft?4:status(q)===4?3:status(q)===1?1:2
 const primaryAction=q=>q.node==='board'?'查看分镜':q.node==='script'?'核对剧本':q.node==='roles'?'查看资产':q.node==='final'?'前往验收':'继续制作'
 const rowAction=q=>category(q)===3?'查看作品':category(q)===1?'查看进度':'继续制作'
 const openProject=q=>category(q)===3?'personal-watch:'+q.id:'resume:'+q.id
 // Unsubmitted text belongs to the current home form, not the saved projects.
 const drafts=()=>Object.entries(draftsHome).flatMap(([draft,value])=>{
  const text=value.trim()
  if(!text||list.some(q=>(draft==='idea'?q.idea:q.text)?.trim()===text))return []
  return [{draft,title:(text.match(/《([^》\n]+)》/)?.[1]||text.split(/[。！？\n]/)[0]).slice(0,52)}]
 })
 function draftRow({draft,title}){
  const action='personal-draft:'+draft
  return `<div class="me-tr">
   <button class="me-label" data-a="${action}"><span class="me-clip me-placeholder">${ico('slate')}</span><span><b>${esc(title)}</b><small>${draft==='idea'?'创意':'剧本'}　·　当前会话</small></span></button>
   <span>尚未分集</span><span class="me-state">草稿</span><small>尚未保存</small>
   ${btn(action,'编辑草稿','me-action')}${iconBtn(action,'next','继续编辑')}
  </div>`
 }
 function projectRows(){
  const latest=list.concat(drafts()).filter(q=>(!tab||category(q)===tab)&&matches(q.title,query))
    .sort((a,b)=>sort===2?a.title.localeCompare(b.title,'zh'):a.draft||b.draft?Number(!!a.draft)-Number(!!b.draft):sort===1?-sortDate(a,b):sortDate(a,b))
  const total=Math.ceil(latest.length/5)
  page=Math.max(1,Math.min(page,total))
  const rows=latest.slice((page-1)*5,page*5).map(q=>q.draft?draftRow(q):`<div class="me-tr">
    <button class="me-label" data-a="${openProject(q)}">${preview(q)}<span><b>${esc(q.title)}</b><small>${esc(types[q.kind])}　·　仿真人　·　9:16</small></span></button>
    <span>${q.completed===q.total?q.total+' 集已完成':'第 '+(q.node==='batch'||q.node==='subs'?q.completed+1:q.episode)+' 集　/　共 '+q.total+' 集'}</span>
    <span class="me-state s${status(q)}">${esc(stateLabel(q))}${q.status==='run'?`<small><progress data-id="${q.id}" max="100" value="${progress(q)}"></progress>${progress(q)}%</small>`:''}</span>
    <small>${ago(q.updated)}</small>
    ${btn(openProject(q),rowAction(q),'me-action')}
    ${iconBtn('personal-more:'+q.id,'more','更多操作')}
  </div>`).join('')
  return `<div class="me-table"><div class="me-tr me-th"><span>项目名称</span><span>当前进度</span><span>制作阶段</span><span>更新时间</span><span>操作</span></div>
  ${rows||'<p class="me-none">没有符合条件的项目</p>'}</div>
  <div class="me-pages"><small>共 ${latest.length} 条</small>${total>1?btn('personal-page:'+(page-1),ico('prev'),'me-icon',page===1)+
   Array.from({length:total},(_,i)=>i+1).filter(v=>Math.abs(v-page)<=2).map(v=>btn('personal-page:'+v,v,v===page?'selected':'')).join('')+
   btn('personal-page:'+(page+1),ico('next'),'me-icon',page===total):''}</div>`
 }
 function projectBanner(){
  const items=list.slice().sort(sortDate),q=items.find(t=>category(t)===2)||items[0]
  const label=status(q)===2?'待我确认':status(q)===3?'待处理':'最近更新'
  const description=q.status==='issue'||q.status==='error'?q.error||'返修未通过，请重新指定修改范围。':q.node==='board'?'6 组分镜已就绪，确认后将生成本集带声样片。':stateLabel(q)
  return `<div class="me-banner">${preview(q)}<div><span class="me-tag s${status(q)}">${label}</span><h3>${esc(q.title)}　/　第 ${q.episode} 集</h3>
    <p>${esc(description)}</p><div>${btn(openProject(q),category(q)===2?primaryAction(q):rowAction(q))}<small>${ico('clock')}${ago(q.updated)}</small></div></div></div>`
 }
 function projects(){
  if(!list.length&&!drafts().length)return title('漫剧制作')+blank(false)
  return `<div class="me-heading">${title('漫剧制作')+btn('home','新建漫剧','primary')}</div>
    ${list.length?projectBanner():''}
    <div class="me-toolbar">${tabs(['全部项目','制作中','待确认','已完成','草稿'],tab,'filter')}${search('搜索项目',query)}
     <label class="me-sort"><select aria-label="排序方式">${['最近更新','最早更新','项目名称'].map((s,i)=>`<option value="${i}" ${i===sort?'selected':''}>${s}</option>`).join('')}</select>${ico('down')}</label>
    </div><div class="me-results">${projectRows()}</div>`
 }

 const completed=()=>list.filter(playable).sort(sortDate)
 const selected=()=>completed().find(q=>q.id===chosen)
 function worksList(){
  return completed().filter(q=>matches(q.title,query)).map(q=>`<button class="me-work ${q.id===chosen?'selected':''}" data-a="personal-select:${q.id}">
   ${preview(q)}<span><b>${esc(q.title)}</b><small>已完成 ${q.completed} 集</small><small>${date(q.updated)}</small></span>${q.id===chosen?ico('active'):''}
  </button>`).join('')||'<p class="me-none">没有匹配的作品</p>'
 }
 function episodesList(q){
  const eps=Array.from({length:q.completed},(_,i)=>i+1)
  if(reverse)eps.reverse()
  return eps.map(i=>`<div class="me-ep ${episode===i?'selected':''}"><button data-a="personal-ep:${i}">
   ${q.demo?clip(boards[[1,1,0,0,3,5][(i-1)%6]],'shot'+((i-1)%6)):preview(q)}
   <span><b>第 ${i} 集${q.mixed?'　弃盟':''}</b><small>${q.demo?'01:00':q.mixed?'原片':time(q.seconds||0)}</small></span></button>
   ${i===episode?ico('audio'):iconBtn('personal-download:'+i,'save','下载第 '+i+' 集')}</div>`).join('')
 }
 function works(){
  const items=completed()
  if(!items.length)return title('我的作品')+blank(true)
  if(!selected()){chosen=items[0].id;episode=1}
  const q=selected(),canArchive=q.node==='done'||!q.demo
  const label=q.demo?'Echoes at Midnight':types[q.kind]
  return title('我的作品')+`<div class="me-collection">
   <section class="me-index"><div class="me-flex"><h3>全部作品</h3><small>${items.length} 部</small></div>${search('搜索剧名',query)}<div class="me-work-list">${worksList()}</div></section>
   <section class="me-viewer">
    <div class="me-top"><h3>${esc(q.title)}</h3><span>${esc(label)}</span>
     ${btn('resume:'+q.id,esc(types[q.kind])+' · '+(q.node==='done'?'查看项目':'继续制作'),'project')}
     ${canArchive?btn('personal-package',ico('download')+(q.node==='done'?'下载交付包':'下载资料')):''}
    </div>
    <div class="me-watch"><div class="me-screen"><div class="me-frame">
      <video playsinline preload="metadata" data-work="${q.id}"></video>
      ${q.demo?clip(boards[1],'me-still'):''}
      ${iconBtn('personal-play','play','播放','me-cover')}
      <div class="me-controls">
       <input class="me-seek" type="range" min="0" max="1" step=".05" value="0" aria-label="播放进度">
       ${iconBtn('personal-play','start','播放或暂停','me-toggle')}<small>00:00 / 00:00</small>
       ${iconBtn('personal-mute','volume','静音')+iconBtn('personal-sub','captions','字幕')+iconBtn('personal-expand','fullscreen','全屏')}
      </div></div>
      <div class="me-flex"><div><h3 class="me-ep-name">第 ${episode} 集</h3><small>${q.demo?'英语　·　分镜预演　·　各集共用示例':q.mixed?'原片　·　MP4':'本机预演　·　WebM'}</small></div>${btn('personal-download:'+episode,'下载本集','primary')}</div>
    </div>
     <div class="me-right"><div class="me-flex"><h3>选集</h3><span>共 ${q.completed} 集</span>${iconBtn('personal-order','list','切换剧集顺序')}</div>
     <div class="me-eps">${episodesList(q)}</div></div></div>
   </section>
  </div>`
 }
 // Resolve blobs on demand after the selected player has been mounted.
 async function prepare(v){
  const q=selected()
  if(!q||v.dataset.work!==q.id)return
  try{
   if(q.previewKey)await fileOf(q.previewKey)
   if(!v.isConnected)return
   const frame=v.parentElement,slider=frame.querySelector('.me-seek')
   v.src=movie(q)
   const toggle=frame.querySelector('.me-toggle')
   v.onplay=()=>{frame.querySelector('.me-still')?.remove();frame.classList.add('playing')}
   v.onpause=()=>frame.classList.remove('playing')
   v.onerror=()=>{if(v.isConnected)toast('本机无法播放该格式，可以下载后查看。')}
   v.onloadedmetadata=v.ontimeupdate=()=>{
    const max=Number.isFinite(v.duration)?v.duration:q.seconds||0
    slider.max=max||1;slider.value=v.currentTime
    slider.style.setProperty('--at',100*v.currentTime/(max||1)+'%')
    frame.querySelector('small').textContent=time(v.currentTime)+' / '+time(max)
    toggle.title=v.paused?'播放':'暂停'
   }
   v.onclick=()=>toggle.click()
   slider.oninput=()=>{if(v.readyState){frame.querySelector('.me-still')?.remove();v.currentTime=+slider.value}}
   const sub=frame.querySelector('[data-a="personal-sub"]')
   if(!q.demo&&!q.inputs[14]?.srt){sub.hidden=true;return}
   const body=await subtitleText(q)
   if(!v.isConnected)return
   const track=document.createElement('track')
   track.kind='subtitles';track.label='English';track.srclang='en';track.default=true
   const vtt=body.trim().startsWith('WEBVTT')?body:'WEBVTT\n\n'+body.replace(/(\d\d:\d\d:\d\d),(\d+)/g,'$1.$2')
   track.src='data:text/vtt;charset=utf-8,'+encodeURIComponent(vtt)
   v.append(track);track.track.mode='showing';sub.setAttribute('aria-pressed','true')
  }catch(err){if(v.isConnected)toast(err.message)}
 }
 async function downloadEpisode(q,i){
  if(!q||i<1||i>q.completed)return
  if(q.previewKey)await fileOf(q.previewKey)
  download(await fetchBlob(movie(q)),q.title+'-第'+pad(i)+'集'+(q.demo?'-共用预演':'')+(q.previewKey?'.webm':'.mp4'))
 }


 const guides=[
  ['make','制作第一部漫剧','从上传剧本到分集交付',boards[4],'在首页上传剧本或原剧，也可输入创意。确认制作范围和必审项后开始。首集完成后，选做下一集或继续制作整剧。示例使用首集预演演示多集进度，本地上传仅生成首集预演。','home','去创作'],
  ['images','准备角色与场景','从人物描述到角色三视图',castPic,'在「资产生成」选择要制作的角色或场景，输入设定，检查生成结果后下载。独立工具的记录与制作项目分开保存。','personal-assets','打开资产生成'],
  ['subtitles','检查英文成片','核对字幕、构图与下载格式',boards[3],'在「我的作品」选集播放，检查英文对白和字幕。可下载本集或已生成的资料。验收前请回到项目检查交付文件是否齐全。','works','查看我的作品']
 ]
 const questions=[
  ['项目制作',[
   ['离开制作页面后，在哪里继续上次的项目？','在左侧打开「漫剧制作」，找到对应项目，点击「继续制作」。如需确认分镜，可在页面顶部直接进入。'],
   ['我可以从一段创意开始制作吗？','可以。在首页选择「从创意开始」，写下角色、场景和核心冲突。'],
   ['如何修改某一组分镜？','在分镜确认时点击「退回修改」，选中需要返修的镜头，补充说明后提交。'],
   ['视频生成失败后怎么办？','在任务中心的「失败」中打开项目，检查素材格式与浏览器可用空间。确认后重试，或重新指定修改范围。'],
   ['如何下载整部剧的英文成片？','示例整剧验收后，在「我的作品」下载全集资料包。当前本地版的多集进度为模拟，资料包仅含一份视频，上传的素材只支持首集预演。']
  ]],
  ['独立工具',[
   ['使用工具前需要先创建项目吗？','不需要。通过左侧菜单直接打开工具，结果与项目分开保存。'],
   ['在哪里查看单次工具的结果？','打开「工具记录」查看该浏览器中的历史结果。']
  ]],
  ['积分与套餐',[
   ['创作时如何扣除积分？','当前是本地演示，积分仅作界面展示，不会扣费。'],
   ['如何充值或升级套餐？','本地版未接入支付和订阅，不支持实际充值。']
  ]],
  ['账号设置',[
   ['如何修改创作者名称？','点击头像打开「个人设置」，输入昵称后保存。昵称仅在当前浏览器生效。'],
   ['换设备后项目会同步吗？','项目和素材保存在当前浏览器。更换设备或清理浏览数据前请先下载所需文件。']
  ]]
 ]
 function answers(){
  const text=query.trim()
  const matchesQuery=t=>matches(t.join(' '),text)
  const entries=(text?questions.flatMap(i=>i[1]):questions[faq][1]).filter(matchesQuery)
  return (text?'':tabs(questions.map(i=>i[0]),faq,'faq'))+
   (entries.map(([q,a],i)=>`<div class="me-question">
     <button aria-expanded="${activeQuestion===i}" data-a="personal-question:${i}">${q}${ico(activeQuestion===i?'up':'open')}</button>
     ${activeQuestion===i?'<p>'+a+'</p>':''}</div>`).join('')||'<p class="me-none">未找到相关问题，请尝试其他关键词。</p>')
 }
 function help(){
  return title('帮助中心')+`<div class="me-find"><h3>有什么可以帮你？</h3>${search('搜索功能、问题或关键词',query)}</div>
   <h3>创作指南</h3><div class="me-guides">${guides.map(([k,t,s,src],i)=>btn('personal-guide:'+i,clip(src)+ico(k)+'<b>'+t+'</b><small>'+s+'</small>')).join('')}</div>
   <h3>常见问题</h3><div class="me-results">${answers()}</div>`
 }
 const toolRecords=()=>typeof toolUI!=='undefined'?toolUI.records?.()||[]:[]
 const tasksData=()=>[
  ...list.map(q=>({id:q.id,title:q.title,time:q.updated,type:tasks[q.node]?.[2]||types[q.kind],state:status(q),q})),
  ...toolRecords().map(t=>({...t,state:4}))
 ].sort((a,b)=>b.time-a.time)
 function taskBody(items){
  const filtered=items.filter(t=>!taskTab||t.state===taskTab)
  const labels=['全部','进行中','待确认','失败','已完成']
  const controls=tabs(labels.map((t,i)=>{
    const n=items.filter(r=>r.state===i).length
    return t+(n&&i>0&&i<4?'  '+n:'')
   }),taskTab,'taskfilter')
  if(!items.length)return controls+`<div class="me-task-empty"><div><span></span><span>${ico('shield')}</span></div><h3>暂无任务</h3>
   <p>开始创作后，可在这里查看进度和待确认事项。</p>${btn('close',ico('back')+'返回创作')}</div>`
  const rows=filtered.map(({q,state,title,type,id,time})=>{
   const act=q?'resume:'+id:'tool-view:'+id
   const label=q&&state===2?primaryAction(q):['','查看进度','','前往处理','查看结果'][state]
   const info=!q?date(time):state===3?q.error||'需要重新指定修改范围':state===1?runningJobs.get(q.id)||'本机处理中':stateLabel(q)
   return `<div class="me-task-row s${state}"><div class="me-flex">${q?preview(q):`<span class="me-clip me-placeholder">${ico('images')}</span>`}
    <div><b>${esc(title)}</b><small>${q?'第 '+q.episode+' 集　·　':''}${esc(type)}</small></div>
    <span class="me-tag s${state}">${labels[state]}</span></div>
    ${state===1?`<div class="me-flex me-progress"><progress max="100" value="${progress(q)}"></progress>${progress(q)}%</div>`:''}
    <div class="me-flex"><small>${esc(info)}</small>${btn(act,label,state===2?'primary':state===3?'':'me-action')}</div>
   </div>`
  }).join('')
  return controls+(rows||'<p class="me-none">暂无此类任务</p>')+
    '<small class="me-footnote">已完成的内容可在「我的作品」与 '+btn('personal-records','「工具记录」','me-action')+' 查看</small>'
 }
 let timer
 function openTasks(){
  clearInterval(timer);taskTab=0
  let items=tasksData(),signature=JSON.stringify(items.map(t=>[t.id,t.state,t.time,t.type]))
  pop('任务中心',`<div class="me-task-body">${taskBody(items)}</div>`,'me-tasks')
  dialog.querySelector('header button').innerHTML=ico('exit')
  dialog.querySelector('header button').setAttribute('aria-label','关闭')
  timer=setInterval(()=>{
   const body=$('.me-task-body')
   if(!dialog.open||!body){clearInterval(timer);return}
   const next=tasksData(),stamp=JSON.stringify(next.map(t=>[t.id,t.state,t.time,t.type]))
   if(stamp!==signature||next.some(r=>r.state===1)&&!body.contains(document.activeElement)){
    signature=stamp;body.innerHTML=taskBody(next)
   }
  },1200)
 }
 const local=(key,defaultValue)=>{try{return localStorage.getItem('inkreel:'+key)||defaultValue}catch{return defaultValue}}
 const guest=()=>local('guest','0')==='1'
 const name=()=>guest()?'访客':local('name','Mia Chen')
 const profileItems=[
  ['user','个人设置'],['crown','套餐与订阅'],['balance','积分明细'],['history','充值记录'],['logout','退出登录'],['coins','充值']
 ]
 function account(){
  const menu=profileItems.slice(0,5).map(([k,t],i)=>btn('personal-profile:'+i,ico(k)+(i===4&&guest()?'恢复演示账号':t)+(i===4?'':ico('right')))).join('')
  pop('账号',`<div class="me-flex">${clip(boards[4],'me-avatar')}<div><b>${esc(name())}</b><small>${guest()?'本地访客':'个人创作者'}</small></div>
    ${iconBtn('close','close','关闭')}</div>
    <div class="me-credit"><div><h3>${ico('coins')}${guest()?'0':'2,480'} 积分</h3><small>当前可用余额</small></div>${btn('personal-profile:5','充值')}</div>
    <div class="me-account-menu">${menu}</div>`,'me-account')
 }
 function profile(i){
  const labels=['','个人创作者 · 本地演示版。当前未开通付费订阅。','演示积分仅供预览，不会实际扣除。暂无交易明细。','本地演示版无充值记录。',guest()?'恢复本机演示账号。当前浏览器的项目会保留。':'退出后将显示为访客。本地作品仍保留在当前浏览器，不会隐藏或删除。','本地演示版尚未接入支付，无法充值。']
  const editor=i===0&&!guest()
  const t=i===4&&guest()?'恢复演示账号':profileItems[i][1]
  pop(t,(editor?`<label>创作者昵称<input id="me-name" maxlength="24" value="${esc(name())}"></label>`:`<p>${i===0?'当前是访客模式，请先恢复演示账号。':labels[i]}</p>`)+
    `<div class="me-flex">${btn('personal-account','返回账号')+(editor||i===4?btn('personal-save:'+i,editor?'保存':t,'primary'):'')}</div>`,'me-detail')
 }
 function saveProfile(i){
  const value=i===4?guest()?'0':'1':$('#me-name').value.trim()
  if(!value)return toast('请输入创作者昵称')
  try{localStorage.setItem('inkreel:'+(i===4?'guest':'name'),value)}catch{return toast('无法保存，请检查浏览器的存储权限。')}
  dismiss()
  render()
  toast(i===4?guest()?'已进入访客模式':'已恢复演示账号':'昵称已保存')
 }
 // Updating a background job should not interrupt playback or a search.
 function refresh(){
  refreshRecent()
  if(screen==='projects'){
   if(!$('.me-banner')||!list.length)return render()
   $('.me-banner').outerHTML=projectBanner()
   $('.me-results').innerHTML=projectRows()
  }
  if(screen==='works'){
   const q=selected()
   if(!q||!$('.me-frame video'))return render()
   $('.me-index .me-flex small').textContent=completed().length+' 部'
   $('.me-work-list').innerHTML=worksList()
   $('.me-right .me-flex span').textContent='共 '+q.completed+' 集'
   $('.me-eps').innerHTML=episodesList(q)
  }
 }
 setInterval(()=>{
  if(screen!=='projects'||dialog.open||document.hidden)return
  all('.me-state progress').forEach(bar=>{
   const q=list.find(item=>item.id===bar.dataset.id)
   if(!q)return
   bar.value=progress(q)
   bar.nextSibling.textContent=bar.value+'%'
  })
 },800)
 function section(){
  if(screen==='works')queueMicrotask(()=>{const v=$('.me-frame video');if(v&&!v.hasAttribute('src'))prepare(v)})
  return `<main class="me-area me-${screen}">${screen==='projects'?projects():screen==='works'?works():help()}</main>`
 }
 app.addEventListener('input',e=>{
  if(!e.target.matches('.me-area .me-search input'))return
  query=e.target.value;page=1;activeQuestion=-1
  if(screen==='works')$('.me-work-list').innerHTML=worksList()
  else $('.me-results').innerHTML=screen==='projects'?projectRows():answers()
 })
 app.addEventListener('change',e=>{
  if(!e.target.matches('.me-sort select'))return
  sort=+e.target.value;page=1;$('.me-results').innerHTML=projectRows()
 })
 async function action(a,b){
  const n=Number(b),v=$('.me-frame video')
  switch(a){
   case 'personal-plan':return profile(n===2?2:1)
   case 'personal-task':return openTasks()
   case 'personal-taskfilter':taskTab=n;$('.me-task-body').innerHTML=taskBody(tasksData());return
   case 'personal-account':return account()
   case 'personal-profile':return profile(n)
   case 'personal-save':return saveProfile(n)
   case 'personal-guide':{
    const [,t,,,info,key,label]=guides[n]
    return pop(t,`<p>${info}</p>${btn(key,label,'primary')}`,'me-detail')
   }
   case 'personal-records':return go('records')
   case 'personal-assets':toolIndex=4;return go('tool')
   case 'personal-projects':return go('projects')
   case 'personal-draft':creationMode=b;pasteMode=b==='script';go('home');return refreshCreation()
   case 'personal-faq':faq=n;activeQuestion=-1;$('.me-results').innerHTML=answers();return
   case 'personal-question':activeQuestion=activeQuestion===n?-1:n;$('.me-results').innerHTML=answers();return
   case 'personal-filter':tab=n;page=1;return render()
   case 'personal-page':page=n;$('.me-results').innerHTML=projectRows();return
   case 'personal-more':{
    const q=list.find(t=>t.id===b)
    if(!q)return
    return pop(q.title,`<p>${esc(types[q.kind])} · v${q.v}　${esc(stateLabel(q))}</p><div class="me-flex">${btn('resume:'+b,'打开项目')+(playable(q)?btn('personal-watch:'+b,'查看作品','primary'):'')}</div>`,'me-detail')
   }
   case 'personal-watch':go('works');if(chosen!==b){chosen=b;render()}return
   case 'personal-select':chosen=b;episode=1;return render()
   case 'personal-order':reverse=!reverse;$('.me-eps').innerHTML=episodesList(selected());return
   case 'personal-ep':{
    episode=n
    $('.me-eps').innerHTML=episodesList(selected())
    $('.me-ep-name').textContent='第 '+n+' 集'
    $('.me-screen .primary').dataset.a='personal-download:'+n
    v.currentTime=0;return v.play()
   }
   case 'personal-play':if(!v.src)return toast('正在载入视频');return v.paused?v.play():v.pause()
   case 'personal-sub':{
    const track=v.textTracks[0];if(!track)return toast('暂无可用字幕')
    track.mode=track.mode==='showing'?'hidden':'showing'
    $('.me-frame [data-a="personal-sub"]').setAttribute('aria-pressed',track.mode==='showing')
    return
   }
   case 'personal-mute':v.muted=!v.muted;$('.me-frame [data-a="personal-mute"]').classList.toggle('off',v.muted);return
   case 'personal-expand':if(document.fullscreenElement)return document.exitFullscreen()
    if(v.parentElement.requestFullscreen)return v.parentElement.requestFullscreen()
    return v.webkitEnterFullscreen?.()
   case 'personal-download':return downloadEpisode(selected(),n)
   case 'personal-package':{
    const q=selected()
    if(q.previewKey)await hydrate(q)
    return archive(q)
   }
  }
 }
 return {render:section,action,reset,name,guest,refresh}
})()
