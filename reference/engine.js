// 纯函数供离线网页和 Node.js 复测使用。所有几何量均为整厘米。
(function () {
  'use strict';

  function fail(path, reason) {
    throw new Error(path + '：' + reason);
  }

  function record(value, path) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      fail(path, '须为对象');
    }
  }

  function integer(value, path, min, max) {
    if (!Number.isInteger(value) || value < min || value > max) {
      fail(path, '须为 ' + min + ' 至 ' + max + ' 的整数');
    }
  }

  // 仅校验，不改写或分批接纳数据。调用方通过后再整体替换。
  function validate(data) {
    if (!Array.isArray(data) || data.length < 1 || data.length > 6) {
      fail('房源列表', '须为包含 1 至 6 套房源的数组');
    }
    const seen = new Set();
    const limits = {name: 10, district: 6, layout: 8, room: 8};
    for (let i = 0; i < data.length; i++) {
      const h = data[i];
      const index = '房源[' + i + ']';
      record(h, index);
      if (typeof h.id !== 'string' || !/^[A-F]$/.test(h.id)) {
        fail(index + '.id', '须为 A 至 F 中的单个大写字母');
      }
      const path = h.id + ' · ' + index + '.';
      if (seen.has(h.id)) fail(path + 'id', '编号重复');
      seen.add(h.id);
      for (const [key, max] of Object.entries(limits)) {
        const s = h[key];
        if (typeof s !== 'string' || !s || s.trim() !== s ||
            s.length > max * 2 || Array.from(s).length > max ||
            /[\x00-\x1f\x7f-\x9f\u2028\u2029]/.test(s)) {
          fail(path + key, '须为 1 至 ' + max + ' 个字符的单行文本，无首尾空白或控制字符');
        }
      }
      integer(h.rent, path + 'rent', 1, 99999);
      integer(h.area, path + 'area', 1, 999);
      record(h.zone, path + 'zone');
      integer(h.zone.w, path + 'zone.w', 100, 500);
      integer(h.zone.d, path + 'zone.d', 40, 200);
      if (!Array.isArray(h.obstacles) || h.obstacles.length > 8) {
        fail(path + 'obstacles', '须为含 0 至 8 个障碍物的数组');
      }
      for (let j = 0; j < h.obstacles.length; j++) {
        const o = h.obstacles[j];
        const p = path + 'obstacles[' + j + ']';
        record(o, p);
        if (o.kind !== '柱' && o.kind !== '柜') fail(p + '.kind', '仅接受“柱”或“柜”');
        integer(o.x, p + '.x', 0, h.zone.w - 1);
        integer(o.y, p + '.y', 0, h.zone.d - 1);
        integer(o.w, p + '.w', 1, h.zone.w);
        integer(o.d, p + '.d', 1, h.zone.d);
        if (o.x + o.w > h.zone.w) {
          fail(p + '.x', '右沿越界，x + w = ' + (o.x + o.w) + '，超过净宽 ' + h.zone.w + ' cm');
        }
        if (o.y + o.d > h.zone.d) {
          fail(p + '.y', '下沿越界，y + d = ' + (o.y + o.d) + '，超过净深 ' + h.zone.d + ' cm');
        }
      }
    }
    return data;
  }

  function placements(home, width, depth) {
    const {zone, obstacles} = home;
    if (!Number.isInteger(width) || !Number.isInteger(depth) || width < 1 || depth < 1 ||
        width > zone.w || depth > zone.d) return [];

    // 桌后沿为 y = 0。障碍起点 y 恰好等于桌深时两者仅贴边。
    // 其他障碍禁止的整数起点为 [o.x - width + 1, o.x + o.w - 1]。
    // 记录各禁区的进入与退出，累加覆盖层数，兼容多个禁区相交。
    const last = zone.w - width;
    const delta = new Int16Array(last + 2);
    for (const o of obstacles) {
      if (o.y >= depth) continue;
      delta[Math.max(0, o.x - width + 1)]++;
      delta[Math.min(last + 1, o.x + o.w)]--;
    }
    const starts = [];
    let blocked = 0;
    for (let x = 0; x <= last; x++) {
      blocked += delta[x];
      if (!blocked) starts.push(x);
    }
    return starts;
  }

  const api = {validate, placements};
  if (typeof window !== 'undefined') window.DeskEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
