import {SlidesFeatureOptions} from './SlidesFeaturePanel';
import type {ReactNode} from 'react';
import {OfficeRibbon,type OfficeRibbonItem} from './OfficeRibbon';
import {slidesRibbonTabs,type SlidesRibbonItem} from './slides-ribbon-catalog';
export interface SlidesRibbonProps {
 tab:string;
 inspectionBlocked?:boolean;
 onCommand:(id:string,item:SlidesRibbonItem)=>void;
 renderControl?:(item:OfficeRibbonItem)=>ReactNode|undefined;
 renderMenuHeader?:(ownerId:string,close:(restoreFocus?:boolean)=>void)=>ReactNode;
 renderFeatureBody?:(item:OfficeRibbonItem)=>ReactNode|undefined;
 renderFeatureFooter?:(item:OfficeRibbonItem,close:(restoreFocus?:boolean)=>void)=>ReactNode|undefined;
 /** A missing engine remains visible, marked unavailable; it never reports simulated success. */
 isAvailable?:(id:string)=>boolean;
 isChecked?:(id:string)=>boolean|undefined;
 unavailableReason?:(id:string)=>string|undefined;
}
export function SlidesRibbon({tab,onCommand,renderControl,isAvailable,isChecked,unavailableReason,inspectionBlocked=false,renderFeatureBody,renderFeatureFooter,renderMenuHeader}:SlidesRibbonProps){
 const entry=slidesRibbonTabs.find(value=>value.id===tab)??slidesRibbonTabs[0];
 const decorate=(items:SlidesRibbonItem[]):OfficeRibbonItem[]=>items.map(item=>({...item,...(item.label==='New Slide'||item.label==='From Current Slide'||item.id==='slides.home.paste'?{kind:'split' as const}:{}),...(!item.children&&isChecked?.(item.id)!==undefined?{kind:(item.id.startsWith('slides.home.layout.')||item.id.startsWith('slides.home.align-text.'))?'radio' as const:'button' as const,checked:isChecked?.(item.id)}:{}),...(item.id==='slides.home.paste'?{primaryDisabled:isAvailable?!isAvailable(item.id):true}:{}),...(item.children?{children:decorate(item.children)}:isAvailable&&!isAvailable(item.id)?{disabled:true,disabledReason:unavailableReason?.(item.id)}:{}),size:['slides.home.reset','slides.home.section','slides.home.delete-slide','slides.insert.adigun-art','slides.insert.smart-graphics','slides.insert.action-settings','slides.insert.link','slides.insert.object','slides.insert.attachments'].includes(item.id)?'small':['Font','Paragraph'].includes(entry.groups.find(group=>group.items.includes(item))?.label??'')?'small':'large'}));
 const find=(id:string,items:SlidesRibbonItem[]):SlidesRibbonItem|undefined=>{for(const item of items){if(item.id===id)return item;const child=find(id,item.children??[]);if(child)return child}};
 return <OfficeRibbon renderMenuHeader={renderMenuHeader} inspectUnavailable={!inspectionBlocked} renderFeatureFooter={renderFeatureFooter} renderPlaceholder={item=>renderFeatureBody?.(item)??<SlidesFeatureOptions item={item} context={item.disabledReason}/>} ariaLabel={`Slides ${entry.label} ribbon`} groups={entry.groups.map(group=>({...group,launcher:group.launcher?{...group.launcher,disabled:true}:undefined,items:decorate(group.items)}))} renderControl={renderControl} onCommand={id=>{const item=find(id,entry.groups.flatMap(group=>group.items));if(item)onCommand(id,item)}}/>;
}
/** IDs for engines already present before the complete inventory was introduced. */
export const slideShapeCommandTypes:Record<string,'rectangle'|'oval'|'line'|'arrow'|'roundedRectangle'>=Object.fromEntries(['home','insert'].flatMap(tab=>[['rectangle','rectangle'],['oval','oval'],['line','line'],['arrow','arrow'],['rounded-rectangle','roundedRectangle']].map(([label,type])=>[`slides.${tab}.shapes.${label}`,type]))) as Record<string,'rectangle'|'oval'|'line'|'arrow'|'roundedRectangle'>;
export const slideTextCommandNames:Record<string,string>={
 'slides.home.bold':'bold','slides.home.italic':'italic','slides.home.underline':'underline','slides.home.strikethrough':'strikeThrough','slides.home.superscript':'superscript','slides.home.clear-formatting':'clearFormatting','slides.home.grow-font':'growFont','slides.home.shrink-font':'shrinkFont','slides.home.align-left':'justifyLeft','slides.home.align-center':'justifyCenter','slides.home.align-right':'justifyRight','slides.home.justify':'justifyFull'
};
