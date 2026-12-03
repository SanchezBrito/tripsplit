/**
 * The globe runs inside a WebView (native) or an iframe (web): a tiny web page with
 * globe.gl (three.js) drawing the real countries (Natural Earth outlines, public domain,
 * bundled in world.json) in the colors of the user's theme. This file builds that page.
 *
 * Security:
 * - globe.gl is pinned to an exact version and loaded with Subresource Integrity (SRI):
 *   if the CDN ever served a different file, the browser would refuse to run it.
 * - The only data injected are numbers and colors we create ourselves, serialised as JSON
 *   with "<" escaped so it can never close the <script> tag.
 */

import world from './world.json';

export const GLOBE_GL = {
  url: 'https://unpkg.com/globe.gl@2.46.2/dist/globe.gl.min.js',
  integrity: 'sha384-1uolMBZ25k3zJcNwCLEv49+L+m2dZudqAzsoSAJfQTzDCSBxJzrMuZ2dkp/5JKiT',
} as const;

/**
 * Country outlines, one entry per polygon (a country with islands has several), with its
 * ISO code so a country can be lit up. Rings are [point] = [lng, lat]. Bundled: no download.
 */
const COUNTRIES: { iso: string; rings: number[][][] }[] = (
  world.shapes as { iso: string; polygons: number[][][][] }[]
).flatMap((shape) => shape.polygons.map((rings) => ({ iso: shape.iso, rings })));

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
  /** Ink of the passport stamp: the country lit up at the end of a spin. */
  stamp?: string;
};

/** Only ISO codes (two capital letters) ever reach the page. */
export function isCountryCode(value: string): boolean {
  return /^[A-Z]{2}$/.test(value);
}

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
    stamp: config.stamp ?? config.accent,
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

  // Country lit up in stamp ink at the end of a spin (spinTo), or null.
  var highlighted = null;

  var el = document.getElementById('globe');
  var world = new Globe(el, { rendererConfig: { antialias: true, alpha: true } })
    .width(window.innerWidth)
    .height(window.innerHeight)
    .backgroundColor('rgba(0,0,0,0)')
    // The real countries, flat-painted: an illustrated map rather than a satellite photo.
    .polygonsData(config.countries.map(function (country) {
      return { iso: country.iso, geometry: { type: 'Polygon', coordinates: country.rings } };
    }))
    .polygonCapColor(function (d) { return d.iso === highlighted ? config.stamp : config.land; })
    .polygonSideColor(function () { return 'rgba(0,0,0,0)'; })
    .polygonStrokeColor(function () { return config.border; })
    .polygonAltitude(function (d) { return d.iso === highlighted ? 0.035 : 0.006; })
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
  // Nobody drags the globe: it moves by itself (tour of the trips, or a slow spin).
  controls.enableRotate = false;
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.autoRotate = false;
  controls.autoRotateSpeed = 0.5;

  // Without dragging, every swipe over the globe scrolls the screen. Set after the
  // controls, which otherwise claim every touch. Tapping a marker still works.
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

  function isCoordinate(lat, lng) {
    return typeof lat === 'number' && typeof lng === 'number' &&
      isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  }

  /** Moves the camera to a place and returns how long the flight takes (ms). */
  function flyCamera(lat, lng) {
    var target = { lat: lat, lng: lng, altitude: FOCUS_ALTITUDE };
    if (config.reduceMotion) {
      world.pointOfView(target, 0);
      return 0;
    }
    var distance = angularDistance(world.pointOfView(), target);
    var ms = Math.min(config.flightMs, MIN_FLIGHT_MS + distance * 5);
    world.pointOfView(target, ms);
    return ms;
  }

  // ---------------------------------------------------------------------------
  // Tour: with trips, the globe visits them one after another (a short stop at each).
  // Without trips, it just spins slowly. "Reduce motion" turns both off.
  // ---------------------------------------------------------------------------
  var TOUR_FIRST_STOP_MS = 1200;
  var TOUR_STOP_MS = 3500;
  /** After the app shows a trip (carousel), the tour waits this long before going on. */
  var TOUR_RESUME_MS = 10000;
  var tourPoints = config.points;
  var tourIndex = 0;
  var tourTimer = null;
  var paused = false;

  function stopTour() {
    if (tourTimer) clearTimeout(tourTimer);
    tourTimer = null;
    controls.autoRotate = false;
  }

  function startTour(delay) {
    stopTour();
    if (paused || config.reduceMotion) return;
    if (tourPoints.length === 0) {
      controls.autoRotate = true;
      return;
    }
    tourTimer = setTimeout(tourStep, delay);
  }

  function tourStep() {
    var point = tourPoints[tourIndex % tourPoints.length];
    tourIndex = (tourIndex + 1) % tourPoints.length;
    var flight = flyCamera(point.lat, point.lng);
    // A single trip: fly there once and stay.
    tourTimer = tourPoints.length > 1 ? setTimeout(tourStep, flight + TOUR_STOP_MS) : null;
  }

  // The app shows one trip (a card in the carousel): go there, then resume the tour.
  function flyTo(lat, lng) {
    if (!isCoordinate(lat, lng)) return;
    stopTour();
    flyCamera(lat, lng);
    tourTimer = setTimeout(function () { startTour(0); }, TOUR_RESUME_MS);
  }

  // Back to the starting view; the tour starts again from the first trip.
  function reset(animate) {
    stopTour();
    world.pointOfView(
      { lat: config.initial.lat, lng: config.initial.lng, altitude: config.initial.altitude },
      animate && !config.reduceMotion ? config.flightMs : 0
    );
    tourIndex = 0;
    startTour(TOUR_FIRST_STOP_MS);
  }

  // Trips change after the page is built (created, joined, deleted): swap the markers.
  function setPoints(points) {
    if (!Array.isArray(points)) return;
    var clean = points
      .filter(function (p) { return p && isCoordinate(p.lat, p.lng); })
      .map(function (p) { return { id: String(p.id), lat: p.lat, lng: p.lng }; });
    world.pointsData(clean).ringsData(clean).arcsData(arcsFor(clean));
    var hadPoints = tourPoints.length > 0;
    tourPoints = clean;
    tourIndex = 0;
    // Only restart when the tour is running, not while a chosen trip is being shown.
    if (!paused && (tourTimer === null || !hadPoints)) startTour(TOUR_FIRST_STOP_MS);
  }

  // Stop drawing while the screen is hidden (another screen on top): saves battery.
  function setPaused(value) {
    paused = value;
    if (paused) {
      stopTour();
      world.pauseAnimation();
    } else {
      world.resumeAnimation();
      startTour(TOUR_FIRST_STOP_MS);
    }
  }

  // ---------------------------------------------------------------------------
  // Roulette (completing a trip): two fast turns that slow down and stop on the trip's
  // country, which then rises in stamp ink. Tells the app when it is done.
  // ---------------------------------------------------------------------------
  var SPIN_MS = 3400;
  var SPIN_TURNS = 2;

  function light(iso) {
    highlighted = iso;
    world.polygonsTransitionDuration(config.reduceMotion ? 0 : 700);
    // Setting the accessors again makes globe.gl repaint the countries.
    world
      .polygonCapColor(function (d) { return d.iso === highlighted ? config.stamp : config.land; })
      .polygonAltitude(function (d) { return d.iso === highlighted ? 0.035 : 0.006; });
  }

  function spinTo(lat, lng, iso) {
    if (!isCoordinate(lat, lng)) return;
    stopTour();
    var country = typeof iso === 'string' && /^[A-Z]{2}$/.test(iso) ? iso : null;
    function done() {
      light(country);
      notify('tripsplit-spin-done');
    }
    if (config.reduceMotion) {
      world.pointOfView({ lat: lat, lng: lng, altitude: FOCUS_ALTITUDE }, 0);
      done();
      return;
    }
    var start = world.pointOfView();
    // Always spin the same way (eastward), the full turns plus what is left to the target.
    var rest = (((lng - start.lng) % 360) + 360) % 360;
    var total = SPIN_TURNS * 360 + rest;
    var began = null;
    function frame(now) {
      if (began === null) began = now;
      var progress = Math.min(1, (now - began) / SPIN_MS);
      var eased = 1 - Math.pow(1 - progress, 4); // fast start, long slow stop
      var current = start.lng + total * eased;
      world.pointOfView({
        lat: start.lat + (lat - start.lat) * eased,
        lng: ((((current + 180) % 360) + 360) % 360) - 180,
        altitude: start.altitude + (FOCUS_ALTITUDE - start.altitude) * eased
      }, 0);
      if (progress < 1) requestAnimationFrame(frame);
      else done();
    }
    requestAnimationFrame(frame);
  }

  startTour(TOUR_FIRST_STOP_MS);

  // Native calls window.tripsplit.*(...) through injectJavaScript.
  window.tripsplit = {
    flyTo: flyTo, reset: reset, setPoints: setPoints, setPaused: setPaused, spinTo: spinTo
  };

  // Web (iframe) sends { type: 'flyTo', lat, lng } with postMessage.
  window.addEventListener('message', function (event) {
    var data = event.data;
    if (data && data.type === 'flyTo') flyTo(data.lat, data.lng);
    if (data && data.type === 'setPoints') setPoints(data.points);
    if (data && data.type === 'setPaused') setPaused(data.paused === true);
    if (data && data.type === 'reset') reset(data.animate === true);
    if (data && data.type === 'spinTo') spinTo(data.lat, data.lng, data.iso);
  });
})();
</script>
</body>
</html>`;
}
