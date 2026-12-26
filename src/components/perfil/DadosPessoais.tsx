import React, { useState } from 'react';
import { atualizarPerfil } from '../../api/spotlight';
import { useAuth } from '../../context/AuthContext';
import { Utilizador } from '../../types/models';
import { mensagemDeErro } from '../../utils/errors';
import { Alerta } from '../Alerta';
import { BotaoAcao } from '../BotaoAcao';
import { FormField } from '../FormField';

export function DadosPessoais({ user }: { user: Utilizador }) {
  const { fetchUser, changeEmail } = useAuth();
  const [nome, setNome] = useState(user.nome_utilizador);
  const [email, setEmail] = useState(user.email);
  const [telemovel, setTelemovel] = useState(user.numero_telemovel ?? '');
  const [aviso, setAviso] = useState('');
  const [erro, setErro] = useState('');
  const [aGuardar, setAGuardar] = useState(false);

  const guardar = async () => {
    const novoEmail = email.trim().toLowerCase();
    const novoTelemovel = telemovel.trim();
    setAviso('');
    setErro('');
    if (!nome.trim() || !novoEmail) {
      setErro('O nome de utilizador e o email são obrigatórios.');
      return;
    }
    if (novoTelemovel && !/^\d{9}$/.test(novoTelemovel)) {
      setErro('O número de telemóvel tem de ter exatamente 9 dígitos.');
      return;
    }
    setAGuardar(true);
    try {
      await atualizarPerfil(user.id_utilizador, {
        nome_utilizador: nome.trim(),
        numero_telemovel: novoTelemovel || null,
      });
      const porConfirmar = novoEmail !== user.email && (await changeEmail(novoEmail));
      await fetchUser();
      setAviso(
        porConfirmar
          ? 'Perfil atualizado. O email só muda depois de abrires o link de confirmação.'
          : 'Perfil atualizado com sucesso!',
      );
    } catch (err) {
      setErro(mensagemDeErro(err, 'Erro ao atualizar perfil.'));
    } finally {
      setAGuardar(false);
    }
  };

  return (
    <>
      <Alerta texto={erro} />
      <Alerta texto={aviso} tipo="sucesso" />
      <FormField label="Nome de Utilizador:" maxLength={255} value={nome} onChangeText={setNome} />
      <FormField
        label="E-mail:"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <FormField
        label="Telemóvel:"
        value={telemovel}
        onChangeText={setTelemovel}
        keyboardType="phone-pad"
        maxLength={9}
      />
      <BotaoAcao label="Guardar Alterações" onPress={() => void guardar()} aGuardar={aGuardar} />
    </>
  );
}
