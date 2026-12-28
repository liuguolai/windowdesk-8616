'use strict';

// 无需安装依赖。从任意工作目录调用 node <路径>/rubric/verify.cjs。
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {placements, validate} = require('../reference/engine.js');
const read = path => readFileSync(join(__dirname, '..', path), 'utf8');
const load = file => JSON.parse(read('input/' + file + '.json'));
const copy = obj => JSON.parse(JSON.stringify(obj));
const homes = load('homes');
const trio = load('trio');
const shift = load('shift');
const swap = load('swap');
const outside = load('outside');

// 校验双击启动时加载的数据与提供给答题者的文件一致。
const builtin = read('reference/homes.js').match(/window\.HOMES\s*=\s*([\s\S]*?);\s*$/);
assert.ok(builtin, '缺少 window.HOMES');
assert.deepEqual(JSON.parse(builtin[1]), homes);
for (const data of [homes, trio, shift, swap]) {
  const before = copy(data);
  assert.equal(validate(data), data);
  assert.deepEqual(data, before);
}
assert.deepEqual(homes.map(h => h.id), ['A','B','C','D','E','F']);
assert.deepEqual(trio, homes.slice(0, 3));
assert.deepEqual(trio.map(h => h.rent), [2850, 2600, 3100]);
for (const [i, h] of trio.entries()) {
  assert.deepEqual(h.zone, {w: 260, d: 90});
  assert.deepEqual(h.obstacles, [{kind:'柱', x:[140,120,120][i], y:[0,0,60][i], w:20, d:30}]);
}
const moved = copy(trio);
moved[0].obstacles[0].x = 139;
assert.deepEqual(shift, moved);
const exchanged = copy(trio);
[exchanged[0].obstacles, exchanged[1].obstacles] = [exchanged[1].obstacles, exchanged[0].obstacles];
assert.deepEqual(swap, exchanged);
exchanged[1].obstacles[0].x = 241;
assert.deepEqual(outside, exchanged);
assert.throws(() => validate(outside), /B.*obstacles\[0\]\.x.*261.*260/);
console.log('数据核验通过：6 套内置数据，三房原组、移柱、互换及越界反例均相符。');

// 独立算法：把每个障碍涂到 1 cm × 1 cm 方格上，再求左上角矩形的占用格数。
// 对桌面逐个试摆，仅需相减便可得到 x 起点对应的矩形内有多少格被占用。
// 与参考实现分别计算，既不使用禁区公式，也不比较近似面积。
function makeGrid(h) {
  const {w, d} = h.zone;
  const grid = Array.from({length:d+1}, () => new Int32Array(w+1));
  for (const o of h.obstacles) {
    for (let y = o.y; y < o.y + o.d; y++) {
      for (let x = o.x; x < o.x + o.w; x++) grid[y+1][x+1] = 1;
    }
  }
  for (let y = 1; y <= d; y++) {
    for (let x = 1; x <= w; x++) {
      grid[y][x] += grid[y-1][x] + grid[y][x-1] - grid[y-1][x-1];
    }
  }
  return (width, depth) => {
    const starts = [];
    if (depth <= d) {
      for (let x = 0; x + width <= w; x++) {
        if (grid[depth][x+width] - grid[depth][x] === 0) starts.push(x);
      }
    }
    return starts;
  };
}

const count = {ABC:0, DEF:0};
for (const h of homes) {
  const independent = makeGrid(h);
  const group = h.id <= 'C' ? 'ABC' : 'DEF';
  for (let w = 80; w <= 180; w++) {
    for (let d = 40; d <= 80; d++) {
      assert.deepEqual(placements(h,w,d), independent(w,d), h.id + ' ' + w + '×' + d);
      count[group]++;
    }
  }
}
assert.deepEqual(count, {ABC:12423, DEF:12423});
console.log('独立方格法逐项比对通过：A–C ' + count.ABC + ' 组，D–F ' + count.DEF + ' 组，共 ' +
  (count.ABC + count.DEF) + ' 组。');

const visible = (data, budget, w, d) => data
  .filter(h => h.rent <= budget && placements(h,w,d).length > 0)
  .map(h => h.id).join('');
const counts = homes.map(h => placements(h,140,60).length);
assert.deepEqual(counts, [1,0,121,36,21,0]);
assert.deepEqual(placements(trio[0],140,60), [0]);
assert.deepEqual(placements(trio[1],120,60), [0,140]);
assert.deepEqual(placements(trio[2],140,60), Array.from({length:121}, (_,i) => i));
assert.equal(visible(trio,3100,140,60), 'AC');
assert.equal(visible(trio,3100,140,61), 'A');
assert.equal(visible(trio,2850,140,60), 'A');
assert.equal(visible(shift,2850,140,60), '');
assert.equal(visible(swap,3100,140,60), 'BC');
assert.deepEqual(placements(swap[1],140,60), placements(trio[0],140,60));
console.log('边界通过：140×60 各套位置数 ' + counts.join('/') +
  '，B 120×60 起点 [0,140]，筛选 AC → A，移柱后无匹配，互换后 BC。');

// 用另一块净区对照极值、空净区、满净区、多段障碍互相遮挡与贴边。
const empty = {...trio[0], zone:{w:100,d:40}, obstacles:[]};
const full = {...empty, obstacles:[{kind:'柜',x:0,y:0,w:100,d:40}]};
const mixed = {...empty, obstacles:[
  {kind:'柜',x:29,y:10,w:50,d:30}, {kind:'柱',x:28,y:5,w:15,d:10},
  {kind:'柜',x:0,y:0,w:10,d:15}, {kind:'柱',x:85,y:4,w:15,d:36}
]};
let edgeCases = 0;
for (const sample of [empty,full,mixed]) {
  validate([sample]);
  const independent = makeGrid(sample);
  for (const width of [1,6,10,18,28,50,99,100,101]) {
    for (const depth of [1,4,5,6,10,11,39,40,41]) {
      assert.deepEqual(placements(sample,width,depth), independent(width,depth));
      edgeCases++;
    }
  }
}
for (const bad of [-1,0,0.1,Infinity,NaN,null,'60']) {
  assert.deepEqual(placements(empty,bad,20), []);
  assert.deepEqual(placements(empty,20,bad), []);
}
console.log('补充几何通过：' + edgeCases + ' 组边界及 14 组非法尺寸。');

let rejected = 0;
function reject(data, pattern) {
  assert.throws(() => validate(data), pattern);
  rejected++;
}
for (const bad of [null,{},[],[...homes,homes[0]]]) reject(bad, /房源列表/);
reject([null], /房源\[0\]/);
reject([trio[0],trio[0]], /A.*id.*重复/);
const invalid = {
  id:['a','G','AA',0],
  name:['',' 含空格','甲\n乙','12345678901'],
  district:['1234567',null], layout:['123456789',[]], room:['123456789',1],
  rent:[0,100000,5.5,'3100'], area:[0,1000,41.2],
  zone:[null,[]], 'zone.w':[99,501,100.5], 'zone.d':[39,201,90.5],
  obstacles:[null,Array(9).fill(trio[0].obstacles[0])],
  'obstacles.0':[null], 'obstacles.0.kind':['墙',''],
  'obstacles.0.x':[-1,241,0.2], 'obstacles.0.y':[-1,61,0.5],
  'obstacles.0.w':[0,261,20.5], 'obstacles.0.d':[0,91,30.5]
};
for (const [field, values] of Object.entries(invalid)) {
  const path = field.replace('.0','[0]');
  for (const value of values) {
    const bad = copy(trio);
    const fields = field.split('.');
    const key = fields.pop();
    fields.reduce((obj,k) => obj[k], bad[0])[key] = value;
    reject(bad, e => e.message.includes('房源[0].' + path));
  }
}
console.log('字段校验通过：' + rejected + ' 组无效数据均拒绝并指出问题位置。');
