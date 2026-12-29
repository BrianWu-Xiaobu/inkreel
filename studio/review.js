// Full-width dialogs preserve the active workflow cursor while inspecting its artifacts.
const reviewUI=(()=>{
 const modulePanel=(title,content,meta='')=>`<section class="rv-panel"><div class="between rv-head"><h3>${esc(title)}</h3><small>${esc(meta)}</small></div>${content}</section>`
 const hint=html=>`<div class="rv-hint">${html}</div>`
 const row=(label,desc,end='',thumb='')=>`<div class="rv-row">${thumb}<span>${esc(label)}<small>${esc(desc)}</small></span>${end}</div>`
 const action=(key,title='查看')=>btn(key,title,'link')
 const project=()=>p.title+'　/　第 '+p.episode+' 集'
 const poster=(src,i=0)=>`<span class="rv-still">${p.demo?cropArt(src,393.72,309.28,[-278.1,-278.1,-15.62,-278.1,-278.1,-278.1][i%6],[-1.18,-1.18,-104.27,-104.27,-1.18,-207.36][i%6]):img(src)}</span>`
 const picture=i=>p.demo?poster(boards[i%6],i):gridImages()[i]?poster(gridImages()[i]):''
 function show(left,right,footer,main='',back='返回工作台',cls=''){
  pop(footer,`<div class="rv-columns">${left+right}</div>
   <div class="rv-foot"><span>${esc(footer)}<small>${esc(project())}</small></span>${btn('close',back,main?'':'primary')}${main}</div>`,'rv '+cls)
  dialog.setAttribute('aria-label',footer)
 }
 function entries(){
  const items=assets()
  if(p.node==='done')items.unshift({name:'交付包',key:'zip',sub:'ZIP　·　已验收'})
  return items
 }
 function documentView(index=0){
  const items=entries(),file=items[index]
  if(!file)return pop('项目文档','<p>当前步骤尚未生成文件。</p>'+btn('detail','执行详情'))
  const left=items.map((f,i)=>btn('review-doc:'+i,picture(i)+'<span>'+esc(f.name)+'<small>'+esc(f.sub)+'　·　'+stageName(p,groupOf(f.key))+'</small></span><em>查看　›</em>','rv-row'+(i===index?' rv-on':''))).join('')
  const preview=file.pic?img(file.pic,'rv-thumb'):p.demo?picture(index):''
  show(modulePanel('项目文档',left,project()),modulePanel('文件预览',`<div class="rv-preview">${preview}</div><h3>${esc(file.name)}</h3>`
   +row('当前版本','第 '+p.episode+' 集　·　v'+p.v,'<em>已保存</em>')+p.versions.slice().reverse().map((v,i)=>row('历史工作稿　v'+v.v,v.note,action('version:'+(p.versions.length-i-1)))).join('')
   +btn(file.key,'打开文件','rv-open')),'项目文档',btn('library:全部','全部资产','primary'))
 }
 function execution(){
  const stagesHTML=stageKeys(p).map(i=>{
   const cur=currentStage(p),done=p.status==='done'||i<cur,now=i===cur
   const last=p.history.find(h=>tasks[h.node]?.[0]===i)
   const status=done?'已完成':now?stateLabel(p):'待处理'
   return row(stageName(p,i),now?tasks[p.node][3]:last?.title||'尚未开始',`<em class="${done?'rv-ok':now?'':'muted'}">${esc(status)}</em>`)
  }).join('')
  const logs=p.history.map((h,i)=>row(h.title+'　·　v'+h.v,h.time,action('review-log:'+i,'详情'))).join('')
  show(modulePanel('执行详情',stagesHTML+hint(p.demo?'演示流程使用预设素材与审核结果。':'素材仅在本机处理，自动检查只覆盖显式标记与文件解码。'),project()),modulePanel('运行记录',logs||'<p>暂无记录</p>'),'执行详情',btn('docs','项目文档','primary'))
 }
 function assistant(question=''){
  const q=question.toLowerCase().trim()
  const files=entries(),relevant=files.filter(f=>q&&f.name.includes(q)).concat(files)
  const shots=gridImages()
  const match=q.match(/第?\s*0?([1-6])\s*(?:组|镜)/)
  const found=match?+match[1]-1:q.includes('怀表')&&p.demo?2:-1
  let answer=stateLabel(p)+'。'+tasks[p.node][3]
  if(/进度|还要|多少|完成/.test(q))answer='已完成 '+p.completed+' / '+p.total+' 集。'+answer
  else if(found>=0&&ready('board')&&shots[found])answer='第 '+pad(found+1)+' 组「'+labelAt(found)+'」。'+(p.demo?prompts[found]:p.shots[found].description)
  else if(/角色|场景|人物/.test(q)&&ready('roles'))answer=lookImages().map(x=>x.name).join('、')+'。可在右侧项目文档中查看。'
  else if(/对白|剧本/.test(q)&&p.en)answer=scriptLines(p).slice(0,6).join('\n')
  else if(/验收|下载/.test(q))answer=p.node==='done'?'整剧已验收，可从交付页重新下载。':p.demo?'完成全部剧集制作并核对七项文件，验收后可下载。':'本地预演或已有资料可在对应的作品页下载。'
  else if(q&&!/状态|下一步|进展/.test(q))answer='本机助手可查询本集制作进度、角色、剧本、分镜和下载条件。'+answer
  const answerPic=found>=0&&ready('board')&&shots[found]?action('grid:'+found,'查看对应分镜'):''
  const block=`<div class="rv-chat"><div class="rv-query">${esc(question||'当前项目进行到哪一步了？')}</div><h3>制作助手</h3><article>${esc(answer)}</article>${answerPic}</div>
  <div class="rv-ask"><textarea aria-label="提问" maxlength="500" id="ask" placeholder="询问本集剧本、资产或制作进度…"></textarea>${btn('review-ask','发送')}</div>`
  show(modulePanel('AI 助手',block,project()),modulePanel('关联素材',[...new Set(relevant)].slice(0,5).map((f,i)=>row(f.name,f.sub,action(f.key),picture(i))).join('')+hint('本机查询仅引用当前项目的素材和记录，未连接在线对话模型。')),'AI 助手',btn('docs','项目文档','primary'))
  $('#ask').focus()
 }
 const timeline=(i,a)=>`<div class="rv-scenes">${gridImages().map((_,j)=>btn(a+':'+j,picture(j)+`<small>${pad(j+1)}　${esc(labelAt(j))}</small>`,'flat'+(i===j?' rv-selected':''))).join('')}</div>`
 function segment(i,video){
  const src=gridImages()[i]
  if(!src)return toast('镜头尚未生成')
  const playable=!!p.completed&&!!movie(p),title=pad(i+1)+'　'+labelAt(i)
  const from=p.demo?i*10:p.inputs[14]?.ranges?.[i]?.[0]??p.shots[i].at
  const to=p.demo?from+10:p.inputs[14]?.ranges?.[i]?.[1]??p.shots[i+1]?.at??p.seconds
  const mode=video?'clip':'grid'
  const content=`<div class="rv-media">${video?player():img(src,'rv-board')}</div>`+timeline(i,mode)
  const right=row('分镜 '+title,video?time(from)+' — '+time(to):'第 '+p.episode+' 集')
   +'<article>'+esc(p.demo?prompts[i]:p.shots[i].description)+'</article>'
   +lookImages().slice(0,2).map((r,k)=>row(r.name,'引用资产',action('visual:'+k),img(r.src,'rv-icon'))).join('')
   +(video?action('grid:'+i,'查看对应分镜'):playable?action('clip:'+i,'预览视频片段'):'')
   +(canEdit()&&['board','decide','final'].includes(p.node)?action('review-reject:'+i,'退回修改'):'')
  show(modulePanel(title,content,video?'视频片段':'分镜详情'),modulePanel(video?'视频信息':'镜头提示词',right),'第 '+pad(i+1)+' 组　/　共 '+gridImages().length+' 组',btn(mode+':'+((i+1)%gridImages().length),i===gridImages().length-1?'回到第一组':'下一组','primary'),'返回制作','rv-segment')
  if(video)return playRange(dialog.querySelector('video'),from,to)
 }
 function diff(key,i,phase){
  const txt=key==='script',isAsset=key==='roles'
  const old=p.versions.at(-1)
  const src=isAsset?lookImages()[i]?.src||lookImages()[0]?.src:gridImages()[i]
  const preview=(before)=>{
   if(txt){
    const script=before&&phase!=='edit'&&old?old.en:p.en
    return '<article>'+esc(cleanScriptRows(script,false)[i]||script)+'</article>'
   }
   if(!src)return '<article>'+esc(p.change||'待处理')+'</article>'
   if(!isAsset&&p.demo){
    const cell=[2,1,3,5,2,8][i]??0
    return '<span class="ws-cell" style="--cx:'+cell%3+';--cy:'+Math.floor(cell/3)+'">'+img(src)+'</span>'
   }
   return img(src)
  }
  const edit=phase==='edit',v=edit?p.v:Math.max(1,p.v-1)
  return `<div class="rv-diff"><div><div class="rv-frame">${preview(true)}</div>原版　v${v}</div>
   <div><div class="rv-frame">${preview(false)}${phase!=='review'?'<span>'+(edit?'提交后在这里对比新版本':'正在处理修改…')+'</span>':''}</div><em>${edit?'修改预览':'新版　v'+p.v}</em></div></div>`
 }
 function reject(index){
  if(!canEdit())return toast('请在本人审核节点修改')
  const key=p.node==='repair'?p.returnTo:p.node,script=key==='script',roles=key==='roles'
  const choices=script?scriptLines(p):roles?lookImages().map(x=>x.name).concat('角色音色'):gridImages().map((_,i)=>'分镜 '+pad(i+1)+'　·　'+labelAt(i))
  if(!choices.length)choices.push('当前片段')
  const selected=$('.ws-strip [data-a^="ws-group:"].selected')
  const i=Math.min(index??(key==='board'&&selected?Number(selected.dataset.a.split(':')[1]):p.repairIndex??0),choices.length-1)
  const scope=`<div id="rv-range">${diff(key,i,'edit')}</div>${roles||script?'':timeline(i,'review-scope')}`
  const reasons={script:'对白语气不自然',roles:'角色形象不一致',board:'镜头衔接不连贯',decide:'口型与声音不同步',final:'字幕或画面需要调整'}
  const form=`<div class="form"><label>第 ${p.episode} 集　·　仅修改以下内容<select id="line">${choices.map((s,j)=>`<option value="${j}" ${i===j?'selected':''}>${esc(s)}</option>`).join('')}</select></label>
   ${script?'<div>'+action('editline','选句与试听')+action('rename','查看改名影响')+'</div>':''}
   <label>问题类型<select id="reason">${[...new Set([reasons[key],...Object.values(reasons),'其他'])].map(s=>'<option>'+s+'</option>').join('')}</select></label>
   <label>修改说明<textarea maxlength="1500" placeholder="输入需要调整的内容（可选）"></textarea></label>
   ${p.demo?'<label><input id="fail" type="checkbox">模拟自动返修一次仍失败</label>':''}
   ${hint('保留其余已确认内容。'+(p.demo?'示例返修只记录意见，预置画面与音频保持不变。':'本机按工作稿重新生成预演，补充说明仅写入记录。'))}</div>`
  show(modulePanel('选择修改范围',scope,project()),modulePanel('修改要求',form),'确认修改范围',btn('submit','提交修改','primary'),'取消')
  $('#line').onchange=()=>{
   const n=Number($('#line').value)
   $('#rv-range').innerHTML=diff(key,n,'edit')
   all('.rv-scenes button').forEach((el,j)=>el.classList.toggle('rv-selected',n===j))
  }
 }
 function changes(phase){
  const i=p.repairIndex||0,key=p.returnTo||p.node
  return [modulePanel(phase==='review'?'版本对照':'局部修改',diff(key,i,phase),project()),modulePanel(phase==='review'?'制作人复核':'修改进度',
   row('本次修改',p.change)+row('影响范围','第 '+p.episode+' 集　·　'+tasks[key][2])
   +hint(p.demo?'示例会更新工作稿和记录，使用预置画面和配音。':'按最新工作稿更新本机生成的相关产物。'))]
 }
 function progressHTML(){return changes('run').join('')}
 function version(){show(...changes('review'),'请复核修改后的版本',btn('reject','再次修改')+btn('review-adopt','采用新版本','primary'))}
 function voice(index){
  const line=scriptLines(p)[index]
  if(!line)return toast('暂无可试听的英文对白')
  const sample=splitSpeaker(line)?.[2]||line
  const wave=()=>'<span class="rv-wave">'+Array.from({length:58},(_,i)=>'<i style="height:'+Math.round(8+Math.abs(Math.sin(i*48)*Math.sin(i*.27))*92)+'%"></i>').join('')+'</span>'
  const choices=['柔和','清亮','沉静'].map((s,j)=>btn('review-listen:'+j,'<span>▷　'+s+'试读</span>'+wave(),'rv-voice'+((p.voiceIndex||0)===j?' rv-on':''))).join('')
  const src=lookImages()[0]?.src
  show(modulePanel('试听与选版',(src?img(src,'rv-cast'):'')+row('试听台词',sample,action('line:'+index,'对白选版'))+wave(),project()),modulePanel('当前音色',choices+hint('使用浏览器英文试读。选择会保留在本项目，预置影片的原声不变。')),'试听与选版',btn('review-apply','使用当前音色','primary'))
  let selection=p.voiceIndex||0
  const rates=[1,1.08,.9]
  const items=all('.rv-voice')
  items.forEach((el,j)=>el.onclick=()=>{
   selection=j;items.forEach((b,n)=>b.classList.toggle('rv-on',j===n))
   speak(sample,rates[j],[1,1.2,.84][j])
  })
  dialog.querySelector('[data-a=review-apply]').onclick=async()=>{
   if(!canEdit())return toast('请在本人确认节点修改')
   p.voiceIndex=selection;p.voiceRate=rates[selection]
   log(p,'更新试听偏好',['柔和','清亮','沉静'][selection],'制作人')
   try{await save(p);dirty=true;dismiss()}catch(e){toast(e.message)}
  }
 }
 function documentSample(i){
  const [title,work,rev,body,status]=pdfBody(i)
  const paper='<article class="rv-sheet"><small>INKREEL　 /　 PDF</small><h2>'+esc(title)+'</h2><p>'+esc(work)+'</p>'+esc(body)+'<p>'+esc(rev)+'</p><strong>'+esc(status)+'</strong></article>'
  show(modulePanel(title,paper,project()),modulePanel('样本信息',row('作品名称',p.title)+row('文件格式','PDF')+row('制作版本','v'+p.v)+hint('仅供核对。正式交付前请核实素材来源和授权文件。')),status,btn('getpdf:'+i,'下载演示 PDF','primary'))
 }
 function receipt(){
  const r=p.receipt
  if(!r)return
  show(modulePanel('下载回执',row('整剧交付包',r.name)+row('打包时间',r.time)+row('下载大小',(r.size/1048576).toFixed(2)+' MiB')+hint('已向浏览器提交下载。示例仅包含一份首集预演文件，其他剧集共用相同素材。'),project()),
   modulePanel('下载内容',row('成片与音轨','MP4　·　M4A',action('play'))+row('英文字幕','VTT',action('subtitles'))+row('剧本与改编','TXT',action('compare'))+row('发行物料','JPG　·　TXT',action('copy'))+row('授权与制作记录','两份未签发样本',action('docs'))),'交付包已生成',btn('zip','重新下载')+btn('works','前往我的作品','primary'))
 }
 function trial(){
  if(p.node!=='decide'||p.completed!==2||!p.demo)return
  show(modulePanel('第 3 集试片','<div class="rv-media">'+player()+'</div>','17 秒　·　样片'),
   modulePanel('试片检查',row('角色、场景一致性','已沿用前两集设定')+row('口型与配音同步','英文对白与字幕')+hint('各集共用第一集预演，本次只播放其中的 17 秒。')),'确认试片效果',btn('review-continue','继续制作剩余剧集','primary'))
  return playRange(dialog.querySelector('video'),22,39)
 }
 function run(key,n){
  switch(key){
  case 'review-receipt':return receipt()
  case 'review-trial':return trial()
  case 'review-continue':dismiss();return act('bulk')
  case 'review-doc':return documentView(n)
  case 'review-log':{const h=p.history[n];return asText(h.title,[h.time,h.who,h.info].join('\n'))}
  case 'review-ask':return assistant($('#ask').value.trim())
  case 'review-reject':return reject(n)
  case 'review-scope':$('#line').value=String(n);return $('#line').onchange()
  case 'review-version':return version()
  case 'review-adopt':
   if(!canEdit()||!p.reviewPending)return
   p.reviewPending=false;log(p,'采用新版本','v'+p.v,'制作人');dismiss(false);render();return save(p)
  }
 }
 return {documentView,documentSample,execution,assistant,segment,reject,progress:progressHTML,voice,run}
})()
