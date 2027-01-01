(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const text = (zh, en) => document.documentElement.lang === 'en' ? en : zh;

  // The first 160 units come from the factory. The last 40 arrive from the contractor.
  const progress = $('.output strong');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!motion.matches) {
    const start = performance.now();
    function finishBatch(now) {
      const fraction = motion.matches ? 1 : Math.min(1, Math.max(0, (now - start - 900) / 950));
      progress.textContent = Math.round(80 + 20 * fraction) + '%';
      if (fraction < 1) requestAnimationFrame(finishBatch);
    }
    requestAnimationFrame(finishBatch);
  }

  // Only leaves carry translations so links, icons and live version numbers survive a switch.
  const translations = all('[data-en], [data-label], [data-alt]').map(el => {
    const attr = el.hasAttribute('data-label') ? 'aria-label' : el.hasAttribute('data-alt') ? 'alt' : null;
    const zh = attr ? el.getAttribute(attr) : el.innerHTML;
    const en = el.dataset.en || el.dataset.label || el.dataset.alt;
    return () => {
      if (attr) el.setAttribute(attr, text(zh, en));
      else el.innerHTML = text(zh, en);
    };
  });
  function setLanguage(lang) {
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    document.title = text('RFERP · 仁风仓库管理系统', 'RFERP · Renfeng Warehouse Management System');
    translations.forEach(translate => translate());
    $('#lang span').textContent = text('EN', '中文');
    $('#lang').setAttribute('aria-label', text('Switch to English', '切换到中文'));
    renderRoles();
    window.dispatchEvent(new CustomEvent('rferp:langchange', { detail: lang }));
  }
  $('#lang').onclick = () => {
    const lang = text('en', 'zh');
    setLanguage(lang);
    try { localStorage.setItem('rferp-lang', lang); } catch { /* private browsing */ }
  };

  // Same simplified permission examples as the original seven-column matrix.
  const roles = [
    ['管理员', 'Admin', 'wwwwww', '可维护全部模块，查看所有价格。', 'Manage all modules and view all prices.'],
    ['老板', 'Owner', 'rrrrrr', '查看全部模块，无需参与日常录单。', 'Review every module with read-only access.'],
    ['销售', 'Sales', 'wxrxxx', '处理报价、订单与销售出库，可查看售价。', 'Manage quotes, orders and shipping. View sale prices.'],
    ['采购', 'Purchasing', 'xwrrxx', '维护供应商、采购单与委外单，可查看进价。', 'Manage suppliers, purchases and outsourcing. View purchase prices.'],
    ['仓管', 'Warehouse', 'xxwrxr', '管理零件与库存，价格信息隐藏。', 'Manage parts and inventory with prices hidden.'],
    ['生产', 'Production', 'xxrwxx', '维护物料清单与生产批次，成本和毛利隐藏。', 'Manage BOMs and batches with costs and margins hidden.'],
    ['财务', 'Finance', 'xxrrwx', '核销应收应付，可查看各类价格。', 'Reconcile payments and view all prices.'],
  ];
  let selectedRole = 4;
  function showRole(index) {
    selectedRole = index;
    const [, , access, zh, en] = roles[index];
    const groups = text(['销售', '采购', '零件库存', '生产批次', '财务', '系统'],
                        ['Sales', 'Purchases', 'Stock', 'Batches', 'Finance', 'System']);
    const levels = { w: text('可编辑', 'Edit'), r: text('只读', 'View'), x: text('不可见', 'Hidden') };
    all('.roles button').forEach((btn, i) => btn.setAttribute('aria-pressed', index === i));
    $('#role-note').textContent = text(zh, en);
    $('#permissions').innerHTML = groups.map((group, i) => {
      const state = access[i];
      const style = { w: 'write', r: 'read', x: 'hidden' }[state];
      return '<div><dt>' + group + '</dt><dd class="' + style + '">' + levels[state] + '</dd></div>';
    }).join('');
  }
  function renderRoles() {
    $('.roles').replaceChildren(...roles.map(([zh, en], i) => {
      const btn = document.createElement('button');
      btn.textContent = text(zh, en);
      btn.onclick = () => showRole(i);
      return btn;
    }));
    showRole(selectedRole);
  }

  const panels = all('.panel article');
  function selectPanel(id) {
    panels.forEach(panel => panel.hidden = panel.dataset.panel !== id);
    all('.panels a').forEach(a => {
      if (a.hash === '#' + id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
  const tabs = all('.tabs button');
  tabs.forEach(tab => {
    tab.onclick = () => tabs.forEach(other => {
      other.setAttribute('aria-pressed', other === tab);
      document.getElementById(other.dataset.pane).hidden = other !== tab;
    });
  });

  const menu = $('#menu');
  const nav = $('#nav');
  function toggleMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open);
  }
  menu.onclick = () => toggleMenu(!nav.classList.contains('open'));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (!event.target.closest('header')) toggleMenu(false);
  });

  // Old section URLs still address the corresponding scene or settings panel.
  function navigate(hash, initial = false) {
    const id = hash.slice(1);
    let target;
    if (panels.some(panel => panel.dataset.panel === id)) {
      selectPanel(id);
      target = $('#management');
    } else {
      const step = all('.steps button').find(btn => btn.dataset.links.split(' ').includes(id));
      if (!step) return false;
      step.dispatchEvent(new Event('select-scene'));
      const player = $('#player');
      // Keep the controls visible when the headline and player cannot fit together.
      const space = innerHeight - $('header').offsetHeight;
      const height = player.getBoundingClientRect().bottom - $('#tour').getBoundingClientRect().top;
      target = height <= space ? $('#tour') : player;
    }
    target.scrollIntoView({ behavior: initial ? 'instant' : 'auto' });
    return true;
  }
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggleMenu(false);
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const hash = link.hash;
    if (link.closest('.panels')) selectPanel(hash.slice(1));
    else if (!navigate(hash)) {
      if (link.closest('.caption')) $('[data-pane="scope"]').click();
      return;
    }
    event.preventDefault();
    if (link.classList.contains('skip')) $('#player').focus({ preventScroll: true });
    if (location.hash !== hash) history.pushState(null, '', hash);
  });
  window.addEventListener('hashchange', () => navigate(location.hash));

  const destinations = ['hero', 'tour', 'management', 'editions', 'contact'].map(id => document.getElementById(id));
  const links = all('#nav a');
  const download = $('#download');
  function highlight() {
    const line = Math.min(innerHeight * .4, 300);
    const bottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    let active = destinations.findLastIndex(section => section.getBoundingClientRect().top <= line);
    if (bottom) active = links.length - 1;
    else if (download.getBoundingClientRect().top <= line && active === 3) active = -1;
    links.forEach((link, i) => {
      if (active !== i) link.removeAttribute('aria-current');
      else if (!link.hasAttribute('aria-current')) link.setAttribute('aria-current', 'location');
    });
  }
  let lang = 'zh';
  try { if (localStorage.getItem('rferp-lang') === 'en') lang = 'en'; } catch { /* optional */ }
  setLanguage(lang);
  selectPanel('audit');
  window.addEventListener('scroll', highlight, { passive: true });
  window.addEventListener('resize', highlight);
  document.addEventListener('DOMContentLoaded', () => {
    navigate(location.hash, true);
    highlight();
  });
})();
