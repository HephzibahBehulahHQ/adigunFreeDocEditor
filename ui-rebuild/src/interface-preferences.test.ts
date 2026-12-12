import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readInterfacePreferences,interfaceText,INTERFACE_PREFERENCES_KEY} from './interface-preferences.ts';

test('all four owner-required locale codes survive the existing preference record', t=>{
 const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');let stored='';
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(key:string)=>key===INTERFACE_PREFERENCES_KEY?stored:null}});
 t.after(()=>{if(original)Object.defineProperty(globalThis,'localStorage',original);else Reflect.deleteProperty(globalThis,'localStorage')});
 for(const language of ['en','de','yo','pcm']){stored=JSON.stringify({language,theme:'dark'});assert.deepEqual(readInterfacePreferences(),{language,theme:'dark'})}
 stored=JSON.stringify({language:'unreviewed',theme:'invalid'});assert.deepEqual(readInterfacePreferences(),{language:'en',theme:'original'});
});
test('Yoruba and Nigerian Pidgin resolve real common editor commands while authored text stays intact',()=>{
 assert.equal(interfaceText('File','yo'),'Fáìlì');assert.equal(interfaceText('Save','yo'),'Fipamọ́');assert.equal(interfaceText('Save','pcm'),'Save am');assert.equal(interfaceText('Open','pcm'),'Open am');
 const authored='Customer project — =SUM(A1:A2)';for(const locale of ['en','de','yo','pcm'] as const)assert.equal(interfaceText(authored,locale),authored);
});
