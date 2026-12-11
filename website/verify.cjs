'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom');
const root=__dirname,out=path.join(root,'dist'),js=fs.readFileSync(path.join(out,'site.js'),'utf8');
const names=['index','about','mods','versions','roadmap','support','download','404'];
const read=n=>fs.readFileSync(path.join(out,n+'.html'),'utf8');
const docs=Object.fromEntries(names.map(n=>[n,new JSDOM(read(n)).window.document]));
const versions=require('./src/versions.json'),history=require('./releases.json'),extra=require('./release-notes.json');
const present=docs.versions.querySelectorAll('[data-version]');
assert.equal(versions.length,history.releases.length);assert.equal(present.length,versions.length);
assert.equal(new Set(versions.map(r=>r.version)).size,versions.length);
for(let i=0;i<versions.length;i++){
 const r=versions[i],old=history.releases[i];assert.equal(r.version,old.version);assert.equal(r.date,old.date);
 for(const [k,previous] of [['fixed','fixed'],['added','added'],['issues','bugs']])assert.deepEqual(r[k],old.changes[previous].length?old.changes[previous].flatMap(g=>g.items):extra[r.version]?.[previous]||[]);
 const el=docs.versions.querySelector(`[data-version="${r.version}"]`);assert.ok(el);
 if(r.date)assert.ok(el.textContent.includes(r.date));
}
const descriptions=new Set();
for(const [name,d] of Object.entries(docs)){
 assert.equal(d.querySelectorAll('main h1').length,1);
 assert.equal(d.querySelectorAll('style,[style],script:not([src]),[onclick]').length,0);
 assert.equal(d.querySelectorAll('img:not([width]),img:not([height])').length,0);
 assert.ok(!read(name).includes('data:image'));assert.ok(!/class="[^"]*\s"/.test(read(name)));
 assert.ok(!read(name).includes('bloxdyclient@outlook.com'));assert.ok(!read(name).includes('No version-specific record available.'));
 descriptions.add(d.querySelector('meta[name="description"]').content);
 for(const selector of ['link[rel="canonical"]','meta[property="og:title"]','meta[property="og:description"]','meta[property="og:url"]','meta[property="og:image"]','meta[property="og:site_name"]','meta[property="og:type"]','meta[name="twitter:card"]'])assert.ok(d.querySelector(selector));
 for(const el of d.querySelectorAll('[href],[src]')){
  const value=el.getAttribute('href')||el.getAttribute('src');if(!value||!value.startsWith('/'))continue;
  const u=new URL(value,'https://example.test'),file=u.pathname==='/'?'index.html':u.pathname.endsWith('/')?u.pathname.slice(1,-1)+'.html':u.pathname.slice(1);
  assert.ok(fs.existsSync(path.join(out,file)),`${name}: missing ${value}`);
  if(u.hash){const target=file===name+'.html'?d:new JSDOM(fs.readFileSync(path.join(out,file),'utf8')).window.document;assert.ok(target.getElementById(u.hash.slice(1)),`missing anchor ${value}`);}
 }
}
assert.equal(descriptions.size,names.length);
assert.equal(docs['404'].querySelector('meta[name="robots"]').content,'noindex');
assert.equal(docs.mods.querySelectorAll('.mod h2').length,7);assert.equal(docs.mods.querySelectorAll('.badge.ok').length,0);assert.equal(docs.mods.querySelectorAll('.mod .badge.warn').length,7);assert.match(docs.mods.querySelector('.mod-warning').textContent,/All mods are currently not working/);assert.equal(versions.filter(r=>r.latest).map(r=>r.version).join(','),'2.8.4');for(const r of versions.filter(r=>r.status==='development'))assert.ok(docs.versions.querySelector(`[data-version="${r.version}"] .badge.warn`));
assert.equal(docs.download.querySelectorAll('a[href*=".exe"]').length,1);
assert.equal(docs.download.querySelector('#download').href,require('./dev-log.json').release.url);
assert.equal(docs.versions.querySelectorAll('a[href*=".exe"]').length,0);
assert.equal(docs.versions.querySelectorAll('.release[open]').length,1);
assert.equal(docs.roadmap.querySelectorAll('.roadmap-item').length,require('./roadmap.json').sections.reduce((n,s)=>n+s.items.length,0));
const total=page=>[page+'.html','site.css','site.js','logo-96.png','favicon-32.png','manrope-latin.woff2',...(page==='index'?['home-bloxd.webp']:[])].reduce((n,f)=>n+fs.statSync(path.join(out,f)).size,0);
assert.ok(total('index')<200000);assert.ok(total('download')<100000);
function dom(name){const w=new JSDOM(read(name),{url:'https://example.test/',runScripts:'outside-only'}).window;return w;}
const settle=()=>new Promise(r=>setImmediate(r));
(async()=>{
 const w=dom('support'),f=w.document.getElementById('support-form'),result=w.document.getElementById('support-result');f.reportValidity=()=>true;
 let calls=0,success=true,status=200,payload;
 w.fetch=async(url,opts)=>{calls++;assert.equal(url,'https://api.web3forms.com/submit');payload=JSON.parse(opts.body);return {ok:status===200,status,json:async()=>({success})};};w.eval(js);
 async function submit(){f.elements.email.value='test@example.test';f.elements.message.value='Local test only, no email sent.';f.dispatchEvent(new w.Event('submit',{cancelable:true}));await settle();}
 f.elements.version.value='2.4.6';await submit();assert.match(payload.message,/^Client version: 2\.4\.6\n\n/);assert.match(result.textContent,/Request sent/);
 success=false;await submit();assert.match(result.textContent,/could not be sent/);
 status=429;await submit();assert.match(result.textContent,/Please wait/);
 const before=calls;f.elements.website.value='spam';await submit();assert.equal(calls,before);
 f.elements.website.value='';w.fetch=async()=>{throw new w.TypeError('offline');};await submit();assert.match(result.textContent,/Connection failed/);assert.equal(f.querySelector('button').disabled,false);w.close();
 const v=dom('versions');v.fetch=async()=>{throw Error('offline');};v.eval(js);const input=v.document.getElementById('version-search'),early=v.document.getElementById('earlier-versions');
 input.value=early.querySelector('[data-version]').dataset.version;input.dispatchEvent(new v.Event('input'));assert.equal(early.open,true);input.value='';input.dispatchEvent(new v.Event('input'));assert.equal(early.open,false);assert.equal(v.document.getElementById('version-count').textContent,versions.length+' versions');v.close();
 const minimal=new JSDOM('<body></body>',{runScripts:'outside-only'});minimal.window.eval(js);minimal.window.close();
 const proof={versionsPreserved:versions.length,versionsWithNotes:docs.versions.querySelectorAll('.release').length,versionsWithoutNotes:docs.versions.querySelectorAll('.version-chip').length,firstLoadBytes:{home:total('index'),downloadWithoutLazyImages:total('download')},checks:['version/date/note preservation','internal files and anchors','metadata','CSP-compatible markup','support mocked success/rejection/rate-limit/honeypot/offline/version','search earlier versions','null-safe script'],noRealEmailSent:true};
 fs.writeFileSync(path.join(root,'verification.json'),JSON.stringify(proof,null,2)+'\n');console.log(JSON.stringify(proof,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
