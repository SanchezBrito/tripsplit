/**
 * The globe runs inside a WebView (native) or an iframe (web): a tiny web page with
 * globe.gl (three.js) drawing the real countries (Natural Earth outlines, public domain,
 * bundled in countries.json) in the colors of the user's theme. This file builds that page.
 *
 * Security:
 * - globe.gl is pinned to an exact version and loaded with Subresource Integrity (SRI):
 *   if the CDN ever served a different file, the browser would refuse to run it.
 * - The only data injected are numbers and colors we create ourselves, serialised as JSON
 *   with "<" escaped so it can never close the <script> tag.
 */

import countries from './countries.json';

export const GLOBE_GL = {
  url: 'https://unpkg.com/globe.gl@2.46.2/dist/globe.gl.min.js',
  integrity: 'sha384-1uolMBZ25k3zJcNwCLEv49+L+m2dZudqAzsoSAJfQTzDCSBxJzrMuZ2dkp/5JKiT',
} as const;

/** Country outlines: [polygon][ring][point] = [lng, lat]. Bundled, so no extra download. */
const COUNTRIES = countries as number[][][][];

export type GlobePoint = { id: string; lat: number; lng: number };

export type GlobeHtmlConfig = {
  points: GlobePoint[];
  /** Where the camera starts looking. `altitude` is in globe radii (smaller = closer). */
  initial: { lat: number; lng: number; altitude?: number };
  accent: string;
  atmosphere: string;
  /** Theme colors of the globe: sea, land and country borders. */
  ocean: string;
  land: string;
  border: string;
  flightMs: number;
  /** Color of the routes that join the trips in date order. */
  route: string;
  /** System "reduce motion": no auto-rotation, no flights, no moving dashes. */
  reduceMotion: boolean;
};

export function isValidCoordinate(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
  );
}

/** Only valid coordinates, and only the fields the page needs. */
export function cleanPoints(points: GlobePoint[]): GlobePoint[] {
  return points
    .filter((point) => isValidCoordinate(point.lat, point.lng))
    .map(({ id, lat, lng }) => ({ id, lat, lng }));
}

/** "#FFB547" -> "255, 181, 71". Invalid input falls back to the default amber. */
export function hexToRgb(hex: string): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return '255, 181, 71';
  const value = Number.parseInt(hex.slice(1), 16);
  return `${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}`;
}

/** JSON that is safe to embed inside a <script> tag. */
export function toScriptJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export const DEFAULT_ALTITUDE = 2.3;

function safeAltitude(altitude: number | undefined): number {
  return altitude !== undefined && Number.isFinite(altitude) && altitude >= 0.5 && altitude <= 10
    ? altitude
    : DEFAULT_ALTITUDE;
}

export function buildGlobeHtml(config: GlobeHtmlConfig): string {
  const safeConfig = {
    ...config,
    initial: { ...config.initial, altitude: safeAltitude(config.initial.altitude) },
    points: cleanPoints(config.points),
    countries: COUNTRIES,
    // "255, 181, 71": the accent as RGB numbers, for the fading rings.
    ringRgb: hexToRgb(config.accent),
  };

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>
  html, body { margin: 0; height: 100%; overflow: hidden; background: transparent; }
  #globe { width: 100%; height: 100%; }
  canvas { outline: none; -webkit-tap-highlight-color: transparent; }
</style>
<script src="${GLOBE_GL.url}" integrity="${GLOBE_GL.integrity}" crossorigin="anonymous"></script>
</head>
<body>
<div id="globe"></div>
<script>
(function () {
  var config = ${toScriptJson(safeConfig)};

  function notify(message) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(message);
    else if (window.parent !== window) window.parent.postMessage(message, '*');
  }

  if (typeof Globe === 'undefined') { notify('tripsplit-globe-error'); return; }

  // Routes joining consecutive trips (points arrive sorted by date).
  function arcsFor(points) {
    var arcs = [];
    for (var i = 1; i < points.length; i++) {
      arcs.push({
        startLat: points[i - 1].lat, startLng: points[i - 1].lng,
        endLat: points[i].lat, endLng: points[i].lng
      });
    }
    return arcs;
  }

  var el = document.getElementById('globe');
  var world = new Globe(el, { rendererConfig: { antialias: true, alpha: true } })
    .width(window.innerWidth)
    .height(window.innerHeight)
    .backgroundColor('rgba(0,0,0,0)')
    // The real countries, flat-painted: an illustrated map rather than a satellite photo.
    .polygonsData(config.countries.map(function (rings) {
      return { geometry: { type: 'Polygon', coordinates: rings } };
    }))
    .polygonCapColor(function () { return config.land; })
    .polygonSideColor(function () { return 'rgba(0,0,0,0)'; })
    .polygonStrokeColor(function () { return config.border; })
    .polygonAltitude(0.006)
    .polygonsTransitionDuration(0)
    .showAtmosphere(true)
    .atmosphereColor(config.atmosphere)
    .atmosphereAltitude(0.2)
    .pointsData(config.points)
    .pointLat('lat')
    .pointLng('lng')
    .pointColor(function () { return config.accent; })
    .pointAltitude(0.015)
    .pointRadius(0.55)
    .ringsData(config.points)
    .ringLat('lat')
    .ringLng('lng')
    .ringColor(function () {
      return function (t) { return 'rgba(' + config.ringRgb + ',' + (1 - t) + ')'; };
    })
    .ringMaxRadius(4)
    .ringPropagationSpeed(2)
    .ringRepeatPeriod(config.reduceMotion ? 0 : 1400)
    .arcsData(arcsFor(config.points))
    .arcColor(function () { return config.route; })
    .arcStroke(0.35)
    .arcAltitudeAutoScale(0.35)
    .arcDashLength(0.4)
    .arcDashGap(0.2)
    .arcDashAnimateTime(config.reduceMotion ? 0 : 4000)
    .onPointClick(function (point) { notify('tripsplit-point:' + point.id); })
    .onGlobeReady(function () { notify('tripsplit-globe-ready'); });

  world.pointOfView({ lat: config.initial.lat, lng: config.initial.lng, altitude: config.initial.altitude }, 0);

  // A matte sea in the theme color, lit evenly so it reads like an illustration.
  var sea = world.globeMaterial();
  sea.color.set(config.ocean);
  if (sea.emissive) { sea.emissive.set(config.ocean); sea.emissiveIntensity = 0.45; }
  sea.shininess = 0;

  var controls = world.controls();
  controls.autoRotate = !config.reduceMotion;
  controls.autoRotateSpeed = 0.5;
  controls.enableZoom = false;
  controls.enablePan = false;

  // Swiping up or down scrolls the screen (the browser handles it); only sideways drags
  // spin the globe. Set after the controls, which otherwise claim every touch.
  world.renderer().domElement.style.touchAction = 'pan-y';

  window.addEventListener('resize', function () {
    world.width(window.innerWidth).height(window.innerHeight);
  });

  // One smooth move to a gentle close-up. Hopping between trips keeps that height, so the
  // globe only slides sideways (no zooming in and out that makes you dizzy). Short hops
  // are quick, long ones take a bit longer, never more than flightMs.
  // With the camera's 50° view, below ~1.4 the Earth is wider than its square and gets cut
  // at the edges. At 1.8 it fills ~80% of the square, and only the faint end of the glow
  // reaches the border.
  var FOCUS_ALTITUDE = 1.8;
  var MIN_FLIGHT_MS = 500;

  function angularDistance(a, b) {
    var rad = Math.PI / 180;
    var h = Math.pow(Math.sin(((b.lat - a.lat) * rad) / 2), 2) +
      Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.pow(Math.sin(((b.lng - a.lng) * rad) / 2), 2);
    return (2 * Math.asin(Math.min(1, Math.sqrt(h)))) / rad;
  }

  function flyTo(lat, lng) {
    if (typeof lat !== 'number' || typeof lng !== 'number') return;
    if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return;
    controls.autoRotate = false;
    var target = { lat: lat, lng: lng, altitude: FOCUS_ALTITUDE };
    if (config.reduceMotion) {
      world.pointOfView(target, 0);
      return;
    }
    var distance = angularDistance(world.pointOfView(), target);
    var ms = Math.min(config.flightMs, MIN_FLIGHT_MS + distance * 5);
    world.pointOfView(target, ms);
  }

  // Back to the starting view, spinning again: nothing selected.
  function reset(animate) {
    world.pointOfView(
      { lat: config.initial.lat, lng: config.initial.lng, altitude: config.initial.altitude },
      animate && !config.reduceMotion ? config.flightMs : 0
    );
    controls.autoRotate = !config.reduceMotion;
  }

  // Trips change after the page is built (created, joined, deleted): swap the markers.
  function setPoints(points) {
    if (!Array.isArray(points)) return;
    var clean = points
      .filter(function (p) {
        return p && typeof p.lat === "number" && typeof p.lng === "number" &&
          isFinite(p.lat) && isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
      })
      .map(function (p) { return { id: String(p.id), lat: p.lat, lng: p.lng }; });
    world.pointsData(clean).ringsData(clean).arcsData(arcsFor(clean));
  }

  // Stop drawing while the screen is hidden (another screen on top): saves battery.
  function setPaused(paused) {
    if (paused) world.pauseAnimation();
    else world.resumeAnimation();
  }

  // Native calls window.tripsplit.*(...) through injectJavaScript.
  window.tripsplit = { flyTo: flyTo, reset: reset, setPoints: setPoints, setPaused: setPaused };

  // Web (iframe) sends { type: 'flyTo', lat, lng } with postMessage.
  window.addEventListener('message', function (event) {
    var data = event.data;
    if (data && data.type === 'flyTo') flyTo(data.lat, data.lng);
    if (data && data.type === 'setPoints') setPoints(data.points);
    if (data && data.type === 'setPaused') setPaused(data.paused === true);
    if (data && data.type === 'reset') reset(data.animate === true);
  });
})();
</script>
</body>
</html>`;
}
