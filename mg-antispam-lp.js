/* mg-antispam-lp · formulários passo a passo + anti-spam das LPs da Wolf. MediaGrowth · Frank · 2026-12-01
 * Padrão Opção A (igual ao site e à LP kitchen): honeypot escondido, tempo mínimo de 4 s, pergunta
 * "Is this for your own home project?" (2 opções) e campos mg_home_project / mg_spam_flag no payload.
 * Mantém os mesmos name/ids, o mesmo webhook e o mesmo envio. Só reorganiza a exibição em passos. */
(function () {
  'use strict';
  var MIN_MS = 4000;
  var FORMS = ['heroForm', 'bathroomForm'];
  var HP_NAMES = ['company', 'mg_confirm_site'];
  var LEAD_URL = /\/webhook\/53d5ad38-b5b8-496a-ab98-b204a15068a9(\?|$)|hook\.us2\.make\.com\/m6c3nxfa5estl25ymykzq44hlvvfnajp/;
  var OPTS = [['own_home', "Yes, it's for my home"], ['business_rental', 'A business or rental property']];
  var state = { home: '', hp: '' };
  var t0 = 0;

  function touch() { if (!t0) t0 = Date.now(); }

  function css() {
    var s = document.createElement('style');
    s.textContent =
      '.mgw-prog{margin:0 0 16px}.mgw-prog span{display:block;font-size:.8rem;font-weight:600;color:var(--secondary-color,#1a1a1a)!important;opacity:.75;margin-bottom:6px}' +
      '.mgw-bar{height:6px;border-radius:4px;background:rgba(0,0,0,.12);overflow:hidden}' +
      '.mgw-bar i{display:block;height:100%;width:0;background:var(--primary-color,#e1ba47);transition:width .25s}' +
      '.mgw-q{font-size:1.05rem;font-weight:700;margin:0 0 12px;color:var(--secondary-color,#1a1a1a)!important}' +
      '.mgw-choice{display:block;width:100%;text-align:left;padding:15px 16px;margin:0 0 10px;border:2px solid var(--primary-color,#e1ba47);' +
      'border-radius:8px;background:#fff;color:var(--secondary-color,#1a1a1a);font:600 1rem Montserrat,sans-serif;cursor:pointer}' +
      '.mgw-choice:hover,.mgw-choice:focus{background:var(--primary-color,#e1ba47);outline:none}' +
      '.mgw-nav{display:flex;gap:10px;margin-top:6px}.mgw-nav button{flex:1;padding:14px;border-radius:6px;font:700 1rem Montserrat,sans-serif;cursor:pointer}' +
      '.mgw-back{background:transparent;border:2px solid rgba(0,0,0,.25);color:var(--secondary-color,#1a1a1a)!important}' +
      '.mgw-next{background:var(--primary-color,#e1ba47);border:2px solid var(--primary-color,#e1ba47);color:var(--secondary-color,#1a1a1a)}' +
      '.mgw-msg{display:none;margin:8px 0 0;font-size:.9rem;color:#b3261e;font-weight:600}.mgw-msg.on{display:block}' +
      '.mgw-hide{display:none!important}' +
      '.mgw-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden;opacity:0}';
    document.head.appendChild(s);
  }

  function isContact(g) { return !!g.querySelector('input[name="name"],input[name="email"],input[name="phone"]'); }

  function setup(form) {
    if (form.dataset.mgw) return;
    form.dataset.mgw = '1';
    var groups = [].slice.call(form.children).filter(function (c) { return c.classList && c.classList.contains('form-group'); });
    if (!groups.length) return;
    var rest = [].slice.call(form.children).filter(function (c) { return groups.indexOf(c) < 0 && !(c.tagName === 'INPUT' && c.type === 'hidden'); });
    var ordered = groups.filter(function (g) { return !isContact(g); }).concat(groups.filter(isContact));

    var hp = document.createElement('div');
    hp.className = 'mgw-hp'; hp.setAttribute('aria-hidden', 'true');
    hp.innerHTML = '<label>Company</label><input type="text" name="company" tabindex="-1" autocomplete="off">' +
      '<label>Site</label><input type="text" name="mg_confirm_site" tabindex="-1" autocomplete="off">';
    form.insertBefore(hp, form.firstChild);

    var prog = document.createElement('div');
    prog.className = 'mgw-prog';
    prog.innerHTML = '<span></span><div class="mgw-bar"><i></i></div>';
    form.insertBefore(prog, hp.nextSibling);

    var gate = document.createElement('div');
    gate.className = 'mgw-gate';
    gate.innerHTML = '<p class="mgw-q">Is this for your own home project?</p>';
    OPTS.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'mgw-choice'; b.dataset.v = o[0]; b.textContent = o[1];
      b.addEventListener('click', function () { touch(); state.home = o[0]; go(1); });
      gate.appendChild(b);
    });
    form.insertBefore(gate, prog.nextSibling);

    var msg = document.createElement('p'); msg.className = 'mgw-msg'; msg.setAttribute('role', 'alert');
    var nav = document.createElement('div'); nav.className = 'mgw-nav';
    nav.innerHTML = '<button type="button" class="mgw-back">Back</button><button type="button" class="mgw-next">Next</button>';
    var submit = form.querySelector('[type="submit"]');
    form.insertBefore(msg, submit || null);
    form.insertBefore(nav, submit || null);

    var total = ordered.length + 1, cur = 0;
    function show(m) { msg.textContent = m || ''; msg.classList.toggle('on', !!m); }

    function go(n) {
      cur = Math.max(0, Math.min(total - 1, n));
      show('');
      gate.classList.toggle('mgw-hide', cur !== 0);
      ordered.forEach(function (g, i) { g.classList.toggle('mgw-hide', cur !== i + 1); });
      var last = cur === total - 1;
      rest.forEach(function (r) { r.classList.toggle('mgw-hide', !last); });
      nav.classList.toggle('mgw-hide', cur === 0);
      nav.querySelector('.mgw-next').classList.toggle('mgw-hide', last);
      prog.querySelector('span').textContent = 'Step ' + (cur + 1) + ' of ' + total;
      prog.querySelector('i').style.width = Math.round(((cur + 1) / total) * 100) + '%';
      var f = cur ? ordered[cur - 1].querySelector('input:not([type=radio]),select') : null;
      if (f && f.type !== 'hidden') { try { f.focus({ preventScroll: true }); } catch (_) {} }
    }

    function valid() {
      var g = ordered[cur - 1], els = g.querySelectorAll('input,select,textarea');
      for (var i = 0; i < els.length; i++) {
        if (!els[i].checkValidity()) { els[i].reportValidity(); show('Please complete this step to continue.'); return false; }
      }
      return true;
    }

    nav.querySelector('.mgw-next').addEventListener('click', function () { touch(); if (valid()) go(cur + 1); });
    nav.querySelector('.mgw-back').addEventListener('click', function () { go(cur - 1); });
    form.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.target.tagName === 'BUTTON' || e.target.tagName === 'TEXTAREA') return;
      if (cur < total - 1) { e.preventDefault(); if (cur > 0 && valid()) go(cur + 1); }
    });
    form.addEventListener('input', touch, true);
    form.addEventListener('focusin', touch, true);

    form.addEventListener('submit', function (e) {
      var hv = '';
      HP_NAMES.forEach(function (n) { var el = form.querySelector('input[name="' + n + '"]'); if (el && el.value) hv = el.value; });
      state.hp = hv;
      if (!state.home) { e.preventDefault(); e.stopImmediatePropagation(); go(0); return; }
      if (!hv && t0 && Date.now() - t0 < MIN_MS) {
        e.preventDefault(); e.stopImmediatePropagation();
        show('Please review your details and tap send again.');
      }
    }, true);

    go(0);
  }

  var f0 = window.fetch;
  if (f0 && !f0.__mgAntispam) {
    var f1 = function (input, init) {
      try {
        var u = typeof input === 'string' ? input : (input && input.url);
        if (LEAD_URL.test(String(u || '')) && init && typeof init.body === 'string') {
          var d = JSON.parse(init.body);
          if (d && typeof d === 'object' && !Array.isArray(d) && d.name) {
            d.mg_home_project = state.home || 'not_asked';
            if (state.hp) { d.mg_spam_flag = 'honeypot'; d.honeypot = state.hp; }
            init = Object.assign({}, init, { body: JSON.stringify(d) });
          }
        }
      } catch (_) {}
      return f0.call(this, input, init);
    };
    f1.__mgAntispam = true;
    window.fetch = f1;
  }

  function init() {
    css();
    FORMS.forEach(function (id) { var f = document.getElementById(id); if (f) setup(f); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
