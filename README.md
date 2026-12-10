## 💰 ControleFin - Interface Web

<img width="360" height="64" alt="ControleFin - Gestão Financeira" src="./public/controlefin-logo.svg" />


Aplicação frontend para controle financeiro pessoal e de pequenos negócios, construída com React, TypeScript e Vite.
Permite visualizar saldo, receitas, despesas, categorias e relatórios gráficos de forma simples e intuitiva.

---

## 🌐 Aplicação Online
**🔗 Site:** [https://controlefin.jardsonflorentino.com.br/](https://controlefin.jardsonflorentino.com.br/)



## 📝 Descrição

A interface web do ControleFin é o frontend de uma plataforma de finanças que ajuda usuários a organizarem despesas e receitas mensais.

O projeto foi desenvolvido como parte do curso Full Stack do DevClub, com foco em boas práticas modernas de frontend:

- Dashboard financeiro com cards de saldo, receitas e despesas
- Gráficos interativos para análise por categoria e histórico mensal
- Filtros por mês/ano e categorização de transações
- Integração com API própria (backend Fastify + Prisma)
- Autenticação via Firebase (quando configurada)


## 🚀 Funcionalidades (Frontend)

✅ Dashboard com:

- Saldo total do mês (incluindo saldo acumulado de meses anteriores)
- Total de receitas e despesas do mês
- Despesas por categoria em gráfico de pizza
- Histórico mensal em gráfico de barras

✅ Tela de transações:

- Listagem de entradas e saídas
- Filtro por mês e ano
- Busca por descrição
- Destaque visual para receitas (verde) e despesas (vermelho)

✅ Cadastro de transações:

- Seleção de tipo (receita/despesa)
- Descrição, valor, data e categoria
- Validação básica de campos e feedback com toasts

✅ Layout responsivo:

- Tema escuro moderno
- Interface otimizada para desktop e uso em notebooks

✅ Gestão financeira:

- Cartões de crédito, faturas e contas a pagar
- Contas bancárias, saldos e transferências
- Edição de transações, recorrência mensal e ocultação de valores

## Contrato da API usado pelo frontend

Cartões:

- `GET /credit-cards` retorna `limit`, `initialUsedLimit`, `usedLimit`, `availableLimit`, `closingDay` e `dueDay`, além de `id`, `name`, `lastDigits` (4 dígitos), `brand` e `color`.
- `POST /credit-cards` e `PUT /credit-cards/:id` aceitam `brand` (`visa`, `mastercard`, `elo`, `amex`, `hipercard`, `other`) e `availableLimit` opcional; o frontend usa `visa` quando a bandeira não é informada.
- `DELETE /credit-cards/:id`.
- `PATCH /credit-cards/:id/pay-invoice` recebe `{ month, year, bankAccountId? }`.

Contas e transferências:

- `GET /bank-accounts`, `POST /bank-accounts`, `PUT /bank-accounts/:id` e `DELETE /bank-accounts/:id` gerenciam contas e retornam `currentBalance`.
- `POST /bank-accounts/transfer` recebe `{ bankAccountId, destinationBankAccountId, amount, date, description? }`.

Transações:

- `GET /transactions` aceita filtros de período e `bankAccountId`, e retorna `bankAccount`/`destinationBankAccount` quando aplicável. `GET /transactions/summary` inclui `pendingExpenses`, `projectedBalance` e `totalBankBalance`.
- `POST /transactions` aceita `paymentMethod`, `status`, `dueDate`, `creditCardId`, `bankAccountId`, `installments` e `repeatMonths`. Para recorrência mensal, o backend cria os lançamentos e retorna `currentInstallment` e `installments`.
- `PUT /transactions/:id` atualiza descrição, valor, datas, categoria, pagamento, conta/cartão e status. Também há `DELETE /transactions/:id` e `PATCH /transactions/:id/pay`. A baixa envia `{ bankAccountId }` quando há conta escolhida, ou `{}` para pagar sem vínculo.

O frontend assume que os endpoints autenticados respeitam esses contratos.


## 🛠️ Stack Tecnológica (Frontend)
React 19.x – Biblioteca para construção da interface

- TypeScript – Tipagem estática no frontend
- Vite – Ferramenta de build e dev server
- Tailwind CSS 4 – Estilização utilitária e responsiva
- Lucide React – Ícones modernos
- React Router DOM 7 – Roteamento SPA
- Axios – Cliente HTTP para consumir a API
- React Toastify – Notificações (sucesso/erro)
- Recharts – Gráficos (pizza, barras) para relatórios


## 📦 Instalação Local (Frontend)

Pré-requisitos

- Node.js 18+
- npm ou yarn
- Backend do ControleFin rodando localmente (API)

Passos

```bash
# Clonar o repositório da interface
git clone https://github.com/SEU_USUARIO/controlefin-interface.git
cd controlefin-interface

# Instalar dependências
npm install
# ou
yarn install

# Criar arquivo de ambiente
cp .env.example .env
# Edite o .env com a URL da API, por exemplo:
# VITE_API_URL=http://localhost:3333

# Rodar ambiente de desenvolvimento
npm run dev
# ou
yarn dev
```

Depois disso, acesse o endereço mostrado no terminal (geralmente http://localhost:5173).

## 📁 Estrutura de Pastas (Frontend)

Exemplo de estrutura do projeto:

```bash
src/
├── components/           # Componentes reutilizáveis (Card, MonthYearSelect, Navbar, etc.)
├── pages/                # Páginas principais (Dashboard, Transactions, Landing)
├── services/             # Comunicação com a API (axios, transactionService)
├── types/                # Tipagens (Transaction, Category, Summary)
├── utils/                # Utilitários (formatCurrency, formatDate, helpers)
├── hooks/                # (Opcional) custom hooks
├── routes/               # Configuração de rotas (React Router)
└── main.tsx              # Entrada da aplicação
```

## 🔗 Repositórios Relacionados

Frontend: [controlefin-interface (este repositório)](https://github.com/JardsonFlorentino/controlefin-interface)

Backend: [https://github.com/JardsonFlorentino/controlefin-api](https://github.com/JardsonFlorentino/controlefin-api)

## 🙋‍♂️ Autor

**Jardson Florentino**

Desenvolvedor Full Stack

- 💼 [LinkedIn](https://www.linkedin.com/in/jardsonflorentino)
- 🐙 [GitHub](https://github.com/JardsonFlorentino)
- 📧 Email: <jardsonflorentino@gmail.com>

