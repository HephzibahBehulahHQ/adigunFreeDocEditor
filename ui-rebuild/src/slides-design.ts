export const slideThemeNames=['Modern Corporate','Dark Tech','Minimal Light','Coral Accent','Midnight Blue'] as const;
export type SlideThemeName=typeof slideThemeNames[number];
export type SlideBackground={type:'solid';color:string}|{type:'linear-gradient';color:string;endColor:string;angle:number};
export function isSlideBackground(value:unknown):value is SlideBackground{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const v=value as Record<string,unknown>,hex=(color:unknown)=>typeof color==='string'&&/^#[a-f\d]{6}$/i.test(color);
 if(v.type==='solid')return Object.keys(v).length===2&&Object.keys(v).every(key=>['type','color'].includes(key))&&hex(v.color);
 return v.type==='linear-gradient'&&Object.keys(v).length===4&&Object.keys(v).every(key=>['type','color','endColor','angle'].includes(key))&&hex(v.color)&&hex(v.endColor)&&typeof v.angle==='number'&&Number.isInteger(v.angle)&&v.angle>=0&&v.angle<=359;
}
export const slideThemePalettes:Record<SlideThemeName,{background:string;title:string;body:string;accent:string;secondary:string}>={
 'Modern Corporate':{background:'#FFFFFF',title:'#193658',body:'#536F90',accent:'#193D68',secondary:'#FF8A00'},
 'Dark Tech':{background:'#12243E',title:'#FFFFFF',body:'#B4C6DE',accent:'#193D68',secondary:'#FF8A00'},
 'Minimal Light':{background:'#FFFFFF',title:'#111827',body:'#4B5563',accent:'#9CA3AF',secondary:'#E5E7EB'},
 'Coral Accent':{background:'#FFF7F5',title:'#6C2828',body:'#704D4D',accent:'#F26B5B',secondary:'#F8B7AA'},
 'Midnight Blue':{background:'#101B35',title:'#F8FAFC',body:'#CBD5E1',accent:'#334F86',secondary:'#84A7D4'}
};
export function slideAppearance(slide:{theme:string;background?:SlideBackground}){if(slide.background!==undefined&&!isSlideBackground(slide.background))throw Error('Use a supported solid or linear-gradient slide background.');const palette=slideThemePalettes[slide.theme as SlideThemeName]??slideThemePalettes['Modern Corporate'];return {...palette,background:slide.background?.color??palette.background};}
export function slideDesignStyle(slide:{theme:string;background?:SlideBackground}){const p=slideAppearance(slide);return {backgroundColor:p.background,backgroundImage:slide.background?.type==='linear-gradient'?`linear-gradient(${slide.background.angle}deg, ${slide.background.color}, ${slide.background.endColor})`:'none','--slide-title-color':p.title,'--slide-body-color':p.body,'--slide-accent-color':p.accent,'--slide-secondary-color':p.secondary};}
export function slideThemeCommand(id:string):SlideThemeName|undefined{return slideThemeNames.find(theme=>'slides.design.'+theme.toLowerCase().replace(/ /g,'-')===id)}

/** CSS 90 degrees points right; DrawingML zero points right, measured clockwise. */
export function slideGradientBackgroundXml(background:SlideBackground){
 if(!isSlideBackground(background)||background.type!=='linear-gradient')throw Error('Use a validated two-color linear gradient.');
 const angle=((background.angle-90+360)%360)*60000;
 return `<p:bg><p:bgPr><a:gradFill rotWithShape="1"><a:gsLst><a:gs pos="0"><a:srgbClr val="${background.color.slice(1).toUpperCase()}"/></a:gs><a:gs pos="100000"><a:srgbClr val="${background.endColor.slice(1).toUpperCase()}"/></a:gs></a:gsLst><a:lin ang="${angle}" scaled="0"/></a:gradFill></p:bgPr></p:bg>`;
}
