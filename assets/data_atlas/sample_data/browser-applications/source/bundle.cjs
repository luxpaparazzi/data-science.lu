const fs=require('fs')
require('esbuild').build({entryPoints:['room.jsx'],outfile:'app.js',minify:true,bundle:true,format:'iife',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"','import.meta.env.DEV':'false'},plugins:[{name:'offline-worker',setup(build){build.onLoad({filter:/WasmDuckDbConnector\.js$/},args=>{
let s=fs.readFileSync(args.path,'utf8').replaceAll('globalThis.location.origin','"https://atlas.invalid"').replace('new Blob([`importScripts("${workerScriptUrl}");`]','new Blob([globalThis.embeddedWorker]')
if(!s.includes('globalThis.embeddedWorker'))throw Error('connector format')
return {contents:s,loader:'js'}
})}}]}).catch(()=>process.exit(1))
