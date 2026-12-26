import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  atualizarRegrasGlobais,
  atualizarSpot,
  criarSpot,
  guardarRegrasSpot,
  listarSpots,
  obterRegrasGlobais,
  obterRegrasSpot,
} from '../api/spotlight';
import { useTheme } from '../context/ThemeContext';
import { useDados } from '../hooks/useDados';
import { Categoria, RegrasGlobais, Spot } from '../types/models';
import { mensagemDeErro } from '../utils/errors';
import { Alerta } from './Alerta';
import { DateTimeField } from './DateTimeField';
import { FormField } from './FormField';
import { FormModal } from './FormModal';

const CAMPOS_GLOBAIS: { campo: keyof RegrasGlobais; label: string }[] = [
  { campo: 'ruido_max_db', label: 'Ruído máximo (dB)' },
  { campo: 'duracao_min_min', label: 'Duração mínima (min)' },
  { campo: 'duracao_max_min', label: 'Duração máxima (min)' },
  { campo: 'antecedencia_reserva_horas', label: 'Antecedência (horas)' },
];

const FORM_VAZIO = {
  id_spot: null as number | null,
  localizacao: '',
  latitude: '',
  longitude: '',
  abertura: '09:00',
  fecho: '20:00',
  ruido_max_db: '',
  duracao_max_min: '',
  observacoes: '',
  categorias_permitidas: [] as number[],
};

function paraNumero(texto: string, campo: string): number {
  const valor = Number(texto.trim().replace(',', '.'));
  if (!texto.trim() || !Number.isFinite(valor)) throw new Error(`${campo}: indica um número.`);
  return valor;
}

function paraInteiro(texto: string, campo: string): number {
  const valor = paraNumero(texto, campo);
  if (!Number.isInteger(valor)) throw new Error(`${campo}: indica um número inteiro.`);
  return valor;
}

// Um campo vazio segue a regra geral.
const inteiroOuNulo = (texto: string, campo: string) =>
  texto.trim() ? paraInteiro(texto, campo) : null;

const VAZIO = { spots: [] as Spot[], globais: null as RegrasGlobais | null };

async function obterDados(): Promise<typeof VAZIO> {
  const [spots, globais] = await Promise.all([
    listarSpots({ inativos: true }),
    obterRegrasGlobais(),
  ]);
  return { spots, globais };
}

interface GerirSpotsProps {
  categorias: Categoria[];
}

export function GerirSpots({ categorias }: GerirSpotsProps) {
  const { palette } = useTheme();
  const [formGlobais, setFormGlobais] = useState<Record<string, string>>({});
  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState(FORM_VAZIO);
  const [aGuardar, setAGuardar] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

  const alterar = (dados: Partial<typeof FORM_VAZIO>) => setForm((f) => ({ ...f, ...dados }));

  const {
    dados,
    erro: erroAoCarregar,
    aCarregar,
    recarregar,
  } = useDados<{ spots: Spot[]; globais: RegrasGlobais | null }>(obterDados, VAZIO);
  const { spots, globais } = dados;

  // Corre uma operação, mostra o resultado e atualiza a lista.
  const executar = async (operacao: () => Promise<void>, sucesso: string): Promise<boolean> => {
    setErro('');
    setAviso('');
    setAGuardar(true);
    try {
      await operacao();
      await recarregar();
      setAviso(sucesso);
      return true;
    } catch (err) {
      setErro(mensagemDeErro(err));
      return false;
    } finally {
      setAGuardar(false);
    }
  };

  const abrirNovo = () => {
    setErro('');
    setAviso('');
    setForm(FORM_VAZIO);
    setAberto(true);
  };

  const abrirEdicao = async (spot: Spot) => {
    setErro('');
    setAviso('');
    try {
      const regras = await obterRegrasSpot(spot.id_spot);
      setForm({
        id_spot: spot.id_spot,
        localizacao: spot.localizacao,
        latitude: String(spot.latitude),
        longitude: String(spot.longitude),
        abertura: spot.abertura.slice(0, 5),
        fecho: spot.fecho.slice(0, 5),
        ruido_max_db: regras.ruido_max_db?.toString() ?? '',
        duracao_max_min: regras.duracao_max_min?.toString() ?? '',
        observacoes: regras.observacoes ?? '',
        categorias_permitidas: regras.categorias_permitidas,
      });
      setAberto(true);
    } catch (err) {
      setErro(mensagemDeErro(err));
    }
  };

  const guardar = async () => {
    const guardou = await executar(async () => {
      if (!form.localizacao.trim()) throw new Error('O local é obrigatório.');
      const dados = {
        localizacao: form.localizacao.trim(),
        latitude: paraNumero(form.latitude, 'Latitude'),
        longitude: paraNumero(form.longitude, 'Longitude'),
        abertura: form.abertura,
        fecho: form.fecho,
      };
      const regras = {
        ruido_max_db: inteiroOuNulo(form.ruido_max_db, 'Ruído máximo'),
        duracao_max_min: inteiroOuNulo(form.duracao_max_min, 'Duração máxima'),
        observacoes: form.observacoes.trim() || null,
        categorias_permitidas: form.categorias_permitidas,
      };

      let idSpot = form.id_spot;
      if (idSpot) {
        await atualizarSpot(idSpot, dados);
      } else {
        idSpot = (await criarSpot(dados)).id_spot;
        // Fica com o ID: se as regras falharem, voltar a guardar não cria outro spot.
        alterar({ id_spot: idSpot });
      }
      await guardarRegrasSpot(idSpot, regras);
    }, 'Spot guardado com sucesso.');
    if (guardou) setAberto(false);
  };

  const desativar = (spot: Spot) =>
    Alert.alert(
      'Desativar spot',
      `Desativar o spot "${spot.localizacao}"? Deixa de aceitar reservas novas.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Desativar',
          style: 'destructive',
          onPress: () =>
            void executar(() => atualizarSpot(spot.id_spot, { ativo: false }), 'Spot desativado.'),
        },
      ],
    );

  const reativar = (spot: Spot) =>
    executar(() => atualizarSpot(spot.id_spot, { ativo: true }), 'Spot reativado.');

  // Só o que foi escrito; o resto mostra o valor guardado.
  const valorGlobal = (campo: keyof RegrasGlobais) =>
    formGlobais[campo] ?? String(globais?.[campo] ?? '');

  const guardarGlobais = () =>
    executar(async () => {
      const valores = Object.fromEntries(
        CAMPOS_GLOBAIS.map(({ campo, label }) => [campo, paraInteiro(valorGlobal(campo), label)]),
      ) as unknown as RegrasGlobais;
      await atualizarRegrasGlobais(valores);
      setFormGlobais({});
    }, 'Regras gerais atualizadas.');

  const alternarCategoria = (id: number) =>
    alterar({
      categorias_permitidas: form.categorias_permitidas.includes(id)
        ? form.categorias_permitidas.filter((c) => c !== id)
        : [...form.categorias_permitidas, id],
    });

  if (aCarregar) {
    return <ActivityIndicator size="large" color={palette.action} style={{ marginTop: 32 }} />;
  }

  const cartao = { backgroundColor: palette.card, borderColor: palette.border };

  return (
    <View style={styles.body}>
      <Pressable onPress={abrirNovo} style={[styles.button, { backgroundColor: palette.action }]}>
        <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
        <Text style={styles.buttonText}>Novo spot</Text>
      </Pressable>

      <Alerta texto={aberto ? '' : erro || erroAoCarregar} />
      <Alerta texto={aviso} tipo="sucesso" />

      {spots.length === 0 ? (
        <Text style={[styles.empty, { color: palette.textMuted }]}>
          Nenhum spot registado de momento.
        </Text>
      ) : null}

      {spots.map((spot) => (
        <View key={spot.id_spot} style={[styles.item, cartao]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.itemTitle, { color: palette.text }]}>
              {spot.localizacao}{' '}
              <Text style={{ color: palette.textMuted, fontWeight: '400' }}>#{spot.id_spot}</Text>
            </Text>
            <Text style={[styles.itemSub, { color: palette.textMuted }]}>
              {spot.abertura.slice(0, 5)} - {spot.fecho.slice(0, 5)} ·{' '}
              <Text style={{ color: spot.ativo ? palette.tealText : palette.textMuted }}>
                {spot.ativo ? 'Ativo' : 'Inativo'}
              </Text>
            </Text>
          </View>
          <Pressable
            onPress={() => void abrirEdicao(spot)}
            accessibilityLabel={`Editar spot ${spot.id_spot}`}
            style={[styles.iconBtn, { backgroundColor: palette.surfaceMuted }]}
          >
            <Ionicons name="pencil-outline" size={16} color={palette.primary} />
          </Pressable>
          <Pressable
            onPress={() => (spot.ativo ? desativar(spot) : void reativar(spot))}
            accessibilityLabel={`${spot.ativo ? 'Desativar' : 'Reativar'} spot ${spot.id_spot}`}
            style={[styles.iconBtn, { backgroundColor: palette.surfaceMuted }]}
          >
            <Ionicons
              name={spot.ativo ? 'close-circle-outline' : 'refresh-outline'}
              size={18}
              color={spot.ativo ? palette.danger : palette.success}
            />
          </Pressable>
        </View>
      ))}

      {globais ? (
        <View style={[styles.card, cartao]}>
          <Text style={[styles.cardTitle, { color: palette.text }]}>
            Regras gerais (todos os spots)
          </Text>
          {CAMPOS_GLOBAIS.map(({ campo, label }) => (
            <FormField
              key={campo}
              label={label}
              keyboardType="number-pad"
              value={valorGlobal(campo)}
              onChangeText={(texto) => setFormGlobais((f) => ({ ...f, [campo]: texto }))}
            />
          ))}
          <Pressable
            onPress={() => void guardarGlobais()}
            disabled={aGuardar}
            style={[
              styles.button,
              { backgroundColor: palette.action, opacity: aGuardar ? 0.5 : 1 },
            ]}
          >
            <Text style={styles.buttonText}>Guardar regras gerais</Text>
          </Pressable>
        </View>
      ) : null}

      <FormModal
        visible={aberto}
        title={form.id_spot ? `EDITAR SPOT #${form.id_spot}` : 'NOVO SPOT'}
        error={erro}
        submitting={aGuardar}
        confirmLabel="Guardar"
        cancelLabel="Fechar"
        onConfirm={() => void guardar()}
        onClose={() => {
          setErro('');
          setAberto(false);
        }}
      >
        <FormField
          label="Local"
          maxLength={255}
          value={form.localizacao}
          onChangeText={(localizacao) => alterar({ localizacao })}
        />
        <View style={styles.row}>
          <View style={styles.half}>
            <FormField
              label="Latitude"
              placeholder="41.14850"
              keyboardType="numbers-and-punctuation"
              value={form.latitude}
              onChangeText={(latitude) => alterar({ latitude })}
            />
          </View>
          <View style={styles.half}>
            <FormField
              label="Longitude"
              placeholder="-8.60629"
              keyboardType="numbers-and-punctuation"
              value={form.longitude}
              onChangeText={(longitude) => alterar({ longitude })}
            />
          </View>
        </View>
        <View style={styles.row}>
          <View style={styles.half}>
            <DateTimeField
              label="Abertura"
              mode="time"
              halfHours
              value={form.abertura}
              onChange={(abertura) => alterar({ abertura })}
            />
          </View>
          <View style={styles.half}>
            <DateTimeField
              label="Fecho"
              mode="time"
              halfHours
              value={form.fecho}
              onChange={(fecho) => alterar({ fecho })}
            />
          </View>
        </View>

        <Text style={[styles.cardTitle, styles.rulesTitle, { color: palette.text }]}>
          Regras deste spot
        </Text>
        <Text style={[styles.rulesHelp, { color: palette.textMuted }]}>
          Um campo vazio segue a regra geral.
        </Text>
        <View style={styles.row}>
          <View style={styles.half}>
            <FormField
              label="Ruído máx. (dB)"
              placeholder={globais?.ruido_max_db.toString()}
              keyboardType="number-pad"
              value={form.ruido_max_db}
              onChangeText={(ruido_max_db) => alterar({ ruido_max_db })}
            />
          </View>
          <View style={styles.half}>
            <FormField
              label="Duração máx. (min)"
              placeholder={globais?.duracao_max_min.toString()}
              keyboardType="number-pad"
              value={form.duracao_max_min}
              onChangeText={(duracao_max_min) => alterar({ duracao_max_min })}
            />
          </View>
        </View>
        <FormField
          label="Observações"
          multiline
          maxLength={500}
          value={form.observacoes}
          onChangeText={(observacoes) => alterar({ observacoes })}
        />
        <Text style={[styles.checkTitle, { color: palette.textSecondary }]}>
          Artes permitidas (nenhuma escolhida = todas)
        </Text>
        {categorias.map((categoria) => {
          const escolhida = form.categorias_permitidas.includes(categoria.categoria_id);
          return (
            <Pressable
              key={categoria.categoria_id}
              onPress={() => alternarCategoria(categoria.categoria_id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: escolhida }}
              style={styles.checkRow}
            >
              <Ionicons
                name={escolhida ? 'checkbox' : 'square-outline'}
                size={20}
                color={palette.action}
              />
              <Text style={{ color: palette.textSecondary, fontSize: 14, flex: 1 }}>
                {categoria.nome_categoria}
              </Text>
            </Pressable>
          );
        })}
      </FormModal>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: 10 },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
  },
  buttonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  empty: { textAlign: 'center', padding: 24, fontSize: 14 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  itemTitle: { fontSize: 15, fontWeight: '700' },
  itemSub: { fontSize: 12, marginTop: 3 },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, marginTop: 8 },
  cardTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  rulesTitle: { marginTop: 8, marginBottom: 2 },
  rulesHelp: { fontSize: 12, marginBottom: 10 },
  checkTitle: { fontSize: 13, fontWeight: '600', marginBottom: 4 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7 },
});
