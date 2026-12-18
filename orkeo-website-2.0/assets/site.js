(() => {
  'use strict';

  if (location.protocol === 'file:') {
    for (const link of document.querySelectorAll('a[href]')) {
      const href = link.getAttribute('href');
      if (/^(?![a-z]+:|\/|#)[^?#]*\/(?:#.*)?$/i.test(href)) {
        const [path, hash] = href.split('#');
        link.setAttribute('href', path + 'index.html' + (hash ? '#' + hash : ''));
      }
    }
  }

  const menu = document.querySelector('.mobile-menu');
  if (menu) {
    document.addEventListener('click', event => {
      if (menu.open && (!menu.contains(event.target) || event.target.closest('a'))) menu.open = false;
    });
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    });
  }

  const tabList = document.querySelector('.tabs');
  if (tabList) {
    const tabs = Array.from(tabList.querySelectorAll('.tab'));
    const panels = tabs.map(tab => document.querySelector(tab.getAttribute('href')));
    tabList.setAttribute('role', 'tablist');
    tabs.forEach((tab, index) => {
      const panel = panels[index];
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panel.id);
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      panel.tabIndex = 0;
    });

    function activate(selected) {
      tabs.forEach((tab, index) => {
        const active = index === selected;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        panels[index].hidden = !active;
      });
    }
    function restoreTab() {
      const index = panels.findIndex(panel => '#' + panel.id === location.hash);
      if (index >= 0) activate(index);
      if (location.hash === '#example') {
        activate(0);
        document.getElementById('solutions').scrollIntoView();
      }
    }
    function selectTab(index) {
      activate(index);
      try {
        history.replaceState(null, '', '#' + panels[index].id);
      } catch {
        // Local preview containers may restrict history updates.
      }
    }
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        selectTab(index);
      });
      tab.addEventListener('keydown', event => {
        let next;
        switch (event.key) {
          case 'ArrowRight': next = (index + 1) % tabs.length; break;
          case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
          case 'Home': next = 0; break;
          case 'End': next = tabs.length - 1; break;
          default: return;
        }
        event.preventDefault();
        selectTab(next);
        tabs[next].focus();
      });
    });
    activate(0);
    restoreTab();
    window.addEventListener('hashchange', restoreTab);
  }

  const fields = document.getElementById('calc-fields');
  if (fields) {
    const volume = document.getElementById('volume');
    const before = document.getElementById('before');
    const after = document.getElementById('after');
    const total = document.getElementById('hours');
    const equation = document.getElementById('equation');
    const format = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 3 });
    function calculate() {
      const inputs = [volume, before, after];
      const valid = inputs.map(input => {
        const okay = input.value !== '' && input.validity.valid && Number.isFinite(input.valueAsNumber);
        input.setAttribute('aria-invalid', String(!okay));
        return okay;
      });
      if (!valid.every(Boolean)) {
        total.textContent = 'Проверьте значения';
        equation.textContent = 'Число операций - целое от 0 до 1 000 000. Время - от 0 до 10 080 минут.';
        return;
      }
      const [count, oldTime, newTime] = inputs.map(input => input.valueAsNumber);
      const hours = (count * (oldTime - newTime) / 60) || 0;
      const absolute = Math.abs(hours);
      const estimate = absolute > 0 && absolute < .001 ? 'менее 0,001' : format.format(absolute);
      total.textContent = hours < 0 ? '+' + estimate + ' ч нагрузки в месяц' : estimate + ' ч в месяц';
      equation.textContent = format.format(count) + ' × (' + format.format(oldTime) + ' − ' + format.format(newTime) + ') ÷ 60 = ' + (absolute > 0 && absolute < .001 ? '≈ 0' : format.format(hours)) + ' ч.';
    }
    fields.hidden = false;
    fields.addEventListener('input', calculate);
    calculate();
  }

  const copy = document.querySelector('[data-copy]');
  if (copy) {
    const address = document.querySelector('.email');
    const feedback = document.getElementById('copy-result');
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(address.textContent);
        feedback.textContent = 'Адрес скопирован';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(address);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        feedback.textContent = 'Адрес выделен. Скопируйте его через меню устройства.';
      }
    });
  }

  const dialog = document.getElementById('article-dialog');
  if (dialog) {
    const content = document.getElementById('dialog-content');
    const close = dialog.querySelector('.dialog-close');
    const links = document.querySelectorAll('[data-article]');
    function showArticle() {
      const key = location.hash.replace('#service-', '');
      const template = document.getElementById('article-' + key);
      if (!location.hash.startsWith('#service-') || !template) {
        if (dialog.open) dialog.close();
        return;
      }
      content.replaceChildren(template.content.cloneNode(true));
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
    }
    function leaveArticle() {
      const key = location.hash.replace('#service-', '');
      const link = Array.from(links).find(item => item.dataset.article === key);
      if (dialog.open) dialog.close();
      if (link) {
        location.replace('#demo-' + key);
        link.focus({ preventScroll: true });
      }
    }
    close.addEventListener('click', leaveArticle);
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      leaveArticle();
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) leaveArticle();
    });
    window.addEventListener('hashchange', showArticle);
    showArticle();
  }
})();
(() => {
  const filters = document.querySelector('.catalog-filters');
  if (filters) {
    filters.hidden = false;
    filters.addEventListener('click', e => {
      const b = e.target.closest('button[data-filter]'); if (!b) return;
      filters.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      document.querySelectorAll('[data-category]').forEach(x => x.hidden = b.dataset.filter !== 'all' && x.dataset.category !== b.dataset.filter);
    });
  }
  const extra = document.getElementById('calc-extra');
  if (extra) {
    const fields = document.getElementById('calc-fields');
    const inputs = ['volume','before','after','hour-cost'].map(id => document.getElementById(id));
    const fmt = new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
    const update = () => {
      const valid = inputs.every(x => x.value !== '' && x.validity.valid && Number.isFinite(x.valueAsNumber));
      extra.hidden = !valid;
      if (!valid) return;
      const [v,b,a,c] = inputs.map(x => x.valueAsNumber);
      const h = v*(b-a)/60;
      const values = [h*c,h*c*12,h*12,h*12/8];
      ['monthly-value','yearly-value','yearly-hours','yearly-days'].forEach((id,i) => document.getElementById(id).textContent = fmt.format(values[i])+(i<2?' ₽':''));
    };
    fields.addEventListener('input',update);update();
  }
  function goal(name) { if(typeof window.ym === 'function') window.ym(114830626,'reachGoal',name); }
  document.addEventListener('click', e => {
    const a=e.target.closest('a'); if(!a) return;
    const h=a.getAttribute('href')||'';
    if(h.startsWith('mailto:info@orkeo.ru')) goal('contact_info');
    else if(h.startsWith('mailto:apozdeev@orkeo.ru')) goal('contact_founder');
    else if(a.closest('.scenario-card') || /(?:^|\/)resheniya\/[^/#]+\//.test(h)) goal('scenario_open');
    else if(/(?:^|\/)about\//.test(h)) goal('founder_open');
  });
  const fields=document.getElementById('calc-fields');
  if(fields) fields.addEventListener('change',()=>goal('calculator_use'));
})();
