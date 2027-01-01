/* 版本徽标自动跟随 GitHub 最新 release；离线或被拦时保留页面内置版本。
   同时解析资产直链：下载按钮指向 .exe/.zip 文件本身，点击即下载、不跳转 Releases 页。 */
(async () => {
  const els = [...document.querySelectorAll('[data-app-version]')];
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 4500);
    const res = await fetch('https://api.github.com/repos/rf-us/RFERP/releases/latest', {
      signal: ctl.signal,
      headers: { Accept: 'application/vnd.github+json' },
    });
    clearTimeout(timer);
    if (!res.ok) return;
    const data = await res.json();
    const tag = String(data.tag_name || '').trim();
    const label = tag ? (tag.startsWith('v') ? tag : 'v' + tag) : '';
    if (label) {
      els.forEach((el) => {
        el.textContent = label;
      });
    }
    const assets = Array.isArray(data.assets) ? data.assets : [];
    const find = (ext) => assets.find((a) => String(a.name || '').toLowerCase().endsWith(ext));
    const exe = find('.exe');
    const zip = find('.zip');
    document.querySelectorAll('[data-dl="exe"]').forEach((a) => {
      if (exe) a.href = exe.browser_download_url;
    });
    document.querySelectorAll('[data-dl="zip"]').forEach((a) => {
      if (zip) a.href = zip.browser_download_url;
    });
    document.querySelectorAll('[data-dl-size]').forEach((el) => {
      const asset = el.dataset.dlSize === 'exe' ? exe : zip;
      const mb = asset ? Math.round(asset.size / 1024 / 1024) : 0;
      if (mb > 0) el.textContent = String(mb);
    });
  } catch {
    /* 无网络：保持内置版本号与 Releases 页兜底链接，不影响浏览 */
  }
})();

/* ---------------- 版本发布屏：站内更新列表（数据取自公共仓库 Releases 接口，不跳 GitHub 页面） ---------------- */
(() => {
  const rail = document.getElementById('rlRail');
  const main = document.getElementById('rlMain');
  if (!rail || !main) return;
  const esc = (s) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fmtDate = (iso) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  const fmtMB = (b) => (b / 1048576).toFixed(1) + ' MB';
  /* 发布说明按语言分节渲染：== 中文 == / == English == 只出当前语言 */
  let relLang = document.documentElement.lang === 'en' ? 'en' : 'zh';
  let currentTag = null;
  const RL = {
    zh: {
      latest: '最新',
      released: '发布于',
      attach: (n) => '附件 · ' + n + ' 个 · 点击即下载，不跳转页面',
      downloads: '次下载',
      download: '下载',
      kindInstaller: '安装包',
      kindPortable: '便携版',
      downloadInstaller: '下载安装包',
      fallbackHead: '获取最新版本',
      fallbackMsg: '暂时无法加载更新记录。可通过下方链接获取最新版本，稍后再试。',
      instPkg: 'Setup-RFERP（安装包）',
      zipPkg: 'RFERP（便携版 .zip）',
    },
    en: {
      latest: 'Latest',
      released: 'Released',
      attach: (n) => 'Attachments · ' + n + ' · click to download, no redirects',
      downloads: ' downloads',
      download: 'Download',
      kindInstaller: 'Installer',
      kindPortable: 'Portable',
      downloadInstaller: 'Download installer',
      fallbackHead: 'Get the latest release',
      fallbackMsg: 'Release history is temporarily unavailable. Use the links below for the latest release or try again later.',
      instPkg: 'Setup-RFERP (installer)',
      zipPkg: 'RFERP (portable .zip)',
    },
  };
  function pickSection(src) {
    const text = String(src || '').replace(/<!--[\s\S]*?-->/g, '');
    const re = /^[ \t]*==[ \t]*([^=\n]+?)[ \t]*==[ \t]*$/gm;
    const marks = [];
    let m;
    while ((m = re.exec(text))) marks.push({ name: m[1].trim(), start: m.index, body: re.lastIndex });
    if (!marks.length) return text;
    const want = relLang === 'en' ? ['english', 'en'] : ['中文', '简体中文', 'zh'];
    const sec = marks.find((k) => want.indexOf(k.name.toLowerCase()) !== -1) || marks[0];
    const i = marks.indexOf(sec);
    const end = i + 1 < marks.length ? marks[i + 1].start : text.length;
    return text.slice(sec.body, end);
  }

  /* 行内标记：**粗体**、`代码`、[文本](链接)、裸链接自动成链（先转义再替换，href 不会被二次处理） */
  const inline = (s) =>
    s
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code class="rl-code">$1</code>')
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')
      .replace(/(^|[\s（(])((?:https?:\/\/)[^\s<]+[^\s<）。)>,；;，])/g, '$1<a href="$2" target="_blank" rel="noreferrer">$2</a>');

  /* 发布说明混排：上半是"轻标记"纯文本（== 语言头 ==、一、二、小节、- 列表缩进续行），
     下半（更新日志段）是常规 Markdown（### 标题、**粗体**、链接），两套都接住 */
  function renderBody(src) {
    const text = String(src || '')
      .replace(/<!--[\s\S]*?-->/g, '')
      /* 剥离 GitHub 自动生成的 PR 署名尾巴（by @xxx in pull 链接）——对外不放 PR 相关内容 */
      .replace(/[ \t]+by @[\w.-]+ in \S+/g, '');
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    let inList = false;
    let skipContrib = false;
    const closeList = () => {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
    };
    for (const raw of lines) {
      const line = raw.replace(/\s+$/, '');
      const langM = line.match(/^\s*==\s*(.+?)\s*==\s*$/);
      if (langM) {
        closeList();
        skipContrib = false;
        out.push('<p class="rl-lang">' + esc(langM[1]) + '</p>');
        continue;
      }
      const sec = line.match(/^\s*([一二三四五六七八九十]+)、\s*(.*)$/);
      if (sec) {
        closeList();
        skipContrib = false;
        out.push('<p class="rl-sec">' + esc(sec[1]) + '、' + esc(sec[2]) + '</p>');
        continue;
      }
      const mdh = line.match(/^\s*(#{1,6})\s+(.*)$/);
      if (mdh) {
        closeList();
        /* GitHub 自动生成的 New Contributors 段属于 PR 相关内容，整段跳过 */
        skipContrib = /new\s+contributors/i.test(mdh[2]);
        if (skipContrib) continue;
        out.push('<p class="rl-mdh rl-mdh' + Math.min(mdh[1].length, 3) + '">' + inline(esc(mdh[2])) + '</p>');
        continue;
      }
      if (skipContrib) {
        closeList();
        continue;
      }
      const li = line.match(/^\s*[-*]\s+(.*)$/);
      if (li) {
        if (!inList) {
          out.push('<ul>');
          inList = true;
        }
        out.push('<li>' + inline(esc(li[1])) + '</li>');
        continue;
      }
      if (inList && /^\s{2,}\S/.test(raw)) {
        out[out.length - 1] = out[out.length - 1].replace(/<\/li>$/, esc(line.trim()) + '</li>');
        continue;
      }
      if (/^\s*[-=]{3,}\s*$/.test(line)) {
        closeList();
        out.push('<hr class="rl-hr" />');
        continue;
      }
      if (!line.trim()) {
        closeList();
        continue;
      }
      closeList();
      out.push('<p>' + inline(esc(line)) + '</p>');
    }
    closeList();
    return out.join('');
  }

  function assetRow(a) {
    const isExe = /\.exe$/i.test(String(a.name));
    const kind = isExe ? RL[relLang].kindInstaller : RL[relLang].kindPortable;
    const btn = isExe ? RL[relLang].downloadInstaller : RL[relLang].download;
    return (
      '<div class="rl-asset">' +
      '<span class="rl-asset__kind">' + esc(kind) + '</span>' +
      '<span class="rl-asset__name">' + esc(a.name) + '</span>' +
      '<span class="rl-asset__meta">' + fmtMB(a.size) + ' · ' + (a.download_count || 0) + RL[relLang].downloads + '</span>' +
      '<a class="rl-dlbtn' + (isExe ? ' rl-dlbtn--primary' : '') + '" href="' + esc(a.browser_download_url) + '" download>' + esc(btn) + '</a>' +
      '</div>'
    );
  }

  function renderRelease(rel, isLatest) {
    currentTag = rel.tag_name;
    const assets = (rel.assets || []).filter((a) => !/releases\.json$/i.test(String(a.name)));
    main.innerHTML =
      '<div class="rl-scroll">' +
      '<div class="rl-relhead">' +
      '<h3>' + esc(rel.name || rel.tag_name) + '</h3>' +
      '<span class="rl-tagbadge">' + esc(rel.tag_name) + '</span>' +
      (isLatest ? '<span class="rl-newpill">' + RL[relLang].latest + '</span>' : '') +
      (rel.prerelease ? '<span class="rl-prepill">Pre-release</span>' : '') +
      '<span class="rl-reldate">' + RL[relLang].released + ' ' + fmtDate(rel.published_at) + '</span>' +
      '</div>' +
      '<div class="rl-body">' + renderBody(pickSection(rel.body)) + '</div>' +
      '<div class="rl-assets">' +
      '<div class="rl-assets__head">' + RL[relLang].attach(assets.length) + '</div>' +
      assets.map(assetRow).join('') +
      '</div>' +
      '</div>';
    [...rail.children].forEach((b) => b.classList.toggle('is-on', b.dataset.tag === rel.tag_name));
  }

  function renderRail(rels) {
    rail.innerHTML = rels
      .map((r, i) => {
        return (
          '<button type="button" data-tag="' + esc(r.tag_name) + '"' + (i === 0 ? ' class="is-on"' : '') + '>' +
          '<span class="rl-tag">' + esc(r.tag_name) + '</span>' +
          (i === 0 ? '<span class="rl-mini">' + RL[relLang].latest + '</span>' : '') +
          '<span class="rl-date">' + fmtDate(r.published_at) + '</span>' +
          '</button>'
        );
      })
      .join('');
  }

  rail.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tag]');
    if (!b) return;
    const rels = current;
    if (!rels) return;
    const rel = rels.find((r) => r.tag_name === b.dataset.tag);
    if (rel) renderRelease(rel, rels[0] === rel);
  });

  function renderFallback() {
    rail.innerHTML = '';
    main.innerHTML =
      '<div class="rl-scroll">' +
      '<div class="rl-state">' + esc(RL[relLang].fallbackMsg) + '</div>' +
      '<div class="rl-assets">' +
      '<div class="rl-assets__head">' + esc(RL[relLang].fallbackHead) + '</div>' +
      '<div class="rl-asset"><span class="rl-asset__name">' + esc(RL[relLang].instPkg) + '</span>' +
      '<a class="rl-dlbtn" data-dl="exe" href="https://github.com/rf-us/RFERP/releases/latest">' + RL[relLang].download + '</a></div>' +
      '<div class="rl-asset"><span class="rl-asset__name">' + esc(RL[relLang].zipPkg) + '</span>' +
      '<a class="rl-dlbtn" data-dl="zip" href="https://github.com/rf-us/RFERP/releases/latest">' + RL[relLang].download + '</a></div>' +
      '</div></div>';
    main.querySelectorAll('[data-dl]').forEach(link => {
      link.href = document.querySelector('#download .actions [data-dl="' + link.dataset.dl + '"]').href;
    });
  }

  const CACHE_KEY = 'rferp-releases-cache';
  let current = null;
  let shown = false;
  const apply = (rels) => {
    current = rels;
    renderRail(rels);
    renderRelease(rels[0], true);
  };
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (cached && Array.isArray(cached.rels) && cached.rels.length && Date.now() - cached.at < 3600000) {
      apply(cached.rels);
      shown = true;
    }
  } catch {
    /* 缓存坏了就当没有 */
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  fetch('https://api.github.com/repos/rf-us/RFERP/releases?per_page=15', {
    signal: controller.signal,
    headers: { Accept: 'application/vnd.github+json' },
  })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((rels) => {
      const list = Array.isArray(rels) ? rels.filter((r) => !r.draft) : [];
      if (!list.length) throw new Error('empty');
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), rels: list }));
      } catch {
        /* 存不下就算了 */
      }
      apply(list);
    })
    .catch(() => {
      if (!shown) renderFallback();
    })
    .finally(() => clearTimeout(timeout));
  /* 语言切换：换文案并按当前语言重渲染发布说明 */
  window.addEventListener('rferp:langchange', (e) => {
    relLang = e.detail === 'en' ? 'en' : 'zh';
    if (!current) {
      if (main.querySelector(".rl-assets")) renderFallback();
      return;
    }
    renderRail(current);
    const rel = current.find((r) => r.tag_name === currentTag) || current[0];
    renderRelease(rel, current[0] === rel);
  });
})();
