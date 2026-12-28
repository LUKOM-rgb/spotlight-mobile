# SpotLight Mobile

O **SpotLight** gere os locais de atuação (spots) dos artistas de rua: os artistas reservam spots, a Autarquia aprova licenças e define regras, e qualquer utilizador pode seguir artistas e registar ocorrências.

Esta é a versão móvel do [projeto web SpotLight](https://github.com/LUKOM-rgb/project-spotlight).

## Funcionalidades

**Todos os utilizadores**
- Criar conta, entrar, editar o perfil e mudar a password
- Ver os spots no mapa, com o horário de cada um
- Pesquisar, filtrar e seguir artistas, e consultar as reservas deles
- Registar ocorrências e acompanhar o seu estado
- Pedir uma licença de artista
- Alternar entre modo claro e escuro

**Artistas**
- Ver as regras do spot e as horas livres, e reservar
- Alterar ou cancelar reservas até 24 horas antes
- Consultar as reservas próximas, passadas e canceladas
- Atualizar a licença e receber avisos sobre a licença e as reservas

**Autarquia (administração)**
- Aprovar, rejeitar e revogar licenças
- Gerir spots, regras, categorias, artistas e utilizadores
- Tratar ocorrências e cancelar reservas, com indicação do motivo
- Consultar um resumo da utilização por spot

## Tecnologias

- **React Native** e **Expo** (SDK 58), com **TypeScript**
- **React Navigation** para a navegação e **react-native-maps** para o mapa
- **Supabase**: base de dados PostgreSQL, autenticação e permissões (RLS)

## Pré-requisitos

- [Node.js](https://nodejs.org/) 22.13 ou superior (versão LTS)
- Um projeto [Supabase](https://supabase.com/)
- Um telemóvel com a app **Expo Go** compatível com o SDK 58, na mesma rede Wi-Fi do computador

## Instalação

```bash
git clone https://github.com/LUKOM-rgb/spotlight-mobile.git
cd spotlight-mobile
npm install
```

Depois, configura o Supabase.

## Configuração do Supabase

1. Num projeto Supabase vazio, executa `supabase/migrations/20261225000000_inicial.sql` no **SQL Editor**.
2. Opcional: gera os dados antigos com `node supabase/gerar-dados.cjs <dump.sql>` e executa o `supabase/dados.sql` resultante. Tem dados pessoais e está fora do git.
3. Cria um ficheiro `.env` com:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

Nunca uses aqui a `secret key` / `service_role`: tudo o que começa por `EXPO_PUBLIC_` fica visível na app.

## Execução

1. `npx expo start`
2. Lê o QR Code com a app **Expo Go** (Android) ou com a câmara (iOS).

As contas novas são sempre do tipo `utilizador`. Para criar a primeira conta da Autarquia, regista-a na app e executa no **SQL Editor** do Supabase:

```sql
update public.utilizador set tipo = 'admin' where email = 'email-da-conta';
```

## Verificações

```bash
npm run lint
npm run typecheck
npx expo-doctor
```

## Estrutura Principal

- `App.tsx` — Entrypoint com `SafeAreaProvider`, `ThemeProvider` e `AuthProvider`
- `src/api/supabase.ts` — Cliente Supabase, com a sessão guardada em `AsyncStorage`
- `src/api/spotlight.ts` — Todos os pedidos à base de dados
- `supabase/migrations/` — Tabelas, permissões (RLS) e regras de negócio em SQL
- `src/context/AuthContext.tsx` e `src/context/ThemeContext.tsx` — Gestão de autenticação e modo claro/escuro
- `src/hooks/` — Carregamento de dados por ecrã (`useDados`) e paginação (`usePaginacao`)
- `src/utils/regras.ts` e `src/utils/avisos.ts` — Horas livres e regras de cada spot; avisos do artista
- `src/components/` — Componentes partilhados, com os do perfil em `perfil/` e os da administração em `admin/`
- `src/navigation/AppNavigator.tsx` — Navegação por Stack + Bottom Tabs por cargo (`utilizador`, `artista`, `admin`)
- `src/screens/`:
  - `LoginScreen.tsx` / `RegisterScreen.tsx`
  - `HomeScreen.tsx`
  - `ArtistasScreen.tsx` / `ArtistReservationsScreen.tsx`
  - `SpotsScreen.tsx`
  - `OcorrenciasScreen.tsx`
  - `ProfileScreen.tsx`
  - `AdminPanelScreen.tsx`

## Equipa

- Gonçalo Duarte
- Lucas Silva
