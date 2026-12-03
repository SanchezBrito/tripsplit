import { createElement, useEffect, useMemo, useRef, useState } from 'react';

import { useReducedMotion } from 'react-native-reanimated';

import { colors, motion } from '@/theme';

import { buildGlobeHtml, cleanPoints, isCountryCode, isValidCoordinate } from './globe-html';
import { GlobeShell } from './globe-shell';
import type { GlobeProps } from './globe';

/**
 * Web: react-native-webview doesn't run in the browser, so the same page goes in a
 * sandboxed iframe. `allow-scripts` without `allow-same-origin` keeps it isolated
 * from the app (it can't read our storage or session).
 */
export function Globe({
  points,
  focus,
  size,
  altitude,
  onPointPress,
  paused = false,
  spin,
  onSpinDone,
  accessibilityLabel,
}: GlobeProps) {
  const reduceMotion = useReducedMotion();
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const [initialPoints] = useState(points);
  const [initialAltitude] = useState(altitude);

  const html = useMemo(
    () =>
      buildGlobeHtml({
        points: initialPoints,
        initial: { ...(initialPoints[0] ?? { lat: 30, lng: 0 }), altitude: initialAltitude },
        accent: colors.accent,
        atmosphere: colors.globe.atmosphere,
        ocean: colors.globe.ocean,
        land: colors.globe.land,
        border: colors.globe.border,
        flightMs: motion.duration.flight,
        route: colors.route,
        stamp: colors.stamp,
        reduceMotion,
      }),
    [initialPoints, initialAltitude, reduceMotion],
  );

  // Latest values for the message listener, which is registered only once.
  const pointIds = useRef<string[]>([]);
  const pressRef = useRef(onPointPress);
  const spinDoneRef = useRef(onSpinDone);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      // Only trust messages coming from our own iframe.
      if (event.source !== frame.current?.contentWindow) return;
      if (event.data === 'tripsplit-globe-ready') setReady(true);
      else if (event.data === 'tripsplit-spin-done') spinDoneRef.current?.();
      else if (typeof event.data === 'string' && event.data.startsWith('tripsplit-point:')) {
        const id = event.data.slice('tripsplit-point:'.length);
        if (pointIds.current.includes(id)) pressRef.current?.(id);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    pointIds.current = points.map((point) => point.id);
    pressRef.current = onPointPress;
  });

  useEffect(() => {
    if (!ready) return;
    frame.current?.contentWindow?.postMessage({ type: 'setPaused', paused }, '*');
  }, [paused, ready]);

  useEffect(() => {
    if (!ready) return;
    // No focus: back to the starting view, nothing selected.
    if (!focus) {
      frame.current?.contentWindow?.postMessage({ type: 'reset', animate: false }, '*');
      return;
    }
    if (!isValidCoordinate(focus.lat, focus.lng)) return;
    frame.current?.contentWindow?.postMessage({ type: 'flyTo', ...focus }, '*');
  }, [focus, ready]);

  useEffect(() => {
    spinDoneRef.current = onSpinDone;
  }, [onSpinDone]);

  useEffect(() => {
    if (!ready || !spin) return;
    if (!isValidCoordinate(spin.lat, spin.lng) || !isCountryCode(spin.iso)) return;
    frame.current?.contentWindow?.postMessage({ type: 'spinTo', ...spin }, '*');
  }, [spin, ready]);

  const pointsJson = JSON.stringify(cleanPoints(points));
  useEffect(() => {
    if (!ready) return;
    frame.current?.contentWindow?.postMessage(
      { type: 'setPoints', points: JSON.parse(pointsJson) as unknown },
      '*',
    );
  }, [pointsJson, ready]);

  return (
    <GlobeShell size={size} ready={ready} accessibilityLabel={accessibilityLabel}>
      {createElement('iframe', {
        ref: frame,
        srcDoc: html,
        sandbox: 'allow-scripts',
        title: accessibilityLabel,
        style: { width: '100%', height: '100%', border: 0, background: 'transparent' },
      })}
    </GlobeShell>
  );
}
