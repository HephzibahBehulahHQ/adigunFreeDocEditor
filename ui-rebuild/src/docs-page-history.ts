import {Extension,type Editor} from '@tiptap/core';
import {dispatchDocsAction} from './docs-history.ts';
import {defaultDocsPageLayout,isDocsPageLayout,type DocsPageLayout} from './docs-page-layout.ts';
const copy=(layout:DocsPageLayout):DocsPageLayout=>({size:layout.size,orientation:layout.orientation,margins:{...layout.margins},...(layout.pageColor?{pageColor:layout.pageColor.toUpperCase()}:{})});
export const DocsPageHistory=Extension.create({
 name:'docsPageHistory',
 addGlobalAttributes(){return [{types:['doc'],attributes:{pageLayout:{default:null,rendered:false}}}]},
});
/** The root attribute is intentionally separate from HTML. Native files store it
 * in FileDoc.pageLayout, while ProseMirror records its changes alongside text. */
export function readDocsPageLayout(editor:Editor):DocsPageLayout|undefined{const layout=editor.state.doc.attrs.pageLayout;return isDocsPageLayout(layout)?copy(layout):undefined}
export function applyDocsPageLayout(editor:Editor,layout:DocsPageLayout):boolean{
 if(editor.isDestroyed||!editor.isEditable||!isDocsPageLayout(layout))return false;
 const current=readDocsPageLayout(editor)??defaultDocsPageLayout;
 if(current.pageColor===layout.pageColor?.toUpperCase()&&current.size===layout.size&&current.orientation===layout.orientation&&(['top','right','bottom','left'] as const).every(side=>current.margins[side]===layout.margins[side]))return false;
 dispatchDocsAction(editor,editor.state.tr.setDocAttribute('pageLayout',copy(layout)));return true;
}
