import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';
import { Button } from '../ui/Button';

export function SkeletonCard({ height = 96 }: { height?: number }) {
  const { colors, radius } = useTheme();
  return (
    <View
      accessibilityLabel="Loading content"
      style={[
        styles.skeleton,
        { height, backgroundColor: colors.skeleton, borderRadius: radius.card },
      ]}
    />
  );
}

export function EmptyState({
  icon = 'compass-outline',
  title,
  message,
  actionLabel,
  onAction,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors, spacing, typography, radius } = useTheme();
  return (
    <View
      style={[
        styles.stateContainer,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radius.card,
          padding: spacing.xl,
          gap: spacing.md,
        },
      ]}
    >
      <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
        <Ionicons name={icon} size={28} color={colors.primary} />
      </View>
      <Text style={[typography.heading, { color: colors.text, textAlign: 'center' }]}>{title}</Text>
      <Text style={[typography.secondary, { color: colors.textMuted, textAlign: 'center' }]}>
        {message}
      </Text>
      {actionLabel && onAction && (
        <Button label={actionLabel} onPress={onAction} variant="secondary" />
      )}
    </View>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  retryLabel = 'Try again',
  onRetry,
}: {
  title?: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
}) {
  const { colors, spacing, typography, radius } = useTheme();
  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.stateContainer,
        {
          backgroundColor: colors.dangerSoft,
          borderColor: colors.danger,
          borderRadius: radius.card,
          padding: spacing.xl,
          gap: spacing.md,
        },
      ]}
    >
      <View style={[styles.iconCircle, { backgroundColor: colors.surface }]}>
        <Ionicons name="alert-circle-outline" size={28} color={colors.danger} />
      </View>
      <Text style={[typography.heading, { color: colors.text, textAlign: 'center' }]}>{title}</Text>
      <Text style={[typography.secondary, { color: colors.textSecondary, textAlign: 'center' }]}>
        {message}
      </Text>
      {onRetry && <Button label={retryLabel} onPress={onRetry} variant="outline" />}
    </View>
  );
}

export function OfflineBanner({
  savedLabel,
  message = 'Offline preview — showing saved read-only itinerary.',
}: {
  savedLabel?: string;
  message?: string;
}) {
  const { colors, radius, typography } = useTheme();
  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.banner,
        { backgroundColor: colors.warningSoft, borderRadius: radius.input },
      ]}
    >
      <Ionicons name="cloud-offline-outline" size={18} color={colors.warning} />
      <View style={{ flex: 1 }}>
        <Text style={[typography.secondaryStrong, { color: colors.warning }]}>{message}</Text>
        {savedLabel && (
          <Text style={[typography.caption, { color: colors.warning }]}>{savedLabel}</Text>
        )}
      </View>
    </View>
  );
}

export function DemoBanner({ label = 'Demo data — simulated content for development preview' }: { label?: string }) {
  const { colors, radius, typography } = useTheme();
  return (
    <View
      style={[
        styles.demoBanner,
        {
          backgroundColor: colors.infoSoft,
          borderRadius: radius.input,
          borderColor: colors.border,
        },
      ]}
    >
      <Ionicons name="flask-outline" size={15} color={colors.info} />
      <Text style={[typography.caption, { color: colors.info, flex: 1 }]}>{label}</Text>
    </View>
  );
}

export function FreshnessLabel({ label }: { label: string }) {
  const { colors, typography } = useTheme();
  return (
    <View style={styles.inlineRow}>
      <Ionicons name="time-outline" size={14} color={colors.textMuted} />
      <Text style={[typography.caption, { color: colors.textMuted }]}>{label}</Text>
    </View>
  );
}

export function PermissionPanel({
  icon,
  title,
  message,
  primaryLabel,
  onRequest,
  secondaryLabel,
  onSecondary,
  denied = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  primaryLabel: string;
  onRequest: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  denied?: boolean;
}) {
  const { colors, radius, spacing, typography } = useTheme();
  return (
    <View
      style={[
        styles.stateContainer,
        {
          backgroundColor: denied ? colors.warningSoft : colors.surface,
          borderColor: denied ? colors.warning : colors.border,
          borderRadius: radius.card,
          padding: spacing.lg,
          gap: spacing.sm,
        },
      ]}
    >
      <Ionicons
        name={icon}
        size={26}
        color={denied ? colors.warning : colors.primary}
      />
      <Text style={[typography.bodyStrong, { color: colors.text, textAlign: 'center' }]}>
        {title}
      </Text>
      <Text style={[typography.secondary, { color: colors.textSecondary, textAlign: 'center' }]}>
        {message}
      </Text>
      <View style={styles.permissionActions}>
        <Button label={primaryLabel} onPress={onRequest} variant={denied ? 'outline' : 'primary'} />
        {secondaryLabel && onSecondary && (
          <Button label={secondaryLabel} onPress={onSecondary} variant="ghost" />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    width: '100%',
    opacity: 0.7,
  },
  stateContainer: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  demoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  permissionActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
});
