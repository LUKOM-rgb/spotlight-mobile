# SpotLight - Mobile

O **SpotLight** gere os locais de atuação (spots) dos artistas de rua: os artistas reservam spots, a Autarquia aprova licenças e define regras, e qualquer utilizador pode seguir artistas e registar ocorrências.

Esta é a versão web e original do projeto encontra-se em: https://github.com/LUKOM-rgb/project-spotlight.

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

**Autarquia (admin)**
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
- Criar ficheiro .env e coloca-lo na pasta spotlight-mobile. Para assim podermos fazer a ligação com a nossa base de dados
```bash
   EXPO_PUBLIC_SUPABASE_URL=https://jfrxhnoexgjpozwfgagb.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YaVNjRRBtOOXMEoRG3Zo-Q_k7GJi-yC
```
## Como executar

1. 
```bash
   cd spotlight-mobile
   npm install
   npx expo start
```

2. Lê o QR Code com a app **Expo Go** (Android) ou com a câmara (iOS).

As contas novas são sempre do tipo `utilizador`. Para criar outra conta de admin, regista-a na app e executa no **SQL Editor** do Supabase:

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
- André Pinheiro 40240449
- Gonçalo Duarte 40240223
- Lucas Silva 40240224