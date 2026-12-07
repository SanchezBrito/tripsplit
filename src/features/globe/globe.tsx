import { useEffect, useMemo, useRef, useState, type ComponentType, type Ref } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { colors, motion } from '@/theme';

import {
  buildGlobeHtml,
  cleanPoints,
  isCountryCode,
  isValidCoordinate,
  toScriptJson,
  type GlobePoint,
} from './globe-html';
import { GlobeShell } from './globe-shell';

type WebViewHandle = { injectJavaScript: (script: string) => void };

type GlobeWebViewProps = {
  ref?: Ref<WebViewHandle>;
  source: { html: string };
  onMessage: (event: WebViewMessageEvent) => void;
  onShouldStartLoadWithRequest: (request: { url: string }) => boolean;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  scrollEnabled?: boolean;
  bounces?: boolean;
  overScrollMode?: 'always' | 'content' | 'never';
  showsHorizontalScrollIndicator?: boolean;
  showsVerticalScrollIndicator?: boolean;
  javaScriptEnabled?: boolean;
  allowsInlineMediaPlayback?: boolean;
  setSupportMultipleWindows?: boolean;
};

const POINT_MESSAGE = 'tripsplit-point:';

const GlobeWebView = WebView as unknown as ComponentType<GlobeWebViewProps>;

export type GlobeProps = {
  points: GlobePoint[];
  focus: { lat: number; lng: number } | null;
  size: number;
  onPointPress?: (id: string) => void;
  paused?: boolean;
  altitude?: number;
  spin?: { lat: number; lng: number; iso: string } | null;
  onSpinDone?: () => void;
  accessibilityLabel: string;
};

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
  const webView = useRef<WebViewHandle>(null);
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

  useEffect(() => {
    if (!ready) return;
    if (!focus) {
      webView.current?.injectJavaScript('window.tripsplit && window.tripsplit.reset(false); true;');
      return;
    }
    if (!isValidCoordinate(focus.lat, focus.lng)) return;
    webView.current?.injectJavaScript(
      `window.tripsplit && window.tripsplit.flyTo(${focus.lat}, ${focus.lng}); true;`,
    );
  }, [focus, ready]);

  const pointsJson = toScriptJson(cleanPoints(points));
  useEffect(() => {
    if (!ready) return;
    webView.current?.injectJavaScript(
      `window.tripsplit && window.tripsplit.setPoints(${pointsJson}); true;`,
    );
  }, [pointsJson, ready]);

  useEffect(() => {
    if (!ready) return;
    webView.current?.injectJavaScript(
      `window.tripsplit && window.tripsplit.setPaused(${paused ? 'true' : 'false'}); true;`,
    );
  }, [paused, ready]);

  useEffect(() => {
    if (!ready || !spin) return;
    if (!isValidCoordinate(spin.lat, spin.lng) || !isCountryCode(spin.iso)) return;
    webView.current?.injectJavaScript(
      `window.tripsplit && window.tripsplit.spinTo(${spin.lat}, ${spin.lng}, '${spin.iso}'); true;`,
    );
  }, [spin, ready]);

  const onMessage = (event: WebViewMessageEvent) => {
    const data = event.nativeEvent.data;
    if (data === 'tripsplit-globe-ready') setReady(true);
    else if (data === 'tripsplit-spin-done') onSpinDone?.();
    else if (data.startsWith(POINT_MESSAGE)) {
      const id = data.slice(POINT_MESSAGE.length);
      if (points.some((point) => point.id === id)) onPointPress?.(id);
    }
  };

  return (
    <GlobeShell size={size} ready={ready} accessibilityLabel={accessibilityLabel}>
      <GlobeWebView
        ref={webView}
        source={{ html }}
        onMessage={onMessage}
        onShouldStartLoadWithRequest={(request) => /^(about|data):/.test(request.url)}
        style={styles.webView}
        containerStyle={styles.webView}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        javaScriptEnabled
        allowsInlineMediaPlayback={false}
        setSupportMultipleWindows={false}
      />
    </GlobeShell>
  );
}

const styles = StyleSheet.create({
  webView: { flex: 1, backgroundColor: 'transparent' },
});
