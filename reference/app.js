'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const {validate, placements} = window.DeskEngine;
  const mobile = matchMedia('(max-width:760px)');
  const fields = {budget:['月租上限',1,99999,4000], width:['桌宽',40,300,140], depth:['桌深',20,150,60]};
  const icons = {
    folder:'M3 20V5h7l2 3h9v12z M8 14h8m-4-4v8',
    bookmark:'M6 3h12v18l-6-4-6 4z',
    pin:'M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 0 1 14 0 M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    wallet:'M4 6h16v14H4Q2 20 2 18V6q0-2 2-2l12-2v4 M21 10h-6a3 3 0 0 0 0 6h6z',
    width:'M3 5v14m18-14v14 M6 12h12m-9 3-3-3 3-3m6 6 3-3-3-3',
    depth:'M5 3h14M5 21h14 M12 6v12m3-9-3-3-3 3m6 6-3 3-3-3',
    reset:'M3 4v6h6 M3 10a9 9 0 1 1 1 7',
    close:'M5 5l14 14M5 19 19 5', down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
    yes:'m4 12 5 5L20 6', no:'M5 12h14', prev:'m15 5-7 7 7 7', next:'m9 5 7 7-7 7',
    house:'m2 11 10-9 10 9M5 9v12h14V9M9 13h6v5H9z'
  };
  const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[name]+'"/></svg>';
  document.querySelectorAll('[data-icon]').forEach(el => el.outerHTML = icon(el.dataset.icon));
  const html = text => String(text).replace(/[&<>"']/g, c => '&#'+c.charCodeAt(0)+';');
  let homes = validate(window.HOMES);
  const saved = new Set();
  const conditions = {budget:4000,width:140,depth:60};
  let selected = mobile.matches ? null : 'A';
  let x = 0, rows = [], message = '', lastCard = null, batch = 0;
  const title = h => '<span class="tag">'+h.id+'</span>'+html(h.name);
  const price = h => '<span class="price">¥'+h.rent+'<small>/月</small></span>';
  const meta = h => '<span class="meta">'+[h.district,h.layout,h.area+' ㎡'].map(t=>'<span>'+html(t)+'</span>').join('')+'</span>';
  const badge = fits => '<span class="status '+(fits?'':'no')+'">'+icon(fits?'yes':'no')+(fits?'放得下':'放不下')+'</span>';
  const current = () => rows.find(r=>r.h.id===selected);
  const table = () => {
    const old = $('district').value;
    const names = [...new Set(homes.map(h=>h.district))];
    $('district').replaceChildren(new Option('不限片区',''),...names.map(n=>new Option(n,n)));
    $('district').value = names.includes(old) ? old : '';
  };
  // 所有面板都取这一次计算的结果，不把数组序号当作房源身份。
  function calculate(h) {
    const {width,depth,budget} = conditions;
    const starts = placements(h,width,depth);
    const reasons = [];
    if ($('district').value && $('district').value!==h.district) reasons.push('片区不符');
    if (h.rent>budget) reasons.push('月租超过上限');
    if ($('fit').checked && !starts.length) reasons.push('当前书桌放不下');
    return {h,starts,reasons};
  }
  function card({h,starts}) {
    return `<button class="card" data-id="${h.id}" aria-pressed="${selected===h.id}">
      <img src="art/${h.id}.svg" alt=""><span class="summary">
      <span class="heading">${title(h)}${saved.has(h.id)?icon('bookmark'):''}</span>${meta(h)}
      <span class="row">${price(h)}${badge(starts.length)}</span></span></button>`;
  }
  function render() {
    rows = homes.map(calculate);
    const r = current();
    if (selected && (!r || r.reasons.length)) {
      message = selected+' 已退出预览，'+(r?r.reasons.join('、'):'当前文件中没有这套房源')+'。请重新选房。';
      selected = null;
    }
    if (selected && !r.starts.includes(x)) x = r.starts[0] ?? 0;
    $('lost').textContent = message;
    const visible = rows.filter(item=>!item.reasons.length);
    $('total').textContent = '共 '+visible.length+' 套 · '+visible.filter(item=>item.starts.length).length+' 套放得下';
    $('list').innerHTML = visible.map(card).join('') ||
      '<div class="empty"><b>没有符合条件的房源</b>试试放宽月租或调整桌面尺寸。<br><button class="outline" id="clear">重置条件</button></div>';
    $('count').textContent = saved.size;
    document.body.classList.toggle('details',!!selected);
    if (!selected) {
      $('preview').innerHTML = '<div class="empty">'+icon('house')+'<b>选择一套房源试摆</b>点击左侧房源，对照户型和窗边尺寸。</div>';
    } else detail(r);
  }
  function choose(id) {
    selected = lastCard = id;
    x = rows.find(item=>item.h.id===id).starts[0] ?? 0;
    message = '';
    render();
    if (mobile.matches) { window.scrollTo(0,0); $('back').focus({preventScroll:true}); }
    else { $('preview').focus({preventScroll:true}); $('preview').scrollIntoView({block:'nearest'}); }
  }
  function focusCard() {
    const c = document.querySelector('.card[data-id="'+lastCard+'"]');
    if (c) { c.focus({preventScroll:true}); c.scrollIntoView({block:'nearest'}); }
  }
  function explain(h) {
    if (conditions.width>h.zone.w || conditions.depth>h.zone.d) return '桌面超过窗边净区';
    return '柱或柜挡住了全部可选位置';
  }
  // 横纵共用一个缩放系数，文字与尺寸线在净区外，图形本身使用原始厘米坐标。
  function diagram({h,starts}) {
    const {w,d} = h.zone;
    const {width,depth} = conditions;
    const k = Math.min(288/w,130/d), a = (310-w*k)/2+10, b = (130-d*k)/2+46;
    const right = a+w*k, bottom = b+d*k;
    const blocks = h.obstacles.map(o=>`<rect class="obstacle" x="${o.x}" y="${o.y}" width="${o.w}" height="${o.d}" fill="url(#${o.kind==='柱'?'stripes':'cabinet'})" stroke="${o.kind==='柱'?'#90481c':'#4b5e83'}" vector-effect="non-scaling-stroke"><title>${o.kind} · ${o.w} × ${o.d} cm</title></rect>`).join('');
    const desk = !starts.length ? '' : `<rect id="desk" x="${x}" y="0" width="${width}" height="${depth}" fill="#a6e2cd" stroke="#086c57" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
    const label = starts.length && width*k>97 && depth*k>24 ? `<text x="${a+(x+width/2)*k}" y="${b+depth*k/2+5}" fill="#054839" font-weight="bold">${width} × ${depth}</text>` : '';
    return `<svg role="img" aria-label="窗墙在上。净区 ${w} 乘 ${d} 厘米。${starts.length?'桌面左端 '+x+' 厘米':'书桌放不下'}" viewBox="0 0 365 220" font-family="Microsoft YaHei,sans-serif" font-size="15" text-anchor="middle" fill="#345949">
      <defs><pattern id="stripes" patternUnits="userSpaceOnUse" width="${7/k}" height="${7/k}" patternTransform="rotate(40)"><rect width="100%" height="100%" fill="#ffe3b8"/><path d="M0 0V${7/k}" stroke="#b27234" stroke-width="${3/k}"/></pattern>
      <pattern id="cabinet" patternUnits="userSpaceOnUse" width="${7/k}" height="${7/k}" patternTransform="rotate(-40)"><rect width="100%" height="100%" fill="#dce5f4"/><path d="M0 0V${7/k}" stroke="#768aad" stroke-width="${3/k}"/></pattern></defs>
      <text x="165" y="${b-19}" font-weight="bold" letter-spacing="3">窗墙</text>
      <path d="M${a} ${b-6}H${right}" stroke="#649786" stroke-width="5"/>
      <g transform="translate(${a} ${b}) scale(${k})">
        <rect width="${w}" height="${d}" fill="#fffefa" stroke="#748d82" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
        ${blocks}${desk}
      </g>${label}
      <path d="M${a} ${bottom+7}v10m0-5H${right}m0-5v10M${right+6} ${b}h10m-5 0V${bottom}m-5 0h10" fill="none" stroke="#799489" stroke-width="1.5"/>
      <text x="165" y="${bottom+35}">${w} cm</text>
      <text transform="translate(${right+32} ${b+d*k/2}) rotate(-90)">${d} cm</text>
    </svg>`;
  }
  function detail(row) {
    const {h,starts} = row, n = starts.length;
    const added = saved.has(h.id);
    const obs = h.obstacles.map(o=>o.kind+'（'+o.x+', '+o.y+'）'+o.w+' × '+o.d).join('　');
    $('preview').innerHTML = `
      <button class="plain" id="back">${icon('prev')}返回列表</button>
      <div class="detail-title" data-id="${h.id}">
        <div><h2>${title(h)}</h2>${meta(h)}</div>
        <div class="badges">${price(h)}<button id="add" class="${added?'outline':'primary'}" aria-pressed="${added}">${icon(added?'yes':'bookmark')}${added?'已加入 · 移除':'加入看房清单'}</button></div>
      </div>
      <div class="grids">
        <figure><div class="spread"><h3>整套户型</h3><small>北 ↑</small></div>
          <div class="plane"><img src="plans/${h.id}.svg" alt="${h.id} 户型示意，绿色虚线标示原始窗位"></div>
          <figcaption><i class="mark area"></i>试摆区域 · ${html(h.room)}</figcaption>
        </figure>
        <div class="detail-box"><div class="spread"><h3>窗边试摆</h3>${badge(n)}</div>
          <div class="zoom">${diagram(row)}</div>
          <div class="legend"><span><i class="mark"></i>书桌 ${conditions.width} × ${conditions.depth} cm</span><span><i class="mark hatch"></i>柱</span><span><i class="mark cabinet"></i>柜</span></div>
        </div>
      </div>
      <div class="position ${n?'':'impossible'}">
        <div class="numbers"><span>可摆位置　<strong id="positions">${n}</strong> 个</span>
        ${n?'<span>桌左端距左墙 <strong id="start">'+x+'</strong> cm</span>':'<span>'+explain(h)+'</span>'}</div>
        ${n>1?`<div class="shift"><button id="prev" class="square" aria-label="上一个位置">${icon('prev')}</button>
        <input type="range" aria-label="合法位置" id="slider" min="0" max="${n-1}" value="${starts.indexOf(x)}">
        <button id="next" class="square" aria-label="下一个位置">${icon('next')}</button></div>`:n===1?`<div class="shift single"><button disabled class="square" aria-label="上一个位置">${icon('prev')}</button><span>仅此一个位置</span><button disabled class="square" aria-label="下一个位置">${icon('next')}</button></div>`:''}
      </div>
      <p class="obstacles">窗边净区 ${h.zone.w} × ${h.zone.d} cm　·　${obs?'障碍起点与宽深（cm）　'+obs:'无柱柜'}</p>
      <p class="hint">桌后沿紧贴窗墙，可贴边，不可旋转。局部图按实测尺寸等比例绘制，整套户型仅示意窗位。</p>`;
    if (n>1) move(starts.indexOf(x));
  }
  function move(index) {
    const r = current();
    if (!r || index<0 || index>=r.starts.length) return;
    x = r.starts[index];
    $('start').textContent = x;
    $('slider').value = index;
    $('slider').setAttribute('aria-valuetext','距左墙 '+x+' 厘米');
    $('prev').disabled = index===0;
    $('next').disabled = index===r.starts.length-1;
    document.querySelector('.zoom').innerHTML = diagram(r);
  }
  let budgetTimer;
  function readConditions() {
    clearTimeout(budgetTimer);
    budgetTimer = null;
    const errors = [];
    for (const [key,[name,min,max]] of Object.entries(fields)) {
      const value = $(key).value;
      const valid = /^[0-9]+$/.test(value) && +value>=min && +value<=max;
      $(key).setAttribute('aria-invalid',String(!valid));
      if (valid) conditions[key] = +value;
      else errors.push(name+'须为 '+min+'–'+max+' 的整数，暂用 '+conditions[key]);
    }
    $('warnings').textContent = errors.join('。');
    render();
  }
  function reset() {
    for (const [key,values] of Object.entries(fields)) $(key).value = values[3];
    $('fit').checked = false;
    $('district').value = '';
    message = '';
    readConditions();
  }
  // 先完整解码再整批提交，快速重复选文件时只接受最后一次操作。
  function install(data,name) {
    homes = data;
    table();
    const btn = document.createElement('button');
    btn.textContent = '恢复内置房源';
    btn.onclick = ()=>{ batch++; install(window.HOMES); };
    $('notice').className = 'ok';
    $('notice').textContent = name ? '已导入 '+name+' · '+data.length+' 套' : '';
    if (name) $('notice').append(btn);
    render();
  }
  $('upload').onclick = ()=>$('file').click();
  $('file').onchange = async () => {
    const file = $('file').files[0];
    if (!file) return;
    const ticket = ++batch;
    $('file').value = '';
    try {
      if (file.size>262144) throw Error('文件超过 256 KiB');
      const bytes = await file.arrayBuffer();
      if (ticket!==batch) return;
      let data;
      try { data = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)); }
      catch { throw Error('请检查 JSON 语法及 UTF-8 编码'); }
      install(validate(data),file.name);
    } catch (e) {
      if (ticket!==batch) return;
      $('notice').className = '';
      $('notice').textContent = '导入失败，保留原数据。'+e.message;
    }
  };
  const criteria = () => '月租上限 '+conditions.budget+' 元 · '+($('district').value||'不限片区')+' · 书桌 '+conditions.width+' × '+conditions.depth+' cm'+($('fit').checked?' · 只看放得下':'');
  function ranges(points) {
    const groups = [];
    for (let i=0;i<points.length;i++) {
      const start = points[i];
      while (points[i+1]===points[i]+1) i++;
      groups.push(start===points[i]?String(start):start+'–'+points[i]);
    }
    return groups.join('、');
  }
  function savedInfo(id) {
    const r = rows.find(item=>item.h.id===id);
    if (!r) return [id,'当前文件缺档',''];
    const {h,starts,reasons} = r;
    const status = !starts.length ? '放不下 · '+explain(h) : reasons.length ? '条件变化 · '+reasons.join('、')+'，可摆' : '当前匹配 · 可摆';
    return [id+' '+h.name+' · '+h.rent+' 元/月',status,
      h.room+'，净区 '+h.zone.w+' × '+h.zone.d+' cm'+(starts.length?'，桌左端距左墙 '+ranges(starts)+' cm，共 '+starts.length+' 个位置':'')];
  }
  function showSaved() {
    $('criteria').textContent = criteria();
    $('saved').innerHTML = [...saved].map(id=>{
      const [name,status,note] = savedInfo(id);
      return `<article class="${status.startsWith('当前匹配')?'':'changed'}" data-id="${id}">
        <div class="spread"><b>${html(name)}</b><button data-remove="${id}" class="plain" aria-label="移除 ${id}">移除</button></div>
        <strong>${html(status)}</strong><p>${html(note)}</p></article>`;
    }).join('') || '<div class="empty"><b>清单还是空的</b>打开房源详情，加入想去实地看看的房子。</div>';
    $('download').disabled = !saved.size;
  }
  $('download').onclick = ()=>{
    const lines = ['窗前租房 · 看房清单',criteria(),''];
    for (const id of saved) lines.push(...savedInfo(id),'');
    lines.push('现场复量窗边净宽、净深、柱柜起点和宽深。另查座椅后退空间、搬运路径与插座。');
    const anchor = document.createElement('a');
    anchor.href = URL.createObjectURL(new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/plain;charset=utf-8'}));
    anchor.download = '窗前租房-看房清单.txt';
    anchor.click();
    setTimeout(()=>URL.revokeObjectURL(anchor.href),30000);
  };
  $('open').onclick = ()=>{showSaved();$('drawer').showModal();};
  $('close').onclick = ()=>$('drawer').close();
  $('saved').onclick = e=>{
    const button = e.target.closest('[data-remove]');
    if (button) { saved.delete(button.dataset.remove); render(); showSaved(); $('close').focus(); }
  };
  $('list').onclick = e=>{
    const item = e.target.closest('.card');
    if (item) choose(item.dataset.id);
    else if (e.target.id==='clear') reset();
  };
  $('preview').onclick = e=>{
    const action = e.target.closest('button')?.id;
    if (action==='back') { selected = null; render(); focusCard(); }
    if (action==='add') {
      if (saved.has(selected)) saved.delete(selected); else saved.add(selected);
      render();
      $('add').focus({preventScroll:true});
    }
    if (action==='prev' || action==='next') move(+$('slider').value+(action==='next'?1:-1));
  };
  $('preview').oninput = e=>{if(e.target.id==='slider') move(+e.target.value);};
  for (const key in fields) $(key).oninput = readConditions;
  // 预算允许个位数。逐字键入较长的月租时，先等短前缀输入完成。
  $('budget').oninput = () => {
    clearTimeout(budgetTimer);
    if (/^[0-9]{1,3}$/.test($('budget').value) && +$('budget').value>0) {
      budgetTimer = setTimeout(readConditions,400);
    } else readConditions();
  };
  $('budget').onblur = () => { if (budgetTimer) readConditions(); };
  $('budget').onkeydown = e => { if (e.key==='Enter') readConditions(); };
  $('district').onchange = $('fit').onchange = render;
  $('reset').onclick = reset;
  table();
  render();
})();
