import { Image } from 'expo-image';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import { BrandColors, Elevation, IconSize, Radius, Spacing } from '@/constants/theme';
import type { Restaurant, RestaurantStatus } from '@/services/restaurants';
import { t } from '@/i18n';
import { formatDistance } from '@/utils/delivery-location';

export const restaurantStatusMeta: Record<RestaurantStatus, { label: string; tone: BadgeTone }> = {
  OPEN: {
    get label() {
      return t('Open');
    },
    tone: 'success',
  },
  BUSY: {
    get label() {
      return t('Busy');
    },
    tone: 'warning',
  },
  CLOSED: {
    get label() {
      return t('Closed');
    },
    tone: 'neutral',
  },
  SUSPENDED: {
    get label() {
      return t('Unavailable');
    },
    tone: 'danger',
  },
};

type RestaurantCardProps = {
  restaurant: Restaurant;
  onPress: (restaurant: Restaurant) => void;
};

/** Memoized so list re-renders (search typing, refresh) don't repaint unchanged cards. */
export const RestaurantCard = memo(function RestaurantCard({ restaurant, onPress }: RestaurantCardProps) {
  const status = restaurantStatusMeta[restaurant.status] ?? restaurantStatusMeta.CLOSED;
  const unavailable = restaurant.status === 'CLOSED' || restaurant.status === 'SUSPENDED';
  // Faz 5.2: with weekly hours configured, the hours decide the badge (Istanbul time);
  // an older backend's undefined keeps the status-flag badge untouched.
  const hoursBadge =
    restaurant.isOpenNow === undefined
      ? status
      : restaurant.isOpenNow
        ? { get label() { return t('Open'); }, tone: 'success' as BadgeTone }
        : { get label() { return t('Closed now'); }, tone: 'neutral' as BadgeTone };

  return (
    <Pressable
      testID={`restaurant-${restaurant.name}`} nativeID={`restaurant-${restaurant.name}`}
      accessibilityRole="button"
      accessibilityLabel={`${restaurant.name}, ${status.label}, ${restaurant.address}`}
      onPress={() => onPress(restaurant)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.cover}>
        {restaurant.coverImageUrl ? (
          <Image
            source={restaurant.coverImageUrl}
            style={[StyleSheet.absoluteFill, unavailable && styles.dimmed]}
            contentFit="cover"
            transition={200}
            recyclingKey={restaurant.id}
            cachePolicy="memory-disk"
            accessibilityIgnoresInvertColors
          />
        ) : (
          <View style={styles.coverFallback}>
            <Icon name="food" size={IconSize.xl} color={BrandColors.packageTan} />
          </View>
        )}
        <View style={styles.statusPill}>
          <Badge label={hoursBadge.label} tone={hoursBadge.tone} testID={`restaurant-${restaurant.name}-hours-badge`} />
        </View>
      </View>

      <View style={styles.body}>
        {/* Figma C-05: the logo shows only when the restaurant uploaded one; no stand-in initial. */}
        {restaurant.logoUrl ? (
          <View style={styles.logo}>
            <Image source={restaurant.logoUrl} style={styles.logoImage} contentFit="cover" cachePolicy="memory-disk" />
          </View>
        ) : null}
        <View style={styles.info}>
          <ThemedText type="defaultBold" numberOfLines={1} themeColor={unavailable ? 'textSecondary' : 'text'}>
            {restaurant.name}
          </ThemedText>
          {restaurant.description ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {restaurant.description}
            </ThemedText>
          ) : null}
          <View style={styles.addressRow}>
            <Icon name="location" size={14} color={BrandColors.textMuted} />
            {/* #54: on a list filtered by the delivery location, how far it is from there. */}
            {formatDistance(restaurant.distanceKm) ? (
              <ThemedText type="caption" style={styles.distance} testID={`restaurant-${restaurant.name}-distance`}>
                {formatDistance(restaurant.distanceKm)}
                {' · '}
              </ThemedText>
            ) : null}
            {/* Faz 5.1: when the restaurant is on zones, its cheapest zone fee; the exact fee
                is re-quoted at checkout for the customer's own point. */}
            {(restaurant.deliveryZones?.length ?? 0) > 0 ? (
              <ThemedText type="caption" style={styles.distance} testID={`restaurant-${restaurant.name}-fee`}>
                {t('Delivery from {fee} TRY', { fee: lowestZoneFee(restaurant.deliveryZones!) })}
                {' · '}
              </ThemedText>
            ) : null}
            <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1} style={styles.address}>
              {restaurant.address}
            </ThemedText>
          </View>
        </View>
      </View>
    </Pressable>
  );
});

/** Faz 5.1: the cheapest zone fee, formatted like the money elsewhere ("29.90"). */
function lowestZoneFee(zones: NonNullable<Restaurant['deliveryZones']>): string {
  const lowest = Math.min(...zones.map((zone) => Number.parseFloat(zone.deliveryFee)));
  return Number.isFinite(lowest) ? lowest.toFixed(2) : zones[0].deliveryFee;
}

const styles = StyleSheet.create({
  distance: {
    color: BrandColors.text,
    fontWeight: '600',
  },
  card: {
    backgroundColor: BrandColors.surface,
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: BrandColors.divider,
    ...Elevation.low,
  },
  pressed: {
    opacity: 0.92,
    transform: [{ scale: 0.99 }],
  },
  cover: {
    height: 150,
    backgroundColor: BrandColors.tanSoft,
  },
  coverFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmed: {
    opacity: 0.55,
  },
  statusPill: {
    position: 'absolute',
    top: Spacing.three - Spacing.one,
    start: Spacing.three - Spacing.one,
  },
  body: {
    flexDirection: 'row',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three - Spacing.one,
    paddingBottom: Spacing.three,
    alignItems: 'center',
  },
  logo: {
    width: 44,
    height: 44,
    borderRadius: Radius.sm,
    backgroundColor: BrandColors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  info: {
    flex: 1,
    gap: 2,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  address: {
    flex: 1,
  },
});
