// Standalone tools keep their drafts and outputs separate from production projects.
const toolUI=(()=>{
 const names=['剧本反推','剧本审核','剧本翻译','剧本拆解','资产生成','剧壳制作']
 const inputs=['视频素材','剧本素材','中文剧本','剧本素材','生成设置','发行资料']
 const hints=['从原片提取分场剧本、人物对白和时间码','检查剧情逻辑、内容风险和北美文化适配','将中文剧本改编为自然的英文对白','整理剧本中的角色、场景和道具','生成仿真人角色三视图或场景设定图','制作英文发行封面、剧名、简介和标签']
 const outputs=['反推剧本','审核报告','译稿对照','拆解清单','设定图预览','剧壳预览']
 const categories=['角色','场景','道具'],risks=['内容风险','剧情逻辑','文化适配']
 const guide=['把视频还原成剧本','检查剧本里的问题','让英文对白更自然','按场次整理制作清单','从剧本中选择一个角色','为短剧制作英文发行资料']
 const details=['上传原片后，可按时间码查看每场戏的动作和对白。','上传或粘贴剧本，逐条查看问题原文、所在场次和修改建议。','添加中文剧本后，可逐场对照原文和英文译稿。','添加剧本后，可查看角色关系、出场位置和关联道具。','上传剧本并选择角色，即可生成正面、侧面和背面设定图。','添加剧本或剧情简介，生成封面、英文剧名、简介和题材标签。']
 const poster=art('ef90508383e25221'),tower=art('e3bd709dd4bf44cc'),royals=art('8eb18eb185115054'),mia=art('ac3a1a80d1e841a1')
 const icons={video:'359cbdacf4b81748',
 play:'7e4674b8cc37edc7',
 eye:'4d204aa5d294afaf',
 history:'e088abd1f503ca74',
 replaceVideo:'852b0207a40629a5',
 edit:'4ad5087c2820bbdc',
 ok:'e4712a1b913a286d',
 back:'eba7580feab5b2d9',
 upload:'a833021fe82672ef',
 shield:'74eb8fbf03bfb315',
 file:'92e73bdc2a4c9c3f',
 replace:'77f3d1c031b54e8b',
 note:'c8a3f789085d264a',
 copy:'d36ae3a512d4eb19',
 person:'ab5eb1e548876942',
 pin:'6af849471cee2e84',
 box:'ced4f49c823d988b',
 add:'2d5ec81e9727d0cd',
 pencil:'0ba6c0a14d58d3ed',
 zoom:'417ad0c070b27bd6',
 plus:'28abba26b7597e79',
 more:'36066287f7088ab3',
 copyText:'d1badd4af217f207',
 playSmall:'1236afc343ac94d5',
 arrow:'8c47905ff801201a',
 shieldSmall:'243e3eee0a12283d',
 personSmall:'f1736cfdbea7e756',
 pinSmall:'3911860479f80e1c',
 boxSmall:'53dc5013b38c243e',
 search:'b9cf1782bc1c64d1',
 download:'41a876394db94134',
 redo:'9d6ef0064c54d898',
 menu:'46a097b469e476c5',
 shieldRow:'4b85689d381633c8',
 personRow:'a472eaf7596ae135',
 pinRow:'45fdd9c7ba118358',
 boxRow:'fcd65a390218303a',
 left:'9f1f7f3cac014818',
 right:'fa9152259a17ca45',
 playRow:'1236afc343ac94d5'}
 const glyph=k=>img(resource('art/'+icons[k]+'.svg'),'tk-icon')
 const button=(a,t,c='',disabled=false)=>btn('tool-'+a,t,c,disabled)
 const control=(a,k,label)=>'<button class="tk-iconBtn" title="'+esc(label)+'" aria-label="'+esc(label)+'" data-a="tool-'+a+'">'+glyph(k)+'</button>'
 const plain=(t,c='')=>'<span class="'+c+'">'+esc(t)+'</span>'
 const blank=i=>({i,mode:0,flavor:i===2?1:0,choice:'',notes:'',text:'',fileName:'',checks:[true,true,true],covers:[],tab:0,settings:0})
 const states=names.map((_,i)=>blank(i))
 const drafts=[]
 const state=()=>states[toolIndex]
 let records=[],filter=-1,query='',days=0,page=0,loading=true,failed=false
 const previews=new Map()
 function url(blob){
  if(typeof blob==='string')return blob
  if(!previews.has(blob))previews.set(blob,URL.createObjectURL(blob))
  return previews.get(blob)
 }
 function leave(){for(const u of previews.values())URL.revokeObjectURL(u);previews.clear()}
 // Metadata and blobs share a transaction. Never add a tool job to the projects store.
 const dbReady=new Promise(resolve=>{
  const rq=indexedDB.open('inkreel-tools',1)
  rq.onupgradeneeded=()=>rq.result.createObjectStore('results',{keyPath:'id'})
  rq.onsuccess=()=>resolve(rq.result)
  rq.onerror=()=>resolve(null)
 }).catch(()=>null)
 async function store(method,...args){
  const conn=await dbReady
  if(!conn)throw Error('浏览器存储不可用')
  return new Promise((ok,fail)=>{
   const t=conn.transaction('results',method==='getAll'?'readonly':'readwrite')
   const r=t.objectStore('results')[method](...args)
   t.oncomplete=()=>ok(r.result)
   t.onabort=()=>fail(t.error)
  })
 }
 const sorted=()=>records.sort((a,b)=>b.time-a.time)
 const hydrated=store('getAll').then(rows=>{records=rows;sorted()}).catch(()=>failed=true).finally(()=>{
  loading=false
  if(screen==='records')render()
 })
 const summary=()=>records.map(({id,title,time,i})=>({id,title,time,type:names[i]}))
 async function saveRecord(s,r){
  await hydrated
  try{
   await store('put',r)
   records=records.filter(row=>row.id!==r.id)
   records.unshift(r);sorted()
   s.saved=true
  }catch{s.saved=false}
  if(screen==='records'||screen==='tool'&&s===state())render()
 }
 const lines='<b class="tk-lines">'+[55,95,78,86,65].map(w=>'<i style="width:'+w+'%"></i>').join('')+'</b>'
 function illustration(i,size=0){
  const card=(v,n)=>'<span class="tk-card tk-side'+n+'">'+v+'</span>'
  const variant=['','Small','Row'][size]
  const inner=[
   [img(mia,'tk-mia')+glyph('play'+variant),lines],
   [lines,glyph('shield'+variant)],
   ['文','A'],
   [lines,...['person','pin','box'].map(k=>glyph(k+variant)+'<b></b>')],
   [img(tower,'tk-tower'),img(castPic,'tk-cast')],
   [img(boards[1],'tk-board'),img(royals),img(poster)]
  ]
  return '<span class="tk-art tk-art'+i+'" aria-hidden="true">'+inner[i].map(card).join('')+'</span>'
 }
 function tabs(labels,cur,a,seg=false){
  return '<div class="'+(seg?'tk-seg':'tk-tabs')+'">'+labels.map((t,i)=>button(a+':'+i,esc(t),cur===i?'on':'')).join('')+'</div>'
 }
 function field(label,html,c=''){return '<div class="tk-field '+c+'"><div>'+esc(label)+'</div>'+html+'</div>'}
 function select(label,values,val,key='settings',disabled=false){
  return field(label,'<select data-tk="'+key+'" aria-label="'+esc(label)+'" '+(disabled?'disabled':'')+'>'+values.map((v,j)=>'<option '+(val===j?'selected':'')+' value="'+j+'">'+esc(v)+'</option>').join('')+'</select>')
 }
 function options(s,label,labels){
  return field(label,'<div class="tk-options">'+labels.map((v,j)=>'<label><input type="checkbox" data-tk="check" value="'+j+'" '+(s.checks[j]?'checked':'')+'>'+v+'</label>').join('')+'</div>')
 }
 function notes(s,label,placeholder){
  return field(label,'<textarea data-tk="notes" aria-label="'+label+'" maxlength="1000" placeholder="'+placeholder+'">'+esc(s.notes)+'</textarea>','tk-notes')
 }
 const canRun=s=>!s.busy&&(s.i===0?!!(s.video||s.sample):s.mode===2?!!s.ref:!!s.text.trim())&&s.checks.some(Boolean)
 function cta(s){
  const re=!!s.result
  if(!re&&s.i===4&&!s.sample&&(s.text||s.ref))return s.flavor?'生成场景构图稿':'生成角色构图稿'
  return s.busy?'处理中…':re?['重新反推','重新审核','重新改编','重新拆解','重新生成','重新制作'][s.i]:
  ['开始反推','开始审核','开始翻译','开始拆解',s.flavor?'生成场景设定图':'生成角色三视图','制作剧壳'][s.i]
 }
 function drop(s){
  const video=s.i===0,picture=s.mode===2
  if(video&&(s.video||s.sample)){
   return '<div class="tk-video"><video controls playsinline preload="metadata" src="'+esc(s.sample?resource('echo.mp4'):url(s.video))+'"></video><div class="tk-flex"><div>'+plain(s.fileName)+'<small>'+(s.sample?'示例视频':(s.video.size/1048576).toFixed(1)+' MB')+'</small></div>'+button('pick',glyph('replaceVideo')+'替换视频')+'</div></div>'
  }
  if(s.mode===1)return '<textarea class="tk-text" aria-label="输入素材" data-tk="text" placeholder="'+(s.i===5?'填写剧情简介':s.i===4?'输入'+categories[s.flavor]+'描述':'粘贴剧本文本')+'">'+esc(s.text)+'</textarea>'
  if(picture?s.ref:s.fileName)return button('pick',(picture?img(url(s.ref)):'<span>'+glyph('file')+'</span>')+'<div>'+plain(s.fileName)+'<small>'+(picture?'参考图片':esc(s.fileName.split('.').pop().toUpperCase())+'　·　'+s.text.length.toLocaleString()+' 字')+'</small></div>'+glyph('replace'),'tk-file')
  return button('pick',glyph(video?'video':'upload')+'<span><em>上传'+(video?'视频':picture?'参考图':'剧本')+'</em> 或拖放文件到这里</span><small>'+(video?'MP4、MOV、WebM':picture?'JPG、PNG':'TXT、DOCX、MD、SRT')+'</small>','tk-drop')
 }
 function setupFields(s){
  const i=s.i
  const actions=['上传文件','粘贴文本']
  const mode=i===5?['上传剧本','填写剧情简介']:i===4?['上传剧本','文字描述','参考图片']:actions
  const group=t=>tabs(t,s.flavor,'flavor',true)
  const switches=tabs(mode,s.mode,'mode',true)
  let html=i===0?'':i===4?group(['角色生成','场景生成'])+field('素材来源',switches):switches
  html+=drop(s)
  if(!i)html+=select('原片语言',['自动识别','中文（普通话）'],s.settings)+options(s,'提取内容',['人物对白','场景动作','时间码'])
  if(i===1)html+=select('目标发行地区',['北美'],0)+options(s,'审核范围',risks)+notes(s,'补充要求（选填）','例如，重点检查人物时间线和称呼是否前后一致。')
  if(i===2)html+=select('目标语言',['英语（美国）'],0)+field('改编方式',group(['忠实翻译','本地化改编']))+notes(s,'改编要求（选填）','例如，保留原剧悬疑感，人物对白简短、口语化。')
  if(i===3)html+=options(s,'拆解类型',categories)+select('拆解范围',['完整剧本','首场'],s.settings)+field('同名项处理',group(['合并相同条目','按场次保留']))+'<small>'+(s.flavor?'每场戏单独统计出场内容。':'同名条目将合并为一条记录。')+'</small>'
  if(i===4){
   const t=categories[s.flavor],choices=s.mode===0&&s.text?elements(s.text)[s.flavor].map(v=>v.name):[]
   if(s.mode===0)html+=select('选择'+t,choices.length?choices:[s.text?'依据全文构图':'上传后自动识别'+t],s.settings,'settings',!choices.length)
   html+=notes(s,s.result?t+'描述':'补充描述（选填）',s.flavor?'可补充地点、色调、天气和时间。':'可补充年龄、发型、服装和人物气质。')
  }
  if(i===5){
   const refs=s.sample?[royals,tower]:s.covers
   html+=field('封面参考图（选填）','<div class="tk-covers">'+refs.map((b,j)=>button('remove:'+j,img(url(b),(s.sample?'tk-sample-ref':'tk-preview')+j,'移除参考图'),'tk-ref')).join('')+(refs.length<3?button('cover',glyph(refs.length?'more':'plus')+'<span class="tk-sr">添加封面参考图</span>','tk-add'):'')+(!refs.length?'<div>上传角色或场景图片<small>JPG、PNG</small></div>':'')+'</div>')+select('封面比例',['竖版　2 : 3','竖版　9 : 16','方形　1 : 1'],s.settings)+notes(s,'创作要求（选填）','例如，封面突出人物冲突，简介保留结局悬念。')
  }
  if(!s.sample&&(s.video||s.text||s.ref)){
   const info=['本机分析前 60 秒的中文对白与画面变化，动作细节需人工核对。','本机仅检查改写标记、相邻重复和常见称谓，补充要求供复核时参考。','本机中译英，改编要求作为校对备注保留。','按剧本场次、对白署名和道具关键词整理。','本机输出构图草图，参考图模式使用原图裁切。','本机使用开头片段生成英文初稿，创作要求供人工编辑时参考。']
   html+='<small class="tk-local-note">'+info[i]+'</small>'
  }
  return html
 }
 function settings(s){
  return '<div class="tk-section tk-left tk-left'+s.i+'"><fieldset '+(s.busy?'disabled':'')+'><h3>'+inputs[s.i]+'</h3>'+setupFields(s)+'</fieldset><div class="tk-bottom"><div class="tk-flex"><small>预计消耗</small><small data-cost>'+(canRun(s)?'本机处理，不扣积分':'添加素材后估算')+'</small></div>'+button('run',cta(s),'primary',!canRun(s))+'</div></div>'
 }
 function elements(text,perScene=false,first=false){
  const result=[[],[],[]],maps=result.map(()=>new Map())
  let sceneNo=0
  function add(k,name,line){
   const id=name+(perScene?'@'+(sceneNo||1):'')
   let item=maps[k].get(id)
   if(!item){
    item={name,detail:line,location:[]};maps[k].set(id,item);result[k].push(item)
   }
   if(item.location.at(-1)!==(sceneNo||1))item.location.push(sceneNo||1)
  }
  for(const line of cleanScriptRows(text)){
   const place=line.match(/^(?:第.{1,5}场\s*|内景|外景|场景|地点|EXT\.|INT\.)[\s：:·-]*(.+)/i)
   if(place){
    if(first&&sceneNo)break
    sceneNo++
    add(1,place[1],line)
   }
   const speaker=matchChineseSpeaker(line)
   if(speaker&&!place)add(0,speaker[1].trim(),speaker[2])
   for(const [name,re] of props)if(new RegExp(re,'i').test(line))add(2,name,line)
  }
  if(!result[1].length)for(const [name,,,re] of environments)if(new RegExp(re,'i').test(text))add(1,name,'根据剧本关键词提取')
  return result
 }
 function audit(s){
  const issues=[]
  const add=(type,level,title,lineno,line,tip)=>{if(s.checks[type])issues.push({type,level,title,lineno,line,tip})}
  let last=''
  cleanScriptRows(s.text).forEach((line,i)=>{
   if(/【待改写】|【待授权台词】/.test(line))add(0,2,'待人工复核',i+1,line,'请确认标注段落的授权或修改情况。')
   if(line===last)add(1,1,'连续重复',i+1,line,'核对前后两行是否有意重复。')
   if(/叔叔|阿姨|大爷|舅舅|师傅/.test(line))add(2,0,'称呼可能引起误解',i+1,line,'请根据角色实际关系选择英语称谓。')
   last=line
  })
  return issues
 }
 const demoText='外景 · 车站广场 · 夜\n林夏：那封信上只写了一个时间，再等十二点。\n外景 · 站台 · 夜\n林夏听到身后的脚步声，猛地回头。一个撑着黑伞的男人站在雨里。\n沈砚：你终于来了。\n林夏：我等了你整整十年。你就只想跟我说这个？\n外景 · 站台雨棚下 · 夜\n沈砚：看好这块表。它只会再走一次。'
 function sampleData(i){
  if(!i)return [
   [0,12,'车站广场　·　外景　·　夜','雨水淌过钟楼的石阶。林夏穿着米色风衣，攥着一枚怀表走进车站。','林夏（独白）','那封信上只写了一个时间，再等十二点。'],
   [12,34,'站台　·　外景　·　夜','林夏听到身后的脚步声，猛地回头。一个撑着黑伞的男人站在雨里。','沈砚','你终于来了。'],
   [34,60,'站台雨棚下　·　外景　·　夜','沈砚合上黑伞，将一枚一模一样的怀表放进林夏手心。','林夏','这块表……你从哪儿拿到的？']]
  if(i===1)return [{type:1,level:1,title:'时间线冲突',lineno:18,line:'末班车十一点就开走了。可现在才十点半。',tip:'前文的钟楼已经敲响午夜十二点。建议将后半句改为 “现在已经过了零点”。'},{type:2,level:0,title:'称谓容易引起误解',lineno:27,line:'沈叔叔，您还记得我吗？',tip:'两人并无亲属关系。英文对白可用 “Mr. Shen” 代替 “Uncle Shen”，保留疏离感。'}]
  if(i===2)return [['零点回声','Midnight Echo'],['第 2 场　外景 · 车站站台 · 夜\n林夏听到身后传来脚步声，猛地回头。一个撑着黑伞的男人站在雨里。','SCENE 2　EXT. STATION PLATFORM – NIGHT\nMia hears footsteps and spins around. A man stands in the rain under a black umbrella.'],['沈砚\n你终于来了。','ETHAN\nYou made it.'],['林夏\n我等了你整整十年。你就只想跟我说这个？','MIA\nI waited ten years for you. That’s all you have to say?'],['看好这块表。它只会再走一次。','Keep this watch safe. It’ll only tick once more.']]
  if(i===3)return [[{name:'林夏',label:'女主角　·　26 岁',detail:'齐耳短发，米色双排扣风衣，暗红色围巾。',intent:'循着一封来信回到车站，寻找失踪十年的沈砚。',location:[1,2,3],items:'黄铜怀表、信件、行李箱'},{name:'沈砚',label:'男主角　·　29 岁',detail:'深色短发，黑色长大衣，手持一把黑伞。',intent:'回到初遇的站台，亲手将另一枚怀表交给林夏。',location:[2,3],items:'黑伞、黄铜怀表'}],elements(demoText)[1],['黄铜怀表','信件','行李箱','黑伞'].map((name,j)=>({name,location:[j===3?2:1]}))]
  if(i===4)return {name:'林夏',scene:false}
  return {title:'Oath of Ash and Tide',synopsis:'On a windswept cliff, the heir to the Silver Sea betrays the woman he promised to save. He offers her to the Dragon Queen in exchange for his people’s safety. But she holds one life the queen cannot afford to lose.',tags:'Fantasy, Romance, Royalty'}
 }
 async function translate(s){
  const names=new Map(),rows=cleanScriptRows(s.text)
  if(!rows.length)throw Error('没有可翻译的文本')
  for(const line of rows){
   const speaker=matchChineseSpeaker(line)
   if(speaker)speakerLabel(speaker[1].trim(),names)
  }
  const result=[]
  for(const line of rows){
   if(s.cancelled)return []
   const item=await adaptRow(line,names)
   result.push([line,s.flavor?item.options[0]:item.options.at(-1)])
   if(s===state()&&screen==='tool'&&$('.tk-progress'))$('.tk-progress').textContent='本机翻译　'+result.length+' / '+rows.length
  }
  return result
 }
 // Read two frames per interval to flag motion and exposure changes, including silent footage.
 async function videoNotes(s,segments){
  const video=document.createElement('video')
  video.muted=true
  const ready=waitMedia(video,'loadeddata')
  video.src=URL.createObjectURL(s.video)
  try{
   await ready
   const end=Math.min(video.duration,60)
   if(!segments.length){
    if(!Number.isFinite(end)||end<=0)throw Error('无法读取视频时长')
    for(let at=0;at<end;at+=10)segments.push([at,Math.min(end,at+10),'镜头 '+pad(segments.length+1),'','',''])
   }
   const ctx=canvasOf(64,36).getContext('2d',{willReadFrequently:true})
   async function frame(at){
    if(Math.abs(at-video.currentTime)>.01){
     const seek=waitMedia(video,'seeked')
     video.currentTime=at
     await seek
    }
    ctx.drawImage(video,0,0,64,36)
    const pixels=ctx.getImageData(0,0,64,36).data,values=[]
    for(let k=0;k<pixels.length;k+=4)values.push(.2126*pixels[k]+.7152*pixels[k+1]+.0722*pixels[k+2])
    return values
   }
   for(const item of segments){
    if(s.cancelled)break
    const a=Math.min(item[0],end),b=Math.min(item[1],end)
    const before=await frame(a+(b-a)*.2),after=await frame(a+(b-a)*.8)
    const mean=after.reduce((t,x)=>t+x,0)/after.length
    const change=before.reduce((t,x,k)=>t+Math.abs(x-after[k]),0)/before.length
    item[3]=(mean<72?'画面偏暗':mean>162?'画面明亮':'光线适中')+'，'+(change>37?'画面变化较大，可能发生切镜。':change>10?'画面内有明显移动。':'镜头相对平稳。')
   }
  }finally{
   URL.revokeObjectURL(video.src);video.removeAttribute('src');video.load()
  }
 }
 async function transcribe(s){
  const key=uid()
  blobs[key]=s.video
  try{
   const q={refs:[{key,video:true}],start:0,end:60}
   const speech=s.checks[0]?await hearOriginal(q):{}
   if(speech.silent&&!s.checks[1])throw Error('未识别到清晰的中文对白，请检查视频音轨。')
   const result=(speech.chunks||[]).map((c,i)=>[c.timestamp[0]||0,c.timestamp[1]||speech.chunks[i+1]?.timestamp[0]||60,'片段 '+pad(i+1),'','原片对白',c.text])
   if(s.checks[1]||!result.length)await videoNotes(s,result)
   if(speech.silent)for(const item of result)item[5]='未识别到清晰的中文对白。'
   return result
  }finally{delete blobs[key]}
 }
 async function design(s){
  const chosen=s.text?elements(s.text)[s.flavor][s.settings]:null
  const name=(chosen?.name||s.text.split('\n')[0]||s.fileName||categories[s.flavor]).slice(0,30)
  const q={text:s.text,en:s.text,refs:[],inputs:{},title:name+s.notes,style:'仿真人',v:1}
  q.plan=await designPlan(q)
  const ref=s.mode===2?await createImageBitmap(s.ref):null
  const canvas=canvasOf(1536,864),g=canvas.getContext('2d')
  const count=s.flavor?1:3
  for(let j=0;j<count;j++){
   const w=canvas.width/count
   picture(g,ref||sketch(q,j,name,false,!!s.flavor),j*w,0,w,canvas.height,.12+.38*j)
  }
  ref?.close()
  return {name,scene:!!s.flavor,blob:await jpegOf(canvas)}
 }
 async function cover(s){
  const titleText=s.text.match(/《([^》]+)》/)?.[1]||s.fileName.replace(/\.[^.]*$/,'')||s.text.split(/[.。！!?？\n]/)[0].slice(0,40)
  const title=(await translatePiece(titleText.slice(0,50))).replace(/\s+/g,' ').trim()||'Untitled'
  const synopsis=(await adaptRow(s.text.slice(0,220),new Map())).options[0]
  const tags=/龙|魔|奇幻|dragon|magic/i.test(s.text)?'Drama, Fantasy':/爱情|爱上|恋人|love/i.test(s.text)?'Drama, Romance':'Drama'
  const canvas=canvasOf(1024,[1536,1820,1024][s.settings]),g=canvas.getContext('2d')
  if(s.covers.length){
   for(const [i,b] of s.covers.entries()){
    const ref=await createImageBitmap(b),w=canvas.width/s.covers.length
    picture(g,ref,i*w,0,w,canvas.height);ref.close()
   }
  }else{
   const grad=g.createLinearGradient(0,0,1024,canvas.height)
   grad.addColorStop(0,'#224354');grad.addColorStop(.58,'#0d1928');grad.addColorStop(1,'#40374a')
   g.fillStyle=grad;g.fillRect(0,0,1024,canvas.height)
  }
  const shade=g.createLinearGradient(0,0,0,canvas.height);shade.addColorStop(0,'#0000');shade.addColorStop(1,'#09090bef')
  g.fillStyle=shade;g.fillRect(0,0,1024,canvas.height)
  g.fillStyle='#fff';g.font='bold 96px Georgia';g.textAlign='center';g.fillText(title,512,canvas.height*.79,940)
  g.font='30px system-ui';g.fillText(tags,512,canvas.height*.88)
  return {title,synopsis,tags,blob:await jpegOf(canvas)}
 }
 function publish(s,result){
  const i=s.i
  const name=s.sample?(i===5?'烬海龙誓':'零点回声'):s.fileName.replace(/\.[^.]*$/,'')||s.text.trim().slice(0,18)
  const title=(i===4?result.name:name)+' · '+[outputs[0],'剧本审核报告','英文改编稿','角色与场景清单',result.scene?'场景设定图':s.sample?'角色三视图':'角色构图稿','英文发行资料'][i]
  s.busy=false;s.samplePreview=false;s.result=result;s.tab=i===3?Math.max(0,s.checks.indexOf(true)):0;s.error='';s.focus=0;s.title=title
  const r={...s,id:uid(),title,time:Date.now(),saved:true};s.id=r.id
  return saveRecord(s,r)
 }
 async function start(s){
  if(!canRun(s))return
  if(s.sample)return publish(s,sampleData(s.i))
  s.error='';s.busy=true;s.cancelled=false;render()
  try{
   const fn=[transcribe,audit,translate,v=>elements(v.text,v.flavor,v.settings).map((ls,j)=>v.checks[j]?ls:[]),design,cover][s.i]
   const result=await fn(s)
   if(!s.cancelled)await publish(s,result)
  }catch(e){
   s.busy=false;s.error=e.message||'处理未完成，请检查素材后重试。'
   if(state()===s&&screen==='tool')render()
  }
 }
 function sample(i){
  const previous=states[i]
  if(!previous.sample&&(previous.text||previous.video||previous.ref||previous.notes))drafts[i]=previous
  const s=blank(i)
  s.sample=true
  s.fileName=i===0?'零点回声_EP01.mp4':(i===5?'烬海龙誓':'零点回声')+'_第01集.txt'
  s.text=i===5?dragonScript:demoText
  s.notes=['','重点核对人物时间线，以及英文改编时可能引起误解的表达。','保留悬疑感。对白简短、口语化，主角林夏和沈砚分别使用 Mia 和 Ethan。','','26 岁，齐耳黑色短发，米色双排扣风衣，暗红围巾，黑色短靴。表情沉静，站姿自然。','突出海岸决斗与王室冲突。英文标题要简短，简介保留结局悬念。'][i]
  if(!i)s.settings=1
  states[i]=s
  return publish(s,sampleData(i))
 }
 function resultImage(s){return s.result.blob?url(s.result.blob):s.i===4?castPic:poster}
 function stringify(s){
  const d=s.result
  switch(s.i){
   case 0:return d.map(r=>[s.checks[2]?time(r[0])+' – '+time(r[1]):'',r[2],s.checks[1]?r[3]:'',s.checks[0]?r[4]+'　'+r[5]:''].filter(Boolean).join('\n')).join('\n\n')
   case 1:return d.map(r=>[risks[r.type],r.title,'第 '+r.lineno+' 行',r.line,r.tip].join('\n')).join('\n\n')||'未检出已知规则问题，请人工复核。'
   case 2:return d.map(pair=>pair.join('\n')).join('\n\n')
   case 3:return d.flatMap((list,j)=>list.map(x=>[categories[j],x.name,x.label,x.detail,x.intent,x.items,x.location?.join('、')].filter(Boolean).join('　'))).join('\n')||'未识别到匹配项'
   case 5:return [d.title,d.synopsis,d.tags].join('\n\n')
   default:return d.name
  }
 }
 async function exportResult(s){
  const name=s.title||records.find(r=>r.id===s.id)?.title||outputs[s.i]
  if(s.i===4||s.i===5){
   const blob=s.result.blob||await fetchBlob(resultImage(s))
   const ext=s.result.blob?'.jpg':'.png'
   if(s.i===4)return download(blob,name+ext)
   const zip=new JSZip()
   zip.file('英文封面'+ext,blob);zip.file('英文发行资料.txt',stringify(s))
   return download(await zip.generateAsync({type:'blob'}),name+'.zip')
  }
  download(new Blob(['\ufeff',stringify(s)],{type:'text/plain;charset=utf-8'}),name+'.txt')
 }
 function resultView(s){
  const d=s.result,i=s.i,j=s.tab
  const tab=t=>tabs(t,j,'tab')
  if(!i){
   return tab(['分场剧本','纯对白'])+'<div class="tk-flex tk-subhead"><h3>'+esc(s.fileName.replace(/\.\w+$/,''))+'</h3><small>'+d.length+' 个片段</small></div>'+d.map((r,k)=>button('seek:'+k,'<div class="tk-flex"><span>'+pad(k+1)+'　 '+esc(r[2])+'</span>'+(s.checks[2]?'<em>'+time(r[0])+' – '+time(r[1])+'</em>':'')+'</div>'+(!j&&s.checks[1]?'<p>'+esc(r[3])+'</p>':'')+(s.checks[0]?'<small>'+esc(r[4])+'</small>'+plain(r[5]):''),'tk-scene'+(s.focus===k?' on':''))).join('')
  }
  if(i===1){
   const labels=['建议','待修改','高风险']
   const items=d.filter(item=>!j||item.type===j-1)
   return '<div class="tk-audit"><div><h3>'+(d.length?'建议修改后复审':'建议人工复核')+'</h3><p>有 '+d.length+' 处内容需要关注</p></div>'+[2,1,0].map(k=>'<div class="tk-count tk-risk'+k+'">'+d.filter(x=>x.level===k).length+'<small>'+labels[k]+'</small></div>').join('')+'</div>'+tab(['全部 '+d.length,...risks.map((t,k)=>t+' '+d.filter(x=>x.type===k).length)])+(items.length?items.map(x=>'<div class="tk-issue"><div class="tk-flex"><span><b class="tk-risk'+x.level+'">'+labels[x.level]+'</b>'+esc(x.title)+'</span><small>第 '+x.lineno+' 行</small></div><p>“'+esc(x.line)+'”</p><small>修改建议</small>'+esc(x.tip)+'</div>').join(''):'<p class="tk-noMatch">当前范围未发现规则命中，仍需人工复核。</p>')
  }
  if(i===2)return tab(['中英对照','仅看英文'])+'<div class="tk-table">'+d.map((r,k)=>'<div>'+r.map((t,l)=>j&&!l?'':'<div>'+(!k?'<small>'+(l?'英文改编':'中文原文')+'</small>':'')+(t.includes('\n')?'<small>'+esc(t.slice(0,t.indexOf('\n')))+'</small>'+esc(t.slice(t.indexOf('\n')+1)):esc(t))+'</div>').join('')+'</div>').join('')+'</div>'
  if(i===3)return '<div class="tk-flex tk-addItem">'+tab(categories.map((v,k)=>v+' '+d[k].length))+button('new',glyph('add')+'新增'+categories[j])+'</div>'+(d[j].map((x,n)=>'<div class="tk-item"><div class="tk-flex"><h3>'+esc(x.name)+'　'+plain(x.label||'','tk-sub')+'</h3>'+control('change:'+n,'pencil','编辑'+categories[j])+'</div>'+[[x.intent?'外形':'描述',x.detail],['人物动机',x.intent],['出场位置',x.location?.length?'第 '+x.location.join('、')+' 场':''],['关联道具',x.items]].filter(([,v])=>v).map(([label,value])=>'<div class="tk-prop">'+plain(label)+plain(value)+'</div>').join('')+'</div>').join('')||'<p class="tk-noMatch">未提取到'+categories[j]+'，可以手动补充。</p>')
  if(i===4)return '<h3 class="tk-subhead">'+esc(d.name)+'　/　'+(d.scene?'场景设定图':s.sample?'角色三视图':'角色构图')+'　<em>'+(s.sample?'仿真人':'本机预演')+'</em></h3>'+button('zoom',img(resultImage(s),'','放大设定图'),'tk-design')+(!d.scene?'<div class="tk-captions">'+(s.sample?'<small>正面</small><small>侧面</small><small>背面</small>':'<small>构图一</small><small>构图二</small><small>构图三</small>')+'</div>':'')+'<div class="tk-flex tk-asset">'+(s.sample?'<div class="tk-crop">'+img(mia,'tk-mia')+'</div>':img(resultImage(s)))+'<div>'+esc(d.name)+'<small>设定图　·　'+(s.sample?'PNG':'JPG')+'　·　1536 × 864</small></div>'+button('describe',glyph('edit')+'修改描述')+'</div>'
  return '<div class="tk-promo"><div><p>发行封面</p>'+button('zoom',img(resultImage(s),'','放大封面'),s.sample?'tk-design tk-sample-cover':'tk-design')+'<small>'+(s.sample?'PNG':'JPG')+'</small></div><div><p>英文剧名</p><h1>'+esc(d.title)+'</h1><p>英文简介</p>'+esc(d.synopsis)+'<p>题材标签</p>'+d.tags.split(/[,，]/g).map(t=>plain(t.trim(),'tk-tag')).join('')+'<div>'+button('copy',glyph('copyText')+'复制发行信息')+'</div></div></div>'
 }
 function rightPane(s){
  const i=s.i
  let body='',actions='',foot=''
  const hasResult=s.result&&!s.busy
  if(s.busy)body='<div class="tk-empty"><h3 class="tk-progress">正在本机处理…</h3><p>可以切换工具，完成后结果会自动保存。</p>'+button('cancel','取消处理')+'</div>'
  else if(hasResult){
   const secondary=i===4?button('zoom',glyph('zoom')+'放大查看','tk-plain'):i===1||i===3?button('copy',glyph('copy')+(i===1?'复制报告':'复制清单'),'tk-plain'):button('edit',glyph('edit')+'编辑','tk-plain')
   actions=secondary+button('download',['下载剧本','下载报告','下载译稿','导出清单','下载图片','下载剧壳'][i])
   body='<div class="tk-data">'+resultView(s)+'</div>'
   const tip=['点时间码定位原片','审核建议仅供参考，请人工复核','保留原始场次与角色顺序','共 '+(i===3?s.result.flat().length:0)+' 条记录','已生成 1 张设定图','已生成封面、剧名、简介和标签'][i]
   foot='<div class="tk-flex tk-foot"><small>'+(s.sample||s.samplePreview?'示例　·　':'')+tip+'</small><small>'+(s.saved?glyph('ok')+'已保存至工具记录':'未保存，请下载备份')+'</small></div>'
  }else{
   const scene=i===4&&s.flavor
   body='<div class="tk-empty tk-guide'+i+'">'+illustration(i)+'<h3>'+(scene?'从剧本中选择一个场景':guide[i])+'</h3><p>'+(scene?'上传剧本并选择场景，即可预览场景设定图。':details[i])+'</p>'+button('example',glyph('eye')+'查看示例')+'</div>'
  }
  return '<div class="tk-section tk-right"><div class="tk-flex tk-h"><h3>'+outputs[i]+'</h3>'+actions+'</div>'+(s.error?'<div class="tk-error" role="alert">'+esc(s.error)+'</div>':'')+body+foot+'</div>'
 }
 function view(){
  if(screen==='records')return historyView()
  const s=state()
  return '<main class="tk-wrap"><div class="tk-head"><div><h1>'+names[s.i]+'</h1>'+(!s.result?'<p>'+hints[s.i]+'</p>':'')+'</div>'+(s.result?button('back',glyph('back')+'返回输入','',s.busy):'')+button('history',glyph('history')+'使用记录')+'</div><div class="tk-grid">'+settings(s)+rightPane(s)+'</div></main>'
 }
 function historyView(){
  let content=''
  if(loading||!records.length){
   content='<div class="tk-section tk-history-empty"><h3>'+(loading?'正在读取工具记录…':failed?'浏览器存储不可用':'还没有工具记录')+'</h3><p>选择一个工具开始。生成结果会自动保存到这里，方便之后查看和下载。</p><div>'+names.map((name,i)=>button('open:'+i,'<span class="tk-mini">'+illustration(i,1)+'</span>'+name+glyph('arrow'))).join('')+'</div></div>'
  }else{
   content='<div class="tk-flex tk-search">'+tabs(['全部',...names],filter+1,'filter')+'<label>'+glyph('search')+'<input type="search" data-tk="search" value="'+esc(query)+'" placeholder="搜索文件名或结果" aria-label="搜索工具记录"></label><select data-tk="days" aria-label="生成时间">'+['全部时间','最近 7 天','最近 30 天'].map((v,j)=>'<option value="'+j+'" '+(days===j?'selected':'')+'>'+v+'</option>').join('')+'</select></div><div class="tk-list">'+historyRows()+'</div>'
  }
  return '<main class="tk-wrap tk-history"><div class="tk-head"><h1>工具记录</h1></div>'+content+'</main>'
 }
 function historyRows(){
  const rows=records.filter(r=>(filter===-1||filter===r.i)&&(!days||Date.now()-r.time<[0,7,30][days]*86400000)&&(r.fileName+r.title+names[r.i]).toLowerCase().includes(query.toLowerCase().trim()))
  const count=Math.ceil(rows.length/7)
  page=Math.min(page,Math.max(0,count-1))
  const entries=rows.slice(page*7,page*7+7).map(r=>{
   const visual=r.i===5&&r.sample?img(royals):r.i>=4?img(resultImage(r)):r.i===0&&r.sample?'<span class="tk-crop">'+img(mia,'tk-mia')+'</span>':'<span class="tk-mini">'+illustration(r.i,2)+'</span>'
   const date=new Date(r.time),fmt=new Intl.DateTimeFormat('zh-CN',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
   return '<div class="tk-record"><div class="tk-flex"><span class="tk-thumb">'+visual+'</span><div>'+plain(r.title)+'<small>'+['TXT','TXT','TXT','TXT',r.sample?'PNG':'JPG','ZIP'][r.i]+(r.sample?'　·　示例':'')+'</small></div></div>'+plain(names[r.i])+plain(fmt.format(date))+plain('0')+'<div>'+button('view:'+r.id,'查看结果','tk-plain')+control('save:'+r.id,'download','下载结果')+control('reuse:'+r.id,'redo','再次使用')+control('menu:'+r.id,'menu','更多操作')+'</div></div>'
  }).join('')
  const pages=Array.from({length:count},(_,k)=>k).filter(n=>Math.abs(n-page)<=2)
  return '<div class="tk-section tk-rows"><div class="tk-record tk-thead"><span>生成结果</span><span>使用工具</span><span>生成时间</span><span>积分消耗</span><span>操作</span></div>'+(entries||'<p class="tk-noMatch">没有匹配的记录</p>')+'</div><div class="tk-flex tk-pages"><small>共 '+rows.length+' 条</small>'+button('page:'+(page-1),glyph('left')+'<span class="tk-sr">上一页</span>','',page===0)+pages.map(n=>button('page:'+n,n+1,n===page?'on':'')).join('')+button('page:'+(page+1),glyph('right')+'<span class="tk-sr">下一页</span>','',page+1>=count)+'</div>'
 }
 function refreshButton(s){
  const run=$('[data-a="tool-run"]')
  if(!run)return
  run.disabled=!canRun(s)
  run.textContent=cta(s)
  $('[data-cost]').textContent=canRun(s)?'本机处理，不扣积分':'添加素材后估算'
 }
 async function readDoc(f){
  if(f.size>10*1024**2)throw Error('请使用小于 10 MB 的剧本')
  if(/\.docx$/i.test(f.name)){
   const zip=await JSZip.loadAsync(f),xml=zip.file('word/document.xml')
   if(!xml||xml._data?.uncompressedSize>8*1024**2)throw Error('无法读取此 Word 文档，请改用 TXT 或粘贴文本')
   const doc=new DOMParser().parseFromString(await xml.async('string'),'application/xml')
   return Array.from(doc.getElementsByTagNameNS('*','p'),p=>p.textContent).join('\n').trim()
  }
  if(!/\.(txt|md|srt)$/i.test(f.name))throw Error('请上传 TXT、DOCX、MD 或 SRT 剧本')
  const t=(await f.text()).trim()
  return /\.srt$/i.test(f.name)?parseSrt(t):t
 }
 async function readFile(s,f,cover=false){
  if(!f||s.busy)return
  const mode=s.mode,request=s.request=(s.request||0)+1
  const patch={fileName:f.name,settings:0}
  try{
   if(!f.size)throw Error('文件为空，请重新选择')
   if(cover||mode===2){
    if(!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size>25*1024**2)throw Error('请选择 25 MB 以下的 JPG、PNG 或 WebP 图片')
    const bmp=await createImageBitmap(f);bmp.close()
    if(cover){patch.covers=[...s.covers,f].slice(0,3);delete patch.fileName;delete patch.settings}
    else patch.ref=f
   }else if(s.i===0){
    if(!f.type.startsWith('video/')&&!/\.(mp4|webm|mov)$/i.test(f.name))throw Error('请上传视频')
    if(f.size>256*1024**2)throw Error('请上传小于 256 MB 的视频')
    patch.video=f
   }else{
    patch.text=await readDoc(f)
    if(!patch.text)throw Error('剧本内容为空')
   }
   if(request===s.request&&s.mode===mode&&!s.busy)Object.assign(s,patch,{sample:false,result:null,error:''})
  }catch(e){if(request===s.request)s.error=e.message}
  if(screen==='tool'&&s===state())render()
 }
 function pick(s,cover){
  const el=document.createElement('input')
  el.type='file'
  el.accept=cover||s.mode===2?'image/jpeg,image/png,image/webp':!s.i?'video/*':'.txt,.docx,.md,.srt'
  el.onchange=()=>readFile(s,el.files[0],cover)
  el.click()
 }
 document.addEventListener('drop',e=>{
  if(screen!=='tool'||dialog.open||!e.target.closest('.tk-left'))return
  e.preventDefault()
  const s=state(),cover=!!e.target.closest('.tk-covers')
  if(s.mode===1&&!cover)return
  readFile(s,e.dataTransfer.files[0],cover)
 })
 document.addEventListener('input',e=>{
  const el=e.target,key=el.dataset.tk
  if(!key)return
  if(screen==='records'&&(key==='search'||key==='days')){
   if(key==='search')query=el.value
   else days=+el.value
   page=0;$('.tk-list').innerHTML=historyRows();return
  }
  if(screen!=='tool')return
  const s=state()
  if(key==='check')s.checks[+el.value]=el.checked
  else if(key==='settings')s.settings=+el.value
  else s[key]=el.value
  if(s.i!==0&&s.sample){
   s.sample=false
   if(s.result?.name||s.result?.title)s.samplePreview=true
  }
  refreshButton(s)
 })
 function modalEdit(s,item){
  const i=s.i,d=s.result
  const fields=i===3?[['名称',item?.name],['描述',item?.detail]]:i===5?[['英文剧名',d.title],['英文简介',d.synopsis],['题材标签',d.tags]]:d.map((r,j)=>[i===0?time(r[0])+' '+r[4]:r[0],i===0?r[5]:r[1]])
  pop('编辑'+outputs[i],'<div class="tk-editor">'+fields.map(([title,value])=>'<label>'+esc(title)+'<textarea>'+esc(value||'')+'</textarea></label>').join('')+button('commit','保存修改','primary')+'</div>')
 }
 function update(s){
  const values=all('.tk-editor textarea').map(x=>x.value.trim())
  if(!values[0])return toast('请补充第一项内容')
  const result=structuredClone(s.result)
  if(s.i===3){
   const target=result[s.tab]
   target[s.editing]={...target[s.editing],name:values[0],detail:values[1]}
  }else if(s.i===5){
   ;[result.title,result.synopsis,result.tags]=values
  }else values.forEach((v,j)=>result[j][s.i===0?5:1]=v)
  dismiss()
  s.result=result
  const prev=records.find(row=>row.id===s.id)
  if(prev)return saveRecord(s,{...prev,result})
  return publish(s,result)
 }
 function open(r,reuse=false){
  if(states[r.i].busy)return toast('请等待当前工具处理完成')
  states[r.i]={...r,checks:[...r.checks],result:reuse?null:r.result}
  toolIndex=r.i;go('tool')
 }
 async function action(a,b){
  const n=Number(b),s=state(),r=records.find(x=>x.id===b)
  switch(a){
   case 'tool-open':toolIndex=n;return go('tool')
   case 'tool-view':case 'tool-reuse':if(r)return open(r,a==='tool-reuse');return toast('记录不存在')
   case 'tool-save':if(r)return exportResult(r);return
   case 'tool-menu':if(r)return pop('管理工具记录','<p>'+esc(r.title)+'</p><div class="actions">'+button('delete:'+b,'删除这条本机记录')+'</div>');return
   case 'tool-delete':
    await store('delete',b);records=records.filter(x=>x.id!==b)
    if(r&&states[r.i].id===b)states[r.i]=blank(r.i)
    dismiss();return render()
   case 'tool-filter':filter=n-1;page=0;return render()
   case 'tool-page':page=Math.max(n,0);return render()
   case 'tool-history':filter=-1;page=days=0;query='';return go('records')
   case 'tool-back':if(s.sample){states[s.i]=drafts[s.i]||blank(s.i);delete drafts[s.i]}else{s.result=null;s.error=''}return render()
   case 'tool-mode':if(s.mode!==n)Object.assign(s,{mode:n,fileName:'',text:'',ref:null,settings:0,sample:false,result:null,error:''});return render()
   case 'tool-flavor':if(n!==s.flavor){s.flavor=n;s.settings=0;s.sample=false;s.result=null}return render()
   case 'tool-example':return sample(s.i)
   case 'tool-tab':s.tab=n;return render()
   case 'tool-pick':return pick(s,false)
   case 'tool-cover':return pick(s,true)
   case 'tool-remove':s.sample=false;s.covers=s.covers.filter((_,j)=>j!==n);return render()
   case 'tool-run':return start(s)
   case 'tool-cancel':
    s.cancelled=true
    states[s.i]={...s,busy:false,cancelled:false}
    return render()
   case 'tool-download':return exportResult(s)
   case 'tool-copy':
    try{await navigator.clipboard.writeText(stringify(s));toast('已复制')}
    catch{pop('复制内容','<textarea readonly>'+esc(stringify(s))+'</textarea>');dialog.querySelector('textarea').select()}
    return
   case 'tool-seek':{
    const v=$('.tk-video video')
    if(v){v.currentTime=s.result[n][0];v.play().catch(()=>toast('请点击视频播放'))}
    s.focus=n;all('.tk-scene').forEach((el,j)=>el.classList.toggle('on',j===n));return
   }
   case 'tool-zoom':return pop(outputs[s.i],img(resultImage(s),'tk-large'))
   case 'tool-describe':return $('[data-tk="notes"]').focus()
   case 'tool-edit':return modalEdit(s)
   case 'tool-new':s.editing=s.result[s.tab].length;return modalEdit(s)
   case 'tool-change':s.editing=n;return modalEdit(s,s.result[s.tab][n])
   case 'tool-commit':return update(s)
  }
 }
 return {render:view,action,leave,records:summary}
})()
