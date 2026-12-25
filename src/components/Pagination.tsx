import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface PaginationProps {
  page: number;
  total: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, total, onChange }: PaginationProps) {
  const { palette } = useTheme();
  if (total <= 1) return null;

  const box = { backgroundColor: palette.card, borderColor: palette.border };
  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => onChange(page - 1)}
        disabled={page === 1}
        accessibilityLabel="Página anterior"
        style={[styles.btn, box, { opacity: page === 1 ? 0.5 : 1 }]}
      >
        <Ionicons name="chevron-back" size={18} color={palette.text} />
      </Pressable>
      {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
        <Pressable
          key={n}
          onPress={() => onChange(n)}
          accessibilityLabel={`Página ${n}`}
          accessibilityState={{ selected: n === page }}
          style={[
            styles.btn,
            n === page
              ? { backgroundColor: palette.action, borderColor: palette.action }
              : box,
          ]}
        >
          <Text
            style={{
              color: n === page ? '#FFFFFF' : palette.textSecondary,
              fontWeight: '700',
              fontSize: 13,
            }}
          >
            {n}
          </Text>
        </Pressable>
      ))}
      <Pressable
        onPress={() => onChange(page + 1)}
        disabled={page === total}
        accessibilityLabel="Página seguinte"
        style={[styles.btn, box, { opacity: page === total ? 0.5 : 1 }]}
      >
        <Ionicons name="chevron-forward" size={18} color={palette.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
  },
  btn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
