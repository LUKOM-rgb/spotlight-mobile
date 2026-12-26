import { Ionicons } from '@expo/vector-icons';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps, useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { deixarDeSeguir, listarArtistas, listarCategorias } from '../api/spotlight';
import { AppHeader } from '../components/AppHeader';
import { AlterarPassword } from '../components/perfil/AlterarPassword';
import { DadosPessoais } from '../components/perfil/DadosPessoais';
import { LicencaCard } from '../components/perfil/LicencaCard';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useDados } from '../hooks/useDados';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { ArtistaLista, Categoria } from '../types/models';
import { mensagemDeErro } from '../utils/errors';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Profile'>,
  NativeStackScreenProps<RootStackParamList>
>;

const VAZIO = { categorias: [] as Categoria[], seguidos: [] as ArtistaLista[] };

async function obterDados(): Promise<typeof VAZIO> {
  const [categorias, artistas] = await Promise.all([
    listarCategorias({ inativas: true }),
    listarArtistas(),
  ]);
  return { categorias, seguidos: artistas.filter((a) => a.a_seguir) };
}

export function ProfileScreen({ navigation }: Props) {
  const { user, fetchUser, logout } = useAuth();
  const { palette, isDark, setDarkMode } = useTheme();

  const { dados, setDados, erro, aAtualizar, atualizar } = useDados(obterDados, VAZIO);
  const { categorias, seguidos: followedArtists } = dados;

  // A Autarquia pode ter decidido a licença entretanto.
  useFocusEffect(
    useCallback(() => {
      void fetchUser();
    }, [fetchUser]),
  );

  const onRefresh = () => void Promise.all([fetchUser(), atualizar()]);

  const getCategoryName = (id: number) =>
    categorias.find((c) => c.categoria_id === id)?.nome_categoria ?? 'N/A';

  const handleUnfollow = async (artistId: number) => {
    try {
      await deixarDeSeguir(artistId);
      setDados((prev) => ({
        ...prev,
        seguidos: prev.seguidos.filter((a) => a.id_artista !== artistId),
      }));
    } catch (err) {
      Alert.alert('Erro', mensagemDeErro(err, 'Não foi possível deixar de seguir.'));
    }
  };

  const handleLogout = () => {
    Alert.alert('Terminar Sessão', 'Queres mesmo sair da tua conta?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => void logout() },
    ]);
  };

  return (
    <ScreenWrapper refreshing={aAtualizar} onRefresh={onRefresh} keyboardAware>
      <AppHeader
        title="O Meu Perfil"
        subtitle={user?.tipo ? `Cargo: ${user.tipo.toUpperCase()}` : undefined}
        rightAction={
          <Pressable
            onPress={handleLogout}
            style={[styles.logoutPill, { backgroundColor: palette.dangerSoft }]}
          >
            <Ionicons name="log-out-outline" size={16} color={palette.danger} />
            <Text style={{ color: palette.danger, fontWeight: '700', fontSize: 12 }}>Sair</Text>
          </Pressable>
        }
      />

      {user?.tipo === 'admin' ? (
        <Pressable
          onPress={() => navigation.navigate('AdminPanel')}
          style={[styles.adminBanner, { backgroundColor: palette.primaryDark }]}
        >
          <View style={styles.adminBannerLeft}>
            <Ionicons name="shield-checkmark" size={24} color="#7DD3C0" />
            <View style={{ flex: 1 }}>
              <Text style={styles.adminBannerTitle}>Painel de Administração</Text>
              <Text style={styles.adminBannerSub}>
                Gerir ocorrências, reservas, artistas, utilizadores e spots
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
        </Pressable>
      ) : null}

      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: palette.text }]}>Dados Pessoais</Text>

        {user ? <DadosPessoais key={user.id_utilizador} user={user} /> : null}
      </View>

      {user && user.tipo !== 'admin' ? (
        <LicencaCard licenca={user.artista ?? null} categorias={categorias} />
      ) : null}

      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: palette.text }]}>Artistas que Segues</Text>

        {erro ? (
          <Text style={{ color: palette.danger, fontSize: 13 }}>{erro}</Text>
        ) : followedArtists.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: palette.surfaceMuted }]}>
            <Text style={{ color: palette.textMuted, fontSize: 13 }}>
              Ainda não segues nenhum artista. Explora a lista de artistas para acompanhares os
              teus favoritos!
            </Text>
          </View>
        ) : (
          <View style={styles.followedList}>
            {followedArtists.map((artist) => {
              return (
                <View
                  key={artist.id_utilizador}
                  style={[
                    styles.followedItem,
                    { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.followedLeft}>
                    <View style={[styles.followedAvatar, { backgroundColor: palette.accentSoft }]}>
                      <Ionicons name="musical-notes" size={18} color={palette.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: palette.text, fontWeight: '700', fontSize: 14 }}>
                        {artist.nome_utilizador}
                      </Text>
                      <Text style={{ color: palette.tealText, fontSize: 12, fontWeight: '600' }}>
                        {getCategoryName(artist.categoria_id)}
                      </Text>
                    </View>
                  </View>

                  <Pressable
                    onPress={() => handleUnfollow(artist.id_artista)}
                    accessibilityLabel={`Deixar de seguir ${artist.nome_utilizador}`}
                    style={[styles.unfollowBtn, { backgroundColor: palette.dangerSoft }]}
                  >
                    <Ionicons name="person-remove-outline" size={18} color={palette.danger} />
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </View>

      <View
        style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}
      >
        <Text style={[styles.cardTitle, { color: palette.text }]}>Alterar Password</Text>
        <AlterarPassword />
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: palette.text }]}>Definições da App</Text>

        <View style={styles.switchRow}>
          <View>
            <Text style={{ color: palette.text, fontWeight: '600', fontSize: 14 }}>
              Modo Escuro
            </Text>
            <Text style={{ color: palette.textMuted, fontSize: 12 }}>
              Alternar aparência clara / escura
            </Text>
          </View>
          <Switch
            value={isDark}
            onValueChange={setDarkMode}
            trackColor={{ false: '#CBD5E1', true: palette.primary }}
            thumbColor="#FFFFFF"
          />
        </View>

      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  logoutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  adminBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  adminBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  adminBannerTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  adminBannerSub: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    marginTop: 2,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 14,
  },
  emptyBox: {
    padding: 14,
    borderRadius: 10,
  },
  followedList: {
    gap: 10,
  },
  followedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  followedLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  followedAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unfollowBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
});
