import {docsRibbonCatalog as original,docsRibbonCommand as originalCommand,type DocsRibbonTab} from './docs-ribbon-catalog.ts';
import type {OfficeRibbonGroup,OfficeRibbonItem} from './OfficeRibbon';
const leaf=(parent:string,id:string,label:string,icon='Settings'):OfficeRibbonItem=>({id:parent+'.'+id,label,icon,disabled:true});
const breaks=(parent:string)=>[['page-break','Page Break'],['column-break','Column Break'],['line-break','Line Break'],['next-page-section','Next Page Section Break'],['continuous-section','Continuous Section Break'],['even-page-section','Even Page Section Break'],['odd-page-section','Odd Page Section Break']].map(([id,label])=>leaf(parent,id,label,'Section'));
/** Source-backed additions; ordering/version gaps and processing status are documented in the repo. */
export const docsMenuAdditions:Record<string,readonly OfficeRibbonItem[]>={
 'docs.review.track-changes':[leaf('docs.review.track-changes','options','Track Changes Options','Settings'),leaf('docs.review.track-changes','collaborate','Collaborate on Revisions with Others','Globe')],
 'docs.review.final-showing-markup':[['final-markup','Show Markup Final State'],['original-markup','Show Markup Original State'],['final','Final State'],['original','Original State']].map(([id,label])=>leaf('docs.review.final-showing-markup',id,label,'FileText')),
 'docs.review.show-markup':[{...leaf('docs.review.show-markup','balloons','Use Balloons','MessageSquare'),children:[leaf('docs.review.show-markup.balloons','inline','Show All Revisions Inline','AlignLeft')]}],
 'docs.page-layout.columns':[leaf('docs.page-layout.columns','more-columns','More Columns','Columns')],
 'docs.home.underline':[leaf('docs.home.underline','more-underlines','More Underlines','Underline')],
 'docs.home.strikethrough':[leaf('docs.home.strikethrough','emphasis-mark','Emphasis Mark','Type')],
 'docs.home.bullets':[leaf('docs.home.bullets','custom-bullets','Custom Bullets','List')],
 'docs.home.numbering':[{
  ...leaf('docs.home.numbering','more-numbering','More Numbering','ListOrdered'),children:[leaf('docs.home.numbering.more-numbering','custom','Custom','Settings'),leaf('docs.home.numbering.more-numbering','advanced','Advanced','SlidersHorizontal'),leaf('docs.home.numbering.more-numbering','multi-level','Multi-level Numbering','ListTree')],
 }],
 'docs.insert.table':[leaf('docs.insert.table','insert-table','Insert Table','Table'),leaf('docs.insert.table','draw-table','Draw Table','PenLine'),{...leaf('docs.insert.table','convert-text-to-table','Convert Text to Table','ArrowRightLeft'),separatorBefore:true},leaf('docs.insert.table','table-templates','Table Templates','Layout')],
 'docs.insert.breaks':breaks('docs.insert.breaks'),
 'docs.page-layout.breaks':breaks('docs.page-layout.breaks'),
 'docs.page-layout.watermark':[['confidential','Confidential'],['do-not-copy','Do Not Copy'],['draft','Draft'],['sample','Sample'],['insert-watermark','Insert Watermark'],['remove-watermark','Remove Watermark']].map(([id,label])=>leaf('docs.page-layout.watermark',id,label,'Stamp')),
};
function expand(item:OfficeRibbonItem):OfficeRibbonItem{const children=[...(item.children??[]),...(docsMenuAdditions[item.id]??[])].map(expand);return {...item,children:children.length?children:undefined}}
export const docsVisibleRibbonCatalog:Record<DocsRibbonTab,OfficeRibbonGroup[]>={...original};
for(const tab of Object.keys(original) as DocsRibbonTab[])docsVisibleRibbonCatalog[tab]=original[tab].map(group=>({...group,items:group.items.map(expand)}));
export function docsVisibleRibbonCommand(id:string):OfficeRibbonItem|undefined{const existing=originalCommand(id);if(existing)return existing;const visit=(items:readonly OfficeRibbonItem[]):OfficeRibbonItem|undefined=>{for(const item of items){if(item.id===id)return item;const found=item.children&&visit(item.children);if(found)return found}};for(const groups of Object.values(docsVisibleRibbonCatalog)){const item=visit(groups.flatMap(g=>g.items));if(item)return item}}
function addedIds(items:readonly OfficeRibbonItem[]):string[]{return items.flatMap(item=>[item.id,...addedIds(item.children??[])])}
export const docsNewMenuIds=new Set(addedIds(Object.values(docsMenuAdditions).flat()));
