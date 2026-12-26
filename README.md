# SpotLight Mobile (Expo Go + TypeScript)

Versão mobile da aplicação **SpotLight** desenvolvida em **React Native**, **Expo Go (SDK 58)** e **TypeScript**.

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

## Configuração do Supabase

1. Num projeto Supabase vazio, executa `supabase/migrations/20261225000000_inicial.sql` no **SQL Editor**.
2. Opcional: gera os dados antigos com `node supabase/gerar-dados.cjs <dump.sql>` e executa o `supabase/dados.sql` resultante. Tem dados pessoais e está fora do git.
3. Cria um ficheiro `.env` com:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

Nunca uses aqui a `secret key` / `service_role`: tudo o que começa por `EXPO_PUBLIC_` fica visível na app.

## Como Executar com Expo Go

1. `npm install`
2. `npx expo start`
3. Lê o QR Code com a app **Expo Go** (Android ou iOS).

## Verificações

```bash
npm run lint
npm run typecheck
npx expo-doctor
```
