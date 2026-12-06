import {Baseline,Highlighter} from 'lucide-react';
/** Decorative glyph only; existing native color input owns editing and accessible name. */
export function SlidesColorGlyph({highlight=false}:{highlight?:boolean}){return highlight?<Highlighter size={18} aria-hidden="true"/>:<Baseline size={18} aria-hidden="true"/>}
