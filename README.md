# RotaClientes — Localizador de Clientes para Motoristas

Aplicativo web mobile-first (instalável no celular como PWA) para motoristas cadastrarem clientes com localização (endereço, link do Google Maps ou GPS atual), telefone e observações, e abrirem a rota diretamente no **Google Maps** com um toque.

## Funcionalidades

- **Busca rápida**: pesquise por nome do cliente, endereço, telefone ou observação (ignora acentos).
- **Redirecionamento direto ao Google Maps**: abre a rota pronta para navegação usando coordenadas GPS salvas, link do Google Maps ou endereço.
- **Cadastro completo**:
  - Nome do cliente (obrigatório)
  - Localização por endereço, link do Google Maps ou botão **"Usar minha localização atual (GPS)"**
  - Telefone opcional (com botões diretos de **Ligar** e **WhatsApp**)
  - Observação opcional (ponto de referência, horário de recebimento, doca, etc.)
- **Login simples da equipe**:
  - **Modo Nuvem (Supabase)**: login por e-mail e senha com banco compartilhado entre todos os motoristas.
  - **Modo Rápido Local**: funciona imediatamente sem servidor com dois painéis:
    - **Painel Admin**: login `admin` / senha `admin` (acesso total, incluindo filtros avançados e exclusão).
    - **Painel de Rotas**: login `motorista` / senha `motorista` (pesquisar rota, abrir no Google Maps, editar cadastros e cadastrar novas rotas, sem permissão de exclusão).

## Como rodar localmente

```bash
npm install
npm run dev
```

No Windows PowerShell, caso a execução de scripts `.ps1` esteja bloqueada, use `npm.cmd`:

```powershell
npm.cmd install
npm.cmd run dev
```

## Como conectar na nuvem (Supabase — gratuito)

Para que vários motoristas vejam e cadastrem os mesmos clientes em tempo real:

1. Crie uma conta gratuita em [supabase.com](https://supabase.com) e crie um novo projeto.
2. No menu lateral do Supabase, abra **SQL Editor**, cole o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. Vá em **Authentication → Users** e cadastre o e-mail e senha de cada motorista (ou um login único da equipe).
4. Vá em **Project Settings → API** e copie:
   - `Project URL`
   - `anon public key`
5. Crie um arquivo `.env` na raiz do projeto (baseado em `.env.example`):

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon-publica
```

6. Reinicie o servidor (`npm run dev`) ou publique na **Vercel** / **Netlify** adicionando essas duas variáveis de ambiente.

## Como instalar no celular (PWA)

Depois de publicar o site em HTTPS (ex.: Vercel):
- **Android (Chrome)**: abra o link → menu `⋮` → **Adicionar à tela inicial**.
- **iPhone (Safari)**: abra o link → botão **Compartilhar** → **Adicionar à Tela de Início**.
