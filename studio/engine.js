const resource=window.bundledUrl||((url)=>url)
// Keep inputs and generated files local. Model assets load once, only on demand.
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)),uid=()=>crypto.randomUUID()
const urls={},blobs={},media=k=>urls[k]||k,previewSrc=q=>media(q.previewKey)
const database=new Promise((ok,err)=>{
 const r=indexedDB.open('inkreel-online',1)
 r.onupgradeneeded=()=>['projects','files'].forEach(s=>r.result.createObjectStore(s))
 r.onsuccess=()=>ok(r.result);r.onerror=()=>err(r.error)
})
async function db(store,method,...args){
 const d=await database
 return new Promise((ok,err)=>{
 const tx=d.transaction(store,method.startsWith('get')?'readonly':'readwrite')
 const r=tx.objectStore(store)[method](...args)
 tx.oncomplete=()=>ok(r.result);tx.onabort=()=>err(tx.error)
 })
}
const localFile=(k,b)=>b?db('files','put',b,k):db('files','get',k)
async function hydrate(q){
 const keys=[...q.refs,...Object.values(q.inputs).flatMap(i=>i.images||[])].map(f=>f.key)
 if(q.previewKey)keys.push(q.previewKey)
 if(q.inputs[14]?.audio)keys.push(q.inputs[14].audio)
 await Promise.all(keys.map(fileOf))
}
const pending=new Map(),loaded=new Set()
let bus,serial=0,order=Promise.resolve()
async function loadGroup(group){
 if(loaded.has(group))return {}
 const parts={}
 await Promise.all(Object.entries(weights[group]).map(async ([name,files])=>{
 const blocks=await Promise.all(files.map(async f=>{
 const res=await fetch(resource(f),{cache:'force-cache'})
 if(!res.ok)throw Error('模型加载失败，请检查网络')
 return res.arrayBuffer()
 }))
 parts[name]=new Blob(blocks,{type:name==='wasm'?'application/wasm':group==='core'||name.endsWith('.js')?'text/javascript':'application/octet-stream'})
 }))
 return parts
}
function offlineJob(kind,payload){
 const start=async()=>{
 if(!bus){
 bus=new Worker(resource('worker.js'))
 bus.onmessage=({data:d})=>{const v=pending.get(d.id);pending.delete(d.id);d.error?v.reject(Error(d.error)):v.resolve(d.result)}
 bus.onerror=()=>{bus.terminate();bus=null;loaded.clear();pending.forEach(t=>t.reject(Error('模型启动失败')));pending.clear()}
 }
 const core=loaded.has('core')?null:await loadGroup('core'),init=await loadGroup(kind)
 const id=++serial
 return new Promise((resolve,reject)=>{
 pending.set(id,{resolve,reject});bus.postMessage({id,kind,payload,init,core});loaded.add('core');loaded.add(kind)
 })
 }
 const job=order.then(start);order=job.catch(()=>{});return job
}
const offlineTranslate=(text,sample=false)=>offlineJob('opus',{text,sample})
async function work(q){
 const k=q.node
 if(q.demo||q.mixed)return
 if(k==='translate'){
 const names=new Map(),rows=[],src=sourceRows(q)
 for(const l of src){const m=matchChineseSpeaker(l);if(m)speakerLabel(m[1].trim(),names)}
 for(const line of src){
 updateJob(q,'正在改编英文对白 · '+(rows.length+1)+' / '+src.length)
 rows.push(await adaptRow(line,names))
 }
 q.dialogue=rows;renderEnglish(q)
 }
 if(k==='repair'&&!q.fail){
 for(const step of [7,8,10,11,14,15])if(q.inputs[step])await makeStep(q,step)
 }
 const stages={speech:[1],parse:[2],rewrite:[4],cast:[7],look:[8],shots:[10],grid:[11],join:[14,15]}
 for(const step of stages[k]||[])await makeStep(q,step)
 if(k==='audit')q.risk=/【待改写】|【待授权台词】/.test(sourceRows(q).join(''))
}
async function recognize(files){
 const refs=[],texts=[]
 for(const f of files){
 const video=f.type.startsWith('video/')||/\.(mp4|mov|webm)$/i.test(f.name),image=f.type.startsWith('image/')
 if(!video&&!image&&!/\.(txt|md|srt)$/i.test(f.name))throw Error('请上传视频、图片或 TXT、MD、SRT 剧本')
 if(!f.size)throw Error('文件为空')
 if(!video&&!image){
  const raw=(await f.text()).replace(/^\ufeff/,'').trim()
  const isSrt=/\.srt$/i.test(f.name)||srtTimeRe.test(raw)
  const t=isSrt?parseSrt(raw):raw
  if(!t||!cleanScriptRows(t).length)throw Error('剧本内容为空')
  texts.push(t)
 }
 refs.push({key:await storeFile(f),name:f.name,video,image})
 }
 const text=texts.join('\n'),videos=refs.filter(f=>f.video)
 const language=t=>(t.match(/[\u3400-\u9fff]/g)||[]).length*3<(t.match(/[a-z]/gi)||[]).length?'en':'zh'
 const kind=text?language(text):videos.length?'video':'images'
 const norm=t=>t.replace(/\s/g,'')
 let mixed=text&&norm(text)===norm(dragonScript)
 if(!text&&videos.length===1){
 const b=await fileOf(videos[0].key)
 if(b.size<12e6){const digest=await crypto.subtle.digest('SHA-256',await b.arrayBuffer());mixed=!!originalHashes[Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')]}
 }
 const q=fresh(mixed?'mixed':kind,false)
 Object.assign(q,{refs,text,hasVideo:!!videos.length})
 if(!mixed)q.title=(text.match(/《([^》\n]+)》/)?.[1]||files[0].name.replace(/\.[^.]+$/,'')).slice(0,52)
 if(kind==='en')q.en=cleanScriptRows(text,false).join('\n')
 if(!mixed&&texts.length>1&&new Set(texts.map(language)).size>1){
  q.alternatives={zh:[],en:[]}
  texts.forEach((t,i)=>q.alternatives[language(t)].push(t))
  q.needsSource=true
 }
 return q
}
