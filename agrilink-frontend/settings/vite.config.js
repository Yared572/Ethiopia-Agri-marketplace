import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const projectRoot = path.dirname(fileURLToPath(import.meta.url));
export default defineConfig({
  plugins:[react()],
  root:path.resolve(projectRoot,'../src/marketplace'),
  base:'/',
  resolve:{alias:[
    {find:/^react$/,replacement:path.resolve(projectRoot,'node_modules/react')},
    {find:/^react\/jsx-runtime$/,replacement:path.resolve(projectRoot,'node_modules/react/jsx-runtime.js')},
    {find:/^react\/jsx-dev-runtime$/,replacement:path.resolve(projectRoot,'node_modules/react/jsx-dev-runtime.js')},
    {find:/^react-dom$/,replacement:path.resolve(projectRoot,'node_modules/react-dom')},
    {find:/^react-dom\/client$/,replacement:path.resolve(projectRoot,'node_modules/react-dom/client.js')}
  ]},
  build:{outDir:path.resolve(projectRoot,'dist'),emptyOutDir:true},
  server:{port:5500,fs:{allow:[path.resolve(projectRoot,'..')]},proxy:{'/api':'http://localhost:8080','/uploads':'http://localhost:8080'}}
});
