/** Native, user-activated browser full screen. View changes never touch document state/history. */
export function canUseDocsFullscreen(target:HTMLElement):boolean{
 return target.isConnected&&target.ownerDocument.fullscreenEnabled===true&&typeof target.requestFullscreen==='function'&&typeof target.ownerDocument.exitFullscreen==='function';
}
export async function toggleDocsFullscreen(target:HTMLElement):Promise<void>{
 const doc=target.ownerDocument;
 if(!canUseDocsFullscreen(target))throw Error('Full screen is unavailable in this browser.');
 if(doc.fullscreenElement===target){await doc.exitFullscreen();return;}
 if(doc.fullscreenElement)throw Error('Exit the current full-screen view before opening document full screen.');
 try{await target.requestFullscreen()}catch{throw Error('The browser did not allow full screen. Try the Full Screen Mode button again.');}
}
