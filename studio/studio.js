const app=$('#app'),dialog=$('dialog'),picker=$('#picker')
const esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pad=n=>String(n).padStart(2,'0'),time=n=>pad(Math.floor(n/60))+':'+pad(Math.floor(n)%60)
const art=k=>resource('art/'+k+'.png'),scene=art('179e72e726da47bc'),castPic=art('fc097086e3036e16'),boards='f4594fbf736c9690 4fd8d83ce0f02562 065da9a804db0bf8 903c7da8982ee0ff ac3a1a80d1e841a1 c1a25f6283b60031'.split(' ').map(art)
const mixedPics='fd6973e29460242f 1356bd29764da8a5 aac94f40bf122ddc d0b19cb678ba37ce'.split(' ').map(art)
const titles=['抵达车站','打开怀表','秒针重启','雨中来客','回头相望','站台重逢']
const prompts=['从雨夜钟楼远景缓慢推向站台，林夏提箱走入暖光，切到鞋跟踏过积水，最后抬头望钟。保留雨声与脚步声。','林夏在廊檐下停步，低头取出金色怀表。跟随手部动作推近表盘，拇指掀开表盖，雨声渐弱。','从表盘特写切至林夏眼睛，再回到重新走动的秒针。她轻声问出英文对白，滴答声逐渐清晰。','周远撑黑伞从雨幕中走近。低机位跟随脚步，再向上移到肩头，黑伞缓缓放低，露出面孔。','听到熟悉的声音，林夏转身。先给眼睛近景，再切到她望向站台尽头的视角，周远收起伞。','两人在灯下相对而立，周远伸手托住怀表。交替切换双方的神情，最后落在两人手心的金表上。']
const pairs=[
['外景 · 火车站 · 夜','EXT. TRAIN STATION — NIGHT'],
['雨越下越大。林夏停下脚步，低头看向掌心。那只停了七年的怀表，秒针又动了。','The rain comes down harder. Mia stops and looks at the pocket watch in her palm. For the first time in seven years, the second hand moves.'],
['林夏　这块表，怎么又走了？','MIA: Why is this watch ticking again?'],
['周远　它停了整整七年。','EVAN: It hasn’t ticked in seven years.'],
['林夏猛地回头。站台尽头，周远收起黑伞。','Mia spins around. At the far end of the platform, Evan folds his umbrella.'],
['林夏　七年前的最后一班车，我等到天亮。你去哪儿了？','MIA: I waited for that last train until dawn. Where did you go?'],
['周远　我上了车。可我下车的时候，你就站在这儿。','EVAN: I got on that train. When I stepped off, you were right here.'],
['林夏　你还记得我把这块表给你的时候，说了什么吗？','MIA: Remember what I told you when I gave you this watch?'],
['周远　要是迷路了，就跟着它走。','EVAN: If you get lost, follow the ticking.']]
const enDemo=pairs.map(a=>a[1]).join('\n'),zhDemo=pairs.map(a=>a[0]).join('\n')
const types={idea:'原创故事',video:'中文原剧',zh:'中文剧本',en:'英文剧本',images:'参考图',mixed:'混合素材'}
const stages=['原片解析','英文改编','视觉重构','分镜制作','视频生成','成片交付']
const tasks={
 speech:[0,'正在转写原剧对白','原声转写','从视频中提取人声，识别说话人，并标记每句对白的起止时间。'],
 parse:[0,'正在整理中文剧本','中文分场','按场次合并转写对白，保留说话人和原片时间码。'],
 audit:[1,'正在审核中文剧本','改编风险审核','逐段核对情节、人物关系和改编风险。只有命中风险的段落才会改写。'],
 rewrite:[1,'正在修订第 01 集','风险改写','仅调整问题段落，保留原稿和关键情节。'],
 recheck:[1,'风险片段已通过复审','修订复审','已完成标记复查，接下来翻译修订稿。'],
 translate:[1,'正在改编英文剧本','英文改编','改编审核已完成，正在校对英文对白。'],
 script:[1,'请确认英文对白','双语核对','点击原文和译文查看完整对照，选择英文对白可试听或更换版本。'],
 cast:[2,'正在提取首集所需资产','资产提取','从第 01 集提取角色、场景、道具和对白。'],
 look:[2,'正在制作首集角色与场景','视觉资产匹配','优先复用已有参考图，补齐缺少的角色与场景。'],
 roles:[2,'请确认角色与音色','角色一致性审核','点击图片放大，试听角色声音。'],
 shots:[3,'正在编写第 01 集分镜脚本','分镜编写','每段 10 秒。脚本写好后，AI 会为每段生成提示词和九宫格故事板。'],
 grid:[3,'正在生成九宫格故事板','九宫格分镜','每段用一张连续故事板和一份提示词指导视频生成。点击图片可放大。'],
 board:[3,'请确认第 01 集的 6 组分镜','分镜审核','每组 10 秒。点击故事板查看九格画面和对应提示词。'],
 join:[4,'正在拼接第 01 集','视频合成','拼接 6 段视频，添加并校验英文字幕。'],
 decide:[4,'本集已完成，继续制作吗？','首集复核','每集 60 秒　·　已校验画面、原声与英文字幕'],
 batch:[4,'正在制作','分集制作','沿用已确认的角色和场景，逐集制作。'],
 mixdown:[4,'正在同步英文配音','英文配音与混音','核对角色对白、环境声与音量。'],
 subs:[4,'正在校验字幕','字幕对齐','根据视频原声逐句对齐，核对断句、时间码和字幕遮挡。'],
 compose:[4,'正在合成本集','分集合成','合成竖屏画面、英文对白与字幕。'],
 qa:[4,'正在检查整剧质量','成片质量检查','AI 正在逐集检查音画同步、字幕时间和跨集剧情衔接。'],
 promo:[5,'正在制作封面与简介','发行物料','正在核对剧名、封面、简介和发行标签。'],
 docs:[5,'正在生成交付文件','版权资料整理','12 集成片已完成。两份文件生成后，将自动进入整剧验收。'],
 final:[5,'整剧验收','交付物核验','待本人验收'],done:[5,'已验收','交付归档','交付包已就绪'],
 mixed:[4,'已匹配《烬海龙誓》第 01 集','素材核对','仅有 1 集成片，另 29 集为规划。整剧暂不可验收。'],
 repair:[4,'正在返修选中片段','片段返修','只处理所选内容，其余片段保持不变。']
}
let screen='home',p,list=[],notice,adding=false,dirty=false
const checks={script:'英文剧本',roles:'角色与音色',board:'分镜包'}
const pathFor=q=>q.mixed?['mixed']:Object.keys(tasks).filter(k=>{
 if(k==='mixed'||k==='repair')return false
 if(!q.demo&&(tasks[k][0]===5||['batch','mixdown','subs','compose','qa'].includes(k)))return false
 if(tasks[k][0]===0)return q.kind==='video'
 if(tasks[k][0]===1&&(['en','images'].includes(q.kind)||q.silent))return false
 if(['rewrite','recheck'].includes(k))return q.risk
 return true
})
const stageKeys=q=>q.mixed?[0,2,4,5]:[...new Set(pathFor(q).map(k=>tasks[k][0]))]
const duration={speech:6100,parse:3900,audit:4800,rewrite:3600,recheck:2400,translate:5000,cast:4700,look:5400,shots:6500,grid:6500,join:6500,batch:1250,mixdown:950,subs:900,compose:850,qa:5000,promo:5000,docs:8000,repair:4000}
function fresh(kind,demo=true){
 const mixed=kind==='mixed'
 return {id:uid(),kind,mixed,demo:demo&&!mixed,title:mixed?'烬海龙誓':'零点回声',v:1,refs:[],inputs:{},history:[],versions:[],stops:Object.keys(checks).filter(k=>k!=='script'||['zh','video','idea'].includes(kind)),text:demo?kind==='en'?enDemo:mixed?dragonScript:zhDemo:'',en:demo&&!mixed?enDemo:'',risk:demo,completed:mixed?1:0,total:mixed?30:demo?12:1,start:0,end:60,style:'仿真人',episode:1,range:'首集前 60 秒'}
}
const log=(q,title,info='',who='系统')=>q.history.unshift({title,info,time:new Date().toLocaleString('zh-CN'),v:q.v,who,node:q.node})
async function save(q){
 q.updated=Date.now()
 if(!list.includes(q))list.unshift(q)
 // Object URLs belong to this document. Recreate subtitle URLs on resume.
 const {subUrl,...snapshot}=q
 await db('projects','put',snapshot,q.id)
}
const pendingTask=q=>['wait','issue','error'].includes(q.status)
function next(q){
 const k=q.node
 if(k==='docs')q.episode=1
 if(k==='join'){q.completed=q.episode=1;return 'decide'}
 if(k==='compose'){q.episode=++q.completed;return q.completed===q.total?'qa':q.bulk?'batch':'decide'}
 if(k==='repair')return q.returnTo
 return pathFor(q)[pathFor(q).indexOf(k)+1]
}
function redraw(q){
 if(!['studio','setup','works','projects'].includes(screen)){refreshRecent();return}
 if(['works','projects'].includes(screen)&&!dialog.open)return personalUI.refresh()
 if((p===q&&screen==='studio')||['works','projects'].includes(screen)){
  if(dialog.open)dirty=true;else{dirty=false;render()}
 }
}
async function enter(q,k,force=false){
 q.reviewPending=q.node==='repair'&&q.returnTo===k
 if(!q.reviewPending&&k!=='repair')q.change=''
 q.node=k;q.status=k==='done'?'done':force||['decide','final','mixed'].includes(k)||q.stops.includes(k)?'wait':'run'
 q.error='';q.since=Date.now();q.until=q.since+(duration[k]||1850)
 if(k==='repair'&&q.fail)q.until=q.since+2300
 log(q,tasks[k][2],q.status==='run'?'开始执行':q.status==='done'?'已归档':'等待本人确认')
 await save(q);redraw(q)
 if(q.status==='run')processTask(q)
}
const active=new Set()
async function processTask(q){
 if(active.has(q.id)||q.status!=='run')return
 const node=q.node;active.add(q.id)
 try{
 await Promise.all([work(q),new Promise(resolve=>setTimeout(resolve,Math.max(0,q.until-Date.now())))])
 if(node!==q.node)return
 if(node==='repair'&&q.fail){
 q.status='issue';q.fail=false;log(q,'自修一次未通过','仅当前片段暂停');await save(q);redraw(q);return
 }
 log(q,tasks[node][2]+'完成',node==='compose'?'第 '+(q.completed+1)+' 集':tasks[node][3])
 active.delete(q.id);runningJobs.delete(q.id)
 await enter(q,next(q),node==='repair')
 }catch(e){console.error(e);q.status='error';q.error=e.message;log(q,'任务暂停',q.error);await save(q);redraw(q)}
 finally{if(q.node===node)active.delete(q.id)}
}
const progress=q=>Math.min(98,Math.max(1,Math.round(100*(Date.now()-q.since)/(q.until-q.since))))
const currentStage=q=>tasks[q.node==='repair'?q.returnTo:q.node][0]
const stageName=(q,i)=>i===1&&q.kind==='video'?'剧本改编':stages[i]
const stateLabel=q=>q.status==='error'?'执行暂停':q.status==='issue'?'片段待返修':q.node==='docs'?'文件生成中':q.node==='done'?'已验收':q.node==='mixed'?'缺 29 集':q.node==='final'?'待本人验收':q.node==='decide'?q.demo?'待决定后续集数':'预演完成':q.status==='wait'?'待确认 · '+checks[q.node]:tasks[q.node][2]+'中'
const pauseAll=()=>{window.speechSynthesis?.cancel();all('video,audio').forEach(m=>m.pause())}
function go(to,project=null){
 if(dialog.open)dismiss(false)
 if(screen==='tool'||screen==='records')toolUI.leave()
 workspaceUI.reset();personalUI.reset()
 document.body.classList.remove('mobile-menu')
 pauseAll();p=project;screen=to;dirty=false;render();window.scrollTo(0,0)
}
function toast(t){const el=$('#toast');(dialog.open?dialog:document.body).append(el);el.textContent=t;clearTimeout(notice);notice=setTimeout(()=>el.textContent='',3500)}
function dismiss(refresh=true){
 window.speechSynthesis?.cancel();dialog.querySelectorAll('video,audio').forEach(m=>m.pause())
 document.body.append($('#toast'));dialog.close();dialog.innerHTML=''
 const sb=$('.stageBody')
 if(refresh&&(dirty||(screen==='studio'&&(sb?.dataset.node!==p.node||sb?.dataset.status!==p.status)))){dirty=false;render()}
}
function pop(title,body,cls=''){
 pauseAll()
 document.body.append($('#toast'))
 dialog.setAttribute('aria-label',title)
 dialog.className=cls
 const full=dialog.classList.contains('rv')
 dialog.innerHTML=full?body:'<header><h2>'+esc(title)+'</h2>'+btn('close','关闭')+'</header>'+body
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
 if(full)dialog.querySelector('[data-a=close]')?.focus({preventScroll:true})
 else if(!dialog.contains(document.activeElement))dialog.querySelector('button')?.focus({preventScroll:true})
}
