# Backend Firebase — Lista de Mercado

Crie um projeto dedicado no Firebase Console, habilite Blaze (há risco de cobrança) e crie o Firestore em modo produção. Não reutilize regras de outro projeto. Instale Node.js 22 e Firebase CLI. Na raiz do clone:

```sh
npm install -g firebase-tools
firebase login
firebase use --add
npm --prefix functions install
firebase functions:secrets:set PRECOMELHOR_API_KEY
firebase deploy --only functions:consultarPreco
```

Digite a chave somente no prompt do CLI. Não envie ao GitHub. As regras firestore.rules são uma referência para um projeto dedicado; não são publicadas automaticamente por firebase.json. Configure o Firestore para negar acesso direto aos clientes. A função usa Admin SDK.

A função limita 90 consultas novas por dia, usa cache por EAN e restringe CORS ao GitHub Pages. CORS não autentica usuários: antes de exposição pública, configure autenticação/App Check e proteção contra abuso. A cota não é garantia de custo zero; configure alertas de faturamento e monitore o painel do fornecedor. Não compre créditos automaticamente.

O endpoint ainda não está conectado ao frontend. A resposta de preço permanece null até obter uma amostra real do JSON da API, sem segredos, para validar moeda, unidade, loja e data. Após deploy, forneça a URL pública da função e uma amostra de resposta do testador PreçoMelhor com a chave removida. Valide o link oficial de atribuição no painel para obter a cota diária gratuita.
