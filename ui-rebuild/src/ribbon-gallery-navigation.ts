/** Full-width category headings restart grid rows, including incomplete preceding rows. */
export function galleryVerticalNeighbor(items:readonly {id:string;headingBefore?:string}[],enabledIds:ReadonlySet<string>,activeId:string,columns:number,direction:'up'|'down'):string|undefined{
 if(!Number.isInteger(columns)||columns<1||columns>8)return undefined;
 let row=0,column=0;const cells:{id:string;row:number;column:number}[]=[];
 for(const item of items){if(item.headingBefore){if(column){row++;column=0}row++;}cells.push({id:item.id,row,column});column++;if(column===columns){row++;column=0}}
 const active=cells.find(cell=>cell.id===activeId);if(!active)return undefined;
 const enabled=cells.filter(cell=>enabledIds.has(cell.id));if(!enabled.length)return undefined;
 const rows=[...new Set(enabled.map(cell=>cell.row))].sort((a,b)=>a-b);
 const targetRow=direction==='down'?rows.find(value=>value>active.row)??rows[0]:[...rows].reverse().find(value=>value<active.row)??rows.at(-1);
 return enabled.filter(cell=>cell.row===targetRow).sort((a,b)=>Math.abs(a.column-active.column)-Math.abs(b.column-active.column)||a.column-b.column)[0]?.id;
}
