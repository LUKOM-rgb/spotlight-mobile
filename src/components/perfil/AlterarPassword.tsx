import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { mensagemDeErro } from '../../utils/errors';
import { Alerta } from '../Alerta';
import { BotaoAcao } from '../BotaoAcao';
import { FormField } from '../FormField';

export function AlterarPassword() {
  const { changePassword } = useAuth();
  const [nova, setNova] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [aviso, setAviso] = useState('');
  const [erro, setErro] = useState('');
  const [aGuardar, setAGuardar] = useState(false);

  const guardar = async () => {
    setAviso('');
    setErro('');
    if (nova.length < 6) {
      setErro('A password deve ter pelo menos 6 caracteres.');
      return;
    }
    if (nova !== confirmacao) {
      setErro('As duas passwords não são iguais.');
      return;
    }
    setAGuardar(true);
    try {
      await changePassword(nova);
      setNova('');
      setConfirmacao('');
      setAviso('Password alterada com sucesso!');
    } catch (err) {
      setErro(mensagemDeErro(err, 'Não foi possível alterar a password.'));
    } finally {
      setAGuardar(false);
    }
  };

  return (
    <>
      <Alerta texto={erro} />
      <Alerta texto={aviso} tipo="sucesso" />
      <FormField
        label="Nova password:"
        value={nova}
        onChangeText={setNova}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        help="Mínimo de 6 caracteres."
      />
      <FormField
        label="Confirmar password:"
        value={confirmacao}
        onChangeText={setConfirmacao}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
      />
      <BotaoAcao label="Alterar Password" onPress={() => void guardar()} aGuardar={aGuardar} />
    </>
  );
}
