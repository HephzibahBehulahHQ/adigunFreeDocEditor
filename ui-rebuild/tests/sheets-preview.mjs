import {spawn} from 'node:child_process';
import {stripVTControlCharacters} from 'node:util';
import {fileURLToPath} from 'node:url';
/** Each direct-run Sheets test owns port 4175 only; explicit SHEETS_URL reuses an external server. */
export async function launchSheetsBrowser(chromium,options){
 const address=process.env.SHEETS_URL||'http://127.0.0.1:4175/#studio';let server,logs='';
 const stop=()=>{server?.kill();};
 try{
  if(!process.env.SHEETS_URL){
   server=spawn(process.execPath,[fileURLToPath(new URL('../node_modules/vite/bin/vite.js',import.meta.url)),'preview','--host','127.0.0.1','--port','4175','--strictPort'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'pipe'});
   server.stdout.on('data',data=>logs+=data);server.stderr.on('data',data=>logs+=data);
   let startupError;server.once('error',error=>{startupError=error});let ready=false;
   for(let index=0;index<100;index++){if(startupError)throw startupError;if(server.exitCode!==null)throw Error('Sheets preview failed: '+logs);try{if(!stripVTControlCharacters(logs).includes('http://127.0.0.1:4175/')){await new Promise(resolve=>setTimeout(resolve,100));continue}const response=await fetch(address);if(response.ok){await new Promise(resolve=>setTimeout(resolve,100));if(server.exitCode!==null)throw Error('Sheets preview failed: '+logs);ready=true;break}}catch(error){if(server.exitCode!==null)throw error}await new Promise(resolve=>setTimeout(resolve,100));}
   if(!ready)throw Error('Sheets preview startup timed out: '+logs);
  }
  const browser=await chromium.launch(options),interrupt=()=>{stop();process.exit(130)},terminate=()=>{stop();process.exit(143)};process.once('exit',stop);process.once('SIGINT',interrupt);process.once('SIGTERM',terminate);browser.once('disconnected',()=>{stop();process.removeListener('exit',stop);process.removeListener('SIGINT',interrupt);process.removeListener('SIGTERM',terminate)});return {browser,address};
 }catch(error){stop();throw error;}
}
