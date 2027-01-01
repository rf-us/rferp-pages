(() => {
  const player = document.getElementById('player');
  const $ = selector => player.querySelector(selector);
  const t = (zh, en) => document.documentElement.lang === 'en' ? en : zh;
  const icon = name => '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  const price = 299, quantity = 200, available = 90, inHouse = 160;
  const shortage = quantity - available;
  const external = quantity - inHouse;
  const total = price * quantity;
  const fmt = new Intl.NumberFormat('en-US');
  const money = n => '¥' + fmt.format(n);
  const tween = (from, to, unit = 1) =>
    `<span data-from="${from}" data-to="${to}" data-unit="${unit}">${fmt.format(to)}</span>`;

  // Each scene has a persistent input, an animated operation, and a result used by the next scene.
  function scenes() {
    const shells = t('塑料外壳', 'Housings');
    return [
      {
        links: 'sales', icon: 'doc', label: t('销售接单', 'Sales'),
        title: t('报价确认，直接转订单', 'From quote to order'),
        copy: t('恒达家电订购 200 台空气炸锅。客户确认报价后，产品、数量和单价一起带入订单。缺料时也能先接单，再安排备料。',
                'Hengda confirms a quote for 200 air fryers. The order keeps the quoted price and quantity, even if you still need to buy parts.'),
        status: t('订单已确认', 'Confirmed'),
        heading: t('销售订单', 'Sales order'),
        ref: 'QT-1019 → SO-1031',
        visual: `<div class="quote">
          <div class="product-icon"><svg viewBox="0 0 64 64" aria-hidden="true">
            <rect x="12" y="5" width="40" height="52" rx="12" fill="#daf7ef"/>
            <path d="M12 26h40M12 33h40M18 58v2m28-2v2M22 16h4m12 0h4"/>
            <circle cx="32" cy="16" r="3"/><rect x="29" y="32" width="6" height="17" rx="3" fill="white"/>
          </svg></div>
          <div><b>${t('AF-200 空气炸锅', 'AF-200 Air fryer')}</b><small>${t('恒达家电', 'Hengda Appliances')}</small></div>
          <div class="cost"><b>${money(price)}</b><small>× ${quantity}</small></div>
        </div>`,
        result: t('订单金额', 'Order total'), output: '¥' + tween(0, total),
        note: t('订单 200 台', '200 units ordered'),
      },
      {
        links: 'bom', icon: 'layers', label: t('物料核算', 'Materials'),
        title: t('按物料清单，算出缺口', 'Find the shortfall'),
        copy: t('每台需要 1 个塑料外壳。按物料清单（BOM）算出总需求，减掉可用库存和在途数量，采购就知道还要买多少。',
                'The bill of materials calls for one housing per unit. Subtract available stock and incoming orders to see how many to buy.'),
        status: t('待补料', 'Shortage'), heading: shells, ref: 'M003 × ' + quantity,
        visual: `<div class="planning">
          <div class="measure"><span>${t('订单需求', 'Required')}</span><b>${quantity}</b></div>
          <div class="stack"><i style="width:${available / quantity * 100}%"></i><i></i></div>
          <div class="legend"><span>${t('可用', 'In stock')} <b>${available}</b></span>
          <span>${t('在途', 'Inbound')} <b>0</b></span><span>${t('缺口', 'Short')} <b>${shortage}</b></span></div>
        </div>`,
        result: t('建议采购', 'To purchase'), output: shortage + t(' 个', ' pcs'),
        note: t('采购 110 个', 'Buy 110 parts'),
      },
      {
        links: 'purchase catalog', icon: 'box', label: t('采购入库', 'Receiving'),
        title: t('收货入库，补齐外壳', 'Receive the missing parts'),
        copy: t('向供应商订购 110 个外壳。仓管确认收货后，库存从 90 增至 200，入库批次和货位也一起记下，生产可以领料了。',
                'Receive 110 housings from the supplier. Stock rises from 90 to 200, with the lot number and storage bin recorded for production.'),
        status: t('物料已齐', 'Ready'), heading: shells + ' + ' + shortage, ref: 'PO-1031 · A-03',
        visual: `<div class="receiving">
          <div class="shelf" aria-hidden="true">${Array.from({ length: quantity / 10 }, (_, i) =>
            '<i' + (i < available / 10 ? '' : ' class="incoming" style="--slot:' + (i - available / 10) + '"') + '>' + icon('box') + '</i>'
          ).join('')}</div>
          <small>${t('每格 10 个', '10 per slot')} · 90 + 110</small>
        </div>`,
        result: t('可用库存', 'In stock'), output: tween(available, quantity, 10) + t(' 个', ' pcs'),
        note: t('入库批次 RK-0058', 'Lot RK-0058'),
      },
      {
        links: 'batch outsourcing', icon: 'factory', label: t('生产与委外', 'Production'),
        title: t('厂内做 160 台，委外 40 台', 'Split the production run'),
        copy: t('厂内按批次领料、完工。其余 40 台开委外单，记录发料和加工费。两批成品分别入库，合计刚好够交货。',
                'Issue parts for 160 units in-house and send 40 sets to a contractor. Record processing fees and receive both batches into finished stock.'),
        status: t('生产完工', 'Complete'), heading: t('成品入库', 'Finished goods'), ref: 'AF-200 × ' + quantity,
        visual: `<div class="production">
          <div class="ring">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle class="track" cx="50" cy="50" r="42"/>
              <circle class="own" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="79 100"/>
              <circle class="partner" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="19 100" stroke-dashoffset="-80"/>
            </svg>
            <b>${tween(0,100)}%</b>
          </div>
          <div class="split">
            <div><span>${t('厂内生产', 'In-house')}</span><b>${inHouse}</b><small>B-2081</small></div>
            <div><span>${t('委外加工', 'Outsourced')}</span><b>${external}</b><small>OW-0031</small></div>
          </div>
        </div>`,
        result: t('成品合计', 'Total output'), output: tween(0, quantity) + t(' 台', ' units'),
        note: t('待发货 200 台', '200 ready to ship'),
      },
      {
        links: 'stock trace', icon: 'truck', label: t('发货追溯', 'Shipping'),
        title: t('按批发货，追到原料', 'Trace the shipment'),
        copy: t('两批成品合并发货，确认出库就扣减库存。客户问起其中 160 台的用料，可从出库单查到生产批次，再追到外壳的入库批次。',
                'Ship both batches together. To check parts for the 160 in-house units, trace the dispatch note to the production batch and its incoming lots.'),
        status: t('已出库', 'Shipped'), heading: t('批次追溯', 'Batch trace'), ref: 'CK-1044',
        visual: `<div class="trace">
          ${[['box', t('外壳入库', 'Parts'), 'RK-0058'], ['factory', t('生产批次', 'Production'), 'B-2081'], ['truck', t('销售出库', 'Dispatch'), 'CK-1044']]
            .map(([symbol,label,num]) => '<div>' + icon(symbol) + '<span>' + label + '</span><small>' + num + '</small></div>').join('')}
        </div>`,
        result: t('本次发货', 'Dispatched'), output: quantity + t(' 台', ' units'),
        note: t('应收', 'Due') + ' ' + money(total),
      },
      {
        links: 'finance', icon: 'money', label: t('收款核销', 'Payment'),
        title: t('货款到账，核销应收', 'Match the payment'),
        copy: t('发货后，应收金额跟着出库单生成。恒达家电付清 59,800 元，财务按单核销。这笔订单从最开始的报价到最后的回款，都能对得上。',
                'Dispatch creates the receivable. Finance matches the full payment from Hengda to the shipment, closing the order at the quoted price.'),
        status: t('已结清', 'Settled'), heading: t('恒达家电', 'Hengda Appliances'), ref: 'CK-1044',
        visual: `<div class="settlement">
          <div><span>${t('应收金额', 'Invoiced')}</span><b>${money(total)}</b></div>
          <div><span>${t('本次收款', 'Received')}</span><b>¥${tween(0, total)}</b></div>
          <strong>${t('已核销', 'PAID')}</strong>
        </div>`,
        result: t('剩余应收', 'Balance'), output: '¥' + tween(total, 0),
        note: t('SO-1031 已完成', 'SO-1031 complete'),
      },
    ];
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 7200;
  const transitionEnd = 3500;
  let steps = scenes();
  let index = 0;
  let elapsed = 0;
  let mode = 'paused';
  let visible = false;
  let previousTime;
  let animation;
  let counters;
  let effects;
  let fill;
  let lastFrame;
  let outgoing;

  // The chart, shelf and receipt amounts use the same clock as the CSS animations.
  function draw() {
    const frame = Math.min(transitionEnd, elapsed);
    if (frame !== lastFrame) {
      const fraction = Math.min(1, Math.max(0, (frame - 850) / 1900));
      for (const el of counters) {
        const from = Number(el.dataset.from);
        const change = Number(el.dataset.to) - from;
        // Each cell on the shelf represents exactly ten housings.
        const quantum = Number(el.dataset.unit);
        const value = from + Math.round(change * fraction / quantum) * quantum;
        const formatted = fmt.format(value);
        if (el.textContent !== formatted) el.textContent = formatted;
      }
      for (const effect of effects) effect.currentTime = frame;
      if (outgoing && frame >= 460) {
        outgoing.remove();
        outgoing = null;
      }
      lastFrame = frame;
    }
    fill.style.transform = 'scaleX(' + (motion.matches ? 1 : elapsed / duration) + ')';
  }

  function render(carry = false) {
    outgoing?.remove();
    outgoing = null;
    let source;
    if (carry && !motion.matches) {
      // Keep the old document in view while its result moves into the next header.
      source = $('.result small span').getBoundingClientRect();
      outgoing = $('.frame').cloneNode(true);
      outgoing.classList.add('outgoing');
      outgoing.setAttribute('aria-hidden', 'true');
      $('.console').append(outgoing);
    }
    const scene = steps[index];
    [...$('.steps').children].forEach((btn, i) => {
      btn.classList.toggle('done', i < index);
      if (i === index) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    });
    fill = $('.steps [aria-current] .fill');
    $('.counter').textContent = '0' + (index + 1) + ' / 0' + steps.length;
    $('.narrative h3').textContent = scene.title;
    $('.narrative p').textContent = scene.copy;

    // The preceding result becomes the input at the top of the next document.
    const input = index ? steps[index - 1].note : t('报价 QT-1019', 'Quote QT-1019');
    $('.state').innerHTML = `<span class="input">${input}</span><span class="complete">${scene.status}</span>`;
    $('.frame').innerHTML = `
      <div class="record"><b>${scene.heading}</b><small>${scene.ref}</small></div>
      ${scene.visual}
      <div class="result"><span>${scene.result}</span><b>${scene.output}</b>
        <small>${icon(index === steps.length - 1 ? 'check' : 'arrow')}<span>${scene.note}</span></small>
      </div>`;
    $('#previous').disabled = index === 0;
    $('#next').disabled = index === steps.length - 1;
    counters = $('.frame').querySelectorAll('[data-from]');
    effects = $('.console').getAnimations({ subtree: true });
    if (source) {
      const chip = $('.input');
      const target = chip.getBoundingClientRect();
      const x = source.right - target.right;
      const y = source.top - target.top;
      effects.push(chip.animate([
        { translate: x + 'px ' + y + 'px' },
        { translate: '0 0' },
      ], { duration: 620, easing: 'cubic-bezier(.4,0,.15,1)' }));
    }
    effects.forEach(effect => effect.pause());
    lastFrame = undefined;
    draw();
  }

  function tick(now) {
    const end = mode === 'step' ? transitionEnd : duration;
    elapsed = Math.min(end, elapsed + (now - (previousTime ?? now)));
    previousTime = now;
    draw();
    if (elapsed < end) {
      animation = requestAnimationFrame(tick);
    } else if (mode === 'play' && index < steps.length - 1) {
      choose(index + 1, true);
    } else {
      mode = 'paused';
      sync();
    }
  }

  function sync() {
    cancelAnimationFrame(animation);
    previousTime = undefined;
    const finished = elapsed === duration && index === steps.length - 1;
    const playing = mode !== 'paused';
    $('#play span').textContent = finished ? t('重播', 'Replay') : playing ? t('暂停', 'Pause') : t('播放', 'Play');
    $('#play use').setAttribute('href', playing ? '#i-pause' : finished ? '#i-replay' : '#i-play');
    if (visible && !document.hidden && playing) animation = requestAnimationFrame(tick);
  }

  function choose(next, continuous) {
    const carry = next === index + 1 && elapsed >= transitionEnd;
    index = next;
    elapsed = motion.matches ? transitionEnd : 0;
    mode = continuous ? 'play' : motion.matches ? 'paused' : 'step';
    render(carry);
    sync();
  }

  function buildButtons() {
    $('.steps').replaceChildren(...steps.map((step, i) => {
      const btn = document.createElement('button');
      btn.dataset.links = step.links;
      btn.innerHTML = icon(step.icon) + '<span>' + step.label + '</span><i class="fill"></i>';
      btn.onclick = () => choose(i, false);
      btn.addEventListener('select-scene', () => choose(i, !motion.matches));
      return btn;
    }));
  }
  $('#previous').onclick = () => choose(index - 1, false);
  $('#next').onclick = () => choose(index + 1, false);
  $('#restart').onclick = () => choose(0, true);
  $('#play').onclick = () => {
    if (elapsed === duration) return choose(0, true);
    mode = mode === 'paused' ? 'play' : 'paused';
    sync();
  };
  window.addEventListener('rferp:langchange', () => {
    steps = scenes();
    buildButtons();
    render();
    sync();
  });
  motion.addEventListener('change', () => choose(index, false));
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .3;
    sync();
  }, { threshold: .3 }).observe(player);
  buildButtons();
  choose(0, !motion.matches);
})();
