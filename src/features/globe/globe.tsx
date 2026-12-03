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

/**
 * react-native-webview 14's prop types collapse to `never` with React Native 0.88's
 * types (an intersection of iOS/Android/Windows props that no longer agree), so we
 * describe exactly the props we use. Runtime behaviour is unchanged.
 */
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
  /** When it changes, the globe flies to it. */
  focus: { lat: number; lng: number } | null;
  size: number;
  /** Tapping a marker: receives the point id. */
  onPointPress?: (id: string) => void;
  /** Stops drawing (e.g. while another screen covers this one). */
  paused?: boolean;
  /** Starting camera distance in globe radii: smaller shows a bigger Earth. Default 2.3. */
  altitude?: number;
  /** When set, the globe spins like a roulette and stops on this country (completing a trip). */
  spin?: { lat: number; lng: number; iso: string } | null;
  /** The spin stopped and the country is lit up. */
  onSpinDone?: () => void;
  accessibilityLabel: string;
};

/** Native (iOS / Android): the globe page inside a transparent WebView. */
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

  // Build the page once; later changes are sent as commands so the globe doesn't reload.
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
    // No focus: back to the starting view, nothing selected.
    if (!focus) {
      webView.current?.injectJavaScript('window.tripsplit && window.tripsplit.reset(false); true;');
      return;
    }
    if (!isValidCoordinate(focus.lat, focus.lng)) return;
    // Only validated numbers are interpolated into the injected code.
    webView.current?.injectJavaScript(
      `window.tripsplit && window.tripsplit.flyTo(${focus.lat}, ${focus.lng}); true;`,
    );
  }, [focus, ready]);

  // Later changes to the trips update the markers without reloading the page.
  // A string, so the effect only runs when the points really change.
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
    // Only validated numbers and a two-letter code are interpolated into the code.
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
      // Only ids we sent are accepted.
      if (points.some((point) => point.id === id)) onPointPress?.(id);
    }
  };

  return (
    <GlobeShell size={size} ready={ready} accessibilityLabel={accessibilityLabel}>
      <GlobeWebView
        ref={webView}
        source={{ html }}
        onMessage={onMessage}
        // The page never navigates anywhere: block any attempt.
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
