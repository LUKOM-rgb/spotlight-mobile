import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { Alerta } from './Alerta';

interface FormModalProps {
  visible: boolean;
  title: string;
  error?: string;
  submitting?: boolean;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
  children?: React.ReactNode;
}

export function FormModal({
  visible,
  title,
  error = '',
  submitting = false,
  confirmLabel,
  cancelLabel = 'Cancelar',
  danger = false,
  onConfirm,
  onClose,
  children,
}: FormModalProps) {
  const { palette } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Fechar janela"
        />
        <View style={[styles.card, { backgroundColor: palette.card }]}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={[styles.title, { color: palette.tealText }]}>{title}</Text>
            <Alerta texto={error} />
            {children}
            <View style={styles.actions}>
              <Pressable
                onPress={onClose}
                style={[styles.btn, { borderColor: palette.border, borderWidth: 1 }]}
              >
                <Text style={{ color: palette.textSecondary, fontWeight: '600' }}>
                  {cancelLabel}
                </Text>
              </Pressable>
              <Pressable
                onPress={onConfirm}
                disabled={submitting}
                style={[
                  styles.btn,
                  {
                    backgroundColor: danger ? palette.danger : palette.action,
                    opacity: submitting ? 0.6 : 1,
                  },
                ]}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{confirmLabel}</Text>
                )}
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  card: { borderRadius: 16, padding: 18, maxHeight: '90%' },
  title: { fontSize: 18, fontWeight: '300', letterSpacing: 2, marginBottom: 14 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 8 },
  btn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    minWidth: 90,
    alignItems: 'center',
  },
});
