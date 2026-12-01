import {pdfAssets} from './vite.pdf-assets';
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({base:'./',build:{modulePreload:false},plugins:[react(),tailwindcss(),pdfAssets()],server:{host:'0.0.0.0',port:3000,strictPort:true}});
