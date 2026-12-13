import {slidePictureInsertionCommands} from './slides-picture-insertion';
import {SlideTextBoxInsertionCapture} from './SlideTextBoxInsertionCapture';
import {applyCapturedTextBoxInsertion,slideTextBoxInsertionCommands,type SlideTextBoxInsertionBinding,type SlideTextBoxInsertionScope} from './slides-text-boxes';
import {SlidesVerticalAlignmentCapture,type SlideVerticalAlignmentMenu} from './SlidesVerticalAlignmentCapture';
import {applyCapturedSlideVerticalAlignment,captureSlideVerticalAlignment,isCurrentSlideVerticalAlignment,readSlideVerticalAlignment,slideVerticalAlignmentCommands,type SlideVerticalAlignmentBinding} from './slides-vertical-align';
import {SlidesParagraphSettingsBody} from './SlidesParagraphSettingsBody';
import {useRef} from 'react';
import {SlidesFontSettingsBody} from './SlidesFontSettingsBody';
import type {SlideFontSettingsBinding} from './slides-font-settings';
import {slideLayoutCommand,slideLayoutGeometry,type SlideLayout} from './slides-layout';
import {slideThemeCommand,type SlideThemeName} from './slides-design';
import type {SlideShapeStylePatch} from './slides-shape-style';
import {PaintBucket,Pencil} from 'lucide-react';
import {SlidesColorGlyph} from './SlidesColorGlyph';
import {slideArrangeCommand,type SlideArrangeAction} from './slides-arrange';
import type {Editor} from '@tiptap/core';
import {SlidesRibbon,slideShapeCommandTypes,slideTextCommandNames} from './SlidesRibbon';
import {docFontFamilies,docPointSizes,readDocsFormat} from './docs-format';
import {readSlideAlignment} from './slides-text-engine';
import type {SlideShape} from './slides-shapes';
export interface SlidesRibbonConnectedProps {
 tab:string;editor:Editor|undefined;
 fontSettings?:SlideFontSettingsBinding;
 verticalAlignment?:SlideVerticalAlignmentBinding;
 textBoxInsertion?:SlideTextBoxInsertionBinding;pictureInsertion?:{available:()=>boolean;choose:()=>void};
 onAction:(command:string,value?:string)=>void;
 onCommand:(label:string)=>void;
 onShape:(type:SlideShape['type'])=>void;
 arrange?:(action:SlideArrangeAction)=>void;
 clipboard?:(action:'copy'|'cut'|'paste')=>void;
 shapeSelected?:boolean;
 busy?:boolean;
 importedScene?:boolean;layout?:SlideLayout;onLayout?:(layout:SlideLayout,insert:boolean)=>void;selectedShape?:SlideShape;onShapeStyle?:(patch:SlideShapeStylePatch)=>void;onShapeWeight?:()=>void;theme?:string;onTheme?:(theme:SlideThemeName)=>void;onBackground?:(mode:'solid'|'gradient')=>void;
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
export function SlidesRibbonConnected({tab,editor,onAction,onCommand,onShape,arrange,clipboard,shapeSelected=false,busy=false,importedScene=false,layout,onLayout,selectedShape,onShapeStyle,onShapeWeight,theme,onTheme,onBackground,fontSettings,verticalAlignment,textBoxInsertion,pictureInsertion}:SlidesRibbonConnectedProps){
 const closeTextSettings=useRef<((restoreFocus?:boolean)=>void)|undefined>(undefined);
 const textBoxMenu=useRef<SlideTextBoxInsertionScope|undefined>(undefined);
 const verticalMenu=useRef<SlideVerticalAlignmentMenu>({open:false});
 const currentVertical=captureSlideVerticalAlignment(verticalAlignment,busy);
 const verticalAvailable=()=>!!currentVertical&&(!verticalMenu.current.open||isCurrentSlideVerticalAlignment(verticalMenu.current.snapshot,verticalAlignment,busy));
 const active=!busy&&editor&&!editor.isDestroyed?editor:undefined;
 const selection=active?readDocsFormat(active):{fontFamily:'Calibri',fontSizePt:11,color:'#000000',highlight:'#fff09b'};
 const linear=selectedShape&&['line','arrow'].includes(selectedShape.type);
 const styleAvailable=(id:string)=>Boolean(selectedShape&&!busy&&onShapeStyle&&(id==='slides.home.shape-fill'&&!linear||id==='slides.home.shape-outline'||id==='slides.home.shape-outline.no-outline'&&!linear||id==='slides.home.shape-outline.weight'&&onShapeWeight));
 const legacyAvailable=(id:string)=>!importedScene&&!busy&&Boolean(onLayout&&slideLayoutCommand(id)||onTheme&&slideThemeCommand(id)||onBackground&&['slides.design.format-background.solid-fill','slides.design.format-background.gradient-fill'].includes(id));
 const clipboardAvailable=(id:string)=>Boolean(clipboard&&!busy&&(clipboardActions[id]==='paste'||shapeSelected&&clipboardActions[id]));
 const family=active?selection.fontFamily??'':'',pointSize=!active||selection.fontSizePt===null?'':selection.fontSizePt+'pt';
 return <SlidesRibbon tab={tab} inspectionBlocked={busy}
  renderMenuHeader={id=>id==='slides.home.align-text'?<SlidesVerticalAlignmentCapture binding={verticalAlignment} busy={busy} holder={verticalMenu}/>:['slides.home.text-box','slides.insert.text-box'].includes(id)?<SlideTextBoxInsertionCapture binding={textBoxInsertion} busy={busy} holder={textBoxMenu}/>:undefined}
  renderFeatureBody={item=>item.id==='slides.home.font.dialog'?<SlidesFontSettingsBody editor={active} binding={fontSettings} busy={busy} onApplied={()=>closeTextSettings.current?.()}/>:item.id==='slides.home.paragraph.dialog'?<SlidesParagraphSettingsBody editor={active} binding={fontSettings} busy={busy} onApplied={()=>closeTextSettings.current?.()}/>:undefined}
  renderFeatureFooter={(item,close)=>['slides.home.font.dialog','slides.home.paragraph.dialog'].includes(item.id)?(closeTextSettings.current=close,<button onClick={()=>close()}>Close</button>):undefined}
  unavailableReason={id=>slideVerticalAlignmentCommands[id]?'Select an imported PowerPoint text box and reopen Align Text.':importedScene&&(slideLayoutCommand(id)||slideThemeCommand(id)||id.startsWith('slides.design.format-background.'))?'Built-in design and layout settings apply to template slides. Imported PowerPoint objects are preserved.':slideArrangeCommand(id)?busy?'Finish the pending clipboard operation before arranging shapes.':'Select an editable shape to arrange it.':undefined}
  isAvailable={id=>Boolean((slidePictureInsertionCommands as readonly string[]).includes(id)&&!busy&&pictureInsertion?.available()||(slideTextBoxInsertionCommands as readonly string[]).includes(id)&&!busy&&textBoxInsertion?.capture()||slideVerticalAlignmentCommands[id]&&verticalAvailable()||legacyAvailable(id)||styleAvailable(id)||arrange&&shapeSelected&&!busy&&slideArrangeCommand(id)||clipboardAvailable(id)||!busy&&slideShapeCommandTypes[id]||!busy&&direct[id]||(active&&slideTextCommandNames[id]))}
  isChecked={id=>slideVerticalAlignmentCommands[id]?currentVertical?readSlideVerticalAlignment(currentVertical)===slideVerticalAlignmentCommands[id]:undefined:!importedScene&&slideLayoutCommand(id)&&!slideLayoutCommand(id)!.insert?(layout??'Title and Content')===slideLayoutCommand(id)!.layout:!importedScene&&slideThemeCommand(id)?theme===slideThemeCommand(id):marks[id]?active?.isActive(marks[id])??false:align[id]?readSlideAlignment(active,slideLayoutGeometry(layout).align)===align[id]:undefined}
  onCommand={(id)=>{if((slidePictureInsertionCommands as readonly string[]).includes(id)){if(!busy&&pictureInsertion?.available())pictureInsertion.choose();return}if((slideTextBoxInsertionCommands as readonly string[]).includes(id)){applyCapturedTextBoxInsertion(textBoxMenu.current,textBoxInsertion,busy);return}const vertical=slideVerticalAlignmentCommands[id];if(vertical){applyCapturedSlideVerticalAlignment(verticalMenu.current.snapshot,verticalAlignment,vertical,busy);return}const chosenLayout=slideLayoutCommand(id);if(chosenLayout){if(legacyAvailable(id))onLayout?.(chosenLayout.layout,chosenLayout.insert);return}const chosenTheme=slideThemeCommand(id);if(chosenTheme){if(legacyAvailable(id))onTheme?.(chosenTheme);return}if(id.startsWith('slides.design.format-background.')){if(legacyAvailable(id))onBackground?.(id.endsWith('gradient-fill')?'gradient':'solid');return}if(id==='slides.home.shape-outline.no-outline'){if(styleAvailable(id))onShapeStyle?.({lineWidth:0});return}if(id==='slides.home.shape-outline.weight'){if(styleAvailable(id))onShapeWeight?.();return}const arrangement=slideArrangeCommand(id);if(arrangement){if(arrange&&shapeSelected&&!busy)arrange(arrangement);return}const operation=clipboardActions[id];if(operation){if(clipboardAvailable(id))clipboard?.(operation);return}const shape=slideShapeCommandTypes[id];if(shape){if(!busy)onShape(shape);return}const command=slideTextCommandNames[id];if(command&&active){onAction(command);return}if(direct[id]&&!busy)onCommand(direct[id])}}
  renderControl={item=>{
   if(item.id==='slides.home.shape-fill'||item.id==='slides.home.shape-outline'){const fill=item.id==='slides.home.shape-fill',disabled=!styleAvailable(item.id);return <label className="slides-shape-style-field" data-slide-shape-format="true" style={{borderBottomColor:(fill?selectedShape?.fill:selectedShape?.stroke)??'#000000'}}>{fill?<PaintBucket size={14}/>:<Pencil size={14}/>}<span>{fill?'Shape Fill':'Shape Outline'}</span><input aria-label={fill?'Ribbon shape fill':'Ribbon shape outline'} type="color" disabled={disabled} value={(fill?selectedShape?.fill:selectedShape?.stroke)??'#000000'} onChange={event=>{if(!disabled)onShapeStyle?.(fill?{fill:event.target.value}:{stroke:event.target.value,...(selectedShape?.lineWidth===0?{lineWidth:1}:{})})}}/></label>}
   if(item.id==='slides.home.font-family')return <label className="slides-font-field"><span>Font Family</span><select aria-label="Font family" disabled={!active} value={family} onChange={event=>onAction('fontName',event.target.value)}>{!family&&<option value="" aria-label={active?'Mixed font families':'No text selected'}/>}{family&&!docFontFamilies.includes(family)&&<option value={family}>{family}</option>}{docFontFamilies.map(font=><option key={font}>{font}</option>)}</select></label>;
   if(item.id==='slides.home.font-size')return <label className="slides-font-field"><span>Font Size</span><select aria-label="Font size" disabled={!active} value={pointSize} onChange={event=>onAction('fontSize',event.target.value)}>{!pointSize&&<option value="" aria-label={active?'Mixed font sizes':'No text selected'}/>}{selection.fontSizePt!==null&&!docPointSizes.includes(selection.fontSizePt)&&<option value={pointSize}>{selection.fontSizePt}</option>}{docPointSizes.map(size=><option key={size} value={size+'pt'}>{size}</option>)}</select></label>;
   // Native color inputs implement selection styling; the shared renderer preserves their companion menu inventory.
   if(item.id==='slides.home.font-color')return <label className="slides-font-field slides-font-color-field" style={{borderBottomColor:selection.color}}><span>Font Color</span><SlidesColorGlyph/><input aria-label="Text color" type="color" disabled={!active} value={selection.color} onChange={event=>onAction('foreColor',event.target.value)}/></label>;
   if(item.id==='slides.home.text-highlight-color')return <label className="slides-font-field slides-font-color-field" style={{borderBottomColor:selection.highlight}}><span>Text Highlight Color</span><SlidesColorGlyph highlight/><input aria-label="Text highlight color" type="color" disabled={!active} value={selection.highlight} onChange={event=>onAction('hiliteColor',event.target.value)}/></label>;
   return undefined;
  }}/>
}
