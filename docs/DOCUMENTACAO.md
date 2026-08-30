# Documentação Técnica — Lista de Mercado

## 1. Visão geral

O Lista de Mercado é uma aplicação client-side desenvolvida para controlar uma lista de compras mensal.

A aplicação permite cadastrar produtos, alterar nomes, informar preços, marcar itens como comprados, remover registros e acompanhar automaticamente o valor total da lista.

Os dados são mantidos localmente no navegador e não dependem de backend ou banco de dados externo.

## 2. Tecnologias

### HTML5

Responsável pela estrutura semântica da aplicação.

### CSS3

Responsável pela interface visual, layout responsivo, efeitos de transparência, gradientes, animações e adaptação para telas menores.

### JavaScript

Responsável por toda a lógica de negócio e manipulação dinâmica da interface.

### LocalStorage

Utilizado para persistir a lista no navegador.

### Web Share API

Utilizada para compartilhamento nativo em navegadores compatíveis.

### Service Worker

Responsável pelo cache dos recursos da aplicação e pelo comportamento de recuperação em situações sem conexão.

### Web App Manifest

Permite que a aplicação seja instalada como PWA.

## 3. Modelo de dados

A aplicação mantém um array de itens em memória:

```javascript
let items = [];
```

Cada item contém:

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | String | Identificador único |
| `name` | String | Nome do produto |
| `checked` | Boolean | Indica se o item foi comprado |
| `value` | Number | Valor do produto |

## 4. Fluxo da aplicação

Ao iniciar:

1. O JavaScript consulta o `localStorage`.
2. Caso existam dados válidos, eles são carregados.
3. Caso não existam dados, uma lista inicial é criada.
4. Os itens são renderizados no DOM.
5. O total é calculado.
6. O botão de compartilhamento é configurado.
7. O navegador verifica a possibilidade de instalação do PWA.

## 5. Gerenciamento de estado

Alterações realizadas pelo usuário atualizam o array `items`.

Após cada alteração relevante, os dados são persistidos através de:

```javascript
localStorage.setItem(
    'marketList',
    JSON.stringify(items)
);
```

## 6. Valores

Os valores são sanitizados antes de serem armazenados.

A aplicação aceita entradas no padrão brasileiro, como:

```text
18,50
```

e converte internamente para número.

A apresentação utiliza:

```javascript
value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
});
```

## 7. Regra do total

Itens marcados como comprados deixam de ser contabilizados no total apresentado.

Isso permite acompanhar o valor estimado dos produtos que ainda precisam ser adquiridos.

## 8. PWA

O manifesto define:

```json
{
    "name": "Lista de Mercado",
    "short_name": "Mercado",
    "display": "standalone",
    "theme_color": "#ff003c"
}
```

O Service Worker mantém os principais arquivos disponíveis no cache:

```text
./
./index.html
./style.css
./script.js
./images/corredores.png
```

A estratégia implementada tenta primeiro obter o recurso pela rede e, em caso de falha, utiliza o cache disponível.

## 9. Compartilhamento

Quando `navigator.share` está disponível, a aplicação utiliza o mecanismo nativo do dispositivo.

Caso contrário, a aplicação gera uma URL do WhatsApp com a lista codificada no parâmetro `text`.

## 10. Interface

A interface utiliza:

- layout vertical;
- largura máxima de aproximadamente 420px;
- fundo com imagem;
- camada de sobreposição;
- componentes com transparência;
- gradientes;
- botões de ação;
- animações de entrada;
- controles adaptados para dispositivos móveis.

O projeto também evita zoom automático em campos de entrada no mobile utilizando tamanho de fonte adequado.

## 11. Estrutura de arquivos

```text
/
├── index.html
├── style.css
├── script.js
├── manifest.json
├── sw.js
└── images/
```

## 12. Limitações atuais

- Os dados são armazenados somente no navegador atual.
- Não existe sincronização entre dispositivos.
- Não existe autenticação de usuários.
- Não existe backend ou banco de dados remoto.
- O compartilhamento depende das APIs disponíveis no navegador ou do WhatsApp.

## 13. Possíveis evoluções

A arquitetura atual permite futuras extensões, como:

- categorias de produtos;
- quantidade por item;
- controle de histórico de compras;
- múltiplas listas;
- sincronização em nuvem;
- autenticação;
- banco de dados;
- modo colaborativo;
- edição de título da lista;
- exportação para PDF ou CSV.
