import React, { useRef, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Header, Screen } from '@/components/layout/Screen';
import { DemoBanner } from '@/components/feedback/StateViews';
import { Badge, Button, Card, Chip, IconButton, TextField } from '@/components/ui';
import { SUGGESTED_PROMPTS } from '@/fixtures/data';
import type { PlannerMessage } from '@/models';
import { IS_DEMO_MODE_ENABLED, plannerRepository } from '@/repositories/mock';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/theme';
import { createLocalId } from '@/utils/id';

export default function PlanTabScreen() {
  const { colors, radius, spacing, typography } = useTheme();
  const draft = useAppStore((s) => s.draft);
  const scenario = useAppStore((s) => s.scenario);
  const addMessage = useAppStore((s) => s.addPlannerMessage);
  const updateRequirements = useAppStore((s) => s.updateRequirements);
  const resetDraft = useAppStore((s) => s.resetDraft);

  const [composer, setComposer] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList<PlannerMessage>>(null);

  const sendText = async (rawText: string, isRetry = false) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setComposer('');

    if (!isRetry) {
      addMessage({
        id: createLocalId('msg-user'),
        role: 'user',
        text: trimmed,
        createdAt: Date.now(),
      });
    }

    try {
      const res = await plannerRepository.sendPrompt(trimmed, scenario);
      if (res.requirementPreview) {
        updateRequirements(res.requirementPreview);
      }
      addMessage({
        id: createLocalId('msg-ai'),
        role: 'assistant',
        text: res.reply,
        createdAt: Date.now(),
        requirementPreview: res.requirementPreview,
      });
    } catch (err) {
      addMessage({
        id: createLocalId('msg-err'),
        role: 'system',
        text: err instanceof Error ? err.message : 'Unable to reach planner.',
        createdAt: Date.now(),
        error: true,
        retryPayload: trimmed,
      });
    } finally {
      setSending(false);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    }
  };

  return (
    <Screen
      scroll={false}
      keyboardAvoiding
      header={
        <Header
          title="Plan"
          subtitle="Conversational planner (demo)"
          rightAction={
            <IconButton
              icon="create-outline"
              accessibilityLabel="Start new draft"
              onPress={() => resetDraft()}
            />
          }
        />
      }
      footer={
        <View
          style={[
            styles.composerBar,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              padding: spacing.md,
            },
          ]}
        >
          <View style={{ flex: 1 }}>
            <TextField
              label="Trip idea"
              placeholder="e.g. 5 days in Kyoto under ₹1,50,000..."
              value={composer}
              onChangeText={setComposer}
              multiline
              style={{ maxHeight: 90, minHeight: 40 }}
            />
          </View>
          <Button
            label={sending ? '...' : 'Send'}
            loading={sending}
            disabled={!composer.trim() || sending}
            onPress={() => sendText(composer)}
          />
        </View>
      }
    >
      <FlatList
        ref={listRef}
        data={draft.messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
        ListHeaderComponent={
          <View style={{ gap: spacing.sm, marginBottom: spacing.xs }}>
            {IS_DEMO_MODE_ENABLED && (
              <DemoBanner label="Simulated assistant — no live AI calls are made in this preview." />
            )}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.sm }}
            >
              {SUGGESTED_PROMPTS.map((prompt) => (
                <Chip key={prompt} label={prompt.slice(0, 34) + '…'} onPress={() => setComposer(prompt)} />
              ))}
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => {
          const isUser = item.role === 'user';
          const isError = Boolean(item.error);
          return (
            <View
              style={[
                styles.bubble,
                {
                  alignSelf: isUser ? 'flex-end' : 'flex-start',
                  backgroundColor: isUser
                    ? colors.primary
                    : isError
                    ? colors.dangerSoft
                    : colors.surface,
                  borderColor: isError ? colors.danger : colors.border,
                  borderRadius: radius.card,
                  padding: spacing.md,
                },
              ]}
            >
              <Text
                style={[
                  typography.body,
                  {
                    color: isUser
                      ? colors.primaryText
                      : isError
                      ? colors.danger
                      : colors.text,
                  },
                ]}
              >
                {item.text}
              </Text>

              {isError && item.retryPayload && (
                <Button
                  label="Retry without duplicating"
                  variant="outline"
                  onPress={() => sendText(item.retryPayload!, true)}
                  style={{ marginTop: 8 }}
                />
              )}

              {item.requirementPreview && (
                <Card variant="muted" style={{ marginTop: 10, padding: 10 }}>
                  <Badge label="Draft updated" tone="success" />
                  <Text style={[typography.secondaryStrong, { color: colors.text }]}>
                    {draft.requirements.destination}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {draft.requirements.startDate} to {draft.requirements.endDate} ·{' '}
                    {draft.requirements.adults + draft.requirements.children} travelers
                  </Text>
                  <Button
                    label="Review requirements"
                    variant="secondary"
                    iconRight="arrow-forward"
                    onPress={() => router.push('/planner/requirements')}
                  />
                </Card>
              )}
            </View>
          );
        }}
        ListFooterComponent={
          <View style={{ marginTop: spacing.sm }}>
            <Button
              label="Edit travel requirements"
              variant="outline"
              fullWidth
              iconRight="options-outline"
              onPress={() => router.push('/planner/requirements')}
            />
          </View>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  bubble: {
    maxWidth: '88%',
    borderWidth: 1,
    gap: 4,
  },
  composerBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    borderTopWidth: 1,
  },
});
