const urls={},models={}
let api
async function boot(core){
 for(const k in core)urls[k]=URL.createObjectURL(core[k])
 api=await import(urls.lib)
 const {env}=api
 env.useBrowserCache=false;env.allowRemoteModels=false;env.allowLocalModels=true
 env.localModelPath='/embedded/'
 Object.assign(env.backends.onnx.wasm,{numThreads:1,proxy:false,wasmPaths:{mjs:urls.module,wasm:urls.wasm}})
 const native=self.fetch.bind(self)
 self.fetch=(input,opts)=>{
  const name=String(input.url||input)
  if(name.startsWith('blob:'))return native(input,opts)
  const file=urls[name.replace(/^\/embedded\//,'')]
  return file?native(file):Promise.resolve(new Response(null,{status:404}))
 }
}
async function load(kind){
 const opts={device:'wasm',dtype:'q8',local_files_only:true}
 if(kind==='voice'){
  const {phonemize}=await import(urls['voice/phonemizer.js'])
  const model=await api.StyleTextToSpeech2Model.from_pretrained(kind,opts)
  const tokenizer=await api.AutoTokenizer.from_pretrained(kind,opts)
  return async ({text,voice,speed})=>{
   const ipa=(await phonemize(text.replace(/[’‘]/g,"'").replace(/…/g,', '),'en-us')).join(' ')
   const {input_ids}=tokenizer(ipa)
   const v=await (await fetch('/embedded/voice/voices/expr-voice-'+voice+'.bin')).arrayBuffer()
   const result=await model({input_ids,style:new api.Tensor('float32',new Float32Array(v),[1,256]),speed:new api.Tensor('float32',new Float32Array([speed||1]),[1])})
   return new Float32Array(Object.values(result)[0].data)
  }
 }
 const type={opus:'translation',meaning:'feature-extraction',whisper:'automatic-speech-recognition',vision:'image-classification'}[kind]
 const model=await api.pipeline(type,kind,opts)
 if(kind==='meaning')return async lines=>(await model(lines,{pooling:'mean',normalize:true})).tolist()
 if(kind==='vision')return async ({data,width,height})=>model(new api.RawImage(data,width,height,4),{top_k:4})
 if(kind==='whisper')return async pcm=>model(pcm,{language:'chinese',task:'transcribe',return_timestamps:true,chunk_length_s:28,stride_length_s:3,num_beams:1,max_new_tokens:192})
 return async ({text,sample})=>(await model(text,{num_beams:1,do_sample:!!sample,top_k:4,temperature:.8,max_new_tokens:Math.min(256,Math.max(20,text.length*3+8)),no_repeat_ngram_size:4}))[0].translation_text
}
let chain=Promise.resolve()
self.onmessage=({data})=>{
 chain=chain.then(async()=>{
  const {id,kind,payload,init,core}=data
  try{
   if(core)await boot(core)
   for(const k in init)urls[k]=URL.createObjectURL(init[k])
   models[kind]??=await load(kind)
   const result=await models[kind](payload)
   self.postMessage({id,result})
  }catch(e){self.postMessage({id,error:String(e)})}
 })
}
