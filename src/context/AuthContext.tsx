import { Session } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { obterPerfil } from '../api/spotlight';
import { supabase } from '../api/supabase';
import { Utilizador } from '../types/models';
import { mensagemDeErro } from '../utils/errors';

export interface RegisterPayload {
  nome_utilizador: string;
  email: string;
  numero_telemovel?: string;
  password: string;
}

interface AuthContextValue {
  user: Utilizador | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  // Há sessão, mas não foi possível carregar o perfil.
  profileError: string;
  login: (email: string, password: string) => Promise<void>;
  // Devolve true se ainda falta confirmar o email.
  register: (payload: RegisterPayload) => Promise<boolean>;
  // Devolve true se o novo email ainda tem de ser confirmado.
  changeEmail: (email: string) => Promise<boolean>;
  changePassword: (password: string) => Promise<void>;
  fetchUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const ERRO_PERFIL = 'Não foi possível carregar o teu perfil.';

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [profile, setProfile] = useState<Utilizador | null>(null);
  const [profileError, setProfileError] = useState('');

  const authId = session?.user.id ?? null;
  // Ignora um perfil que tenha chegado depois de trocar de conta.
  const user = authId && profile?.auth_id === authId ? profile : null;

  useEffect(() => {
    // Emite logo a sessão guardada (INITIAL_SESSION) e depois cada alteração.
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setSessionLoaded(true);
      if (!nextSession) {
        setProfile(null);
        setProfileError('');
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const fetchUser = useCallback(async () => {
    if (!authId) return;
    try {
      setProfile(await obterPerfil(authId));
      setProfileError('');
    } catch (err) {
      setProfileError(mensagemDeErro(err, ERRO_PERFIL));
    }
  }, [authId]);

  useEffect(() => {
    if (!authId) return;
    let ativo = true;
    obterPerfil(authId)
      .then((perfil) => {
        if (!ativo) return;
        setProfile(perfil);
        setProfileError('');
      })
      .catch((err) => {
        if (ativo) setProfileError(mensagemDeErro(err, ERRO_PERFIL));
      });
    return () => {
      ativo = false;
    };
  }, [authId]);

  const login = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const { data, error } = await supabase.auth.signUp({
      email: payload.email.trim(),
      password: payload.password,
      options: {
        data: {
          nome_utilizador: payload.nome_utilizador.trim(),
          numero_telemovel: payload.numero_telemovel?.trim() || null,
        },
      },
    });
    if (error) throw error;
    // Com a confirmação de email ligada, um email repetido não dá erro: vem sem identidades.
    if (data.user?.identities?.length === 0) throw new Error('Este email já está registado.');
    return !data.session;
  }, []);

  const changeEmail = useCallback(async (email: string) => {
    const { data, error } = await supabase.auth.updateUser({ email });
    if (error) throw error;
    return Boolean(data.user.new_email);
  }, []);

  const changePassword = useCallback(async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  }, []);

  const logout = useCallback(async () => {
    // Só termina a sessão deste dispositivo.
    await supabase.auth.signOut({ scope: 'local' });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading: !sessionLoaded || Boolean(authId && !user && !profileError),
      isAuthenticated: Boolean(user),
      profileError: authId && !user ? profileError : '',
      login,
      register,
      changeEmail,
      changePassword,
      fetchUser,
      logout,
    }),
    [
      user,
      sessionLoaded,
      authId,
      profileError,
      login,
      register,
      changeEmail,
      changePassword,
      fetchUser,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
