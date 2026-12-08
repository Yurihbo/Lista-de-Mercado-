(() => {
  const $ = id => document.getElementById(id);
  const dialog = $('barcode-dialog'), form = $('barcode-form');
  const code = $('barcode-code'), name = $('barcode-name'), price = $('barcode-price');
  const status = $('barcode-status'), confirm = $('barcode-confirm');
  const camera = $('barcode-camera'), reader = $('barcode-reader');
  const fields = $('barcode-fields'), manual = $('barcode-manual');
  const sources = ['world.openfoodfacts.org', 'world.openbeautyfacts.org', 'world.openproductsfacts.org'];
  function showFields() { fields.hidden = false; camera.hidden = true; reader.hidden = true; }
  let scanner, starting = false, generation = 0, controller, busy = false;
  let memory = {};
  try { memory = JSON.parse(localStorage.getItem('marketBarcodeMemory')) || {}; } catch {}
  async function stop() {
    const current = scanner;
    scanner = null;
    if (current) {
      try { if (current.isScanning) await current.stop(); } catch {}
      try { current.clear(); } catch {}
    }
  }
  function reset() {
    generation++;
    controller?.abort();
    busy = false;
    confirm.disabled = false;
    form.reset();
    fields.hidden = true;
    camera.hidden = false;
    reader.hidden = true;
    manual.open = false;
    confirm.hidden = true;
    status.textContent = 'Escaneie ou digite o código de barras.';
  }
  async function findPrice(value, signal) {
    try {
      const cutoff = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
      const query = new URLSearchParams({product_code: value, currency: 'BRL', type: 'PRODUCT', date__gte: cutoff, order_by: '-date', size: '30'});
      const response = await fetch('https://prices.openfoodfacts.org/api/v1/prices?' + query, {signal});
      if (!response.ok) return null;
      const data = await response.json();
      const today = new Date().toISOString().slice(0, 10);
      return (Array.isArray(data.items) ? data.items : []).filter(p =>
        p.product_code === value && p.currency === 'BRL' && p.type === 'PRODUCT' &&
        p.price != null && Number.isFinite(Number(p.price)) && Number(p.price) > 0 &&
        (!p.price_per || p.price_per === 'UNIT') && !p.price_is_discounted &&
        typeof p.date === 'string' && p.date >= cutoff && p.date <= today &&
        (!p.location?.osm_address_country_code || p.location.osm_address_country_code.toUpperCase() === 'BR')
      ).sort((a,b) => b.date.localeCompare(a.date))[0] || null;
    } catch { return null; }
  }
  async function findPrecoMelhor(value, signal) {
    try {
      const url = new URL('https://lista-de-mercado-api.yuridesousasilva.workers.dev/produto');
      url.searchParams.set('ean', value);
      const response = await fetch(url, {signal});
      if (!response.ok) return null;
      const product = await response.json();
      return product.ean === value ? product : null;
    } catch { return null; }
  }
  async function lookup(raw) {
    const value = raw.trim();
    if (!/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(value)) {
      status.textContent = 'Digite um código válido de 8, 12, 13 ou 14 dígitos.';
      return;
    }
    if (busy || starting) return;
    controller?.abort();
    busy = true;
    const token = ++generation;
    const active = () => token === generation && dialog.open;
    code.value = value;
    manual.open = false;
    showFields();
    confirm.hidden = false;
    confirm.disabled = false;
    name.value = '';
    price.value = '';
    status.textContent = 'Buscando dados. Você já pode preencher e adicionar.';
    await stop();
    if (!active()) return;

    const request = new AbortController();
    controller = request;
    const signal = request.signal;
    const timer = setTimeout(() => request.abort(), 5000);
    const saved = memory[value];
    let nameEdited = false, priceEdited = false, quoteFound = false;
    const onName = () => { nameEdited = true; };
    const onPrice = () => { priceEdited = true; };
    name.addEventListener('input', onName);
    price.addEventListener('input', onPrice);

    if (saved && typeof saved.name === 'string' && Number.isFinite(saved.price)) {
      name.value = saved.name;
      price.value = saved.price.toFixed(2).replace('.', ',');
      status.textContent = 'Último preço salvo neste aparelho. Confira na prateleira.';
    }

    async function findProduct(host) {
      try {
        const response = await fetch('https://' + host + '/api/v2/product/' + value + '.json?fields=product_name,product_name_pt,brands,quantity', {signal});
        if (!response.ok) return;
        const data = await response.json();
        const p = data.product || {};
        const label = String(p.product_name_pt || p.product_name || '').trim();
        if (!label || !active() || signal.aborted || nameEdited || name.value.trim()) return;
        name.value = [label, p.brands, p.quantity].filter((part, i) => part && (i === 0 || !label.toLowerCase().includes(String(part).toLowerCase()))).join(' · ').slice(0, 200);
      } catch {}
    }

    async function applyPrice() {
      const fallback = findPrice(value, signal);
      const product = await findPrecoMelhor(value, signal);
      if (!active()) return;
      if (!nameEdited && !name.value.trim() && typeof product?.name === 'string') {
        name.value = product.name.slice(0, 200);
      }
      const today = new Date().toISOString().slice(0, 10);
      const cutoff = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
      const preferred = (Array.isArray(product?.prices) ? product.prices : []).filter(row => {
        const date = typeof row?.date === 'string' ? row.date.slice(0, 10) : '';
        return /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= cutoff && date <= today &&
          Number.isFinite(row.price) && row.price > 0;
      }).sort((a, b) => b.date.localeCompare(a.date))[0];
      const quote = preferred || await fallback;
      if (!active() || !quote) return;
      if (!nameEdited && !name.value.trim()) {
        name.value = String(quote.product?.product_name || quote.product_name || '').slice(0, 200);
      }
      if (priceEdited) return;
      price.value = Number(quote.price).toFixed(2).replace('.', ',');
      const store = (preferred
        ? [quote.store, quote.city]
        : [quote.location?.osm_name || quote.location?.osm_brand, quote.location?.osm_address_city]
      ).filter(Boolean).join(' — ');
      const date = quote.date.slice(0, 10).split('-').reverse().join('/');
      status.textContent = 'Referência ' + (preferred ? 'PreçoMelhor' : 'Open Prices') +
        ': ' + (store ? store + ' · ' : '') + date + '. Confira na prateleira.';
      quoteFound = true;
    }

    try {
      await Promise.allSettled([
        applyPrice(),
        ...(name.value.trim() ? [] : sources.map(findProduct))
      ]);
      if (!active()) return;
      if (!quoteFound) {
        status.textContent = priceEdited ? 'Confira o nome e o preço informado.' :
          price.value.trim() ? 'Último preço salvo neste aparelho. Confira na prateleira.' :
          name.value.trim() ? 'Produto identificado. Sem preço de referência disponível; informe o valor.' :
          'Sem dados disponíveis. Informe nome e preço.';
      }
    } finally {
      clearTimeout(timer);
      name.removeEventListener('input', onName);
      price.removeEventListener('input', onPrice);
      if (active()) busy = false;
    }
  }
  $('barcode-open').addEventListener('click', () => {
    reset();
    dialog.showModal();
    camera.click();
  });
  $('barcode-camera').addEventListener('click', async () => {
    if (starting || busy || scanner) return;
    if (!window.Html5Qrcode) {
      manual.open = true;
      status.textContent = 'Leitor indisponível. Digite o código manualmente.';
      return;
    }
    starting = true;
    reader.hidden = false;
    camera.hidden = true;
    status.textContent = 'Abrindo câmera…';
    const token = generation;
    try {
      scanner = new Html5Qrcode('barcode-reader', {formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13, Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.UPC_A
      ]});
      const current = scanner;
      await current.start({facingMode: 'environment'}, {fps: 10, qrbox: (w,h) => ({width: Math.max(50, Math.floor(w*.85)),height: Math.max(50, Math.floor(h*.4))})}, decoded => {
        if (token === generation && dialog.open && !starting) lookup(decoded);
      }, () => {});
      if (token !== generation || !dialog.open) {
        try { await current.stop(); current.clear(); } catch {}
        if (scanner === current) scanner = null;
      } else status.textContent = 'Aponte a câmera para o código de barras.';
    } catch {
      await stop();
      if (token === generation && dialog.open) { camera.hidden = false; reader.hidden = true; manual.open = true; status.textContent = 'Câmera indisponível. Digite o código ou cadastre manualmente.'; }
    } finally { starting = false; }
  });
  $('barcode-manual-entry').addEventListener('click', async () => {
    if (starting) return;
    generation++;
    controller?.abort();
    busy = false;
    await stop();
    if (!dialog.open) return;
    showFields();
    confirm.hidden = false;
    confirm.disabled = false;
    manual.open = false;
    code.value = '';
    name.value = '';
    price.value = '';
    status.textContent = 'Informe o nome e o preço.';
    name.focus();
  });
  code.addEventListener('input', () => {
    generation++;
    controller?.abort();
    busy = false;
    name.value = '';
    price.value = '';
    status.textContent = 'Código alterado. Busque o produto ou preencha os dados manualmente.';
  });
  $('barcode-lookup').addEventListener('click', () => lookup(code.value));
  $('barcode-cancel').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    reset();
    if (!starting) stop();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (starting || fields.hidden) return;
    const barcode = code.value.trim(), productName = name.value.trim();
    const raw = price.value.trim();
    if ((barcode && !/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(barcode)) || !productName || !/^\d+(?:[,.]\d{1,2})?$/.test(raw)) {
      status.textContent = 'Confira o código, nome e preço (ex.: 12,90).';
      return;
    }
    const value = Number(raw.replace(',', '.'));
    if (!Number.isFinite(value) || value < 0) return;
    items.push({id: generateId(), name: productName, checked: false, value, barcode});
    saveToStorage();
    renderList();
    updateTotal();
    if (barcode) memory[barcode] = {name: productName, price: value};
    try { localStorage.setItem('marketBarcodeMemory', JSON.stringify(memory)); } catch {}
    dialog.close();
  });
})();
