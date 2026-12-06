// Test-only consumer: categories/order follow the source-backed Sheets catalog
// frozen in 1907b95. This fixture adds no product commands or processing engine.
import {createRoot} from 'react-dom/client';
import {OfficeRibbon} from '../../../src/OfficeRibbon';
const sections:[string,string[]][]=[['Directional',['Three colored arrows','Three gray arrows','Three triangles','Four gray arrows','Four colored arrows','Five gray arrows','Five colored arrows']],['Shapes',['Three traffic lights','Three rimmed traffic lights','Three shapes','Four traffic lights','Four shaded circles']],['Indicators',['Three circled symbols','Three symbols','Three flags']],['Ratings',['Three stars','Four colored ratings','Five quarters','Four gray ratings','Five boxes']]];
const children=sections.flatMap(([heading,labels])=>labels.map((label,index)=>({id:label,label,disabled:true,headingBefore:index===0?heading:undefined})));
window.galleryCommands=[];
createRoot(document.getElementById('root')!).render(<><OfficeRibbon groups={[{id:'gallery',label:'Conditional Formatting',items:[{id:'icon-sets',label:'Icon Sets',kind:'split',disabled:true,menuColumns:2,children}]}]} inspectUnavailable onCommand={id=>window.galleryCommands.push(id)} renderMenuItem={item=><span aria-hidden="true">{item.label}</span>}/><textarea aria-label="Document fixture" defaultValue="Preserved document content"/></>);
