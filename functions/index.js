const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
initializeApp();
const db = getFirestore();
const key = defineSecret("PRECOMELHOR_API_KEY");
const origin = "https://yurihbo.github.io";
exports.consultarPreco = onRequest({
  region: "southamerica-east1", secrets: [key], maxInstances: 1,
  concurrency: 1, timeoutSeconds: 20, cors: [origin]
}, async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (req.method !== "GET") return res.status(405).json({error:"Método inválido"});
  if (req.get("Origin") !== origin) return res.status(403).json({error:"Origem não permitida"});
  const ean = req.query.ean;
  if (typeof ean !== "string" || !/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(ean))
    return res.status(400).json({error:"EAN inválido"});
  const now = Date.now();
  const day = new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(now));
  const cache = db.collection("_priceCache").doc(ean);
  const quota = db.collection("_priceQuota").doc(day);
  try {
    const reserved = await db.runTransaction(async tx => {
      const [c,q] = await Promise.all([tx.get(cache),tx.get(quota)]);
      const existing = c.data();
      if (existing?.expiresAt > now && existing.result) return {result:existing.result};
      if (existing?.pendingUntil > now) return {pending:true};
      const count = q.data()?.count || 0;
      if (count >= 90) return {limited:true};
      tx.set(quota,{count:FieldValue.increment(1)},{merge:true});
      tx.set(cache,{pendingUntil:now+25000},{merge:true});
      return {reserved:true};
    });
    if (reserved.result) return res.json(reserved.result);
    if (reserved.pending || reserved.limited) return res.status(429).json({error:"Consulta temporariamente limitada"});
    const url = new URL("https://www.precomelhor.com.br/api/v1");
    url.searchParams.set("ean",ean);
    url.searchParams.set("include","product,prices");
    const upstream = await fetch(url,{headers:{"X-API-Key":key.value(),"User-Agent":"ListaDeMercado/1.0","Accept":"application/json"},signal:AbortSignal.timeout(10000)});
    if (!upstream.ok) {
      await cache.set({pendingUntil:0},{merge:true});
      return res.status(502).json({error:"Fornecedor indisponível"});
    }
    const payload = await upstream.json();
    // Explicit allowlist; schema must be verified with a real sample before enabling price normalization.
    const body = payload.data || payload;
    const product = body.product || {};
    const name = [product.name,product.nome,product.product_name,product.description].find(v=>typeof v==="string"&&v.trim()) || "";
    const result = {source:"PreçoMelhor",ean,name:name.slice(0,200),price:null};
    await cache.set({result,expiresAt:now+3600000,pendingUntil:0},{merge:true});
    return res.json(result);
  } catch {
    return res.status(502).json({error:"Consulta indisponível"});
  }
});
