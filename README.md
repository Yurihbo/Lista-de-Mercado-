# Lista de Mercado

Aplicação web responsiva para criação e gerenciamento de uma lista de compras mensal, com controle de itens, valores, total da compra, persistência local e recursos de instalação e compartilhamento.

## Preview

![Lista de Mercado](assets/preview.png)

## Funcionalidades

- Adição de novos itens à lista
- Edição do nome dos itens diretamente na interface
- Marcação de itens já comprados
- Definição de valor individual para cada item
- Remoção de itens
- Cálculo automático do total
- Persistência dos dados utilizando `localStorage`
- Formatação de valores em Real brasileiro
- Compartilhamento da lista através da Web Share API
- Fallback para compartilhamento via WhatsApp
- Instalação como aplicativo através de PWA
- Service Worker para cache e suporte a funcionamento offline
- Interface responsiva para dispositivos móveis
- Feedback visual e animações de interação

## Stack

- HTML5
- CSS3
- JavaScript
- Web Storage API
- Web Share API
- Service Worker
- Web App Manifest
- PWA

O projeto não utiliza frameworks ou bibliotecas externas para a implementação principal.

## Arquitetura

A aplicação possui uma arquitetura client-side simples, separando estrutura, apresentação e comportamento:

```text
Lista-de-Mercado-/
├── index.html
├── style.css
├── script.js
├── manifest.json
├── sw.js
└── images/
    ├── corredores.png
    ├── icon-152.png
    ├── icon-192.png
    └── icon-512.png
```

### `index.html`

Responsável pela estrutura da aplicação e pela definição dos elementos principais da interface.

### `style.css`

Controla layout, responsividade, tipografia, cores, efeitos visuais, animações e estados dos componentes.

### `script.js`

Implementa a lógica da aplicação, incluindo:

- criação e remoção de itens;
- edição dos nomes;
- controle de itens comprados;
- entrada e tratamento de valores;
- cálculo do total;
- persistência no `localStorage`;
- compartilhamento;
- instalação do PWA.

### `manifest.json`

Define as propriedades da aplicação instalável, incluindo nome, ícones, modo `standalone`, cor de fundo e tema.

### `sw.js`

Implementa o Service Worker responsável pelo cache dos principais recursos e pela estratégia de recuperação quando a aplicação está sem conexão.

## Persistência de dados

Os dados da lista são armazenados no navegador utilizando `localStorage`.

A chave utilizada pela aplicação é:

```text
marketList
```

Cada item possui uma estrutura semelhante a:

```javascript
{
    id: "_abc123",
    name: "Arroz",
    checked: false,
    value: 18
}
```

Isso permite que a lista continue disponível após fechar ou recarregar a aplicação no mesmo dispositivo e navegador.

## Cálculo do total

O valor exibido no total considera os itens que ainda não foram marcados como comprados.

```javascript
const total = items.reduce((acc, item) => {
    if (!item.checked && !isNaN(item.value)) {
        return acc + item.value;
    }
    return acc;
}, 0);
```

Os valores são apresentados no padrão monetário brasileiro:

```text
R$ 38,00
```

## Compartilhamento

O aplicativo utiliza a `Web Share API` quando disponível.

Em ambientes que não oferecem essa API, a aplicação utiliza um endereço do WhatsApp para preparar a mensagem de compartilhamento.

A mensagem inclui:

- nome dos itens;
- status de compra;
- valor individual;
- total da lista.

## PWA

O projeto possui características de Progressive Web App por meio de:

- `manifest.json`;
- Service Worker;
- ícones para instalação;
- modo de exibição `standalone`;
- evento `beforeinstallprompt`;
- cache dos recursos principais.

A instalação é disponibilizada pelo próprio navegador quando os requisitos da plataforma são atendidos.

## Execução

Por ser uma aplicação client-side sem processo de build, o projeto pode ser executado diretamente em um servidor HTTP local.

Exemplo utilizando VS Code com uma extensão de servidor local:

```text
Abrir index.html através de um servidor local.
```

Para testar corretamente recursos como Service Worker e instalação do PWA, recomenda-se utilizar `localhost` ou hospedagem HTTPS.

## Desenvolvimento

Clone o repositório:

```bash
git clone https://github.com/Yurihbo/Lista-de-Mercado-.git
```

Entre no diretório:

```bash
cd Lista-de-Mercado-
```

Depois, execute o projeto através de um servidor HTTP local.

## Objetivo técnico

O projeto foi desenvolvido como uma aplicação web leve, sem dependências de frameworks, utilizando APIs nativas do navegador para gerenciamento de dados, compartilhamento, instalação e armazenamento local.

A implementação demonstra conceitos de:

- manipulação do DOM;
- eventos JavaScript;
- estado no client-side;
- persistência com Web Storage;
- Progressive Web Apps;
- Service Workers;
- responsividade;
- acessibilidade básica;
- integração com recursos nativos do navegador.

## Autor

**Yuri**

GitHub: https://github.com/Yurihbo
