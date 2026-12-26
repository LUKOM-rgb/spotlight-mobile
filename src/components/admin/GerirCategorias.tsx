import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { atualizarCategoria, criarCategoria } from '../../api/spotlight';
import { useTheme } from '../../context/ThemeContext';
import { Categoria } from '../../types/models';
import { mensagemDeErro } from '../../utils/errors';
import { Alerta } from '../Alerta';
import { BotaoAcao } from '../BotaoAcao';
import { FormField } from '../FormField';
import { FormModal } from '../FormModal';

interface GerirCategoriasProps {
  categorias: Categoria[];
  onUpdated: () => Promise<void>;
}

export function GerirCategorias({ categorias, onUpdated }: GerirCategoriasProps) {
  const { palette } = useTheme();
  const [alvo, setAlvo] = useState<Categoria | 'nova' | null>(null);
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [aGuardar, setAGuardar] = useState(false);

  const abrir = (categoria: Categoria | 'nova') => {
    setErro('');
    setAviso('');
    setNome(categoria === 'nova' ? '' : categoria.nome_categoria);
    setAlvo(categoria);
  };

  const executar = async (operacao: () => Promise<void>, sucesso: string) => {
    setErro('');
    setAviso('');
    setAGuardar(true);
    try {
      await operacao();
      await onUpdated();
      setAlvo(null);
      setAviso(sucesso);
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setAGuardar(false);
    }
  };

  const guardar = () => {
    const novoNome = nome.trim();
    if (!alvo) return;
    if (!novoNome) {
      setErro('O nome da categoria é obrigatório.');
      return;
    }
    void executar(
      () =>
        alvo === 'nova'
          ? criarCategoria(novoNome)
          : atualizarCategoria(alvo.categoria_id, { nome_categoria: novoNome }),
      'Categoria guardada com sucesso.',
    );
  };

  return (
    <View style={styles.body}>
      <BotaoAcao label="Nova categoria" onPress={() => abrir('nova')} />
      <Alerta texto={alvo ? '' : erro} />
      <Alerta texto={aviso} tipo="sucesso" />

      {categorias.map((categoria) => (
        <View
          key={categoria.categoria_id}
          style={[styles.item, { backgroundColor: palette.card, borderColor: palette.border }]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.nome, { color: palette.text }]}>{categoria.nome_categoria}</Text>
            <Text
              style={{ color: categoria.ativa ? palette.tealText : palette.textMuted, fontSize: 12 }}
            >
              {categoria.ativa ? 'Ativa' : 'Inativa'}
            </Text>
          </View>
          <Pressable
            onPress={() => abrir(categoria)}
            accessibilityLabel={`Editar categoria ${categoria.nome_categoria}`}
            style={[styles.iconBtn, { backgroundColor: palette.surfaceMuted }]}
          >
            <Ionicons name="pencil-outline" size={16} color={palette.primary} />
          </Pressable>
          <Pressable
            onPress={() =>
              void executar(
                () => atualizarCategoria(categoria.categoria_id, { ativa: !categoria.ativa }),
                categoria.ativa ? 'Categoria desativada.' : 'Categoria reativada.',
              )
            }
            disabled={aGuardar}
            accessibilityLabel={`${categoria.ativa ? 'Desativar' : 'Reativar'} categoria ${categoria.nome_categoria}`}
            style={[styles.iconBtn, { backgroundColor: palette.surfaceMuted }]}
          >
            <Ionicons
              name={categoria.ativa ? 'close-circle-outline' : 'refresh-outline'}
              size={18}
              color={categoria.ativa ? palette.danger : palette.success}
            />
          </Pressable>
        </View>
      ))}

      <FormModal
        visible={alvo !== null}
        title={alvo === 'nova' ? 'NOVA CATEGORIA' : 'EDITAR CATEGORIA'}
        error={erro}
        submitting={aGuardar}
        confirmLabel="Guardar"
        onConfirm={guardar}
        onClose={() => {
          setErro('');
          setAlvo(null);
        }}
      >
        <FormField label="Nome da categoria" maxLength={100} value={nome} onChangeText={setNome} />
      </FormModal>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: 10 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  nome: { fontSize: 15, fontWeight: '700' },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
