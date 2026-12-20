# Sistema completo para cidades FiveM

Este repositório reúne **API (Node.js + Express + Prisma)** e **frontend (React + Vite + Chakra UI)** para gerenciar uma cidade de FiveM pronta para revenda. O objetivo é centralizar whitelist, venda de VIPs, integrações com Discord/FiveM e permitir a personalização total do site através de um painel administrativo.

## Principais recursos

- 🔐 Login local (usuário/senha) e via Discord com validação de participação no servidor.
- 📋 Sistema de whitelist objetiva (pontuação automática) e subjetiva (avaliação manual).
- 💳 Loja de VIPs com integração prevista para PayPal, Mercado Pago e pagamentos manuais, incluindo disparo automático para o servidor FiveM e cargos no Discord.
- 🎛️ Painel administrativo para configurar cores, logotipo, anúncios, planos VIP, formulário de whitelist, notícias, usuários e credenciais de pagamento.
- 📰 Canal de notícias com visibilidade por nível (público, membros, administradores).
- 🎫 Sistema de tickets e painel da equipe para atendimento e aprovação de whitelists.
- 👥 Gestão de personagens sincronizando o nickname do jogador no Discord a cada troca de personagem.
- 📊 Dashboard com métricas de cidadãos, whitelist e vendas.

## Estrutura do projeto

```
apps/
├── backend   # API Express + Prisma
└── frontend  # Frontend React + Vite + Chakra UI
```

## Pré-requisitos

- Node.js 18+
- PostgreSQL 13+ (local ou em contêiner)
- Uma aplicação Discord (client id/secret) e um bot com permissões para gerenciar membros.

## Configuração do backend

1. Copie o arquivo de exemplo e ajuste as variáveis de ambiente:

   ```bash
   cd apps/backend
   cp .env.example .env
   ```

   Variáveis importantes:

   - `DATABASE_URL`: conexão com o Postgres.
   - `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` / `DISCORD_REDIRECT_URI`.
   - `DISCORD_BOT_TOKEN` e IDs dos cargos (admin, VIP e whitelist).
   - `FIVEM_DELIVERY_WEBHOOK`: endpoint HTTP do servidor FiveM para automatizar entregas de VIP.

2. Instale dependências e gere o cliente Prisma:

   ```bash
   npm install
   npm --workspace apps/backend exec prisma generate
   ```

3. Execute as migrações e carregue dados iniciais (cria o usuário `admin`/`admin123` e dados de exemplo):

   ```bash
   npm --workspace apps/backend run migrate
   npm --workspace apps/backend run seed
   ```

4. Inicie o servidor de desenvolvimento:

   ```bash
   npm --workspace apps/backend run dev
   ```

   A API estará disponível em `http://localhost:4000`.

## Configuração do frontend

1. Instale as dependências:

   ```bash
   npm --workspace apps/frontend install
   ```

2. Ajuste as variáveis de ambiente se necessário (arquivo `.env` na raiz do frontend). Por padrão, o frontend consome `http://localhost:4000/api`.

3. Rode o projeto em modo desenvolvimento:

   ```bash
   npm --workspace apps/frontend run dev
   ```

   O painel estará em `http://localhost:3000`.

## Execução com Docker

As configurações a seguir facilitam subir todo o stack (Postgres, API e frontend) apenas com Docker e Docker Compose.

### Ambiente de desenvolvimento

1. Construa as imagens e suba os serviços:

   ```bash
   docker compose -f docker-compose.dev.yml up --build
   ```

   - API disponível em `http://localhost:4000`.
   - Frontend disponível em `http://localhost:3000`.

2. O container do backend executa automaticamente `prisma db push` para atualizar o schema. Para carregar os dados de exemplo, execute:

   ```bash
   docker compose -f docker-compose.dev.yml exec backend npm --workspace apps/backend run seed
   ```

3. Ao finalizar, encerre os serviços com `Ctrl+C` ou:

   ```bash
   docker compose -f docker-compose.dev.yml down
   ```

### Ambiente de produção

1. Ajuste os valores sensíveis em `docker-compose.prod.yml` (por exemplo `JWT_SECRET`, URLs e chaves do Discord/FiveM).

2. Construa e execute em modo destacado:

   ```bash
   docker compose -f docker-compose.prod.yml up --build -d
   ```

   - API disponível em `http://localhost:4000`.
   - Frontend servido via Nginx em `http://localhost:8080` (configurável via mapeamento de portas).

3. O entrypoint do backend aplica automaticamente as migrações (`prisma migrate deploy` quando houver diretório `prisma/migrations`, senão `prisma db push`).

4. Para parar a stack de produção utilize:

   ```bash
   docker compose -f docker-compose.prod.yml down
   ```

## Fluxo de autenticação

- **Login local:** o primeiro acesso pode ser feito com o usuário `admin` / senha `admin123` (gerado pela seed).
- **Login Discord:** aciona `/api/auth/discord/url`, redireciona para o OAuth do Discord e retorna para `/auth/discord/callback` do frontend. Caso o jogador possua cargo de administrador no Discord, o painel aplica automaticamente a permissão de admin.

## Integrações com Discord e FiveM

- **Renomeação automática:** quando o usuário cria ou ativa um personagem (`/characters`), a API chama `PATCH /guilds/{id}/members/{user}` para atualizar o nickname.
- **VIP automático:** ao confirmar uma compra (`/admin/vip/purchases/:id/confirm`), a API envia um POST para `FIVEM_DELIVERY_WEBHOOK` com os dados da compra e atribui cargos VIP no Discord.
- **Whitelist:** aprovação automática aplica o cargo configurado (`DISCORD_WHITELIST_ROLE_ID`).

## Scripts úteis

- `npm run dev` – roda API e frontend em paralelo.
- `npm run build` – gera build das duas aplicações.
- `npm run lint` – executa ESLint em backend e frontend.
- `npm run prisma <comando>` – encaminha comandos Prisma (ex.: `npm run prisma migrate status`).

## Personalização para revenda

Todo o visual do site pode ser alterado via painel administrativo:

- **Cores, logotipo e textos** na aba *Personalização*.
- **Planos VIP** totalmente dinâmicos (nome, preço, duração e benefícios).
- **Formulário de whitelist** editável (objetivas e subjetivas) através de um editor JSON simplificado.
- **Notícias** com visibilidade segmentada e publicação instantânea.
- **Usuários**: promoção a administrador/equipe e sincronização com cargos do Discord.

## Testes e qualidade

- API escrita em TypeScript com validações via `zod` e Prisma.
- Frontend com React Query para cache de requisições e Chakra UI para componentes consistentes.
- Logs de integrações ficam registrados na tabela `IntegrationLog` para auditoria.

## Próximos passos sugeridos

- Configurar webhooks do PayPal/Mercado Pago para confirmação automática dos pagamentos.
- Criar worker/cron para expiração de VIPs e remoção automática de cargos.
- Publicar a aplicação em contêineres Docker, disponibilizando compose com Postgres.

Sinta-se livre para adaptar este sistema e revendê-lo para outras cidades, mantendo uma base sólida de autenticação, pagamentos e integrações com Discord/FiveM
