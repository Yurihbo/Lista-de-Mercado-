(() => {
  const $ = id => document.getElementById(id);
  const dialog = $('barcode-dialog'), form = $('barcode-form');
  const code = $('barcode-code'), name = $('barcode-name'), price = $('barcode-price');
  const status = $('barcode-status'), confirm = $('barcode-confirm');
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
    status.textContent = 'Escaneie ou digite o código de barras.';
  }
  async function lookup(raw) {
    const value = raw.trim();
    if (!/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(value)) {
      status.textContent = 'Digite um código válido de 8, 12, 13 ou 14 dígitos.';
      return;
    }
    if (busy || starting) return;
    busy = true;
    const token = ++generation;
    code.value = value;
    name.value = '';
    price.value = '';
    confirm.disabled = true;
    status.textContent = 'Consultando produto…';
    await stop();
    if (token !== generation || !dialog.open) return;
    const saved = memory[value];
    if (saved && typeof saved.name === 'string' && Number.isFinite(saved.price)) {
      name.value = saved.name;
      price.value = saved.price.toFixed(2).replace('.', ',');
      status.textContent = 'Último preço salvo neste aparelho. Confira o preço atual.';
    } else {
      controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch('https://world.openfoodfacts.org/api/v2/product/' + value + '.json?fields=product_name,product_name_pt,brands', {signal: controller.signal});
        if (!response.ok) throw new Error('Consulta indisponível');
        const data = await response.json();
        if (token !== generation || !dialog.open) return;
        const product = data.product || {};
        name.value = product.product_name_pt || product.product_name || '';
        status.textContent = name.value ? 'Produto identificado. Informe o preço da prateleira.' : 'Produto não encontrado. Preencha nome e preço.';
      } catch {
        if (token !== generation || !dialog.open) return;
        status.textContent = 'Consulta indisponível ou produto não encontrado. Preencha manualmente.';
      } finally { clearTimeout(timeout); }
    }
    if (token === generation && dialog.open) {
      busy = false;
      confirm.disabled = false;
      price.focus();
    }
  }
  $('barcode-open').addEventListener('click', () => {
    reset();
    dialog.showModal();
  });
  $('barcode-camera').addEventListener('click', async () => {
    if (starting || busy || scanner) return;
    if (!window.Html5Qrcode) {
      status.textContent = 'Leitor indisponível. Digite o código manualmente.';
      return;
    }
    starting = true;
    const token = generation;
    try {
      scanner = new Html5Qrcode('barcode-reader', {formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13, Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.UPC_A, Html5QrcodeSupportedFormats.UPC_E
      ]});
      const current = scanner;
      await current.start({facingMode: 'environment'}, {fps: 10, qrbox: (w,h) => ({width: Math.floor(w*.85),height: Math.floor(h*.4)})}, decoded => {
        if (token === generation && dialog.open && !starting) lookup(decoded);
      }, () => {});
      if (token !== generation || !dialog.open) {
        try { await current.stop(); current.clear(); } catch {}
        if (scanner === current) scanner = null;
      } else status.textContent = 'Aponte a câmera para o código de barras.';
    } catch {
      await stop();
      if (token === generation && dialog.open) status.textContent = 'Não foi possível abrir a câmera. Confira as permissões ou digite o código.';
    } finally { starting = false; }
  });
  $('barcode-lookup').addEventListener('click', () => lookup(code.value));
  $('barcode-cancel').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    reset();
    if (!starting) stop();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (busy || starting) return;
    const barcode = code.value.trim(), productName = name.value.trim();
    const raw = price.value.trim();
    if (!/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(barcode) || !productName || !/^\d+(?:[,.]\d{1,2})?$/.test(raw)) {
      status.textContent = 'Confira o código, nome e preço (ex.: 12,90).';
      return;
    }
    const value = Number(raw.replace(',', '.'));
    if (!Number.isFinite(value) || value < 0) return;
    items.push({id: generateId(), name: productName, checked: false, value, barcode});
    saveToStorage();
    renderList();
    updateTotal();
    memory[barcode] = {name: productName, price: value};
    try { localStorage.setItem('marketBarcodeMemory', JSON.stringify(memory)); } catch {}
    dialog.close();
  });
})();
