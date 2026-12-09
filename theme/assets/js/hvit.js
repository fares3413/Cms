(() => {
  const config = window.hvitTheme || {};
  const body = document.body;
  const menuToggle = document.querySelector('[data-menu-toggle]');
  const menu = document.querySelector('[data-menu]');
  const searchToggle = document.querySelector('[data-search-toggle]');
  const searchPanel = document.querySelector('[data-search-panel]');

  window.HvitCart = {
    money(cents) {
      const amount = Number(cents || 0) / 100;
      return `${config.currency || '$'}${amount.toFixed(amount % 1 ? 2 : 0)}`;
    },
    add(items) {
      const payload = new URLSearchParams({
        action: 'hvit_add_to_cart',
        nonce: config.nonce || '',
        items: JSON.stringify(items || [])
      });
      return fetch(config.ajaxUrl, {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
        body: payload
      }).then((response) => response.json()).then((result) => {
        if (!result.success) throw new Error(result.data?.message || 'Unable to add to bag');
        document.querySelectorAll('[data-hv-count], #bagCount, .hvit-cart-count').forEach((node) => {
          node.textContent = result.data.count;
        });
        return result.data;
      });
    }
  };

  window.HvitSubscribe = (form) => {
    const email = form.querySelector('input[type="email"]');
    return email?.checkValidity() ? Promise.resolve() : Promise.reject(new Error('Invalid email'));
  };

  menuToggle?.addEventListener('click', () => {
    const open = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!open));
    menu?.classList.toggle('is-open', !open);
    body.classList.toggle('has-menu-open', !open);
  });

  searchToggle?.addEventListener('click', () => {
    const open = searchToggle.getAttribute('aria-expanded') === 'true';
    searchToggle.setAttribute('aria-expanded', String(!open));
    if (searchPanel) {
      searchPanel.hidden = open;
      if (!open) searchPanel.querySelector('input')?.focus();
    }
  });

  document.querySelectorAll('[data-product-stage]').forEach((stage) => {
    const items = [...stage.querySelectorAll('[data-stage-item]')];
    if (!items.length) return;
    let index = 0;
    const status = stage.querySelector('[data-stage-status]');
    const show = (next) => {
      index = (next + items.length) % items.length;
      items.forEach((item, itemIndex) => item.classList.toggle('is-active', itemIndex === index));
      if (status) status.textContent = `${String(index + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
    };
    stage.querySelector('[data-stage-prev]')?.addEventListener('click', () => show(index - 1));
    stage.querySelector('[data-stage-next]')?.addEventListener('click', () => show(index + 1));
    stage.querySelector('[data-stage-track]')?.addEventListener('wheel', (event) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      show(index + (event.deltaX > 0 ? 1 : -1));
    }, { passive: false });
    let startX = 0;
    stage.addEventListener('pointerdown', (event) => { startX = event.clientX; });
    stage.addEventListener('pointerup', (event) => {
      const delta = event.clientX - startX;
      if (Math.abs(delta) > 50) show(index + (delta < 0 ? 1 : -1));
    });
  });
})();
