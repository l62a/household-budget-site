/* 小家账本 · 家庭预算站 — 全部逻辑本地运行，无网络请求。
   数据只存在本浏览器 localStorage，键名 household-budget-v1。 */
(function () {
  'use strict';

  var STORE_KEY = 'household-budget-v1';
  var EXPENSE_CATS = ['餐饮', '住房', '交通', '日用', '教育', '医疗', '娱乐', '服饰', '其他'];
  var INCOME_CATS = ['工资', '兼职', '奖金', '其他收入'];
  // 50/30/20 归类：必需 / 想要
  var NEEDS = ['餐饮', '住房', '交通', '日用', '医疗'];
  var WANTS = ['教育', '娱乐', '服饰', '其他'];
  var PALETTE = ['#1d5c46', '#d98e1f', '#4a90c2', '#c0392b', '#7d5ba6', '#2e8b8b', '#b56576', '#6a994e', '#8d99ae'];

  /* ---------- 示例数据：虚构的三口之家，2026 年 6–11 月 ---------- */
  function sampleData() {
    var tx = [];
    var id = 1;
    function add(date, type, cat, amount, note) {
      tx.push({ id: id++, date: date, type: type, category: cat, amount: amount, note: note || '' });
    }
    // 收入：每月工资 + 偶尔兼职/奖金
    var months = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
    months.forEach(function (m) {
      add(m + '-05', 'income', '工资', 18500, '月工资');
      if (m === '2026-08') add(m + '-18', 'income', '奖金', 3000, '季度奖');
      if (m === '2026-10') add(m + '-20', 'income', '兼职', 2200, '周末兼职');
      if (m === '2026-11') add(m + '-20', 'income', '兼职', 1800, '周末兼职');
    });
    // 支出：每月固定 + 浮动
    var fixed = [
      ['住房', 4500, '房租'], ['餐饮', 2600, '伙食费'], ['交通', 780, '通勤+油费'],
      ['日用', 950, '日用品'], ['教育', 1500, '孩子兴趣班'], ['医疗', 260, '药房']
    ];
    months.forEach(function (m) {
      fixed.forEach(function (f, i) {
        add(m + '-' + String(3 + i * 3).padStart(2, '0'), 'expense', f[0], f[1], f[2]);
      });
    });
    // 11 月的浮动支出（让本月报表更真实）
    add('2026-11-02', 'expense', '餐饮', 486, '周末火锅');
    add('2026-11-07', 'expense', '娱乐', 320, '电影+奶茶');
    add('2026-11-09', 'expense', '服饰', 689, '换季外套');
    add('2026-11-11', 'expense', '日用', 342, '双十一囤货');
    add('2026-11-14', 'expense', '餐饮', 215, '朋友聚餐');
    add('2026-11-16', 'expense', '医疗', 180, '牙科检查');
    add('2026-11-19', 'expense', '娱乐', 158, '视频会员年费');
    add('2026-11-22', 'expense', '教育', 420, '绘本+文具');
    add('2026-11-25', 'expense', '交通', 96, '打车');
    add('2026-11-27', 'expense', '服饰', 268, '孩子运动鞋');
    // 10 月的一笔大额，供“最大一笔支出”参考
    add('2026-10-12', 'expense', '医疗', 1450, '体检套餐');
    add('2026-10-15', 'expense', '娱乐', 560, '短途出游');
    return {
      transactions: tx,
      budgets: { '餐饮': 3400, '住房': 4500, '交通': 1000, '日用': 1400, '教育': 2200, '医疗': 600, '娱乐': 800, '服饰': 1000, '其他': 500 }
    };
  }

  /* ---------- 状态 ---------- */
  var state = load() || sampleData();
  var currentMonth = '2026-11';
  var reportMonth = '2026-11';

  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || !Array.isArray(data.transactions) || typeof data.budgets !== 'object') return null;
      return data;
    } catch (e) { return null; }
  }
  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
      renderStorageNote();
    } catch (e) { /* 存储满或被禁时页面仍可用，只是不持久化 */ }
  }

  /* ---------- 工具 ---------- */
  function $(id) { return document.getElementById(id); }
  function money(n) {
    return '¥' + Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }
  function monthOf(dateStr) { return String(dateStr).slice(0, 7); }
  function monthLabel(m) {
    var p = m.split('-');
    return p[0] + ' 年 ' + parseInt(p[1], 10) + ' 月';
  }
  function shiftMonth(m, d) {
    var p = m.split('-');
    var dt = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1 + d, 1);
    return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function sumTx(list) {
    var income = 0, expense = 0;
    list.forEach(function (t) {
      if (t.type === 'income') income += t.amount; else expense += t.amount;
    });
    return { income: income, expense: expense, balance: income - expense };
  }

  /* ---------- 图表（原生 canvas） ---------- */
  function setupCanvas(cv) {
    var dpr = window.devicePixelRatio || 1;
    var w = cv.width, h = cv.height;
    cv.style.aspectRatio = w + ' / ' + h;
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function drawPie() {
    var cv = $('pieChart');
    var g = setupCanvas(cv);
    var ctx = g.ctx;
    ctx.clearRect(0, 0, g.w, g.h);
    var list = state.transactions.filter(function (t) { return t.type === 'expense' && monthOf(t.date) === currentMonth; });
    var byCat = {};
    list.forEach(function (t) { byCat[t.category] = (byCat[t.category] || 0) + t.amount; });
    var cats = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; });
    var total = cats.reduce(function (s, c) { return s + byCat[c]; }, 0);
    $('pieEmpty').hidden = total > 0;
    var legend = $('pieLegend');
    legend.innerHTML = '';
    if (!total) { $('pieHint').textContent = '本月还没有支出，记一笔就能看到分布。'; return; }
    $('pieHint').textContent = '本月共支出 ' + money(total) + '，占比最高的分类是 ' + cats[0] + '（' + Math.round(byCat[cats[0]] / total * 100) + '%）。';
    var cx = g.w / 2, cy = g.h / 2 - 6, r = Math.min(g.w, g.h) / 2 - 34, rIn = r * 0.58;
    var start = -Math.PI / 2;
    cats.forEach(function (cat, i) {
      var frac = byCat[cat] / total;
      var end = start + frac * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, end);
      ctx.closePath();
      ctx.fillStyle = PALETTE[i % PALETTE.length];
      ctx.fill();
      // 百分比标签
      if (frac >= 0.05) {
        var mid = (start + end) / 2;
        var lx = cx + Math.cos(mid) * (r + rIn) / 2, ly = cy + Math.sin(mid) * (r + rIn) / 2;
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(Math.round(frac * 100) + '%', lx, ly);
      }
      start = end;
    });
    //  donut 中心
    ctx.beginPath();
    ctx.arc(cx, cy, rIn, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.fillStyle = '#22302a';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('本月支出', cx, cy - 10);
    ctx.fillStyle = '#6b7a72';
    ctx.font = '13px sans-serif';
    ctx.fillText(money(total), cx, cy + 12);
    cats.forEach(function (cat, i) {
      var li = document.createElement('li');
      var pct = Math.round(byCat[cat] / total * 100);
      li.innerHTML = '<span class="dot" style="background:' + PALETTE[i % PALETTE.length] + '"></span>' +
        esc(cat) + ' ' + money(byCat[cat]) + '（' + pct + '%）';
      legend.appendChild(li);
    });
  }

  function drawBars() {
    var cv = $('barChart');
    var g = setupCanvas(cv);
    var ctx = g.ctx;
    ctx.clearRect(0, 0, g.w, g.h);
    var months = [];
    for (var i = 5; i >= 0; i--) months.push(shiftMonth(currentMonth, -i));
    var data = months.map(function (m) {
      var s = sumTx(state.transactions.filter(function (t) { return monthOf(t.date) === m; }));
      return { m: m, income: s.income, expense: s.expense };
    });
    var max = Math.max.apply(null, data.map(function (d) { return Math.max(d.income, d.expense, 1); }));
    var padL = 52, padB = 30, padT = 14, chartH = g.h - padT - padB, chartW = g.w - padL - 10;
    var groupW = chartW / 6, barW = Math.min(26, groupW / 3);
    // 网格线
    ctx.strokeStyle = '#e6e0d3';
    ctx.fillStyle = '#6b7a72';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'right';
    for (var gi = 0; gi <= 4; gi++) {
      var y = padT + chartH * (1 - gi / 4);
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(g.w - 10, y); ctx.stroke();
      ctx.fillText(money(max * gi / 4), padL - 6, y + 4);
    }
    data.forEach(function (d, i) {
      var gx = padL + groupW * i + groupW / 2;
      var ih = d.income / max * chartH, eh = d.expense / max * chartH;
      ctx.fillStyle = '#1d5c46';
      ctx.fillRect(gx - barW - 3, padT + chartH - ih, barW, ih);
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(gx + 3, padT + chartH - eh, barW, eh);
      ctx.fillStyle = '#22302a';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.m.slice(5) + '月', gx, g.h - 10);
    });
    // 图例
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1d5c46'; ctx.fillRect(padL, 0, 12, 12);
    ctx.fillStyle = '#22302a'; ctx.fillText('收入', padL + 16, 10);
    ctx.fillStyle = '#c0392b'; ctx.fillRect(padL + 60, 0, 12, 12);
    ctx.fillStyle = '#22302a'; ctx.fillText('支出', padL + 76, 10);
    var best = data.reduce(function (a, b) { return (b.income - b.expense) > (a.income - a.expense) ? b : a; });
    var saved = data.reduce(function (s, d) { return s + (d.income - d.expense); }, 0);
    $('barSummary').textContent = '近 6 个月一共存下 ' + money(saved) + '；存得最多的月份是 ' +
      monthLabel(best.m) + '（存下 ' + money(best.income - best.expense) + '）。';
  }

  /* ---------- 总览 ---------- */
  function renderOverview() {
    var s = sumTx(state.transactions.filter(function (t) { return monthOf(t.date) === currentMonth; }));
    var incCount = state.transactions.filter(function (t) { return t.type === 'income' && monthOf(t.date) === currentMonth; }).length;
    var expCount = state.transactions.filter(function (t) { return t.type === 'expense' && monthOf(t.date) === currentMonth; }).length;
    $('kpiIncome').textContent = money(s.income);
    $('kpiIncomeCount').textContent = incCount + ' 笔';
    $('kpiExpense').textContent = money(s.expense);
    $('kpiExpenseCount').textContent = expCount + ' 笔';
    $('kpiBalance').textContent = money(s.balance);
    $('kpiBalance').classList.toggle('over', s.balance < 0);
    $('kpiSaveRate').textContent = s.income > 0 ? '储蓄率 ' + Math.round(s.balance / s.income * 100) + '%' : '本月暂无收入';
    var budgetTotal = EXPENSE_CATS.reduce(function (sum, c) { return sum + (state.budgets[c] || 0); }, 0);
    var pct = budgetTotal > 0 ? Math.round(s.expense / budgetTotal * 100) : 0;
    $('kpiBudget').textContent = pct + '%';
    $('kpiBudget').classList.toggle('over', pct > 100);
    $('kpiBudgetNote').textContent = pct > 100 ? '已超预算' : (pct >= 80 ? '接近预算上限' : '在预算内');
    $('monthLabel').textContent = monthLabel(currentMonth);
    $('monthInput').value = currentMonth;
    drawPie();
    drawBars();
  }

  /* ---------- 记账表单与流水 ---------- */
  function fillCategorySelects() {
    var txCat = $('txCategory');
    var filter = $('filterCategory');
    function fill(sel, cats) {
      sel.innerHTML = '';
      cats.forEach(function (c) {
        var o = document.createElement('option');
        o.value = c; o.textContent = c;
        sel.appendChild(o);
      });
    }
    fill(txCat, $('txType').value === 'income' ? INCOME_CATS : EXPENSE_CATS);
    if (filter.options.length <= 1) {
      EXPENSE_CATS.concat(INCOME_CATS).forEach(function (c) {
        var o = document.createElement('option');
        o.value = c; o.textContent = c;
        filter.appendChild(o);
      });
    }
  }

  function renderTxList() {
    var filterCat = $('filterCategory').value;
    var list = state.transactions
      .filter(function (t) { return monthOf(t.date) === currentMonth; })
      .filter(function (t) { return !filterCat || t.category === filterCat; })
      .sort(function (a, b) { return b.date.localeCompare(a.date) || b.id - a.id; });
    var body = $('txBody');
    body.innerHTML = '';
    $('txEmpty').hidden = list.length > 0;
    $('txCount').textContent = '共 ' + list.length + ' 笔';
    list.forEach(function (t) {
      var tr = document.createElement('tr');
      tr.innerHTML = '<td>' + esc(t.date) + '</td>' +
        '<td><span class="tag ' + t.type + '">' + (t.type === 'income' ? '收入' : '支出') + '</span></td>' +
        '<td>' + esc(t.category) + '</td>' +
        '<td>' + esc(t.note || '—') + '</td>' +
        '<td class="num">' + (t.type === 'income' ? '+' : '−') + money(t.amount) + '</td>' +
        '<td><button type="button" class="del-btn" data-id="' + t.id + '" aria-label="删除这笔记录">✕</button></td>';
      body.appendChild(tr);
    });
    body.querySelectorAll('.del-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = parseInt(btn.getAttribute('data-id'), 10);
        state.transactions = state.transactions.filter(function (t) { return t.id !== id; });
        save();
        renderAll();
        $('formMsg').textContent = '已删除一笔记录。';
      });
    });
  }

  /* ---------- 分类预算 ---------- */
  function renderBudgets() {
    var list = $('budgetList');
    list.innerHTML = '';
    var total = 0, spent = 0;
    EXPENSE_CATS.forEach(function (cat) {
      var budget = state.budgets[cat] || 0;
      var used = state.transactions
        .filter(function (t) { return t.type === 'expense' && t.category === cat && monthOf(t.date) === currentMonth; })
        .reduce(function (s, t) { return s + t.amount; }, 0);
      total += budget; spent += used;
      var pct = budget > 0 ? Math.round(used / budget * 100) : (used > 0 ? 100 : 0);
      var row = document.createElement('div');
      row.className = 'budget-row';
      var cls = pct > 100 ? 'over' : (pct >= 80 ? 'warn' : '');
      row.innerHTML = '<span class="cat">' + esc(cat) + '</span>' +
        '<div class="budget-bar" role="progressbar" aria-valuenow="' + Math.min(pct, 100) + '" aria-valuemin="0" aria-valuemax="100" aria-label="' + esc(cat) + '预算执行' + pct + '%">' +
        '<i class="' + cls + '" style="width:' + Math.min(pct, 100) + '%"></i></div>' +
        '<div class="budget-fig"><span class="edit" data-cat="' + esc(cat) + '" title="点击修改预算">' + money(used) + ' / ' + money(budget) + '</span> <span class="pct">' + pct + '%</span></div>';
      list.appendChild(row);
    });
    $('budgetTotal').textContent = money(total);
    $('budgetSpent').textContent = money(spent);
    $('budgetLeft').textContent = money(total - spent);
    list.querySelectorAll('.edit').forEach(function (el) {
      el.addEventListener('click', function () {
        var cat = el.getAttribute('data-cat');
        var cur = state.budgets[cat] || 0;
        var v = window.prompt('修改「' + cat + '」的月预算（元）：', String(cur));
        if (v === null) return;
        var n = Math.round(parseFloat(v) * 100) / 100;
        if (isNaN(n) || n < 0) { window.alert('请输入 0 或更大的数字。'); return; }
        state.budgets[cat] = n;
        save();
        renderAll();
      });
    });
  }

  /* ---------- 50/30/20 ---------- */
  function renderRule() {
    var s = sumTx(state.transactions.filter(function (t) { return monthOf(t.date) === currentMonth; }));
    var income = s.income;
    function catSum(cats) {
      return state.transactions
        .filter(function (t) { return t.type === 'expense' && cats.indexOf(t.category) >= 0 && monthOf(t.date) === currentMonth; })
        .reduce(function (sum, t) { return sum + t.amount; }, 0);
    }
    var needs = catSum(NEEDS), wants = catSum(WANTS);
    var save = income - needs - wants;
    var boxes = [
      { name: '必需开销 · 50%', target: income * 0.5, actual: needs, cats: '住房、餐饮、交通、日用、医疗' },
      { name: '想要的生活 · 30%', target: income * 0.3, actual: wants, cats: '教育、娱乐、服饰、其他' },
      { name: '储蓄 · 20%', target: income * 0.2, actual: save, cats: '收入减去全部支出就是存下的钱' }
    ];
    var grid = $('ruleGrid');
    grid.innerHTML = '';
    boxes.forEach(function (b) {
      var pct = income > 0 ? Math.round(b.actual / income * 100) : 0;
      var diff = b.actual - b.target;
      var ok = (b.name.indexOf('储蓄') === 0) ? diff >= 0 : diff <= 0;
      var div = document.createElement('div');
      div.className = 'rule-box';
      div.innerHTML = '<h3>' + b.name + '</h3>' +
        '<div class="target">' + money(b.target) + '</div>' +
        '<div class="actual">实际 ' + money(b.actual) + '，占收入 ' + pct + '%</div>' +
        '<div class="diff ' + (ok ? 'ok' : 'bad') + '">' + (ok ? '✓ 在目标内' : (diff > 0 ? '超出 ' + money(diff) : '少了 ' + money(-diff))) + '</div>' +
        '<p class="cats">' + b.cats + '</p>';
      grid.appendChild(div);
    });
    var advice = $('ruleAdvice');
    if (income <= 0) {
      advice.textContent = '本月还没有收入，先记一笔工资，法则建议才会算出来。';
    } else if (save < 0) {
      advice.textContent = '提醒：本月支出超过了收入 ' + money(-save) + '，先从“想要的生活”里砍一刀——娱乐和服饰最容易立刻省下来。';
    } else if (save < income * 0.2) {
      advice.textContent = '本月存下 ' + money(save) + '，离 20% 的目标还差 ' + money(income * 0.2 - save) + '。试试把娱乐预算压到 ' + money(state.budgets['娱乐'] || 0) + ' 元以内，下个月就能够到。';
    } else {
      advice.textContent = '做得不错：本月存下 ' + money(save) + '，储蓄率 ' + Math.round(save / income * 100) + '%，达到了 20% 的目标。多的部分可以先放进应急金，再考虑定投。';
    }
  }

  /* ---------- 月度报表 ---------- */
  function renderReport() {
    var m = reportMonth;
    var s = sumTx(state.transactions.filter(function (t) { return monthOf(t.date) === m; }));
    $('repIncome').textContent = money(s.income);
    $('repExpense').textContent = money(s.expense);
    $('repBalance').textContent = money(s.balance);
    $('repBalance').classList.toggle('over', s.balance < 0);
    var exps = state.transactions.filter(function (t) { return t.type === 'expense' && monthOf(t.date) === m; });
    if (exps.length) {
      var big = exps.reduce(function (a, b) { return b.amount > a.amount ? b : a; });
      $('repBiggest').textContent = money(big.amount) + '（' + big.category + '）';
    } else {
      $('repBiggest').textContent = '—';
    }
    var cats = {};
    state.transactions.filter(function (t) { return monthOf(t.date) === m; }).forEach(function (t) {
      cats[t.category] = cats[t.category] || { income: 0, expense: 0 };
      cats[t.category][t.type] += t.amount;
    });
    var body = $('reportBody');
    body.innerHTML = '';
    Object.keys(cats).sort(function (a, b) {
      return (cats[b].expense - cats[b].income) - (cats[a].expense - cats[a].income);
    }).forEach(function (c) {
      var tr = document.createElement('tr');
      tr.innerHTML = '<td>' + esc(c) + '</td><td class="num">' + money(cats[c].income) + '</td>' +
        '<td class="num">' + money(cats[c].expense) + '</td><td class="num">' + money(cats[c].income - cats[c].expense) + '</td>';
      body.appendChild(tr);
    });
    if (!Object.keys(cats).length) {
      body.innerHTML = '<tr><td colspan="4">这个月还没有记录。</td></tr>';
    }
    $('reportMonth').value = m;
  }

  /* ---------- 数据管理 ---------- */
  function renderStorageNote() {
    var raw = '';
    try { raw = localStorage.getItem(STORE_KEY) || ''; } catch (e) { raw = ''; }
    $('storageNote').textContent = '当前共 ' + state.transactions.length + ' 笔记录，本地占用约 ' +
      (new Blob([raw]).size / 1024).toFixed(1) + ' KB。';
  }
  function download(name, content, type) {
    var blob = new Blob([content], { type: type });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
  }

  function renderAll() {
    renderOverview();
    renderTxList();
    renderBudgets();
    renderRule();
    renderReport();
    renderStorageNote();
  }

  /* ---------- 事件 ---------- */
  function init() {
    fillCategorySelects();
    $('txType').addEventListener('change', fillCategorySelects);
    $('monthInput').addEventListener('change', function () {
      if (this.value) { currentMonth = this.value; renderAll(); }
    });
    $('prevMonth').addEventListener('click', function () { currentMonth = shiftMonth(currentMonth, -1); renderAll(); });
    $('nextMonth').addEventListener('click', function () { currentMonth = shiftMonth(currentMonth, 1); renderAll(); });
    $('filterCategory').addEventListener('change', renderTxList);
    $('reportMonth').addEventListener('change', function () {
      if (this.value) { reportMonth = this.value; renderReport(); }
    });
    $('printBtn').addEventListener('click', function () { window.print(); });

    $('txForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var msg = $('formMsg');
      var type = $('txType').value;
      var category = $('txCategory').value;
      var amount = parseFloat($('txAmount').value);
      var date = $('txDate').value;
      var note = $('txNote').value.trim();
      if (!date) { msg.textContent = '请选一个日期。'; msg.classList.add('error'); return; }
      if (isNaN(amount) || amount <= 0) { msg.textContent = '金额要大于 0，例如 128.50。'; msg.classList.add('error'); return; }
      if (amount > 10000000) { msg.textContent = '金额太大了，单笔上限 1000 万。'; msg.classList.add('error'); return; }
      var maxId = state.transactions.reduce(function (m, t) { return Math.max(m, t.id); }, 0);
      state.transactions.push({ id: maxId + 1, date: date, type: type, category: category, amount: Math.round(amount * 100) / 100, note: note });
      if (monthOf(date) !== currentMonth) currentMonth = monthOf(date);
      save();
      renderAll();
      msg.classList.remove('error');
      msg.textContent = '记好了：' + (type === 'income' ? '收入' : '支出') + ' ' + category + ' ' + money(amount) + '。';
      $('txForm').reset();
      $('txType').value = type;
      fillCategorySelects();
      $('txCategory').value = category;
      $('txDate').value = '2026-11-28';
    });

    $('exportJson').addEventListener('click', function () {
      download('小家账本-备份-' + currentMonth + '.json', JSON.stringify(state, null, 2), 'application/json');
      $('dataMsg').textContent = '备份已下载，妥善保存这个 JSON 文件。';
    });
    $('exportCsv').addEventListener('click', function () {
      var rows = [['日期', '类型', '分类', '金额（元）', '备注']];
      state.transactions.slice().sort(function (a, b) { return a.date.localeCompare(b.date); }).forEach(function (t) {
        rows.push([t.date, t.type === 'income' ? '收入' : '支出', t.category, t.amount.toFixed(2), (t.note || '').replace(/"/g, '""')]);
      });
      var csv = '\uFEFF' + rows.map(function (r) {
        return r.map(function (c) { return '"' + String(c) + '"'; }).join(',');
      }).join('\r\n');
      download('小家账本-流水-' + currentMonth + '.csv', csv, 'text/csv');
      $('dataMsg').textContent = 'CSV 已下载，共 ' + state.transactions.length + ' 笔，可用 Excel / WPS 打开。';
    });
    $('importFile').addEventListener('change', function () {
      var file = this.files && this.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var data = JSON.parse(String(reader.result));
          if (!data || !Array.isArray(data.transactions) || typeof data.budgets !== 'object') throw new Error('格式不对');
          state = data;
          save();
          renderAll();
          $('dataMsg').textContent = '导入成功，共 ' + state.transactions.length + ' 笔记录。';
        } catch (e) {
          $('dataMsg').textContent = '导入失败：这不是小家账本的备份文件。';
        }
      };
      reader.readAsText(file);
      this.value = '';
    });
    $('loadSample').addEventListener('click', function () {
      if (!window.confirm('这会用示例数据替换当前全部记录，确定吗？')) return;
      state = sampleData();
      currentMonth = '2026-11';
      save();
      renderAll();
      $('dataMsg').textContent = '已恢复示例数据（2026 年 6–11 月的虚构家庭账）。';
    });
    $('clearAll').addEventListener('click', function () {
      if (!window.confirm('确定清空全部记录和预算吗？请先导出备份，这个操作无法恢复。')) return;
      state = { transactions: [], budgets: {} };
      EXPENSE_CATS.forEach(function (c) { state.budgets[c] = 0; });
      save();
      renderAll();
      $('dataMsg').textContent = '已清空。现在是一本空账本。';
    });

    window.addEventListener('resize', function () { drawPie(); drawBars(); });
    // 首次打开即把示例数据写进 localStorage, 之后刷新、关掉重开都在,
    // 存储占用也如实显示; 已有数据时 save() 只是原样写回。
    save();
    renderAll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
