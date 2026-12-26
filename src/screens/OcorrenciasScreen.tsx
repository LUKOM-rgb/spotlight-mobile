import { Ionicons } from '@expo/vector-icons';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { listarOcorrencias, listarSpots, registarOcorrencia } from '../api/spotlight';
import { Alerta } from '../components/Alerta';
import { AppHeader } from '../components/AppHeader';
import { DateTimeField } from '../components/DateTimeField';
import { EstadoOcorrenciaBadge } from '../components/EstadoOcorrenciaBadge';
import { Pagination } from '../components/Pagination';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { SelectModal, SelectOption } from '../components/SelectModal';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useDados } from '../hooks/useDados';
import { usePaginacao } from '../hooks/usePaginacao';
import { MainTabParamList } from '../navigation/types';
import { Ocorrencia, Spot } from '../types/models';
import { mensagemDeErro } from '../utils/errors';
import { formatDatePt, formatIsoDate } from '../utils/formatters';

type Props = BottomTabScreenProps<MainTabParamList, 'Ocorrencias'>;

export function OcorrenciasScreen(_props: Props) {
  const { palette } = useTheme();
  const { user } = useAuth();

  const [selectedSpotId, setSelectedSpotId] = useState<number | null>(null);
  const [dataOcorrencia, setDataOcorrencia] = useState('');
  const [horaOcorrencia, setHoraOcorrencia] = useState('');
  const [descricao, setDescricao] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const idUtilizador = user?.id_utilizador;
  const obter = useCallback(async () => {
    const [spots, minhas] = await Promise.all([
      listarSpots(),
      idUtilizador ? listarOcorrencias({ id_utilizador: idUtilizador }) : [],
    ]);
    return { spots, minhas };
  }, [idUtilizador]);
  const { dados, erro, aAtualizar, atualizar, recarregar } = useDados(
    obter,
    { spots: [] as Spot[], minhas: [] as Ocorrencia[] },
    'Não foi possível carregar os spots e as tuas ocorrências.',
  );
  const spotsList = dados.spots;
  const pagina = usePaginacao(dados.minhas, 5);

  const spotOptions = useMemo<SelectOption<number>[]>(
    () =>
      spotsList.map((s) => ({
        value: s.id_spot,
        label: `Spot #${s.id_spot} — ${s.localizacao}`,
        subtitle: `Horário: ${s.abertura.slice(0, 5)} - ${s.fecho.slice(0, 5)}`,
      })),
    [spotsList],
  );

  const resetForm = () => {
    setSelectedSpotId(null);
    setDataOcorrencia('');
    setHoraOcorrencia('');
    setDescricao('');
    setErrorMessage('');
  };

  const handleSubmit = async () => {
    setSuccessMessage('');
    setErrorMessage('');

    if (!selectedSpotId) {
      setErrorMessage('Por favor, selecione o local da ocorrência (Spot).');
      return;
    }
    if (!dataOcorrencia) {
      setErrorMessage('A data da ocorrência é obrigatória.');
      return;
    }
    if (dataOcorrencia > formatIsoDate(new Date())) {
      setErrorMessage('A data da ocorrência não pode ser no futuro.');
      return;
    }
    if (!horaOcorrencia) {
      setErrorMessage('A hora da ocorrência é obrigatória.');
      return;
    }

    try {
      setSubmitting(true);
      await registarOcorrencia({
        id_spot: selectedSpotId,
        data_ocorrencia: dataOcorrencia,
        hora_ocorrencia: horaOcorrencia,
        descricao_ocorrencia: descricao.trim() || 'Sem descrição',
      });

      resetForm();
      setSuccessMessage('Ocorrência registada com sucesso!');
      pagina.setPagina(1);
      await recarregar();
    } catch (err) {
      setErrorMessage(
        mensagemDeErro(err, 'Erro ao registar a ocorrência.'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenWrapper keyboardAware refreshing={aAtualizar} onRefresh={() => void atualizar()}>
      <AppHeader title="Ocorrências" />

      <Text style={[styles.heading, { color: palette.primary }]}>REGISTO DE OCORRÊNCIA</Text>

      <Alerta texto={successMessage} tipo="sucesso" />
      <Alerta texto={errorMessage || erro} />

      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <View
          style={[
            styles.sessionBanner,
            {
              backgroundColor: user ? palette.surfaceMuted : palette.warningSoft,
              borderColor: user ? palette.border : palette.warning,
            },
          ]}
        >
          <Ionicons
            name="person-circle-outline"
            size={18}
            color={user ? palette.primary : palette.warning}
          />
          <Text style={{ color: palette.text, fontSize: 12, flex: 1 }}>
            {user
              ? `Sessão ativa como: ${user.email} (ID: ${user.id_utilizador})`
              : 'Nenhum utilizador autenticado detetado.'}
          </Text>
        </View>

        <SelectModal
          label="Spot da Ocorrência"
          placeholder="Selecione o spot"
          options={spotOptions}
          selectedValue={selectedSpotId}
          onSelect={setSelectedSpotId}
          iconName="location-outline"
        />

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <DateTimeField
              label="Data da Ocorrência"
              mode="date"
              value={dataOcorrencia}
              onChange={setDataOcorrencia}
            />
          </View>
          <View style={{ flex: 1 }}>
            <DateTimeField
              label="Hora da Ocorrência"
              mode="time"
              value={horaOcorrencia}
              onChange={setHoraOcorrencia}
            />
          </View>
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: palette.textSecondary }]}>
            Descrição da Ocorrência
          </Text>
          <TextInput
            value={descricao}
            onChangeText={setDescricao}
            multiline
            numberOfLines={4}
            maxLength={255}
            placeholder="Ex: O artista excedeu os limites de ruído estabelecidos após o fecho..."
            placeholderTextColor={palette.textMuted}
            textAlignVertical="top"
            style={[
              styles.textarea,
              {
                backgroundColor: palette.inputBg,
                borderColor: palette.border,
                color: palette.text,
              },
            ]}
          />
          <Text style={[styles.helper, { color: palette.textMuted }]}>
            Descreva detalhadamente o sucedido. Máx. 255 caracteres.
          </Text>
        </View>

        <View style={styles.btnRow}>
          <Pressable
            onPress={handleSubmit}
            disabled={submitting}
            style={[
              styles.submitBtn,
              { backgroundColor: palette.primary, opacity: submitting ? 0.6 : 1 },
            ]}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.submitText}>Registar Ocorrência</Text>
            )}
          </Pressable>

          <Pressable
            onPress={resetForm}
            style={[styles.resetBtn, { borderColor: palette.border }]}
          >
            <Text style={{ color: palette.textSecondary, fontWeight: '600', fontSize: 14 }}>
              Limpar
            </Text>
          </Pressable>
        </View>
      </View>

      <Text style={[styles.subheading, { color: palette.text }]}>As minhas ocorrências</Text>
      {dados.minhas.length === 0 ? (
        <Text style={{ color: palette.textMuted, fontSize: 13 }}>
          Ainda não registaste nenhuma ocorrência.
        </Text>
      ) : null}
      {pagina.itens.map((oc) => (
        <View
          key={oc.id_ocorrencia}
          style={[styles.item, { backgroundColor: palette.card, borderColor: palette.border }]}
        >
          <Text style={{ color: palette.text, fontSize: 14, fontWeight: '700' }}>
            {oc.descricao_ocorrencia || 'Sem descrição'}
          </Text>
          <Text style={{ color: palette.textMuted, fontSize: 12 }}>
            {oc.local_ocorrencia} · {formatDatePt(oc.data_ocorrencia)} às{' '}
            {oc.hora_ocorrencia.slice(0, 5)}
          </Text>
          <EstadoOcorrenciaBadge estado={oc.estado_ocorrencia} />
        </View>
      ))}
      <Pagination page={pagina.pagina} total={pagina.total} onChange={pagina.setPagina} />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  heading: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 1.5,
    textAlign: 'center',
    marginBottom: 14,
  },
  subheading: { fontSize: 17, fontWeight: '700', marginTop: 24, marginBottom: 12 },
  item: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 6, marginBottom: 10 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  sessionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  field: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  textarea: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    minHeight: 100,
    fontSize: 14,
  },
  helper: {
    fontSize: 11,
    marginTop: 4,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  submitBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  resetBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
});
