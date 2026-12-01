import { useEffect, useMemo, useRef, useState, type ComponentType, type Ref } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { colors, motion } from '@/theme';

import {
  buildGlobeHtml,
  cleanPoints,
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

const GlobeWebView = WebView as unknown as ComponentType<GlobeWebViewProps>;

export type GlobeProps = {
  points: GlobePoint[];
  /** When it changes, the globe flies to it. */
  focus: { lat: number; lng: number } | null;
  size: number;
  /** Starting camera distance in globe radii: smaller shows a bigger Earth. Default 2.3. */
  altitude?: number;
  accessibilityLabel: string;
};

/** Native (iOS / Android): the globe page inside a transparent WebView. */
export function Globe({ points, focus, size, altitude, accessibilityLabel }: GlobeProps) {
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
        atmosphere: colors.route,
        flightMs: motion.duration.flight,
      }),
    [initialPoints, initialAltitude],
  );

  useEffect(() => {
    if (!ready || !focus || !isValidCoordinate(focus.lat, focus.lng)) return;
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

  const onMessage = (event: WebViewMessageEvent) => {
    if (event.nativeEvent.data === 'tripsplit-globe-ready') setReady(true);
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
