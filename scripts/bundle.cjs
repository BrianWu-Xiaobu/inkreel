// Local file with lazy decoding of browser model shards. No fetch to external services.
const fs=require('node:fs'),path=require('node:path')
process.chdir(path.join(__dirname,'../studio'))
fs.mkdirSync('../build',{recursive:true})
const out='../build/INKREEL-2.0-零点回声-本地演示.html',tmp=out+'.building'
const read=f=>fs.readFileSync(f,'utf8')
const types={jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',png:'image/png',svg:'image/svg+xml',mp4:'video/mp4',m4a:'audio/mp4',vtt:'text/vtt',js:'text/javascript',bin:'application/octet-stream'}
const embedded=['worker.js','en.vtt','echo.mp4','echo.m4a','episode.mp4',...['art','models'].flatMap(folder=>fs.readdirSync(folder).filter(n=>!n.startsWith('.')).map(n=>folder+'/'+n))]
const escScript=s=>s.replace(/<\/script/gi,'<\\/script')
const code=s=>'<script>'+escScript(s)+'</script>'
const plain=s=>'<script type="text/plain">'+escScript(s)+'</script>'
const bootstrap=code('window.bundledUrl='+function(url){
 const tag=document.getElementById('file:'+url)
 if(!tag)return url
 if(!tag.blob){
 const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(tag.textContent):Uint8Array.from(atob(tag.textContent),x=>x.charCodeAt(0))
 tag.blob=URL.createObjectURL(new Blob([bytes],{type:tag.dataset.mime}));tag.textContent=''
 }
 return tag.blob
}.toString())
const cssUrls=[]
const styleLink=/<link rel="stylesheet" href="([^"]+)">/g
const template=read('index.html')
const css=Array.from(template.matchAll(styleLink), match=>read(match[1])).join('\n').replace(/url\((art\/[^)]+)\)/g,(_,f)=>{
 let i=cssUrls.indexOf(f);if(i<0)i=cssUrls.push(f)-1
 return 'var(--u'+i+')'
})
let html=template.replace(styleLink,'').replace(/<link rel="icon".*?>/,'<link rel="icon" href="data:,">').replace('</head>',()=>'<style>'+css+'</style></head>')
const k=html.indexOf('<script src=')
fs.writeFileSync(tmp,html.slice(0,k)+bootstrap)
for(const f of embedded)fs.appendFileSync(tmp,'<script id="file:'+f+'" type="application/octet-stream" data-mime="'+types[f.split('.').pop()]+'">'+fs.readFileSync(f).toString('base64')+'</script>\n')
for(const f of ['NOTICE.txt','WebM-LICENSE','ONNX-LICENSE','Transformers-LICENSE','jszip-license.txt'])fs.appendFileSync(tmp,plain(read(f)))
if(cssUrls.length)fs.appendFileSync(tmp,code(JSON.stringify(cssUrls)+'.forEach((f,i)=>document.documentElement.style.setProperty("--u"+i,"url("+window.bundledUrl(f)+")"))'))
fs.appendFileSync(tmp,html.slice(k).replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>code(read(file))))
fs.renameSync(tmp,out);console.log(path.resolve(out),fs.statSync(out).size)

