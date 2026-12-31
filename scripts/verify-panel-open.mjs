// Exercise the actual import bundles through the magic-wand menu.
// Requires linkedom (DOM simulation, not a live SillyTavern session).
// Run: NODE_PATH=<node_modules directory with linkedom> node scripts/verify-panel-open.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {parseHTML}=require('linkedom');
const key='moon_phase_system_settings';
const root=process.env.MOON_TEST_ROOT || new URL('../',import.meta.url).pathname;
const read=f=>fs.readFileSync(root+'/'+f,'utf8');
const legacy=process.argv.includes('--reproduce-old');
function setup(src,mode){
 const {window,document}=parseHTML('<!doctype html><html><head></head><body><div id="extensionsMenu"></div><button id="outside">Tavern input</button><div id="chat"></div></body></html>');
 const map=new Map([[key,JSON.stringify({mode,introSeen:true})]]);
 const writes=[],warnings=[],intervals=new Set();
 const localStorage={getItem:k=>map.get(k)??null,setItem(k,v){writes.push(k);map.set(k,String(v));},removeItem:k=>map.delete(k)};
 const ctx={name1:'测试玩家',name2:'测试角色',characterId:0,characters:[{name:'测试角色',avatar:'fixture.png',chat:'demo'}],chatId:'demo',chatMetadata:{},chat:[],saveMetadata(){writes.push('saveMetadata');}};
 window.parent=window;
 window.localStorage=localStorage;
 window.SillyTavern={getContext:()=>ctx};
 window.toastr={warning:m=>warnings.push(m),info(){},success(){},error:m=>warnings.push(m)};
 let tick=0;
 const sandbox={window,document,localStorage,console:{warn(){},error(){},log(){}},URL,TextEncoder,TextDecoder,Blob,atob,btoa,setTimeout:()=>++tick,clearTimeout(){},setInterval(){const id=++tick;intervals.add(id);return id;},clearInterval:id=>intervals.delete(id)};
 const cut=src.lastIndexOf('\ninjectStyle();\nsetupListeners();');assert.ok(cut>0);
 const harness=`injectStyle(); injectMenuEntry();
 const originalRender=renderPanel;
 window.forceRenderFailure=on=>{renderPanel=on?function(panel){panel._lcdStateTimer=setInterval(()=>{},1000);throw new Error('forced render failure');}:originalRender;};
 })();`;
 vm.runInNewContext(src.slice(0,cut)+harness,sandbox);
 const wand=()=>document.querySelector('#moon-phase-menu-entry').click();
 const inspect=()=>({open:document.querySelector('#moon-phase-mask')?.classList.contains('open'),close:!!document.querySelector('#moon-phase-close'),warning:warnings.at(-1),writes:writes.slice(),timer:!!document.querySelector('#moon-phase-panel')?._lcdStateTimer});
 return {window,document,wand,inspect,readMode:()=>JSON.parse(localStorage.getItem(key)).mode};
}
for(const [flavor,js,json] of [['full','moon-phase.js','Galgame攻略系统-酒馆助手导入.json'],['base','moon-phase.base.js','DokiDoki-原版-酒馆助手导入.json']]){
 const src=JSON.parse(read(json)).content;assert.equal(src,read(js));
 if(legacy){const h=setup(src,'challenge');h.wand();const s=h.inspect();assert.equal(s.open,true);assert.equal(s.close,false);assert.match(s.warning,/join/);console.log(flavor,'OLD: join failure and stuck mask reproduced',s);continue;}
 for(const mode of ['easy','normal','hard','hell','challenge']){
  const h=setup(src,mode);h.wand();const s=h.inspect();assert.equal(s.open,true,JSON.stringify(s));assert.equal(s.close,true,JSON.stringify(s));assert.equal(s.warning,undefined);assert.deepEqual(s.writes,[]);
  assert.equal(h.document.querySelector('.mp-moon-pixel').querySelectorAll('i').length,49);
  h.document.querySelector('#moon-phase-close').click();assert.equal(h.inspect().open,false);
  h.wand();assert.equal(h.inspect().open,true);
  assert.equal(typeof h.window.__moonPhasePadKeyHandler,'function');
  h.window.__moonPhasePadKeyHandler({key:'Escape',preventDefault(){},stopPropagation(){},target:h.document.body});
  assert.equal(h.inspect().open,false);
  console.log(flavor,mode,'wand, close, Escape, 49 pixels, no writes: PASS');
 }
 let h=setup(src,'normal');h.wand();
 h.document.querySelector('[data-quick-mode="challenge"]').click();
 assert.equal(h.readMode(),'challenge');assert.equal(h.inspect().warning,undefined);assert.deepEqual(h.inspect().writes,[key]);
 h.document.querySelector('#moon-phase-close').click();h.wand();assert.equal(h.inspect().open,true);
 assert.match(h.document.querySelector('.mp-moon-pixel').getAttribute('aria-label'),/残月/);
 h.window.forceRenderFailure(true);h.window.openMoonPhase();
 let s=h.inspect();assert.equal(s.open,false);assert.equal(s.timer,false);assert.match(s.warning,/forced render failure/);
 h.window.forceRenderFailure(false);h.wand();assert.equal(h.inspect().open,true);
 h=setup(src,'challenge');h.window.forceRenderFailure(true);h.wand();s=h.inspect();
 assert.equal(s.open,false);assert.equal(s.timer,false);assert.match(s.warning,/forced render failure/);assert.deepEqual(s.writes,[]);
 h.window.forceRenderFailure(false);h.wand();assert.equal(h.inspect().open,true);
 console.log(flavor,'switch/reopen + forced failure on first open/reopen + retry: PASS');
}
