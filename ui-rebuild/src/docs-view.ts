export type DocsViewState={ruler:boolean;navigation:boolean;gridlines:boolean;eyeProtection:boolean;zoom:number;fitWidth:boolean};
export const defaultDocsView:Readonly<DocsViewState>=Object.freeze({ruler:true,navigation:true,gridlines:false,eyeProtection:false,zoom:100,fitWidth:false});
export function updateDocsView(current:DocsViewState,patch:Partial<DocsViewState>):DocsViewState{
 const next={...current,...patch};
 if(!['ruler','navigation','gridlines','eyeProtection','fitWidth'].every(key=>typeof next[key as keyof DocsViewState]==='boolean')||!Number.isFinite(next.zoom))throw Error('Invalid document view settings.');
 return {...next,zoom:Math.round(Math.max(50,Math.min(200,next.zoom)))};
}
/** CSS uses 96 reference pixels per inch, independently of display pixel density. */
export function docsPageWidthZoom(viewportWidth:number,pageWidthMm:number){
 if(!Number.isFinite(viewportWidth)||viewportWidth<=0||!Number.isFinite(pageWidthMm)||pageWidthMm<=0)throw Error('Page dimensions are not available.');
 return Math.min(200,Math.max(50,Math.floor(Math.max(1,viewportWidth-50)/(pageWidthMm*96/25.4)*100)));
}
