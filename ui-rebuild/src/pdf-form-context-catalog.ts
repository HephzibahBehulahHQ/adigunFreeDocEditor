import type {OfficeRibbonGroup,OfficeRibbonItem} from './OfficeRibbon';
const pending=(id:string,label:string,icon:string,children?:readonly OfficeRibbonItem[]):OfficeRibbonItem=>({id:'pdf-form-'+id,label,icon,size:'large',disabled:!children?.length,...(children?{children}:{}),...(!children?.length?{kind:'split' as const}:{})});
const field=(id:string,label:string,icon:string):OfficeRibbonItem=>({id:'pdf-form-field-'+id,label,icon,disabled:true});
export const pdfFormContextLabel='Form Editing';
export const pdfFormFieldChoices=[field('text','Text Field','TextCursorInput'),field('checkbox','Checkbox','Square'),field('radio','Radio Button','Circle'),field('dropdown','Drop-down Menu','ChevronDown'),field('list','List Box','List'),field('button','Button','MousePointer2')] as const;
/** Screenshot labels; no native group captions are visible. Empty captions are intentional. */
export const pdfFormContextGroups:readonly OfficeRibbonGroup[]=[
 {id:'pdf-form-navigation',label:'',items:[{id:'pdf-form-pan',label:'Pan',icon:'Hand',size:'small'},{id:'pdf-form-select',label:'Select',icon:'MousePointer2',size:'small',disabled:true}]},
 {id:'pdf-form-fields',label:'',items:[pending('add-field','Add Form Field','TextCursorInput',pdfFormFieldChoices)]},
 {id:'pdf-form-fonts',label:'',items:[{...pending('font','Font','Type'),size:'small'},{...pending('font-size','Font Size','Type'),size:'small'}]},
 {id:'pdf-form-font-color-group',label:'',items:[pending('font-color','Font Color','Baseline')]},
 {id:'pdf-form-appearance',label:'',items:[pending('fill','Fill','PaintBucket'),pending('border-color','Border Color','Square')]},
 {id:'pdf-form-stroke',label:'',items:[{...pending('style','Style','Spline',['Solid line','Dashed line'].map((label,index)=>({id:'pdf-form-style-'+index,label,disabled:true}))),size:'small'},{...pending('line-width','Line Width','Weight',Array.from({length:12},(_,index)=>({id:'pdf-form-width-'+(index+1),label:(index+1)+'pt',disabled:true}))),size:'small'}]},
 {id:'pdf-form-exit-group',label:'',items:[{id:'pdf-form-exit',label:'Exit',icon:'X',size:'large'}]}
];
