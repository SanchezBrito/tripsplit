import { reloadAppAsync } from 'expo';
import { Check, RotateCcw } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { Button } from '@/components/button';
import { ListGroup } from '@/components/list-group';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import {
  buildPalette,
  colors,
  EDITABLE_COLORS,
  fonts,
  isHexColor,
  motion,
  radius,
  sizes,
  spacing,
  TEMPLATES,
  themePreference,
  THEMES,
  typography,
  writeThemePreference,
  type EditableColor,
  type ThemeKey,
  type ThemePreference,
} from '@/theme';

/** Quick picks for the color editor; any other color can be typed as #RRGGBB. */
const SWATCHES = [
  '#FFFFFF',
  '#F4F7FB',
  '#FFF4E6',
  '#E8F1EE',
  '#1A2232',
  '#0C1A2B',
  '#2B2D42',
  '#3B0A45',
  '#FF6B57',
  '#FF8A7A',
  '#FFC93C',
  '#FFB547',
  '#6EE7C5',
  '#2E9E86',
  '#0E7C76',
  '#16A39B',
  '#3B82F6',
  '#9DB8FF',
  '#D3E4FF',
  '#8FB3E6',
  '#F7E3BF',
  '#C084FC',
  '#F472B6',
  '#26324A',
];

const sameColors = (a: ThemePreference['overrides'], b: ThemePreference['overrides']) =>
  EDITABLE_COLORS.every((key) => a[key] === b[key]);

/**
 * Settings > Appearance: pick one of the three templates and change any of its main
 * colors, with a live preview. "Apply" saves and restarts the app (the theme is built
 * at startup); "Reset colors" goes back to the template as designed.
 */
export function AppearanceEditor() {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<ThemePreference>(themePreference);
  const [editing, setEditing] = useState<EditableColor | null>(null);
  const preview = buildPalette(draft);
  const changed =
    draft.theme !== themePreference.theme ||
    !sameColors(draft.overrides, themePreference.overrides);
  const hasOverrides = Object.keys(draft.overrides).length > 0;

  const pickTemplate = (theme: ThemeKey) => {
    setDraft({ theme, overrides: {} });
    setEditing(null);
  };
  const setColor = (key: EditableColor, value: string) =>
    setDraft((current) => ({ ...current, overrides: { ...current.overrides, [key]: value } }));
  const resetColors = () => {
    setDraft((current) => ({ ...current, overrides: {} }));
    setEditing(null);
  };
  const apply = () => {
    writeThemePreference(draft);
    void reloadAppAsync();
  };

  return (
    <View style={styles.wrapper}>
      <Text variant="captionStrong" color={colors.textSecondary} style={styles.inset}>
        {t('settings.appearance')}
      </Text>

      <View style={styles.templates} accessibilityRole="radiogroup">
        {THEMES.map((theme) => {
          const palette = buildPalette({ theme, overrides: {} });
          const selected = draft.theme === theme;
          return (
            <PressableScale
              key={theme}
              haptic="select"
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={t(`settings.templates.${theme}`)}
              onPress={() => pickTemplate(theme)}
              style={[styles.template, selected && styles.templateOn]}
            >
              <MiniPreview palette={palette} compact />
              <Text variant="captionStrong" numberOfLines={1}>
                {t(`settings.templates.${theme}`)}
              </Text>
            </PressableScale>
          );
        })}
      </View>

      <Animated.View layout={LinearTransition.duration(motion.duration.base)}>
        <ListGroup title={t('settings.customize')} footer={t('settings.appearanceHint')}>
          {EDITABLE_COLORS.map((key) => {
            const value = draft.overrides[key] ?? TEMPLATES[draft.theme][key];
            const open = editing === key;
            return (
              <View key={key}>
                <PressableScale
                  haptic="select"
                  accessibilityRole="button"
                  accessibilityState={{ expanded: open }}
                  accessibilityLabel={`${t(`settings.colors.${key}`)}: ${value}`}
                  onPress={() => setEditing(open ? null : key)}
                  style={styles.row}
                >
                  <View style={[styles.swatchSmall, { backgroundColor: value }]} />
                  <Text variant="body" style={styles.flex}>
                    {t(`settings.colors.${key}`)}
                  </Text>
                  <Text variant="caption">{value}</Text>
                </PressableScale>
                {open ? (
                  <ColorPicker value={value} onChange={(next) => setColor(key, next)} />
                ) : null}
              </View>
            );
          })}
        </ListGroup>
      </Animated.View>

      <View style={styles.previewBlock}>
        <Text variant="captionStrong" color={colors.textSecondary} style={styles.inset}>
          {t('settings.preview')}
        </Text>
        <MiniPreview palette={preview} />
      </View>

      <View style={styles.actions}>
        {hasOverrides ? (
          <Button
            label={t('settings.resetColors')}
            icon={RotateCcw}
            variant="glass"
            onPress={resetColors}
          />
        ) : null}
        <Button label={t('settings.apply')} icon={Check} onPress={apply} disabled={!changed} />
      </View>
    </View>
  );
}

/** A tiny home screen painted with a palette: header band, globe, a card and a button. */
function MiniPreview({
  palette,
  compact = false,
}: {
  palette: ReturnType<typeof buildPalette>;
  compact?: boolean;
}) {
  const { t } = useTranslation();
  const scale = compact ? 0.5 : 1;
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[
        styles.preview,
        {
          backgroundColor: palette.background,
          height: PREVIEW_HEIGHT * scale,
          borderColor: palette.glassBorder,
        },
      ]}
    >
      <View
        style={[
          styles.previewHero,
          { backgroundColor: palette.hero, height: PREVIEW_HEIGHT * 0.45 * scale },
        ]}
      >
        {!compact ? (
          <Text variant="headline" color={palette.onHero}>
            {t('home.title')}
          </Text>
        ) : null}
        <View
          style={[
            styles.previewGlobe,
            { backgroundColor: palette.globe.ocean, width: 56 * scale, height: 56 * scale },
          ]}
        >
          <View
            style={[
              styles.previewLand,
              { backgroundColor: palette.globe.land, width: 22 * scale, height: 26 * scale },
            ]}
          />
        </View>
      </View>
      <View style={[styles.previewBody, { padding: spacing.md * scale, gap: spacing.sm * scale }]}>
        <View
          style={[
            styles.previewCard,
            {
              backgroundColor: palette.surface,
              borderColor: palette.glassBorder,
              height: 44 * scale,
            },
          ]}
        >
          {!compact ? (
            <Text variant="captionStrong" color={palette.textPrimary}>
              {t('settings.previewTrip')}
            </Text>
          ) : null}
        </View>
        <View
          style={[styles.previewButton, { backgroundColor: palette.accent, height: 24 * scale }]}
        >
          {!compact ? (
            <Text variant="captionStrong" color={palette.onAccent}>
              {t('actions.createTrip')}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

/** Swatches plus a #RRGGBB field. */
function ColorPicker({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  const { t } = useTranslation();
  const [text, setText] = useState(value);
  const valid = isHexColor(text);

  return (
    <Animated.View entering={FadeIn.duration(motion.duration.base)} style={styles.picker}>
      <View style={styles.swatches}>
        {SWATCHES.map((swatch) => {
          const selected = swatch.toUpperCase() === value.toUpperCase();
          return (
            <PressableScale
              key={swatch}
              haptic="select"
              accessibilityRole="radio"
              accessibilityLabel={swatch}
              accessibilityState={{ selected }}
              onPress={() => {
                setText(swatch);
                onChange(swatch);
              }}
              style={[styles.swatch, { backgroundColor: swatch }, selected && styles.swatchOn]}
            >
              {null}
            </PressableScale>
          );
        })}
      </View>
      <View style={styles.hexRow}>
        <Text variant="caption">{t('settings.hex')}</Text>
        <TextInput
          value={text}
          onChangeText={(next) => {
            const clean = next.startsWith('#') ? next : `#${next}`;
            setText(clean.slice(0, 7));
            if (isHexColor(clean)) onChange(clean.toUpperCase());
          }}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={7}
          accessibilityLabel={t('settings.hex')}
          style={[styles.hexInput, !valid && styles.hexInvalid]}
        />
      </View>
    </Animated.View>
  );
}

const PREVIEW_HEIGHT = 200;
const SWATCH = 32;

const styles = StyleSheet.create({
  wrapper: { gap: spacing.md },
  inset: { paddingHorizontal: spacing.lg },
  flex: { flex: 1 },
  templates: { flexDirection: 'row', gap: spacing.sm },
  template: {
    flex: 1,
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  templateOn: { borderColor: colors.accent },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.row,
    paddingHorizontal: spacing.lg,
  },
  swatchSmall: {
    width: sizes.icon.lg,
    height: sizes.icon.lg,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  picker: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  swatch: {
    width: SWATCH,
    height: SWATCH,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  swatchOn: { borderWidth: 3, borderColor: colors.textPrimary },
  hexRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  hexInput: {
    flex: 1,
    minHeight: sizes.touchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glass,
    color: colors.textPrimary,
    fontFamily: fonts.bodyMedium,
    fontSize: typography.body.fontSize,
  },
  hexInvalid: { borderColor: colors.danger },
  previewBlock: { gap: spacing.sm },
  preview: { borderRadius: radius.md, borderWidth: 1, overflow: 'hidden' },
  previewHero: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingTop: spacing.xs,
  },
  previewGlobe: { borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  previewLand: { borderRadius: radius.md, marginLeft: spacing.sm },
  previewBody: { flex: 1, justifyContent: 'center' },
  previewCard: {
    borderRadius: radius.sm,
    borderWidth: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  previewButton: { borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  actions: { gap: spacing.sm },
});
