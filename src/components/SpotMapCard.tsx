import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Region } from 'react-native-maps';
import { useTheme } from '../context/ThemeContext';
import { Spot } from '../types/models';
import { getSpotStatus } from '../utils/formatters';
import { BotaoAcao } from './BotaoAcao';

interface SpotMapCardProps {
  spots: Spot[];
  loading?: boolean;
  error?: string;
  selectedId: number | null;
  onSpotSelected: (spotId: number | null) => void;
  onReservar?: (spotId: number) => void;
}

const PORTO_REGION: Region = {
  latitude: 41.1579,
  longitude: -8.6291,
  latitudeDelta: 0.045,
  longitudeDelta: 0.045,
};

export function SpotMapCard({
  spots,
  loading = false,
  error = '',
  selectedId,
  onSpotSelected,
  onReservar,
}: SpotMapCardProps) {
  const { palette } = useTheme();
  const mapRef = useRef<MapView | null>(null);
  const selectedSpot = spots.find((s) => s.id_spot === selectedId);

  const validSpots = spots.filter(
    (s) => Number.isFinite(Number(s.latitude)) && Number.isFinite(Number(s.longitude)),
  );

  const latitude = selectedSpot?.latitude;
  const longitude = selectedSpot?.longitude;

  useEffect(() => {
    if (latitude === undefined || longitude === undefined) return;
    mapRef.current?.animateToRegion(
      {
        latitude: Number(latitude),
        longitude: Number(longitude),
        latitudeDelta: 0.015,
        longitudeDelta: 0.015,
      },
      350,
    );
  }, [latitude, longitude]);

  const centro = selectedSpot ?? validSpots[0];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.card,
          borderColor: palette.border,
        },
      ]}
    >
      <View style={styles.mapContainer}>
        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={palette.primary} />
            <Text style={[styles.helperText, { color: palette.textMuted }]}>
              A carregar mapa de spots...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.centerBox}>
            <Ionicons name="alert-circle-outline" size={28} color={palette.danger} />
            <Text style={[styles.helperText, { color: palette.danger }]}>{error}</Text>
          </View>
        ) : (
          <MapView
            ref={mapRef}
            style={styles.map}
            initialRegion={
              centro
                ? {
                    latitude: Number(centro.latitude),
                    longitude: Number(centro.longitude),
                    latitudeDelta: 0.045,
                    longitudeDelta: 0.045,
                  }
                : PORTO_REGION
            }
          >
            {validSpots.map((spot) => {
              const isSelected = selectedSpot?.id_spot === spot.id_spot;
              return (
                <Marker
                  key={spot.id_spot}
                  coordinate={{
                    latitude: Number(spot.latitude),
                    longitude: Number(spot.longitude),
                  }}
                  title={`Spot #${spot.id_spot}`}
                  description={spot.localizacao}
                  pinColor={isSelected ? '#0B2027' : '#40798C'}
                  onPress={() => onSpotSelected(spot.id_spot)}
                />
              );
            })}
          </MapView>
        )}
      </View>

      {validSpots.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsRow}
        >
          {validSpots.map((spot) => {
            const isSelected = selectedSpot?.id_spot === spot.id_spot;
            return (
              <Pressable
                key={spot.id_spot}
                onPress={() => onSpotSelected(spot.id_spot)}
                style={[
                  styles.pill,
                  {
                    backgroundColor: isSelected ? palette.primary : palette.surfaceMuted,
                    borderColor: isSelected ? palette.primary : palette.border,
                  },
                ]}
              >
                <Ionicons
                  name="location"
                  size={14}
                  color={isSelected ? '#FFFFFF' : palette.primary}
                />
                <Text
                  style={{
                    color: isSelected ? '#FFFFFF' : palette.text,
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  Spot #{spot.id_spot} · {spot.localizacao}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {selectedSpot ? (
        <View
          style={[
            styles.detailBox,
            {
              backgroundColor: palette.surfaceMuted,
              borderColor: palette.border,
            },
          ]}
        >
          <View style={styles.detailHeader}>
            <Text style={[styles.detailTitle, { color: palette.text }]}>
              Spot #{selectedSpot.id_spot}
            </Text>
            <Pressable
              onPress={() => onSpotSelected(null)}
              accessibilityLabel="Fechar detalhes do spot"
              style={[styles.closeBtn, { backgroundColor: palette.card }]}
            >
              <Ionicons name="close" size={16} color={palette.textMuted} />
            </Pressable>
          </View>

          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={18} color={palette.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.detailPrimary, { color: palette.text }]}>
                {selectedSpot.localizacao}
              </Text>
              <Text style={[styles.detailSub, { color: palette.textMuted }]}>
                {selectedSpot.latitude}, {selectedSpot.longitude}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <Ionicons
              name="time-outline"
              size={18}
              color={getSpotStatus(selectedSpot) === 'open' ? palette.success : palette.danger}
            />
            <Text style={[styles.detailPrimary, { color: palette.text }]}>
              {getSpotStatus(selectedSpot) === 'open' ? 'Aberto' : 'Fechado'}:{' '}
              {selectedSpot.abertura.slice(0, 5)} - {selectedSpot.fecho.slice(0, 5)}
            </Text>
          </View>
          {onReservar ? (
            <BotaoAcao
              label="Reservar este spot"
              onPress={() => onReservar(selectedSpot.id_spot)}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  mapContainer: {
    height: 290,
    width: '100%',
  },
  map: {
    flex: 1,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 10,
  },
  helperText: {
    fontSize: 13,
    textAlign: 'center',
  },
  pillsRow: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  detailBox: {
    marginHorizontal: 12,
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailPrimary: {
    fontSize: 13,
    fontWeight: '600',
  },
  detailSub: {
    fontSize: 11,
  },
});
