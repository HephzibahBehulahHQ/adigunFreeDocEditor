/** Source-backed UI inventory; these settings do not dispatch formatting engines. */
export const slideTextSettingsSources={
 font:'https://www.wps.com/academy/how-to-quickly-set-the-font-style/1861691/',
 characterSpacing:'https://help.wps.com/c/wps-slides-editing-collaboration/2079766033469612034-guide-to-using-character-spacing-feature-in-wps-slides?entry=category',
 underline:'https://help.wps.com/c/wps-slides-editing-collaboration/2079731853413339137-guide-to-using-the-underline-feature-in-wps-slides?entry=category',
 indentation:'https://help.wps.com/c/wps-slides-formatting-design/2104502282804121602-wps-slides-indentation-feature-user-guide?entry=category',
 alignment:'https://help.wps.com/c/wps-slides-editing-collaboration/2079769557611913218-guide-to-using-text-alignment-features-in-wps-slides',
 spacing:'https://help.wps.com/c/wps-slides-editing-collaboration/2079776027971756033-guide-to-using-the-line-spacing-feature-in-wps-slides'
} as const;
export const slidesTextContextEntries=[
 {id:'slides.context.text.font',label:'Font',settingsId:'slides.home.font.dialog',targets:['text-selection','text-box'],source:slideTextSettingsSources.characterSpacing},
 {id:'slides.context.text.paragraph',label:'Paragraph',settingsId:'slides.home.paragraph.dialog',targets:['text-selection','text-box'],source:slideTextSettingsSources.spacing}
] as const;
export interface SlideTextSettingField {id:string;label:string;ariaLabel?:string;kind:'text'|'number'|'select'|'color'|'checkbox';options?:readonly string[];source:string;disabled?:boolean;referenceGap?:string}
export interface SlideTextSettingGroup {id:string;label:string;fields:readonly SlideTextSettingField[]}
export const slideFontSettingGroups:readonly SlideTextSettingGroup[]=[
 {id:'font',label:'Font',fields:[
  {id:'asian-font',label:'Asian text font',kind:'text',source:slideTextSettingsSources.font},
  {id:'latin-font',label:'Latin text font',kind:'text',source:slideTextSettingsSources.font},
  {id:'font-style',label:'Font style',kind:'select',options:['Regular','Bold','Italic','Bold Italic'],source:slideTextSettingsSources.font},
  {id:'font-size',label:'Size',ariaLabel:'Font size',kind:'number',source:slideTextSettingsSources.font}]},
 {id:'all-text',label:'All text',fields:[
  {id:'font-color',label:'Font color',kind:'color',source:slideTextSettingsSources.font},
  {id:'underline-style',label:'Underline style',kind:'select',disabled:true,source:slideTextSettingsSources.underline,referenceGap:'The guide confirms this dropdown but does not enumerate its styles; do not import PowerPoint-only choices.'},
  {id:'underline-color',label:'Underline color',kind:'color',source:slideTextSettingsSources.underline}]},
 {id:'effects',label:'Effects',fields:[
  {id:'all-caps',label:'All Caps',kind:'checkbox',source:slideTextSettingsSources.font},
  {id:'equalize-height',label:'Equalize Character Height',kind:'checkbox',source:slideTextSettingsSources.font}]},
 {id:'character-spacing',label:'Character Spacing',fields:[
  {id:'character-spacing',label:'Spacing',ariaLabel:'Character spacing',kind:'select',options:['Normal','Expanded','Condensed'],source:slideTextSettingsSources.characterSpacing},
  {id:'character-spacing-amount',label:'By (pt)',ariaLabel:'Character spacing amount',kind:'number',source:slideTextSettingsSources.characterSpacing},
  {id:'kerning',label:'Kerning for fonts',kind:'checkbox',source:slideTextSettingsSources.characterSpacing}]}
];
export const slideParagraphSettingGroups:readonly SlideTextSettingGroup[]=[
 {id:'general',label:'General',fields:[
  {id:'alignment',label:'Alignment',kind:'select',options:['Left','Center','Right','Justified','Distributed'],source:slideTextSettingsSources.alignment},
  {id:'direction',label:'Direction',kind:'select',options:['Left-to-Right','Right-to-Left'],source:slideTextSettingsSources.alignment}]},
 {id:'indentation',label:'Indentation',fields:[
  {id:'before-text',label:'Before text',kind:'number',source:slideTextSettingsSources.indentation},
  {id:'after-text',label:'After text',kind:'number',source:slideTextSettingsSources.indentation},
  {id:'measure-in',label:'Measure in',kind:'select',options:['Points','Inches','Centimeters','Millimeters','Characters'],source:slideTextSettingsSources.indentation},
  {id:'special',label:'Special',kind:'select',options:['None','First line','Hanging'],source:slideTextSettingsSources.indentation},
  {id:'indent-by',label:'By',kind:'number',source:slideTextSettingsSources.indentation}]},
 {id:'spacing',label:'Spacing',fields:[
  {id:'line-spacing',label:'Line spacing',kind:'select',options:['Single','1.5 lines','Double','Exactly','Multiple'],source:slideTextSettingsSources.spacing},
  {id:'line-spacing-amount',label:'At',ariaLabel:'Line spacing amount',kind:'number',source:slideTextSettingsSources.spacing},
  {id:'spacing-before',label:'Before',ariaLabel:'Paragraph spacing before',kind:'number',source:slideTextSettingsSources.spacing},
  {id:'spacing-after',label:'After',ariaLabel:'Paragraph spacing after',kind:'number',source:slideTextSettingsSources.spacing}]}
];
