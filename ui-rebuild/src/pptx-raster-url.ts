import {isPptxRasterData} from './pptx-scene.ts';
/** Model URLs never become DOM URLs. Only bounded raster bytes enter this Blob. */
export function createPptxRasterObjectUrl(src:string){
 if(!isPptxRasterData(src))throw Error('Unsupported embedded raster image.');
 let type:'image/png'|'image/jpeg'|'image/gif'|'image/webp';
 if(src.startsWith('data:image/png;base64,'))type='image/png';
 else if(src.startsWith('data:image/jpeg;base64,'))type='image/jpeg';
 else if(src.startsWith('data:image/gif;base64,'))type='image/gif';
 else if(src.startsWith('data:image/webp;base64,'))type='image/webp';
 else throw Error('Unsupported embedded raster image type.');
 const binary=atob(src.slice(src.indexOf(',')+1)),bytes=new Uint8Array(binary.length);for(let index=0;index<binary.length;index++)bytes[index]=binary.charCodeAt(index);
 return URL.createObjectURL(new Blob([bytes],{type}));
}
