import {SlidesColorGlyph} from './SlidesColorGlyph';
import {slideArrangeCommand,type SlideArrangeAction} from './slides-arrange';
import type {Editor} from '@tiptap/core';
import {SlidesRibbon,slideShapeCommandTypes,slideTextCommandNames} from './SlidesRibbon';
import {docFontFamilies,docPointSizes,readDocsFormat} from './docs-format';
import {readSlideAlignment} from './slides-text-engine';
import type {SlideShape} from './slides-shapes';
export interface SlidesRibbonConnectedProps {
 tab:string;editor:Editor|undefined;
 onAction:(command:string,value?:string)=>void;
 onCommand:(label:string)=>void;
 onShape:(type:SlideShape['type'])=>void;
 arrange?:(action:SlideArrangeAction)=>void;
 clipboard?:(action:'copy'|'cut'|'paste')=>void;
 shapeSelected?:boolean;
 busy?:boolean;
}
const direct:Record<string,string>={
 'slides.home.new-slide':'New Slide','slides.insert.new-slide':'New Slide',
 'slides.home.from-current-slide':'From Current Slide',
 'slides.home.from-current-slide.from-current-slide':'From Current Slide',
 'slides.home.from-current-slide.from-beginning':'From Beginning',
 'slides.slide-show.from-beginning':'From Beginning',
 'slides.slide-show.from-current-slide':'From Current Slide',
 'slides.home.delete-slide':'Delete Slide'
};
const clipboardActions:Record<string,'copy'|'cut'|'paste'>={'slides.home.copy':'copy','slides.home.cut':'cut','slides.home.paste':'paste','slides.home.paste.paste':'paste'};
const marks:Record<string,string>={'slides.home.bold':'bold','slides.home.italic':'italic','slides.home.underline':'underline','slides.home.strikethrough':'strike','slides.home.superscript':'superscript'};
const align:Record<string,string>={'slides.home.align-left':'left','slides.home.align-center':'center','slides.home.align-right':'right','slides.home.justify':'justify'};
export function SlidesRibbonConnected({tab,editor,onAction,onCommand,onShape,arrange,clipboard,shapeSelected=false,busy=false}:SlidesRibbonConnectedProps){
 const active=editor&&!editor.isDestroyed?editor:undefined;
 const selection=active?readDocsFormat(active):{fontFamily:'Calibri',fontSizePt:11,color:'#000000',highlight:'#fff09b'};
 const clipboardAvailable=(id:string)=>Boolean(clipboard&&!busy&&(clipboardActions[id]==='paste'||shapeSelected&&clipboardActions[id]));
 const family=active?selection.fontFamily??'':'',pointSize=!active||selection.fontSizePt===null?'':selection.fontSizePt+'pt';
 return <SlidesRibbon tab={tab} inspectionBlocked={busy}
  unavailableReason={id=>slideArrangeCommand(id)?busy?'Finish the pending clipboard operation before arranging shapes.':'Select an editable shape to arrange it.':undefined}
  isAvailable={id=>Boolean(arrange&&shapeSelected&&!busy&&slideArrangeCommand(id)||clipboardAvailable(id)||slideShapeCommandTypes[id]||direct[id]||(active&&slideTextCommandNames[id]))}
  isChecked={id=>marks[id]?active?.isActive(marks[id])??false:align[id]?readSlideAlignment(active)===align[id]:undefined}
  onCommand={(id)=>{const arrangement=slideArrangeCommand(id);if(arrangement){if(arrange&&shapeSelected&&!busy)arrange(arrangement);return}const operation=clipboardActions[id];if(operation){if(clipboardAvailable(id))clipboard?.(operation);return}const shape=slideShapeCommandTypes[id];if(shape){onShape(shape);return}const command=slideTextCommandNames[id];if(command&&active){onAction(command);return}if(direct[id])onCommand(direct[id])}}
  renderControl={item=>{
   if(item.id==='slides.home.font-family')return <label className="slides-font-field"><span>Font Family</span><select aria-label="Font family" disabled={!active} value={family} onChange={event=>onAction('fontName',event.target.value)}>{!family&&<option value="" aria-label={active?'Mixed font families':'No text selected'}/>}{family&&!docFontFamilies.includes(family)&&<option value={family}>{family}</option>}{docFontFamilies.map(font=><option key={font}>{font}</option>)}</select></label>;
   if(item.id==='slides.home.font-size')return <label className="slides-font-field"><span>Font Size</span><select aria-label="Font size" disabled={!active} value={pointSize} onChange={event=>onAction('fontSize',event.target.value)}>{!pointSize&&<option value="" aria-label={active?'Mixed font sizes':'No text selected'}/>}{selection.fontSizePt!==null&&!docPointSizes.includes(selection.fontSizePt)&&<option value={pointSize}>{selection.fontSizePt}</option>}{docPointSizes.map(size=><option key={size} value={size+'pt'}>{size}</option>)}</select></label>;
   // Native color inputs implement selection styling; the shared renderer preserves their companion menu inventory.
   if(item.id==='slides.home.font-color')return <label className="slides-font-field slides-font-color-field" style={{borderBottomColor:selection.color}}><span>Font Color</span><SlidesColorGlyph/><input aria-label="Text color" type="color" disabled={!active} value={selection.color} onChange={event=>onAction('foreColor',event.target.value)}/></label>;
   if(item.id==='slides.home.text-highlight-color')return <label className="slides-font-field slides-font-color-field" style={{borderBottomColor:selection.highlight}}><span>Text Highlight Color</span><SlidesColorGlyph highlight/><input aria-label="Text highlight color" type="color" disabled={!active} value={selection.highlight} onChange={event=>onAction('hiliteColor',event.target.value)}/></label>;
   return undefined;
  }}/>
}
