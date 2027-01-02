import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Header, Screen } from '@/components/layout/Screen';
import { DemoBanner, ErrorState } from '@/components/feedback/StateViews';
import { Button, Card } from '@/components/ui';
import { IS_DEMO_MODE_ENABLED, plannerRepository } from '@/repositories/mock';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';

export default function GenerationProgressScreen() {
  const { colors, spacing, typography } = useTheme();
  const draft = useAppStore((s) => s.draft);
  const scenario = useAppStore((s) => s.scenario);
  const startGeneration = useAppStore((s) => s.startGeneration);
  const updateGenerationStage = useAppStore((s) => s.updateGenerationStage);
  const completeGeneration = useAppStore((s) => s.completeGeneration);
  const failGeneration = useAppStore((s) => s.failGeneration);
  const cancelGeneration = useAppStore((s) => s.cancelGeneration);

  const abortRef = useRef<AbortController | null>(null);

  const runSimulation = () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const opId = startGeneration();

    void plannerRepository
      .generatePlan(
        draft.requirements,
        scenario,
        (idx) => updateGenerationStage(opId, idx),
        controller.signal
      )
      .then((res) => {
        if (controller.signal.aborted) return;
        completeGeneration(opId, res);
        router.replace('/planner/results');
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        failGeneration(opId, err instanceof Error ? err.message : 'Generation failed.');
      });
  };

  useEffect(() => {
    runSimulation();
    return () => {
      abortRef.current?.abort();
    };
    // Run once on mount for the current confirmed draft.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCancel = () => {
    abortRef.current?.abort();
    cancelGeneration();
    router.back();
  };

  return (
    <Screen header={<Header title="Preparing your plan" subtitle="Step 3 of 3" />}>
      {IS_DEMO_MODE_ENABLED && (
        <DemoBanner label="Simulated progress — no invented completion percentages or live AI calls." />
      )}

      <View style={{ gap: spacing.sm }}>
        <Text style={[typography.title, { color: colors.text }]}>
          Building {draft.requirements.destination}
        </Text>
        <Text style={[typography.secondary, { color: colors.textMuted }]}>
          We check your dates, compare sample options, and assemble an editable timeline.
        </Text>
      </View>

      <Card style={{ gap: spacing.md }}>
        {draft.stages.map((stage) => {
          const icon =
            stage.status === 'done'
              ? 'checkmark-circle'
              : stage.status === 'failed'
              ? 'alert-circle'
              : 'ellipse-outline';
          const iconColor =
            stage.status === 'done'
              ? colors.success
              : stage.status === 'failed'
              ? colors.danger
              : colors.textMuted;

          return (
            <View key={stage.id} style={styles.stageRow}>
              {stage.status === 'active' ? (
                <ActivityIndicator size="small" color={colors.primary} style={{ width: 24 }} />
              ) : (
                <Ionicons name={icon} size={24} color={iconColor} />
              )}
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodyStrong, { color: colors.text }]}>{stage.label}</Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>{stage.detail}</Text>
              </View>
            </View>
          );
        })}
      </Card>

      {draft.status === 'failed' ? (
        <View style={{ gap: spacing.md }}>
          <ErrorState
            title="Could not finish sample plan"
            message={draft.errorMessage ?? 'Please retry.'}
            retryLabel="Retry generation"
            onRetry={runSimulation}
          />
          <Button label="Back to budget" variant="outline" fullWidth onPress={() => router.back()} />
        </View>
      ) : (
        <Button label="Cancel" variant="outline" fullWidth onPress={handleCancel} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
