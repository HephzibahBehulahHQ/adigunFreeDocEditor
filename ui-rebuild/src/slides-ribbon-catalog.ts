/** Ordered owner-reference inventory. Visibility is separate from implementation status. */
export interface SlidesRibbonItem {id:string;label:string;icon?:string;children?:SlidesRibbonItem[];control?:string}
export interface SlidesRibbonGroup {id:string;label:string;items:SlidesRibbonItem[];launcher?:SlidesRibbonItem}
export interface SlidesRibbonTab {id:string;label:string;groups:SlidesRibbonGroup[]}
const slug=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const icons:Record<string,string>={'Format Painter':'Paintbrush',Paste:'Clipboard',Cut:'Scissors',Copy:'Copy','From Current Slide':'SquarePlay','From Beginning':'SquarePlay','New Slide':'FilePlus','AI Generate Page':'Sparkles',Layout:'LayoutTemplate',Reset:'RotateCcw',Section:'Folder','Delete Slide':'Trash2','Font Family':'Type','Font Size':'Type','Grow Font':'AArrowUp','Shrink Font':'AArrowDown','Clear Formatting':'Eraser',Bold:'Bold',Italic:'Italic',Underline:'Underline',Strikethrough:'Strikethrough','Text Shadow':'Sun',Superscript:'Superscript','Font Color':'Baseline','Text Highlight Color':'Highlighter',Bullets:'List',Numbering:'ListOrdered','Decrease Indent':'IndentDecrease','Increase Indent':'IndentIncrease','Text Direction':'ArrowDownAZ','Line Spacing':'ArrowDownUp',Columns:'Columns2','Align Left':'AlignLeft','Align Center':'AlignCenter','Align Right':'AlignRight',Justify:'AlignJustify','Distribute Text':'AlignHorizontalDistributeCenter','Align Text':'AlignVerticalJustifyCenter',Shapes:'Shapes',Pictures:'Image','Shape Fill':'PaintBucket','Text Box':'TextSelect',Arrange:'Layers','Shape Outline':'Pencil','Shape Effects':'Sparkles',Find:'Search',Select:'MousePointer2',Translation:'Languages',Table:'Table',Screenshot:'Scissors',Icons:'Shapes',Chart:'ChartColumn','Adigun Art':'Network','Smart Graphics':'Network',WordArt:'Type',Resources:'Library',Video:'Video',Audio:'Volume2',Symbol:'Omega',Equation:'Radical',Comment:'MessageSquare','Header & Footer':'PanelBottom','Action Settings':'MousePointerClick',Link:'Link',Object:'FileBox',Attachments:'Paperclip','Slide Size':'Maximize','Format Background':'PaintBucket','Animation Pane':'PanelRight','Presenter View':'Presentation','Set Up Slide Show':'Settings','Spell Check':'SpellCheck',Thesaurus:'BookOpen','New Comment':'MessageSquarePlus','Delete Comment':'MessageSquareOff','Normal View':'PanelsTopLeft','Slide Sorter':'Grid2X2','Reading View':'BookOpen','Notes Page':'NotebookPen',Ruler:'Ruler',Gridlines:'Grid2X2',Guides:'Move',Zoom:'ZoomIn','Fit to Window':'Maximize','Run Macro':'Code','Macro Security':'Shield','Add-ins':'Box','COM Add-ins':'Boxes','Adigun Add-ins':'Box','Development Tools':'CodeXml','Export to Image':'Image','Export to PDF':'FileText','Screen Recorder':'Video','AI Generate Slides':'Sparkles','AI Spell Check':'SpellCheck','AI Proofreading':'BadgeCheck','Parallel Translate':'Languages','Generate Speaker Notes':'NotebookPen','Rewrite Slide Concisely':'Pencil','Add Visual Slide':'ImagePlus','Chat History':'History',Settings:'Settings'};
const item=(tab:string,label:string,children?:string[],control?:string):SlidesRibbonItem=>({id:`slides.${slug(tab)}.${slug(label)}`,label,icon:icons[label]??'FileText',...(children?{children:children.map(child=>({id:`slides.${slug(tab)}.${slug(label)}.${slug(child)}`,label:child}))}:{}),...(control?{control}:{})});
const group=(tab:string,label:string,items:(string|[string,string[]]|[string,undefined,string])[]):SlidesRibbonGroup=>({id:`slides.${slug(tab)}.group.${slug(label)}`,label,items:items.map(v=>typeof v==='string'?item(tab,v):item(tab,v[0],v[1],v[2]))});
const layouts=['Title Slide','Title and Content','Section Header','Two Content','Comparison','Blank'];
const shapes=['Rectangle','Oval','Line','Arrow','Rounded Rectangle'];
const pictures=['This Device','Online Pictures'];
const textBox=['Horizontal Text Box','Vertical Text Box'];
const arrange=['Bring to Front','Send to Back','Bring Forward','Send Backward','Selection Pane','Align Left','Align Center','Align Right','Align Top','Align Middle','Align Bottom','Group','Ungroup','Rotate Right 90°','Rotate Left 90°','Flip Vertical','Flip Horizontal'];
const color=['Theme Colors','Standard Colors','More Colors'];
export const slidesRibbonTabs:SlidesRibbonTab[]=[
{id:'Home',label:'Home',groups:[
 group('Home','Clipboard',['Format Painter',['Paste',['Paste','Keep Source Formatting','Use Destination Theme','Paste Special']],'Cut','Copy']),
 group('Home','Slide Show',[['From Current Slide',['From Current Slide','From Beginning']]]),
 group('Home','Slides',[['New Slide',layouts],'AI Generate Page',['Layout',layouts],'Reset',['Section',['Add Section','Rename Section','Remove Section','Remove All Sections','Collapse All','Expand All']],'Delete Slide']),
 group('Home','Font', [['Font Family',undefined,'font-family'],['Font Size',undefined,'font-size'],'Grow Font','Shrink Font','Clear Formatting','Bold','Italic','Underline','Strikethrough','Text Shadow','Superscript',['Font Color',color],['Text Highlight Color',color]]),
 group('Home','Paragraph', [['Bullets',['None','Filled Circle','Hollow Circle','Square','More Bullets']],['Numbering',['None','1. 2. 3.','a. b. c.','I. II. III.','More Numbering']],'Decrease Indent','Increase Indent',['Text Direction',['Horizontal','Vertical','Rotate All Text 90°','Rotate All Text 270°']],['Line Spacing',['1.0','1.5','2.0','Line Spacing Options']],['Columns',['One','Two','Three','More Columns']],'Align Left','Align Center','Align Right','Justify','Distribute Text',['Align Text',['Top','Middle','Bottom']],'Convert to Smart Graphics']),
 group('Home','Drawing', [['Shapes',shapes],['Pictures',pictures],['Shape Fill',color],['Text Box',textBox],['Arrange',arrange],['Shape Outline',[...color,'No Outline','Weight','Dashes']],['Shape Effects',['Shadow','Reflection','Glow','Soft Edges','Bevel','3-D Rotation']]]),
 group('Home','Editing', [['Find',['Find','Replace']],['Select',['Select All','Select Objects','Selection Pane']],['Translation',['Select & Translate','Parallel Translate']]])
]},
{id:'Insert',label:'Insert',groups:[
 group('Insert','Slides',[['New Slide',layouts],'AI Generate Page']),
 group('Insert','Tables',[['Table',['Insert Table','Draw Table','Excel Spreadsheet']]]),
 group('Insert','Illustrations',[['Pictures',pictures],['Screenshot',['Available Windows','Screen Clipping']],['Shapes',shapes],'Icons','Chart','Adigun Art','Smart Graphics']),
 group('Insert','Text',[['Text Box',textBox],['WordArt',['Fill','Outline','Transform']],'Resources']),
 group('Insert','Media',[['Video',['This Device','Online Video']],['Audio',['This Device','Record Audio']]]),
 group('Insert','Symbols',[['Symbol',['More Symbols']],['Equation',['Insert Equation','Fraction','Script','Radical','Integral','Large Operator','Bracket','Function']]]),
 group('Insert','Comments',['Comment']),group('Insert','Header & Footer',[['Header & Footer',['Date and Time','Slide Number','Footer','Apply','Apply to All']]]),
 group('Insert','Links',['Action Settings',['Link',['Insert Link','Edit Link','Remove Link']]]),group('Insert','Objects',['Object','Attachments'])
]},
{id:'Design',label:'Design',groups:[group('Design','Themes',['Modern Corporate','Dark Tech','Minimal Light','Coral Accent','Midnight Blue']),group('Design','Customize',['Page Setup',['Slide Size',['Widescreen 16:9','Standard 4:3','Custom Size']],['Format Background',['Solid Fill','Gradient Fill']]])]},
{id:'Transitions',label:'Transitions',groups:[group('Transitions','Transition to This Slide',['None','Fade','Push','Wipe','Split','Zoom']),group('Transitions','Timing',[['Duration',undefined,'transition-duration'],'Apply to All'])]},
{id:'Animations',label:'Animations',groups:[group('Animations','Entrance Animations',['Appear','Fade In','Fly In','Zoom']),group('Animations','Advanced Animation',['Animation Pane'])]},
{id:'Slide Show',label:'Slide Show',groups:[group('Slide Show','Start Slide Show',['From Beginning','From Current Slide']),group('Slide Show','Set Up',['Presenter View','Set Up Slide Show'])]},
{id:'Review',label:'Review',groups:[group('Review','Proofing',['Spell Check','Thesaurus',['Translation',['Select & Translate','Parallel Translate']]]),group('Review','Comments',['New Comment','Delete Comment','Previous Comment','Next Comment']),group('Review','Compare',['Compare','Accept','Reject'])]},
{id:'View',label:'View',groups:[group('View','Presentation Views',['Normal View','Slide Sorter','Reading View','Notes Page']),group('View','Master Views',['Slide Master','Handout Master','Notes Master']),group('View','Show',['Ruler','Gridlines','Guides']),group('View','Zoom',['Zoom','Fit to Window']),group('View','Window',['New Window','Arrange All','Switch Windows'])]},
{id:'Tools',label:'Tools',groups:[group('Tools','Macros',['Run Macro','Macro Security']),group('Tools','Add-ins',['Add-ins','COM Add-ins','Adigun Add-ins','Development Tools'])]},
{id:'Premium',label:'Premium',groups:[group('Premium','Output',['Export to Image','Export to PDF','Screen Recorder']),group('Premium','AI Tools',['AI Generate Slides','AI Spell Check','AI Proofreading','Parallel Translate'])]},
{id:'Adigun AI',label:'Adigun AI',groups:[group('Adigun AI','Create',['Generate Speaker Notes','Rewrite Slide Concisely','Add Visual Slide']),group('Adigun AI','Assistant',['Chat History','Settings'])]}
];
// Official Arrange guide confirms these parent routes; preserve existing leaf IDs
// so the working single-object engine keeps its original command mapping.
const homeItems=slidesRibbonTabs[0].groups.flatMap(group=>group.items);
for(const group of slidesRibbonTabs[0].groups)if(['Clipboard','Font','Paragraph'].includes(group.label))group.launcher={id:'slides.home.'+slug(group.label)+'.dialog',label:group.label+' settings'};
const arrangement=homeItems.find(command=>command.label==='Arrange')!;
const originalArrange=arrangement.children!;
arrangement.children=[...originalArrange.filter(command=>!command.label.startsWith('Align ')&&!/^(Rotate|Flip) /.test(command.label)),
 {id:arrangement.id+'.select-all',label:'Select All'},
 {id:arrangement.id+'.align',label:'Align',children:originalArrange.filter(command=>command.label.startsWith('Align '))},
 {id:arrangement.id+'.rotate',label:'Rotate',children:originalArrange.filter(command=>/^(Rotate|Flip) /.test(command.label))}];
const spacing=homeItems.find(command=>command.label==='Line Spacing')!;
spacing.children!.splice(3,0,...['2.5','3.0'].map(label=>({id:spacing.id+'.'+slug(label),label})));
/** Missing authoritative menus stay explicit: these candidates must not be claimed exact parity. */
export const slidesRibbonReferenceGaps=['Review','View','Tools','Premium','Adigun AI submenu details beyond the three source-defined slide assistant commands'];
export function slidesRibbonInventory(){return slidesRibbonTabs.map(tab=>{const walk=(items:SlidesRibbonItem[]):number=>items.reduce((n,i)=>n+1+walk(i.children??[]),0);return {tab:tab.id,groups:tab.groups.length,launchers:tab.groups.filter(group=>group.launcher).length,controls:tab.groups.reduce((n,g)=>n+g.items.length,0),nested:tab.groups.reduce((n,g)=>n+g.items.reduce((m,i)=>m+walk(i.children??[]),0),0)}})}
