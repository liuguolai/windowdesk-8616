'use strict';

// Run on an extracted delivery directory. No package manager, site host or network.
// DESK_DEPS points at the parent of playwright. --capture is the only write mode.
const assert = require('node:assert/strict');
const {readFileSync, writeFileSync, mkdirSync} = require('node:fs');
const {resolve, join} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(process.env.DESK_DEPS ? join(process.env.DESK_DEPS, 'playwright') : 'playwright');
if (!process.argv[2] || process.argv[2].startsWith('-')) throw Error('Pass the extracted windowdesk-8616 directory.');
const root = resolve(process.argv[2]);
const url = pathToFileURL(join(root,'reference','index.html')).href;
const dir = join(root,'rubric','evidence');
const capture = process.argv.includes('--capture');
if (capture) mkdirSync(dir,{recursive:true});
const data = JSON.parse(readFileSync(join(root,'input','homes.json'),'utf8'));
const home = id => data.find(h=>h.id===id);
const issues = [];
const money = str => str.replace(/[,，\s]/g,'');
const bounds = [[320,680],[768,960],[1024,800],[390,844],[1440,1000]];

async function open(browser,width,height) {
  const touch = width <= 390;
  const p = await browser.newPage({viewport:{width,height},deviceScaleFactor:1,
    hasTouch:touch,offline:true,acceptDownloads:true,locale:'zh-CN',reducedMotion:'reduce'});
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>issues.push([width,e.message]));
  p.on('console',m=>{if (m.type()==='error') issues.push([width,m.text()]);});
  p.on('request',r=>{if (!/^(file|blob|data):/.test(r.url())) issues.push([width,r.url()]);});
  p.on('requestfailed',r=>{if (r.failure()?.errorText !== 'net::ERR_ABORTED') issues.push([width,r.url(),r.failure()?.errorText]);});
  await p.goto(url);
  const q = s=>p.locator(s);
  const text = async s=>(await q(s).textContent()).trim();
  const trigger = async s=>touch?q(s).tap():q(s).press(s==='#fit'?'Space':'Enter');
  const fill = async (s,value)=>{
    if (touch) await q(s).tap();
    else await q(s).focus();
    await q(s).fill(String(value));
  };
  const fit = async on=>{if (await q('#fit').isChecked()!==on) await trigger('#fit');};
  const ready = async ()=>{
    await p.evaluate(async()=>{
      await Promise.all([...document.images].map(i=>i.decode()));
      await document.fonts.ready;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    });
  };
  const shot = async (file,fullPage=true)=>{
    if (!capture) return;
    if (fullPage) await p.evaluate(()=>window.scrollTo(0,0));
    await ready();
    await p.screenshot({path:join(dir,file+'.png'),fullPage,animations:'disabled',caret:'hide'});
  };
  async function noOverflow(label) {
    const result = await p.evaluate(()=>{
      const root = document.documentElement;
      const bad = [...document.querySelectorAll('dialog[open], .detail-title, .card, .zoom, .filters, .nav, .shift, .position, .legend, .numbers')]
        .filter(el=>el.offsetWidth && el.scrollWidth>el.clientWidth+1)
        .map(el=>[el.id || el.className,el.scrollWidth,el.clientWidth]);
      return [root.scrollWidth,innerWidth,bad];
    });
    assert.deepEqual(result,[width,width,[]],width+' '+label+' horizontal overflow '+JSON.stringify(result));
  }
  const list = async expected=>{
    const rows = await q('#list .card').evaluateAll(cards=>cards.map(c=>({
      id:c.dataset.id,content:c.textContent,src:c.querySelector('img').getAttribute('src')
    })));
    assert.equal(rows.map(r=>r.id).join(''),expected);
    for (const {id,content,src} of rows) {
      const h = home(id);
      for (const item of [id,h.name,h.district,h.rent,h.area,h.layout]) {
        assert.ok(money(content).includes(String(item)),id+' card missing '+item+' in '+content);
      }
      assert.ok(src.endsWith('art/'+id+'.svg'));
    }
    if (!expected) assert.ok((await text('#list')).length>0,'Missing empty-state message');
  };
  const back = async()=>{
    if (touch && await q('#back').isVisible()) await trigger('#back');
    await q('#results').waitFor();
  };
  const pick = async id=>{
    await back();
    await trigger('.card[data-id="'+id+'"]');
    await q('#preview .detail-title[data-id="'+id+'"]').waitFor();
    await ready();
  };
  const clear = async (reason=true)=>{
    assert.equal(await q('#preview .detail-title, #preview .zoom, #desk').count(),0,'Stale preview');
    await q('#results').waitFor();
    if (reason) assert.ok(await text('#lost'),'Missing explanation after filtered selection');
  };
  const verify = async (id,n,x,obstacles=home(id).obstacles)=>{
    const h = home(id);
    assert.equal(await q('#preview .detail-title').getAttribute('data-id'),id);
    assert.ok(money(await text('#preview .price')).includes(String(h.rent)));
    assert.ok((await text('#preview')).includes(h.room));
    assert.ok((await q('#preview .plane img').getAttribute('src')).endsWith('plans/'+id+'.svg'));
    if (n || await q('#positions').count()) assert.equal(await text('#positions'),String(n));
    const geom = await q('.zoom svg').evaluate(svg=>{
      const rect = el=>{const {x,y,width,height}=el.getBBox();return [x,y,width,height];};
      const desk = svg.querySelector('rect#desk');
      const shapes = [...svg.querySelectorAll('rect.obstacle')];
      const m = (desk||shapes[0]||svg).getScreenCTM();
      return {desk:desk?rect(desk):null,obstacles:shapes.map(rect),scale:[m.a,m.d]};
    });
    assert.ok(geom.scale[0]>0 && Math.abs(geom.scale[0]-geom.scale[1])<1e-6,'Distorted zoom');
    assert.deepEqual(geom.obstacles,obstacles.map(o=>[o.x,o.y,o.w,o.d]),id+' obstacle geometry');
    if (n) {
      assert.equal(await text('#start'),String(x));
      assert.deepEqual(geom.desk,[x,0,Number(await q('#width').inputValue()),Number(await q('#depth').inputValue())]);
    } else assert.equal(geom.desk,null);
    await noOverflow('detail '+id);
  };
  const load = async (name,expected,buffer)=>{
    const chooser = p.waitForEvent('filechooser');
    await trigger('#upload');
    const files = buffer ? {name,mimeType:'application/json',buffer}:join(root,'input',name);
    await (await chooser).setFiles(files);
    const pattern = expected || new RegExp(name.replace('.','\\.'));
    await q('#notice').filter({hasText:pattern}).waitFor();
  };
  // The import banner may wrap differently for long errors. Reserve the same
  // vertical space for the banner during this crop only, to avoid subpixel
  // rasterization differences. The full-page evidence uses unmodified layout.
  const svgShot = async()=>{
    await ready();
    const svg = q('.zoom svg');
    const source = await svg.evaluate(e=>e.outerHTML);
    const notice = q('#notice');
    const originalHeight = await notice.evaluate(e=>e.style.height);
    try {
      await notice.evaluate(e=>e.style.height='120px');
      await svg.evaluate(el=>el.scrollIntoView({block:'center'}));
      const png = await svg.screenshot({animations:'disabled',caret:'hide'});
      return {source,png};
    } finally {
      await notice.evaluate((e,prior)=>e.style.height=prior,originalHeight);
    }
  };
  const compare = async (original,label)=>{
    const next = await svgShot();
    assert.equal(next.source,original.source,label+' (SVG)');
    assert.ok(next.png.equals(original.png),label+' (PNG)');
  };
  const drawer = async()=>{
    await trigger('#open');
    await q('#drawer').waitFor();
    await noOverflow('drawer');
    return text('#saved');
  };
  const close = async()=>{await trigger('#close');await q('#drawer').waitFor({state:'hidden'});};
  const download = async()=>{
    const event = p.waitForEvent('download');
    await trigger('#download');
    const file = await event;
    assert.match(file.suggestedFilename(),/\.txt$/i);
    const chunks = [];
    for await (const chunk of await file.createReadStream()) chunks.push(chunk);
    assert.equal(await file.failure(),null);
    return Buffer.concat(chunks).toString('utf8');
  };
  try {
    await ready();
    await noOverflow('initial');
    await list('ABCDEF');
    assert.deepEqual(await Promise.all(['#budget','#width','#depth'].map(s=>q(s).inputValue())),['4000','140','60']);
    assert.equal(await q('#fit').isChecked(),false);
    assert.equal(await text('#count'),'0');
    if (touch) {
      assert.ok(await q('#results').isVisible());
      assert.equal(await q('#preview').isVisible(),false);
    } else {
      await verify('A',1,0);
      const [l,r] = await Promise.all([q('#results').boundingBox(),q('#preview').boundingBox()]);
      assert.ok(l.x+l.width<=r.x,'Desktop panels overlap');
    }
    if (width===1440 || width===390) await shot('screen-'+width);
    if (touch) {
      await pick('A');await verify('A',1,0);
      if (width===390) await shot('detail-390');
      await back();
    }
    console.log('PASS',width+'x'+height,'R01–R03 initial state, cards, artwork, layout, no horizontal overflow');
    if (![390,1440].includes(width)) return;
    for(const [id,n,first] of [['A',1,0],['B',0,null],['C',121,0],['D',36,35],['E',21,0],['F',0,null]]) {
      await pick(id);await verify(id,n,first);
    }
    await back();
    console.log('PASS',width,'all six details, plans, prices, obstacles and initial placements');

    // A and C remain visible after the boundary filter. The original cards must
    // continue to show the correct identity and rent while details are open.
    await load('trio.json');
    await fill('#budget',3100);
    await fit(true);
    await list('AC');
    await pick('C');await verify('C',121,0);
    await trigger('#next');await verify('C',121,1);
    await fill('#depth',61);await list('A');await clear();
    await fill('#depth',60);await list('AC');await clear(false);
    await pick('C');await fill('#budget',2850);await list('A');await clear();
    await pick('A');await verify('A',1,0);
    await load('shift.json');await list('');await clear();
    await load('trio.json');await list('A');await clear(false);
    console.log('PASS',width,'T1–T2 depth 60/61, inclusive budget, shift, clear and no auto-selection');

    await fill('#budget',3100);await fill('#width',120);await list('ABC');
    await pick('B');await verify('B',2,0);
    await trigger('#next');await verify('B',2,140);
    if (width===1440) await shot('position');
    await trigger('#prev');await verify('B',2,0);
    if (!touch) {await q('#slider').press('End');await verify('B',2,140);}
    await back();
    assert.equal(await q('#width').inputValue(),'120');
    assert.equal(await q('#budget').inputValue(),'3100');
    assert.equal(await q('#fit').isChecked(),true);
    await fill('#width',140);await list('AC');
    console.log('PASS',width,'T3 B at x=0/140, plan geometry and preserved filters');

    await pick('A');await verify('A',1,0);
    await trigger('#add');assert.equal(await text('#count'),'1');
    if (width===1440) await shot('before-a');
    const original = await svgShot();
    if (capture && width===1440) writeFileSync(join(dir,'zoom.png'),original.png);
    await load('swap.json');await list('BC');await clear();
    await pick('B');await verify('B',1,0,home('A').obstacles);
    if (width===1440) await shot('swap-b');
    await compare(original,'Original A and swapped B must render identically');
    const saved = await drawer();
    assert.equal(await q('#saved article').count(),1);
    assert.equal(await q('#saved article').getAttribute('data-id'),'A');
    assert.match(money(saved),/2850/);assert.match(saved,/放不下/);
    if (width===1440) await shot('saved',false);
    await close();
    await load('outside.json',/obstacles\[0\]\.x.*261/);
    await list('BC');await verify('B',1,0,home('A').obstacles);
    if (width===1440) await shot('invalid');
    await compare(original,'Bad import changed preview');
    assert.equal(await drawer(),saved);await close();
    await load('trio.json');await list('AC');await clear();
    await pick('A');await verify('A',1,0);
    await compare(original,'Restored A must match original A');
    assert.match(await drawer(),/可摆|放得下/);await close();
    console.log('PASS',width,'T4 swapped IDs and prices, rejected file rollback, saved identity, 3 identical SVG screenshot pairs');

    await load('homes.json');await verify('A',1,0);await list('AC');
    await fill('#budget',4000);await list('ACDE');
    await pick('D');await verify('D',36,35);
    await trigger('#add');assert.equal(await text('#count'),'2');
    await load('trio.json');await list('AC');await clear();
    await drawer();
    const missing = await text('#saved article[data-id="D"]');
    assert.match(missing,/缺档/);assert.doesNotMatch(money(missing),/3350/);
    const fileMissing = await download();
    assert.match(fileMissing,/缺档/);assert.doesNotMatch(money(fileMissing),/3350/);
    await close();
    await load('homes.json');await list('ACDE');await clear(false);
    await drawer();
    assert.match(money(await text('#saved article[data-id="D"]')),/3350/);
    const txt = money(await download());
    for (const s of ['4000','140','60','2850','3350','主卧北窗','35','净宽','净深','柱','座椅','搬']) {
      assert.ok(txt.includes(s),'Missing TXT content: '+s+' in '+txt);
    }
    await trigger('#saved article[data-id="A"] button');
    assert.equal(await text('#count'),'1');
    await close();
    await fill('#budget',3100);
    await list('AC');
    assert.match(await drawer(),/条件变化.*月租/);
    await close();
    await fill('#budget',4000);
    console.log('PASS',width,'T5 missing and restored D, TXT downloads with updated rent, dimensions and field checks');

    // Invalid input cannot displace a valid selection or change active filtering.
    await pick('D');await trigger('#next');await verify('D',36,36);
    for (const [field,bad,good] of [['width','',140],['depth','60.5',60],['budget','-1',4000],['depth','151',60],['width','39',140],['budget','100000',4000]]) {
      await fill('#'+field,bad);
      assert.ok(await text('#warnings'),field+' missing validation');
      await list('ACDE');
      assert.equal(await text('#start'),'36');
      await fill('#'+field,good);
      assert.equal(await text('#warnings'),'');
      await verify('D',36,36);
    }
    await fill('#width',175);await verify('D',1,35);
    await fill('#width',140);
    await q('#district').selectOption({label:'东湖'});await list('D');
    await fit(false);await list('DF');
    await pick('F');await verify('F',0,null);
    await trigger('#add');assert.equal(await text('#count'),'2');
    assert.match(await drawer(),/放不下/);await close();
    await load('trio.json');await clear();await list('ABC');
    await pick('C');await verify('C',121,0);
    await load('broken.json',/JSON|格式|解析/,Buffer.from('{'));
    await list('ABC');await verify('C',121,0);
    await load('huge.json',/256|超限|过大/,Buffer.alloc(262145,32));
    await list('ABC');await verify('C',121,0);
    await load('duplicate.json',/重复/,Buffer.from(JSON.stringify([home('A'),home('A')])));
    await list('ABC');await verify('C',121,0);
    await noOverflow('invalid import');
    console.log('PASS',width,touch?'simulated touch':'keyboard','R04–R12 input recovery, district, blocked F, malformed/oversized/duplicate data');
    await pick('A');
    await q('#budget').selectText();
    await q('#budget').pressSequentially('3100',{delay:35});
    await verify('A',1,0);
    await fill('#width',120);await pick('B');await trigger('#next');await trigger('#add');
    await pick('C');await drawer();
    assert.match(await download(),/0、140 cm/);
    await close();await load('homes.json');await fill('#budget',4000);await pick('D');
    assert.deepEqual(await q('rect.obstacle').evaluateAll(els=>els.map(el=>el.getAttribute('fill'))),['url(#cabinet)','url(#stripes)','url(#cabinet)']);
    console.log('PASS',width,'budget entry, disjoint positions in TXT, pillar and cabinet patterns');
  } finally {await p.close();}
}
async function main() {
  const browser = await chromium.launch({channel:'msedge',headless:true});
  try {
    console.log('Offline Edge',browser.version(),'Node',process.version);
    for (const [w,h] of bounds) await open(browser,w,h);
    assert.deepEqual(issues,[]);
    console.log('PASS no remote requests, script failures or console errors.');
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error);if(issues.length) console.error(issues);process.exitCode=1;});
