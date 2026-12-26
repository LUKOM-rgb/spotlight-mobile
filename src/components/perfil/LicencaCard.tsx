import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { pedirLicenca } from '../../api/spotlight';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Artista, Categoria, EstadoLicenca } from '../../types/models';
import { mensagemDeErro } from '../../utils/errors';
import { formatDatePt, formatIsoDate } from '../../utils/formatters';
import { Alerta } from '../Alerta';
import { BotaoAcao } from '../BotaoAcao';
import { DateTimeField } from '../DateTimeField';
import { FormField } from '../FormField';
import { SelectModal } from '../SelectModal';

const ESTADOS: Record<EstadoLicenca, string> = {
  pendente: 'A aguardar aprovação da Autarquia',
  aprovada: 'Aprovada: podes reservar',
  rejeitada: 'Rejeitada',
  revogada: 'Revogada',
};

const RESPOSTAS: Record<EstadoLicenca, string> = {
  pendente: 'Pedido enviado. Podes reservar quando a Autarquia aprovar a tua licença.',
  aprovada: 'Licença atualizada com sucesso!',
  rejeitada: 'Dados guardados. Para um novo pedido, altera o número ou a validade da licença.',
  revogada: '',
};

interface LicencaCardProps {
  licenca: Artista | null;
  categorias: Categoria[];
}

export function LicencaCard({ licenca, categorias }: LicencaCardProps) {
  const { palette } = useTheme();
  const { fetchUser } = useAuth();
  const [aEditar, setAEditar] = useState(false);
  const [numero, setNumero] = useState('');
  const [validade, setValidade] = useState('');
  const [categoriaId, setCategoriaId] = useState<number | null>(null);
  const [aviso, setAviso] = useState('');
  const [erro, setErro] = useState('');
  const [aGuardar, setAGuardar] = useState(false);

  const abrirEdicao = () => {
    if (!licenca) return;
    setAviso('');
    setErro('');
    setNumero(licenca.numero_licenca);
    setValidade(licenca.validade_licenca);
    setCategoriaId(licenca.categoria_id);
    setAEditar(true);
  };

  const guardar = async () => {
    setAviso('');
    setErro('');
    if (!numero.trim() || !validade || !categoriaId) {
      setErro('Preenche o número da licença, validade e categoria.');
      return;
    }
    if (!/^LIC-.+/.test(numero.trim())) {
      setErro('O número de licença tem de começar por "LIC-".');
      return;
    }
    if (validade < formatIsoDate(new Date())) {
      setErro('A validade da licença não pode já ter passado.');
      return;
    }
    setAGuardar(true);
    try {
      const { estado_licenca } = await pedirLicenca({
        numero_licenca: numero.trim(),
        validade_licenca: validade,
        categoria_id: categoriaId,
      });
      await fetchUser();
      setAEditar(false);
      setAviso(RESPOSTAS[estado_licenca]);
    } catch (err) {
      setErro(mensagemDeErro(err, 'Erro ao submeter pedido.'));
    } finally {
      setAGuardar(false);
    }
  };

  const recusada = licenca && ['rejeitada', 'revogada'].includes(licenca.estado_licenca);
  const expirada = licenca && licenca.validade_licenca < formatIsoDate(new Date());
  const categoria = categorias.find((c) => c.categoria_id === licenca?.categoria_id);
  const linhas = licenca
    ? [
        { label: 'Número', valor: licenca.numero_licenca },
        { label: 'Categoria', valor: categoria?.nome_categoria },
        {
          label: 'Válida até',
          valor: formatDatePt(licenca.validade_licenca) + (expirada ? ' (expirada)' : ''),
        },
        { label: 'Estado', valor: ESTADOS[licenca.estado_licenca] },
        { label: 'Motivo', valor: recusada ? licenca.motivo_estado : null },
      ].filter(({ valor }) => valor)
    : [];

  return (
    <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.action }]}>
      {licenca ? (
        <Text style={[styles.titulo, { color: palette.text }]}>A minha licença</Text>
      ) : (
        <>
          <Text style={[styles.convite, { color: palette.tealText }]}>Queres atuar nas ruas?</Text>
          <Text style={[styles.conviteSub, { color: palette.textMuted }]}>
            Regista a tua licença para te tornares um Artista Oficial Spotlight.
          </Text>
        </>
      )}

      <Alerta texto={aviso} tipo="sucesso" />
      <Alerta texto={erro} />

      {linhas.map(({ label, valor }) => (
        <View key={label} style={styles.linha}>
          <Text style={[styles.label, { color: palette.textSecondary }]}>{label}</Text>
          <Text
            style={{ color: label === 'Estado' ? palette.tealText : palette.text, fontSize: 14 }}
          >
            {valor}
          </Text>
        </View>
      ))}

      {licenca?.estado_licenca === 'revogada' ? (
        <Text style={{ color: palette.textMuted, fontSize: 13 }}>
          Contacta a Autarquia para voltares a ter licença.
        </Text>
      ) : null}

      {licenca && !aEditar && licenca.estado_licenca !== 'revogada' ? (
        <BotaoAcao label="Atualizar licença" onPress={abrirEdicao} />
      ) : null}

      {!licenca || aEditar ? (
        <>
          <FormField
            label="Número da Licença:"
            value={numero}
            onChangeText={setNumero}
            placeholder="Ex: LIC-12345"
            autoCapitalize="characters"
            maxLength={255}
            help={
              licenca
                ? 'Mudar o número ou a validade volta a exigir a aprovação da Autarquia.'
                : 'A licença deve começar obrigatoriamente por "LIC-".'
            }
          />
          <DateTimeField
            label="Validade da Licença:"
            mode="date"
            value={validade}
            onChange={setValidade}
          />
          <SelectModal
            label="Categoria de Atuação:"
            placeholder="Seleciona uma categoria..."
            options={categorias
              .filter((c) => c.ativa)
              .map((c) => ({ label: c.nome_categoria, value: c.categoria_id }))}
            selectedValue={categoriaId}
            onSelect={setCategoriaId}
          />
          <BotaoAcao
            label={licenca ? 'Guardar licença' : 'Tornar-me Artista'}
            onPress={() => void guardar()}
            aGuardar={aGuardar}
          />
          {licenca ? (
            <Pressable
              onPress={() => {
                setErro('');
                setAEditar(false);
              }}
              accessibilityRole="button"
              style={styles.cancelar}
            >
              <Text style={{ color: palette.textSecondary, fontWeight: '600' }}>Cancelar</Text>
            </Pressable>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 16 },
  titulo: { fontSize: 17, fontWeight: '700', marginBottom: 14 },
  convite: { fontSize: 18, fontWeight: '700', textAlign: 'center', marginBottom: 4 },
  conviteSub: { fontSize: 13, textAlign: 'center', marginBottom: 14 },
  linha: { marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 2 },
  cancelar: { alignItems: 'center', paddingVertical: 12 },
});
