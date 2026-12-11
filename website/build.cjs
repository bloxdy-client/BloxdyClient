'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=__dirname,out=path.join(root,'dist'),src=path.join(root,'src');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const origin='https://rsfire.bloxdyclient.workers.dev';
const versions=JSON.parse(fs.readFileSync(path.join(src,'versions.json'),'utf8'));
const metadata=JSON.parse(fs.readFileSync(path.join(src,'pages.json'),'utf8'));
const links=[['index','Home'],['about','About'],['mods','Mods'],['versions','Versions'],['roadmap','Roadmap'],['support','Support'],['download','Download']];
const route=key=>key==='index'?'/':`/${key}/`;
const hasNotes=r=>['fixed','added','issues'].some(k=>r[k].length);
function renderVersions(){
 const detailed=versions.filter(hasNotes),earlier=versions.filter(r=>!hasNotes(r));
 return detailed.map((r,i)=>`<details class="release" data-version="${esc(r.version)}"${i===0?' open':''}><summary><span class="release-number">${esc(r.version)}${r.latest?'<span class="badge latest-badge">Latest release</span>':''}${r.status==='development'?'<span class="badge warn">Unpublished build</span>':''}</span><span class="release-date">${esc(r.date||'Date not recorded')}</span><span class="expand" aria-hidden="true">+</span></summary><div class="release-body">${r.note?`<p class="muted small">${esc(r.note)}</p>`:''}<div class="changes">${[['fixed','Fixed'],['added','Added'],['issues','Known issues']].filter(([k])=>r[k].length).map(([k,title])=>`<div><p class="label">${title}</p><ul>${r[k].map(text=>`<li>${esc(text)}</li>`).join('')}</ul></div>`).join('')}</div></div></details>`).join('')+
 (earlier.length?`<details id="earlier-versions" class="earlier-versions"><summary>Earlier versions (${earlier.length} without notes)</summary><div class="version-chips">${earlier.map(r=>`<span class="version-chip" data-version="${esc(r.version)}">${esc(r.version)}${r.date?` <time datetime="${esc(r.date)}">${esc(r.date)}</time>`:''}</span>`).join('')}</div></details>`:'');
}
function layout(key,body){
 const meta=metadata[key],url=origin+(key==='404'?'/404.html':route(key));
 const head=fs.readFileSync(path.join(src,'head.html'),'utf8').replaceAll('{{title}}',esc(meta.title)).replaceAll('{{description}}',esc(meta.description)).replaceAll('{{url}}',esc(url)).replaceAll('{{origin}}',origin).replaceAll('{{robots}}',key==='404'?'<meta name="robots" content="noindex">':'');
 const header=fs.readFileSync(path.join(src,'header.html'),'utf8').replace('{{navigation}}',links.map(([p,label])=>`<a href="${route(p)}"${p==='download'?' class="nav-cta"':''}${p===key?' aria-current="page"':''}>${label}</a>`).join(''));
 const footer=fs.readFileSync(path.join(src,'footer.html'),'utf8');
 return `<!doctype html><html lang="en"><head>${head}</head><body data-page="${key}" data-listed-version="${esc(versions[0].version)}"><a class="skip" href="#content">Skip to content</a>${header}<main id="content">${body}</main>${footer}<script src="/site.js" defer></script></body></html>\n`;
}
fs.mkdirSync(out,{recursive:true});
for(const key of Object.keys(metadata)){
 const body=fs.readFileSync(path.join(src,'pages',key+'.html'),'utf8').replace('{{versions}}',renderVersions());
 fs.writeFileSync(path.join(out,key+'.html'),layout(key,body));
}
const assets=['logo.png','logo-96.png','favicon-32.png','apple-touch-icon.png','manrope-latin.woff2','Manrope-OFL.txt','home-bloxd.webp','install-1.webp','install-2.webp','install-3.webp','image-placeholder.svg'];
for(const n of assets)fs.copyFileSync(path.join(root,'assets',n),path.join(out,n));
for(const n of ['site.css','site.js','_headers'])fs.copyFileSync(path.join(root,n),path.join(out,n));
fs.writeFileSync(path.join(out,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
fs.writeFileSync(path.join(out,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${links.map(([key])=>`<url><loc>${origin+route(key)}</loc></url>`).join('')}</urlset>\n`);
for(const n of ['valley.png','manrope.ttf','minecraft-shaders.jpg']){const file=path.join(out,n);if(fs.existsSync(file))fs.unlinkSync(file);}
console.log(`Built seven pages + 404, ${versions.length} preserved versions → website/dist`);
