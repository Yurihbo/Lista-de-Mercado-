# Integrações de preços

## Open Prices
Consulta pública GET https://prices.openfoodfacts.org/api/v1/prices por product_code, currency=BRL, type=PRODUCT, date__gte e order_by=-date. A interface sugere apenas preços unitários sem desconto registrados nos últimos 30 dias, mostrando a data e estabelecimento quando disponíveis. O preço é editável e não representa garantia de valor no mercado atual. A memória local e o cadastro manual continuam disponíveis.

## PreçoMelhor — pendente de credenciais e backend
Documentação: https://www.precomelhor.com.br/api-publica
A API exige conta e chave X-API-Key ou Bearer. A oferta pública indica 100 EANs de teste e 100 EANs/dia após validação do link de agradecimento do parceiro. Não inserir chaves no JavaScript, GitHub Pages ou repositório. Após obter a conta e documentação completa, implementar um backend intermediário com segredo em variável de ambiente, validação do EAN, limite de requisições e cache, sem compra automática de créditos. Confirmar o formato do campo prices com resposta real antes de ativar. A rota documentada é GET https://www.precomelhor.com.br/api/v1?ean=...&include=product,prices. Não há consulta PreçoMelhor ativa nesta versão.

## Testes manuais
- Escanear EAN conhecido, verificar nome, preço de referência, data e loja.
- Escanear EAN sem preços BRL recentes, verificar preço manual ou último preço salvo.
- Editar preço enquanto a consulta ocorre; confirmar que a edição não é substituída.
- Cancelar durante consulta, reabrir e verificar que resposta antiga não preenche outro produto.
- Confirmar adição, total, persistência e uso em Android/iOS.
