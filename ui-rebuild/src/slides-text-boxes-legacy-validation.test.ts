import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {isFileDoc} from './model.ts';
import {validateSlideTextBoxDeck,slideTextBoxLimits} from './slides-text-boxes.ts';
const legacySlide=()=>({title:'Title',subtitle:'Subtitle',notes:'',theme:'Corporate Blue'});
function withoutTextEncoder(run:()=>void){const descriptor=Object.getOwnPropertyDescriptor(globalThis,'TextEncoder');try{Reflect.deleteProperty(globalThis,'TextEncoder');assert.equal(typeof TextEncoder,'undefined');run()}finally{if(descriptor)Object.defineProperty(globalThis,'TextEncoder',descriptor)}}
test('real legacy Docs and Sheets validation works without JSDOM-missing TextEncoder',()=>{
 const dom=new JSDOM('',{runScripts:'outside-only'});try{assert.equal(typeof (dom.window as unknown as {TextEncoder?:unknown}).TextEncoder,'undefined');const html='<h1>Imported content</h1><img src="x" onerror="window.nativeImportExecuted=true"><a href="javascript:alert(1)">Link</a>';
 const doc={id:'import',name:'Imported.adigun.json',kind:'docs',location:'Local',modified:'Just now',size:'1 KB',starred:false,html,cells:{},slides:[legacySlide()],page:1};const before=JSON.stringify(doc);
 withoutTextEncoder(()=>{assert.equal(isFileDoc(doc),true);assert.equal(isFileDoc({...doc,kind:'sheets',cells:{A1:'Ledger'}}),true);assert.equal(validateSlideTextBoxDeck(doc.slides),true);assert.equal(isFileDoc({...doc,slides:[{...legacySlide(),notes:42}]}),false);assert.equal(validateSlideTextBoxDeck([{...legacySlide(),shapes:'invalid'}] as never),false)});assert.equal(JSON.stringify(doc),before,'Validation leaves the HTML for the unchanged editor sanitizer');
 }finally{dom.window.close()}
});
test('native metadata including an empty text-box array retains whole-deck budgets and malformed refusal',()=>{
 const legacy={...legacySlide(),title:'X'.repeat(slideTextBoxLimits.textBytes+1)};assert.equal(validateSlideTextBoxDeck([legacy]),true,'Legacy acceptance profile is unchanged');assert.equal(validateSlideTextBoxDeck([{...legacy,textBoxes:[]}]),false,'Explicit empty native metadata still enables byte budget');assert.equal(validateSlideTextBoxDeck([legacy,{...legacySlide(),textBoxes:[]}]),false,'Native metadata enables aggregate budget across the complete deck');assert.equal(validateSlideTextBoxDeck([{...legacySlide(),textBoxes:[]}]),true);assert.equal(validateSlideTextBoxDeck([{...legacySlide(),textBoxes:null}] as never),false);assert.equal(validateSlideTextBoxDeck([{...legacySlide(),textBoxes:[{id:'bad',kind:'text',text:'',x:2,y:0,width:.2,height:.2}]}] as never),false);
});

test('picture and order metadata activate whole-deck budgets instead of the legacy early return',()=>{const oversized={...legacySlide(),title:'X'.repeat(slideTextBoxLimits.textBytes+1)};for(const metadata of [{pictures:[]},{freeObjectOrder:[]},{pictures:[],freeObjectOrder:[]}]){assert.equal(validateSlideTextBoxDeck([{...oversized,...metadata}]),false);assert.equal(validateSlideTextBoxDeck([oversized,{...legacySlide(),...metadata}]),false);assert.equal(validateSlideTextBoxDeck([{...legacySlide(),...metadata}]),true)}assert.equal(validateSlideTextBoxDeck([{...legacySlide(),pictures:null}] as never),false);assert.equal(validateSlideTextBoxDeck([{...legacySlide(),freeObjectOrder:['unknown']}] as never),false)});
