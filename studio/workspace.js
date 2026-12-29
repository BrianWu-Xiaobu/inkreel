// The selected preview never mutates the project’s execution cursor.
const workspaceUI=(()=>{
 const icons={
  home:'4f2afb23c0af4cf0',script:'7f486092a82fa303',roles:'4fbe74dd6032039d',board:'4c87db9a6f1671c5',decide:'9f9d42e73038cdd2',final:'d1871250812d3789',
  homeOn:'eadb707542da2159',scriptOn:'286ed00bd49864b3',rolesOn:'4f71d45eb734a5c8',boardOn:'823440afd316c95b',decideOn:'fd130a03a5ebb484',finalOn:'1e29fbc6fb84699b',
  help:'1798754a12bc8dfb',back:'5bb0789897143c0d',layers:'79ec46997e88d1ee',down:'bedcde0f509d4aea',docs:'8a93b25d5ae0222b',tasks:'3102c8ab6ed24031',coins:'209ffdff8170e7da',ai:'cb008600347d0023',
  check:'497bf7ecc74e902f',ok:'8ff5678ad81d3152',pick:'6a6be5dea4e80eb2',time:'a7b65a3f9680cbdb',history:'e088abd1f503ca74',file:'51a237e04d587928',parallel:'7946748aeffceb44',
  sound:'be615b162f175adb',collapse:'e033a81acf55cda8',edit:'4ad5087c2820bbdc',download:'c76123ef727e7a3e',zoom:'417ad0c070b27bd6',next:'dd2b4d1203da4281',search:'b9cf1782bc1c64d1',more:'72c2e164e080d3d0',
  outward:'8c47905ff801201a',arrow:'5af4013a7e7cf804',replace:'852b0207a40629a5',listen:'2cf00aa576415aaa',play:'df45895d09dec1c6',grid:'a8f2d2946b1dab5c',list:'8a95683806b43697',
  images:'512b4c816a8c0a2e',doc:'9b9436617417b2e9',language:'7479c9ee71b6ead4',film:'e1a673d349e78d79',shield:'9a7be125fc653ee5',files:'fb61fd09b32ce103',globe:'dfccc8f30878791f',user:'32f6aafa117b0ade'
 }
 const sections={home:'总览',script:'剧本',roles:'资产',board:'分镜',decide:'视频',final:'交付'}
 const initial=()=>({preview:'',asset:0,detail:0,tab:0,chapter:1,group:4,shot:2,fold:false,mode:0,page:0})
 let view=initial(),lastNode
 const reset=()=>{view=initial()}
 const variants={
  setup:{check:'d84c0cf2e109df30'},script:{collapse:'7f2b97dd169bbe18',check:'aa813362c23575e3',outward:'8902672f8e21fdcc',zoom:'796e160d7df7c09c'},
  roles:{coins:'248862850560e3c4',edit:'ae944d57f6b72a6d'},board:{coins:'248862850560e3c4',edit:'4e02bb15c2d6b66b',zoom:'8168bffdd5e112a1',next:'4eeab0aedf7ba71c'},
  final:{next:'25002b8ea896788f',check:'a00ef475cd6085c0'},done:{check:'6f6b3f976ae4a03b'},
  home:{back:'dd9b4ee955d4c1ee',film:'ef70256cebb1ff05',outward:'aaa94cbe25d104cc'},
  docs:{doc:'88a610df65a4526c',film:'353801bb673598fd',time:'5a16a29f680ae7ce'},
  cast:{rolesOn:'7ccdd8b3325da988',check:'e2be621330200074'},audit:{check:'9b723fa582982420'},
  repair:{boardOn:'8ef448f94e3b4e50',check:'e2070d064734a032',time:'46610b64d02d4b84'}
 }
 const ic=n=>icon(variants[screen==='setup'?'setup':view.preview||p.node]?.[n]||icons[n])
 const link=(a,s,c='')=>btn(a,s,'ws-link '+c)
 const ib=(a,n,label)=>`<button type="button" class="ws-link" aria-label="${label}" title="${label}" data-a="${a}">${ic(n)}</button>`
 const pill=(s,c='')=>`<span class="ws-pill ${c}">${esc(s)}</span>`
 const row=(s,end='',cls='')=>`<div class="ws-flex ${cls}">${s}<span class="ws-end">${end}</span></div>`
 const head=(s,end='',line=true)=>row(`<h3>${s}</h3>`,end,'ws-head'+(line?' ws-line':''))
 const note=(s,t)=>`<div class="ws-note">${ic('check')}<div>${s}<small>${t}</small></div></div>`
 const item=(s,t,end='')=>row(`<div>${s}<small>${t}</small></div>`,end,'ws-item ws-line')
 const panel=(s,c='')=>`<section class="ws-panel ${c}">${s}</section>`
 const current=()=>screen==='setup'?'home':['script','script','roles','board','decide','final'][currentStage(p)]
 const activeKey=()=>view.preview||current()
 const episode=()=>['batch','mixdown','subs','compose'].includes(p.node)?p.completed+1:p.episode
 const episodeName=()=>p.mixed?'弃盟':p.demo&&episode()===1?'车站重逢':esc(p.title)
 const meta=()=>esc(p.title)+'　·　'+p.total+' 集　·　'+(p.demo?'英文仿真人短剧示例':p.mixed?'已匹配素材':'本机构图预演')
 const coverSlots=[2,2,3,5,2,8]
 // The supplied stills are 3×3 contact sheets. Select a cell without changing the source.
 function cell(src,index=2,cls=''){
  const x=index%3,y=Math.floor(index/3)
  return `<span class="ws-cell ${cls}" style="--cx:${x};--cy:${y}">${img(src)}</span>`
 }
 function still(i,cls=''){
  if(p.demo)return cell(boards[i],coverSlots[i],cls)
  const src=p.mixed?mixedPics[0]:gridImages()[i]||lookImages()[0]?.src||media(p.refs.find(r=>r.image)?.key)
  return src?img(src,'ws-still '+cls):''
 }
 function strip(kind='clip'){
  const clips=p.demo?boards:gridImages()
  if(!clips.length)return ''
  return `<div class="ws-strip">${clips.map((src,i)=>{
   const label=`<small>${pad(i+1)}　${esc(labelAt(i))}</small>`
   const key=(kind==='ws-group'?view.group:2)===i?'selected':''
   const open=kind==='ws-group'?btn('grid:'+i,p.demo?'10 s':'放大','ws-zoom-shot'):''
   return '<div>'+link(kind+':'+i,still(i,'ws-strip-pic')+label,key)+open+'</div>'
  }).join('')}</div>`
 }
 function railHTML(){
  const key=activeKey()
  return `<aside class="rail ws-rail" aria-label="制作阶段">
   <button class="ws-brand ws-link" data-a="home" aria-label="首页">${img(art('614ae84a2b17601b'),'','INKREEL')}</button>
   ${Object.entries(sections).map(([k,t])=>link('ws-stage:'+k,ic(k+(k===key?'On':''))+t,k===key?'selected':'')).join('')}
   <div class="ws-bottom">${ib('help','help','帮助中心')}${link('works',cell(boards[4],2,'ws-avatar'),'ws-profile')}</div>
  </aside>`
 }
 function headerHTML(){
  return `<div class="ws-top">
   ${ib('ws-back','back','返回')}${link('ws-stage:home',esc(p.title),'ws-project')}
   <span class="ws-divider"></span>${btn('ws-episodes',ic('layers')+'第 '+episode()+' 集<span> ·　'+episodeName()+'</span>'+ic('down'),'ws-select')}
   <small>共 ${p.total} 集</small>
   ${link('overview','流程总览 ↗','ws-overview-link')}
   <div class="ws-top-actions">${link(screen==='setup'?'ws-setup-docs':'docs',ic('docs')+'项目文档')}${link(screen==='setup'?'ws-log':'detail',ic('tasks')+'执行详情')}
    <span class="ws-divider"></span><span class="ws-balance">${ic('coins')} ${personalUI.guest()?'0':'2,480'}</span>${btn(screen==='setup'?'ws-setup-ai':'assistant',ic('ai')+'AI 助手','ws-ai')}
   </div></div>`
 }
 const foot=(s,t,buttons,running=false)=>panel(`
  ${ic(running?'time':'check')}<div class="ws-status">${s}<small>${t}</small></div>
  ${running?meter():''}<div class="ws-buttons">${p.reviewPending&&p.status==='wait'&&!view.preview?btn('review-version','版本对照'):''}${buttons}</div>`,'ws-foot')
 function taskFoot(){
  if(view.preview)return foot('查看'+sections[view.preview]+'　·　v'+p.v,meta(),btn('ws-back','返回当前进度','primary'))
  if(p.status==='issue'||p.status==='error')return ''
  if(p.status==='run')return foot(esc(tasks[p.node][1]),meta(),btn('detail','执行详情')+btn('docs','项目文档','primary'),true)
  const labels={script:['英文剧本已通过改编审核','确认后将提取首集角色、场景和道具','确认英文剧本'],roles:['请确认角色与音色','请核对角色形象与英文试读，确认后将继续制作分镜','确认角色与音色'],board:['6 组分镜已就绪','请核对提示词与画面，确认后将制作第 1 集带声样片','确认并制作首集']}
  if(labels[p.node]){
   const [s,t,b]=labels[p.node]
   return foot(p.reviewPending?'请复核修改版本　v'+p.v:s,p.reviewPending?esc(p.change):t,btn('reject','退回修改')+btn('pass',b,'primary'))
  }
  if(p.node==='decide')return p.demo?foot((p.completed===1?'首集':'第 '+p.completed+' 集')+'已完成，继续制作吗？',meta(),btn('cancel','暂停并保存')+btn('bulk','制作剩余 '+(p.total-p.completed)+' 集','primary')):
   foot('首集构图预演已生成','当前为本机预演，可下载制作资料。',btn('reject','退回修改')+btn('zip','下载预演包','primary'))
  if(p.node==='mixed')return foot('第 1 集已匹配，暂不可整剧验收','尚缺 '+(p.total-p.completed)+' 集成片，其余剧集仅为规划。',btn('works','我的作品')+btn('zip','下载已有资料','primary'))
  if(p.node==='done')return foot(p.receipt?'交付包已生成':'整剧已验收',meta(),(p.receipt?btn('review-receipt','下载回执'):'')+btn('docs','项目文档')+btn('zip',p.receipt?'重新下载':'下载交付包','primary'))
  return foot('请核对清单并验收',meta(),btn('reject','退回修改')+btn('approve','本人验收并下载','primary',p.completed!==p.total))
 }
 function hero(){
  if(p.demo)return link('play',cell(boards[4],2)+ic('play')+'<small>示例预演　01:00</small>','ws-hero')
  const i=p.refs.findIndex(f=>f.video||f.image)
  if(i<0)return ''
  return link('ref:'+i,p.refs[i].video?`<video preload="metadata" muted src="${esc(media(p.refs[i].key))}"></video>`+ic('play'):img(media(p.refs[i].key)),'ws-hero')
 }
 function setupView(){
  const demoRows=[86,100,92,114,76,82,108,95,84,112,79,110]
  const files=p.demo?demoRows.map((t,i)=>({name:'零点回声 第'+pad(i+1)+'集.mp4',t:time(t)})):p.refs
  const tabs=['video','zh','en','idea','mixed']
  const label=k=>k==='idea'?'从创意开始':types[k]
  const sources=`<div class="ws-source-tabs">${tabs.map(k=>btn('ws-input:'+k,label(k),k===p.kind?'selected':'')).join('')}</div>`
  const title=p.needsSource?'选择制作底稿':p.kind==='idea'?label(p.kind):'已识别'+label(p.kind)
  let body=''
  if(p.needsSource){
   body=note('检测到中英文两种剧本','请选择本次制作使用的语言版本。两种原稿和参考图都会保留，避免重复拼接对白。')
    +['zh','en'].map(k=>item(types[k],p.alternatives[k].length+' 份',btn('ws-source:'+k,'使用'+types[k]))).join('')
    +files.map(r=>item(esc(r.name),r.image?'保留参考图':r.video?'保留原片':'已读取')).join('')
    +row(link('add','补充素材'),link('upload','重新选择'))
  }else if(p.mixed){
   body=`<h3>《烬海龙誓》　·　第 01 集　弃盟</h3><div class="ws-mixed">${mixedGrid()}</div>`+note('角色、场景、原片已匹配','当前只有第 1 集，其他 29 集为规划，整剧暂不可验收。')+row(link('conflict','查看模拟冲突','ws-cyan'),link('upload','更换文件'))
  }else if(p.kind==='video'||p.kind==='images'){
   body=hero()+head((p.kind==='video'?'原片':'素材')+'列表　<small>'+files.length+' 份'+(p.demo?'示例':'素材')+'</small>',link(p.demo?'upload':'add',p.demo?'上传素材':'继续添加','ws-cyan'),false)
    +'<div class="ws-files">'+files.map((r,i)=>link(p.demo?'play':'ref:'+i,(p.demo?still(i%6,'ws-thumb'):r.image?img(media(r.key),'ws-thumb'):ic('file'))+'<span>'+esc(r.name)+'<small>'+esc(r.t)+'　·　'+label(p.kind)+'</small></span><em>'+(p.demo?'示例':'已读取')+'</em>','ws-item ws-line')).join('')+'</div>'
    +'<small class="ws-source-help">'+(p.demo?'共 12 集　·　示例使用同一份首集预演':'仅处理首个视频的前 60 秒，可继续添加剧本和参考图。')+'</small>'
  }else{
   const isIdea=p.kind==='idea'
   body=head(isIdea?'故事梗概':esc(p.refs[0]?.name||p.title+'.txt'),link('original','预览原稿','ws-cyan'),false)
    +(isIdea?`<textarea class="ws-manuscript" id="ws-idea" aria-label="故事梗概">${esc(p.idea)}</textarea><small>可补充人物和对白。按输入内容分段，生成首集英文构图预演。</small>`:`<article class="ws-manuscript">${esc(p.text)}</article>`)
    +row(link('upload','更换素材'),isIdea?link('mode:idea','修改创意','ws-cyan'):p.demo?'':link('add','继续添加','ws-cyan'))
  }
  const settings=`<label class="ws-field">项目名称<input id="ws-title" maxlength="80" value="${esc(p.title)}" ${p.mixed?'readonly':''}></label>
   <div class="ws-field">发行设置<div>英语　 ·　 仿真人　 ·　 竖屏 9:16</div><div>${p.demo?'12 集　 ·　 每集 60 秒':p.mixed?'30 集规划　 ·　 1 集可用':'第 1 集　 ·　 构图预演'}</div></div>
   ${p.mixed?'':row('<strong>需要本人确认</strong>',link('ws-check','全部免审','ws-cyan'),'ws-setting-title')+'<div class="stops">'+checksHtml()+'</div>'}
   ${note('先制作第 1 集',p.demo?'首集完成后，可选择暂停、仅制作下一集或继续整剧。':p.mixed?'沿用已有角色、原声与场景。':'本机运行模型，输出首集构图预演，未连接正式生成服务。')}`
  return panel(head(title,'<small>'+esc(p.title)+'　 /　 项目创建</small>')+sources+body,'ws-source')
   +panel(head('制作设置')+settings,'ws-settings')
   +foot(p.needsSource?'请先选择一个剧本版本':'已准备好制作第 1 集','<span class="path">'+stageKeys(p).map(i=>stageName(p,i)).join('　→　')+'</span>',btn('home','返回首页')+btn('start',p.mixed?'沿用已匹配素材':p.demo?'开始制作第 1 集':'开始首集预演','primary',!!p.needsSource))
 }
 function scriptView(){
  const zh=sourceRows(p),en=scriptLines(p)
  const pages=p.demo?[[0,2],[2,7],[7,en.length]]:Array.from({length:Math.max(1,Math.ceil(en.length/8))},(_,i)=>[8*i,8*i+8])
  const ix=p.demo?Math.min(view.chapter,pages.length-1):Math.min(view.uploadPage||0,pages.length-1),[start,end]=pages[ix]
  const place=i=>p.demo?['钟楼广场','雨夜站台','站台重逢'][i]:'第 '+(i+1)+' 页'
  const nav=panel(head('本集剧本',ib('ws-fold','collapse','折叠剧本目录'),false)
   +btn('detail',ic('history')+' v'+p.v+'　·　当前版本 '+ic('down'),'ws-version')
   +'<small>剧本文件</small>'
   +link('compare',ic('parallel')+'中英对照','selected')+link('ws-en',ic('file')+'英文改编稿')
   +link('original',ic('file')+'上传原稿')+(ready('speech')?link('transcript',ic('sound')+'对白转写稿'):'')
   +row('<small>场次目录</small>','<small>'+pages.length+' 场</small>','ws-setting-title')
   +pages.map((_,i)=>link('ws-chapter:'+i,'<small>'+pad(i+1)+'</small>'+place(i)+(p.demo?'<small>'+['00:00','00:20','00:50'][i]+'</small>':''),i===ix?'ws-now':'')).join('')
   +'<div class="ws-bottom"><strong>改编审核</strong>'+item(ic('ok')+' 英文稿已就绪','')+link('detail','查看审核记录 '+ic('outward'),'ws-cyan')+'</div>','ws-bank ws-docs')
  const speaker=(s,english=false)=>{
   const m=splitSpeaker(s)
   return m?`<small class="${english?'ws-cyan':''}">${esc(m[1])}</small>${esc(m[2])}`:esc(s)
  }
  const title='第 '+(ix+1)+' 场　 /　 共 '+pages.length+' 场'
  return (view.fold?'':nav)+panel(
   head((view.fold?ib('ws-fold','collapse','展开剧本目录'):'')+episodeName()+pill(view.preview?'已确认':'待确认'),link('detail',ic('history')+' 修改记录')+link('compare',ic('edit')+' 编辑剧本')+btn('ws-script',ic('download')+' 下载剧本'))
   +row('<span>中文修订稿</span><span class="ws-cyan">英文改编稿</span>',ib('compare','zoom','剧本对照'),'ws-coltitles')
   +`<div class="ws-lines"><div class="ws-location"><span>${pad(ix+1)}　${place(ix)}</span><span>${p.demo?'EXT. TRAIN STATION – NIGHT':'ENGLISH'}</span></div>
    ${en.slice(start,end).map((s,i)=>`<div><div>${speaker(zh[i+start])}</div>${link('line:'+(i+start),speaker(s,true))}</div>`).join('')}</div>`
   +row(btn('ws-chapter:'+(ix-1),ic('back')+' 上一场','',ix===0)+'<span>'+title+'</span>',btn('ws-chapter:'+(ix+1),'下一场 '+ic('next'),'',ix===pages.length-1),'ws-pager'),'ws-script')
 }
 function assetRows(){
  if(!p.demo)return lookImages().map((a,i)=>({...a,key:'visual:'+i,kind:a.kind||'角色',image:img(a.src,'ws-thumb')}))
  const en=scriptLines(p)
  const name=(i,f)=>{const s=splitSpeaker(en[i])?.[1];return s&&s!==f.toUpperCase()?s:f}
  return [
   ['角色','林夏 / '+name(2,'Mia'),'女主角 · 2 个形象',4,2,'visual:0'],
   ['角色','周远 / '+name(3,'Evan'),'男主角 · 1 个形象',3,8,'grid:3'],
   ['场景','雨夜站台','外景　·　夜',0,1,'visual:1'],
   ['场景','钟楼广场','外景　·　夜',0,7,'grid:0'],
   ['道具','黄铜怀表','关键道具',2,7,'visual:2']
  ].map(([kind,name,sub,i,j,key])=>({kind,name,sub,image:cell(boards[i],j,'ws-thumb'),key,src:boards[i],index:j}))
 }
 function bank(){
  if(view.fold)return ''
  const objects=assetRows(),tabs=['全部',...new Set(objects.map(a=>a.kind))]
  const groups=tabs.slice(1).map((t,k)=>{
   const group=objects.map((a,i)=>({...a,i})).filter(a=>a.kind===t)
   return `<details open class="ws-group" data-kind="${k+1}"><summary>${esc(t)} <small>${group.length}</small></summary>
    ${group.map(a=>link('ws-asset:'+a.i,a.image+'<span>'+esc(a.name)+'<small>'+esc(a.sub||a.kind)+'</small></span>'+ic('more'),a.i===view.asset&&activeKey()==='roles'?'selected':'')).join('')}</details>`
  })
  return panel(head('资产库',ib('ws-fold','collapse','折叠资产库'),false)
   +`<label>${ic('search')}<input id="ws-search" placeholder="搜索本集资产" type="search"></label><div class="ws-tabs">${tabs.map((t,i)=>link('ws-filter:'+i,esc(t),view.tab===i?'on':'')).join('')}</div>`
   +groups.join('')+'<div class="ws-bottom">'+link('library:全部','全剧资产 '+ic('outward'))+'<small>查看跨集形象与场景设定</small></div>','ws-bank')
 }
 function rolesView(){
  const i=view.asset,obj=assetRows()[i]||assetRows()[0]
  if(!obj)return panel(head('资产库')+note('本集暂无单独资产','可查看项目文档，或确认后进入分镜制作。'),'ws-full')
  const mia=i===0&&p.demo,isRole=obj.kind==='角色'
  const pics=mia&&view.detail===0?img(castPic):p.demo?cell(obj.src,view.detail===2?4:obj.index):img(obj.src)
  const desc=p.demo?['齐耳黑发，米色双排扣风衣，暗红色围巾和黑色短靴。','短黑发，深色外套，手持黑伞。','午夜车站，站台反光，暖色灯光与冷色雨幕。','钟楼位于站外广场，钟面为暖色。','黄铜表壳、复古指针与机械表芯。'][i]:obj.name
  const line=p.demo?(i===0?2:3):Math.max(0,loud()),s=scriptLines(p)[line],quote=splitSpeaker(s)?.[2]||s
  const play='voice:'+line
  const record=quote&&isRole?head('英文音色',link(play,ic('replace')+' 更换音色'),false)
   +`<section class="ws-voice">${row(['柔和','清亮','沉静'][p.voiceIndex||0]+'试读','<small>美式英语</small>')}<p>“${esc(quote)}”</p>${link('ws-listen:'+line,ic('listen')+wave(),'ws-read')}</section>`:''
  return bank()+panel(
   head((view.fold?ib('ws-fold','collapse','展开资产库'):'')+esc(obj.name)+pill(view.preview?'已确认':'待确认'),link(obj.key,ic('zoom')+' 放大查看')+btn('ws-save',ic('download')+' 下载原图'),false)
   +`<div class="ws-tabs">${(mia?['人物三视图','面部特写','服装细节']:[obj.kind+'设定']).map((s,i)=>link('ws-detail:'+i,esc(s),view.detail===i?'on':'')).join('')}</div>`
   +link(obj.key,pics,'ws-asset-pic')
   +(mia&&view.detail===0?'<div class="ws-angles"><small>正面</small><small>侧面</small><small>背面</small></div>':'')
   +head(esc(obj.kind)+'形象',link('detail',ic('history')+' 修改记录'),false)
   +`<div class="ws-looks">${(mia?['基础形象','雨夜造型']:[obj.kind+'设定']).map((s,j)=>link('ws-detail:'+(j?2:0),(mia?cell(boards[4],j?4:2):obj.image)+'<small>'+esc(s)+'　　v'+p.v+'</small>',view.detail===(j?2:0)?'selected':'')).join('')}</div>`,'ws-roles')
   +panel(head(esc(obj.kind)+'设定',ib(isRole&&p.en?'rename':'docs','edit',isRole&&p.en?'修改角色名':'项目文档'),false)+
    '<small>'+esc(obj.kind)+'信息</small><strong>'+esc(mia?'女主角　·　26 岁　·　英语':obj.name)+'</strong><small>外形与细节</small><p>'+esc(desc)+'</p>'
    +record+head('形象检查','',false)+['角度与比例','服装与配色','形象使用风险'].map(t=>row(ic('ok')+t,'<small>'+(p.demo?'已通过':'待复核')+'</small>','ws-verify')).join('')
    +link(p.demo?'ws-asset:2':'docs',(p.demo?'查看场景设定':'项目文档')+ic('arrow'),'ws-cyan ws-setting-title'),'ws-attributes')
 }
 function boardView(){
  const images=gridImages(),k=Math.min(view.group,images.length-1),n=view.shot
  if(k<0)return panel(note('暂无分镜','请先完成分镜生成。'),'ws-full')
  const src=images[k]
  const tiles=p.demo?Array.from({length:9},(_,i)=>link('ws-shot:'+i,cell(src,i)+'<span>'+pad(i+1)+'</span>'+(n===i?ic('pick'):''),i===n?'selected':'')).join(''):img(src)
  const preview=p.demo?cell(src,n):img(src)
  return bank()+panel(head((view.fold?ib('ws-fold','collapse','展开资产库'):'')+'分镜 '+pad(k+1)+'　<small>'+esc(labelAt(k))+'</small>'+pill(view.preview?'已确认':'待确认'),
   link('detail',ic('history')+' 修改记录')+ib('ws-grid','grid','九宫格')+ib('ws-list','list','分镜脚本'),false)
   +(view.mode?'<article class="ws-shot-list">'+esc(p.inputs[10]?.text||prompts.join('\n\n'))+'</article>':`<div class="ws-tiles ${p.demo?'':'single'}">${tiles}</div>`)
   +head(p.demo?'镜头 '+pad(n+1):'镜头构图',view.preview?'':ib('review-reject:'+k,'edit','退回修改'),false)
   +row('<small>视频提示词</small><p>'+esc(p.demo?prompts[k]:p.shots?.[k]?.description)+'</p>','','ws-prompt')
   +row('<small>引用资产</small>'+link('library:画面','查看角色与场景','ws-cyan'),'','ws-prompt'),'ws-story')
   +panel(head('竖屏预览　<small>9:16</small>',ib('grid:'+k,'zoom','查看整组分镜'),false)
    +link('grid:'+k,preview,'ws-portrait')
    +(p.demo?'<div class="ws-controls">'+ib('ws-shot:'+((n+8)%9),'back','上一镜')+pad(n+1)+'　/　09'+ib('ws-shot:'+((n+1)%9),'next','下一镜')+'</div>':''),'ws-preview')
   +panel(row('本集分镜 <small>'+images.length+' 组</small>','<small>第 1 集</small>')+strip('ws-group'),'ws-strip-panel')
 }
 function wave(){
  return '<span class="ws-wave">'+Array.from({length:56},(_,i)=>'<i style="height:'+Math.round(Math.abs(Math.sin(i*89)*Math.cos(i*.12))*76+21)+'%"></i>').join('')+'</span>'
 }
 function sceneView(){
  const k=p.node
  const action=link('detail','查看执行详情 '+ic('outward'),'ws-cyan')
  const info=(title,rows,tip='',sub='')=>panel(head(title,'<small>当前版本 v'+p.v+'</small>')+rows.map(([t,d,z],i)=>item(t,d,z||'<small>'+(i<rows.length-1?'已核对':'处理中')+'</small>')).join('')+(tip?note(tip,sub):'')+action,'ws-info')
  const main=(title,content)=>panel(head(title,'<small>第 '+episode()+' 集　 /　 '+episodeName()+'</small>')+content,'ws-process')
  const lines=(s)=>'<article class="ws-readout">'+esc(s)+'</article>'
  const text=sourceRows(p),en=scriptLines(p)
  const audit=k==='audit'
  if(k==='repair')return reviewUI.progress()
  if(k==='mixdown'||k==='subs'){
   const audio=k==='mixdown'
   const language=scriptLines(p)
   const rows=audio?[2,3].map(i=>item(esc(splitSpeaker(language[i])?.[1]||'角色'),esc(language[i]),link('ws-listen:'+i,ic('listen')))+wave()).join('')+item('雨夜站台','环境声与对白',link('sound','试听混音','ws-cyan'))+wave()
    :demoCueSlots.map(([t,end,i])=>item(time(t)+' – '+time(end),esc(language[i]),link('clip:'+Math.floor(t/10),'预览','ws-cyan'))).join('')
   return panel(head(tasks[k][2],'<small>第 '+episode()+' 集　 /　 9:16　·　60 秒</small>')+player(p,'ws-player')+strip('clip')+wave(),'ws-movie')
    +panel(head(audio?'本集音轨':'字幕列表')+rows+note(audio?'口型与音量同步':'对齐英文音轨','示例沿用同一份首集预演。'),'ws-process')
  }
  if(k==='speech')return main('对白转写',hero()+wave()+lines(p.demo?pairs.slice(2,4).map(r=>r[0]).join('\n'):p.inputs[1]?.text||'正在从原片识别中文对白…'))
   +info('转写设置',[['原片语言','中文（普通话）'],['分辨说话人',p.demo?'林夏、周远':'按对白分段'],['保留时间码','按原片时间对齐']],'按角色转写','保留原始时间码，方便对照原片。')
  if(k==='parse')return main('整理中文剧本',lines(p.inputs[1]?.text||p.text))+info('场次目录',[['对白转写','已识别原片'],['按场次分段','保留对白顺序'],['生成中文稿','整理人物与情节']])
  if(['audit','rewrite','recheck'].includes(k)){
   const problem=text.find(t=>t.includes('待改写'))||text[0]||''
   return main(audit?'改编审核':'局部改写与复审',(p.demo?cell(boards[0],7,'ws-banner'):'')+head(p.demo?'第 2 场　 /　 时间线冲突':'中文原稿',pill(k==='recheck'?'已修订':p.risk?'待修改':'审核中'),false)
    +lines(p.demo?'末班车十一点就开走了。可现在才十点半。':problem)
    +note(audit?'审核范围':'局部修订',p.demo?'末班车十一点就开走了。现在已经过了零点。':esc(p.inputs[4]?.text?.slice(0,200)||'仅识别明确标记的段落，请另行核实授权和合规性。')))
    +info(audit?'审核结果':'复审记录',[['内容风险','检查原稿'],['剧情逻辑',p.risk?'有段落需要复核':'暂无改写标记'],['文化适配','核对角色称谓']],'保留原稿','仅改写标记段落，可在项目文档查看。')
  }
  if(k==='translate')return main('翻译与校对',text.slice(0,8).map((s,i)=>'<div class="ws-translation">'+lines(s)+lines(en[i]||'翻译中…')+'</div>').join(''))+info('校对清单',[['角色译名','核对人物称谓'],['动作描述','保留原场次与镜头顺序'],['英文对白','核对语义与节奏']])
  if(k==='cast'||k==='look'){
   const refs=references(p)
   const preview=lookImages()[0]?.src||media(refs[0]?.key)
   const assets=assetRows()
   return main(k==='cast'?'拆解英文剧本':'生成视觉资产',(k==='look'&&preview?img(preview,'ws-picture'):lines(p.en||p.plan?.summary||'正在提取角色、场景和道具。'))+(p.demo?strip('ws-rough'):''))
    +info(k==='cast'?'主体识别':'生成进度',assets.length?assets.map(a=>[a.image+esc(a.name),esc(a.kind)]):[['参考图',refs.length+' 项'],['角色与场景','从本集提取'],['道具','按需生成']],'优先复用参考素材','角色、场景与道具将保存至本集资产库。')
  }
  if(k==='shots'||k==='grid'){
   const readyGrid=gridImages()
   const body=k==='grid'&&readyGrid.length?link('grid:4',img(readyGrid[4]||readyGrid[0],'ws-picture'),'ws-picture-button'):p.demo?
    prompts.map((s,i)=>row(still(i,'ws-thumb')+'<div>'+pad(i+1)+'　'+titles[i]+'<small>'+s+'</small></div>','<small>10 秒</small>','ws-item ws-line')).join(''):lines(p.inputs[10]?.text||p.en||'正在编排镜头。')
   return main(k==='shots'?'分镜脚本':'九宫格分镜',body)+info('连贯性检查',[['服装与形象','统一角色设定'],['动作衔接','镜头间位移'],['场景光线','光影连续性']],'镜头提示词',esc(p.demo?prompts[4]:p.shots?.[0]?.description||'根据本集场景生成'))
  }
  return main(esc(tasks[k]?.[2]),lines(tasks[k]?.[3]))+info('执行详情',[['当前阶段',esc(stateLabel(p))]])
 }
 function episodePlayer(){
  const k=p.node,waiting=k==='decide'&&!view.preview,mixed=k==='mixed',final=['final','done','docs'].includes(k)
  const title=mixed?'已匹配原片':waiting?(p.episode===1?'首集':'第 '+p.episode+' 集')+(p.demo?'成片':'预演'):final?'整剧预览':tasks[k][2]
  const ext=p.demo?'60 秒':mixed?'已有素材':time(p.seconds||0)
  const play=k==='join'&&!p.completed?'<div class="ws-joining">'+still(4)+pill('正在拼接首集')+'</div>':player(p,'ws-player')
  const right=mixed?'已有成片':waiting?'制作范围':final?'选集预览':k==='qa'?'质检进度':'剧集队列'
  const check=mixed?item('已完成','第 1 集　 ·　 弃盟')+note('缺少其余 29 集','仅已匹配素材可预览与下载。')+link('original','查看剧本','ws-cyan')
   :head(waiting?'本集检查':final?'成片检查':'当前制作范围','',false)
   +item('画面与声音',p.demo?'60 秒分镜预演':'本机合成',p.completed&&p.inputs[14]?.audio||p.demo?link('sound','查看','ws-cyan'):'')
   +item('英文字幕',p.demo?'英文对白与字幕':'本机生成',p.completed?link('subtitles','查看','ws-cyan'):'')
   +item('角色与场景','沿用已确认设定',link('library:画面','查看','ws-cyan'))
   +row(p.demo&&waiting?(p.completed===2?btn('review-trial','查看第 3 集试片'):'')+btn('next','仅制作第 '+(p.completed+1)+' 集'):'',waiting?link('reject','退回修改','ws-cyan'):'','ws-choice')
   +(p.en?link('compare','中英剧本对照','ws-cyan'):'')
   +'<small>'+(p.demo?'演示流程，各集共用首集预演。':'仅生成首集构图预演。')+'</small>'
  return panel(head(title,'<small>第 '+episode()+' 集　 /　 竖屏 9:16　 ·　 '+ext+'</small>')+play+(!mixed?strip(p.completed?'clip':'grid'):''),'ws-movie')
   +panel(head(right)+episodes(p)+check,'ws-play-info')
 }
 function delivery(){
  const inProgress=p.node==='docs'
  const files=[
   ['images','英文封面','竖版海报　·　JPG','poster'],['doc','双语剧名',p.title+' / Echoes at Midnight','copy'],['language','发行简介与标签','中英文文案　·　TXT','copy'],
   ['film','分集成片','首集预演　·　MP4','play'],['images','人物与场景资产图','角色设定与场景　·　PNG','library:画面'],
   ['shield','版权认证书','授权记录样本　·　未签发','pdf:0'],['files','制作声明','制作与版本记录样本　·　PDF','pdf:1']
  ]
  const rows=files.map(([n,t,d,a],i)=>{
   const pending=inProgress&&i>=5
   return btn(pending?'detail':a,'<small>'+pad(i+1)+'</small>'+ic(n)+'<span>'+t+'<small>'+d+'</small></span><em>'+(pending?'生成中':'已核对')+'</em>'+ic('next'),'ws-link ws-line ws-file-row')
  }).join('')
  const review=panel(head(inProgress?'交付文件':'验收清单','<small>Echoes at Midnight　 /　 12 集</small>')+rows,'ws-review')
  const info=panel(head(inProgress?'文件核验':'验收详情','<small>'+esc(p.title)+'</small>')+
   '<div class="ws-small-player">'+player(p,'ws-player')+link('poster','<span class="poster"></span>')+'<div>'+(inProgress?'正在打包交付文件':'7 项交付物已核对')+'<small>各集共用首集预演</small></div></div>'
   +episodes(p)+item('英文剧本','双语对照与角色译名',link('compare','查看','ws-cyan'))+item('英文字幕','首集英文对白',link('subtitles','查看','ws-cyan'))+item('英文音轨','英语配音',link('sound','查看','ws-cyan'))+note('制作人验收','验收将记录制作人与版本。证书为演示样本，未正式签发。')+link('ws-watch','查看整剧预览','ws-cyan'),'ws-review-info')
  return review+info
 }
 function posterView(){
  const done=p.node==='done'
  return panel(head(done?'整剧交付包':'发行物料','<small>Echoes at Midnight　 /　 12 集</small>')
   +'<div class="ws-cover">'+link('poster',cell(boards[4],2)+'<span>E C H O E S<br><small>at Midnight</small></span>','ws-cover-image')+
    '<div><small>英文剧名</small><h3>Echoes at Midnight</h3><small>英文简介</small><p>'+esc(release.split('\n\n').at(-1))+'</p><small>中文简介</small><p>'+intro+'</p>'+pill('Mystery')+pill('Romance')+pill('12 episodes')+link('play','预览成片','ws-cyan')+'</div></div>','ws-release')
   +panel(head(done?'交付记录':'发行设置','<small>'+esc(p.title)+'</small>')+pill(done?'已验收':'生成中')+
    item('成片与音轨','首集预演　·　MP4',link('play','查看','ws-cyan'))+item('英文剧本','双语对照',link('compare','查看','ws-cyan'))+
    item('字幕与物料','英文字幕与发行文案',link('subtitles','查看','ws-cyan'))+
    item('制作人',esc(p.creator||'Mia Chen')+'　·　v'+p.v,link('detail','查看','ws-cyan'))+item('授权与制作记录',done?'2 份演示样本':'待生成',link('docs','查看','ws-cyan'))+
    note(done?'已保存至我的作品':'正在检查发行素材',done?'可随时返回作品中重新下载。':'发行文案和封面将随交付包导出。'),'ws-info')
 }
 function overview(){
  const stage=currentStage(p),page=view.page||0,first=page*5
  const bar=panel('<div>'+head(esc(p.title),p.demo?'<small>Echoes at Midnight</small>':'',false)+
   row(ic('film')+types[p.kind]+ic('globe')+' 英语 '+ic('user')+' 仿真人　 ·　 9:16')+
   '<p>'+esc(stateLabel(p))+'　'+p.completed+' / '+p.total+' 集</p><progress max="'+p.total+'" value="'+Math.max(p.completed,1)+'"></progress></div>'+(p.demo?cell(boards[5],8):still(0)),'ws-summary')
  const steps=panel(head('第 '+episode()+' 集　 /　 '+episodeName()+pill(stateLabel(p)),btn('ws-back','继续制作','primary'),false)
   +'<div class="ws-steps">'+stageKeys(p).map((n,i)=>link('ws-stage:'+['script','script','roles','board','decide','final'][n],(stage>n?ic('ok'):pad(i+1))+' '+stageName(p,n),stage===n?'selected':'')).join('')+'</div>')
  const list=Array.from({length:Math.min(p.total-first,5)},(_,j)=>{
   const i=j+first+1,completed=i<=p.completed,now=episode()===i
   return btn(now?'ws-back':'ep:'+i,'<span>第 '+i+' 集</span><span>'+esc(p.title)+'　'+pad(i)+'</span><span>'+(now?esc(stateLabel(p)):completed?'已完成':'待制作')+'</span><span>'+(now?'继续制作':completed?'观看成片':'等待制作')+'</span>','ws-project-row '+(now?'selected':''),!completed&&!now)
  }).join('')
  const files=assets().slice(0,5).map(tile).join('')||'<small>制作完成后会在这里显示。</small>'
  return bar+steps+panel(head('剧集管理','<small>共 '+p.total+' 集</small>')+list+
   row('<small>每页 5 集</small>',btn('ws-page:'+(page-1),'上一页','',!page)+btn('ws-page:'+(page+1),'下一页','',first+5>=p.total)),'ws-management')
   +panel(head('本集成果',link('docs','项目文档 '+ic('outward')))+files,'ws-results')
 }
 function renderHTML(){
  if(p.node!==lastNode){
   if(p.node==='repair'||lastNode==='repair'||p.status==='issue'||p.status==='error')reset()
   if(!view.preview)view.mode=0
   lastNode=p.node
  }
  const setup=screen==='setup'
  let cls='ws-duo',body=''
  if(setup)body=setupView()
  else if(view.preview==='home'){body=overview();cls='ws-overview'}
  else if(['error','issue'].includes(p.status)){
   const issue=p.status==='issue'
   body=panel(head(issue?'自修一次仍未通过':'当前步骤已暂停')+note('异常详情',esc(p.error||'仅所选片段暂停，其余已完成的内容均已保留。'))+row(btn('works','稍后处理'),btn(issue?'reject':'retry',issue?'重新指定修改范围':'重试当前步骤','primary')),'ws-full exception')
  }else{
   const k=view.preview||p.node
   if(k==='script'){cls='ws-two';body=scriptView()}
   else if(k==='roles'){cls='ws-three';body=rolesView()}
   else if(k==='board'){cls='ws-four';body=boardView()}
   else if(k==='done'||k==='promo')body=posterView()
   else if(k==='docs'||k==='final'){cls+=' accept';body=view.mode===2?episodePlayer():delivery()}
   else if(['decide','join','batch','compose','mixed','qa'].includes(k))body=episodePlayer()
   else body=sceneView()
   body+=taskFoot()
  }
  return `<div class="workspace">${railHTML()}${headerHTML()}<main class="ws-main ${cls} ${view.fold?'ws-fold':''} ${setup?'entry setup':'stageBody'}" data-node="${p.node||'setup'}" data-status="${p.status||'setup'}">${body}</main></div>`
 }
 function filterBank(){
  const query=$('#ws-search')?.value.toLowerCase().trim()||''
  all('.ws-group').forEach(g=>{
   const rows=[...g.querySelectorAll('button')]
   rows.forEach(n=>n.hidden=!n.textContent.toLowerCase().includes(query))
   g.hidden=!!(view.tab&&+g.dataset.kind!==view.tab)||rows.every(n=>n.hidden)
   if(query)g.open=true
  })
 }
 document.addEventListener('input',e=>{if(e.target.id==='ws-search')filterBank()})
 document.addEventListener('change',e=>{
  if(e.target.id==='ws-idea'&&screen==='setup'){p.idea=e.target.value;draftsHome.idea=p.idea}
  if(e.target.id==='ws-title'&&screen==='setup'){
   p.title=e.target.value.trim()||p.title;e.target.value=p.title
   $('.workspace .ws-project').textContent=p.title
   $('.ws-source>.ws-head .ws-end small').textContent=p.title+'　 /　 项目创建'
  }
  if(e.target.matches('.workspace [name=stop]'))syncChecks()
 })
 function syncChecks(){
  p.stops=all('.workspace [name=stop]:checked').map(n=>n.value)
  $('.workspace [data-a="ws-check"]').textContent=p.stops.length?'全部免审':'全部确认'
 }
 function inspect(stage){
  if(stage===current()||stage===view.preview){view.preview='';return}
  if(stage==='home'){view.preview=stage;return}
  if(p.status==='error'||p.status==='issue')return toast('请先处理当前异常')
  if(p.mixed)return stage==='roles'?act('library:画面'):stage==='script'?act('original'):toast('整剧缺件，暂不可验收')
  if(stage==='script'&&p.en&&p.kind==='en')return act('compare')
  if(!ready(stage)||stage==='decide'&&!p.completed)return toast('该阶段尚未完成，请先继续当前任务')
  view.preview=stage
 }
 async function action(a,b,el){
  const i=Number(b)
  switch(a){
   case 'ws-back':if(!view.preview&&!view.mode)return go(screen==='setup'?'home':'projects')
    view.preview='';view.mode=0;break
   case 'ws-stage':if(screen==='setup')return toast('请先开始制作');view.mode=0;view.tab=0;inspect(b);break
   case 'ws-episodes':return p.completed?pop('选择剧集',episodes(p)):toast('还没有可播放的剧集')
   case 'ws-log':return toast('开始制作后可查看执行详情')
   case 'ws-check':{const next=!p.stops.length;all('.workspace [name=stop]').forEach(n=>n.checked=next);return syncChecks()}
   case 'ws-source':
    p.kind=b;p.text=p.alternatives[b].join('\n')
    p.en=b==='en'?cleanScriptRows(p.text,false).join('\n'):''
    p.needsSource=false;p.stops=Object.keys(checks).filter(k=>pathFor(p).includes(k))
    break
   case 'ws-input':
    if(p.alternatives?.[b])return action('ws-source',b)
    if(b===p.kind)return
    if(b==='idea')return act('mode:idea')
    if(!p.demo&&!p.mixed)return act('upload')
    return act('sample:'+b)
   case 'ws-fold':view.fold=!view.fold;break
   case 'ws-en':return asText('英文改编稿',p.en)
   case 'ws-script':return download(new Blob([p.en],{type:'text/plain;charset=UTF-8'}),p.title+'-英文剧本.txt')
   case 'ws-chapter':if(p.demo)view.chapter=i;else view.uploadPage=i;break
   case 'ws-asset':view.asset=i;view.detail=0;view.mode=0
    if(activeKey()==='board')view.preview=current()==='roles'?'':'roles'
    break
   case 'ws-filter':view.tab=i;el.parentNode.querySelectorAll('button').forEach(t=>t.classList.toggle('on',t===el));return filterBank()
   case 'ws-detail':view.detail=i;break
   case 'ws-save':{
    const obj=assetRows()[view.asset],src=p.demo&&view.asset===0&&!view.detail?castPic:obj.src
    return download(await fetchBlob(src),obj.name.replaceAll('/','-')+(p.demo?'.png':'.jpg'))
   }
   case 'ws-listen':return speak(scriptLines(p)[i]||'',p.voiceRate||1,[1,1.2,.84][p.voiceIndex||0])
   case 'ws-watch':view.mode=view.mode===2?0:2;break
   case 'ws-page':view.page=i;break
   case 'ws-list':view.mode=1;break
   case 'ws-grid':view.mode=0;break
   case 'ws-shot':view.shot=i;break
   case 'ws-group':view.group=i;view.shot=2;break
   case 'ws-rough':return asText(titles[i],prompts[i])
   case 'ws-setup-docs':return p.text?act('original'):toast('开工后生成项目文档')
   case 'ws-setup-ai':return pop('开工设置','<p>确认项目名称和审核节点后开始制作。首集完成后可决定下一步制作范围。</p>')
  }
  pauseAll();render();if(view.tab)filterBank()
 }
 return {render:renderHTML,action,reset}
})()
