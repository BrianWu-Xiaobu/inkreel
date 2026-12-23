// Local file with lazy decoding of browser model shards. No fetch to external services.
const fs=require('node:fs'),path=require('node:path')
process.chdir(path.join(__dirname,'../studio'))
fs.mkdirSync('../build',{recursive:true})
const out='../build/INKREEL-2.0-零点回声-本地演示.html',tmp=out+'.building'
const read=f=>fs.readFileSync(f,'utf8')
const types={png:'image/png',svg:'image/svg+xml',mp4:'video/mp4',m4a:'audio/mp4',vtt:'text/vtt',js:'text/javascript',bin:'application/octet-stream'}
const embedded=['worker.js','en.vtt','echo.mp4','echo.m4a','episode.mp4','sample.mp4',...['art','models'].flatMap(folder=>fs.readdirSync(folder).filter(n=>!n.startsWith('.')).map(n=>folder+'/'+n))]
const code=s=>'<script>'+s.replace(/<\/script/gi,'<\\/script')+'</script>'
const bootstrap=code('window.bundledUrl='+function(url){
 const tag=document.getElementById('file:'+url)
 if(!tag)return url
 if(!tag.blob){
 const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(tag.textContent):Uint8Array.from(atob(tag.textContent),x=>x.charCodeAt(0))
 tag.blob=URL.createObjectURL(new Blob([bytes],{type:tag.dataset.mime}));tag.textContent=''
 }
 return tag.blob
}.toString())
let html=read('index.html').replace(/<link rel="icon".*?>/,'<link rel="icon" href="data:,">').replace('<link rel="stylesheet" href="studio.css">',()=>'<style>'+read('studio.css').replace(/url\((art\/[^)]+)\)/g,(_,f)=>'url(data:image/png;base64,'+fs.readFileSync(f).toString('base64')+')')+'</style>')
const k=html.indexOf('<script src=')
fs.writeFileSync(tmp,html.slice(0,k)+bootstrap)
for(const f of embedded)fs.appendFileSync(tmp,'<script id="file:'+f+'" type="application/octet-stream" data-mime="'+types[f.split('.').pop()]+'">'+fs.readFileSync(f).toString('base64')+'</script>\n')
for(const f of ['NOTICE.txt','WebM-LICENSE','ONNX-LICENSE','Transformers-LICENSE','jszip-license.txt'])fs.appendFileSync(tmp,'<script type="text/plain">'+read(f)+'</script>')
fs.appendFileSync(tmp,html.slice(k).replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>code(read(file))))
fs.renameSync(tmp,out);console.log(path.resolve(out),fs.statSync(out).size)

