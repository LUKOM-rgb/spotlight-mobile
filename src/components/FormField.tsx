import React from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface FormFieldProps extends TextInputProps {
  label: string;
  help?: string;
}

export function FormField({ label, help, style, ...inputProps }: FormFieldProps) {
  const { palette } = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: palette.textSecondary }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={palette.textMuted}
        style={[
          styles.input,
          { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
          style,
        ]}
        {...inputProps}
      />
      {help ? <Text style={[styles.help, { color: palette.textMuted }]}>{help}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  help: { fontSize: 11, marginTop: 4 },
});
