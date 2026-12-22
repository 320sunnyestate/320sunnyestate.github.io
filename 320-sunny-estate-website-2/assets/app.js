// 320 Sunny Estate, Website 2: menu, favourites, filters, gallery, mortgage calculator, request forms and page motion.
(function () {
  'use strict';
  // Search ignores accents and letter case: "javea" finds "Jávea".
  function fold(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'"); }
  var S = window.SUNNY || { lang: 'en', t: {}, numLocale: 'en-GB' };
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
  };
  var params = new URLSearchParams(location.search);

  function toast(msg) {
    var el = document.createElement('div');
    el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2200);
  }

  // Remember the chosen language for the root redirect.
  store.set('sunny-lang', S.lang);

  // ----- Mobile menu -----
  var menuBtn = $('.menu-btn'), nav = $('#main-nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.classList.toggle('menu-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); document.body.classList.remove('menu-open'); document.body.style.overflow = ''; menuBtn.focus(); }
    });
  }

  // ----- Favourites -----
  var favs = store.get('sunny-favs', []);
  function renderFavs() {
    $$('[data-fav]').forEach(function (b) {
      var on = favs.indexOf(b.getAttribute('data-fav')) > -1;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', on ? S.t.unfav : S.t.fav);
      var lbl = $('[data-fav-label]', b);
      if (lbl) lbl.textContent = on ? S.t.unfav : S.t.fav;
    });
    $$('[data-fav-count]').forEach(function (c) { c.textContent = favs.length; c.hidden = !favs.length; });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-fav]');
    if (!b) return;
    e.preventDefault();
    var id = b.getAttribute('data-fav'), i = favs.indexOf(id);
    if (i > -1) favs.splice(i, 1); else favs.push(id);
    store.set('sunny-favs', favs);
    renderFavs();
    if (typeof applyFilters === 'function') applyFilters(true);
  });
  renderFavs();

  // ----- Property filters -----
  var form = $('#filters'), results = $('#results'), applyFilters = null;
  if (form && results) {
    var countEl = $('#results-count'), empty = $('#empty'), moreBtn = $('#more'), tplEl = $('#card-tpl');
    var plural = new Intl.PluralRules(S.numLocale), money = new Intl.NumberFormat(S.numLocale, { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
    var fields = ['q', 'region', 'town', 'type', 'status', 'min', 'max', 'beds', 'sort'];
    var IDX = null, rows = [], PAGE = 24, shown = PAGE, picked = [];
    var escHtml = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
    fields.forEach(function (k) { var el = form.elements[k]; if (el && params.get(k)) el.value = params.get(k); });
    if (params.get('favs')) form.elements.favs.checked = true;

    var fill = function (r) {
      var tpl = tplEl.innerHTML, v = {
        slug: r.slug, img: r.img, alt: r.alt || '', status: r.status, statusLabel: IDX.statuses[r.status], loc: r.name + ' · ' + IDX.regions[r.region], title: r.title,
        from: r.from ? IDX.from : '', price: money.format(r.price), beds: r.beds ? r.beds + ' ' + IDX.bed : '', baths: r.baths ? r.baths + ' ' + IDX.bath : '', area: r.area ? r.area + ' m²' : '',
      };
      v.specs = [v.beds, v.baths, v.area].filter(Boolean).join(' · ');
      return tpl.replace(/\{\{(\w+)\}\}/g, function (m, k) { return escHtml(v[k] == null ? '' : v[k]); });
    };
    var paint = function () {
      results.innerHTML = picked.slice(0, shown).map(fill).join('');
      $$('[data-s]', results).forEach(function (li) { if (!li.textContent.trim()) li.remove(); });
      if (results.dataset.wide) $$('.card', results).forEach(function (c, i) { c.classList.toggle('wide', i % 5 < 2); });
      moreBtn.hidden = shown >= picked.length;
      renderFavs();
      if (window.bindCards) window.bindCards();
    };
    applyFilters = function (keep) {
      if (!IDX) return;
      var v = {};
      fields.forEach(function (k) { v[k] = (form.elements[k].value || '').trim(); });
      var onlyFavs = form.elements.favs.checked, q = fold(v.q);
      picked = rows.filter(function (r) {
        return (!q || r.text.indexOf(q) > -1) && (!v.region || r.region === v.region) && (!v.town || r.town === v.town) && (!v.type || r.type === v.type) && (!v.status || r.status === v.status)
          && (!v.min || r.price >= +v.min) && (!v.max || r.price <= +v.max) && (!v.beds || r.bedsMax >= +v.beds) && (!onlyFavs || favs.indexOf(r.slug) > -1);
      });
      picked.sort(function (a, b) {
        if (v.sort === 'low') return a.price - b.price;
        if (v.sort === 'high') return b.price - a.price;
        if (v.sort === 'new') return (a.status === 'new' ? 0 : 1) - (b.status === 'new' ? 0 : 1) || a.order - b.order;
        return b.featured - a.featured || a.order - b.order;
      });
      if (keep !== true) shown = PAGE;
      var tpl = S.t.results[plural.select(picked.length)] || S.t.results.other;
      countEl.textContent = tpl.replace(/^\d+/, picked.length.toLocaleString(S.numLocale));
      empty.hidden = picked.length > 0;
      $$('[data-region-pill]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-region-pill') === v.region ? 'true' : 'false'); });
      paint();
      var qs = new URLSearchParams();
      fields.forEach(function (k) { if (v[k]) qs.set(k, v[k]); });
      if (onlyFavs) qs.set('favs', '1');
      var s = qs.toString();
      history.replaceState(null, '', location.pathname + (s ? '?' + s : ''));
    };
    moreBtn.addEventListener('click', function () { shown += PAGE; paint(); });
    form.addEventListener('input', function () { applyFilters(); });
    form.addEventListener('change', function () { applyFilters(); });
    form.addEventListener('submit', function (e) { e.preventDefault(); applyFilters(); });
    form.addEventListener('reset', function () { setTimeout(function () { applyFilters(); }, 0); });
    fetch('index.json').then(function (r) { return r.json(); }).then(function (d) {
      IDX = d;
      rows = d.items.map(function (x, i) {
        var r = { slug: x[0], region: x[1], town: x[2], type: x[3], status: x[4], price: x[5], bedsMax: x[6], featured: x[7], title: x[8], name: x[9], beds: x[10], baths: x[11], area: x[12], img: x[13], from: x[14], alt: x[16], order: i };
        r.text = fold(r.title + ' ' + r.name + ' ' + r.town + ' ' + ((d.names && d.names[r.town]) || '') + ' ' + d.regions[r.region] + ' ' + d.types[r.type] + ' ' + d.statuses[r.status] + ' ' + x[15].map(function (n) { return d.feats[n]; }).join(' '));
        return r;
      });
      applyFilters(true);
    }).catch(function () { moreBtn.hidden = true; });
  }

  // ----- Gallery and lightbox -----
  var gdata = $('#gallery-data'), lb = $('#lightbox');
  if (gdata && lb) {
    var imgs = JSON.parse(gdata.innerHTML), idx = 0, lbImg = $('img', lb), lbI = $('[data-lb-i]', lb), opener = null;
    var show = function (i) { idx = (i + imgs.length) % imgs.length; lbImg.src = imgs[idx]; lbI.textContent = idx + 1; };
    var open = function (i, from) { opener = from; show(i); lb.hidden = false; document.body.style.overflow = 'hidden'; $('.lb-close', lb).focus(); };
    var close = function () { lb.hidden = true; document.body.style.overflow = ''; if (opener) opener.focus(); };
    $$('[data-open]').forEach(function (b) { b.addEventListener('click', function () { open(+b.getAttribute('data-open'), b); }); });
    $('.lb-close', lb).addEventListener('click', close);
    $('.lb-prev', lb).addEventListener('click', function () { show(idx - 1); });
    $('.lb-next', lb).addEventListener('click', function () { show(idx + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
    var x0 = null;
    lb.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  // ----- Mortgage calculator -----
  var mc = $('#mortgage');
  if (mc) {
    var out = $('#mc-out'), fmt = new Intl.NumberFormat(S.numLocale, { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
    var calc = function () {
      var price = +$('#mc-price').value || 0, down = +$('#mc-down').value || 0, rate = (+$('#mc-rate').value || 0) / 100 / 12, n = (+$('#mc-years').value || 0) * 12;
      var loan = price * (1 - down / 100);
      if (loan <= 0 || n <= 0) { out.textContent = fmt.format(0); return; }
      var m = rate ? loan * rate / (1 - Math.pow(1 + rate, -n)) : loan / n;
      out.textContent = fmt.format(Math.round(m));
    };
    mc.addEventListener('input', calc);
    mc.addEventListener('submit', function (e) { e.preventDefault(); });
    calc();
  }

  // ----- Share -----
  $$('[data-share]').forEach(function (b) {
    b.addEventListener('click', function () {
      var url = location.href.split('#')[0];
      if (navigator.share) { navigator.share({ title: document.title, url: url }).catch(function () {}); return; }
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { toast(S.t.copied); }, function () { prompt('', url); });
    });
  });

  // ----- Request forms -----
  $$('.request-form').forEach(function (f) {
    var typeSel = f.elements.request_type;
    var toggleFields = function () {
      var t = typeSel.value;
      $$('[data-show-for]', f).forEach(function (el) { el.hidden = el.getAttribute('data-show-for').split(' ').indexOf(t) === -1; });
    };
    if (params.get('type') && $('option[value="' + params.get('type') + '"]', typeSel)) typeSel.value = params.get('type');
    if (params.get('ref') && f.elements.property && !f.elements.property.value) f.elements.property.value = params.get('ref');
    typeSel.addEventListener('change', toggleFields);
    toggleFields();
    var date = f.elements.preferred_date;
    if (date) date.min = new Date().toISOString().slice(0, 10);
    f.elements.page_url.value = location.href;

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = $('.form-status', f), btn = $('button[type="submit"]', f);
      var bad = null;
      $$('[required]', f).forEach(function (el) {
        var invalid = el.type === 'checkbox' ? !el.checked : !el.value.trim();
        if (el.type === 'email' && el.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(el.value)) invalid = true;
        el.classList.toggle('is-invalid', invalid);
        if (invalid && !bad) bad = el;
      });
      if (bad) { status.className = 'form-status err'; status.textContent = S.t.required + ': ' + (bad.closest('.field, .consent').querySelector('label, span') || {}).textContent; bad.focus(); return; }
      btn.disabled = true; btn.firstChild.textContent = S.t.sending + ' ';
      status.className = 'form-status'; status.textContent = '';
      // Sent to the business email by Web3Forms (web3forms.com). If that fails, the visitor gets
      // WhatsApp and email buttons with the request filled in. (FormSubmit was dropped: it said "sent"
      // on 22 Dec 2026 without delivering.)
      var post = function (url, body) {
        return fetch(url, { method: 'POST', headers: { Accept: 'application/json' }, body: body })
          .then(function (r) { return r.json().then(function (d) { if (!r.ok || String(d.success) !== 'true') throw new Error(d.message || r.status); }); });
      };
      var spam = f.elements._honey && f.elements._honey.value;
      var w3 = new FormData();
      new FormData(f).forEach(function (v, k) { if (k.charAt(0) !== '_' && k !== 'redirect' && k !== 'access_key') w3.append(k, v); });
      w3.append('access_key', S.t.w3);
      // A different subject for every request, so Gmail shows each one as a new email instead of
      // stacking them into one conversation.
      var pick = function (n) { var el = f.elements[n]; if (!el) return ''; if (el.tagName === 'SELECT') return el.options[el.selectedIndex].text;
        var on = $$('input[name="' + n + '"]:checked', f)[0]; return on ? on.parentNode.textContent.trim() : (el.value || '').trim(); };
      var when = new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      w3.append('subject', ['New request', pick('name'), pick('request_type'), pick('contact_by') && 'reply by ' + pick('contact_by'), when]
        .filter(Boolean).join(' · ') + ' (320 Sunny Estate)');
      w3.append('from_name', '320 Sunny Estate website');
      // The request as plain text, for the WhatsApp and email buttons.
      var requestText = function () {
        var lines = [];
        $$('input, select, textarea', f).forEach(function (el) {
          if (!el.name || el.name.charAt(0) === '_' || el.type === 'hidden' || el.type === 'checkbox' || !el.value.trim()) return;
          if (el.closest('[hidden]') || (el.type === 'radio' && !el.checked)) return;
          var fld = el.closest('.field'), lab = fld && fld.querySelector(el.type === 'radio' ? 'legend' : 'label, span');
          var val = el.tagName === 'SELECT' ? el.options[el.selectedIndex].text : el.type === 'radio' ? el.parentNode.textContent.trim() : el.value.trim();
          lines.push((lab ? lab.textContent.replace('*', '').trim() : el.name) + ': ' + val);
        });
        lines.push(location.href);
        return lines.join('\n');
      };
      var showButtons = function (list) {
        var text = requestText(), box = $('.form-backup', f);
        if (!box) { box = document.createElement('p'); box.className = 'form-backup'; status.parentNode.insertBefore(box, status.nextSibling); }
        box.innerHTML = '';
        list.forEach(function (x) {
          var a = document.createElement('a'); a.target = '_blank'; a.rel = 'noopener'; a.className = x[2] || 'btn ghost';
          a.href = x[0] === 'wa' ? 'https://wa.me/' + S.t.wa + '?text=' + encodeURIComponent(text)
            : 'mailto:' + S.t.mail + '?subject=' + encodeURIComponent(document.title) + '&body=' + encodeURIComponent(text);
          a.textContent = x[1]; box.appendChild(a);
        });
      };
      (spam ? Promise.resolve() : post('https://api.web3forms.com/submit', w3))
        .then(function () {
          f.classList.add('sent');
          status.className = 'form-status ok'; status.textContent = S.t.ok;
          btn.hidden = true;
          // Sent by email; the visitor can also send the same request to Nataliya's WhatsApp in one tap.
          if (!spam) showButtons([['wa', S.t.waToo, 'btn']]);
        })
        .catch(function () {
          status.className = 'form-status err'; status.textContent = S.t.err;
          btn.disabled = false; btn.firstChild.textContent = S.t.send + ' ';
          // Backup: the same request, ready to send by WhatsApp or email in one tap.
          showButtons([['wa', S.t.viaWa], ['mail', S.t.viaMail]]);
        });
    });
  });

  // ----- Website 2: filter drawer and region shortcuts -----
  var drawer = $('#filters-drawer'), refine = $('#refine-open');
  if (drawer && refine) {
    var setDrawer = function (open) {
      drawer.hidden = !open;
      refine.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) { var first = $('input, select', drawer); if (first) first.focus(); } else refine.focus();
    };
    refine.addEventListener('click', function () { setDrawer(true); });
    $$('[data-drawer-close]', drawer).forEach(function (el) { el.addEventListener('click', function () { setDrawer(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !drawer.hidden) setDrawer(false); });
    $$('[data-region-pill]').forEach(function (b) {
      b.addEventListener('click', function () { form.elements.region.value = b.getAttribute('data-region-pill'); applyFilters(); });
    });
  }

  // ----- Website 2: second photo on card hover -----
  window.bindCards = function () {
    if (!(window.matchMedia && matchMedia('(hover: hover)').matches)) return;
    $$('[data-alt]').forEach(function (img) {
      var second = img.getAttribute('data-alt'), card = img.closest('.card'), first = img.src;
      if (!second || img.dataset.bound) return;
      img.dataset.bound = '1';
      card.addEventListener('mouseenter', function () {
        var p = new Image();
        p.referrerPolicy = 'no-referrer';
        p.onload = function () { if (card.matches(':hover')) img.src = second; };
        p.src = second;
      });
      card.addEventListener('mouseleave', function () { img.src = first; });
    });
  };
  window.bindCards();

  // ----- Website 2: horizontal rails -----
  $$('[data-rail]').forEach(function (b) {
    b.addEventListener('click', function () {
      var rail = document.getElementById(b.getAttribute('data-rail-target') || 'towns-rail');
      if (rail) rail.scrollBy({ left: +b.getAttribute('data-rail') * rail.clientWidth * .7, behavior: 'smooth' });
    });
  });

  // ----- Website 2: page motion -----
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var head = $('.site-header');
  var onScrollHeader = function () { if (head) head.classList.toggle('scrolled', window.scrollY > 60); };
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  var slides = $$('.hero-slides img');
  if (slides.length > 1 && !calm) {
    var cur = 0;
    setTimeout(function () { slides.forEach(function (i) { i.loading = 'eager'; }); }, 1500);
    setInterval(function () {
      if (document.hidden) return;
      var nextI = (cur + 1) % slides.length, nextImg = slides[nextI];
      if (!nextImg.complete || !nextImg.naturalWidth) return;
      slides[cur].classList.remove('on');
      nextImg.classList.add('on');
      cur = nextI;
    }, 6500);
  }

  if ('IntersectionObserver' in window && !calm) {
    document.documentElement.classList.add('js');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px' });
    $$('.reveal').forEach(function (el) { io.observe(el); });
  }

  // The sun travels along the arc while the buying steps pass through the window.
  var arcPath = $('#arc-path'), arcSun = $('#arc-sun'), journey = $('#journey');
  if (arcPath && arcSun && journey) {
    var arcLen = arcPath.getTotalLength();
    var moveSun = function () {
      var r = journey.getBoundingClientRect(), span = r.height + innerHeight * .4;
      var p = Math.min(1, Math.max(0, (innerHeight * .9 - r.top) / span));
      var pt = arcPath.getPointAtLength(arcLen * p);
      arcSun.setAttribute('cx', pt.x);
      arcSun.setAttribute('cy', pt.y);
    };
    window.addEventListener('scroll', moveSun, { passive: true });
    window.addEventListener('resize', moveSun);
    moveSun();
  }

  // Buttons that jump to the enquiry form with a request type preselected.
  $$('[data-set-type], [data-unit]').forEach(function (a) {
    a.addEventListener('click', function () {
      var f = $('#enquire .request-form');
      if (!f) return;
      if (a.hasAttribute('data-set-type')) { f.elements.request_type.value = a.getAttribute('data-set-type'); f.elements.request_type.dispatchEvent(new Event('change')); }
      if (a.hasAttribute('data-unit')) {
        f.elements.request_type.value = 'viewing'; f.elements.request_type.dispatchEvent(new Event('change'));
        var p = f.elements.property; if (p && p.value.indexOf(a.getAttribute('data-unit')) === -1) p.value = a.getAttribute('data-unit') + ' · ' + p.value.replace(/^SE-\d+-\d+ · /, '');
      }
      setTimeout(function () { f.elements.name.focus({ preventScroll: true }); }, 400);
    });
  });
})();
