const vm = require('node:vm'), assert = require('node:assert/strict');
const read = p => require('fs').readFileSync(p, 'utf8');
const quiet = () => {};
let listener, stored, frame, theme, writes = 0;
const chrome = {
  storage: {sync: {get: (data, cb) => cb(data), set: (data, cb) => {
    writes++;
    stored({cxDarkSettings:{newValue:data.cxDarkSettings}}, 'sync');
    cb();
  }}, onChanged:{addListener:f=>stored=f}},
  runtime:{getManifest:()=>JSON.parse(read('manifest.json')),onMessage:{addListener:f=>listener=f}},
  tabs:{query:(_,cb)=>cb([{id:1,url:'https://i.chaoxing.com/'}]),
    sendMessage:(id,msg,...args)=>listener(msg,{},args.pop())}
};
const el = () => ({classList:{remove:quiet,toggle:quiet}, style:{setProperty:quiet,removeProperty:quiet},
  closest:el,setAttribute(k,v){this[k]=v},addEventListener(k,f){this[k]=f}});
const fields = {};
const document = {documentElement:el(),getElementById:id=>fields[id] ||= el(),querySelectorAll:()=>[],addEventListener:quiet};
const env = {document,window:el(),URL,chrome,setTimeout,clearTimeout,console};
vm.runInNewContext(read('content/content.js'),{...env,requestAnimationFrame:f=>{frame=f;return 1},
  DarkReader:{enable:t=>theme=t,isEnabled:()=>!!theme,disable:()=>theme=null}});
const shown = new Map();
env.localStorage = {getItem:key=>shown.get(key),setItem:(key,value)=>shown.set(key,value)};
vm.runInNewContext(read('popup/sponsor.js')+read('popup/popup.js'),env);
setImmediate(()=>{
  const version = chrome.runtime.getManifest().version;
  assert.ok(read('popup/popup.html').includes(`<h2>v${version}</h2>`));
  assert.equal(shown.get('cxLastShownVersion'),version);
  assert.equal(fields.updates.hidden,false);
  fields.updatesToggle.click();
  assert.equal(fields.updates.hidden,true);
  assert.equal(fields.updatesToggle['aria-expanded'],'false');
  fields.updatesToggle.click();
  assert.equal(fields.updates.hidden,false);
  assert.equal(fields.updatesToggle['aria-expanded'],'true');
  for(const value of [88,89,90]) {
    fields.brightness.value=value;
    fields.brightness.input();
  }
  frame();
  assert.equal(theme.brightness,90);
  assert.equal(writes,0);
  fields.brightness.change();
  assert.equal(writes,1);
  fields.contrast.value=110;
  fields.contrast.input();
  frame();
  assert.equal(theme.contrast,110);
  env.window.pagehide();
  assert.equal(writes,2);
  fields.enabled.checked=false;
  fields.enabled.change();
  frame();
  assert.equal(theme,null);
  fields.reset.click();
  frame();
  assert.equal(theme.brightness,100);
  assert.equal(theme.contrast,100);
  console.log('PASS preview, commit, pagehide, disable, reset');
});
