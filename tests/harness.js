// Harness sem dependências: roda o app.js num DOM falso, com relógio manual.
// Uso: node tests/test_local.js   (HTML padrão: ../index.html; JS padrão: ../assets/js/app.js; outros caminhos: VD_HTML, VD_JS)
const fs=require('fs'), path=require('path');
const HTML_PATH=process.env.VD_HTML||path.join(__dirname,'..','index.html');
const JS_PATH=process.env.VD_JS||path.join(__dirname,'..','assets','js','app.js');
const html=fs.readFileSync(HTML_PATH,'utf8');
const src=fs.readFileSync(JS_PATH,'utf8');
if(!src.startsWith('(function(){')) throw new Error('Script principal não encontrado em '+JS_PATH);
const els={};
const hid=new Set([...html.matchAll(/<[a-z]+[^>]*\sid="([^"]+)"[^>]*>/g)].filter(m=>/\shidden(\s|>|=)/.test(m[0])).map(m=>m[1]));
const txt=new Map([...html.matchAll(/<([a-z]+)[^>]*\sid="([^"]+)"[^>]*>([^<]*)<\/\1>/g)].map(m=>[m[2],m[3]]));
function mk(id){
  const e={id,_t:txt.get(id)||'',_h:'',hidden:hid.has(id),disabled:false,value:'',dataset:{},style:{},_l:{},className:'',
    classList:{_s:new Set(),add(c){this._s.add(c)},remove(c){this._s.delete(c)},toggle(c,f){f===undefined?(this._s.has(c)?this._s.delete(c):this._s.add(c)):(f?this._s.add(c):this._s.delete(c))},contains(c){return this._s.has(c)}},
    get textContent(){return this._t},set textContent(v){this._t=String(v)},
    get innerHTML(){return this._h},set innerHTML(v){this._h=String(v); if(v==='')this.children=[];},
    children:[],appendChild(c){this.children.push(c);return c},addEventListener(t,f){(this._l[t]=this._l[t]||[]).push(f)},
    setAttribute(k,v){this['@'+k]=v},getAttribute(k){return this['@'+k]},scrollIntoView(){},closest(){return this},querySelector(){return mk('_q')},querySelectorAll(){return[]},
    focus(){},remove(){},getBoundingClientRect(){return{}}};
  return e;
}
const nChildren={kitSteps:4,gBarra:6,stSteps:4};
const document={getElementById(id){
  if(!els[id]){els[id]=mk(id);
    if(nChildren[id]) els[id].children=Array.from({length:nChildren[id]},()=>mk(id+'_c'));
    if(id==='vel') els[id].children=[1,10,60].map(v=>{const c=mk('v'+v);c.dataset.v=String(v);return c});
    if(id==='tipoPedido') els[id].children=['local','casa'].map(t=>{const c=mk('t'+t);c.dataset.t=t;return c});
    if(id==='acDicas') els[id]._h='<li>Fique em casa, longe de portas e janelas</li><li>Tranque portas, janelas e portões</li><li>Não vá até o local nem confronte ninguém</li><li>Numa situação real, ligue 190 (Polícia Militar)</li>';
    if(id.startsWith('q-')){const par=mk('par');par.children=[mk(id+'-'),els[id],mk(id+'+')];els[id].parentNode=par;}
  }
  return els[id];},
  createElement(){return mk('new')},querySelector(){return mk('_q')},querySelectorAll(){return[]},addEventListener(){},body:mk('body'),documentElement:mk('html')};
const timers=[]; let intervalFn=null;
const window={addEventListener(){},matchMedia:()=>({matches:false,addEventListener(){}}),innerWidth:1200};
const ctx={document,window,setTimeout:(f)=>{timers.push(f);return timers.length},clearTimeout(){},setInterval:f=>{intervalFn=f;return 1},requestAnimationFrame(){},console,navigator:{}};
const i=src.lastIndexOf('})();'); const src2=src.slice(0,i)+'globalThis.__api={visualDrone,GUIA,GUIA_CASA,ehNoite,Sim,UI,carrinho,pesoCarrinho,CONFIG,CATALOGO};\n'+src.slice(i);
new Function(...Object.keys(ctx),src2)(...Object.values(ctx));
const elsP=new Proxy(els,{get:(o,k)=>typeof k==='string'?document.getElementById(k):o[k]});
module.exports={els:elsP,timers,tick:(n=1)=>{for(let j=0;j<n;j++)intervalFn()},flush:()=>{while(timers.length)timers.shift()()},click:id=>{const e=elsP[id];(e._l.click||[]).forEach(f=>f({target:e}))},api:globalThis.__api};
