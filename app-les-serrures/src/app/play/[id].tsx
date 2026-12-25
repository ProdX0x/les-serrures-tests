import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Board } from '@/components/game/Board';
import { boardLayout, cellAt } from '@/components/game/boardLayout';
import { DPad } from '@/components/game/DPad';
import { LockPlate } from '@/components/game/LockPlate';
import { WinOverlay } from '@/components/game/WinOverlay';
import { AppText } from '@/components/ui/AppText';
import { Backdrop } from '@/components/ui/Backdrop';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import type { IconName } from '@/components/ui/Icon';
import { Cartouche, PlateButton } from '@/components/ui/Painted';
import { RoundButton } from '@/components/ui/RoundButton';
import { getLevel, LEVELS } from '@/data';
import { litCount, type Dir, type LevelData } from '@/domain/engine';
import { learnRules, levelAfter, recordDaily, recordWin, type WinOutcome } from '@/domain/progress';
import { getProgress, setProgress, updateSettings, useProgress, useSettings } from '@/state/store';
import { useGame } from '@/state/useGame';
import { colors, fonts, spacing, touch, column, useIsTablet } from '@/theme';

const FLICK = 14;
const dirOf = (dx: number, dy: number): Dir =>
  Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';

export default function PlayScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const level = useMemo(() => (id ? getLevel(id) : undefined), [id]);
  const { t } = useTranslation();
  if (!level) {
    return (
      <View style={styles.center}>
        <Backdrop />
        <AppText variant="heading" align="center">
          {t('error.notFound')}
        </AppText>
        <PrimaryButton label={t('win.home')} onPress={() => router.replace('/')} size="medium" />
      </View>
    );
  }
  // la clé force une partie neuve à chaque niveau
  return <Game key={level.id} level={level} />;
}

function Game({ level }: { level: LevelData }) {
  const { t } = useTranslation();
  const settings = useSettings();
  const reduce = useReducedMotion();
  const g = useGame(level);
  const progress = useProgress();
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [plateW, setPlateW] = useState(0);
  const [outcome, setOutcome] = useState<(WinOutcome & { steps: number; next: string | null }) | null>(null);
  const isDaily = level.id.startsWith('daily-');
  // tablette : en-tête et touches agrandis, sinon ils restent à taille de téléphone dans un grand écran
  const tablet = useIsTablet();
  const headSize = Math.round((touch.min + 4) * (tablet ? TABLET_UI_SCALE : 1));
  const keyHeight = Math.round(touch.comfortable * (tablet ? TABLET_UI_SCALE : 1));
  const worldLevels = LEVELS.filter((l) => l.world === level.world);
  const n = worldLevels.findIndex((l) => l.id === level.id) + 1;
  const hasRefusers = g.state.shapes.some((f) => f.refuser);
  const firstOfWorld = n === 1 && !isDaily;

  // Victoire : enregistrer la progression une seule fois
  useEffect(() => {
    if (g.state.status !== 'win' || outcome) return;
    let p = getProgress();
    const res = recordWin(p, level, g.state.step);
    p = res.progress;
    if (isDaily) p = recordDaily(p, level.id.slice(6));
    else
      p = learnRules(
        p,
        Array.from({ length: level.world }, (_, i) => i + 1),
      );
    setProgress(p);
    const next = isDaily ? null : levelAfter(LEVELS, p, level.id);
    const timer = setTimeout(() => setOutcome({ ...res, steps: g.state.step, next }), reduce ? 0 : 450);
    return () => clearTimeout(timer);
  }, [g.state.status, g.state.step, level, isDaily, outcome, reduce]);

  // Annonce VoiceOver / TalkBack des événements importants
  const message = messageFor(g.message, t);
  useEffect(() => {
    if (message) AccessibilityInfo.announceForAccessibility(message);
  }, [message, g.event.nonce]);
  useEffect(() => {
    if (g.dead) AccessibilityInfo.announceForAccessibility(t('play.dead'));
  }, [g.dead, t]);

  // Gestes : glisser pour avancer (un pas par case parcourue), toucher une case voisine.
  const origin = useRef({ x: 0, y: 0 });
  const cellSize = area.w > 0 ? boardLayout(area.w, area.h, g.state.w, g.state.h).cell : 60;
  const threshold = Math.max(24, cellSize * 0.55);
  const stepped = useRef(false);
  const step = useCallback((d: Dir) => g.move(d), [g]);

  const pan = usePanGesture({
    runOnJS: true,
    minDistance: 10,
    onActivate: () => {
      origin.current = { x: 0, y: 0 };
      stepped.current = false;
    },
    onUpdate: (e) => {
      const dx = e.translationX - origin.current.x;
      const dy = e.translationY - origin.current.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return;
      origin.current = { x: e.translationX, y: e.translationY };
      stepped.current = true;
      step(dirOf(dx, dy));
    },
    // Un petit coup de doigt rapide compte aussi pour un pas.
    onDeactivate: (e) => {
      if (stepped.current) return;
      const { translationX: dx, translationY: dy } = e;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < FLICK) return;
      step(dirOf(dx, dy));
    },
  });
  const tap = useTapGesture({
    runOnJS: true,
    onDeactivate: (e) => {
      if (area.w === 0) return;
      // case touchée (même géométrie que le dessin), par rapport au cube
      const hit = cellAt(boardLayout(area.w, area.h, g.state.w, g.state.h), g.state.w, g.state.h, e.x, e.y);
      if (!hit) return;
      const ddx = hit[0] - g.state.cube[0];
      const ddy = hit[1] - g.state.cube[1];
      if (Math.abs(ddx) + Math.abs(ddy) !== 1) return;
      step(ddx === 1 ? 'right' : ddx === -1 ? 'left' : ddy === 1 ? 'down' : 'up');
    },
  });
  const gestures = useCompetingGestures(pan, tap);

  const lit = litCount(g.state);
  const total = g.state.shapes.length;
  const best = progress.levels[level.id]?.best;
  const title = isDaily ? t('play.dailyTitle') : t('play.title', { world: level.world, n });
  const goal = g.dead
    ? t('play.dead')
    : g.memory
      ? t('play.memory')
      : (message ??
        (g.state.step === 0 && firstOfWorld ? t(`world.${level.world}.first`) : t(`world.${level.world}.goal`)));

  return (
    <View style={styles.root}>
      <Backdrop />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        {/* en-tête */}
        <View style={styles.header}>
          <RoundButton icon="back" label={t('play.back')} onPress={() => router.back()} size={headSize} testID="back" />
          <Cartouche height={headSize} style={styles.titlePill}>
            <AppText
              variant="label"
              color="title"
              numberOfLines={1}
              adjustsFontSizeToFit
              accessibilityRole="header"
              style={styles.titleText}>
              {title}
            </AppText>
          </Cartouche>
          <RoundButton
            icon="book"
            label={t('memories.open')}
            onPress={() => router.push('/memories')}
            size={headSize}
            testID="memories"
          />
          <RoundButton
            icon={settings.sound ? 'speakerOn' : 'speakerOff'}
            label={t('settings.sound')}
            onPress={() => updateSettings({ sound: !settings.sound })}
            size={headSize}
            testID="sound"
          />
        </View>
        <View style={styles.status}>
          <View
            style={styles.plate}
            onLayout={(e) => setPlateW(e.nativeEvent.layout.width)}
            accessible
            accessibilityLabel={t('play.progress', { lit, total })}>
            {plateW > 0 ? (
              <LockPlate
                shapes={g.state.shapes}
                width={plateW}
                height={PLATE_H}
                blink={g.event.kind === 'door' ? g.event.nonce : 0}
              />
            ) : null}
          </View>
          <AppText variant="label" color="title" accessibilityLiveRegion="polite">
            {t('play.steps', { count: g.state.step })}
            {best ? ` · ${t('play.record', { best })}` : ''}
          </AppText>
        </View>

        {/* plateau */}
        <GestureDetector gesture={gestures}>
          <View
            style={styles.board}
            onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
            accessible
            accessibilityLabel={t('play.board')}
            accessibilityActions={(['up', 'down', 'left', 'right'] as const).map((d) => ({
              name: d,
              label: t(`play.move.${d}`),
            }))}
            onAccessibilityAction={(e) => step(e.nativeEvent.actionName as Dir)}
            testID="board">
            {area.w > 0 ? (
              <Board state={g.state} prev={g.prev} event={g.event} width={area.w} height={area.h} hint={g.hint} />
            ) : null}
          </View>
        </GestureDetector>

        {/* message */}
        <Animated.View key={goal} entering={reduce ? undefined : FadeIn.duration(220)}>
          {/* texte simple, sans cadre : un cadre doré le faisait prendre pour un bouton */}
          <View style={styles.message}>
            <AppText
              variant="label"
              align="center"
              numberOfLines={3}
              color={g.message === 'hurt' || g.dead ? 'danger' : 'text'}>
              {g.hintState === 'thinking'
                ? t('play.thinking')
                : g.hintState === 'none'
                  ? t('play.noHint')
                  : g.hintState === 'far'
                    ? t('play.farHint')
                    : goal}
            </AppText>
          </View>
        </Animated.View>

        {settings.dpad ? <DPad onMove={step} /> : null}

        {/* actions : touches en relief, même famille que la croix */}
        <View style={styles.actions}>
          <ActionKey
            icon="undo"
            label={t('play.undo')}
            onPress={g.undo}
            disabled={!g.canUndo}
            tone={g.dead ? 'teal' : 'slate'}
            height={keyHeight}
            testID="undo"
          />
          {hasRefusers ? (
            <ActionKey
              icon="wait"
              label={t('play.wait')}
              onPress={() => g.move('wait')}
              tone={g.hint === 'wait' ? 'teal' : 'slate'}
              height={keyHeight}
              testID="wait"
            />
          ) : null}
          {g.state.status === 'hurt' || g.dead ? (
            <ActionKey
              icon="restart"
              label={t('play.restart')}
              onPress={g.restart}
              tone="slate"
              height={keyHeight}
              testID="restart"
            />
          ) : (
            <ActionKey
              icon="hint"
              label={t('play.hint')}
              onPress={g.askHint}
              tone="teal"
              height={keyHeight}
              testID="hint"
            />
          )}
        </View>
      </SafeAreaView>

      {outcome ? (
        <WinOverlay
          level={level}
          steps={outcome.steps}
          stars={outcome.stars}
          record={outcome.record}
          revealedKey={outcome.revealedKey}
          total={total}
          onNext={
            outcome.next
              ? () => router.replace({ pathname: '/play/[id]', params: { id: outcome.next as string } })
              : null
          }
          onAgain={() => {
            setOutcome(null);
            g.restart();
          }}
          onHome={() => router.dismissTo('/')}
        />
      ) : null}
    </View>
  );
}

function ActionKey({
  icon,
  label,
  onPress,
  disabled,
  tone,
  height,
  testID,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone: 'teal' | 'slate';
  height: number;
  testID: string;
}) {
  return (
    <PlateButton
      tone={tone === 'teal' ? 'court' : 'sombre'}
      height={height}
      icon={icon}
      text={label}
      label={label}
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      style={[styles.actionKey, { maxWidth: (190 * height) / touch.comfortable }]}
    />
  );
}

function messageFor(ev: ReturnType<typeof useGame>['message'], t: (k: string) => string): string | null {
  switch (ev) {
    case 'hurt':
      return t('play.hurt');
    case 'door':
      return t('play.doorClosed');
    case 'link':
      return t('play.linked');
    default:
      return null;
  }
}

const PLATE_H = 52;
/** Agrandissement de l'en-tête et des touches sur tablette. */
const TABLET_UI_SCALE = 1.3;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1, paddingHorizontal: spacing.lg, ...column },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xl, padding: spacing.xxl },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.xs },
  titlePill: { flex: 1, alignItems: 'center', paddingHorizontal: spacing.xl },
  titleText: { fontFamily: fonts.title },
  status: { alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  plate: { alignSelf: 'stretch', height: PLATE_H },
  board: { flex: 1, marginVertical: spacing.sm },
  message: { minHeight: touch.min + 4, justifyContent: 'center', paddingHorizontal: spacing.lg },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  actionKey: { flex: 1 },
  actionLabel: { fontSize: 18, lineHeight: 24 },
});
