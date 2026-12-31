import React, { useState, useEffect, useRef } from "react";
import { supabase } from "./supabaseClient";
import {
  Car, Plane, MapPinned, Key, ShoppingBag, UtensilsCrossed, Truck,
  Briefcase, Users, Bell, Menu, ChevronRight, ArrowLeft, MapPin, Circle,
  Square, Navigation, Zap, Users2, CheckCircle2, PlaneLanding, PlaneTakeoff,
  Calendar, Clock, ArrowRightLeft, Route, Search,
  Plus, Tag, X, Star, ShoppingBag as Bag, Minus,
  Package, Phone,
  Mail, LogOut, Power, Sparkles, Send, Bot, Shield, User, Check,
  Link, Globe, Trophy, MessageCircle, Mic, RefreshCw, Flag, Image as ImageIcon, PhoneOff, PhoneCall,
  Settings, LogIn, HelpCircle, Building2, MoreVertical, Download, Info, Smartphone, Wallet, Lock
} from "lucide-react";

/* ---------- support contact ---------- */
const SUPPORT_EMAIL = "sayyaradrive.sa@outlook.com";

/* ---------- PWA install prompt (captured early so it isn't missed if Home mounts after the browser fires it) ---------- */
let capturedInstallPrompt = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    capturedInstallPrompt = e;
    window.dispatchEvent(new Event("sayyara-install-available"));
  });
  window.addEventListener("appinstalled", () => {
    capturedInstallPrompt = null;
    window.dispatchEvent(new Event("sayyara-install-available"));
  });
}

/* ---------- shared tokens ---------- */
const BG = "#070E1F", CARD = "#101B36", BORDER = "#1E2E52";
const GOLD = "#D9A653", GREEN = "#5B8FD4", TEXT = "#F1F5FB";
const LOGO_URI = "/logo.jpg";
const MUTE = "#9FB0CE", FAINT = "#6C7FA6";

/* ---------- LUXURY LIGHT THEME (Home / Car Rental / Ride booking only) ---------- */
const LUX_BG = "#FAF7F2", LUX_BG2 = "#F5F1E8";
const LUX_CARD = "#FFFFFF", LUX_CARD_TINT = "#FBF8F1";
const LUX_GOLD = "#D4AF37", LUX_GOLD_DEEP = "#B8952C";
const LUX_NAVY = "#10243D", LUX_TEXT = "#14243A";
const LUX_MUTE = "#5B6B7A", LUX_FAINT = "#8A94A6";
const LUX_BORDER = "rgba(212,175,55,0.22)", LUX_BORDER_SOFT = "rgba(16,36,61,0.08)";
const LUX_ACCENT = "#2F6F5E";
const luxGlass = { background: "rgba(255,255,255,0.72)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)", border: `1px solid ${LUX_BORDER}`, boxShadow: "0 8px 30px rgba(16,36,61,0.08)" };
const luxCardStyle = { background: LUX_CARD, border: `1px solid ${LUX_BORDER_SOFT}`, boxShadow: "0 4px 20px rgba(16,36,61,0.06)" };
const luxGoldBtn = { background: `linear-gradient(135deg, ${LUX_GOLD}, ${LUX_GOLD_DEEP})`, color: "#FFFFFF", boxShadow: "0 8px 20px rgba(212,175,55,0.35)" };
function LuxHero({ title, subtitle, eyebrow, icon: Icon }) {
  return (
    <div className="relative mx-5 mt-3 mb-5 rounded-3xl overflow-hidden" style={{ height: 168 }}>
      <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${LUX_NAVY} 0%, #1C3A5E 55%, ${LUX_GOLD_DEEP} 130%)` }} />
      <div className="absolute inset-0 opacity-25" style={{ backgroundImage: "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.5), transparent 40%), radial-gradient(circle at 85% 75%, rgba(212,175,55,0.6), transparent 45%)" }} />
      <div className="relative h-full flex flex-col justify-center px-6">
        {eyebrow && (
          <div className="inline-flex items-center gap-1.5 mb-2">
            {Icon && <Icon size={13} color={LUX_GOLD} />}
            <span className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: LUX_GOLD }}>{eyebrow}</span>
          </div>
        )}
        <h1 className="text-2xl font-bold text-white leading-tight" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>{title}</h1>
        {subtitle && <p className="text-[12px] mt-1.5 max-w-[85%]" style={{ color: "rgba(255,255,255,0.75)" }}>{subtitle}</p>}
      </div>
    </div>
  );
}
function LuxPillTabs({ tabs, active, onChange }) {
  return (
    <div className="flex gap-2 px-5 mb-4 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className="shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-all"
          style={active === tab.id ? luxGoldBtn : { background: LUX_CARD, color: LUX_MUTE, border: `1px solid ${LUX_BORDER_SOFT}` }}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

const HERE_API_KEY = "-ZUX_FxV-ok4896M-TXR2aqAShTd04KfYRqS_3_JGAM";

// Routes HERE's REST APIs (geocode/reverse-geocode/routing/autosuggest)
// through a Supabase Edge Function so the API key never appears in these
// requests from the browser. Pass a URL with NO apiKey param — the server
// attaches the real key. (The map-rendering key above is separate and
// necessarily client-visible, same as any JS map SDK — see HERE_API_KEY.)
async function hereFetch(url, options) {
  const { data, error } = await supabase.functions.invoke("here-proxy", { body: { url } });
  if (error) throw error;
  return { ok: true, json: async () => data };
}

// Signs up a new business account, but correctly handles the case where the
// email is already registered (e.g. the same person registering a second
// business type with the same email) — Supabase silently "succeeds" on
// signUp for an existing email but returns a user object with no real,
// usable identity attached, which previously caused broken accounts that
// could never log in. This detects that and falls back to signing in.
async function signUpOrLinkExisting(email, password, roleData) {
  const { data: authData, error: signUpError } = await supabase.auth.signUp({
    email, password, options: { data: roleData },
  });
  if (signUpError) throw signUpError;

  const isExistingAccount = !authData.user || (authData.user.identities && authData.user.identities.length === 0);
  if (!isExistingAccount) {
    return authData.user.id;
  }

  // Email already belongs to an account — try the password they just typed.
  const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
  if (signInError) {
    throw new Error("This email is already registered to another account here. Please enter the same password you used before, or use a different email.");
  }
  return signInData.user.id;
}

/* ---------- shared HERE Maps SDK loader ---------- */
let hereSdkPromise = null;
/* ---------- shared push notification sender ---------- */
async function sendPush(driverPhone, title, body) {
  if (!driverPhone) return;
  try {
    await fetch("/api/send-push", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ driverPhone, title, body }),
    });
  } catch (e) { /* push is best-effort; in-app notification already saved */ }
}

/* ---------- lightweight in-memory cache (cuts redundant API calls when navigating back/forth) ---------- */
const _dataCache = new Map();
async function cachedFetch(key, fetchFn, ttlMs = 60000) {
  const cached = _dataCache.get(key);
  if (cached && Date.now() - cached.ts < ttlMs) return cached.data;
  const data = await fetchFn();
  if (data != null) _dataCache.set(key, { data, ts: Date.now() });
  return data;
}

function loadHereMapsSDK() {
  if (hereSdkPromise) return hereSdkPromise;
  hereSdkPromise = new Promise((resolve, reject) => {
    function loadScript(src) {
      return new Promise((res, rej) => {
        if (document.querySelector(`script[src="${src}"]`)) return res();
        const s = document.createElement("script"); s.src = src; s.async = true;
        s.onload = res; s.onerror = () => rej(new Error("fail"));
        document.head.appendChild(s);
      });
    }
    function loadCss(href) {
      if (document.querySelector(`link[href="${href}"]`)) return;
      const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; document.head.appendChild(l);
    }
    (async () => {
      try {
        loadCss("https://js.api.here.com/v3/3.1/mapsjs-ui.css");
        await loadScript("https://js.api.here.com/v3/3.1/mapsjs-core.js");
        await loadScript("https://js.api.here.com/v3/3.1/mapsjs-service.js");
        await loadScript("https://js.api.here.com/v3/3.1/mapsjs-ui.js");
        await loadScript("https://js.api.here.com/v3/3.1/mapsjs-mapevents.js");
        resolve();
      } catch (e) { reject(e); }
    })();
  });
  return hereSdkPromise;
}

/* ---------- LIVE DRIVER TRACKING MAP (passenger side — shows driver marker moving toward pickup) ---------- */
function LiveDriverMap({ pickupCoords, driverLat, driverLng }) {
  const mapDivRef = useRef(null);
  const mapObjRef = useRef(null);
  const driverMarkerRef = useRef(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let cancelled = false;
    loadHereMapsSDK().then(() => {
      if (cancelled || !window.H || !mapDivRef.current || mapObjRef.current) return;
      const platform = new window.H.service.Platform({ apikey: HERE_API_KEY });
      const defaultLayers = platform.createDefaultLayers();
      const map = new window.H.Map(mapDivRef.current, defaultLayers.vector.normal.map, { zoom: 13, center: pickupCoords, pixelRatio: window.devicePixelRatio || 1 });
      new window.H.mapevents.Behavior(new window.H.mapevents.MapEvents(map));
      const pickupIcon = new window.H.map.Icon("data:image/svg+xml;base64," + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect x="3" y="3" width="14" height="14" rx="3" fill="#5B8FD4" stroke="#070E1F" stroke-width="2"/></svg>`));
      map.addObject(new window.H.map.Marker(pickupCoords, { icon: pickupIcon }));
      if (driverLat && driverLng) {
        const carIcon = new window.H.map.Icon("data:image/svg+xml;base64," + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26"><circle cx="13" cy="13" r="11" fill="#0F211E" stroke="#D9A653" stroke-width="2"/><path d="M8 15 L9 11 Q9.5 10 10.5 10 H15.5 Q16.5 10 17 11 L18 15 Z" fill="#D9A653"/></svg>`), { anchor: { x: 13, y: 13 } });
        const marker = new window.H.map.Marker({ lat: driverLat, lng: driverLng }, { icon: carIcon });
        map.addObject(marker);
        driverMarkerRef.current = marker;
        map.getViewModel().setLookAtData({ bounds: new window.H.geo.Rect(
          Math.max(pickupCoords.lat, driverLat) + 0.01, Math.min(pickupCoords.lng, driverLng) - 0.01,
          Math.min(pickupCoords.lat, driverLat) - 0.01, Math.max(pickupCoords.lng, driverLng) + 0.01,
        ) });
      }
      mapObjRef.current = map;
      setStatus("ready");
      window.addEventListener("resize", () => map.getViewPort().resize());
    }).catch(() => setStatus("error"));
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!mapObjRef.current || !window.H || !driverLat || !driverLng) return;
    if (driverMarkerRef.current) {
      driverMarkerRef.current.setGeometry({ lat: driverLat, lng: driverLng });
    } else {
      const carIcon = new window.H.map.Icon("data:image/svg+xml;base64," + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26"><circle cx="13" cy="13" r="11" fill="#0F211E" stroke="#D9A653" stroke-width="2"/><path d="M8 15 L9 11 Q9.5 10 10.5 10 H15.5 Q16.5 10 17 11 L18 15 Z" fill="#D9A653"/></svg>`), { anchor: { x: 13, y: 13 } });
      const marker = new window.H.map.Marker({ lat: driverLat, lng: driverLng }, { icon: carIcon });
      mapObjRef.current.addObject(marker);
      driverMarkerRef.current = marker;
    }
  }, [driverLat, driverLng]);

  return (
    <div className="w-full rounded-2xl overflow-hidden relative mt-4" style={{ height: 160, background: CARD, border: `1px solid ${BORDER}` }}>
      <div ref={mapDivRef} className="w-full h-full" />
      {status === "loading" && <div className="absolute inset-0 flex items-center justify-center" style={{ background: CARD }}><Navigation size={18} color={GOLD} /></div>}
      {status === "error" && <div className="absolute inset-0 flex items-center justify-center" style={{ background: CARD }}><p className="text-[10px]" style={{ color: FAINT }}>Map unavailable</p></div>}
    </div>
  );
}

/* ---------- CHECKPOINT ALERT SOUND (distinct from ride-offer alert) ---------- */
function playCheckpointAlertSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    function beep(freq, delay, dur) {
      setTimeout(() => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = "square"; o.frequency.value = freq;
        o.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
        o.start(); o.stop(ctx.currentTime + dur + 0.02);
      }, delay);
    }
    beep(660, 0, 0.18); beep(660, 200, 0.18); beep(660, 400, 0.25);
  } catch (e) { /* audio is best-effort */ }
}

/* ---------- LIGHTWEIGHT ANALYTICS (page views, no external service) ---------- */
function getAnalyticsSessionId() {
  try {
    let id = localStorage.getItem("sayyara_session_id");
    if (!id) {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem("sayyara_session_id", id);
    }
    return id;
  } catch (e) {
    return "anon-" + Date.now();
  }
}
function logPageView(page) {
  try {
    supabase.from("analytics_events").insert({ page, session_id: getAnalyticsSessionId() }).then(() => {});
  } catch (e) { /* best-effort */ }
}

function distanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1), dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/* ---------- SOUND ALERT (used for driver-side new ride offer notification, no external file needed) ---------- */
function playOfferAlertSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    function beep(freq, delay) {
      setTimeout(() => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = "sine"; o.frequency.value = freq;
        o.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.65, ctx.currentTime + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.28);
        o.start(); o.stop(ctx.currentTime + 0.3);
      }, delay);
    }
    beep(880, 0); beep(1100, 220); beep(880, 440);
  } catch (e) { /* audio is best-effort */ }
}

// Repeats the same three-tone alert every 2.5s to act as an incoming-call ringtone,
// since browsers won't play a real ringtone without a user-uploaded audio file.
function startRingtone(intervalRef) {
  playOfferAlertSound();
  intervalRef.current = setInterval(playOfferAlertSound, 2500);
}
function stopRingtone(intervalRef) {
  if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
}

const SAUDI_CITY_COORDS = {
  Riyadh: { lat: 24.7136, lng: 46.6753 },
  Jeddah: { lat: 21.4858, lng: 39.1925 },
  Makkah: { lat: 21.3891, lng: 39.8579 },
  Madinah: { lat: 24.5247, lng: 39.5692 },
  Dammam: { lat: 26.4207, lng: 50.0888 },
  Khobar: { lat: 26.2172, lng: 50.1971 },
  Taif: { lat: 21.2703, lng: 40.4158 },
  Abha: { lat: 18.2164, lng: 42.5053 },
  Tabuk: { lat: 28.3838, lng: 36.5550 },
  Najran: { lat: 17.4924, lng: 44.1277 },
  Jazan: { lat: 16.8892, lng: 42.5511 },
  "Al Kharj": { lat: 24.1556, lng: 47.3350 },
  Buraidah: { lat: 26.3260, lng: 43.9750 },
  "Khamis Mushait": { lat: 18.3000, lng: 42.7333 },
  Hofuf: { lat: 25.3833, lng: 49.5833 },
  Sakaka: { lat: 29.9697, lng: 40.2064 },
  Jubail: { lat: 27.0046, lng: 49.6460 }, Qassim: { lat: 26.3260, lng: 43.9750 },
  Yanbu: { lat: 24.0895, lng: 38.0618 }, Hail: { lat: 27.5114, lng: 41.7208 },
  Doha: { lat: 25.2854, lng: 51.5310 }, "Al Rayyan": { lat: 25.2919, lng: 51.4244 },
  "Al Wakrah": { lat: 25.1659, lng: 51.5975 }, "Al Khor": { lat: 25.6804, lng: 51.4969 },
  Lusail: { lat: 25.4200, lng: 51.4900 }, "Umm Salal": { lat: 25.4150, lng: 51.4040 },
  "Al Daayen": { lat: 25.5700, lng: 51.4800 }, Mesaieed: { lat: 24.9900, lng: 51.5500 }, Dukhan: { lat: 25.4200, lng: 50.7800 },
  "Kuwait City": { lat: 29.3759, lng: 47.9774 }, Hawalli: { lat: 29.3327, lng: 48.0292 },
  Salmiya: { lat: 29.3336, lng: 48.0757 }, Farwaniya: { lat: 29.2775, lng: 47.9589 },
  Ahmadi: { lat: 29.0769, lng: 48.0838 }, Jahra: { lat: 29.3375, lng: 47.6581 },
  Mangaf: { lat: 29.0950, lng: 48.1250 }, Fahaheel: { lat: 29.0833, lng: 48.1333 }, "Sabah Al Salem": { lat: 29.2600, lng: 48.0500 },
  Manama: { lat: 26.2285, lng: 50.5860 }, Muharraq: { lat: 26.2572, lng: 50.6111 },
  Riffa: { lat: 26.1300, lng: 50.5550 }, "Hamad Town": { lat: 26.1147, lng: 50.5133 },
  "Isa Town": { lat: 26.1736, lng: 50.5478 }, Sitra: { lat: 26.1536, lng: 50.6186 },
  Budaiya: { lat: 26.2140, lng: 50.4500 }, Jidhafs: { lat: 26.2167, lng: 50.5333 },
  Dubai: { lat: 25.2048, lng: 55.2708 }, "Abu Dhabi": { lat: 24.4539, lng: 54.3773 },
  Sharjah: { lat: 25.3463, lng: 55.4209 }, Ajman: { lat: 25.4052, lng: 55.5136 },
  "Ras Al Khaimah": { lat: 25.8007, lng: 55.9762 }, Fujairah: { lat: 25.1288, lng: 56.3265 },
  "Umm Al Quwain": { lat: 25.5647, lng: 55.5534 }, "Al Ain": { lat: 24.2075, lng: 55.7447 },
  Muscat: { lat: 23.5880, lng: 58.3829 }, Salalah: { lat: 17.0197, lng: 54.0897 },
  Sohar: { lat: 24.3475, lng: 56.7075 }, Nizwa: { lat: 22.9333, lng: 57.5333 },
  Sur: { lat: 22.5667, lng: 59.5289 }, Ibri: { lat: 23.2257, lng: 56.5158 },
  Barka: { lat: 23.7070, lng: 57.8880 }, Seeb: { lat: 23.6700, lng: 58.1900 },
};
function cityCoords(city) { return SAUDI_CITY_COORDS[city] || SAUDI_CITY_COORDS.Riyadh; }

/* ---------- reusable draggable pickup pin map ---------- */
function PinMapPicker({ coords, onMove, height = 150, destination = null, routeRequestId = 0 }) {
  const mapDivRef = useRef(null);
  const mapObjRef = useRef(null);
  const markerRef = useRef(null);
  const destMarkerRef = useRef(null);
  const routeLineRef = useRef(null);
  const [status, setStatus] = useState("loading");
  const [routeInfo, setRouteInfo] = useState(null);
  const [routing, setRouting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        await loadHereMapsSDK();
        if (cancelled || !window.H || !mapDivRef.current) return;
        const platform = new window.H.service.Platform({ apikey: HERE_API_KEY });
        const defaultLayers = platform.createDefaultLayers();
        const map = new window.H.Map(mapDivRef.current, defaultLayers.vector.normal.map, { zoom: 14, center: coords, pixelRatio: window.devicePixelRatio || 1 });
        const behavior = new window.H.mapevents.Behavior(new window.H.mapevents.MapEvents(map));
        const icon = new window.H.map.Icon(
          "data:image/svg+xml;base64," + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30"><circle cx="15" cy="15" r="9" fill="#D9A653" stroke="#0F211E" stroke-width="3"/></svg>`),
          { size: { w: 30, h: 30 }, anchor: { x: 15, y: 15 } }
        );
        const marker = new window.H.map.Marker(coords, { icon, volatility: true });
        marker.draggable = true;
        map.addObject(marker);
        map.addEventListener("dragstart", (ev) => { if (ev.target === marker) map.getViewPort().element.style.cursor = "grabbing"; });
        map.addEventListener("drag", (ev) => {
          if (ev.target !== marker) return;
          const pointer = ev.currentPointer;
          marker.setGeometry(map.screenToGeo(pointer.viewportX, pointer.viewportY));
        });
        map.addEventListener("dragend", (ev) => {
          if (ev.target !== marker) return;
          map.getViewPort().element.style.cursor = "default";
          const geo = marker.getGeometry();
          onMove({ lat: geo.lat, lng: geo.lng });
        });
        map.addEventListener("tap", (ev) => {
          if (ev.target !== map) return;
          const pointer = ev.currentPointer;
          const geo = map.screenToGeo(pointer.viewportX, pointer.viewportY);
          marker.setGeometry(geo);
          onMove({ lat: geo.lat, lng: geo.lng });
        });
        markerRef.current = marker;
        mapObjRef.current = map;
        window.addEventListener("resize", () => map.getViewPort().resize());
        setStatus("ready");
      } catch (e) { if (!cancelled) setStatus("error"); }
    }
    init();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (mapObjRef.current && markerRef.current && status === "ready") {
      mapObjRef.current.setCenter(coords);
      markerRef.current.setGeometry(coords);
    }
  }, [coords.lat, coords.lng]);

  // Draw/update the destination pin whenever it's provided
  useEffect(() => {
    if (!mapObjRef.current || status !== "ready" || !window.H) return;
    if (destMarkerRef.current) {
      mapObjRef.current.removeObject(destMarkerRef.current);
      destMarkerRef.current = null;
    }
    if (destination) {
      const destIcon = new window.H.map.Icon(
        "data:image/svg+xml;base64," + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28"><circle cx="14" cy="14" r="9" fill="#5B8FD4" stroke="#0F211E" stroke-width="3"/></svg>`),
        { size: { w: 28, h: 28 }, anchor: { x: 14, y: 14 } }
      );
      const destMarker = new window.H.map.Marker(destination, { icon: destIcon });
      mapObjRef.current.addObject(destMarker);
      destMarkerRef.current = destMarker;
    }
  }, [destination?.lat, destination?.lng, status]);

  // Find route — only runs when the person taps the "Find route" button
  // (routeRequestId increments), not automatically on every pin move.
  useEffect(() => {
    if (!routeRequestId || !mapObjRef.current || !destination || status !== "ready" || !window.H) return;
    let cancelled = false;
    async function findRoute() {
      setRouting(true);
      setRouteInfo(null);
      if (routeLineRef.current) { mapObjRef.current.removeObject(routeLineRef.current); routeLineRef.current = null; }
      try {
        const res = await hereFetch(`https://router.hereapi.com/v8/routes?transportMode=car&origin=${coords.lat},${coords.lng}&destination=${destination.lat},${destination.lng}&return=summary,polyline`);
        const data = await res.json();
        const route = data?.routes?.[0];
        if (cancelled) return;
        if (route?.sections?.[0]?.polyline) {
          const lineString = window.H.geo.LineString.fromFlexiblePolyline(route.sections[0].polyline);
          const routeLine = new window.H.map.Polyline(lineString, { style: { lineWidth: 4, strokeColor: "#D9A653" } });
          mapObjRef.current.addObject(routeLine);
          routeLineRef.current = routeLine;
          mapObjRef.current.getViewModel().setLookAtData({ bounds: routeLine.getBoundingBox() });
          const summary = route.sections[0].summary;
          if (summary) setRouteInfo({ km: (summary.length / 1000).toFixed(1), mins: Math.round(summary.duration / 60) });
        }
      } catch (e) { /* best-effort */ }
      if (!cancelled) setRouting(false);
    }
    findRoute();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeRequestId]);

  return (
    <div className="rounded-2xl overflow-hidden relative mb-4" style={{ height, background: CARD, border: `1px solid ${BORDER}` }}>
      <div ref={mapDivRef} className="w-full h-full" />
      {status === "loading" && <div className="absolute inset-0 flex items-center justify-center" style={{ background: CARD }}><Navigation size={18} color={GOLD} /></div>}
      {status === "error" && <div className="absolute inset-0 flex items-center justify-center px-6 text-center" style={{ background: CARD }}><p className="text-[11px]" style={{ color: FAINT }}>Map couldn't load — check connection.</p></div>}
      {status === "ready" && !destination && <p className="absolute bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full text-[10px]" style={{ background: "rgba(15,33,30,0.85)", color: FAINT }}>Drag the pin to set pickup point</p>}
      {routing && <p className="absolute bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full text-[10px]" style={{ background: "rgba(15,33,30,0.85)", color: GOLD }}>Finding route…</p>}
      {routeInfo && !routing && <p className="absolute bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full text-[10px] font-semibold" style={{ background: "rgba(15,33,30,0.85)", color: GOLD }}>{routeInfo.km} km · {routeInfo.mins} min</p>}
    </div>
  );
}


/* ---------- Saudi Arabia cities & districts ---------- */
const SAUDI_CITIES = {
  Riyadh: ["Al Olaya", "Al Malaz", "Al Naseem", "Al Yasmin", "King Fahd District", "Al Sulimaniyah", "Diriyah", "Al Rawdah", "Al Nakheel", "Al Malqa", "Al Narjis", "Hittin", "Al Wadi", "Al Sahafah", "Al Aqiq", "Al Ghadir", "King Abdullah District", "Al Nada", "Al Rabie", "Al Izdihar", "Al Falah", "Al Wurud", "Al Muruj", "An Nuzhah", "Qurtubah", "Al Rimal", "Ishbiliyah", "Al Rayyan", "Al Mursalat", "Al Munsiyah", "Al Andalus", "Al Rabwah", "Al Masif", "Al Muhammadiyah", "Diplomatic Quarter", "Al Murabba", "Ad Dirah", "Al Batha", "Umm Al Hamam East", "Umm Al Hamam West", "As Sulay", "Ad Dar Al Baida", "Al Manar", "Ash Shifa", "Ash Shuhada", "Al Fayha", "Al Jazeera", "Al Yamamah", "Namar", "Dhahrat Laban", "Irqah", "Al Aziziyah", "Laban", "Badr", "Uraija", "As Suwaidi", "Okaz", "Al Wisham", "Al Marwah", "Al Manakh", "Al Faisaliyah", "Salah Al Din", "Ar Rehab", "Ar Rahmaniyah", "Al Iskan", "Al Hazm", "Taybah", "As Salam", "Ad Dubbat", "Ar Rawabi", "Al Yarmuk", "Al Qadisiyah", "Ash Sharafeyah", "Ad Difa", "Al Khaleej"],
  Jeddah: ["Al Balad", "Al Hamra", "Al Rawdah", "Al Salamah", "Al Zahra", "Obhur", "Al Faisaliyah"],
  Dammam: ["Al Faisaliyah", "Al Shati", "Al Adamah", "Al Manar", "Uhud District"],
  Makkah: ["Al Aziziyah", "Al Awali", "Al Naseem", "Ajyad", "Al Shubaikah"],
  Madinah: ["Al Haram", "Quba", "Al Aziziyah", "Al Salam", "Al Naqa"],
  Khobar: ["Al Aqrabiyah", "Al Thuqbah", "Al Ulaya", "Al Rakah", "Al Bandariyah"],
  Taif: ["Al Hawiyah", "Shubra", "Al Salamah", "Al Faisaliyah"],
  Abha: ["Al Manhal", "Al Sad", "Al Numais", "Al Warood"],
  Tabuk: ["Al Wajh Road", "Al Muruj", "Al Nahdah", "Sharma"],
  Qassim: ["Buraidah Center", "Unaizah", "Al Rass", "Al Bukayriyah"],
  Jubail: ["Al Fanateer", "Al Huwaylat", "Al Deffi", "Al Jalmoodah"],
  Yanbu: ["Yanbu Al Bahr", "Yanbu Al Sinaiyah", "Al Sharaf"],
  Najran: ["Al Ma'athah", "Al Fahd", "Al Nasseem"],
  Hail: ["Al Salam", "Al Wadi", "Al Nafal"],
  Jazan: ["Al Rawdah", "Al Safa", "Al Muntazah"],
  "Al Kharj": ["Al Nasim", "Al Salhiyah", "Al Rowaidah"],
  Buraidah: ["Al Faysaliyah", "King Fahd", "Al Iskan"],
  "Khamis Mushait": ["Al Sad", "Al Nahdah", "Al Sharaf"],
  Hofuf: ["Al Muthanna", "Al Rakah", "Al Naseem"],
  Sakaka: ["Al Nakheel", "Al Wasat", "Al Sharqi"],
  "Al Ahsa": ["Al Hofuf", "Al Mubarraz"], "Hafar Al Batin": ["City Center"], Arar: ["City Center"], "Al Qunfudhah": ["City Center"], "Al Bahah": ["City Center"], "Al Dawadmi": ["City Center"], "Al Majmaah": ["City Center"], "Al Zulfi": ["City Center"], "Wadi Al Dawasir": ["City Center"], Bisha: ["City Center"], "Al Lith": ["City Center"], Rabigh: ["City Center"], "Al Ula": ["City Center"], "Al Wajh": ["City Center"], Duba: ["City Center"], "Ras Tanura": ["City Center"], Qatif: ["City Center"], Safwa: ["City Center"], Dhahran: ["City Center"], "King Khalid Military City": ["City Center"], "Al Qurayyat": ["City Center"], Turaif: ["City Center"], Rafha: ["City Center"], "Al Jouf": ["Sakaka"], "Sabya": ["City Center"], "Abu Arish": ["City Center"], "Samtah": ["City Center"], "Mahayil Asir": ["City Center"], "Al Namas": ["City Center"], "Tanomah": ["City Center"], "Baljurashi": ["City Center"], "Al Mandaq": ["City Center"], "Afif": ["City Center"], "Shaqra": ["City Center"], "Al Quwayiyah": ["City Center"], "Huraymila": ["City Center"], "Thadiq": ["City Center"], "Al Ghat": ["City Center"], "Unaizah": ["City Center"], "Al Rass": ["City Center"], "Al Bukayriyah": ["City Center"], "Al Badayea": ["City Center"], "Riyadh Al Khabra": ["City Center"], "Al Mithnab": ["City Center"], "Uyun Al Jawa": ["City Center"],
};
const SAUDI_CITY_LIST = Object.keys(SAUDI_CITIES);
const SAUDI_PLACES = SAUDI_CITY_LIST.flatMap((city) =>
  SAUDI_CITIES[city].map((district) => ({ label: `${district}, ${city}`, district, city }))
);

/* ---------- Gulf (Khaleej) countries: user sees only selected country, admin sees all ---------- */
const GULF_COUNTRIES = [
  { id: "SA", name: "Saudi Arabia", currency: "SAR", dial: "+966", cities: SAUDI_CITY_LIST },
  { id: "QA", name: "Qatar", currency: "QAR", dial: "+974", cities: ["Doha","Al Rayyan","Al Wakrah","Al Khor","Lusail","Umm Salal","Al Daayen","Mesaieed","Dukhan"] },
  { id: "KW", name: "Kuwait", currency: "KWD", dial: "+965", cities: ["Kuwait City","Hawalli","Salmiya","Farwaniya","Ahmadi","Jahra","Mangaf","Fahaheel","Sabah Al Salem"] },
  { id: "BH", name: "Bahrain", currency: "BHD", dial: "+973", cities: ["Manama","Muharraq","Riffa","Hamad Town","Isa Town","Sitra","Budaiya","Jidhafs"] },
  { id: "AE", name: "UAE", currency: "AED", dial: "+971", cities: ["Dubai","Abu Dhabi","Sharjah","Ajman","Ras Al Khaimah","Fujairah","Umm Al Quwain","Al Ain"] },
  { id: "OM", name: "Oman", currency: "OMR", dial: "+968", cities: ["Muscat","Salalah","Sohar","Nizwa","Sur","Ibri","Barka","Seeb"] },
];
function getSelectedCountry(){ try{ const v=localStorage.getItem("sd_country"); return GULF_COUNTRIES.some(c=>c.id===v)?v:"SA"; }catch(e){ return "SA"; } }
function setSelectedCountry(id){ try{ localStorage.setItem("sd_country",id); }catch(e){} window.dispatchEvent(new CustomEvent("sd-country-change",{detail:id})); }
function useCountry(){ const [c,setC]=useState(getSelectedCountry()); useEffect(()=>{ const h=(e)=>setC(e.detail||getSelectedCountry()); window.addEventListener("sd-country-change",h); return ()=>window.removeEventListener("sd-country-change",h); },[]); return c; }
function countryName(id){ return (GULF_COUNTRIES.find(c=>c.id===id)||GULF_COUNTRIES[0]).name; }
function countryCurrency(id){ return (GULF_COUNTRIES.find(c=>c.id===id)||GULF_COUNTRIES[0]).currency; }
function countryDial(id){ return (GULF_COUNTRIES.find(c=>c.id===id)||GULF_COUNTRIES[0]).dial; }
function countryCities(id){ return (GULF_COUNTRIES.find(c=>c.id===id)||GULF_COUNTRIES[0]).cities; }
const COUNTRY_URDU={SA:"سعودی عرب",QA:"قطر",KW:"کویت",BH:"بحرین",AE:"متحدہ عرب امارات",OM:"عمان"};
function newsHeading(id){ const n=countryName(id).replace("Saudi Arabia","Saudi"); return `Daily ${n} News`; }
function districtsFor(countryId,city){ if(countryId==="SA") return SAUDI_CITIES[city]||[city]; return [city]; }
/* Word-boundary matching only: substring matching misfiled e.g. "Dubai" as
   Saudi (contains "Duba") and could never match short cities like "Sur".
   Explicit country names win over city names; longest city match wins. */
const COUNTRY_ALIASES={SA:["saudi arabia","ksa","saudi"],QA:["qatar"],KW:["kuwait"],BH:["bahrain"],AE:["united arab emirates","uae","emirates"],OM:["oman"]};
const CITY_ALIASES={"ar-rayyan":"QA","ar rayyan":"QA","ad-dawhah":"QA","al-kuwait":"KW","al kuwayt":"KW","masqat":"OM","ash-shariqah":"AE"};
function hasPhrase(t,phrase){ const esc=phrase.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"); return new RegExp("(^|[^a-z])"+esc+"(?=$|[^a-z])").test(t); }
function inferCountry(text){ const t=String(text||"").toLowerCase().trim(); if(!t) return null;
  let best=null,bestLen=0;
  for(const c of GULF_COUNTRIES){ for(const a of COUNTRY_ALIASES[c.id]){ if(a.length>bestLen&&hasPhrase(t,a)){best=c.id;bestLen=a.length;} } }
  if(best) return best;
  for(const [alias,id] of Object.entries(CITY_ALIASES)){ if(alias.length>bestLen&&hasPhrase(t,alias)){best=id;bestLen=alias.length;} }
  for(const c of GULF_COUNTRIES){ for(const city of c.cities){ const cl=city.toLowerCase(); if(cl.length>bestLen&&hasPhrase(t,cl)){best=c.id;bestLen=cl.length;} } }
  return best; }
/* Fields are checked in priority order (city/location first, name/provider
   last) so a Doha restaurant called "Riyadh ..." stays in Qatar. Existing
   listings with no country signal are Saudi; unknown never leaks elsewhere. */
function inCountry(countryId, ...texts){ for(const text of texts){ const inferred=inferCountry(text); if(inferred) return inferred===countryId; } return countryId==="SA"; }
/* gallery/image columns may hold an array, a JSON string, or one URL. */
function asArray(v){ if(Array.isArray(v)) return v.filter(Boolean); if(typeof v==="string"&&v.trim()){ const t=v.trim(); if(t.startsWith("[")){ try{ const p=JSON.parse(t); if(Array.isArray(p)) return p.filter(Boolean); }catch(e){} } if(/^https?:\/\//i.test(t)) return [t]; } return []; }
function normalizeCityName(raw){ return String(raw||"").replace(/ Governorate$/i,"").replace(/^Al[- ]Jubayl$/i,"Jubail").replace(/^Ar[- ]Rayyan$/i,"Al Rayyan").replace(/^Ad[- ]Dawhah$/i,"Doha").replace(/^Al[- ]Kuwayt$/i,"Kuwait City").replace(/^Masqat$/i,"Muscat").trim(); }
function CountrySelector({ compact }){ const country=useCountry();
  return (<label className="flex items-center gap-1.5 rounded-full px-3 h-9 shrink-0" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
    <MapPin size={13} color={GOLD} />
    <select aria-label="Country" value={country} onChange={(e)=>setSelectedCountry(e.target.value)} className="bg-transparent outline-none text-[11px] font-semibold" style={{ color: TEXT }}>
      {GULF_COUNTRIES.map(c=><option key={c.id} value={c.id} style={{ background: CARD }}>{compact?c.id:c.name}</option>)}
    </select></label>); }

/* ---------- geolocation helper ---------- */
function detectLocation({ onStart, onSuccess, onError, _retriesLeft = 2 }) {
  if (!navigator.geolocation) {
    onError && onError("Geolocation isn't supported on this browser.", "unsupported");
    return;
  }
  onStart && onStart();

  async function resolveWithCoords(latitude, longitude) {
    try {
      const res = await hereFetch(
        `https://revgeocode.search.hereapi.com/v1/revgeocode?at=${latitude},${longitude}&lang=en-US`
      );
      if (!res.ok) throw new Error("reverse geocode failed");
      const data = await res.json();
      const address = data?.items?.[0]?.address;
      const label = address?.label || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
      const city = address?.city || null;
      try { localStorage.setItem("sayyara_last_location", JSON.stringify({ lat: latitude, lng: longitude, label, city, ts: Date.now() })); } catch (e) {}
      onSuccess && onSuccess({ lat: latitude, lng: longitude, label, city });
    } catch (e) {
      try { localStorage.setItem("sayyara_last_location", JSON.stringify({ lat: latitude, lng: longitude, label: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`, city: null, ts: Date.now() })); } catch (err) {}
      onSuccess && onSuccess({ lat: latitude, lng: longitude, label: `${latitude.toFixed(4)}, ${longitude.toFixed(4)} (address lookup failed)` });
    }
  }

  function handleFailure(err) {
    // Permission denied — no point retrying, and don't fall back silently since the user explicitly said no
    if (err.code === 1) {
      onError && onError("Location permission denied — allow location access for this site in your browser settings.", "denied");
      return;
    }
    // Timed out / unavailable — retry automatically a couple of times before giving up
    if (_retriesLeft > 0) {
      setTimeout(() => detectLocation({ onStart: undefined, onSuccess, onError, _retriesLeft: _retriesLeft - 1 }), 1200);
      return;
    }
    // Out of retries — fall back to last known location if we have one (offline recovery)
    try {
      const cached = JSON.parse(localStorage.getItem("sayyara_last_location") || "null");
      if (cached && Date.now() - cached.ts < 30 * 60 * 1000) {
        onSuccess && onSuccess({ lat: cached.lat, lng: cached.lng, label: `${cached.label} (last known location)`, city: cached.city });
        return;
      }
    } catch (e) {}
    const messages = { 2: "Your location is unavailable right now — try again.", 3: "Location request timed out — try again." };
    onError && onError(messages[err.code] || "Couldn't get your location.", "unavailable");
  }

  // A single getCurrentPosition() reading on mobile can return a coarse, network-based
  // fix before the GPS chip locks on. Sample for a few seconds and keep whichever
  // reading reports the best (lowest) accuracy radius, exiting early on a good fix.
  let best = null;
  let settled = false;
  let watchId = null;

  function settle() {
    if (settled) return;
    settled = true;
    if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    if (best) resolveWithCoords(best.lat, best.lng);
    else handleFailure({ code: 3 });
  }

  watchId = navigator.geolocation.watchPosition(
    (pos) => {
      const acc = pos.coords.accuracy ?? 9999;
      if (!best || acc < best.accuracy) {
        best = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: acc };
      }
      if (acc <= 15) settle(); // GPS-grade fix already — no need to keep waiting
    },
    (err) => {
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      if (best) { settle(); return; }
      handleFailure(err);
    },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
  );

  setTimeout(settle, 4000); // give the GPS chip a few seconds to refine before locking in the best sample
}

/* ---------- language system ---------- */
const LANGUAGES = [
  { code: "en", label: "English", native: "English" },
  { code: "ar", label: "Arabic", native: "العربية" },
  { code: "ur", label: "Urdu", native: "اردو" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "tl", label: "Tagalog", native: "Tagalog" },
];
const RTL_LANGS = ["ar", "ur"];

const TRANSLATIONS = {
  en: {
    tagline: "Driver jobs, car rentals, cargo, food and marketplace listings in Gulf countries.",
    whereTo: "Where to?",
    bookRideNow: "Book a Ride",
    bookARide: "Ride booking coming soon",
    cityTab: "City",
    driverHeader: "Driver",
    goOnline: "Go online",
    onlineLabel: "Online",
    services: "Services",
    available: "listings",
    home: "Home", activity: "Activity", wallet: "Wallet", profile: "Profile",
    ride: "Ride", cityRides: "City rides",
    airport: "Airport", transfers: "Transfers",
    intercity: "Outside city", cityToCity: "City to city",
    rentals: "Rentals", rentACar: "Car rental companies",
    marketplace: "Marketplace", buySell: "Listings · shopping coming soon",
    food: "Food", delivery: "Restaurants & menus",
    logistics: "Cargo", sendParcels: "Cargo companies",
    jobs: "Jobs", driveEarn: "Driver jobs",
    fleet: "Fleet", manageCars: "Manage cars",
    useMyLocation: "Use my current location",
    detecting: "Detecting location…",
  },
  ar: {
    tagline: "وظائف سائقين وتأجير سيارات وشحن وطعام وسوق في السعودية.",
    whereTo: "إلى أين؟",
    bookRideNow: "احجز رحلة",
    bookARide: "حجز الرحلات قريباً",
    cityTab: "المدينة",
    driverHeader: "السائق",
    goOnline: "اتصال",
    onlineLabel: "متصل",
    services: "الخدمات",
    available: "قوائم",
    home: "الرئيسية", activity: "النشاط", wallet: "المحفظة", profile: "الملف",
    ride: "رحلة", cityRides: "رحلات داخل المدينة",
    airport: "المطار", transfers: "نقل",
    intercity: "خارج المدينة", cityToCity: "من مدينة لمدينة",
    rentals: "تأجير سيارات", rentACar: "شركات تأجير السيارات",
    marketplace: "السوق", buySell: "قوائم · التسوق قريباً",
    food: "طعام", delivery: "مطاعم وقوائم طعام",
    logistics: "شحن", sendParcels: "شركات الشحن",
    jobs: "وظائف", driveEarn: "وظائف سائقين",
    fleet: "الأسطول", manageCars: "إدارة السيارات",
    useMyLocation: "استخدم موقعي الحالي",
    detecting: "جارٍ تحديد الموقع…",
  },
  ur: {
    tagline: "سعودی عرب میں ڈرائیور ملازمتیں، کار کرایہ، کارگو، کھانا اور مارکیٹ لسٹنگز۔",
    whereTo: "کہاں جانا ہے؟",
    bookRideNow: "سواری بک کریں",
    bookARide: "سواری بکنگ جلد آ رہی ہے",
    cityTab: "شہر",
    driverHeader: "ڈرائیور",
    goOnline: "آن لائن ہوں",
    onlineLabel: "آن لائن",
    services: "خدمات",
    available: "لسٹنگز",
    home: "ہوم", activity: "سرگرمی", wallet: "والٹ", profile: "پروفائل",
    ride: "سواری", cityRides: "شہر کے اندر سواری",
    airport: "ہوائی اڈہ", transfers: "ٹرانسفر",
    intercity: "شہر سے باہر", cityToCity: "شہر سے شہر",
    rentals: "کار کرایہ", rentACar: "کار رینٹل کمپنیاں",
    marketplace: "بازار", buySell: "لسٹنگز · شاپنگ جلد",
    food: "کھانا", delivery: "ریستوران اور مینو",
    logistics: "کارگو", sendParcels: "کارگو کمپنیاں",
    jobs: "ملازمتیں", driveEarn: "ڈرائیور ملازمتیں",
    fleet: "فلیٹ", manageCars: "گاڑیوں کا انتظام",
    useMyLocation: "میرا موجودہ مقام استعمال کریں",
    detecting: "مقام کا پتہ لگایا جا رہا ہے…",
  },
  hi: {
    tagline: "सऊदी अरब में ड्राइवर नौकरियां, कार रेंटल, कार्गो, भोजन और मार्केटप्लेस लिस्टिंग।",
    whereTo: "लिस्टिंग देखें",
    bookRideNow: "सऊदी अरब में ड्राइवर नौकरियां",
    bookARide: "राइड बुकिंग जल्द आ रही है",
    cityTab: "शहर",
    driverHeader: "ड्राइवर",
    goOnline: "ऑनलाइन जाएं",
    onlineLabel: "ऑनलाइन",
    services: "सेवाएं",
    available: "लिस्टिंग",
    home: "होम", activity: "गतिविधि", wallet: "वॉलेट", profile: "प्रोफ़ाइल",
    ride: "सवारी", cityRides: "शहर के भीतर सवारी",
    airport: "हवाई अड्डा", transfers: "स्थानांतरण",
    intercity: "शहर के बाहर", cityToCity: "शहर से शहर",
    rentals: "कार रेंटल", rentACar: "कार रेंटल कंपनियां",
    marketplace: "बाज़ार", buySell: "लिस्टिंग · शॉपिंग जल्द",
    food: "भोजन", delivery: "रेस्तरां और मेनू",
    logistics: "कार्गो", sendParcels: "कार्गो कंपनियां",
    jobs: "नौकरियां", driveEarn: "ड्राइवर नौकरियां",
    fleet: "फ्लीट", manageCars: "कारों का प्रबंधन",
    useMyLocation: "मेरा वर्तमान स्थान उपयोग करें",
    detecting: "स्थान का पता लगाया जा रहा है…",
  },
  tl: {
    tagline: "Mga listing ng driver jobs, car rentals, cargo, pagkain at marketplace sa Saudi Arabia.",
    whereTo: "Tingnan ang listings",
    bookRideNow: "Driver jobs sa Saudi Arabia",
    bookARide: "Ride booking, malapit na",
    cityTab: "Lungsod",
    driverHeader: "Driver",
    goOnline: "Mag-online",
    onlineLabel: "Online",
    services: "Mga serbisyo",
    available: "listings",
    home: "Home", activity: "Aktibidad", wallet: "Wallet", profile: "Profile",
    ride: "Sakay", cityRides: "Sakay sa loob ng lungsod",
    airport: "Paliparan", transfers: "Transpers",
    intercity: "Labas ng lungsod", cityToCity: "Lungsod hanggang lungsod",
    rentals: "Car rentals", rentACar: "Car rental companies",
    marketplace: "Marketplace", buySell: "Listings · shopping malapit na",
    food: "Pagkain", delivery: "Restaurants at menu",
    logistics: "Cargo", sendParcels: "Cargo companies",
    jobs: "Trabaho", driveEarn: "Driver jobs",
    fleet: "Fleet", manageCars: "Pamahalaan ang mga sasakyan",
    useMyLocation: "Gamitin ang kasalukuyang lokasyon ko",
    detecting: "Hinahanap ang lokasyon…",
  },
};

/* ---------- language picker modal ---------- */
function LanguagePicker({ lang, setLang, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ background: "rgba(0,0,0,0.6)" }} onClick={onClose}>
      <div className="w-full max-w-md rounded-t-3xl px-5 pt-5 pb-8" style={{ background: CARD, border: `1px solid ${BORDER}` }} onClick={(e) => e.stopPropagation()}>
        <div className="w-10 h-1 rounded-full mx-auto mb-4" style={{ background: BORDER }} />
        <h3 className="text-sm font-semibold mb-4" style={{ color: TEXT }}>Choose language</h3>
        <div className="flex flex-col gap-2">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              onClick={() => { setLang(l.code); onClose(); }}
              className="w-full flex items-center justify-between rounded-xl px-4 py-3"
              style={{ background: lang === l.code ? "rgba(217,166,83,0.14)" : "transparent", border: `1px solid ${lang === l.code ? GOLD : BORDER}` }}
            >
              <span className="text-sm font-semibold" style={{ color: TEXT }}>{l.native}</span>
              {lang === l.code && <CheckCircle2 size={16} color={GOLD} />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- iOS install instructions (Safari has no native install-prompt API, so this is a manual how-to) ---------- */
function IOSInstallHint({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ background: "rgba(0,0,0,0.6)" }} onClick={onClose}>
      <div className="w-full max-w-md rounded-t-3xl px-5 pt-5 pb-8" style={{ background: CARD, border: `1px solid ${BORDER}` }} onClick={(e) => e.stopPropagation()}>
        <div className="w-10 h-1 rounded-full mx-auto mb-4" style={{ background: BORDER }} />
        <h3 className="text-sm font-semibold mb-1" style={{ color: TEXT }}>Install SayyaraDrive</h3>
        <p className="text-xs mb-4" style={{ color: MUTE }}>iPhone doesn't let apps trigger install automatically — just a couple of taps in Safari:</p>
        <div className="flex flex-col gap-3">
          <div className="flex items-start gap-3 rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
            <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0" style={{ background: GOLD, color: BG }}>1</span>
            <p className="text-xs" style={{ color: TEXT }}>Tap the <b>Share</b> icon in Safari's toolbar (square with an arrow pointing up)</p>
          </div>
          <div className="flex items-start gap-3 rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
            <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0" style={{ background: GOLD, color: BG }}>2</span>
            <p className="text-xs" style={{ color: TEXT }}>Scroll down and tap <b>"Add to Home Screen"</b></p>
          </div>
          <div className="flex items-start gap-3 rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
            <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0" style={{ background: GOLD, color: BG }}>3</span>
            <p className="text-xs" style={{ color: TEXT }}>Tap <b>"Add"</b> — the app icon appears on your home screen</p>
          </div>
        </div>
        <button onClick={onClose} className="w-full mt-5 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>Got it</button>
      </div>
    </div>
  );
}

/* ---------- Riyadh skyline + desert silhouette background ---------- */
function SkylineBackground({ opacity = 1 }) {
  return (
    <svg
      className="absolute left-0 right-0 bottom-0 w-full pointer-events-none select-none"
      viewBox="0 0 400 240"
      preserveAspectRatio="xMidYMax slice"
      style={{ height: 260, opacity }}
    >
      <defs>
        <linearGradient id="skyFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={BG} stopOpacity="0" />
          <stop offset="100%" stopColor={BG} stopOpacity="1" />
        </linearGradient>
        <linearGradient id="glowGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={GOLD} stopOpacity="0.5" />
          <stop offset="100%" stopColor={GOLD} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* stars */}
      <circle cx="30" cy="25" r="1" fill={GOLD} opacity="0.7" />
      <circle cx="110" cy="14" r="1.3" fill={GOLD} opacity="0.5" />
      <circle cx="250" cy="20" r="1" fill={GOLD} opacity="0.7" />
      <circle cx="370" cy="12" r="1.4" fill={GOLD} opacity="0.5" />
      <circle cx="70" cy="48" r="0.8" fill={TEXT} opacity="0.35" />
      <circle cx="290" cy="42" r="0.8" fill={TEXT} opacity="0.35" />
      <circle cx="200" cy="10" r="1" fill={TEXT} opacity="0.3" />

      {/* crescent moon with glow */}
      <circle cx="345" cy="32" r="18" fill="url(#glowGold)" opacity="0.6" />
      <circle cx="345" cy="32" r="11" fill={GOLD} opacity="0.9" />
      <circle cx="350" cy="28" r="10" fill={BG} />

      {/* desert dunes, layered */}
      <path d="M0,210 Q70,180 150,205 T400,208 V240 H0 Z" fill={CARD} opacity="0.85" />
      <path d="M0,222 Q90,198 190,215 T400,218 V240 H0 Z" fill={BORDER} opacity="0.65" />
      <path d="M0,232 Q120,215 250,228 T400,228 V240 H0 Z" fill="#0B1730" opacity="0.8" />

      {/* Kingdom Centre Tower */}
      <g opacity="0.95">
        <rect x="55" y="95" width="9" height="115" fill={CARD} />
        <path d="M51,97 L55,58 L64,58 L68,97 Q59.5,88 51,97 Z" fill={CARD} />
        <rect x="57" y="60" width="4" height="14" fill={GOLD} opacity="0.5" />
      </g>

      {/* Al Faisaliyah Tower */}
      <g opacity="0.95">
        <polygon points="178,210 172,118 184,118" fill={CARD} />
        <circle cx="178" cy="108" r="8" fill={CARD} />
        <circle cx="178" cy="108" r="3" fill={GOLD} opacity="0.6" />
      </g>

      {/* Masmak-style fort silhouette */}
      <g opacity="0.85">
        <rect x="95" y="185" width="34" height="25" fill={CARD} />
        <rect x="93" y="178" width="6" height="10" fill={CARD} />
        <rect x="122" y="178" width="6" height="10" fill={CARD} />
        <rect x="107" y="175" width="6" height="13" fill={CARD} />
      </g>

      {/* Mosque dome + minarets */}
      <g opacity="0.9">
        <rect x="228" y="160" width="6" height="50" fill={CARD} />
        <circle cx="231" cy="155" r="5" fill={CARD} />
        <path d="M244,210 Q244,178 262,178 Q280,178 280,210 Z" fill={CARD} />
        <rect x="273" y="150" width="5" height="35" fill={CARD} />
        <circle cx="275.5" cy="145" r="4" fill={CARD} />
        <rect x="248" y="150" width="5" height="35" fill={CARD} />
        <circle cx="250.5" cy="145" r="4" fill={CARD} />
      </g>

      {/* Kingdom Tower distant right */}
      <g opacity="0.7">
        <rect x="315" y="140" width="7" height="70" fill={CARD} />
        <path d="M312,142 L315,112 L322,112 L325,142 Q318.5,134 312,142 Z" fill={CARD} />
      </g>

      {/* palm accents */}
      <g opacity="0.75">
        <line x1="345" y1="212" x2="345" y2="192" stroke={CARD} strokeWidth="2" />
        <path d="M345,192 Q333,186 327,192 M345,192 Q357,186 363,192 M345,192 Q336,180 330,184 M345,192 Q354,180 360,184" stroke={CARD} strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
      <g opacity="0.6">
        <line x1="20" y1="216" x2="20" y2="200" stroke={CARD} strokeWidth="1.6" />
        <path d="M20,200 Q10,195 6,200 M20,200 Q30,195 34,200" stroke={CARD} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </g>

      <rect x="0" y="0" width="400" height="240" fill="url(#skyFade)" />
    </svg>
  );
}

function Header({ title, onBack, right }) {
  return (
    <div className="flex items-center justify-between gap-2 px-5 pt-6 pb-4">
      <div className="flex items-center gap-3 min-w-0">
        <button onClick={onBack} aria-label="Go back" className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: CARD }}>
          <ArrowLeft size={17} color={TEXT} />
        </button>
        <h1 className="truncate" style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 18, fontWeight: 700, color: TEXT }}>{title}</h1>
      </div>
      {right || <CountrySelector compact />}
    </div>
  );
}

// Fetches the single admin-controlled switch that decides whether real payment
// methods (card, Apple Pay, STC Pay) are unlocked platform-wide. Defaults to
// false (Cash only) while loading or if the row can't be reached, so the app
// never accidentally shows "live" payment options it isn't ready for.
function useEarningsEnabled() {
  const [earningsEnabled, setEarningsEnabled] = useState(false);
  useEffect(() => {
    let cancelled = false;
    supabase.from("app_settings").select("earnings_enabled").eq("id", true).maybeSingle().then(({ data }) => {
      if (!cancelled && data) setEarningsEnabled(!!data.earnings_enabled);
    });
    return () => { cancelled = true; };
  }, []);
  return earningsEnabled;
}

// Careem/Uber/Noon-style payment method picker. Cash always works. Card/Apple
// Pay/STC Pay are shown (so the checkout looks complete) but stay locked with
// a "Coming soon" badge until the earnings switch is turned on AND a real
// payment gateway is wired in — this component never collects card details.
function PaymentMethodSelector({ value, onChange }) {
  const earningsEnabled = useEarningsEnabled();
  const METHODS = [
    { id: "cash", label: "Cash", sub: "Pay on delivery / in person", icon: Wallet, locked: false },
    { id: "card", label: "Card", sub: "Visa, Mastercard, mada", icon: Key, locked: !earningsEnabled },
    { id: "apple_pay", label: "Apple Pay", sub: "Pay with your iPhone", icon: Smartphone, locked: !earningsEnabled },
    { id: "stc_pay", label: "STC Pay", sub: "Pay with your wallet", icon: Wallet, locked: !earningsEnabled },
  ];
  return (
    <div className="mb-4">
      <p className="text-xs font-semibold mb-2" style={{ color: GREEN }}>PAYMENT METHOD</p>
      <div className="rounded-2xl overflow-hidden" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
        {METHODS.map((m, i) => {
          const Icon = m.icon;
          const selected = value === m.id;
          return (
            <button
              key={m.id}
              onClick={() => !m.locked && onChange(m.id)}
              disabled={m.locked}
              className="w-full flex items-center gap-3 px-4 py-3.5 text-left"
              style={{ borderBottom: i < METHODS.length - 1 ? `1px solid ${BORDER}` : "none", opacity: m.locked ? 0.5 : 1 }}
            >
              <Icon size={16} color={selected ? GOLD : FAINT} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold">{m.label}</p>
                <p className="text-[10px] mt-0.5" style={{ color: FAINT }}>{m.locked ? "Coming soon" : m.sub}</p>
              </div>
              {m.locked ? (
                <Lock size={13} color={FAINT} />
              ) : (
                <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0" style={{ border: `2px solid ${selected ? GOLD : BORDER}` }}>
                  {selected && <div className="w-2.5 h-2.5 rounded-full" style={{ background: GOLD }} />}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- SKELETON LOADING ---------- */
/* ---------- SEARCHING ANIMATION (looking for a driver) ---------- */
function SearchingAnimation() {
  return (
    <div className="relative flex items-center justify-center" style={{ width: 60, height: 60 }}>
      <span className="absolute rounded-full animate-ping" style={{ width: 60, height: 60, background: "rgba(217,166,83,0.25)" }} />
      <span className="absolute rounded-full animate-ping" style={{ width: 40, height: 40, background: "rgba(217,166,83,0.35)", animationDelay: "0.3s" }} />
      <div className="relative w-11 h-11 rounded-full flex items-center justify-center" style={{ background: GOLD }}>
        <Car size={18} color={BG} />
      </div>
    </div>
  );
}

function Skeleton({ className = "", style = {} }) {
  return (
    <div
      className={`animate-pulse ${className}`}
      style={{ background: BORDER, borderRadius: 10, ...style }}
    />
  );
}
function SkeletonCard() {
  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
      <Skeleton style={{ height: 110, borderRadius: 0 }} />
      <div className="p-3 flex flex-col gap-2">
        <Skeleton style={{ height: 12, width: "70%" }} />
        <Skeleton style={{ height: 10, width: "45%" }} />
      </div>
    </div>
  );
}
function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
      <Skeleton style={{ width: 48, height: 48, borderRadius: 12, flexShrink: 0 }} />
      <div className="flex-1 flex flex-col gap-2">
        <Skeleton style={{ height: 12, width: "60%" }} />
        <Skeleton style={{ height: 10, width: "35%" }} />
      </div>
    </div>
  );
}

/* ---------- EMPTY STATE (reusable) ---------- */
function EmptyState({ icon: Icon, title, subtitle, action }) {
  return (
    <div className="flex flex-col items-center text-center py-12 px-5">
      {Icon && <Icon size={32} color={FAINT} />}
      <p className="text-sm font-semibold mt-3">{title}</p>
      {subtitle && <p className="text-xs mt-1" style={{ color: FAINT }}>{subtitle}</p>}
      {action}
    </div>
  );
}

/* ---------- HOME ---------- */
const SERVICES = [
  { id: "rentals", label: "Rentals", sub: "Car rental companies", subKey: "rentACar", icon: Key },
  { id: "market", label: "Marketplace", sub: "Listings", subKey: "buySell", icon: ShoppingBag },
  { id: "food", label: "Food", sub: "Restaurants & menus", subKey: "delivery", icon: UtensilsCrossed },
  { id: "logistics", label: "Cargo", sub: "Cargo companies", subKey: "sendParcels", icon: Truck },
  { id: "jobs", label: "Jobs", sub: "Driver jobs", subKey: "driveEarn", icon: Briefcase },
];

/* ---------- identity helper (used by header + profile + app menu) ---------- */
function resolveIdentity(currentDriver) {
  if (currentDriver?.profile) {
    return {
      name: currentDriver.profile.full_name || "Account",
      id: currentDriver.profile.mobile_number || currentDriver.email || "",
      type: currentDriver.type === "driver" ? "Driver" : "Passenger",
      loggedIn: true,
    };
  }
  try {
    const name = localStorage.getItem("sayyara_chat_name");
    const phone = localStorage.getItem("sayyara_chat_phone");
    if (name && phone) return { name, id: phone, type: "Guest ID", loggedIn: false };
  } catch (e) {}
  return { name: "Guest", id: "Not signed in", type: null, loggedIn: false };
}

function AppMenu({ onClose, navigate, currentDriver, driverLogout, identity }) {
  const items = [
    { icon: User, label: "My profile", route: "profile" },
    { icon: MessageCircle, label: "Friends & family", route: "friends" },
    { icon: Bell, label: "Notifications", route: "notifications" },
    { icon: Settings, label: "Account settings", route: "profile" },
    { icon: Users2, label: "Become an agent", route: "register_agent" },
    { icon: LogIn, label: "Agent login", route: "agent_login" },
  ];
  return (
    <div className="fixed inset-0 z-50 flex" style={{ background: "rgba(0,0,0,0.6)" }} onClick={onClose}>
      <div className="w-[78%] max-w-xs h-full flex flex-col" style={{ background: CARD, borderRight: `1px solid ${BORDER}` }} onClick={(e) => e.stopPropagation()}>
        <div className="px-5 pt-8 pb-5" style={{ borderBottom: `1px solid ${BORDER}` }}>
          <div className="w-14 h-14 rounded-full flex items-center justify-center text-lg font-semibold mb-3" style={{ background: BORDER, color: GOLD }}>
            {identity.name.charAt(0).toUpperCase()}
          </div>
          <p className="text-sm font-semibold truncate" style={{ color: TEXT }}>{identity.name}</p>
          <p className="text-[11px] mt-0.5" style={{ color: FAINT }}>{identity.id}</p>
          {identity.type && (
            <span className="inline-block mt-2 px-2 py-0.5 rounded-full text-[9px] font-semibold" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>
              {identity.type}
            </span>
          )}
        </div>
        <div className="flex-1 overflow-y-auto py-3">
          {items.map((item) => (
            <button
              key={item.label}
              onClick={() => { onClose(); navigate(item.route); }}
              className="w-full flex items-center gap-3 px-5 py-3 text-sm"
              style={{ color: TEXT }}
            >
              <item.icon size={16} color={GOLD} /> {item.label}
            </button>
          ))}
        </div>
        <div className="px-5 py-5" style={{ borderTop: `1px solid ${BORDER}` }}>
          {identity.loggedIn ? (
            <button onClick={() => { onClose(); driverLogout(); }} className="w-full flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold" style={{ background: "#C0755B", color: "#fff" }}>
              <LogOut size={15} /> Sign out
            </button>
          ) : (
            <button onClick={() => { onClose(); navigate("passenger_login"); }} className="w-full flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>
              <LogIn size={15} /> Log in / Sign up
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- DASHBOARD SERVICE SLIDESHOW ---------- */
const SERVICE_SLIDES = [
  { id: "saudi_news", icon: Briefcase, eyebrow: "DAILY SAUDI NEWS", title: "Daily Saudi News — روزانہ سعودی خبر", sub: "روزانہ سعودی خبر سب کے لیے۔ Daily Saudi news for everyone.", img: "https://images.pexels.com/photos/5439379/pexels-photo-5439379.jpeg?auto=compress&cs=tinysrgb&w=900" },
  { id: "rentals", icon: Car, eyebrow: "TRANSPORT", title: "Car rental companies in Gulf countries", sub: "Browse listings and contact the company directly.", img: "https://images.pexels.com/photos/19832474/pexels-photo-19832474.jpeg?auto=compress&cs=tinysrgb&w=900" },
  { id: "market", icon: ShoppingBag, eyebrow: "MARKETPLACE", title: "Marketplace listings", sub: "Cars, electronics, furniture and more.", img: "https://images.pexels.com/photos/5632379/pexels-photo-5632379.jpeg?auto=compress&cs=tinysrgb&w=900" },
  { id: "food", icon: UtensilsCrossed, eyebrow: "FOOD", title: "Restaurants and menus", sub: "Browse food listings and prices.", img: "https://images.pexels.com/photos/9461653/pexels-photo-9461653.jpeg?auto=compress&cs=tinysrgb&w=900" },
  { id: "logistics", icon: Truck, eyebrow: "CARGO", title: "Cargo companies", sub: "Browse cargo and transport companies and contact them directly.", img: "https://images.pexels.com/photos/11040957/pexels-photo-11040957.jpeg?auto=compress&cs=tinysrgb&w=900" },
  { id: "jobs", icon: Briefcase, eyebrow: "JOBS", title: "Find your next opportunity", sub: "Browse driver jobs across Gulf countries. Never pay a fee to apply.", img: "https://images.pexels.com/photos/5439379/pexels-photo-5439379.jpeg?auto=compress&cs=tinysrgb&w=900" },
  { id: "register_driver", icon: Navigation, eyebrow: "BECOME A DRIVER", title: "Driver registration", sub: "Register your interest. Ride booking coming soon.", img: "https://images.pexels.com/photos/5835344/pexels-photo-5835344.jpeg?auto=compress&cs=tinysrgb&w=900" },
];

function ServiceSlideshow({ navigate }) { const country=useCountry();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const containerRef = useRef(null);
  const slideRefs = useRef([]);
  const scrollTimeout = useRef(null);
  const SLIDE_MS = 5000;

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((i) => (i + 1) % SERVICE_SLIDES.length);
    }, SLIDE_MS);
    return () => clearInterval(timer);
  }, [isPaused, activeIndex]);

  useEffect(() => {
    slideRefs.current[activeIndex]?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" });
  }, [activeIndex]);

  function handleScroll() {
    clearTimeout(scrollTimeout.current);
    scrollTimeout.current = setTimeout(() => {
      const container = containerRef.current;
      if (!container) return;
      let closest = 0, closestDist = Infinity;
      slideRefs.current.forEach((el, i) => {
        if (!el) return;
        const dist = Math.abs(el.offsetLeft - container.scrollLeft);
        if (dist < closestDist) { closestDist = dist; closest = i; }
      });
      setActiveIndex(closest);
    }, 120);
  }

  return (
    <div className="relative px-5 mb-7" onMouseEnter={() => setIsPaused(true)} onMouseLeave={() => setIsPaused(false)}>
      <style>{`
        .sd-track::-webkit-scrollbar { display: none; }
        @keyframes sdFill { from { width: 0%; } to { width: 100%; } }
      `}</style>
      <div
        ref={containerRef}
        onScroll={handleScroll}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setTimeout(() => setIsPaused(false), 2500)}
        className="sd-track flex overflow-x-auto snap-x snap-mandatory gap-4 pb-1"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {SERVICE_SLIDES.map((s0, i) => { const s=s0.id==="saudi_news"?{...s0,eyebrow:newsHeading(country).toUpperCase(),title:`${newsHeading(country)} — روزانہ ${COUNTRY_URDU[country]} خبر`,sub:`روزانہ ${COUNTRY_URDU[country]} خبر سب کے لیے۔ ${newsHeading(country)} for everyone.`}:s0;
          const Icon = s.icon;
          return (
            <button
              key={s.id}
              ref={(el) => (slideRefs.current[i] = el)}
              onClick={() => navigate(s.id)}
              className="relative snap-start shrink-0 w-[82%] sm:w-[58%] md:w-[44%] lg:w-[32%] h-52 rounded-3xl overflow-hidden text-left active:scale-[0.98] transition-transform"
              style={{ border: `1px solid ${LUX_BORDER}`, boxShadow: "0 10px 30px rgba(16,36,61,0.18)" }}
            >
              <img
                src={s.img}
                alt={s.eyebrow}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover"
                style={{ background: `linear-gradient(135deg, ${LUX_CARD_TINT}, ${LUX_BG2})` }}
                onError={(e) => { e.currentTarget.style.display = "none"; }}
              />
              <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, rgba(16,36,61,0.1) 0%, rgba(16,36,61,0.5) 55%, rgba(16,36,61,0.9) 100%)` }} />
              <div className="relative h-full flex flex-col justify-between p-5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(212,175,55,0.9)" }}>
                  <Icon size={13} color="#FFFFFF" />
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: LUX_GOLD }}>{s.eyebrow}</p>
                  <p className="text-base font-semibold mt-1.5 leading-snug text-white" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>{s.title}</p>
                  <p className="text-[11px] mt-1.5 leading-snug" style={{ color: "rgba(255,255,255,0.8)" }}>{s.sub}</p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-1.5 mt-3 px-0.5">
        {SERVICE_SLIDES.map((s, i) => (
          <button
            key={s.id}
            onClick={() => setActiveIndex(i)}
            aria-label={`Go to ${s.eyebrow} slide`}
            className="h-1 rounded-full flex-1 overflow-hidden"
            style={{ background: LUX_BORDER_SOFT }}
          >
            {i === activeIndex ? (
              <div
                key={activeIndex}
                className="h-full rounded-full"
                style={{ background: LUX_GOLD, animation: `sdFill ${SLIDE_MS}ms linear forwards`, animationPlayState: isPaused ? "paused" : "running" }}
              />
            ) : i < activeIndex ? (
              <div className="h-full rounded-full" style={{ background: LUX_GOLD, width: "100%" }} />
            ) : null}
          </button>
        ))}
      </div>
    </div>
  );
}

function Home({ navigate, lang, setLang, t, currentDriver, driverLogout }) { const country=useCountry();
  const [unreadCount, setUnreadCount] = useState(0);
  const [showLangPicker, setShowLangPicker] = useState(false);
  const [showAppMenu, setShowAppMenu] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(capturedInstallPrompt);
  const [showIOSInstallHint, setShowIOSInstallHint] = useState(false);
  const identity = resolveIdentity(currentDriver);
  const isStandalone = typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true);
  const isIOS = typeof navigator !== "undefined" && /iphone|ipad|ipod/.test(navigator.userAgent.toLowerCase());
  useEffect(() => {
    async function loadUnread() {
      const { count } = await supabase.from("notifications").select("*", { count: "exact", head: true }).eq("recipient_type", "all").eq("read", false);
      setUnreadCount(count || 0);
    }
    loadUnread();
  }, []);
  useEffect(() => {
    function onAvailable() { setInstallPrompt(capturedInstallPrompt); }
    window.addEventListener("sayyara-install-available", onAvailable);
    if (capturedInstallPrompt) setInstallPrompt(capturedInstallPrompt);
    return () => window.removeEventListener("sayyara-install-available", onAvailable);
  }, []);
  async function handleInstallClick() {
    if (isIOS) { setShowIOSInstallHint(true); return; }
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }
  const showInstallButton = !isStandalone && (installPrompt || isIOS);
  return (
    <div className="pb-8 relative overflow-hidden" style={{ color: TEXT }} dir={RTL_LANGS.includes(lang) ? "rtl" : "ltr"}>
      <SkylineBackground opacity={0.9} />
      <div className="max-w-6xl mx-auto">
        <div className="relative flex items-center justify-between px-5 pt-6 pb-2 gap-2">
          <button onClick={() => setShowAppMenu(true)} aria-label="Menu" className="flex items-center gap-1.5 shrink-0">
            <img loading="lazy" decoding="async" src={LOGO_URI} alt="SayyaraDrive" className="h-8 w-auto" style={{ filter: "drop-shadow(0 3px 10px rgba(217,166,83,0.35))" }} />
            <MoreVertical size={18} color={TEXT} />
          </button>
          <div className="flex-1 min-w-0 hidden sm:flex justify-center"><CountrySelector /></div>
          <div className="flex items-center gap-2 shrink-0">
            {showInstallButton && (
              <button onClick={handleInstallClick} aria-label="Install app" className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: GOLD }}>
                <Download size={16} color={BG} />
              </button>
            )}
            <button
              onClick={() => setShowLangPicker(true)}
              className="px-2.5 h-9 rounded-full flex items-center justify-center text-[11px] font-semibold"
              style={{ background: CARD, color: GOLD }}
            >
              {lang.toUpperCase()}
            </button>
            <button onClick={() => navigate("friends")} aria-label="Friends & family chat" className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: CARD }}>
              <MessageCircle size={17} color={TEXT} />
            </button>
            <button onClick={() => navigate("notifications")} aria-label="Notifications" className="w-9 h-9 rounded-full flex items-center justify-center relative" style={{ background: CARD }}>
              <Bell size={17} color={TEXT} />
              {unreadCount > 0 && <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full" style={{ background: GOLD }} />}
            </button>
          </div>
        </div>
        {showIOSInstallHint && <IOSInstallHint onClose={() => setShowIOSInstallHint(false)} />}
        {showAppMenu && <AppMenu onClose={() => setShowAppMenu(false)} navigate={navigate} currentDriver={currentDriver} driverLogout={driverLogout} identity={identity} />}
        {showLangPicker && <LanguagePicker lang={lang} setLang={setLang} onClose={() => setShowLangPicker(false)} />}

        <div className="relative px-5 pt-4 pb-1 flex items-center justify-between sm:hidden">
          <CountrySelector />
          <span className="text-xs font-semibold truncate max-w-[140px]" style={{ color: MUTE }}>{identity.name}</span>
        </div>

        <div className="relative px-5 pt-4 pb-2">
          <p className="text-sm" style={{ color: MUTE }}>{t("tagline")}</p>
        </div>

        <div className="lg:grid lg:grid-cols-5 lg:gap-6 lg:px-5 lg:items-start">
          <div className="relative px-5 mb-8 lg:px-0 lg:col-span-2 lg:mb-0">
            <button
              onClick={() => navigate("ride")}
              className="relative w-full text-left rounded-3xl p-6 overflow-hidden active:scale-[0.99] transition-transform lg:h-full"
              style={{
                background: `linear-gradient(135deg, ${CARD} 0%, #142347 100%)`,
                border: `1px solid ${BORDER}`,
                boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
              }}
            >
              <div
                className="absolute -right-6 -top-6 w-28 h-28 rounded-full"
                style={{ background: `radial-gradient(circle, rgba(217,166,83,0.18), transparent 70%)` }}
              />
              <div className="relative flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-widest" style={{ color: GOLD }}>Welcome, {identity.name?.split(" ")[0] || "there"}</p>
                  <p className="text-[10px] uppercase tracking-widest mt-2.5" style={{ color: GOLD }}>{t("whereTo")}</p>
                  <p className="text-xl font-semibold mt-1.5" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>{t("bookRideNow")}</p>
                  <p className="text-[11px] mt-1.5" style={{ color: FAINT }}>Driver jobs, rentals, cargo, food & marketplace in {countryName(country)}</p>
                </div>
                <div className="w-12 h-12 rounded-full flex items-center justify-center shrink-0" style={{ background: `linear-gradient(135deg, ${GOLD}, #B8863B)`, boxShadow: "0 6px 16px rgba(217,166,83,0.4)" }}>
                  <ChevronRight size={22} color={BG} style={{ transform: RTL_LANGS.includes(lang) ? "rotate(180deg)" : "none" }} />
                </div>
              </div>
            </button>
          </div>
          <div className="lg:col-span-3">
            <ServiceSlideshow navigate={navigate} />
          </div>
        </div>

        <div className="relative px-5 mt-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">{t("services")}</h2>
            <span className="text-xs" style={{ color: GREEN }}>{SERVICES.length} {t("available")}</span>
          </div>
          <div className="grid grid-cols-3 lg:grid-cols-5 gap-3">
            {SERVICES.map((s) => {
              const Icon = s.icon;
              return (
                <button key={s.id} onClick={() => navigate(s.id)} className="flex flex-col items-start gap-2 rounded-xl p-3 text-left active:scale-95 transition-transform" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "rgba(217,166,83,0.12)" }}><Icon size={15} color={GOLD} /></div>
                  <div><p className="text-xs font-semibold leading-tight">{t(s.id === "market" ? "marketplace" : s.id)}</p><p className="text-[10px] mt-0.5" style={{ color: FAINT }}>{t(s.subKey)}</p></div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- RIDE BOOKING ---------- */
const RIDE_TYPES = [
  { id: "economy", label: "Economy", eta: "4 min", price: 18, icon: Car, fareMult: 1 },
  { id: "comfort", label: "Comfort", eta: "6 min", price: 27, icon: Zap, fareMult: 1.4 },
  { id: "family", label: "Family", eta: "8 min", price: 38, icon: Users2, fareMult: 1.9 },
];
const AIRPORTS = ["King Khalid International (RUH)", "King Abdulaziz International (JED)", "King Fahd International (DMM)"];
const AIRPORT_VEHICLES = [
  { id: "sedan", label: "Sedan", seats: "1-3", bags: 2, price: 85, img: "https://images.pexels.com/photos/3786091/pexels-photo-3786091.jpeg?auto=compress&cs=tinysrgb&w=600" },
  { id: "suv", label: "SUV", seats: "1-5", bags: 4, price: 130, img: "https://images.pexels.com/photos/16510643/pexels-photo-16510643.jpeg?auto=compress&cs=tinysrgb&w=600" },
  { id: "van", label: "Van", seats: "1-8", bags: 8, price: 190, img: "https://images.pexels.com/photos/13297280/pexels-photo-13297280.jpeg?auto=compress&cs=tinysrgb&w=600" },
];
const AIRPORT_CITY = { [AIRPORTS[0]]: "Riyadh", [AIRPORTS[1]]: "Jeddah", [AIRPORTS[2]]: "Dammam" };
const CITIES = SAUDI_CITY_LIST;
const INTERCITY_OPTIONS = [{ id: "shared", label: "Shared seat", sub: "Share with others", price: 120 }, { id: "private", label: "Private car", sub: "Full car", price: 480 }, { id: "private_suv", label: "Private SUV", sub: "Full SUV", price: 650 }];

function BookRide({ goBack, lang, t, currentDriver }) {
  const [mode, setMode] = useState("city"); // city | airport | intercity
  const [stage, setStage] = useState("input");
  const [bookingRef, setBookingRef] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [surge, setSurge] = useState(1);

  function fareFor(tier) {
    const distanceKm = routeInfo ? parseFloat(routeInfo.distanceKm) : 3;
    const durationMin = routeInfo ? routeInfo.durationMin : 10;
    const base = 6, perKm = 1.7, perMin = 0.35;
    const raw = (base + distanceKm * perKm + durationMin * perMin) * (tier.fareMult || 1);
    return Math.round(raw * surge);
  }

  async function computeSurge() {
    try {
      const [{ count: pending }, { count: onlineDrivers }] = await Promise.all([
        supabase.from("rides").select("id", { count: "exact", head: true }).eq("status", "requested").eq("ride_type", "city").eq("city", pickupCity),
        supabase.from("drivers").select("id", { count: "exact", head: true }).eq("is_online", true),
      ]);
      const p = pending || 0, d = onlineDrivers || 0;
      const ratio = d > 0 ? p / d : p > 0 ? 2 : 0;
      const mult = Math.min(2.5, Math.max(1, 1 + ratio * 0.6));
      setSurge(Math.round(mult * 10) / 10);
    } catch (e) { setSurge(1); }
  }
  useEffect(() => { if (mode === "city" && stage === "choose") computeSurge(); }, [mode, stage]);

  useEffect(() => {
    if (stage === "confirmed" && !bookingRef) {
      const ref = `RIDE-${Date.now().toString(36).toUpperCase()}`;
      setBookingRef(ref);
      const rideData = mode === "city"
        ? { booking_ref: ref, ride_type: "city", pickup_label: pickup, dropoff_label: dropoff, pickup_lat: pickupCoords.lat, pickup_lng: pickupCoords.lng, city: pickupCity, status: "requested", distance_km: routeInfo?.distanceKm || null, duration_min: routeInfo?.durationMin || null, fare_estimate: fareFor(chosenRide), surge_multiplier: surge, passenger_id: currentDriver?.type === "passenger" ? currentDriver.profile?.id : null, passenger_phone: currentDriver?.profile?.mobile_number || null }
        : mode === "airport"
        ? { booking_ref: ref, ride_type: "airport", pickup_label: direction === "to" ? address : `${AIRPORTS.find(a => a === airport) || airport} (pickup)`, dropoff_label: direction === "to" ? airport : address, pickup_lat: aptCoords.lat, pickup_lng: aptCoords.lng, city: cityForAirport, scheduled_date: aptDate, scheduled_time: aptTime, status: "requested", passenger_id: currentDriver?.type === "passenger" ? currentDriver.profile?.id : null, passenger_phone: currentDriver?.profile?.mobile_number || null }
        : { booking_ref: ref, ride_type: "intercity", pickup_label: icPickupLabel || icFrom, dropoff_label: icTo, pickup_lat: icPickupCoords.lat, pickup_lng: icPickupCoords.lng, city: icFrom, scheduled_date: icDate, scheduled_time: icTime, status: "requested", passenger_id: currentDriver?.type === "passenger" ? currentDriver.profile?.id : null, passenger_phone: currentDriver?.profile?.mobile_number || null };
      supabase.from("rides").insert(rideData).then(() => {
        try {
          const saved = JSON.parse(localStorage.getItem("sayyara_my_rides") || "[]");
          localStorage.setItem("sayyara_my_rides", JSON.stringify([ref, ...saved].slice(0, 50)));
        } catch (e) {}
      });
    }
    if (stage === "input") setBookingRef(null);
  }, [stage]);

  async function cancelRide() {
    if (bookingRef) {
      await supabase.from("rides").update({ status: "cancelled" }).eq("booking_ref", bookingRef);
      if (rideDriverId) {
        const { data: driver } = await supabase.from("drivers").select("mobile_number").eq("id", rideDriverId).maybeSingle();
        if (driver?.mobile_number) {
          await supabase.from("notifications").insert({ recipient_phone: driver.mobile_number, recipient_type: "driver", title: "Ride cancelled", body: "The passenger cancelled this ride." });
          sendPush(driver.mobile_number, "Ride cancelled", "The passenger cancelled this ride.");
        }
      }
    }
    setStage("cancelled");
  }

  const [rideStatus, setRideStatus] = useState(null);
  const [rideDriverId, setRideDriverId] = useState(null);
  const [driverDistanceKm, setDriverDistanceKm] = useState(null);
  const [driverLiveLoc, setDriverLiveLoc] = useState(null);
  useEffect(() => {
    if (stage !== "confirmed" || !bookingRef) return;
    async function poll() {
      if (document.hidden) return;
      const { data } = await supabase.from("rides").select("status, driver_id, drivers(last_lat, last_lng)").eq("booking_ref", bookingRef).maybeSingle();
      if (data) {
        setRideStatus(data.status); setRideDriverId(data.driver_id);
        const dLoc = data.drivers;
        if (dLoc?.last_lat && (data.status === "accepted" || data.status === "arrived")) {
          const R = 6371;
          const dLat = (dLoc.last_lat - pickupCoords.lat) * Math.PI / 180;
          const dLng = (dLoc.last_lng - pickupCoords.lng) * Math.PI / 180;
          const a = Math.sin(dLat / 2) ** 2 + Math.cos(pickupCoords.lat * Math.PI / 180) * Math.cos(dLoc.last_lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
          setDriverDistanceKm((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
          setDriverLiveLoc({ lat: dLoc.last_lat, lng: dLoc.last_lng });
        } else {
          setDriverDistanceKm(null);
          setDriverLiveLoc(null);
        }
      }
    }
    poll();
    const interval = setInterval(poll, 5000);
    return () => clearInterval(interval);
  }, [stage, bookingRef]);

  function rideStatusText(defaultTitle, defaultSubtitle) {
    switch (rideStatus) {
      case "accepted": return { title: "Driver on the way", subtitle: "Your driver accepted the ride and is heading to pickup." };
      case "arrived": return { title: "Your driver has arrived", subtitle: "They're waiting at the pickup point." };
      case "in_progress": return { title: "Trip in progress", subtitle: "Enjoy your ride!" };
      case "completed": return { title: "Trip completed", subtitle: "Hope you had a great trip!" };
      default: return { title: defaultTitle, subtitle: defaultSubtitle };
    }
  }

  // --- city ride state ---
  const mapRef = useRef(null);
  const mapObjRef = useRef(null);
  const markerRef = useRef(null);
  const [mapStatus, setMapStatus] = useState("loading");
  const [pickup, setPickup] = useState("Current location");
  const [pickupCoords, setPickupCoords] = useState({ lat: 24.7136, lng: 46.6753 });
  const [pickupCity, setPickupCity] = useState("Riyadh");
  const [dropoff, setDropoff] = useState("");
  const [dropoffCoords, setDropoffCoords] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const routeLineRef = useRef(null);

  async function geocodeAndRoute(label) {
    setRouteLoading(true);
    setRouteInfo(null);
    try {
      const geoRes = await hereFetch(`https://geocode.search.hereapi.com/v1/geocode?q=${encodeURIComponent(label + ", Saudi Arabia")}`);
      const geoData = await geoRes.json();
      const pos = geoData?.items?.[0]?.position;
      if (!pos) { setRouteLoading(false); return; }
      setDropoffCoords({ lat: pos.lat, lng: pos.lng });

      const routeRes = await hereFetch(`https://router.hereapi.com/v8/routes?transportMode=car&origin=${pickupCoords.lat},${pickupCoords.lng}&destination=${pos.lat},${pos.lng}&return=summary,polyline&alternatives=1`);
      const routeData = await routeRes.json();
      const route = routeData?.routes?.[0];
      const summary = route?.sections?.[0]?.summary;
      if (summary) {
        setRouteInfo({ distanceKm: (summary.length / 1000).toFixed(1), durationMin: Math.round(summary.duration / 60), altCount: routeData.routes.length });
      }
      if (route?.sections?.[0]?.polyline && window.H && mapObjRef.current) {
        if (routeLineRef.current) { mapObjRef.current.removeObject(routeLineRef.current); routeLineRef.current = null; }
        const lineString = window.H.geo.LineString.fromFlexiblePolyline(route.sections[0].polyline);
        const routeLine = new window.H.map.Polyline(lineString, { style: { lineWidth: 4, strokeColor: "#D9A653" } });
        mapObjRef.current.addObject(routeLine);
        routeLineRef.current = routeLine;
        mapObjRef.current.getViewModel().setLookAtData({ bounds: routeLine.getBoundingBox() });
      }
    } catch (e) { /* route calculation is best-effort */ }
    setRouteLoading(false);
  }

  const [activeField, setActiveField] = useState(null); // "pickup" | "dropoff" | null
  const cityPlaces = SAUDI_PLACES.filter((p) => p.city === pickupCity);
  const [pickupLive, setPickupLive] = useState([]);
  const [dropoffLive, setDropoffLive] = useState([]);

  // live autosuggest — covers every real neighborhood, not just our static shortlist
  useEffect(() => {
    if (activeField !== "pickup" || !pickup.trim() || pickup === "Current location") { setPickupLive([]); return; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const center = SAUDI_CITY_COORDS[pickupCity] || SAUDI_CITY_COORDS.Riyadh;
        const res = await hereFetch(`https://autosuggest.search.hereapi.com/v1/autosuggest?q=${encodeURIComponent(pickup)}&at=${center.lat},${center.lng}&in=countryCode:SAU&limit=6&lang=en-US`);
        const data = await res.json();
        const items = (data?.items || []).filter((it) => it.address?.label || it.title).map((it) => ({ label: it.address?.label || it.title, lat: it.position?.lat, lng: it.position?.lng }));
        setPickupLive(items);
      } catch (e) { /* network/aborted — static fallback list still shows below */ }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [pickup, activeField, pickupCity]);

  useEffect(() => {
    if (activeField !== "dropoff" || !dropoff.trim()) { setDropoffLive([]); return; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const center = SAUDI_CITY_COORDS[pickupCity] || SAUDI_CITY_COORDS.Riyadh;
        const res = await hereFetch(`https://autosuggest.search.hereapi.com/v1/autosuggest?q=${encodeURIComponent(dropoff)}&at=${center.lat},${center.lng}&in=countryCode:SAU&limit=6&lang=en-US`);
        const data = await res.json();
        const items = (data?.items || []).filter((it) => it.address?.label || it.title).map((it) => ({ label: it.address?.label || it.title, lat: it.position?.lat, lng: it.position?.lng }));
        setDropoffLive(items);
      } catch (e) { /* network/aborted — static fallback list still shows below */ }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [dropoff, activeField, pickupCity]);

  const pickupSuggestions = activeField === "pickup" && pickup.trim()
    ? (pickupLive.length > 0 ? pickupLive : cityPlaces.filter((p) => p.label.toLowerCase().includes(pickup.toLowerCase())).slice(0, 6))
    : [];
  const dropoffSuggestions = activeField === "dropoff" && dropoff.trim()
    ? (dropoffLive.length > 0 ? dropoffLive : cityPlaces.filter((p) => p.label.toLowerCase().includes(dropoff.toLowerCase())).slice(0, 6))
    : [];
  const [rideType, setRideType] = useState("economy");
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState("");
  const chosenRide = RIDE_TYPES.find((r) => r.id === rideType);

  useEffect(() => {
    function loadScript(src) {
      return new Promise((resolve, reject) => {
        if (document.querySelector(`script[src="${src}"]`)) return resolve();
        const s = document.createElement("script"); s.src = src; s.async = true;
        s.onload = resolve; s.onerror = () => reject(new Error("fail"));
        document.head.appendChild(s);
      });
    }
    function loadCss(href) {
      if (document.querySelector(`link[href="${href}"]`)) return;
      const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; document.head.appendChild(l);
    }
    async function init() {
      try {
        loadCss("https://js.api.here.com/v3/3.1/mapsjs-ui.css");
        await loadScript("https://js.api.here.com/v3/3.1/mapsjs-core.js");
        await loadScript("https://js.api.here.com/v3/3.1/mapsjs-service.js");
        await loadScript("https://js.api.here.com/v3/3.1/mapsjs-ui.js");
        await loadScript("https://js.api.here.com/v3/3.1/mapsjs-mapevents.js");
        if (!window.H || !mapRef.current) throw new Error("no sdk");
        const platform = new window.H.service.Platform({ apikey: HERE_API_KEY });
        const defaultLayers = platform.createDefaultLayers();
        const map = new window.H.Map(mapRef.current, defaultLayers.vector.normal.map, { zoom: 14, center: pickupCoords, pixelRatio: window.devicePixelRatio || 1 });
        new window.H.mapevents.Behavior(new window.H.mapevents.MapEvents(map));
        new window.H.ui.UI.createDefault(map, defaultLayers);
        const icon = new window.H.map.Icon(
          "data:image/svg+xml;base64," + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26"><circle cx="13" cy="13" r="9" fill="#5B8FD4" stroke="#070E1F" stroke-width="3"/></svg>`)
        );
        const marker = new window.H.map.Marker(pickupCoords, { icon });
        map.addObject(marker);
        markerRef.current = marker;
        mapObjRef.current = map;
        setMapStatus("ready");
        window.addEventListener("resize", () => map.getViewPort().resize());
      } catch (e) { setMapStatus("error"); }
    }
    init();
  }, []);

  function useMyLocationCity() {
    detectLocation({
      onStart: () => { setLocating(true); setLocError(""); },
      onSuccess: ({ lat, lng, label, city }) => {
        setPickup(label);
        setPickupCoords({ lat, lng });
        if (city) {
          const matched = SAUDI_CITY_LIST.find((c) => c.toLowerCase() === city.toLowerCase()) ||
            SAUDI_CITY_LIST.find((c) => city.toLowerCase().includes(c.toLowerCase()) || c.toLowerCase().includes(city.toLowerCase()));
          if (matched) setPickupCity(matched);
        }
        setLocating(false);
        if (mapObjRef.current && markerRef.current) {
          mapObjRef.current.setCenter({ lat, lng });
          markerRef.current.setGeometry({ lat, lng });
        }
      },
      onError: (msg) => { setLocating(false); setLocError(msg); },
    });
  }

  // --- airport transfer state ---
  const [direction, setDirection] = useState("to");
  const [airport, setAirport] = useState(AIRPORTS[0]);
  const [district, setDistrict] = useState(SAUDI_CITIES[AIRPORT_CITY[AIRPORTS[0]]][0]);
  const [address, setAddress] = useState("");
  const [aptCoords, setAptCoords] = useState(SAUDI_CITY_COORDS[AIRPORT_CITY[AIRPORTS[0]]] || SAUDI_CITY_COORDS.Riyadh);
  const [aptLocating, setAptLocating] = useState(false);
  const [aptLocError, setAptLocError] = useState("");
  const [aptDate, setAptDate] = useState(""); const [aptTime, setAptTime] = useState("");
  const [vehicle, setVehicle] = useState("sedan");
  const chosenVehicle = AIRPORT_VEHICLES.find((v) => v.id === vehicle);
  const cityForAirport = AIRPORT_CITY[airport];

  async function reverseGeocodeCoords(lat, lng) {
    try {
      const res = await hereFetch(`https://revgeocode.search.hereapi.com/v1/revgeocode?at=${lat},${lng}&lang=en-US`);
      const data = await res.json();
      return data?.items?.[0]?.address?.label || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    } catch (e) { return `${lat.toFixed(4)}, ${lng.toFixed(4)}`; }
  }

  async function onAptPinMove(coords) {
    setAptCoords(coords);
    const label = await reverseGeocodeCoords(coords.lat, coords.lng);
    setAddress(label);
  }

  function useMyLocationAirport() {
    detectLocation({
      onStart: () => { setAptLocating(true); setAptLocError(""); },
      onSuccess: ({ label, lat, lng }) => { setAddress(label); setAptCoords({ lat, lng }); setAptLocating(false); },
      onError: (msg) => { setAptLocating(false); setAptLocError(msg); },
    });
  }

  // --- intercity state ---
  const [icFrom, setIcFrom] = useState("Riyadh"); const [icTo, setIcTo] = useState("Jeddah");
  const [icDate, setIcDate] = useState(""); const [icTime, setIcTime] = useState("");
  const [icPickupCoords, setIcPickupCoords] = useState(SAUDI_CITY_COORDS.Riyadh);
  const [icPickupLabel, setIcPickupLabel] = useState("");

  async function onIcPinMove(coords) {
    setIcPickupCoords(coords);
    const label = await reverseGeocodeCoords(coords.lat, coords.lng);
    setIcPickupLabel(label);
  }
  const [icOption, setIcOption] = useState("shared");
  const chosenIntercity = INTERCITY_OPTIONS.find((o) => o.id === icOption);

  function switchMode(m) {
    setMode(m);
    setStage("input");
  }

  const canContinue =
    mode === "city" ? dropoff.trim() :
    mode === "airport" ? (aptDate && aptTime) :
    (icFrom !== icTo && icDate && icTime);

  function goChoose() {
    if (canContinue) setStage("choose");
  }

  const MODE_TABS = [
    { id: "city", label: t ? t("cityTab") : "City" },
    { id: "airport", label: t ? t("airport") : "Airport" },
    { id: "intercity", label: t ? t("intercity") : "Outside city" },
  ];

  return (
    <div style={{ color: TEXT }}>
      <Header title={t ? t("bookARide") : "Book a ride"} onBack={goBack} />

      {/* trip type switcher */}
      <div className="px-5 mb-4 flex rounded-full p-1" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
        {MODE_TABS.map((m) => (
          <button
            key={m.id}
            onClick={() => switchMode(m.id)}
            className="flex-1 rounded-full py-2 text-xs font-semibold"
            style={{ background: mode === m.id ? GOLD : "transparent", color: mode === m.id ? BG : MUTE }}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* ---------- CITY RIDE ---------- */}
      {mode === "city" && stage === "input" && (
        <>
          <div className="mx-5 rounded-2xl relative overflow-hidden" style={{ height: 200, background: CARD, border: `1px solid ${BORDER}` }}>
            <div ref={mapRef} className="w-full h-full" />
            {mapStatus === "loading" && <div className="absolute inset-0 flex items-center justify-center" style={{ background: CARD }}><Navigation size={20} color={GOLD} /></div>}
            {mapStatus === "error" && <div className="absolute inset-0 flex items-center justify-center px-6 text-center" style={{ background: CARD }}><p className="text-[11px]" style={{ color: FAINT }}>Map couldn't load — check connection or try again.</p></div>}
          </div>
          <div className="px-5 mt-4 relative">
            <div className="rounded-2xl px-4 py-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <div className="flex items-center gap-3 py-3" style={{ borderBottom: `1px solid ${BORDER}` }}>
                <Circle size={10} color={GREEN} fill={GREEN} />
                <input
                  value={pickup}
                  onChange={(e) => setPickup(e.target.value)}
                  onFocus={() => setActiveField("pickup")}
                  onBlur={() => setTimeout(() => setActiveField((f) => (f === "pickup" ? null : f)), 150)}
                  className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }}
                />
              </div>
              <div className="flex items-center gap-3 py-3">
                <Square size={9} color={GOLD} fill={GOLD} />
                <input
                  value={dropoff}
                  onChange={(e) => setDropoff(e.target.value)}
                  onFocus={() => setActiveField("dropoff")}
                  onBlur={() => setTimeout(() => setActiveField((f) => (f === "dropoff" ? null : f)), 150)}
                  placeholder="Where to?"
                  className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }}
                />
              </div>
            </div>
            {pickupSuggestions.length > 0 && (
              <div className="absolute left-5 right-5 mt-1 rounded-xl overflow-hidden z-20" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                {pickupSuggestions.map((p) => (
                  <button key={p.label} onMouseDown={() => { setPickup(p.label); setActiveField(null); }} className="w-full flex items-center gap-2 px-4 py-2.5 text-left text-xs" style={{ borderBottom: `1px solid ${BORDER}` }}>
                    <MapPin size={12} color={GREEN} /> {p.label}
                  </button>
                ))}
              </div>
            )}
            {dropoffSuggestions.length > 0 && (
              <div className="absolute left-5 right-5 mt-1 rounded-xl overflow-hidden z-20" style={{ background: CARD, border: `1px solid ${BORDER}`, top: 68 }}>
                {dropoffSuggestions.map((p) => (
                  <button key={p.label} onMouseDown={() => { setDropoff(p.label); setActiveField(null); geocodeAndRoute(p.label); }} className="w-full flex items-center gap-2 px-4 py-2.5 text-left text-xs" style={{ borderBottom: `1px solid ${BORDER}` }}>
                    <MapPin size={12} color={GOLD} /> {p.label}
                  </button>
                ))}
              </div>
            )}
            <button onClick={useMyLocationCity} disabled={locating} className="w-full mt-2 flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold" style={{ background: "rgba(217,166,83,0.12)", color: GOLD }}>
              <Navigation size={13} className={locating ? "animate-pulse" : ""} /> {locating ? (t ? t("detecting") : "Detecting location…") : (t ? t("useMyLocation") : "Use my current location")}
            </button>
            {locError && <p className="text-[11px] text-center mt-2" style={{ color: "#C0755B" }}>{locError}</p>}
            {routeLoading && <p className="text-[11px] text-center mt-2" style={{ color: FAINT }}>Calculating route…</p>}
            {routeInfo && !routeLoading && (
              <div className="flex items-center justify-center gap-4 mt-3 text-xs" style={{ color: MUTE }}>
                <span className="flex items-center gap-1"><Route size={12} color={GOLD} /> {routeInfo.distanceKm} km</span>
                <span className="flex items-center gap-1"><Clock size={12} color={GOLD} /> ~{routeInfo.durationMin} min</span>
                {routeInfo.altCount > 1 && <span style={{ color: FAINT }}>{routeInfo.altCount} routes available</span>}
              </div>
            )}
            <button onClick={goChoose} disabled={!canContinue} className="w-full mt-4 rounded-full py-3 text-sm font-semibold" style={{ background: canContinue ? GOLD : BORDER, color: canContinue ? BG : "#5C736D" }}>
              Find rides
            </button>
          </div>
        </>
      )}

      {mode === "city" && stage === "choose" && (
        <div className="px-5 mt-1">
          {surge > 1.1 && (
            <div className="mb-3 flex items-center gap-2 rounded-xl px-4 py-2.5" style={{ background: "rgba(192,117,91,0.14)", border: `1px solid rgba(192,117,91,0.35)` }}>
              <Zap size={13} color="#C0755B" />
              <p className="text-[11px] font-semibold" style={{ color: "#C0755B" }}>{surge}x surge pricing — high demand nearby</p>
            </div>
          )}
          <div className="flex flex-col gap-2">
            {RIDE_TYPES.map((r) => {
              const Icon = r.icon, isSel = rideType === r.id;
              return (
                <button key={r.id} onClick={() => setRideType(r.id)} className="flex items-center justify-between rounded-xl px-4 py-3" style={{ background: isSel ? BORDER : CARD, border: isSel ? `1px solid ${GOLD}` : `1px solid ${BORDER}` }}>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: "rgba(217,166,83,0.12)" }}><Icon size={17} color={GOLD} /></div>
                    <div className="text-left"><p className="text-sm font-semibold">{r.label}</p><p className="text-[11px]" style={{ color: FAINT }}>{r.eta} away</p></div>
                  </div>
                </button>
              );
            })}
          </div>
          <button onClick={() => setStage("confirmed")} className="w-full mt-5 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>Book {chosenRide.label}</button>
        </div>
      )}

      {mode === "city" && stage === "confirmed" && (
        <div className="px-5 mt-8 flex flex-col items-center text-center">
          {(!rideStatus || rideStatus === "requested") ? <SearchingAnimation /> : <CheckCircle2 size={44} color={GREEN} />}
          <h2 className="mt-4 text-lg font-semibold">{rideStatusText("Ride confirmed").title}</h2>
          <p className="mt-1 text-sm" style={{ color: MUTE }}>{rideStatusText("Ride confirmed", "Looking for a nearby driver. You'll be connected by WhatsApp.").subtitle}</p>
          {driverDistanceKm !== null && (
            <p className="mt-1.5 text-xs flex items-center gap-1" style={{ color: GOLD }}><Car size={12} /> Driver is {driverDistanceKm} km away</p>
          )}
          {(rideStatus === "accepted" || rideStatus === "arrived") && driverLiveLoc && (
            <LiveDriverMap pickupCoords={pickupCoords} driverLat={driverLiveLoc.lat} driverLng={driverLiveLoc.lng} />
          )}
          {rideStatus === "completed" && (
            <div className="w-full">
              <div className="rounded-2xl px-4 py-3 mt-4 text-left" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <p className="text-xs font-semibold mb-2" style={{ color: MUTE }}>Trip summary</p>
                <p className="text-xs" style={{ color: FAINT }}>{pickup} → {dropoff}</p>
                {routeInfo && (
                  <div className="flex items-center gap-4 mt-2 text-xs" style={{ color: TEXT }}>
                    <span className="flex items-center gap-1"><Route size={12} color={GOLD} /> {routeInfo.distanceKm} km</span>
                    <span className="flex items-center gap-1"><Clock size={12} color={GOLD} /> {routeInfo.durationMin} min</span>
                  </div>
                )}
              </div>
              <RatingPrompt ratingType="driver" targetId={rideDriverId} targetLabel="your driver" bookingRef={bookingRef} prompt="How was your driver?" />
            </div>
          )}
          <button onClick={() => setChatOpen(true)} className="w-full mt-6 flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold" style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}><MessageCircle size={15} /> Chat about this ride</button>
          <button onClick={goBack} className="w-full mt-2 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Back home</button>
          {rideStatus !== "completed" && <button onClick={cancelRide} className="w-full mt-2 rounded-full py-3 text-sm font-semibold" style={{ background: "transparent", color: "#C0755B" }}>Cancel booking</button>}
        </div>
      )}
      {mode === "city" && stage === "cancelled" && (
        <div className="px-5 mt-8 flex flex-col items-center text-center">
          <X size={44} color="#C0755B" />
          <h2 className="mt-4 text-lg font-semibold">Ride cancelled</h2>
          <p className="mt-1 text-sm" style={{ color: MUTE }}>No charge — your ride has been cancelled.</p>
          <button onClick={goBack} className="w-full mt-6 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Back home</button>
        </div>
      )}

      {/* ---------- AIRPORT TRANSFER ---------- */}
      {mode === "airport" && stage === "input" && (
        <div className="px-5">
          <div className="flex rounded-full p-1 mb-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <button onClick={() => setDirection("to")} className="flex-1 flex items-center justify-center gap-2 rounded-full py-2 text-xs font-semibold" style={{ background: direction === "to" ? GOLD : "transparent", color: direction === "to" ? BG : MUTE }}><PlaneTakeoff size={13} /> To airport</button>
            <button onClick={() => setDirection("from")} className="flex-1 flex items-center justify-center gap-2 rounded-full py-2 text-xs font-semibold" style={{ background: direction === "from" ? GOLD : "transparent", color: direction === "from" ? BG : MUTE }}><PlaneLanding size={13} /> From airport</button>
          </div>
          <div className="rounded-2xl px-4 py-2 mb-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <div className="flex items-center gap-3 py-3" style={{ borderBottom: `1px solid ${BORDER}` }}>
              <Plane size={15} color={GOLD} />
              <select value={airport} onChange={(e) => { setAirport(e.target.value); const newCity = AIRPORT_CITY[e.target.value]; setDistrict(SAUDI_CITIES[newCity][0]); setAptCoords(SAUDI_CITY_COORDS[newCity] || SAUDI_CITY_COORDS.Riyadh); }} className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }}>
                {AIRPORTS.map((a) => <option key={a} style={{ background: CARD }}>{a}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-3 py-3" style={{ borderBottom: `1px solid ${BORDER}` }}>
              <MapPin size={15} color={GREEN} />
              <select value={district} onChange={(e) => setDistrict(e.target.value)} className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }}>
                {SAUDI_CITIES[cityForAirport].map((d) => <option key={d} style={{ background: CARD }}>{d}, {cityForAirport}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-3 py-3">
              <ChevronRight size={15} color={GREEN} />
              <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Building / street (optional)" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
            </div>
          </div>
          <PinMapPicker coords={aptCoords} onMove={onAptPinMove} height={130} />
          <button onClick={useMyLocationAirport} disabled={aptLocating} className="w-full mb-4 flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold" style={{ background: "rgba(217,166,83,0.12)", color: GOLD }}>
            <Navigation size={13} className={aptLocating ? "animate-pulse" : ""} /> {aptLocating ? (t ? t("detecting") : "Detecting location…") : (t ? t("useMyLocation") : "Use my current location")}
          </button>
          {aptLocError && <p className="text-[11px] text-center mb-3" style={{ color: "#C0755B" }}>{aptLocError}</p>}
          <div className="flex gap-3 mb-6">
            <div className="flex-1 flex items-center gap-2 rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}><Calendar size={14} color={GOLD} /><input type="date" value={aptDate} onChange={(e) => setAptDate(e.target.value)} className="bg-transparent outline-none text-xs w-full" style={{ color: TEXT }} /></div>
            <div className="flex-1 flex items-center gap-2 rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}><Clock size={14} color={GOLD} /><input type="time" value={aptTime} onChange={(e) => setAptTime(e.target.value)} className="bg-transparent outline-none text-xs w-full" style={{ color: TEXT }} /></div>
          </div>
          <button onClick={goChoose} disabled={!canContinue} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: canContinue ? GOLD : BORDER, color: canContinue ? BG : "#5C736D" }}>See vehicles</button>
        </div>
      )}

      {mode === "airport" && stage === "choose" && (
        <div className="px-5">
          <div className="flex flex-col gap-2">
            {AIRPORT_VEHICLES.map((v) => {
              const isSel = vehicle === v.id;
              return (
                <button key={v.id} onClick={() => setVehicle(v.id)} className="flex items-center gap-3 rounded-xl px-3 py-3" style={{ background: isSel ? BORDER : CARD, border: isSel ? `1px solid ${GOLD}` : `1px solid ${BORDER}` }}>
                  <img src={v.img} alt={v.label} loading="lazy" className="w-16 h-14 rounded-lg object-cover shrink-0" style={{ background: BORDER }} onError={(e) => { e.currentTarget.style.display = "none"; }} />
                  <div className="flex-1 flex items-center justify-between"><div className="text-left"><p className="text-sm font-semibold">{v.label}</p><p className="text-[11px]" style={{ color: FAINT }}>{v.seats} seats · {v.bags} bags</p></div><p className="text-sm font-semibold">{v.price} SAR</p></div>
                </button>
              );
            })}
          </div>
          <button onClick={() => setStage("confirmed")} className="w-full mt-5 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>Book {chosenVehicle.label} — {chosenVehicle.price} SAR</button>
        </div>
      )}

      {mode === "airport" && stage === "confirmed" && (
        <div className="px-5 mt-8 flex flex-col items-center text-center">
          <CheckCircle2 size={44} color={GREEN} /><h2 className="mt-4 text-lg font-semibold">{rideStatusText("Transfer booked").title}</h2>
          <p className="mt-1 text-sm" style={{ color: MUTE }}>{rideStatusText("Transfer booked", "Driver details shared via WhatsApp.").subtitle}</p>
          {rideStatus === "completed" && (
            <div className="w-full">
              <RatingPrompt ratingType="driver" targetId={rideDriverId} targetLabel="your driver" bookingRef={bookingRef} prompt="How was your driver?" />
            </div>
          )}
          <button onClick={() => setChatOpen(true)} className="w-full mt-6 flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold" style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}><MessageCircle size={15} /> Chat about this transfer</button>
          <button onClick={goBack} className="w-full mt-2 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Back home</button>
          {rideStatus !== "completed" && <button onClick={cancelRide} className="w-full mt-2 rounded-full py-3 text-sm font-semibold" style={{ background: "transparent", color: "#C0755B" }}>Cancel booking</button>}
        </div>
      )}
      {mode === "airport" && stage === "cancelled" && (
        <div className="px-5 mt-8 flex flex-col items-center text-center">
          <X size={44} color="#C0755B" /><h2 className="mt-4 text-lg font-semibold">Transfer cancelled</h2>
          <p className="mt-1 text-sm" style={{ color: MUTE }}>No charge — your transfer has been cancelled.</p>
          <button onClick={goBack} className="w-full mt-6 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Back home</button>
        </div>
      )}

      {/* ---------- INTERCITY ---------- */}
      {mode === "intercity" && stage === "input" && (
        <div className="px-5">
          <div className="rounded-2xl px-4 py-2 mb-4 relative" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <div className="flex items-center gap-3 py-3" style={{ borderBottom: `1px solid ${BORDER}` }}><MapPin size={14} color={GREEN} /><select value={icFrom} onChange={(e) => { setIcFrom(e.target.value); setIcPickupCoords(SAUDI_CITY_COORDS[e.target.value] || SAUDI_CITY_COORDS.Riyadh); setIcPickupLabel(""); }} className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }}>{CITIES.map((c) => <option key={c} style={{ background: CARD }}>{c}</option>)}</select></div>
            <div className="flex items-center gap-3 py-3"><MapPin size={14} color={GOLD} /><select value={icTo} onChange={(e) => setIcTo(e.target.value)} className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }}>{CITIES.map((c) => <option key={c} style={{ background: CARD }}>{c}</option>)}</select></div>
            <button onClick={() => { setIcFrom(icTo); setIcTo(icFrom); }} className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center" style={{ background: BORDER }}><ArrowRightLeft size={14} color={GOLD} /></button>
          </div>
          <p className="text-[10px] uppercase tracking-widest mb-2" style={{ color: FAINT }}>Exact pickup point in {icFrom}</p>
          <PinMapPicker coords={icPickupCoords} onMove={onIcPinMove} />
          {icPickupLabel && <p className="text-[11px] mb-4 -mt-2 flex items-center gap-1" style={{ color: FAINT }}><MapPin size={11} color={GOLD} /> {icPickupLabel}</p>}
          <div className="flex items-center gap-3 rounded-2xl px-4 py-3 mb-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}><Calendar size={15} color={GOLD} /><input type="date" value={icDate} onChange={(e) => setIcDate(e.target.value)} className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} /></div>
          <div className="flex items-center gap-3 rounded-2xl px-4 py-3 mb-6" style={{ background: CARD, border: `1px solid ${BORDER}` }}><Clock size={15} color={GOLD} /><input type="time" value={icTime} onChange={(e) => setIcTime(e.target.value)} className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} /></div>
          <button onClick={goChoose} disabled={!canContinue} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: canContinue ? GOLD : BORDER, color: canContinue ? BG : "#5C736D" }}>See options</button>
        </div>
      )}

      {mode === "intercity" && stage === "choose" && (
        <div className="px-5">
          <div className="rounded-xl px-4 py-3 mb-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}><p className="text-sm font-semibold">{icFrom} → {icTo}</p><p className="text-[11px] mt-1 flex items-center gap-1" style={{ color: FAINT }}><Route size={11} /> {icDate} at {icTime}</p></div>
          <div className="flex flex-col gap-2">
            {INTERCITY_OPTIONS.map((o) => {
              const isSel = icOption === o.id;
              return (
                <button key={o.id} onClick={() => setIcOption(o.id)} className="flex items-center justify-between rounded-xl px-4 py-3" style={{ background: isSel ? BORDER : CARD, border: isSel ? `1px solid ${GOLD}` : `1px solid ${BORDER}` }}>
                  <div className="text-left"><p className="text-sm font-semibold">{o.label}</p><p className="text-[11px]" style={{ color: FAINT }}>{o.sub}</p></div>
                  <p className="text-sm font-semibold">{o.price} SAR</p>
                </button>
              );
            })}
          </div>
          <button onClick={() => setStage("confirmed")} className="w-full mt-5 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>Book {chosenIntercity.label} — {chosenIntercity.price} SAR</button>
        </div>
      )}

      {mode === "intercity" && stage === "confirmed" && (
        <div className="px-5 mt-8 flex flex-col items-center text-center">
          <CheckCircle2 size={44} color={GREEN} /><h2 className="mt-4 text-lg font-semibold">{rideStatusText("Trip booked").title}</h2>
          <p className="mt-1 text-sm" style={{ color: MUTE }}>{icFrom} → {icTo} · {icDate} at {icTime}</p>
          {rideStatus && rideStatus !== "requested" && <p className="mt-1 text-xs" style={{ color: GREEN }}>{rideStatusText("", "").subtitle}</p>}
          {rideStatus === "requested" && <p className="mt-2 text-xs flex items-center gap-1.5" style={{ color: GREEN }}><MessageCircle size={13} /> Your driver will message you on WhatsApp with pickup details before departure.</p>}
          {rideStatus === "completed" && (
            <div className="w-full">
              <RatingPrompt ratingType="driver" targetId={rideDriverId} targetLabel="your driver" bookingRef={bookingRef} prompt="How was your driver?" />
            </div>
          )}
          <button onClick={() => setChatOpen(true)} className="w-full mt-6 flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold" style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}><MessageCircle size={15} /> Chat about this trip</button>
          <button onClick={goBack} className="w-full mt-2 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Back home</button>
          {rideStatus !== "completed" && <button onClick={cancelRide} className="w-full mt-2 rounded-full py-3 text-sm font-semibold" style={{ background: "transparent", color: "#C0755B" }}>Cancel booking</button>}
        </div>
      )}
      {mode === "intercity" && stage === "cancelled" && (
        <div className="px-5 mt-8 flex flex-col items-center text-center">
          <X size={44} color="#C0755B" /><h2 className="mt-4 text-lg font-semibold">Trip cancelled</h2>
          <p className="mt-1 text-sm" style={{ color: MUTE }}>No charge — your trip has been cancelled.</p>
          <button onClick={goBack} className="w-full mt-6 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Back home</button>
        </div>
      )}

      <div className="h-10" />
      {chatOpen && bookingRef && (
        <RideChat bookingRef={bookingRef} contextLabel={mode === "city" ? "City ride" : mode === "airport" ? "Airport transfer" : "Outside city trip"} onClose={() => setChatOpen(false)} />
      )}
    </div>
  );
}

/* ---------- DRIVER APP ---------- */
function DriverApp({ goBack, navigate, currentDriver, lang, t }) {
  const mapRef = useRef(null);
  const mapObjRef = useRef(null);
  const pickupMarkerRef = useRef(null);
  const driverMarkerObjRef = useRef(null);
  const [mapStatus, setMapStatus] = useState("loading");
  const [online, setOnline] = useState(false);
  const [request, setRequest] = useState(null);
  const [tripState, setTripState] = useState("idle");
  const [driverLoc, setDriverLoc] = useState({ lat: 24.7136, lng: 46.6753 });
  const [locLabel, setLocLabel] = useState("Riyadh (default)");
  const [driverCity, setDriverCity] = useState("Riyadh");
  const [locError, setLocError] = useState("");
  const [locDenied, setLocDenied] = useState(false);
  const [declinedIds, setDeclinedIds] = useState([]);
  const [driverChatOpen, setDriverChatOpen] = useState(false);
  const [offerDeadline, setOfferDeadline] = useState(null);
  const [offerSecondsLeft, setOfferSecondsLeft] = useState(0);
  const driverRow = currentDriver?.profile;
  const [todayEarnings, setTodayEarnings] = useState(0);
  const [todayTrips, setTodayTrips] = useState(0);
  const [rating, setRating] = useState(null);
  const [checkpoints, setCheckpoints] = useState([]);
  const [checkpointBanner, setCheckpointBanner] = useState(null);
  const [reportingCheckpoint, setReportingCheckpoint] = useState(false);
  const [showCheckpoints, setShowCheckpoints] = useState(true);
  const [locationSuspicious, setLocationSuspicious] = useState(false);
  const [checkpointsPanelOpen, setCheckpointsPanelOpen] = useState(false);
  const [avoidRouteInfo, setAvoidRouteInfo] = useState(null);
  const checkpointMarkersRef = useRef({});
  const alertedCheckpointIdsRef = useRef(new Set());
  const gpsHistoryRef = useRef(null); // { lat, lng, t } from the previous GPS fix, used to catch impossible jumps
  const currentSpeedKmhRef = useRef(0); // latest instantaneous speed derived from consecutive GPS fixes
  const noSlowdownContributedRef = useRef(new Set()); // checkpoint ids this driver has already "voted" on by passing at speed
  const avoidRouteLineRef = useRef(null);

  useEffect(() => {
    async function loadStats() {
      if (!driverRow?.id) return;
      const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
      const { data: trips } = await supabase.from("rides").select("fare_estimate").eq("driver_id", driverRow.id).eq("status", "completed").gte("created_at", startOfDay.toISOString());
      setTodayTrips(trips?.length || 0);
      setTodayEarnings((trips || []).reduce((sum, r) => sum + (r.fare_estimate || 0), 0));
      const { data: ratingsData } = await supabase.from("ratings").select("rating").eq("rating_type", "driver").eq("target_id", String(driverRow.id)).eq("status", "visible");
      if (ratingsData && ratingsData.length > 0) setRating((ratingsData.reduce((s, r) => s + r.rating, 0) / ratingsData.length).toFixed(1));
    }
    loadStats();
  }, [driverRow?.id]);

  // Load active checkpoint alerts for the driver's current city only, then
  // subscribe so drivers in that same city get a live push (map marker +
  // sound + banner) the instant anyone reports a new one — drivers elsewhere
  // aren't shown or alerted about checkpoints outside their own city.
  useEffect(() => {
    async function loadCheckpoints() {
      const { data } = await supabase.from("checkpoint_alerts").select("*").eq("status", "active").eq("city", driverCity).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false });
      setCheckpoints(data || []);
    }
    loadCheckpoints();

    const channel = supabase
      .channel("checkpoint-alerts-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "checkpoint_alerts" }, (payload) => {
        const row = payload.new;
        if (row.city !== driverCity) return;
        setCheckpoints((prev) => (prev.some((c) => c.id === row.id) ? prev : [row, ...prev]));
        playCheckpointAlertSound();
        setCheckpointBanner({ zone: row.zone, label: row.label, reportedBy: row.reported_by_name });
        setTimeout(() => setCheckpointBanner(null), 8000);
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "checkpoint_alerts" }, (payload) => {
        const row = payload.new;
        if (row.city !== driverCity) return;
        setCheckpoints((prev) => prev.map((c) => (c.id === row.id ? row : c)));
      })
      .subscribe();

    // Drop expired checkpoints from the local list every minute — they were
    // filtered out of the initial load, but ones already on screen won't
    // disappear on their own without this.
    const expiryTimer = setInterval(() => {
      const now = Date.now();
      setCheckpoints((prev) => prev.filter((c) => !c.expires_at || new Date(c.expires_at).getTime() > now));
    }, 60000);

    return () => { supabase.removeChannel(channel); clearInterval(expiryTimer); };
  }, [driverCity]);

  // Proximity check: if the driver's current location is near an active
  // checkpoint they haven't already been alerted for, play the sound again
  // as a local heads-up (in addition to the broadcast alert everyone gets).
  useEffect(() => {
    if (!checkpoints.length) return;
    for (const cp of checkpoints) {
      if (alertedCheckpointIdsRef.current.has(cp.id)) continue;
      const dist = distanceMeters(driverLoc.lat, driverLoc.lng, Number(cp.lat), Number(cp.lng));
      if (dist <= 800) {
        alertedCheckpointIdsRef.current.add(cp.id);
        playCheckpointAlertSound();
        setCheckpointBanner({ zone: cp.zone, label: cp.label || "Checkpoint ahead", nearby: true });
        setTimeout(() => setCheckpointBanner(null), 8000);
      }
    }
  }, [checkpoints, driverLoc]);

  // Crowd-sourced auto-removal: if a checkpoint is over an hour old and other
  // drivers keep passing right by it at normal traffic speed (i.e. nobody is
  // slowing down for it), that's a strong signal it's gone. After enough such
  // passes, the checkpoint is auto-expired for everyone.
  useEffect(() => {
    if (!checkpoints.length) return;
    const nowMs = Date.now();
    for (const cp of checkpoints) {
      const ageMs = nowMs - new Date(cp.created_at).getTime();
      if (ageMs < 60 * 60 * 1000) continue; // only applies once a checkpoint is 1h+ old
      if (noSlowdownContributedRef.current.has(cp.id)) continue;
      const dist = distanceMeters(driverLoc.lat, driverLoc.lng, Number(cp.lat), Number(cp.lng));
      if (dist > 200) continue; // driver needs to actually pass close by it
      if (currentSpeedKmhRef.current < 40) continue; // slowing down still counts as "checkpoint might be real"
      noSlowdownContributedRef.current.add(cp.id);
      const newCount = (cp.no_slowdown_count || 0) + 1;
      if (newCount >= 3) {
        supabase.from("checkpoint_alerts").update({ status: "expired" }).eq("id", cp.id);
        setCheckpoints((prev) => prev.filter((c) => c.id !== cp.id));
      } else {
        supabase.from("checkpoint_alerts").update({ no_slowdown_count: newCount }).eq("id", cp.id);
        setCheckpoints((prev) => prev.map((c) => (c.id === cp.id ? { ...c, no_slowdown_count: newCount } : c)));
      }
    }
  }, [checkpoints, driverLoc]);

  // Draws an alternate route from the driver's current location to a chosen
  // checkpoint that detours around the checkpoint's immediate area, using
  // HERE routing's avoid-area option, and reports the resulting distance/time.
  async function showAvoidRoute(cp) {
    setCheckpointsPanelOpen(false);
    if (!mapObjRef.current || !window.H) return;
    if (avoidRouteLineRef.current) { mapObjRef.current.removeObject(avoidRouteLineRef.current); avoidRouteLineRef.current = null; }
    const lat = Number(cp.lat), lng = Number(cp.lng);
    // A route "around" a point only makes sense if the driver isn't already
    // standing on it — most often true right after they're the one who
    // reported it.
    if (distanceMeters(driverLoc.lat, driverLoc.lng, lat, lng) < 80) {
      setAvoidRouteInfo({ label: cp.label, atLocation: true });
      return;
    }
    const d = 0.004; // ~400m box around the checkpoint to route around
    // HERE Routing v8 expects avoid[areas]=bbox:{west},{south},{east},{north}
    const avoidBox = `bbox:${(lng - d).toFixed(6)},${(lat - d).toFixed(6)},${(lng + d).toFixed(6)},${(lat + d).toFixed(6)}`;
    try {
      const res = await hereFetch(`https://router.hereapi.com/v8/routes?transportMode=car&origin=${driverLoc.lat},${driverLoc.lng}&destination=${lat},${lng}&avoid[areas]=${avoidBox}&return=summary,polyline`);
      const data = await res.json();
      const route = data?.routes?.[0];
      if (route?.sections?.[0]?.polyline) {
        const lineString = window.H.geo.LineString.fromFlexiblePolyline(route.sections[0].polyline);
        const line = new window.H.map.Polyline(lineString, { style: { lineWidth: 4, strokeColor: "#5B8FD4", lineDash: [2, 6] } });
        mapObjRef.current.addObject(line);
        avoidRouteLineRef.current = line;
        mapObjRef.current.getViewModel().setLookAtData({ bounds: line.getBoundingBox() });
        const summary = route.sections[0].summary;
        setAvoidRouteInfo({ label: cp.label, distanceKm: (summary.length / 1000).toFixed(1), durationMin: Math.round(summary.duration / 60) });
      } else {
        setAvoidRouteInfo({ label: cp.label, error: true });
      }
    } catch (e) {
      setAvoidRouteInfo({ label: cp.label, error: true });
    }
  }


  async function reportCheckpoint() {
    if (locationSuspicious) {
      alert("Your location looks unreliable right now (unrealistic movement detected). Please wait a moment for GPS to settle and try again.");
      return;
    }
    setReportingCheckpoint(true);
    try {
      // Cooldown: block a driver from reporting more than once every 15 minutes,
      // to stop accidental double-taps and casual spam.
      if (driverRow?.id) {
        const cutoff = new Date(Date.now() - 15 * 60 * 1000).toISOString();
        const { data: recent } = await supabase
          .from("checkpoint_alerts")
          .select("id")
          .eq("reported_by_driver_id", driverRow.id)
          .gte("created_at", cutoff)
          .limit(1);
        if (recent && recent.length) {
          alert("You already reported a checkpoint recently. You can report again in a few minutes.");
          setReportingCheckpoint(false);
          return;
        }
      }

      // Duplicate suppression: if an active checkpoint already exists within
      // ~300m, treat this as a confirmation of that one instead of creating a
      // near-identical duplicate pin.
      const nearby = checkpoints.find((cp) => distanceMeters(driverLoc.lat, driverLoc.lng, Number(cp.lat), Number(cp.lng)) < 300);
      if (nearby) {
        const { error: confirmError } = await supabase
          .from("checkpoint_alerts")
          .update({ confirmations: (nearby.confirmations || 1) + 1, expires_at: new Date(Date.now() + 45 * 60 * 1000).toISOString() })
          .eq("id", nearby.id);
        if (confirmError) throw confirmError;
        setCheckpoints((prev) => prev.map((c) => (c.id === nearby.id ? { ...c, confirmations: (c.confirmations || 1) + 1 } : c)));
        setCheckpointBanner({ zone: nearby.zone, label: nearby.label, confirmed: true, confirmations: (nearby.confirmations || 1) + 1 });
        setTimeout(() => setCheckpointBanner(null), 8000);
        return;
      }

      const zone = driverRow?.city_type === "intercity" ? "outside_city" : "inside_city";
      const { error } = await supabase.from("checkpoint_alerts").insert({
        lat: driverLoc.lat,
        lng: driverLoc.lng,
        zone,
        label: locLabel,
        city: driverCity,
        reported_by_driver_id: driverRow?.id || null,
        reported_by_name: driverRow?.full_name || "A driver",
      });
      if (error) throw error;
    } catch (e) {
      alert("Couldn't report the checkpoint — please check your connection and try again.");
    } finally {
      setReportingCheckpoint(false);
    }
  }


  useEffect(() => {
    if (driverRow?.id && !online) {
      setOnline(true);
      supabase.from("drivers").update({ is_online: true, last_lat: driverLoc.lat, last_lng: driverLoc.lng, last_seen_at: new Date().toISOString() }).eq("id", driverRow.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driverRow?.id]);

  useEffect(() => {
    detectLocation({
      onSuccess: ({ lat, lng, label, city }) => { setDriverLoc({ lat, lng }); setLocLabel(label); if (city) setDriverCity(city); setLocDenied(false); },
      onError: (msg, type) => { setLocError(msg); setLocDenied(type === "denied"); },
    });

    if (!navigator.geolocation) return;
    let lastPersist = 0;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        // Flag GPS fixes that imply impossible travel speed (a common sign of a
        // fake-GPS app) — used to block checkpoint reports while it's active,
        // without blocking normal map/tracking use.
        const nowT = Date.now();
        if (gpsHistoryRef.current) {
          const elapsedSec = (nowT - gpsHistoryRef.current.t) / 1000;
          if (elapsedSec > 0.5 && elapsedSec < 30) {
            const jumpM = distanceMeters(gpsHistoryRef.current.lat, gpsHistoryRef.current.lng, latitude, longitude);
            const speedKmh = (jumpM / elapsedSec) * 3.6;
            setLocationSuspicious(speedKmh > 200);
            currentSpeedKmhRef.current = speedKmh;
          }
        }
        gpsHistoryRef.current = { lat: latitude, lng: longitude, t: nowT };
        setDriverLoc({ lat: latitude, lng: longitude });
        setLocDenied(false);
        setLocError("");
        // Persist to the driver's row + refresh the address label at most
        // every 20s, not on every GPS tick, so we get real continuous
        // tracking without hammering the reverse-geocode API or the DB.
        const now = Date.now();
        if (now - lastPersist > 20000) {
          lastPersist = now;
          if (driverRow?.id) {
            supabase.from("drivers").update({ last_lat: latitude, last_lng: longitude, last_seen_at: new Date().toISOString() }).eq("id", driverRow.id);
          }
          hereFetch(`https://revgeocode.search.hereapi.com/v1/revgeocode?at=${latitude},${longitude}&lang=en-US`)
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
              const address = data?.items?.[0]?.address;
              if (address?.label) setLocLabel(address.label);
              if (address?.city) setDriverCity(address.city);
            })
            .catch(() => {});
        }
      },
      (err) => {
        if (err.code === 1) { setLocError("Location permission denied — allow location access for this site in your browser settings."); setLocDenied(true); }
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [driverRow?.id]);

  useEffect(() => {
    function loadScript(src) {
      return new Promise((resolve, reject) => {
        if (document.querySelector(`script[src="${src}"]`)) return resolve();
        const s = document.createElement("script"); s.src = src; s.async = true;
        s.onload = resolve; s.onerror = () => reject(new Error("fail"));
        document.head.appendChild(s);
      });
    }
    function loadCss(href) {
      if (document.querySelector(`link[href="${href}"]`)) return;
      const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; document.head.appendChild(l);
    }
    async function init() {
      try {
        loadCss("https://js.api.here.com/v3/3.1/mapsjs-ui.css");
        await loadScript("https://js.api.here.com/v3/3.1/mapsjs-core.js");
        await loadScript("https://js.api.here.com/v3/3.1/mapsjs-service.js");
        await loadScript("https://js.api.here.com/v3/3.1/mapsjs-ui.js");
        await loadScript("https://js.api.here.com/v3/3.1/mapsjs-mapevents.js");
        if (!window.H || !mapRef.current) throw new Error("no sdk");
        const platform = new window.H.service.Platform({ apikey: HERE_API_KEY });
        const defaultLayers = platform.createDefaultLayers();
        const map = new window.H.Map(mapRef.current, defaultLayers.vector.normal.map, { zoom: 13, center: driverLoc, pixelRatio: window.devicePixelRatio || 1 });
        new window.H.mapevents.Behavior(new window.H.mapevents.MapEvents(map));
        new window.H.ui.UI.createDefault(map, defaultLayers);
        const driverIcon = new window.H.map.Icon(
          "data:image/svg+xml;base64," + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="13" fill="#0F211E" stroke="#D9A653" stroke-width="2"/><path d="M9 17.5 L10.5 12.5 Q11 11 12.5 11 H17.5 Q19 11 19.5 12.5 L21 17.5 Z M9 17.5 H21 V19.5 Q21 20.5 20 20.5 H19 Q18 20.5 18 19.5 V19 H12 V19.5 Q12 20.5 11 20.5 H10 Q9 20.5 9 19.5 Z" fill="#D9A653"/><circle cx="11.5" cy="19" r="1.3" fill="#0F211E"/><circle cx="18.5" cy="19" r="1.3" fill="#0F211E"/></svg>`),
          { size: { w: 30, h: 30 }, anchor: { x: 15, y: 15 } }
        );
        const driverMarker = new window.H.map.Marker(driverLoc, { icon: driverIcon });
        map.addObject(driverMarker);
        driverMarkerObjRef.current = driverMarker;
        mapObjRef.current = map;
        setMapStatus("ready");
        window.addEventListener("resize", () => map.getViewPort().resize());
      } catch (e) { setMapStatus("error"); }
    }
    init();
  }, []);

  // Keep the driver's marker (and the map view) following their live GPS
  // position, now that location is tracked continuously rather than once.
  useEffect(() => {
    if (!mapObjRef.current || !driverMarkerObjRef.current) return;
    driverMarkerObjRef.current.setGeometry(driverLoc);
    if (!request && tripState === "idle") {
      mapObjRef.current.setCenter(driverLoc, true);
    }
  }, [driverLoc]);

  const routeLineRef = useRef(null);

  // Render checkpoint markers on the map — distinct icon color for inside-city
  // vs outside-city, added/removed as reports come and go or get toggled off.
  useEffect(() => {
    if (!mapObjRef.current || !window.H) return;
    const map = mapObjRef.current;
    const currentIds = new Set(checkpoints.map((c) => c.id));

    // Remove markers for checkpoints that expired or were toggled off
    Object.keys(checkpointMarkersRef.current).forEach((id) => {
      if (!showCheckpoints || !currentIds.has(id)) {
        map.removeObject(checkpointMarkersRef.current[id]);
        delete checkpointMarkersRef.current[id];
      }
    });

    if (!showCheckpoints) return;

    checkpoints.forEach((cp) => {
      if (checkpointMarkersRef.current[cp.id]) return;
      const color = cp.zone === "outside_city" ? "#5B8FD4" : "#D9A653";
      const icon = new window.H.map.Icon(
        "data:image/svg+xml;base64," + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28"><circle cx="14" cy="14" r="12" fill="${color}" stroke="#070E1F" stroke-width="2"/><path d="M9 18 V10 L14 8 L19 10 V18" stroke="#070E1F" stroke-width="1.6" fill="none" stroke-linejoin="round"/><rect x="12" y="12" width="4" height="6" fill="#070E1F"/></svg>`),
        { size: { w: 28, h: 28 }, anchor: { x: 14, y: 14 } }
      );
      const marker = new window.H.map.Marker({ lat: Number(cp.lat), lng: Number(cp.lng) }, { icon });
      map.addObject(marker);
      checkpointMarkersRef.current[cp.id] = marker;
    });
  }, [checkpoints, showCheckpoints, mapStatus]);

  // Show pickup marker AND a real driving route on the map when a ride request comes in
  useEffect(() => {
    if (!mapObjRef.current || !window.H) return;
    if (pickupMarkerRef.current) {
      mapObjRef.current.removeObject(pickupMarkerRef.current);
      pickupMarkerRef.current = null;
    }
    if (routeLineRef.current) {
      mapObjRef.current.removeObject(routeLineRef.current);
      routeLineRef.current = null;
    }
    if (request && request.pickup_lat) {
      const pickupCoords = { lat: request.pickup_lat, lng: request.pickup_lng };
      const icon = new window.H.map.Icon(
        "data:image/svg+xml;base64," + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><rect x="4" y="4" width="16" height="16" rx="3" fill="#5B8FD4" stroke="#070E1F" stroke-width="3"/></svg>`)
      );
      const marker = new window.H.map.Marker(pickupCoords, { icon });
      mapObjRef.current.addObject(marker);
      pickupMarkerRef.current = marker;

      // Draw the actual driving route from the driver's current location to pickup,
      // instead of just dropping a marker with no path shown.
      hereFetch(`https://router.hereapi.com/v8/routes?transportMode=car&origin=${driverLoc.lat},${driverLoc.lng}&destination=${pickupCoords.lat},${pickupCoords.lng}&return=summary,polyline`)
        .then((res) => res.json())
        .then((routeData) => {
          const route = routeData?.routes?.[0];
          if (route?.sections?.[0]?.polyline && mapObjRef.current) {
            const lineString = window.H.geo.LineString.fromFlexiblePolyline(route.sections[0].polyline);
            const routeLine = new window.H.map.Polyline(lineString, { style: { lineWidth: 4, strokeColor: "#D9A653" } });
            mapObjRef.current.addObject(routeLine);
            routeLineRef.current = routeLine;
            mapObjRef.current.getViewModel().setLookAtData({ bounds: routeLine.getBoundingBox() });
          } else {
            mapObjRef.current.getViewModel().setLookAtData({ bounds: new window.H.geo.Rect(
              Math.max(driverLoc.lat, pickupCoords.lat) + 0.01,
              Math.min(driverLoc.lng, pickupCoords.lng) - 0.01,
              Math.min(driverLoc.lat, pickupCoords.lat) - 0.01,
              Math.max(driverLoc.lng, pickupCoords.lng) + 0.01,
            ) });
          }
        })
        .catch(() => {
          if (mapObjRef.current) {
            mapObjRef.current.getViewModel().setLookAtData({ bounds: new window.H.geo.Rect(
              Math.max(driverLoc.lat, pickupCoords.lat) + 0.01,
              Math.min(driverLoc.lng, pickupCoords.lng) - 0.01,
              Math.min(driverLoc.lat, pickupCoords.lat) - 0.01,
              Math.max(driverLoc.lng, pickupCoords.lng) + 0.01,
            ) });
          }
        });
    }
  }, [request]);

  // Sequential auto-dispatch: system offers each unassigned ride to the single nearest available driver at a time,
  // with a 15s exclusive claim window. If declined or the window expires, the ride recirculates to the next-nearest driver.
  useEffect(() => {
    if (!online || !driverRow || request) return;
    async function poll() {
      const nowIso = new Date().toISOString();
      const wantsOutsideCity = driverRow.city_type === "intercity";
      let query = supabase.from("rides").select("*").eq("status", "requested").is("driver_id", null);
      query = wantsOutsideCity ? query.eq("ride_type", "intercity") : query.in("ride_type", ["city", "airport"]);
      const { data } = await query.order("created_at", { ascending: true }).limit(20);
      const candidates = (data || []).filter((r) => !declinedIds.includes(r.id) && (!r.offered_driver_id || (r.offer_expires_at && r.offer_expires_at < nowIso)));
      if (candidates.length === 0) return;
      const withDistance = candidates.map((r) => {
        if (!r.pickup_lat) return { ...r, _distance: Infinity };
        const R = 6371;
        const dLat = (r.pickup_lat - driverLoc.lat) * Math.PI / 180;
        const dLng = (r.pickup_lng - driverLoc.lng) * Math.PI / 180;
        const a = Math.sin(dLat / 2) ** 2 + Math.cos(driverLoc.lat * Math.PI / 180) * Math.cos(r.pickup_lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
        return { ...r, _distance: R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) };
      });
      withDistance.sort((a, b) => a._distance - b._distance);
      // Try to atomically claim an exclusive 15s offer on the nearest candidate first, falling through if another driver beats us to it
      for (const candidate of withDistance) {
        const expiresAt = new Date(Date.now() + 15000).toISOString();
        const { data: claimed } = await supabase.from("rides")
          .update({ offered_driver_id: driverRow.id, offer_expires_at: expiresAt })
          .eq("id", candidate.id)
          .is("driver_id", null)
          .or(`offered_driver_id.is.null,offer_expires_at.lt.${nowIso}`)
          .select();
        if (claimed && claimed.length > 0) {
          setRequest(candidate);
          break;
        }
      }
    }
    poll();
    const interval = setInterval(poll, 4000);
    return () => clearInterval(interval);
  }, [online, driverRow, declinedIds, request, driverLoc]);

  // Play an alert sound and start the 15s decision countdown whenever a new offer arrives
  useEffect(() => {
    if (!request) { setOfferDeadline(null); return; }
    playOfferAlertSound();
    setOfferDeadline(Date.now() + 15000);
  }, [request]);

  useEffect(() => {
    if (!offerDeadline) return;
    const tick = () => {
      const secs = Math.max(0, Math.round((offerDeadline - Date.now()) / 1000));
      setOfferSecondsLeft(secs);
      if (secs <= 0) autoDeclineOffer();
    };
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, [offerDeadline]);

  async function autoDeclineOffer() {
    if (request) {
      await supabase.from("rides").update({ offered_driver_id: null, offer_expires_at: null }).eq("id", request.id).eq("offered_driver_id", driverRow?.id);
      setDeclinedIds((ids) => [...ids, request.id]);
    }
    setRequest(null);
    setOfferDeadline(null);
  }

  async function goOnline() {
    setOnline(true);
    if (driverRow?.id) {
      await supabase.from("drivers").update({ is_online: true, last_lat: driverLoc.lat, last_lng: driverLoc.lng, last_seen_at: new Date().toISOString() }).eq("id", driverRow.id);
    }
  }
  async function goOffline() {
    setOnline(false); setRequest(null); setTripState("idle");
    if (driverRow?.id) {
      await supabase.from("drivers").update({ is_online: false }).eq("id", driverRow.id);
    }
  }

  // Live location broadcast while online — updates every 20s so passengers watching an active ride see real movement
  useEffect(() => {
    if (!online || !driverRow?.id) return;
    const interval = setInterval(() => {
      detectLocation({
        onSuccess: ({ lat, lng, label, city }) => {
          setDriverLoc({ lat, lng }); setLocLabel(label); if (city) setDriverCity(city);
          supabase.from("drivers").update({ last_lat: lat, last_lng: lng, last_seen_at: new Date().toISOString() }).eq("id", driverRow.id);
          if (driverMarkerObjRef.current) driverMarkerObjRef.current.setGeometry({ lat, lng });
        },
        onError: () => {},
      });
    }, 20000);
    return () => clearInterval(interval);
  }, [online, driverRow?.id]);

  async function declineRequest() {
    if (request) {
      await supabase.from("rides").update({ offered_driver_id: null, offer_expires_at: null }).eq("id", request.id);
      setDeclinedIds((ids) => [...ids, request.id]);
    }
    setRequest(null);
    setOfferDeadline(null);
  }

  async function acceptRequest() {
    if (!request || !driverRow?.id) return;
    await supabase.from("rides").update({ status: "accepted", driver_id: driverRow.id, offer_expires_at: null }).eq("id", request.id);
    setOfferDeadline(null);
    setTripState("accepted");
  }

  async function markArrived() {
    if (request) await supabase.from("rides").update({ status: "arrived" }).eq("id", request.id);
    setTripState("arrived");
  }

  async function startTrip() {
    if (request) await supabase.from("rides").update({ status: "in_progress" }).eq("id", request.id);
    setTripState("in_progress");
  }

  async function completeTrip() {
    if (request) await supabase.from("rides").update({ status: "completed" }).eq("id", request.id);
    setTripState("completed");
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title={t ? t("driverHeader") : "Driver"} onBack={goBack} right={
        <div className="flex items-center gap-2">
          <button onClick={reportCheckpoint} disabled={reportingCheckpoint || locationSuspicious} aria-label="Report checkpoint at my location" title={locationSuspicious ? "GPS looks unreliable right now — please wait a moment" : undefined} className="h-9 px-3 rounded-full flex items-center gap-1.5 text-xs font-semibold" style={{ background: (reportingCheckpoint || locationSuspicious) ? BORDER : "rgba(217,166,83,0.14)", color: (reportingCheckpoint || locationSuspicious) ? "#5C736D" : GOLD }}>
            <Shield size={14} /> {reportingCheckpoint ? "Reporting…" : "Checkpoint"}
          </button>
          <button onClick={online ? goOffline : goOnline} className="flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold" style={{ background: online ? GREEN : BORDER, color: online ? BG : MUTE }}>
            <Power size={13} /> {online ? (t ? t("onlineLabel") : "Online") : (t ? t("goOnline") : "Go online")}
          </button>
        </div>
      } />
      {currentDriver?.profile && (
        <div className="px-5 mb-3">
          <button onClick={() => navigate("driver_profile")} className="w-full rounded-xl px-4 py-2.5 flex items-center justify-between" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-xs" style={{ color: MUTE }}>Logged in as <span style={{ color: TEXT, fontWeight: 600 }}>{currentDriver.profile.full_name}</span></p>
            <div className="flex items-center gap-2">
              <span className="text-[10px]" style={{ color: FAINT }}>{currentDriver.profile.city_type === "intercity" ? "Outside city" : "Inside-city"}</span>
              <ChevronRight size={13} color={FAINT} />
            </div>
          </button>
        </div>
      )}
      {currentDriver?.profile && (
        <div className="px-5 mb-4 grid grid-cols-3 gap-2">
          <button onClick={() => setCheckpointsPanelOpen((v) => !v)} className="rounded-2xl px-3 py-3 text-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-base font-bold" style={{ color: GOLD }}>{checkpoints.length}</p>
            <p className="text-[9px] mt-0.5" style={{ color: FAINT }}>Checkpoints</p>
          </button>
          <div className="rounded-2xl px-3 py-3 text-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-base font-bold" style={{ color: TEXT }}>{todayTrips}</p>
            <p className="text-[9px] mt-0.5" style={{ color: FAINT }}>Trips today</p>
          </div>
          <button onClick={() => navigate("notifications")} className="rounded-2xl px-3 py-3 text-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-base font-bold flex items-center justify-center gap-1" style={{ color: TEXT }}><Bell size={15} color={GOLD} /></p>
            <p className="text-[9px] mt-0.5" style={{ color: FAINT }}>Notifications</p>
          </button>
        </div>
      )}
      {checkpointsPanelOpen && (
        <div className="px-5 mb-3">
          <div className="rounded-xl overflow-hidden" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: `1px solid ${BORDER}` }}>
              <span className="flex items-center gap-2 text-xs font-semibold" style={{ color: TEXT }}>
                <Shield size={14} color={GOLD} />
                {checkpoints.length} checkpoint{checkpoints.length !== 1 ? "s" : ""} in {driverCity || "your area"}
                <span style={{ color: FAINT, fontWeight: 400 }}>
                  · {checkpoints.filter((c) => c.zone === "inside_city").length} inside city, {checkpoints.filter((c) => c.zone === "outside_city").length} outside
                </span>
              </span>
              <button onClick={() => setCheckpointsPanelOpen(false)} aria-label="Close"><X size={14} color={FAINT} /></button>
            </div>
            {checkpoints.length === 0 ? (
              <p className="text-[11px] text-center py-6 px-4" style={{ color: FAINT }}>No checkpoints reported right now.</p>
            ) : (
              [...checkpoints]
                .sort((a, b) => distanceMeters(driverLoc.lat, driverLoc.lng, Number(a.lat), Number(a.lng)) - distanceMeters(driverLoc.lat, driverLoc.lng, Number(b.lat), Number(b.lng)))
                .map((cp) => {
                  const distKm = (distanceMeters(driverLoc.lat, driverLoc.lng, Number(cp.lat), Number(cp.lng)) / 1000).toFixed(1);
                  const minsAgo = Math.max(0, Math.round((Date.now() - new Date(cp.created_at).getTime()) / 60000));
                  return (
                    <div key={cp.id} className="flex items-center justify-between gap-2 px-4 py-3" style={{ borderTop: `1px solid ${BORDER}` }}>
                      <button
                        onClick={() => {
                          setCheckpointsPanelOpen(false);
                          if (mapObjRef.current) mapObjRef.current.setCenter({ lat: Number(cp.lat), lng: Number(cp.lng) }, true);
                          if (mapObjRef.current) mapObjRef.current.setZoom(16, true);
                        }}
                        className="min-w-0 text-left"
                      >
                        <p className="text-xs font-semibold leading-snug">{cp.label || (cp.zone === "outside_city" ? "Outside city" : "Inside city")}</p>
                        <p className="text-[10px] mt-0.5" style={{ color: FAINT }}>{cp.zone === "outside_city" ? "Outside city" : "Inside city"} · {distKm} km away · reported {minsAgo}m ago{cp.confirmations > 1 ? ` · confirmed by ${cp.confirmations}` : ""}</p>
                      </button>
                      <button onClick={() => showAvoidRoute(cp)} className="shrink-0 rounded-full px-3 py-1.5 text-[10px] font-semibold" style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}>Route around</button>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      )}
      {checkpointBanner && (
        <div className="mx-5 mb-3 rounded-xl px-4 py-3 flex items-center gap-3" style={{ background: checkpointBanner.zone === "outside_city" ? "rgba(91,143,212,0.16)" : "rgba(217,166,83,0.16)", border: `1px solid ${checkpointBanner.zone === "outside_city" ? GREEN : GOLD}` }}>
          <Shield size={18} color={checkpointBanner.zone === "outside_city" ? GREEN : GOLD} />
          <div className="flex-1">
            <p className="text-xs font-semibold">{checkpointBanner.confirmed ? "Checkpoint confirmed" : checkpointBanner.nearby ? "Checkpoint nearby" : "New checkpoint reported"}</p>
            <p className="text-[10px]" style={{ color: FAINT }}>
              {checkpointBanner.zone === "outside_city" ? "Outside city" : "Inside city"}
              {checkpointBanner.label ? ` · ${checkpointBanner.label}` : ""}
              {checkpointBanner.reportedBy ? ` · reported by ${checkpointBanner.reportedBy}` : ""}
              {checkpointBanner.confirmed ? ` · confirmed by ${checkpointBanner.confirmations} drivers` : ""}
            </p>
          </div>
          <button onClick={() => setCheckpointBanner(null)} aria-label="Dismiss"><X size={14} color={FAINT} /></button>
        </div>
      )}
      {avoidRouteInfo && (
        <div className="mx-5 mb-3 rounded-xl px-4 py-3 flex items-center gap-3" style={{ background: "rgba(91,143,212,0.16)", border: `1px solid ${GREEN}` }}>
          <Route size={18} color={GREEN} />
          <div className="flex-1">
            <p className="text-xs font-semibold">{avoidRouteInfo.atLocation ? "You're already at this location" : avoidRouteInfo.error ? "Couldn't find an alternate route" : "Alternate route shown on map"}</p>
            {avoidRouteInfo.atLocation && (
              <p className="text-[10px]" style={{ color: FAINT }}>Route-around only applies once you're some distance away from the checkpoint.</p>
            )}
            {!avoidRouteInfo.error && !avoidRouteInfo.atLocation && (
              <p className="text-[10px]" style={{ color: FAINT }}>Avoids {avoidRouteInfo.label || "checkpoint"} · {avoidRouteInfo.distanceKm} km · ~{avoidRouteInfo.durationMin} min</p>
            )}
          </div>
          <button onClick={() => { setAvoidRouteInfo(null); if (avoidRouteLineRef.current && mapObjRef.current) { mapObjRef.current.removeObject(avoidRouteLineRef.current); avoidRouteLineRef.current = null; } }} aria-label="Dismiss"><X size={14} color={FAINT} /></button>
        </div>
      )}
      <div className="mx-5 rounded-2xl overflow-hidden relative" style={{ height: 220, background: CARD, border: `1px solid ${BORDER}` }}>
        <div ref={mapRef} className="w-full h-full" />
        {mapStatus === "loading" && <div className="absolute inset-0 flex items-center justify-center" style={{ background: CARD }}><Navigation size={20} color={GOLD} /></div>}
        {mapStatus === "error" && <div className="absolute inset-0 flex items-center justify-center px-6 text-center" style={{ background: CARD }}><p className="text-[11px]" style={{ color: FAINT }}>Map blocked in this preview — will work on sayyaradrive.com</p></div>}
        <button onClick={() => setShowCheckpoints((v) => !v)} className="absolute top-2 right-2 px-2.5 py-1.5 rounded-full text-[10px] font-semibold flex items-center gap-1" style={{ background: showCheckpoints ? "rgba(217,166,83,0.9)" : "rgba(7,14,31,0.75)", color: showCheckpoints ? BG : "#fff" }}>
          <Shield size={11} /> {showCheckpoints ? "Checkpoints on" : "Checkpoints off"}
        </button>
      </div>
      <p className="px-5 mt-3 text-[11px] flex items-center gap-1" style={{ color: FAINT }}><Navigation size={11} color={GREEN} /> {locLabel}</p>
      {locError && (
        <div className="px-5 mt-1">
          <p className="text-[11px]" style={{ color: "#C0755B" }}>{locError}</p>
          {locDenied ? (
            <p className="text-[10px] mt-1" style={{ color: FAINT }}>Look for the location icon in your browser's address bar to re-enable it, then reload the page.</p>
          ) : (
            <button onClick={() => detectLocation({ onSuccess: ({ lat, lng, label, city }) => { setDriverLoc({ lat, lng }); setLocLabel(label); if (city) setDriverCity(city); setLocError(""); }, onError: (msg, type) => { setLocError(msg); setLocDenied(type === "denied"); } })} className="text-[11px] mt-1 underline" style={{ color: GOLD }}>Retry</button>
          )}
        </div>
      )}
      {online && !request && tripState === "idle" && <p className="text-sm text-center mt-6" style={{ color: MUTE }}>You're online — waiting for requests…</p>}
      {currentDriver?.profile && !request && tripState === "idle" && (
        <div className="px-5 mt-6">
          <p className="text-[11px] font-semibold uppercase tracking-widest mb-3" style={{ color: FAINT }}>Quick actions</p>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => navigate("driver_trips")} className="rounded-2xl px-4 py-3.5 flex flex-col items-start gap-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <Wallet size={17} color={GOLD} />
              <span className="text-xs font-semibold text-left">{todayEarnings.toFixed(0)} SAR today</span>
            </button>
            <button onClick={() => navigate("driver_trips")} className="rounded-2xl px-4 py-3.5 flex flex-col items-start gap-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <Route size={17} color={GOLD} />
              <span className="text-xs font-semibold text-left">Trip history & earnings</span>
            </button>
            <button onClick={() => navigate("driver_trips")} className="rounded-2xl px-4 py-3.5 flex flex-col items-start gap-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <Star size={17} color={GOLD} />
              <span className="text-xs font-semibold text-left">Rating {rating ? `· ${rating}` : ""}</span>
            </button>
            <button onClick={() => navigate("driver_edit_profile")} className="rounded-2xl px-4 py-3.5 flex flex-col items-start gap-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <User size={17} color={GOLD} />
              <span className="text-xs font-semibold text-left">Edit profile</span>
            </button>
            <button onClick={() => navigate("driver_documents")} className="rounded-2xl px-4 py-3.5 flex flex-col items-start gap-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <Package size={17} color={GOLD} />
              <span className="text-xs font-semibold text-left">Documents</span>
            </button>
            <button onClick={() => navigate("notifications")} className="rounded-2xl px-4 py-3.5 flex flex-col items-start gap-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <Bell size={17} color={GOLD} />
              <span className="text-xs font-semibold text-left">Notifications</span>
            </button>
            <button onClick={() => navigate("friends")} className="rounded-2xl px-4 py-3.5 flex flex-col items-start gap-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <MessageCircle size={17} color={GOLD} />
              <span className="text-xs font-semibold text-left">Friends & family</span>
            </button>
            <button onClick={() => navigate("safety_center")} className="rounded-2xl px-4 py-3.5 flex flex-col items-start gap-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <Shield size={17} color={GOLD} />
              <span className="text-xs font-semibold text-left">Safety</span>
            </button>
          </div>
        </div>
      )}
      {!online && currentDriver?.profile && (
        <div className="px-5 mt-6">
          <p className="text-sm text-center" style={{ color: FAINT }}>Go online to start receiving ride requests.</p>
        </div>
      )}
      {!online && !currentDriver?.profile && (
        <div className="px-5 mt-6">
          <p className="text-sm text-center" style={{ color: FAINT }}>Go online to start receiving ride requests.</p>
          <button onClick={() => navigate("driver_login")} className="w-full mt-4 flex items-center justify-between rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${GOLD}` }}>
            <span className="flex items-center gap-2 text-sm font-semibold"><User size={15} color={GOLD} /> Already have an account? Log in / Sign up</span>
            <ChevronRight size={14} color={GOLD} />
          </button>
          <button onClick={() => navigate("register_driver")} className="w-full mt-2 flex items-center justify-between rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <span className="flex items-center gap-2 text-sm font-semibold"><Car size={15} color={GOLD} /> New driver? Submit an application first</span>
            <ChevronRight size={14} color={GOLD} />
          </button>
          <p className="text-[10px] mt-2 text-center" style={{ color: FAINT }}>New drivers: submit an application for review. Once approved, use "Log in / Sign up" to create your account.</p>
        </div>
      )}
      {request && tripState === "idle" && (
        <div className="px-5 mt-4">
          <div className="rounded-2xl p-4" style={{ background: CARD, border: `1px solid ${GOLD}` }}>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-semibold">New ride request</p>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold" style={{ background: "rgba(217,166,83,0.15)", color: GOLD }}>{request.ride_type}</span>
                <span className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold" style={{ background: offerSecondsLeft <= 5 ? "rgba(192,117,91,0.2)" : "rgba(91,143,212,0.15)", color: offerSecondsLeft <= 5 ? "#C0755B" : GREEN }}>{offerSecondsLeft}</span>
              </div>
            </div>
            <p className="text-xs" style={{ color: MUTE }}>{request.pickup_label} → {request.dropoff_label}</p>
            <div className="flex items-center gap-3 mt-1">
              {request._distance !== undefined && isFinite(request._distance) && (
                <p className="text-[11px] flex items-center gap-1" style={{ color: GOLD }}><Route size={11} /> {request._distance.toFixed(1)} km to pickup</p>
              )}
              {request.fare_estimate && (
                <p className="text-[11px] flex items-center gap-1" style={{ color: GREEN }}><Wallet size={11} /> ~{request.fare_estimate} SAR</p>
              )}
            </div>
            {request.scheduled_date && <p className="text-[11px] mt-1" style={{ color: FAINT }}>{request.scheduled_date} {request.scheduled_time}</p>}
            <div className="w-full h-1 rounded-full mt-3 overflow-hidden" style={{ background: BORDER }}>
              <div className="h-full transition-all" style={{ width: `${(offerSecondsLeft / 15) * 100}%`, background: offerSecondsLeft <= 5 ? "#C0755B" : GOLD }} />
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={declineRequest} className="flex-1 rounded-full py-2.5 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Decline</button>
              <button onClick={acceptRequest} className="flex-1 rounded-full py-2.5 text-sm font-semibold" style={{ background: GOLD, color: BG }}>Accept</button>
            </div>
          </div>
        </div>
      )}
      {tripState === "accepted" && (
        <div className="px-5 mt-4">
          <div className="rounded-2xl p-4" style={{ background: CARD, border: `1px solid ${GREEN}` }}>
            <p className="text-sm font-semibold mb-3">Trip accepted — heading to pickup</p>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${request?.pickup_lat},${request?.pickup_lng}&travelmode=driving`}
              target="_blank" rel="noopener noreferrer"
              className="w-full mb-2 flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold"
              style={{ background: GOLD, color: BG }}
            >
              <Navigation size={15} /> Navigate to pickup
            </a>
            <button onClick={() => setDriverChatOpen(true)} className="w-full mb-2 flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold" style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}><MessageCircle size={15} /> Chat with passenger</button>
            <button onClick={markArrived} className="w-full rounded-full py-2.5 text-sm font-semibold" style={{ background: GREEN, color: BG }}>I've arrived at pickup</button>
          </div>
        </div>
      )}
      {tripState === "arrived" && (
        <div className="px-5 mt-4">
          <div className="rounded-2xl p-4" style={{ background: CARD, border: `1px solid ${GOLD}` }}>
            <p className="text-sm font-semibold mb-3">Waiting for passenger</p>
            <button onClick={() => setDriverChatOpen(true)} className="w-full mb-2 flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold" style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}><MessageCircle size={15} /> Chat with passenger</button>
            <button onClick={startTrip} className="w-full rounded-full py-2.5 text-sm font-semibold" style={{ background: GOLD, color: BG }}>Start trip</button>
          </div>
        </div>
      )}
      {tripState === "in_progress" && (
        <div className="px-5 mt-4">
          <div className="rounded-2xl p-4" style={{ background: CARD, border: `1px solid ${GREEN}` }}>
            <p className="text-sm font-semibold mb-3">Trip in progress</p>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(request?.dropoff_label || "")}&travelmode=driving`}
              target="_blank" rel="noopener noreferrer"
              className="w-full mb-2 flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold"
              style={{ background: GOLD, color: BG }}
            >
              <Navigation size={15} /> Navigate to drop-off
            </a>
            <button onClick={() => setDriverChatOpen(true)} className="w-full mb-2 flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold" style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}><MessageCircle size={15} /> Chat with passenger</button>
            <button onClick={completeTrip} className="w-full rounded-full py-2.5 text-sm font-semibold" style={{ background: GREEN, color: BG }}>Complete trip</button>
          </div>
        </div>
      )}
      {tripState === "completed" && request && (
        <div className="px-5 mt-4">
          <div className="rounded-2xl p-4 mb-3 text-center" style={{ background: "rgba(91,143,212,0.1)", border: `1px solid rgba(91,143,212,0.3)` }}>
            <CheckCircle2 size={28} color={GREEN} />
            <p className="text-sm font-semibold mt-2">Trip completed</p>
          </div>
          <RatingPrompt ratingType="passenger" targetId={null} targetLabel="the passenger" bookingRef={request.booking_ref} prompt="How was your passenger?" reviewerName={currentDriver?.profile?.full_name} />
          <button onClick={() => { setTripState("idle"); setRequest(null); }} className="w-full mt-3 rounded-full py-2.5 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Done</button>
        </div>
      )}
      {driverChatOpen && request && (
        <RideChat
          bookingRef={request.booking_ref}
          contextLabel={`${request.ride_type} ride — ${request.pickup_label}`}
          onClose={() => setDriverChatOpen(false)}
          senderRole="driver"
          senderName={currentDriver?.profile?.full_name || "Driver"}
        />
      )}
    </div>
  );
}

/* ---------- PARTNER / PROVIDER REGISTRATION ---------- */
const REGISTER_CONFIGS = {
  driver: {
    title: "Driver registration",
    icon: Car,
    intro: "Register your interest as a driver. Ride booking coming soon.",
    detailFields: [
      { key: "vehicleModel", label: "Vehicle model", placeholder: "e.g. Toyota Camry 2021" },
      { key: "plateNumber", label: "Plate number", placeholder: "e.g. RUH 4021" },
      { key: "vehicleYear", label: "Vehicle year", placeholder: "e.g. 2021" },
    ],
    documents: ["National ID / Iqama", "Driving license", "Vehicle registration (Istimara)"],
  },
  rental_owner: {
    title: "List your car",
    icon: Key,
    intro: "List your car and let renters contact you directly.",
    detailFields: [
      { key: "vehicleModel", label: "Car model", placeholder: "e.g. Hyundai Elantra 2022" },
      { key: "plateNumber", label: "Plate number", placeholder: "e.g. JED 1122" },
      { key: "dailyRate", label: "Daily rate (SAR)", placeholder: "e.g. 120" },
      { key: "weeklyRate", label: "Weekly rate (SAR) — optional", placeholder: "e.g. 750", optional: true },
      { key: "monthlyRate", label: "Monthly rate (SAR) — optional", placeholder: "e.g. 2600", optional: true },
    ],
    documents: ["National ID / Iqama", "Vehicle registration (Istimara)", "Insurance document"],
  },
  seller: {
    title: "Become a seller",
    icon: ShoppingBag,
    intro: "Open your own store on the SayyaraDrive marketplace.",
    detailFields: [
      { key: "storeName", label: "Store / seller name", placeholder: "e.g. Riyadh Auto Parts" },
      { key: "category", label: "Main category", placeholder: "e.g. Spare parts, Electronics" },
    ],
    documents: ["National ID / Iqama", "Commercial registration (optional for individuals)"],
  },
  food_partner: {
    title: "Restaurant partner",
    icon: UtensilsCrossed,
    intro: "Bring your restaurant onto SayyaraDrive and reach more customers.",
    detailFields: [
      { key: "restaurantName", label: "Restaurant name", placeholder: "Restaurant name" },
      { key: "cuisine", label: "Cuisine type", placeholder: "e.g. Arabic, Fast food" },
    ],
    documents: ["Commercial registration", "Municipality license", "National ID / Iqama of owner"],
  },
  logistics_partner: {
    title: "Delivery partner",
    icon: Truck,
    intro: "Deliver parcels across your city and get paid per delivery.",
    detailFields: [
      { key: "vehicleType", label: "Vehicle type", placeholder: "e.g. Motorbike, Car, Van" },
    ],
    documents: ["National ID / Iqama", "Driving license (if applicable)"],
  },
  logistics_company: {
    title: "Cargo company registration",
    icon: Truck,
    intro: "Register your logistics/cargo company. This publishes your company in the Cargo Delivery directory right away, pending verification.",
    detailFields: [
      { key: "companyName", label: "Company name", placeholder: "e.g. Al Amal Logistics Co." },
      { key: "serviceArea", label: "Service area", placeholder: "e.g. Riyadh & nearby cities" },
      { key: "fleetSize", label: "Number of vehicles", placeholder: "e.g. 8" },
    ],
    documents: ["Commercial registration", "National ID / Iqama of owner"],
  },
  fleet_owner: {
    title: "Transport company registration",
    icon: Users,
    intro: "Register your company's fleet. This creates your company listing pending verification. To log in and manage vehicles/drivers, also create a login via Company Sign Up using the same details.",
    detailFields: [
      { key: "companyName", label: "Company name", placeholder: "e.g. Al Rasheed Transport Co." },
      { key: "fleetSize", label: "Number of vehicles", placeholder: "e.g. 12" },
    ],
    documents: ["Commercial registration", "National ID / Iqama of owner"],
  },
  agent: {
    title: "Become an agent",
    icon: Users2,
    intro: "Bring restaurants and companies onto SayyaraDrive and grow your own network. SayyaraDrive doesn't charge commission and doesn't pay agents — any arrangement you make with a restaurant or company (like a referral fee) is between you and them, agreed independently.",
    detailFields: [],
    documents: [],
  },
};

function PartnerRegister({ goBack, type }) { const country=useCountry();
  const cfg = REGISTER_CONFIGS[type];
  const Icon = cfg.icon;
  const [step, setStep] = useState(1); // 1 personal, 2 details, 3 documents, 4 confirmed
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const myCity=useMyCity(); const [city, setCity] = useState(countryCities(getSelectedCountry())[0]); useEffect(()=>{const cities=countryCities(country); if(myCity&&cities.includes(myCity)){setCity(myCity);setDistrict(districtsFor(country,myCity)[0]);} else if(!cities.includes(city)){setCity(cities[0]);setDistrict(districtsFor(country,cities[0])[0]);}},[myCity,country]);
  const [district, setDistrict] = useState(districtsFor(getSelectedCountry(),countryCities(getSelectedCountry())[0])[0]);
  const [details, setDetails] = useState({});
  const [checkedDocs, setCheckedDocs] = useState({});
  const [referralCode, setReferralCode] = useState("");
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [galleryFiles, setGalleryFiles] = useState([]); // { file, previewUrl }
  const logoInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const MAX_GALLERY = 20;
  const showsCompanyPhotos = type === "logistics_company" || type === "fleet_owner" || type === "food_partner";
  const showsCarPhotos = type === "rental_owner";
  const showsReferralCode = type === "food_partner" || type === "fleet_owner" || type === "logistics_company";
  const showsLocation = type === "food_partner";
  const [coords, setCoords] = useState(cityCoords(countryCities(getSelectedCountry())[0]));
  const [address, setAddress] = useState("");
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState("");

  async function reverseGeocodeCoords(lat, lng) {
    try {
      const res = await hereFetch(`https://revgeocode.search.hereapi.com/v1/revgeocode?at=${lat},${lng}&lang=en-US`);
      const data = await res.json();
      return data?.items?.[0]?.address?.label || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    } catch (e) { return `${lat.toFixed(4)}, ${lng.toFixed(4)}`; }
  }

  async function onPinMove(newCoords) {
    setCoords(newCoords);
    const label = await reverseGeocodeCoords(newCoords.lat, newCoords.lng);
    setAddress(label);
  }

  function useMyLocationForPartner() {
    detectLocation({
      onStart: () => { setLocating(true); setLocError(""); },
      onSuccess: ({ label, lat, lng }) => { setAddress(label); setCoords({ lat, lng }); setLocating(false); },
      onError: (msg) => { setLocating(false); setLocError(msg); },
    });
  }

  function handleLogoSelected(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    e.target.value = "";
  }
  function handleGallerySelected(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const room = MAX_GALLERY - galleryFiles.length;
    const toAdd = files.slice(0, room).map((file) => ({ file, previewUrl: URL.createObjectURL(file) }));
    setGalleryFiles((prev) => [...prev, ...toAdd]);
    e.target.value = "";
  }
  function removeGalleryPhoto(idx) {
    setGalleryFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  const step1Valid = name.trim() && phone.trim();
  const needsRealAuth = type === "food_partner" || type === "logistics_company" || type === "rental_owner" || type === "agent";
  const step2Valid = cfg.detailFields.filter((f) => !f.optional).every((f) => (details[f.key] || "").trim())
    && (!needsRealAuth || (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && password.length >= 6));
  const step3Valid = cfg.documents.every((d) => checkedDocs[d]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  function toggleDoc(d) {
    setCheckedDocs((c) => ({ ...c, [d]: !c[d] }));
  }

  // Looks up an agent by referral code so their id + commission rate can be
  // attached to the new restaurant/company/logistics company being created.
  // Silently ignored if the code is blank or doesn't match — referral is optional.
  async function resolveAgentFromCode() {
    const code = referralCode.trim();
    if (!code) return { agent_id: null, agent_commission_rate: null };
    const { data: agent } = await supabase.from("agents").select("id, default_commission_rate").eq("referral_code", code.toUpperCase()).maybeSingle();
    if (!agent) return { agent_id: null, agent_commission_rate: null };
    return { agent_id: agent.id, agent_commission_rate: agent.default_commission_rate };
  }

  async function submitApplication() {
    setSubmitting(true);
    setSubmitError("");
    try {
      const detailsText = cfg.detailFields.map((f) => `${f.label}: ${details[f.key]}`).join(" · ");
      // Kept for your records — every application still logs here regardless of type.
      const { error: appError } = await supabase.from("partner_applications").insert({
        type,
        full_name: name,
        phone,
        email: email || null,
        city: `${city}, ${countryName(country)}`,
        district,
        details: detailsText,
        status: "pending",
      });
      if (appError) throw appError;

      // Rentals, marketplace items, restaurants, and fleet companies publish live
      // immediately — no manual review needed to appear in lists. Driver and
      // logistics applications still need a real account (handled separately via
      // Login/Signup) so those stay as review-only applications above. Fleet
      // companies get a pending listing now, but still need Company Sign Up to
      // get a real login for the dashboard.
      if (type === "rental_owner") {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new Error("Please enter a valid email — this is how you'll log in to manage your car listing.");
        if (password.length < 6) throw new Error("Password must be at least 6 characters.");
        let authUserId = null;
        const { data: { user: existingUser } } = await supabase.auth.getUser();
        if (existingUser) {
          authUserId = existingUser.id;
        } else {
          authUserId = await signUpOrLinkExisting(email.trim(), password, { role: "car_owner" });
          await supabase.rpc("claim_legacy_listings_bulk", { p_table: "rental_listings", p_phone_column: "owner_phone", p_phone: phone.trim() });
        }
        const galleryUrls = [];
        for (const g of galleryFiles) {
          const ext = g.file.name.split(".").pop() || "jpg";
          const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
          const { error: galErr } = await supabase.storage.from("company-photos").upload(fileName, g.file);
          if (galErr) continue;
          const { data: pub } = supabase.storage.from("company-photos").getPublicUrl(fileName);
          galleryUrls.push(pub.publicUrl);
        }
        const { error: listingError } = await supabase.from("rental_listings").insert({
          owner_name: name.trim(),
          owner_phone: phone.trim(),
          auth_user_id: authUserId,
          provider: `Private owner — ${name.trim()}`,
          model: details.vehicleModel || "Car for rent",
          price_per_day: parseFloat(details.dailyRate) || null,
          weekly_price: parseFloat(details.weeklyRate) || null,
          monthly_price: parseFloat(details.monthlyRate) || null,
          city,
          image_url: galleryUrls[0] || null,
          gallery_urls: galleryUrls,
          status: "active",
        });
        if (listingError) throw listingError;
      } else if (type === "seller") {
        const { error: listingError } = await supabase.from("marketplace_listings").insert({
          title: details.storeName || "New listing",
          category: details.category || "Other",
          location: `${city}, ${countryName(country)}`,
          seller_name: name,
          seller_phone: phone,
          status: "active",
        });
        if (listingError) throw listingError;
      } else if (type === "food_partner") {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new Error("Please enter a valid email — this is how you'll log in to manage your restaurant.");
        if (password.length < 6) throw new Error("Password must be at least 6 characters.");
        const authUserId = await signUpOrLinkExisting(email.trim(), password, { role: "restaurant_owner" });
        const { data: claimedId } = await supabase.rpc("claim_legacy_business", { p_table: "restaurants", p_phone_column: "owner_phone", p_phone: phone.trim() });
        const { agent_id, agent_commission_rate } = await resolveAgentFromCode();

        let logoUrl = null;
        if (logoFile) {
          const ext = logoFile.name.split(".").pop() || "jpg";
          const fileName = `${Date.now()}-logo-${Math.random().toString(36).slice(2, 8)}.${ext}`;
          const { error: logoErr } = await supabase.storage.from("company-logos").upload(fileName, logoFile);
          if (!logoErr) {
            const { data: pub } = supabase.storage.from("company-logos").getPublicUrl(fileName);
            logoUrl = pub.publicUrl;
          }
        }
        const galleryUrls = [];
        for (const g of galleryFiles) {
          const ext = g.file.name.split(".").pop() || "jpg";
          const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
          const { error: galErr } = await supabase.storage.from("company-photos").upload(fileName, g.file);
          if (galErr) continue;
          const { data: pub } = supabase.storage.from("company-photos").getPublicUrl(fileName);
          galleryUrls.push(pub.publicUrl);
        }
        if (claimedId) {
          const { error: updErr } = await supabase.from("restaurants").update({
            name: details.restaurantName || name, cuisine: details.cuisine || "Restaurant", city,
            logo_url: logoUrl, gallery_urls: galleryUrls, email: email.trim(), status: "active",
            lat: coords.lat, lng: coords.lng, address: address || null,
            ...(agent_id ? { agent_id, agent_commission_rate } : {}),
          }).eq("id", claimedId);
          if (updErr) throw updErr;
        } else {
          const { error: listingError } = await supabase.from("restaurants").insert({
            name: details.restaurantName || name,
            cuisine: details.cuisine || "Restaurant",
            city,
            logo_url: logoUrl,
            gallery_urls: galleryUrls,
            owner_phone: phone.trim(),
            auth_user_id: authUserId,
            email: email.trim(),
            status: "active",
            lat: coords.lat,
            lng: coords.lng,
            address: address || null,
            agent_id,
            agent_commission_rate,
          });
          if (listingError) throw listingError;
        }
      } else if (type === "fleet_owner") {
        const { agent_id, agent_commission_rate } = await resolveAgentFromCode();
        let logoUrl = null;
        if (logoFile) {
          const ext = logoFile.name.split(".").pop() || "jpg";
          const fileName = `${Date.now()}-logo-${Math.random().toString(36).slice(2, 8)}.${ext}`;
          const { error: logoErr } = await supabase.storage.from("company-logos").upload(fileName, logoFile);
          if (!logoErr) {
            const { data: pub } = supabase.storage.from("company-logos").getPublicUrl(fileName);
            logoUrl = pub.publicUrl;
          }
        }
        const photoUrls = [];
        for (const g of galleryFiles) {
          const ext = g.file.name.split(".").pop() || "jpg";
          const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
          const { error: galErr } = await supabase.storage.from("company-photos").upload(fileName, g.file);
          if (galErr) continue;
          const { data: pub } = supabase.storage.from("company-photos").getPublicUrl(fileName);
          photoUrls.push(pub.publicUrl);
        }
        const { error: companyError } = await supabase.from("companies").insert({
          name: details.companyName || name,
          city: `${city}, ${countryName(country)}`,
          contact_name: name,
          mobile_number: phone,
          email: email || null,
          fleet_size: parseInt(details.fleetSize, 10) || 0,
          logo_url: logoUrl,
          photo_urls: photoUrls,
          status: "active",
          verified: true,
          agent_id,
          agent_commission_rate,
        });
        if (companyError) throw companyError;
      } else if (type === "logistics_company") {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new Error("Please enter a valid email — this is how you'll log in to manage your cargo company.");
        if (password.length < 6) throw new Error("Password must be at least 6 characters.");
        const authUserId = await signUpOrLinkExisting(email.trim(), password, { role: "logistics_company_owner" });
        const { data: claimedId } = await supabase.rpc("claim_legacy_business", { p_table: "logistics_companies", p_phone_column: "owner_phone", p_phone: phone.trim() });
        const { agent_id: logisticsAgentId, agent_commission_rate: logisticsAgentRate } = await resolveAgentFromCode();

        let logoUrl = null;
        if (logoFile) {
          const ext = logoFile.name.split(".").pop() || "jpg";
          const fileName = `${Date.now()}-logo-${Math.random().toString(36).slice(2, 8)}.${ext}`;
          const { error: logoErr } = await supabase.storage.from("company-logos").upload(fileName, logoFile);
          if (!logoErr) {
            const { data: pub } = supabase.storage.from("company-logos").getPublicUrl(fileName);
            logoUrl = pub.publicUrl;
          }
        }
        const galleryUrls = [];
        for (const g of galleryFiles) {
          const ext = g.file.name.split(".").pop() || "jpg";
          const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
          const { error: galErr } = await supabase.storage.from("company-photos").upload(fileName, g.file);
          if (galErr) continue;
          const { data: pub } = supabase.storage.from("company-photos").getPublicUrl(fileName);
          galleryUrls.push(pub.publicUrl);
        }
        if (claimedId) {
          const { error: updErr } = await supabase.from("logistics_companies").update({
            company_name: details.companyName || name, owner_name: name, city,
            service_area: details.serviceArea || city, fleet_size: parseInt(details.fleetSize, 10) || 0,
            logo_url: logoUrl, gallery_urls: galleryUrls, email: email.trim(), status: "active",
            ...(logisticsAgentId ? { agent_id: logisticsAgentId, agent_commission_rate: logisticsAgentRate } : {}),
          }).eq("id", claimedId);
          if (updErr) throw updErr;
        } else {
          const { error: logisticsCoError } = await supabase.from("logistics_companies").insert({
            company_name: details.companyName || name,
            owner_name: name,
            owner_phone: phone.trim(),
            auth_user_id: authUserId,
            email: email.trim(),
            city,
            service_area: details.serviceArea || city,
            fleet_size: parseInt(details.fleetSize, 10) || 0,
            logo_url: logoUrl,
            gallery_urls: galleryUrls,
            status: "active",
            verified: false,
            agent_id: logisticsAgentId,
            agent_commission_rate: logisticsAgentRate,
          });
          if (logisticsCoError) throw logisticsCoError;
        }
      } else if (type === "agent") {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new Error("Please enter a valid email — this is how you'll log in to your agent dashboard.");
        if (password.length < 6) throw new Error("Password must be at least 6 characters.");
        const authUserId = await signUpOrLinkExisting(email.trim(), password, { role: "agent" });
        const namePart = (name.trim().split(/\s+/)[0] || "AGENT").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6) || "AGENT";
        const code = `SAY-${namePart}${Math.floor(10000 + Math.random() * 90000)}`;
        const { error: agentError } = await supabase.from("agents").insert({
          full_name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          city,
          referral_code: code,
          auth_user_id: authUserId,
        });
        if (agentError) throw agentError;
      }

      await supabase.from("notifications").insert({
        recipient_type: "admin",
        title: type === "agent" ? "New agent joined" : ["rental_owner", "seller", "food_partner", "fleet_owner", "logistics_company"].includes(type) ? "New listing published" : "New application received",
        body: type === "agent" ? `${name} joined as an agent and can now refer restaurants and companies.` : `${name} ${["rental_owner", "seller", "food_partner", "fleet_owner", "logistics_company"].includes(type) ? "published a listing as a" : "applied as a"} ${type.replace(/_/g, " ")}`,
      });
      setStep(4);
    } catch (e) {
      setSubmitError("Something went wrong submitting your application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const STEPS = ["Personal", "Details", "Documents"];

  return (
    <div style={{ color: TEXT }}>
      <Header title={cfg.title} onBack={goBack} />

      {step <= 3 && (
        <>
          <div className="px-5 mb-5 flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: "rgba(217,166,83,0.14)" }}>
              <Icon size={20} color={GOLD} />
            </div>
            <p className="text-xs" style={{ color: MUTE }}>{cfg.intro}</p>
          </div>

          <div className="px-5 mb-6 flex items-center gap-2">
            {STEPS.map((s, i) => (
              <div key={s} className="flex-1 flex items-center gap-2">
                <div
                  className="w-full h-1.5 rounded-full"
                  style={{ background: i + 1 <= step ? GOLD : BORDER }}
                />
              </div>
            ))}
          </div>
        </>
      )}

      {step === 1 && (
        <div className="px-5">
          <p className="text-xs font-semibold mb-2" style={{ color: GREEN }}>PERSONAL INFORMATION</p>
          <div className="flex flex-col gap-3 mb-6">
            <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <User size={14} color={GOLD} />
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
            </div>
            <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <Phone size={14} color={GOLD} />
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number (WhatsApp)" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
            </div>
            <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <Mail size={14} color={GOLD} />
              <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email (optional)" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
            </div>
            <div className="rounded-xl px-4 py-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <div className="flex items-center gap-3 py-2.5" style={{ borderBottom: `1px solid ${BORDER}` }}>
                <MapPin size={14} color={GREEN} />
                <select value={city} onChange={(e) => { setCity(e.target.value); setDistrict(districtsFor(country,e.target.value)[0]); setCoords(cityCoords(e.target.value)); }} className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }}>
                  {countryCities(country).map((c) => <option key={c} style={{ background: CARD }}>{c}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-3 py-2.5">
                <MapPin size={14} color={GOLD} />
                <select value={district} onChange={(e) => setDistrict(e.target.value)} className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }}>
                  {districtsFor(country,city).map((d) => <option key={d} style={{ background: CARD }}>{d}</option>)}
                </select>
              </div>
            </div>
          </div>
          <button onClick={() => step1Valid && setStep(2)} disabled={!step1Valid} className="w-full rounded-full py-3 text-sm font-semibold flex items-center justify-center gap-2" style={{ background: step1Valid ? GOLD : BORDER, color: step1Valid ? BG : "#5C736D" }}>
            Continue <ChevronRight size={16} />
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="px-5">
          <p className="text-xs font-semibold mb-2" style={{ color: GREEN }}>
            {type === "seller" || type === "food_partner" || type === "fleet_owner" ? "BUSINESS DETAILS" : "VEHICLE DETAILS"}
          </p>
          <div className="flex flex-col gap-3 mb-6">
            {cfg.detailFields.map((f) => (
              <div key={f.key} className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <ChevronRight size={14} color={GOLD} />
                <input
                  value={details[f.key] || ""}
                  onChange={(e) => setDetails((d) => ({ ...d, [f.key]: e.target.value }))}
                  placeholder={f.label ? `${f.label.replace("SAR", countryCurrency(country))} (${f.placeholder})` : f.placeholder}
                  className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }}
                />
              </div>
            ))}
          </div>

          {showsLocation && (
            <div className="mb-6">
              <p className="text-xs font-semibold mb-2" style={{ color: GREEN }}>EXACT LOCATION</p>
              {address && <p className="text-[11px] mb-2 flex items-center gap-1.5" style={{ color: MUTE }}><MapPin size={12} color={GOLD} /> {address}</p>}
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px]" style={{ color: FAINT }}>Drag the pin to your exact location</p>
                <button onClick={useMyLocationForPartner} disabled={locating} className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: GOLD }}>
                  <Navigation size={12} /> {locating ? "Detecting…" : "Use my current location"}
                </button>
              </div>
              {locError && <p className="text-[11px] mb-2" style={{ color: "#C0755B" }}>{locError}</p>}
              <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${BORDER}` }}>
                <PinMapPicker coords={coords} onMove={onPinMove} height={170} />
              </div>
            </div>
          )}

          {showsReferralCode && (
            <div className="mb-6">
              <p className="text-xs font-semibold mb-2" style={{ color: GREEN }}>REFERRAL (OPTIONAL)</p>
              <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <Users2 size={14} color={GOLD} />
                <input
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value)}
                  placeholder="Agent referral code, if someone signed you up"
                  className="bg-transparent outline-none text-sm w-full uppercase"
                  style={{ color: TEXT }}
                />
              </div>
            </div>
          )}

          {(type === "food_partner" || type === "logistics_company" || type === "rental_owner" || type === "agent") && (
            <>
              <p className="text-xs font-semibold mb-2" style={{ color: GREEN }}>YOUR LOGIN</p>
              <div className="flex flex-col gap-3 mb-6">
                <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${GOLD}` }}>
                  <Mail size={14} color={GOLD} />
                  <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email — used to log in" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
                </div>
                <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${GOLD}` }}>
                  <Key size={14} color={GOLD} />
                  <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 6 characters)" type="password" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
                </div>
                <p className="text-[10px] -mt-2" style={{ color: FAINT }}>This becomes your real login — only you, signed in, can ever edit or manage this listing.</p>
              </div>
            </>
          )}

          {showsCompanyPhotos && (
            <>
              <p className="text-xs font-semibold mb-2" style={{ color: GREEN }}>COMPANY LOGO</p>
              <div className="flex items-center gap-3 mb-6">
                <button onClick={() => logoInputRef.current?.click()} className="w-16 h-16 rounded-2xl overflow-hidden flex items-center justify-center shrink-0" style={{ background: CARD, border: `1px dashed ${BORDER}` }}>
                  {logoPreview ? <img loading="lazy" decoding="async" src={logoPreview} alt="Logo" className="w-full h-full object-cover" /> : <ImageIcon size={18} color={FAINT} />}
                </button>
                <div>
                  <button onClick={() => logoInputRef.current?.click()} className="text-xs font-semibold" style={{ color: GOLD }}>{logoPreview ? "Change logo" : "Upload logo"}</button>
                  <p className="text-[10px] mt-0.5" style={{ color: FAINT }}>Square image works best</p>
                </div>
                <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoSelected} />
              </div>

              <p className="text-xs font-semibold mb-2" style={{ color: GREEN }}>COMPANY PHOTOS ({galleryFiles.length}/{MAX_GALLERY})</p>
              <p className="text-[10px] mb-2.5" style={{ color: FAINT }}>Vehicles, warehouse, team — add as many as you like.</p>
              <div className="grid grid-cols-3 gap-2 mb-6">
                {galleryFiles.map((g, i) => (
                  <div key={i} className="relative aspect-square rounded-xl overflow-hidden" style={{ border: `1px solid ${BORDER}` }}>
                    <img loading="lazy" decoding="async" src={g.previewUrl} alt="" className="w-full h-full object-cover" />
                    <button onClick={() => removeGalleryPhoto(i)} className="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center" style={{ background: "rgba(7,14,31,0.75)" }}>
                      <X size={11} color="#fff" />
                    </button>
                  </div>
                ))}
                {galleryFiles.length < MAX_GALLERY && (
                  <button onClick={() => galleryInputRef.current?.click()} className="aspect-square rounded-xl flex flex-col items-center justify-center gap-1" style={{ background: CARD, border: `1px dashed ${BORDER}` }}>
                    <Plus size={16} color={FAINT} />
                    <span className="text-[9px]" style={{ color: FAINT }}>Add photos</span>
                  </button>
                )}
              </div>
              <input ref={galleryInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleGallerySelected} />
            </>
          )}

          {showsCarPhotos && (
            <>
              <p className="text-xs font-semibold mb-2" style={{ color: GREEN }}>CAR PHOTOS ({galleryFiles.length}/{MAX_GALLERY})</p>
              <p className="text-[10px] mb-2.5" style={{ color: FAINT }}>Exterior, interior, mileage — the more photos, the more trust.</p>
              <div className="grid grid-cols-3 gap-2 mb-6">
                {galleryFiles.map((g, i) => (
                  <div key={i} className="relative aspect-square rounded-xl overflow-hidden" style={{ border: `1px solid ${BORDER}` }}>
                    <img loading="lazy" decoding="async" src={g.previewUrl} alt="" className="w-full h-full object-cover" />
                    <button onClick={() => removeGalleryPhoto(i)} className="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center" style={{ background: "rgba(7,14,31,0.75)" }}>
                      <X size={11} color="#fff" />
                    </button>
                    {i === 0 && <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-full text-[8px] font-semibold" style={{ background: GOLD, color: BG }}>Cover</span>}
                  </div>
                ))}
                {galleryFiles.length < MAX_GALLERY && (
                  <button onClick={() => galleryInputRef.current?.click()} className="aspect-square rounded-xl flex flex-col items-center justify-center gap-1" style={{ background: CARD, border: `1px dashed ${BORDER}` }}>
                    <Plus size={16} color={FAINT} />
                    <span className="text-[9px]" style={{ color: FAINT }}>Add photos</span>
                  </button>
                )}
              </div>
              <input ref={galleryInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleGallerySelected} />
            </>
          )}

          <div className="flex gap-2">
            <button onClick={() => setStep(1)} className="flex-1 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Back</button>
            <button onClick={() => step2Valid && setStep(3)} disabled={!step2Valid} className="flex-1 rounded-full py-3 text-sm font-semibold flex items-center justify-center gap-2" style={{ background: step2Valid ? GOLD : BORDER, color: step2Valid ? BG : "#5C736D" }}>
              Continue <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="px-5">
          <p className="text-xs font-semibold mb-2" style={{ color: GREEN }}>REQUIRED DOCUMENTS</p>
          <p className="text-[11px] mb-4" style={{ color: FAINT }}>Confirm you have these ready — you'll upload them after submitting, or send via WhatsApp.</p>
          <div className="flex flex-col gap-2 mb-6">
            {cfg.documents.map((d) => (
              <button key={d} onClick={() => toggleDoc(d)} className="w-full flex items-center gap-3 rounded-xl px-4 py-3 text-left" style={{ background: CARD, border: checkedDocs[d] ? `1px solid ${GOLD}` : `1px solid ${BORDER}` }}>
                <div className="w-5 h-5 rounded-md flex items-center justify-center shrink-0" style={{ background: checkedDocs[d] ? GOLD : "transparent", border: `1px solid ${checkedDocs[d] ? GOLD : BORDER}` }}>
                  {checkedDocs[d] && <Check size={13} color={BG} />}
                </div>
                <span className="text-sm">{d}</span>
              </button>
            ))}
          </div>
          {submitError && <p className="text-[12px] mb-2" style={{ color: "#C0755B" }}>{submitError}</p>}
          <div className="flex gap-2">
            <button onClick={() => setStep(2)} className="flex-1 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Back</button>
            <button onClick={submitApplication} disabled={!step3Valid || submitting} className="flex-1 rounded-full py-3 text-sm font-semibold flex items-center justify-center gap-2" style={{ background: step3Valid ? GOLD : BORDER, color: step3Valid ? BG : "#5C736D" }}>
              {submitting ? "Submitting…" : "Submit application"}
            </button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="px-5 mt-8 flex flex-col items-center text-center">
          <CheckCircle2 size={44} color={GREEN} />
          <h2 className="mt-4 text-lg font-semibold">Application submitted</h2>
          <p className="mt-1 text-sm" style={{ color: MUTE }}>
            Our team will review your application and contact you on WhatsApp within 2-3 business days.
          </p>
          <div className="mt-6 w-full rounded-2xl px-4 py-4 text-left" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <div className="flex justify-between text-sm py-1"><span style={{ color: FAINT }}>Applicant</span><span>{name}</span></div>
            <div className="flex justify-between text-sm py-1"><span style={{ color: FAINT }}>Phone</span><span>{phone}</span></div>
            <div className="flex justify-between text-sm py-1"><span style={{ color: FAINT }}>Location</span><span>{district}, {city}</span></div>
          </div>
          <button onClick={goBack} className="w-full mt-6 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Done</button>
        </div>
      )}

      <div className="h-10" />
    </div>
  );
}

/* ---------- CAR RENTAL ---------- */

/* ---------- FLEET COMPANIES DIRECTORY ---------- */
function FleetCompaniesList({ navigate }) { const country=useCountry();
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openCompany, setOpenCompany] = useState(null);
  const [query, setQuery] = useState("");
  useEffect(()=>{ setOpenCompany(null); },[country]);
  const visibleCompanies = companies.filter((c)=>smartMatch([c.name,c.city,c.contact_name].join(" "),query));

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data } = await supabase.from("companies").select("*").order("created_at", { ascending: false }).limit(1000);
      if (!cancelled) { setCompanies((data || []).filter(c=>inCountry(country,c.city,c.address,c.service_area))); setLoading(false); }
    }
    load();
    return () => { cancelled = true; };
  }, [country]);

  return (
    <div className="px-5">
      <button onClick={() => navigate("register_fleet")} className="w-full mb-4 flex items-center justify-between rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${GOLD}` }}>
        <span className="flex items-center gap-2 text-sm font-semibold"><Users size={15} color={GOLD} /> Own a transport company? Register it</span>
        <ChevronRight size={14} color={GOLD} />
      </button>
      <div className="flex items-center gap-2 rounded-full px-4 py-2.5 mb-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}><Search size={15} color={FAINT} /><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder={`Search transport companies in ${countryName(country)}...`} className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} /></div>
      {loading ? (
        <div className="flex justify-center py-10"><SearchingAnimation /></div>
      ) : visibleCompanies.length === 0 ? (
        <EmptyState icon={Users} title="No transport companies yet" subtitle={`Registered transport companies in ${countryName(country)} will appear here.`} />
      ) : (
        <div className="flex flex-col gap-2 pb-6">
          {visibleCompanies.map((c) => (
            <button key={c.id} onClick={() => setOpenCompany(c)} className="w-full text-left rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0 flex items-center justify-center" style={{ background: BORDER }}>
                  {c.logo_url ? <img loading="lazy" decoding="async" src={c.logo_url} alt={c.name} className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} /> : <Users size={16} color={FAINT} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate" style={{ color: "#FFFFFF" }}>{c.name}</p>
                  <p className="text-[11px] mt-0.5" style={{ color: MUTE }}>{[c.city ? `📍 ${c.city}` : null, c.fleet_size > 0 ? `${c.fleet_size} vehicles` : null, c.contact_name ? `Contact: ${c.contact_name}` : null].filter(Boolean).join(" · ")}</p>
                </div>
                <ChevronRight size={14} color={FAINT} />
              </div>
              {asArray(c.photo_urls).length > 0 && (
                <div className="flex gap-1.5 mt-2.5 overflow-x-auto">
                  {asArray(c.photo_urls).slice(0, 6).map((url, i) => (
                    <img loading="lazy" decoding="async" key={i} src={url} alt="" className="w-14 h-14 rounded-lg object-cover shrink-0" style={{ border: `1px solid ${BORDER}` }} onError={(e) => { e.currentTarget.style.display = "none"; }} />
                  ))}
                </div>
              )}
            </button>
          ))}
        </div>
      )}
      {openCompany && <CompanyProfileModal company={openCompany} onClose={() => setOpenCompany(null)} />}
    </div>
  );
}

/* ---------- COMPANY PROFILE (public view) ---------- */
function CompanyProfileModal({ company, onClose }) {
  const [vehicles, setVehicles] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const [{ data: v }, { data: r }] = await Promise.all([
        supabase.from("fleet_vehicles").select("*").eq("company_id", company.id).order("created_at", { ascending: false }),
        supabase.from("fleet_routes").select("*").eq("company_id", company.id).order("created_at", { ascending: false }),
      ]);
      if (!cancelled) { setVehicles(v || []); setRoutes(r || []); setLoading(false); }
    }
    load();
    return () => { cancelled = true; };
  }, [company.id]);

  const categoryCounts = vehicles.reduce((acc, v) => {
    const cat = v.category || "Other";
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});
  const info = { email: company.email || null, website: company.website || null };
  const allPhotos = [
    ...asArray(company.photo_urls),
    ...vehicles.flatMap((v) => asArray(v.photo_urls)),
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" style={{ background: BG }}>
      <Header title={company.name} onBack={onClose} />
      <div className="px-5 pb-8">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 flex items-center justify-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            {company.logo_url ? <img loading="lazy" decoding="async" src={company.logo_url} alt={company.name} className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} /> : <Users size={22} color={FAINT} />}
          </div>
          <div>
            <p className="text-base font-semibold">{company.name}</p>
            <p className="text-xs mt-0.5" style={{ color: FAINT }}>Contact: {company.contact_name}</p>
          </div>
        </div>

        <div className="flex gap-2 mb-6">
          {company.mobile_number && (
            <a href={`tel:${company.mobile_number}`} className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>
              <Phone size={13} /> Call
            </a>
          )}
          {company.mobile_number && (
            <a
              href={`https://wa.me/${company.mobile_number.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi, I found ${company.name} on SayyaraDrive and I'd like to know more.`)}`}
              target="_blank" rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold"
              style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}
            >
              <Bot size={13} /> WhatsApp
            </a>
          )}
          {info.email && <a href={`mailto:${info.email}`} className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold" style={{ background: CARD, border: `1px solid ${BORDER}`, color: MUTE }}>Email</a>}
          {info.website && <a href={info.website} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold" style={{ background: CARD, border: `1px solid ${BORDER}`, color: MUTE }}>Website</a>}
        </div>

        {loading ? (
          <div className="flex justify-center py-10"><SearchingAnimation /></div>
        ) : (
          <>
            {allPhotos.length > 0 && (
              <>
                <p className="text-sm font-semibold mb-3" style={{ color: GREEN }}>PHOTOS</p>
                <div className="grid grid-cols-3 gap-2 mb-6">
                  {allPhotos.map((url, i) => (
                    <img loading="lazy" decoding="async" key={i} src={url} alt="" className="aspect-square rounded-lg object-cover" style={{ border: `1px solid ${BORDER}` }} onError={(e) => { e.currentTarget.style.display = "none"; }} />
                  ))}
                </div>
              </>
            )}

            <p className="text-sm font-semibold mb-3" style={{ color: GREEN }}>ROUTES & SCHEDULE</p>
            {routes.length === 0 ? (
              <EmptyState icon={Route} title="No routes listed" subtitle="This company hasn't published a schedule yet." />
            ) : (
              <div className="flex flex-col gap-2">
                {routes.map((r) => (
                  <div key={r.id} className="rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                    <p className="text-sm font-semibold flex items-center gap-2"><MapPin size={13} color={GOLD} /> {r.from_city} <ChevronRight size={12} color={FAINT} /> {r.to_city}</p>
                    {(r.departure_time || r.return_time) && (
                      <p className="text-[11px] mt-1.5 flex items-center gap-3" style={{ color: FAINT }}>
                        {r.departure_time && <span className="flex items-center gap-1"><Clock size={11} color={GREEN} /> Departs {r.departure_time}</span>}
                        {r.return_time && <span className="flex items-center gap-1"><Clock size={11} color={GOLD} /> Returns {r.return_time}</span>}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}


/* Rental provider encoding (backward-compatible, no schema change needed):
   "<Company> || branch:<branch/area> || category:<category> || transmission:<...> || seats:<n> || fuel:<...> || source:<...> || checked:<YYYY-MM-DD> || note:<text without ||>"
   All segments after the company are optional, any order, keys case-insensitive.
   Legacy plain provider text (no "||") is treated as the company name only.
   Real columns (city, label/category, transmission, seats, fuel, branch/address/area,
   source, checked, description/note) always take precedence over encoded values. */
function parseRentalProvider(providerRaw) {
  const raw = String(providerRaw || "").trim();
  if (!raw) return { company: null };
  const parts = raw.split("||").map((x) => x.trim());
  const out = { company: parts[0] || null };
  for (const seg of parts.slice(1)) {
    const i = seg.indexOf(":");
    if (i < 1) continue;
    const key = seg.slice(0, i).trim().toLowerCase();
    const value = seg.slice(i + 1).trim();
    if (!value) continue;
    if (key === "branch" || key === "area") out.branch = value;
    else if (key === "category") out.category = value;
    else if (key === "transmission") out.transmission = value;
    else if (key === "fuel") out.fuel = value;
    else if (key === "source") out.source = value;
    else if (key === "note") out.note = value;
    else if (key === "checked" && /^\d{4}-\d{2}-\d{2}$/.test(value)) out.checked = value;
    else if (key === "seats") { const n = parseInt(value, 10); if (Number.isFinite(n) && n > 0) out.seats = n; }
  }
  return out;
}
function rentalPriceOrNull(v) { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : null; }
function mapRentalRow(r) {
  // Details may be encoded in owner_name (provider stays plain company so the
  // live old app never shows raw encoding); provider encoding also supported.
  const encOwner = parseRentalProvider(r.owner_name);
  const enc = { ...encOwner, ...parseRentalProvider(r.provider) };
  if (!enc.company) enc.company = encOwner.company;
  const gallery = [];
  const addImg = (u) => { const t = typeof u === "string" ? u.trim() : ""; if (t && !gallery.includes(t)) gallery.push(t); };
  addImg(r.image_url);
  asArray(r.gallery_urls).forEach(addImg);
  const city = (r.city && String(r.city).trim()) || null;
  const branch = (r.branch && String(r.branch).trim()) || (r.address && String(r.address).trim()) || (r.area && String(r.area).trim()) || enc.branch || null;
  const seatsRaw = r.seats != null && r.seats !== "" ? parseInt(r.seats, 10) : enc.seats;
  const model = (r.model && String(r.model).trim()) || "Car rental — contact company";
  return {
    id: `db-${r.id}`,
    label: enc.category || (r.label && String(r.label).trim()) || (r.category && String(r.category).trim()) || null,
    model,
    isGeneric: /^car rental\b/i.test(model),
    price: rentalPriceOrNull(r.price_per_day),
    provider: enc.company || "Rental company",
    ownerName: enc.company || null,
    city, branch,
    locationLabel: city ? `📍 ${city}${branch ? ` — ${branch}` : ""}` : "📍 Contact company for branch",
    transmission: (r.transmission && String(r.transmission).trim()) || enc.transmission || null,
    seats: Number.isFinite(seatsRaw) && seatsRaw > 0 ? seatsRaw : null,
    fuel: (r.fuel && String(r.fuel).trim()) || enc.fuel || null,
    img: gallery[0] || null,
    gallery,
    ownerPhone: r.owner_phone || null,
    weeklyPrice: rentalPriceOrNull(r.weekly_price),
    monthlyPrice: rentalPriceOrNull(r.monthly_price),
    source: (r.source && String(r.source).trim()) || enc.source || null,
    checked: (r.checked && /^\d{4}-\d{2}-\d{2}$/.test(String(r.checked).trim()) ? String(r.checked).trim() : null) || enc.checked || null,
    note: (r.description && String(r.description).trim()) || (r.note && String(r.note).trim()) || enc.note || null,
  };
}
function rentalSpecs(c) {
  return [c.transmission ? `⚙ ${c.transmission}` : null, c.seats ? `👤 ${c.seats} seats` : null, c.fuel ? `⛽ ${c.fuel}` : null].filter(Boolean);
}
function rentalPriceLines(c) {
  const cur=countryCurrency(getSelectedCountry()); return [c.price ? `${c.price} ${cur}/day` : null, c.weeklyPrice ? `${c.weeklyPrice} ${cur}/week` : null, c.monthlyPrice ? `${c.monthlyPrice} ${cur}/month` : null].filter(Boolean);
}



const SEARCH_SYN={car:["car","vehicle","sedan","suv"],gari:["car"],khana:["food","restaurant"],burger:["burger","fast food"],pizza:["pizza"],chicken:["chicken","broast","fried"],donut:["donut","doughnut"],job:["job","driver","vacancy"],naukri:["job"],rent:["rent","rental"],mobile:["mobile","phone","iphone","samsung"],phone:["phone","mobile"],sofa:["sofa","furniture"],tv:["tv","television"]};
function smartMatch(text,q){if(!q)return true;const t=String(text).toLowerCase();return q.toLowerCase().trim().split(/\s+/).every(w=>t.includes(w)||(SEARCH_SYN[w]||[]).some(syn=>t.includes(syn)));}
function useMyCity(){const [c,setC]=useState(localStorage.getItem("sd_food_city")||"");useEffect(()=>{if(navigator.geolocation)navigator.geolocation.getCurrentPosition(async(p)=>{try{const r=await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${p.coords.latitude}&longitude=${p.coords.longitude}&localityLanguage=en`);const d=await r.json();const city=normalizeCityName(d.city||d.locality||"");if(city){setC(city);localStorage.setItem("sd_food_city",city);}}catch(e){}},()=>{});},[]);return c;}
function isLocal(loc,my){if(!my||!loc)return true;const a=String(loc).toLowerCase(),b=my.toLowerCase();return a.includes(b)||b.includes(a.split(",")[0].trim());}
function CarRental({ goBack, navigate }) { const country=useCountry(); const currency=countryCurrency(country);
  const [view, setView] = useState("search");
  const [companyFilter, setCompanyFilter] = useState(null);
  const myCity=useMyCity(); const [city, setCity] = useState(countryCities(getSelectedCountry())[0]); useEffect(()=>{const cities=countryCities(country); if(myCity&&cities.includes(myCity)){setCity(myCity);setDistrict(districtsFor(country,myCity)[0]);} else if(!cities.includes(city)){setCity(cities[0]);setDistrict(districtsFor(country,cities[0])[0]);}},[myCity,country]);
  const [district, setDistrict] = useState(districtsFor(getSelectedCountry(),countryCities(getSelectedCountry())[0])[0]);
  const [pickupDate, setPickupDate] = useState(""); const [returnDate, setReturnDate] = useState("");
  const [stage, setStage] = useState("input"); const [carId, setCarId] = useState(null);
  const [bookingRef, setBookingRef] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [renterName, setRenterName] = useState(""); const [renterPhone, setRenterPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [dbCars, setDbCars] = useState([]);

  useEffect(() => {
    async function loadRentalListings() {
      const { data } = await supabase.from("rental_listings").select("*").eq("status", "active").order("created_at", { ascending: false }).limit(1000);
      if (data) {
        setDbCars(data.map(mapRentalRow));
      }
    }
    loadRentalListings();
  }, []);

  const allCars = dbCars.filter(c=>inCountry(country,c.city,c.branch,c.provider));
  useEffect(()=>{ setCompanyFilter(null); setCarId(null); setStage("input"); },[country]);
  const realCompanies = Array.from(new Set(allCars.map((c) => c.provider))).map((name) => {
    const rows = allCars.filter((c) => c.provider === name);
    return { name, count: rows.length, cities: Array.from(new Set(rows.map((c) => c.city).filter(Boolean))) };
  });
  useEffect(() => {
    if (!carId && allCars.length > 0) setCarId(allCars[0].id);
  }, [allCars.length]);
  const chosen = allCars.find((c) => c.id === carId);
  const can = pickupDate && returnDate && returnDate >= pickupDate;
  const days = can ? Math.max(1, Math.round((new Date(returnDate) - new Date(pickupDate)) / 86400000) || 1) : 0;
  const canReserve = !!chosen && renterName.trim() && renterPhone.trim();

  async function confirmReservation() {
    alert("Online reservation is not open yet. Please contact the rental company directly using the listing contact.");
    return;
    const ref = `RENTAL-${Date.now().toString(36).toUpperCase()}`;
    setSaving(true);
    try {
      await supabase.from("rental_bookings").insert({
        booking_ref: ref,
        renter_name: renterName.trim(),
        renter_phone: renterPhone.trim(),
        provider: chosen?.provider || null,
        car_model: chosen?.model || chosen?.label || null,
        city, district,
        pickup_date: pickupDate || null,
        return_date: returnDate || null,
        days: days || 1,
        price_per_day: chosen?.price || null,
        total_price: days > 0 ? (chosen?.price || 0) * days : chosen?.price || null,
        status: "requested",
      });
    } catch (e) { /* best-effort; still show confirmation locally */ }
    setSaving(false);
    setBookingRef(ref);
    setStage("confirmed");
  }
  useEffect(() => { if (stage === "input") setBookingRef(null); }, [stage]);
  return (
    <div style={{ color: TEXT }}>
      <div className="relative overflow-hidden" style={{ height: 280 }}>
        <img loading="lazy" decoding="async" src="https://images.pexels.com/photos/3786091/pexels-photo-3786091.jpeg?auto=compress&cs=tinysrgb&w=1200" alt="Car rental" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0" style={{ background: `linear-gradient(100deg, ${BG} 0%, rgba(7,14,31,0.85) 45%, rgba(7,14,31,0.25) 100%)` }} />
        <div className="relative px-5 pt-6">
          <button onClick={goBack} aria-label="Go back" className="w-9 h-9 rounded-full flex items-center justify-center mb-4" style={{ background: "rgba(255,255,255,0.12)" }}>
            <ArrowLeft size={16} color="#fff" />
          </button>
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-3" style={{ background: "rgba(217,166,83,0.14)", border: `1px solid ${GOLD}` }}>
            <Car size={26} color={GOLD} />
          </div>
          <h1 className="text-[26px] font-bold text-white leading-tight" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Car rental</h1>
          <p className="text-xs mt-1.5 max-w-[260px] leading-snug" style={{ color: "rgba(255,255,255,0.75)" }}>Browse car rental listings and contact the company directly.</p>
        </div>
      </div>

      {stage === "input" && (
        <div className="px-5 mt-4 relative z-10 mb-5">
          <div className="flex gap-1.5 rounded-2xl p-1.5" style={{ background: CARD, border: `1px solid ${BORDER}`, boxShadow: "0 10px 30px rgba(0,0,0,0.35)" }}>
            <button onClick={() => { setView("search"); setCompanyFilter(null); }} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold" style={{ background: view === "search" ? GOLD : "transparent", color: view === "search" ? BG : MUTE }}>
              <Search size={12} /> Search
            </button>
            <button onClick={() => setView("companies")} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold" style={{ background: view === "companies" ? GOLD : "transparent", color: view === "companies" ? BG : MUTE }}>
              <Briefcase size={12} /> By Company
            </button>
            <button onClick={() => setView("fleets")} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold" style={{ background: view === "fleets" ? GOLD : "transparent", color: view === "fleets" ? BG : MUTE }}>
              <Users size={12} /> Transport Companies
            </button>
          </div>
        </div>
      )}

      {stage === "input" && view === "fleets" && <FleetCompaniesList navigate={navigate} />}

      {stage === "input" && view === "companies" && (
        <div className="px-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {realCompanies.length === 0 && (
            <div className="sm:col-span-2"><EmptyState icon={Building2} title="No companies yet" subtitle="Providers with multiple cars listed will show up here." /></div>
          )}
          {realCompanies.map((co) => (
            <button
              key={co.name}
              onClick={() => { setCompanyFilter(co.name); setStage("choose"); }}
              className="flex items-center gap-3 rounded-2xl px-4 py-4 text-left"
              style={{ background: CARD, border: `1px solid ${BORDER}` }}
            >
              <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: "rgba(217,166,83,0.14)" }}>
                <Car size={20} color={GOLD} />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold">{co.name}</p>
                <p className="text-[11px] mt-0.5" style={{ color: FAINT }}>{co.count} listing{co.count > 1 ? "s" : ""}{co.cities.length ? ` · 📍 ${co.cities.join(", ")}` : ` · 📍 ${countryName(country)}`}</p>
              </div>
              <ChevronRight size={14} color={FAINT} />
            </button>
          ))}
        </div>
      )}

      {stage === "input" && view === "search" && (
        <div className="px-5">
          <button onClick={() => navigate("register_rental")} className="w-full mb-2.5 flex items-center justify-between rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${GOLD}` }}>
            <span className="flex items-center gap-2 text-sm font-semibold"><Key size={15} color={GOLD} /> Own a car? List it for rent</span>
            <ChevronRight size={14} color={GOLD} />
          </button>
          <button onClick={() => navigate("register_fleet")} className="w-full mb-2.5 flex items-center justify-between rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${GREEN}` }}>
            <span className="flex items-center gap-2 text-sm font-semibold"><Users size={15} color={GREEN} /> Own a transport company? Apply to register it</span>
            <ChevronRight size={14} color={GREEN} />
          </button>
          <button onClick={() => navigate("company_login")} className="w-full mb-2.5 flex items-center justify-between rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <span className="flex items-center gap-2 text-sm font-semibold"><Briefcase size={15} color={GOLD} /> Already approved? Company log in / Sign up</span>
            <ChevronRight size={14} color={GOLD} />
          </button>
          <button onClick={() => navigate("car_owner_login")} className="w-full mb-4 flex items-center justify-between rounded-xl px-4 py-3" style={{ background: "transparent", border: `1px solid ${BORDER}` }}>
            <span className="flex items-center gap-2 text-sm font-semibold" style={{ color: MUTE }}><Key size={15} color={MUTE} /> Manage my car listing</span>
            <ChevronRight size={14} color={MUTE} />
          </button>
          <div className="rounded-2xl px-4 py-2 mb-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <div className="flex items-center gap-3 py-3" style={{ borderBottom: `1px solid ${BORDER}` }}>
              <MapPin size={14} color={GREEN} />
              <select value={city} onChange={(e) => { setCity(e.target.value); setDistrict(districtsFor(country,e.target.value)[0]); }} className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }}>
                {countryCities(country).map((c) => <option key={c} style={{ background: CARD }}>{c}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-3 py-3">
              <MapPin size={14} color={GOLD} />
              <select value={district} onChange={(e) => setDistrict(e.target.value)} className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }}>
                {districtsFor(country,city).map((d) => <option key={d} style={{ background: CARD }}>{d}</option>)}
              </select>
            </div>
          </div>
          <div className="rounded-2xl px-4 py-2 mb-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <div className="flex items-center gap-3 py-3" style={{ borderBottom: `1px solid ${BORDER}` }}><Calendar size={14} color={GREEN} /><input type="date" value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} /></div>
            <div className="flex items-center gap-3 py-3"><Calendar size={14} color={GOLD} /><input type="date" value={returnDate} onChange={(e) => setReturnDate(e.target.value)} className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} /></div>
          </div>
          <p className="text-[11px] mb-4" style={{ color: FAINT }}>Dates are optional — browse first, add dates when you're ready to reserve.</p>
          <button onClick={() => setStage("choose")} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>See available cars</button>
        </div>
      )}
      {stage === "choose" && (
        <div className="px-5">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs" style={{ color: FAINT }}>
              {companyFilter ? companyFilter : can ? `${district}, ${city} · ${pickupDate} → ${returnDate} · ${days} day${days > 1 ? "s" : ""}` : `Cars in ${city}`}
            </p>
            {companyFilter && <button onClick={() => { setCompanyFilter(null); setStage("input"); setView("companies"); }} className="text-[11px]" style={{ color: GOLD }}>Change company</button>}
          </div>
          {!companyFilter && <div className="mb-3" />}
          {(companyFilter ? allCars.filter((c) => c.provider === companyFilter) : allCars.filter((c)=>isLocal(c.city,city))).length === 0 && (
            <EmptyState icon={Key} title="No cars listed yet" subtitle="Be the first to list your car for rent, or check back soon." />
          )}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
            {(companyFilter ? allCars.filter((c) => c.provider === companyFilter) : allCars.filter((c)=>isLocal(c.city,city))).map((c) => {
              const isSel = carId === c.id;
              const prices = rentalPriceLines(c);
              const specs = rentalSpecs(c);
              const title = c.isGeneric ? c.model : (c.label || c.model);
              const waText = encodeURIComponent(`Hi, I found ${c.isGeneric ? "your car rental listing" : c.model} from ${c.provider}${c.city ? ` in ${c.city}` : ""} on SayyaraDrive. Please share price and availability.`);
              return (
                <div key={c.id} className="rounded-xl px-3 py-3" style={{ background: isSel ? BORDER : CARD, border: isSel ? `1px solid ${GOLD}` : `1px solid ${BORDER}` }}>
                  <div onClick={() => setCarId(c.id)} className="w-full flex items-start gap-3 text-left cursor-pointer">
                    {c.img ? (
                      <img src={c.img} alt={c.model} loading="lazy" className="w-16 h-14 rounded-lg object-cover shrink-0" style={{ background: BORDER }} onError={(e) => { e.currentTarget.style.display = "none"; }} />
                    ) : (
                      <div className="w-16 h-14 rounded-lg shrink-0 flex items-center justify-center" style={{ background: BORDER }}><Car size={22} color={GOLD} /></div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold">{title}</p>
                        <p className="text-sm font-semibold shrink-0" style={{ color: prices.length ? TEXT : GOLD }}>{c.price ? `${c.price} ${currency}/day` : prices.length ? prices[0] : "Contact for price"}</p>
                      </div>
                      {!c.isGeneric && c.label && c.model !== c.label && <p className="text-[11px]" style={{ color: FAINT }}>{c.model}</p>}
                      <a href={`https://www.google.com/search?q=${encodeURIComponent(c.provider+" car rental "+countryName(country)+" app")}`} target="_blank" rel="noopener noreferrer" onClick={e=>e.stopPropagation()} className="text-[11px] mt-0.5 font-semibold block" style={{color:GOLD}}>{c.provider} — Open company app ↗</a>
                      <p className="text-[11px] mt-0.5" style={{ color: FAINT }}>{c.locationLabel}</p>
                      {specs.length > 0 && <p className="text-[10px] mt-0.5" style={{ color: FAINT }}>{specs.join("  ·  ")}</p>}
                      {prices.length > 1 && <p className="text-[10px] mt-0.5" style={{ color: FAINT }}>{prices.join(" · ")}</p>}
                      {c.note && <p className="text-[10px] mt-0.5" style={{ color: FAINT }}>{c.note}</p>}
                      {(c.source || c.checked) && (
                        <p className="text-[10px] mt-0.5" style={{ color: FAINT }}>
                          {c.source ? `Source: ${c.source}` : ""}{c.source && c.checked ? " · " : ""}{c.checked ? `Checked: ${c.checked}` : ""} · Verify price & availability with company
                        </p>
                      )}
                    </div>
                  </div>
                  {c.gallery.length > 1 && (
                    <div className="flex gap-1.5 mt-2 overflow-x-auto">
                      {c.gallery.slice(0, 6).map((url, i) => (
                        <img key={i} src={url} alt={`${c.model} photo ${i + 1}`} loading="lazy" className="w-14 h-11 rounded-md object-cover shrink-0" style={{ background: BORDER }} onError={(e) => { e.currentTarget.style.display = "none"; }} />
                      ))}
                    </div>
                  )}
                  {c.ownerPhone && (
                    <div className="flex gap-2 mt-2.5">
                      <a href={`tel:${c.ownerPhone}`} onClick={(e) => e.stopPropagation()} className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2 text-[11px] font-semibold" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>
                        <Phone size={12} /> Call company
                      </a>
                      <a href={`https://wa.me/${c.ownerPhone.replace(/\D/g, "")}?text=${waText}`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2 text-[11px] font-semibold" style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}>
                        <Bot size={12} /> WhatsApp
                      </a>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {chosen && (
            <>
              <div className="rounded-2xl px-4 py-4 mt-4" style={{ background: CARD, border: `1px solid ${GOLD}` }}>
                <p className="text-[10px] font-semibold tracking-wide" style={{ color: GOLD }}>LISTING DETAILS</p>
                {chosen.gallery.length > 0 ? (
                  <div className="flex gap-2 mt-2 overflow-x-auto">
                    {chosen.gallery.slice(0, 6).map((url, i) => (
                      <img key={i} src={url} alt={`${chosen.model} photo ${i + 1}`} loading="lazy" className="h-36 w-56 max-w-[80%] rounded-xl object-cover shrink-0" style={{ background: BORDER }} onError={(e) => { e.currentTarget.style.display = "none"; }} />
                    ))}
                  </div>
                ) : (
                  <div className="h-24 rounded-xl mt-2 flex items-center justify-center" style={{ background: BORDER }}><Car size={30} color={GOLD} /></div>
                )}
                <p className="text-base font-semibold mt-3">{chosen.isGeneric ? chosen.model : (chosen.label || chosen.model)}</p>
                {!chosen.isGeneric && chosen.label && chosen.model !== chosen.label && <p className="text-xs" style={{ color: FAINT }}>{chosen.model}</p>}
                <p className="text-xs mt-1 font-semibold" style={{ color: GOLD }}>{chosen.provider}</p>
                <p className="text-xs mt-0.5" style={{ color: FAINT }}>{chosen.locationLabel}</p>
                {rentalSpecs(chosen).length > 0 && <p className="text-xs mt-1" style={{ color: FAINT }}>{rentalSpecs(chosen).join("  ·  ")}</p>}
                <p className="text-sm font-semibold mt-2" style={{ color: rentalPriceLines(chosen).length ? TEXT : GOLD }}>
                  {rentalPriceLines(chosen).length ? rentalPriceLines(chosen).join(" · ") : "Contact for price"}
                </p>
                {chosen.note && <p className="text-xs mt-1" style={{ color: FAINT }}>{chosen.note}</p>}
                {(chosen.source || chosen.checked) && (
                  <p className="text-[11px] mt-1" style={{ color: FAINT }}>
                    {chosen.source ? `Source: ${chosen.source}` : ""}{chosen.source && chosen.checked ? " · " : ""}{chosen.checked ? `Checked: ${chosen.checked}` : ""} · Verify price & availability with company
                  </p>
                )}
                {chosen.ownerPhone && (
                  <div className="flex gap-2 mt-3">
                    <a href={`tel:${chosen.ownerPhone}`} className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}><Phone size={13} /> Call company</a>
                    <a href={`https://wa.me/${chosen.ownerPhone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi, I found ${chosen.isGeneric ? "your car rental listing" : chosen.model} from ${chosen.provider}${chosen.city ? ` in ${chosen.city}` : ""} on SayyaraDrive. Please share price and availability.`)}`} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold" style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}><Bot size={13} /> WhatsApp</a>
                  </div>
                )}
              </div>
              <div className="rounded-2xl px-4 py-2 mt-4 mb-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <div className="flex items-center gap-3 py-3" style={{ borderBottom: `1px solid ${BORDER}` }}><User size={14} color={GREEN} /><input value={renterName} onChange={(e) => setRenterName(e.target.value)} placeholder="Your full name" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} /></div>
                <div className="flex items-center gap-3 py-3"><Phone size={14} color={GOLD} /><input value={renterPhone} onChange={(e) => setRenterPhone(e.target.value)} placeholder="Your mobile number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} /></div>
              </div>
              <button onClick={() => canReserve && !saving && confirmReservation()} disabled={!canReserve || saving} className="w-full mt-2 rounded-full py-3 text-sm font-semibold" style={{ background: canReserve && !saving ? GOLD : BORDER, color: canReserve && !saving ? BG : "#5C736D" }}>
                {saving ? "Reserving..." : chosen.price ? (days > 0 ? `Reserve — ${chosen.price * days} ${currency} total` : `Reserve — ${chosen.price} ${currency}/day`) : "Request reservation"}
              </button>
            </>
          )}
        </div>
      )}
      {stage === "confirmed" && (
        <div className="px-5 mt-8 flex flex-col items-center text-center">
          <CheckCircle2 size={44} color={GREEN} /><h2 className="mt-4 text-lg font-semibold">Reservation confirmed</h2>
          <p className="mt-1 text-sm" style={{ color: MUTE }}>{chosen?.provider} will contact you on WhatsApp to confirm pickup details.</p>
          <div className="w-full">
            <RatingPrompt ratingType="company" targetId={chosen?.provider} targetLabel={chosen?.provider} bookingRef={bookingRef} prompt={`Rate ${chosen?.provider}`} />
          </div>
          {chosen?.ownerPhone && (
            <a
              href={`https://wa.me/${chosen.ownerPhone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi, I just reserved your ${chosen.model} on SayyaraDrive (${bookingRef}).`)}`}
              target="_blank" rel="noopener noreferrer"
              className="w-full mt-3 flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold"
              style={{ background: GOLD, color: BG }}
            >
              <Bot size={15} /> Message owner on WhatsApp now
            </a>
          )}
          <button onClick={() => setChatOpen(true)} className="w-full mt-2 flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold" style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}><MessageCircle size={15} /> Chat about this reservation</button>
          <button onClick={goBack} className="w-full mt-2 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Back home</button>
          <button onClick={() => setStage("cancelled")} className="w-full mt-2 rounded-full py-3 text-sm font-semibold" style={{ background: "transparent", color: "#C0755B" }}>Cancel reservation</button>
        </div>
      )}
      {stage === "cancelled" && (
        <div className="px-5 mt-8 flex flex-col items-center text-center">
          <X size={44} color="#C0755B" /><h2 className="mt-4 text-lg font-semibold">Reservation cancelled</h2>
          <p className="mt-1 text-sm" style={{ color: MUTE }}>No charge — your reservation has been cancelled.</p>
          <button onClick={goBack} className="w-full mt-6 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Back home</button>
        </div>
      )}
      {chatOpen && bookingRef && (
        <RideChat bookingRef={bookingRef} contextLabel={`Car rental — ${chosen?.provider || ""}`} onClose={() => setChatOpen(false)} />
      )}
    </div>
  );
}

/* ---------- MARKETPLACE ---------- */
const CATEGORIES = ["All", "Cars", "Electronics", "Furniture", "Fashion", "Spare parts", "Other"];
const PARTNER_PLATFORMS = [
  { name: "Haraj Cars", saudiOnly: true, url: "https://haraj.com.sa", icon: Car, tag: "Most Popular", tagColor: "#F0A868", gradient: "linear-gradient(135deg, #8C4A1E, #4A2410)", description: "Saudi Arabia's largest classifieds for used cars and more." },
  { name: "Syarah", saudiOnly: true, url: "https://syarah.com", icon: Key, tag: "Inspected", tagColor: "#3FD1D1", gradient: "linear-gradient(135deg, #0E6E6E, #0A3D3D)", description: "Buy & sell cars online — inspection reports included." },
  { name: "OLX Saudi Arabia", saudiOnly: true, url: "https://saudi.olx.com", icon: Tag, tag: "Listings", tagColor: "#E8C34A", gradient: "linear-gradient(135deg, #8C6E14, #4A3908)", description: "Classified listings for cars, electronics & more." },
  { name: "Opensooq", url: "https://opensooq.com", icon: Globe, tag: "Arab Market", tagColor: "#3FBFA6", gradient: "linear-gradient(135deg, #14453F, #0B2320)", description: "Arab world classifieds — cars, property, general." },
  { name: "Motory", saudiOnly: true, url: "https://motory.com", icon: Car, tag: "Job site", tagColor: "#5B8FD4", gradient: "linear-gradient(135deg, #1E3A72, #12234A)", description: "Trusted verified car marketplace across KSA." },
  { name: "CarSwitch", url: "https://ksa.carswitch.com/en", icon: CheckCircle2, tag: "Certified", tagColor: "#A78BFA", gradient: "linear-gradient(135deg, #4C3D8C, #2A2255)", description: "Certified pre-owned cars with 200-point inspections." },
];

/* ---------- POST MARKETPLACE ITEM (with photos) ---------- */
const STORE_TYPES = ["Supermarket", "Electronics Store", "Fashion Boutique", "Furniture Store", "Auto Parts Shop", "Restaurant Supply", "Wholesale", "Retail Shop", "Other"];

function PostMarketplaceItem({ goBack, navigate, onLoggedIn }) { const country=useCountry(); const currency=countryCurrency(country);
  const [phase, setPhase] = useState("checking"); // "checking" | "no_session" | "form"
  const [store, setStore] = useState(null);

  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("Electronics");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState(countryCities(getSelectedCountry())[0]); useEffect(()=>{ if(!countryCities(country).includes(location)) setLocation(countryCities(country)[0]); },[country]);
  const [photos, setPhotos] = useState([]); // { file, previewUrl }
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);
  const MAX_PHOTOS = 6;

  useEffect(() => {
    async function checkSession() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setPhase("no_session"); return; }
      const { data } = await supabase.from("stores").select("id, owner_name, owner_phone, store_name, store_type, logo_url, city, hours, description, status, lat, lng, address").eq("auth_user_id", user.id).maybeSingle();
      if (data) { setStore(data); setPhase("form"); if (onLoggedIn) onLoggedIn({ profile: data }); }
      else { setPhase("no_session"); }
    }
    checkSession();
  }, []);

  function handleFilesSelected(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const room = MAX_PHOTOS - photos.length;
    const toAdd = files.slice(0, room).map((file) => ({ file, previewUrl: URL.createObjectURL(file) }));
    setPhotos((prev) => [...prev, ...toAdd]);
    e.target.value = "";
  }

  function removePhoto(idx) {
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
  }

  async function submit() {
    setError("");
    if (!title.trim()) { setError("Please enter a title."); return; }
    if (!price || Number(price) <= 0) { setError("Please enter a valid price."); return; }
    setUploading(true);
    try {
      const uploadedUrls = [];
      for (const p of photos) {
        const ext = p.file.name.split(".").pop() || "jpg";
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage.from("marketplace-images").upload(fileName, p.file);
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from("marketplace-images").getPublicUrl(fileName);
        uploadedUrls.push(pub.publicUrl);
      }
      const { error: insertError } = await supabase.from("marketplace_listings").insert({
        title: title.trim(),
        price: Number(price),
        category,
        description: description.trim() || null,
        location: `${location}, ${countryName(country)}`,
        seller_phone: store.owner_phone,
        seller_name: store.store_name,
        store_id: store.id,
        image_url: uploadedUrls[0] || null,
        image_urls: uploadedUrls,
        status: "active",
      });
      if (insertError) throw insertError;
      photos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      navigate("market");
    } catch (e) {
      setError(e.message || "Something went wrong posting your listing.");
    } finally {
      setUploading(false);
    }
  }

  if (phase === "checking") {
    return (
      <div style={{ color: TEXT }}>
        <Header title="Post an item" onBack={goBack} />
        <div className="flex justify-center py-16"><SearchingAnimation /></div>
      </div>
    );
  }

  if (phase === "no_session") {
    return (
      <div style={{ color: TEXT }}>
        <Header title="Post an item" onBack={goBack} />
        <div className="px-5 flex flex-col items-center text-center py-8">
          <ShoppingBag size={32} color={GOLD} />
          <p className="text-sm font-semibold mt-3">Log in to your store to post items</p>
          <p className="text-xs mt-1" style={{ color: FAINT }}>Every listing is posted under your store account — this keeps it secure so only you can post to it.</p>
          <button onClick={() => navigate("store_login")} className="w-full mt-6 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>Log in to my store</button>
          <button onClick={() => navigate("register_store")} className="w-full mt-2 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>I don't have a store yet</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="Post an item" onBack={goBack} />
      <div className="px-5">
        <div className="rounded-xl px-4 py-3 mb-4 flex items-center gap-3" style={{ background: "rgba(217,166,83,0.1)", border: `1px solid ${BORDER}` }}>
          <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0 flex items-center justify-center" style={{ background: BORDER }}>
            {store.logo_url ? <img loading="lazy" decoding="async" src={store.logo_url} alt="" className="w-full h-full object-cover" /> : <ShoppingBag size={15} color={FAINT} />}
          </div>
          <p className="text-xs flex-1" style={{ color: MUTE }}>Posting as <span style={{ color: GOLD, fontWeight: 600 }}>{store.store_name}</span></p>
          <button onClick={() => navigate("store_dashboard")} className="text-[10px] font-semibold shrink-0" style={{ color: GOLD }}>Dashboard →</button>
        </div>

        <p className="text-xs mb-2 font-semibold" style={{ color: MUTE }}>Photos ({photos.length}/{MAX_PHOTOS})</p>
        <div className="grid grid-cols-3 gap-2 mb-4">
          {photos.map((p, i) => (
            <div key={i} className="relative aspect-square rounded-xl overflow-hidden" style={{ border: `1px solid ${BORDER}` }}>
              <img loading="lazy" decoding="async" src={p.previewUrl} alt="" className="w-full h-full object-cover" />
              <button onClick={() => removePhoto(i)} className="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center" style={{ background: "rgba(7,14,31,0.75)" }}>
                <X size={11} color="#fff" />
              </button>
              {i === 0 && <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-full text-[8px] font-semibold" style={{ background: GOLD, color: BG }}>Cover</span>}
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <button onClick={() => fileInputRef.current?.click()} className="aspect-square rounded-xl flex flex-col items-center justify-center gap-1" style={{ background: CARD, border: `1px dashed ${BORDER}` }}>
              <ImageIcon size={18} color={FAINT} />
              <span className="text-[9px]" style={{ color: FAINT }}>Add photo</span>
            </button>
          )}
        </div>
        <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFilesSelected} />

        <div className="flex flex-col gap-3 mb-4">
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <Tag size={14} color={GOLD} />
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (e.g. iPhone 15 Pro, 256GB)" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <Wallet size={14} color={GOLD} />
            <input value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ""))} placeholder={`Price (${currency})`} inputMode="decimal" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          <div className="rounded-xl px-4 py-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="bg-transparent outline-none text-sm w-full py-2.5" style={{ color: TEXT }}>
              {CATEGORIES.filter((c) => c !== "All").map((c) => <option key={c} value={c} style={{ background: CARD }}>{c}</option>)}
            </select>
          </div>
          <div className="rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description (condition, details, etc.)" rows={4} className="bg-transparent outline-none text-sm w-full resize-y" style={{ color: TEXT }} />
          </div>
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <MapPin size={14} color={GOLD} />
            <select value={location} onChange={(e) => setLocation(e.target.value)} aria-label="City" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }}>{countryCities(country).map((c)=><option key={c} value={c} style={{ background: CARD }}>{c}, {countryName(country)}</option>)}</select>
          </div>
        </div>

        {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
        <button onClick={submit} disabled={uploading} className="w-full mb-6 rounded-full py-3 text-sm font-semibold" style={{ background: uploading ? BORDER : GOLD, color: uploading ? "#5C736D" : BG }}>
          {uploading ? "Posting…" : "Post listing"}
        </button>
      </div>
    </div>
  );
}

/* ---------- STORE REGISTRATION (required, logo mandatory) ---------- */
function StoreRegister({ goBack, navigate, onLoggedIn }) { const country=useCountry();
  const [storeName, setStoreName] = useState("");
  const [storeType, setStoreType] = useState(STORE_TYPES[0]);
  const [ownerName, setOwnerName] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState(countryCities(getSelectedCountry())[0]); useEffect(()=>{ const cities=countryCities(country); if(!cities.includes(city)){ setCity(cities[0]); setCoords(cityCoords(cities[0])); } },[country]);
  const [hours, setHours] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [coords, setCoords] = useState(cityCoords(countryCities(getSelectedCountry())[0]));
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState("");
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const logoInputRef = useRef(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function reverseGeocodeCoords(lat, lng) {
    try {
      const res = await hereFetch(`https://revgeocode.search.hereapi.com/v1/revgeocode?at=${lat},${lng}&lang=en-US`);
      const data = await res.json();
      return data?.items?.[0]?.address?.label || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    } catch (e) { return `${lat.toFixed(4)}, ${lng.toFixed(4)}`; }
  }

  async function onStorePinMove(newCoords) {
    setCoords(newCoords);
    const label = await reverseGeocodeCoords(newCoords.lat, newCoords.lng);
    setAddress(label);
  }

  function useMyLocationForStore() {
    detectLocation({
      onStart: () => { setLocating(true); setLocError(""); },
      onSuccess: ({ label, lat, lng }) => { setAddress(label); setCoords({ lat, lng }); setLocating(false); },
      onError: (msg) => { setLocating(false); setLocError(msg); },
    });
  }

  function handleLogoSelected(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    e.target.value = "";
  }

  const can = storeName.trim() && ownerName.trim() && ownerPhone.trim() && logoFile && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && password.length >= 6;

  async function submit() {
    setError("");
    if (!storeName.trim()) { setError("Please enter your store name."); return; }
    if (!ownerName.trim()) { setError("Please enter your full name."); return; }
    if (!ownerPhone.trim()) { setError("Please enter your mobile number."); return; }
    if (!logoFile) { setError("A store logo is required."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError("Please enter a valid email address — this is how you'll log in to manage your store."); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    setSaving(true);
    try {
      const authUserId = await signUpOrLinkExisting(email.trim(), password, { role: "store_owner" });

      // If a store already exists with this phone (registered before real
      // login existed), claim it instead of creating a duplicate.
      const { data: claimedId } = await supabase.rpc("claim_legacy_store", { p_phone: ownerPhone.trim() });

      const ext = logoFile.name.split(".").pop() || "jpg";
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: logoErr } = await supabase.storage.from("company-logos").upload(fileName, logoFile);
      if (logoErr) throw logoErr;
      const { data: pub } = supabase.storage.from("company-logos").getPublicUrl(fileName);

      if (claimedId) {
        const { error: updErr } = await supabase.from("stores").update({
          owner_name: ownerName.trim(), email: email.trim(), store_name: storeName.trim(), store_type: storeType,
          logo_url: pub.publicUrl, city: `${city}, ${countryName(country)}`, hours: hours.trim() || null, address: address.trim() || null,
          lat: coords.lat, lng: coords.lng, description: description.trim() || null, status: "active",
        }).eq("id", claimedId);
        if (updErr) throw updErr;
      } else {
        const { error: insertError } = await supabase.from("stores").insert({
          owner_name: ownerName.trim(),
          owner_phone: ownerPhone.trim(),
          auth_user_id: authUserId,
          email: email.trim(),
          store_name: storeName.trim(),
          store_type: storeType,
          logo_url: pub.publicUrl,
          city: `${city}, ${countryName(country)}`,
          hours: hours.trim() || null,
          address: address.trim() || null,
          lat: coords.lat,
          lng: coords.lng,
          description: description.trim() || null,
          status: "active",
        });
        if (insertError) throw insertError;
      }
      const { data: fullProfile } = await supabase.from("stores").select("id, owner_name, owner_phone, store_name, store_type, logo_url, city, hours, description, status, lat, lng, address").eq(claimedId ? "id" : "auth_user_id", claimedId ? claimedId : authUserId).maybeSingle();
      if (onLoggedIn && fullProfile) onLoggedIn({ email: email.trim(), profile: fullProfile });
      navigate("post_marketplace_item");
    } catch (e) {
      setError(e.message || "Couldn't register your store — please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="Register your store" onBack={goBack} />
      <div className="px-5">
        <p className="text-xs mb-2 font-semibold" style={{ color: GREEN }}>STORE LOGO (REQUIRED)</p>
        <div className="flex items-center gap-3 mb-5">
          <button onClick={() => logoInputRef.current?.click()} className="w-20 h-20 rounded-2xl overflow-hidden flex items-center justify-center shrink-0" style={{ background: CARD, border: `1px dashed ${logoPreview ? GOLD : BORDER}` }}>
            {logoPreview ? <img loading="lazy" decoding="async" src={logoPreview} alt="Logo" className="w-full h-full object-cover" /> : <ImageIcon size={22} color={FAINT} />}
          </button>
          <div>
            <button onClick={() => logoInputRef.current?.click()} className="text-xs font-semibold" style={{ color: GOLD }}>{logoPreview ? "Change logo" : "Upload logo"}</button>
            <p className="text-[10px] mt-0.5" style={{ color: FAINT }}>Square image works best</p>
          </div>
          <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoSelected} />
        </div>

        <div className="flex flex-col gap-3 mb-4">
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <ShoppingBag size={14} color={GOLD} />
            <input value={storeName} onChange={(e) => setStoreName(e.target.value)} placeholder="Store name" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          <div className="rounded-xl px-4 py-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <select value={storeType} onChange={(e) => setStoreType(e.target.value)} className="bg-transparent outline-none text-sm w-full py-2.5" style={{ color: TEXT }}>
              {STORE_TYPES.map((t) => <option key={t} value={t} style={{ background: CARD }}>{t}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <User size={14} color={GOLD} />
            <input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="Your full name" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <Phone size={14} color={GOLD} />
            <input value={ownerPhone} onChange={(e) => setOwnerPhone(e.target.value)} placeholder="Mobile number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${GOLD}` }}>
            <Mail size={14} color={GOLD} />
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email — used to log in" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${GOLD}` }}>
            <Key size={14} color={GOLD} />
            <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 6 characters)" type="password" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          <p className="text-[10px] -mt-2" style={{ color: FAINT }}>This becomes your real login — only you, signed in, can ever post to or edit this store.</p>
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <MapPin size={14} color={GOLD} />
            <select value={city} onChange={(e) => { setCity(e.target.value); setCoords(cityCoords(e.target.value)); }} aria-label="City" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }}>{countryCities(country).map((c)=><option key={c} value={c} style={{ background: CARD }}>{c}, {countryName(country)}</option>)}</select>
          </div>
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <MapPin size={14} color={GREEN} />
            <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Exact address / building" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          <div className="flex items-center justify-between -mt-1">
            <p className="text-[10px]" style={{ color: FAINT }}>Drag the pin to your exact location</p>
            <button onClick={useMyLocationForStore} disabled={locating} className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: GOLD }}>
              <Navigation size={12} /> {locating ? "Detecting…" : "Use my current location"}
            </button>
          </div>
          {locError && <p className="text-[11px]" style={{ color: "#C0755B" }}>{locError}</p>}
          <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${BORDER}` }}>
            <PinMapPicker coords={coords} onMove={onStorePinMove} height={170} />
          </div>
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <Clock size={14} color={GOLD} />
            <input value={hours} onChange={(e) => setHours(e.target.value)} placeholder="Opening hours (e.g. 9 AM – 11 PM)" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          <div className="rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="About your store (optional)" rows={3} className="bg-transparent outline-none text-sm w-full resize-y" style={{ color: TEXT }} />
          </div>
        </div>

        {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
        <button onClick={submit} disabled={!can || saving} className="w-full mb-6 rounded-full py-3 text-sm font-semibold" style={{ background: can && !saving ? GOLD : BORDER, color: can && !saving ? BG : "#5C736D" }}>
          {saving ? "Registering…" : "Register store"}
        </button>
      </div>
    </div>
  );
}

/* ---------- REGISTERED STORES DIRECTORY ---------- */
/* ---------- STORE LOGIN (returning owners) ---------- */
/* ---------- STORE DASHBOARD (real login required) ---------- */
function StoreDashboard({ goBack, navigate, currentStore, onLogout }) {
  const store = currentStore?.profile;
  const [items, setItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [tab, setTab] = useState("items"); // "items" | "orders"

  async function loadItems() {
    if (!store?.id) return;
    const { data } = await supabase.from("marketplace_listings").select("*").eq("store_id", store.id).order("created_at", { ascending: false });
    setItems(data || []);
    setLoadingItems(false);
  }
  async function loadOrders() {
    if (!store?.id) return;
    const { data } = await supabase.from("store_orders").select("*").eq("store_id", store.id).order("created_at", { ascending: false });
    setOrders(data || []);
    setLoadingOrders(false);
  }
  useEffect(() => { loadItems(); loadOrders(); }, [store?.id]);

  async function deleteItem(id) {
    if (!confirm("Delete this listing permanently?")) return;
    await supabase.from("marketplace_listings").delete().eq("id", id);
    loadItems();
  }

  const ORDER_STAGES = ["placed", "preparing", "out_for_delivery", "delivered"];
  async function advanceOrder(order) {
    const idx = ORDER_STAGES.indexOf(order.status);
    const next = ORDER_STAGES[Math.min(idx + 1, ORDER_STAGES.length - 1)];
    await supabase.from("store_orders").update({ status: next }).eq("id", order.id);
    loadOrders();
  }
  async function cancelOrder(id) {
    if (!confirm("Cancel this order?")) return;
    await supabase.from("store_orders").update({ status: "cancelled" }).eq("id", id);
    loadOrders();
  }

  if (!store) {
    return (
      <div style={{ color: TEXT }}>
        <Header title="Store dashboard" onBack={goBack} />
        <div className="px-5 flex flex-col items-center text-center py-10">
          <ShoppingBag size={32} color={FAINT} />
          <p className="text-sm font-semibold mt-3">Not logged in</p>
          <button onClick={() => navigate("store_login")} className="w-full mt-6 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>Log in to my store</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title={store.store_name} onBack={goBack} right={
        <button onClick={onLogout} className="text-xs font-semibold" style={{ color: "#C0755B" }}>Log out</button>
      } />
      <div className="px-5">
        <div className="rounded-2xl px-4 py-4 mb-5 flex items-center gap-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0 flex items-center justify-center" style={{ background: BORDER }}>
            {store.logo_url ? <img loading="lazy" decoding="async" src={store.logo_url} alt={store.store_name} className="w-full h-full object-cover" /> : <ShoppingBag size={20} color={FAINT} />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">{store.store_name}</p>
            <p className="text-[11px] mt-0.5" style={{ color: GOLD }}>{store.store_type}</p>
            <p className="text-[10px] mt-0.5" style={{ color: FAINT }}>{store.city}{store.hours ? ` · ${store.hours}` : ""}</p>
          </div>
          <button onClick={() => setEditingProfile(true)} className="shrink-0 px-3 py-2 rounded-full text-[11px] font-semibold" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>Edit</button>
        </div>

        <div className="flex gap-2 mb-5">
          <button onClick={() => setTab("items")} className="flex-1 rounded-full py-2 text-xs font-semibold" style={{ background: tab === "items" ? GOLD : CARD, color: tab === "items" ? BG : MUTE, border: tab === "items" ? "none" : `1px solid ${BORDER}` }}>Items ({items.length})</button>
          <button onClick={() => setTab("orders")} className="flex-1 rounded-full py-2 text-xs font-semibold" style={{ background: tab === "orders" ? GOLD : CARD, color: tab === "orders" ? BG : MUTE, border: tab === "orders" ? "none" : `1px solid ${BORDER}` }}>Orders ({orders.filter((o) => o.status !== "delivered" && o.status !== "cancelled").length})</button>
        </div>

        {tab === "items" && (
          <>
            <button onClick={() => navigate("post_marketplace_item")} className="w-full mb-4 flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>
              <Plus size={14} /> Add item
            </button>
            {loadingItems ? (
              <div className="flex justify-center py-10"><SearchingAnimation /></div>
            ) : items.length === 0 ? (
              <EmptyState icon={ShoppingBag} title="No items yet" subtitle="Items you post will show up here." />
            ) : (
              <div className="flex flex-col gap-2 pb-6">
                {items.map((it) => (
                  <div key={it.id} className="rounded-xl px-4 py-3 flex items-center gap-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                    <img loading="lazy" decoding="async" src={it.image_url || "https://images.pexels.com/photos/5957/pexels-photo-5957.jpeg?auto=compress&cs=tinysrgb&w=600"} alt={it.title} className="w-12 h-12 rounded-lg object-cover shrink-0" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{it.title}</p>
                      <p className="text-[11px]" style={{ color: GOLD }}>{it.price} SAR · <span style={{ color: FAINT }}>{it.status}</span></p>
                    </div>
                    <button onClick={() => setEditItem({ id: it.id, table: "marketplace_listings", raw: it })} className="px-2.5 py-1.5 rounded-full text-[10px] font-semibold shrink-0" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>Edit</button>
                    <button onClick={() => deleteItem(it.id)} className="px-2.5 py-1.5 rounded-full text-[10px] font-semibold shrink-0" style={{ background: "rgba(192,117,91,0.14)", color: "#C0755B" }}>Delete</button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === "orders" && (
          loadingOrders ? (
            <div className="flex justify-center py-10"><SearchingAnimation /></div>
          ) : orders.length === 0 ? (
            <EmptyState icon={Route} title="No orders yet" subtitle="Orders customers place will show up here." />
          ) : (
            <div className="flex flex-col gap-2 pb-6">
              {orders.map((o) => {
                const prog = statusProgress(o.status);
                const isDone = o.status === "delivered" || o.status === "cancelled";
                return (
                  <div key={o.id} className="rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold">{o.customer_name}</p>
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold" style={{ background: `${prog.color}22`, color: prog.color }}>{prog.label}</span>
                    </div>
                    <a href={`tel:${o.customer_phone}`} className="text-[11px] flex items-center gap-1.5 mt-1" style={{ color: GREEN }}><Phone size={10} /> {o.customer_phone}</a>
                    {o.delivery_address && <p className="text-[11px] mt-1 flex items-center gap-1.5" style={{ color: FAINT }}><MapPin size={10} /> {o.delivery_address}</p>}
                    <div className="mt-2 pt-2" style={{ borderTop: `1px solid ${BORDER}` }}>
                      {(o.items || []).map((it, i) => (
                        <p key={i} className="text-[11px]" style={{ color: MUTE }}>{it.title} × {it.qty} — {it.price * it.qty} SAR</p>
                      ))}
                      <p className="text-xs font-semibold mt-1" style={{ color: GOLD }}>Total: {o.total} SAR</p>
                    </div>
                    {!isDone && (
                      <div className="flex gap-2 mt-3">
                        <button onClick={() => advanceOrder(o)} className="flex-1 rounded-full py-2 text-[11px] font-semibold" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>
                          Mark as {ORDER_STAGES[Math.min(ORDER_STAGES.indexOf(o.status) + 1, 3)].replace(/_/g, " ")}
                        </button>
                        <button onClick={() => cancelOrder(o.id)} className="px-4 rounded-full py-2 text-[11px] font-semibold" style={{ background: "rgba(192,117,91,0.14)", color: "#C0755B" }}>Cancel</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>

      {editingProfile && (
        <EditActivityItemModal
          item={{ id: store.id, table: "stores", raw: store }}
          onClose={() => setEditingProfile(false)}
          onSaved={() => { setEditingProfile(false); window.location.reload(); }}
        />
      )}
      {editItem && (
        <EditActivityItemModal item={editItem} onClose={() => setEditItem(null)} onSaved={() => { setEditItem(null); loadItems(); }} />
      )}
    </div>
  );
}

/* ---------- AGENT LOGIN ---------- */
function AgentLoginScreen({ goBack, navigate, onLoggedIn }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function login() {
    setError("");
    if (!email.trim() || !password) { setError("Please enter your email and password."); return; }
    setLoading(true);
    try {
      const { error: loginError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (loginError) throw loginError;
      const { data: { user } } = await supabase.auth.getUser();
      const { data: agent } = await supabase.from("agents").select("*").eq("auth_user_id", user.id).maybeSingle();
      if (!agent) throw new Error("No agent account is linked to this login yet.");
      if (onLoggedIn) onLoggedIn(agent);
      navigate("agent_dashboard");
    } catch (e) {
      setError(e.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="Agent login" onBack={goBack} />
      <div className="px-5">
        <div className="flex flex-col gap-3 mb-4">
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <Mail size={14} color={GOLD} />
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} autoFocus />
          </div>
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <Key size={14} color={GOLD} />
            <input value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && login()} placeholder="Password" type="password" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
        </div>
        {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
        <button onClick={login} disabled={loading} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: loading ? BORDER : GOLD, color: loading ? "#5C736D" : BG }}>
          {loading ? "Logging in…" : "Log in"}
        </button>
        <button onClick={() => navigate("register_agent")} className="w-full mt-3 rounded-full py-3 text-sm font-semibold" style={{ background: "transparent", color: MUTE }}>Don't have one yet? Become an agent</button>
      </div>
    </div>
  );
}

/* ---------- AGENT DASHBOARD ---------- */
function AgentDashboard({ goBack, currentAgent, onLogout }) {
  const [referrals, setReferrals] = useState({ restaurants: [], companies: [], logistics: [] });
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadReferrals() {
      if (!currentAgent?.id) return;
      const [{ data: restaurants }, { data: companies }, { data: logistics }] = await Promise.all([
        supabase.from("restaurants").select("id, name, status, city, created_at, agent_commission_rate").eq("agent_id", currentAgent.id).order("created_at", { ascending: false }),
        supabase.from("companies").select("id, name, status, created_at, agent_commission_rate").eq("agent_id", currentAgent.id).order("created_at", { ascending: false }),
        supabase.from("logistics_companies").select("id, company_name, status, city, created_at, agent_commission_rate").eq("agent_id", currentAgent.id).order("created_at", { ascending: false }),
      ]);
      setReferrals({ restaurants: restaurants || [], companies: companies || [], logistics: logistics || [] });
      setLoading(false);
    }
    loadReferrals();
  }, [currentAgent?.id]);

  function copyCode() {
    navigator.clipboard?.writeText(currentAgent.referral_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const allReferrals = [
    ...referrals.restaurants.map((r) => ({ ...r, displayName: r.name, kind: "Restaurant" })),
    ...referrals.companies.map((r) => ({ ...r, displayName: r.name, kind: "Transport company" })),
    ...referrals.logistics.map((r) => ({ ...r, displayName: r.company_name, kind: "Cargo company" })),
  ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const activeCount = allReferrals.filter((r) => r.status === "active").length;

  return (
    <div style={{ color: TEXT }}>
      <Header title="Agent dashboard" onBack={goBack} />
      <div className="px-5">
        <div className="rounded-2xl px-5 py-5 mb-5" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <p className="text-xs font-semibold" style={{ color: GREEN }}>WELCOME, {currentAgent?.full_name?.toUpperCase()}</p>
          <p className="text-[11px] mt-1 mb-3" style={{ color: FAINT }}>Share your code with restaurants and companies — every partner who signs up with it is linked to you.</p>
          <div className="flex items-center justify-between rounded-xl px-4 py-3" style={{ background: BG, border: `1px dashed ${GOLD}` }}>
            <span className="text-sm font-bold tracking-wider" style={{ color: GOLD }}>{currentAgent?.referral_code}</span>
            <button onClick={copyCode} className="text-[11px] font-semibold px-3 py-1.5 rounded-full" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl px-4 py-3 mb-6" style={{ background: "rgba(217,166,83,0.10)", border: `1px solid rgba(217,166,83,0.3)` }}>
          <Info size={14} color={GOLD} className="shrink-0 mt-0.5" />
          <p className="text-[11px] leading-relaxed" style={{ color: MUTE }}>SayyaraDrive doesn't charge commission and doesn't pay agents directly. This dashboard tracks who you've referred — any commission arrangement with a restaurant or company is between you and them.</p>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="rounded-2xl px-4 py-4 text-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-xl font-bold" style={{ color: GOLD }}>{allReferrals.length}</p>
            <p className="text-[10px] mt-1" style={{ color: FAINT }}>Total referred</p>
          </div>
          <div className="rounded-2xl px-4 py-4 text-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-xl font-bold" style={{ color: GREEN }}>{activeCount}</p>
            <p className="text-[10px] mt-1" style={{ color: FAINT }}>Active</p>
          </div>
        </div>

        <p className="text-xs font-semibold mb-3" style={{ color: GREEN }}>YOUR REFERRALS</p>
        {loading ? (
          <p className="text-[12px]" style={{ color: FAINT }}>Loading…</p>
        ) : allReferrals.length === 0 ? (
          <div className="rounded-2xl px-5 py-8 text-center mb-6" style={{ background: CARD, border: `1px dashed ${BORDER}` }}>
            <Users2 size={22} color={FAINT} className="mx-auto mb-2" />
            <p className="text-[12px]" style={{ color: FAINT }}>No referrals yet. Share your code with a restaurant or company owner when they sign up.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2 mb-6">
            {allReferrals.map((r) => (
              <div key={`${r.kind}-${r.id}`} className="flex items-center justify-between rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{r.displayName}</p>
                  <p className="text-[10px] mt-0.5" style={{ color: FAINT }}>{r.kind}{r.city ? ` · ${r.city}` : ""}</p>
                </div>
                <span className="shrink-0 text-[9px] font-semibold px-2 py-1 rounded-full" style={{ background: r.status === "active" ? "rgba(91,143,212,0.16)" : "rgba(217,166,83,0.14)", color: r.status === "active" ? GREEN : GOLD }}>
                  {r.status === "active" ? "Active" : r.status}
                </span>
              </div>
            ))}
          </div>
        )}

        <button onClick={onLogout} className="w-full flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold mb-8" style={{ background: "#C0755B", color: "#fff" }}>
          <LogOut size={15} /> Sign out
        </button>
      </div>
    </div>
  );
}

/* ---------- ADMIN: EARNINGS TOGGLE ---------- */
function AdminEarningsToggle({ goBack }) {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    supabase.from("app_settings").select("earnings_enabled").eq("id", true).maybeSingle().then(({ data }) => {
      setEnabled(!!data?.earnings_enabled);
      setLoading(false);
    });
  }, []);

  async function toggle() {
    setSaving(true);
    const next = !enabled;
    const { error } = await supabase.from("app_settings").update({ earnings_enabled: next, updated_at: new Date().toISOString() }).eq("id", true);
    if (!error) setEnabled(next);
    setSaving(false);
    setConfirming(false);
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="Earnings" onBack={goBack} />
      <div className="px-5">
        <div className="rounded-2xl px-5 py-5 mb-5" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold">Real payment methods</p>
            <span className="text-[9px] font-semibold px-2 py-1 rounded-full" style={{ background: enabled ? "rgba(91,143,212,0.16)" : "rgba(217,166,83,0.14)", color: enabled ? GREEN : GOLD }}>
              {loading ? "…" : enabled ? "ON" : "OFF"}
            </span>
          </div>
          <p className="text-[12px] leading-relaxed mb-4" style={{ color: MUTE }}>
            When this is off, checkout only offers <b>Cash</b> — payments stay cash-only for now. Turning this on unlocks the Card, Apple Pay, and STC Pay options across every checkout screen platform-wide.
          </p>
          <div className="flex items-start gap-2.5 rounded-xl px-4 py-3 mb-4" style={{ background: "rgba(217,166,83,0.10)", border: `1px solid rgba(217,166,83,0.3)` }}>
            <Info size={14} color={GOLD} className="shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed" style={{ color: MUTE }}>
              This switch alone doesn't process real charges — Card, Apple Pay, and STC Pay will still show as placeholders until a real payment gateway (like Moyasar or Tap) is integrated. Flip this on only once that's ready.
            </p>
          </div>
          {!confirming ? (
            <button onClick={() => setConfirming(true)} disabled={loading || saving} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: enabled ? "#C0755B" : GOLD, color: enabled ? "#fff" : BG }}>
              {enabled ? "Turn off — back to Cash only" : "Turn on earnings"}
            </button>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="text-[12px] text-center mb-1" style={{ color: MUTE }}>Are you sure? This affects every checkout on the platform.</p>
              <button onClick={toggle} disabled={saving} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: enabled ? "#C0755B" : GOLD, color: enabled ? "#fff" : BG }}>
                {saving ? "Saving…" : enabled ? "Yes, turn off" : "Yes, turn on"}
              </button>
              <button onClick={() => setConfirming(false)} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Cancel</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- BUSINESS LOGIN (restaurants & cargo companies) ---------- */
function BusinessLoginScreen({ goBack, navigate, businessType, onLoggedIn }) {
  const config = {
    restaurant: { table: "restaurants", nameField: "name", label: "restaurant", registerRoute: "register_food", dashboard: "restaurant_dashboard" },
    logistics_company: { table: "logistics_companies", nameField: "company_name", label: "cargo company", registerRoute: "register_logistics_company", dashboard: "cargo_company_dashboard" },
    car_owner: { table: "rental_listings", nameField: "model", label: "car listing", registerRoute: "register_rental", dashboard: "my_listings" },
    employer: { table: "jobs", nameField: "title", label: "job posting", registerRoute: "jobs", dashboard: "my_listings" },
  }[businessType];
  const { table, nameField, label, registerRoute, dashboard } = config;
  const isProfileType = businessType === "restaurant" || businessType === "logistics_company";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function login() {
    setError("");
    if (!email.trim() || !password) { setError("Please enter your email and password."); return; }
    setLoading(true);
    try {
      const { error: loginError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (loginError) throw loginError;
      const { data: { user } } = await supabase.auth.getUser();
      if (isProfileType) {
        const { data: business } = await supabase.from(table).select("*").eq("auth_user_id", user.id).maybeSingle();
        if (!business) throw new Error(`No ${label} is linked to this account yet.`);
        if (onLoggedIn) onLoggedIn({ email: email.trim(), profile: business, table, nameField });
      } else {
        const { data: rows } = await supabase.from(table).select("*").eq("auth_user_id", user.id);
        if (!rows || rows.length === 0) throw new Error(`No ${label} is linked to this account yet.`);
        if (onLoggedIn) onLoggedIn({ email: email.trim(), rows, table, nameField });
      }
      navigate(dashboard);
    } catch (e) {
      setError(e.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title={`${label.charAt(0).toUpperCase() + label.slice(1)} login`} onBack={goBack} />
      <div className="px-5">
        <div className="flex flex-col gap-3 mb-4">
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <Mail size={14} color={GOLD} />
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} autoFocus />
          </div>
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <Key size={14} color={GOLD} />
            <input value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && login()} placeholder="Password" type="password" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
        </div>
        {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
        <button onClick={login} disabled={loading} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: loading ? BORDER : GOLD, color: loading ? "#5C736D" : BG }}>
          {loading ? "Logging in…" : "Log in"}
        </button>
        <button onClick={() => navigate(registerRoute)} className="w-full mt-3 rounded-full py-3 text-sm font-semibold" style={{ background: "transparent", color: MUTE }}>Don't have one yet?</button>
      </div>
    </div>
  );
}

/* ---------- BUSINESS DASHBOARD (restaurants & cargo companies, real login required) ---------- */
function BusinessDashboard({ goBack, navigate, currentBusiness, onLogout }) {
  const [editing, setEditing] = useState(false);
  const [menuItems, setMenuItems] = useState([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [showAddItem, setShowAddItem] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [cargoVehicles, setCargoVehicles] = useState([]);
  const [loadingVehicles, setLoadingVehicles] = useState(true);
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [cargoTab, setCargoTab] = useState("requests"); // "requests" | "vehicles"
  const [parcelRequests, setParcelRequests] = useState([]);
  const [loadingParcels, setLoadingParcels] = useState(true);

  const profile = currentBusiness?.profile;
  const isRestaurant = currentBusiness?.table === "restaurants";
  const isCargoCompany = currentBusiness?.table === "logistics_companies";

  async function loadMenu() {
    if (!profile?.id || !isRestaurant) return;
    setLoadingMenu(true);
    const { data } = await supabase.from("menu_items").select("*").eq("restaurant_id", profile.id).order("created_at", { ascending: false });
    setMenuItems(data || []);
    setLoadingMenu(false);
  }
  useEffect(() => { loadMenu(); }, [profile?.id]);

  async function loadCargoVehicles() {
    if (!profile?.id || !isCargoCompany) return;
    setLoadingVehicles(true);
    const { data } = await supabase.from("cargo_vehicles").select("*").eq("logistics_company_id", profile.id).order("created_at", { ascending: false });
    setCargoVehicles(data || []);
    setLoadingVehicles(false);
  }
  useEffect(() => { loadCargoVehicles(); }, [profile?.id]);

  async function loadParcelRequests() {
    if (!profile?.id || !isCargoCompany) return;
    setLoadingParcels(true);
    const { data } = await supabase.from("logistics_parcels").select("*").eq("logistics_company_id", profile.id).order("created_at", { ascending: false });
    setParcelRequests(data || []);
    setLoadingParcels(false);
  }
  useEffect(() => { loadParcelRequests(); }, [profile?.id]);

  const PARCEL_STAGES = ["requested", "accepted", "picked_up", "in_transit", "delivered"];
  async function advanceParcel(p) {
    const idx = PARCEL_STAGES.indexOf(p.status);
    const next = PARCEL_STAGES[Math.min(idx + 1, PARCEL_STAGES.length - 1)];
    await supabase.from("logistics_parcels").update({ status: next }).eq("id", p.id);
    loadParcelRequests();
  }
  async function cancelParcel(id) {
    if (!confirm("Cancel this request?")) return;
    await supabase.from("logistics_parcels").update({ status: "cancelled" }).eq("id", id);
    loadParcelRequests();
  }

  async function deleteItem(id) {
    if (!confirm("Delete this menu item permanently?")) return;
    await supabase.from("menu_items").delete().eq("id", id);
    loadMenu();
  }

  async function deleteCargoVehicle(id) {
    if (!confirm("Remove this vehicle permanently?")) return;
    await supabase.from("cargo_vehicles").delete().eq("id", id);
    loadCargoVehicles();
  }

  if (!currentBusiness?.profile) {
    return (
      <div style={{ color: TEXT }}>
        <Header title="Dashboard" onBack={goBack} />
        <div className="px-5 flex flex-col items-center text-center py-10">
          <Briefcase size={32} color={FAINT} />
          <p className="text-sm font-semibold mt-3">Not logged in</p>
        </div>
      </div>
    );
  }
  const { table, nameField } = currentBusiness;

  return (
    <div style={{ color: TEXT }}>
      <Header title={profile[nameField]} onBack={goBack} right={
        <button onClick={onLogout} className="text-xs font-semibold" style={{ color: "#C0755B" }}>Log out</button>
      } />
      <div className="px-5">
        <div className="rounded-2xl px-4 py-4 mb-5 flex items-center gap-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0 flex items-center justify-center" style={{ background: BORDER }}>
            {profile.logo_url ? <img loading="lazy" decoding="async" src={profile.logo_url} alt="" className="w-full h-full object-cover" /> : (isRestaurant ? <UtensilsCrossed size={20} color={FAINT} /> : <Truck size={20} color={FAINT} />)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">{profile[nameField]}</p>
            <p className="text-[11px] mt-0.5" style={{ color: FAINT }}>{isRestaurant ? profile.cuisine : profile.service_area} · {profile.city}</p>
          </div>
          <button onClick={() => setEditing(true)} className="shrink-0 px-3 py-2 rounded-full text-[11px] font-semibold" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>Edit</button>
        </div>

        {isRestaurant ? (
          <>
            <button onClick={() => setShowAddItem(true)} className="w-full mb-4 flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>
              <Plus size={14} /> Add menu item
            </button>
            {loadingMenu ? (
              <div className="flex justify-center py-10"><SearchingAnimation /></div>
            ) : menuItems.length === 0 ? (
              <EmptyState icon={UtensilsCrossed} title="No menu items yet" subtitle="Add your first item so customers can see and order it." />
            ) : (
              <div className="flex flex-col gap-2 pb-6">
                {menuItems.map((m) => (
                  <div key={m.id} className="rounded-xl px-4 py-3 flex items-center gap-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                    {m.photo_url ? (
                      <img loading="lazy" decoding="async" src={m.photo_url} alt={m.name} className="w-12 h-12 rounded-lg object-cover shrink-0" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                    ) : (
                      <div className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0" style={{ background: BORDER }}><UtensilsCrossed size={16} color={FAINT} /></div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{m.name}</p>
                      <p className="text-[11px]" style={{ color: GOLD }}>{m.price} SAR · <span style={{ color: FAINT }}>{m.category}{m.status !== "active" ? ` · ${m.status}` : ""}</span></p>
                    </div>
                    <button onClick={() => setEditingItem(m)} className="px-2.5 py-1.5 rounded-full text-[10px] font-semibold shrink-0" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>Edit</button>
                    <button onClick={() => deleteItem(m.id)} className="px-2.5 py-1.5 rounded-full text-[10px] font-semibold shrink-0" style={{ background: "rgba(192,117,91,0.14)", color: "#C0755B" }}>Delete</button>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : isCargoCompany ? (
          <>
            <div className="flex gap-2 mb-4">
              <button onClick={() => setCargoTab("requests")} className="flex-1 rounded-full py-2 text-xs font-semibold" style={{ background: cargoTab === "requests" ? GOLD : CARD, color: cargoTab === "requests" ? BG : MUTE, border: cargoTab === "requests" ? "none" : `1px solid ${BORDER}` }}>
                Requests ({parcelRequests.filter((p) => !["delivered", "cancelled"].includes(p.status)).length})
              </button>
              <button onClick={() => setCargoTab("vehicles")} className="flex-1 rounded-full py-2 text-xs font-semibold" style={{ background: cargoTab === "vehicles" ? GOLD : CARD, color: cargoTab === "vehicles" ? BG : MUTE, border: cargoTab === "vehicles" ? "none" : `1px solid ${BORDER}` }}>
                Vehicles ({cargoVehicles.length})
              </button>
            </div>

            {cargoTab === "requests" && (
              loadingParcels ? (
                <div className="flex justify-center py-10"><SearchingAnimation /></div>
              ) : parcelRequests.length === 0 ? (
                <EmptyState icon={Package} title="No requests yet" subtitle="Pickup requests customers send you will show up here." />
              ) : (
                <div className="flex flex-col gap-2 pb-6">
                  {parcelRequests.map((p) => {
                    const isDone = ["delivered", "cancelled"].includes(p.status);
                    return (
                      <div key={p.id} className="rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-semibold">{p.sender_name || "Customer"}</p>
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold" style={{ background: `${statusProgress(p.status).color}22`, color: statusProgress(p.status).color }}>{p.status}</span>
                        </div>
                        {p.sender_phone && <a href={`tel:${p.sender_phone}`} className="text-[11px] flex items-center gap-1.5 mt-1" style={{ color: GREEN }}><Phone size={10} /> {p.sender_phone}</a>}
                        <p className="text-[11px] mt-1.5 flex items-start gap-1.5" style={{ color: FAINT }}><MapPin size={10} className="mt-0.5 shrink-0" /> {p.pickup_address} → {p.dropoff_address}</p>
                        <p className="text-[11px] mt-1" style={{ color: MUTE }}>{p.parcel_size} parcel · <span style={{ color: GOLD }}>{p.price} SAR</span></p>
                        {!isDone && (
                          <div className="flex gap-2 mt-3">
                            <button onClick={() => advanceParcel(p)} className="flex-1 rounded-full py-2 text-[11px] font-semibold" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>
                              Mark as {PARCEL_STAGES[Math.min(PARCEL_STAGES.indexOf(p.status) + 1, 4)].replace(/_/g, " ")}
                            </button>
                            <button onClick={() => cancelParcel(p.id)} className="px-4 rounded-full py-2 text-[11px] font-semibold" style={{ background: "rgba(192,117,91,0.14)", color: "#C0755B" }}>Cancel</button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )
            )}

            {cargoTab === "vehicles" && (
              <>
                <button onClick={() => setShowAddVehicle(true)} className="w-full mb-4 flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>
                  <Plus size={14} /> Add vehicle
                </button>
                {loadingVehicles ? (
                  <div className="flex justify-center py-10"><SearchingAnimation /></div>
                ) : cargoVehicles.length === 0 ? (
                  <EmptyState icon={Truck} title="No vehicles yet" subtitle="Add your vans and trucks so customers can see your fleet." />
                ) : (
                  <div className="flex flex-col gap-2 pb-6">
                    {cargoVehicles.map((v) => (
                      <div key={v.id} className="rounded-xl px-4 py-3 flex items-center gap-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                        {v.photo_urls?.[0] ? (
                          <img loading="lazy" decoding="async" src={v.photo_urls[0]} alt={v.plate_number} className="w-12 h-12 rounded-lg object-cover shrink-0" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                        ) : (
                          <div className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0" style={{ background: BORDER }}><Truck size={16} color={FAINT} /></div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold truncate">{v.model || "Vehicle"} · {v.category}</p>
                          <p className="text-[11px]" style={{ color: FAINT }}>{v.plate_number} · {v.driver_name || "Unassigned"}</p>
                        </div>
                        <button onClick={() => setEditingVehicle(v)} className="px-2.5 py-1.5 rounded-full text-[10px] font-semibold shrink-0" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>Edit</button>
                        <button onClick={() => deleteCargoVehicle(v.id)} className="px-2.5 py-1.5 rounded-full text-[10px] font-semibold shrink-0" style={{ background: "rgba(192,117,91,0.14)", color: "#C0755B" }}>Delete</button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        ) : (
          <p className="text-xs" style={{ color: FAINT }}>Fleet and route management can be added here next.</p>
        )}
      </div>
      {(showAddVehicle || editingVehicle) && (
        <CargoVehicleFormModal
          logisticsCompanyId={profile.id}
          vehicle={editingVehicle}
          onClose={() => { setShowAddVehicle(false); setEditingVehicle(null); }}
          onSaved={() => { setShowAddVehicle(false); setEditingVehicle(null); loadCargoVehicles(); }}
        />
      )}
      {(showAddItem || editingItem) && (
        <MenuItemFormModal
          restaurantId={profile.id}
          item={editingItem}
          onClose={() => { setShowAddItem(false); setEditingItem(null); }}
          onSaved={() => { setShowAddItem(false); setEditingItem(null); loadMenu(); }}
        />
      )}
      {editing && (
        <EditActivityItemModal
          item={{ id: profile.id, table, raw: profile }}
          onClose={() => setEditing(false)}
          onSaved={() => { setEditing(false); window.location.reload(); }}
        />
      )}
    </div>
  );
}

/* ---------- MY LISTINGS (car owners & employers, real login) ---------- */
function MyListingsScreen({ goBack, currentListings }) {
  const [rows, setRows] = useState(currentListings?.rows || []);
  const [editItem, setEditItem] = useState(null);
  if (!currentListings) {
    return (
      <div style={{ color: TEXT }}>
        <Header title="My Listings" onBack={goBack} />
        <div className="px-5 flex flex-col items-center text-center py-10">
          <Route size={32} color={FAINT} />
          <p className="text-sm font-semibold mt-3">Not logged in</p>
        </div>
      </div>
    );
  }
  const { table, nameField } = currentListings;

  async function deleteRow(id) {
    if (!confirm("Delete this permanently?")) return;
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (!error) setRows((prev) => prev.filter((r) => r.id !== id));
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="My Listings" onBack={goBack} />
      <div className="px-5 flex flex-col gap-2 pb-6">
        {rows.length === 0 ? (
          <EmptyState icon={Route} title="Nothing here" subtitle="Your listings will show up here." />
        ) : rows.map((r) => (
          <div key={r.id} className="rounded-xl px-4 py-3 flex items-center justify-between" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-sm font-semibold">{r[nameField]}</p>
            <div className="flex gap-2">
              <button onClick={() => setEditItem({ id: r.id, table, raw: r })} className="px-3 py-1.5 rounded-full text-[11px] font-semibold" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>Edit</button>
              <button onClick={() => deleteRow(r.id)} className="px-3 py-1.5 rounded-full text-[11px] font-semibold" style={{ background: "rgba(192,117,91,0.14)", color: "#C0755B" }}>Delete</button>
            </div>
          </div>
        ))}
      </div>
      {editItem && <EditActivityItemModal item={editItem} onClose={() => setEditItem(null)} onSaved={() => setEditItem(null)} />}
    </div>
  );
}

/* ---------- MENU ITEM FORM (add/edit, with photo upload) ---------- */
function MenuItemFormModal({ restaurantId, item, onClose, onSaved }) { const currency=countryCurrency(useCountry());
  const [name, setName] = useState(item?.name || "");
  const [description, setDescription] = useState(item?.description || "");
  const [price, setPrice] = useState(item?.price != null ? String(item.price) : "");
  const [category, setCategory] = useState(item?.category || "Mains");
  const [status, setStatus] = useState(item?.status || "active");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(item?.photo_url || null);
  const photoInputRef = useRef(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const isEdit = !!item;

  function handlePhotoSelected(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    e.target.value = "";
  }

  async function save() {
    setError("");
    if (!name.trim()) { setError("Please enter a name."); return; }
    if (!price || Number(price) <= 0) { setError("Please enter a valid price."); return; }
    setSaving(true);
    try {
      let photoUrl = item?.photo_url || null;
      if (photoFile) {
        const ext = photoFile.name.split(".").pop() || "jpg";
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage.from("menu-photos").upload(fileName, photoFile);
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from("menu-photos").getPublicUrl(fileName);
        photoUrl = pub.publicUrl;
      }
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        price: Number(price),
        category,
        status,
        photo_url: photoUrl,
      };
      if (isEdit) {
        const { error: updErr } = await supabase.from("menu_items").update(payload).eq("id", item.id);
        if (updErr) throw updErr;
      } else {
        const { error: insErr } = await supabase.from("menu_items").insert({ ...payload, restaurant_id: restaurantId });
        if (insErr) throw insErr;
      }
      onSaved();
    } catch (e) {
      setError(e.message || "Couldn't save this item — please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ background: "rgba(0,0,0,0.6)" }} onClick={onClose}>
      <div className="w-full max-w-md rounded-t-3xl p-5 max-h-[85vh] overflow-y-auto" style={{ background: CARD, border: `1px solid ${BORDER}` }} onClick={(e) => e.stopPropagation()}>
        <p className="text-sm font-semibold mb-4">{isEdit ? "Edit menu item" : "Add menu item"}</p>

        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => photoInputRef.current?.click()} className="w-16 h-16 rounded-xl overflow-hidden flex items-center justify-center shrink-0" style={{ background: BG, border: `1px dashed ${BORDER}` }}>
            {photoPreview ? <img loading="lazy" decoding="async" src={photoPreview} alt="" className="w-full h-full object-cover" /> : <ImageIcon size={18} color={FAINT} />}
          </button>
          <button onClick={() => photoInputRef.current?.click()} className="text-xs font-semibold" style={{ color: GOLD }}>{photoPreview ? "Change photo" : "Add photo"}</button>
          <input ref={photoInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoSelected} />
        </div>

        <div className="flex flex-col gap-3 mb-4">
          <div className="rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Item name" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          <div className="rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
            <input value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ""))} placeholder={`Price (${currency})`} inputMode="decimal" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          <div className="rounded-xl px-4 py-2" style={{ background: BG, border: `1px solid ${BORDER}` }}>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="bg-transparent outline-none text-sm w-full py-2.5" style={{ color: TEXT }}>
              {["Chef's Picks", "Starters", "Mains", "Sides", "Desserts", "Drinks"].map((c) => <option key={c} value={c} style={{ background: CARD }}>{c}</option>)}
            </select>
          </div>
          <div className="rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description (optional)" rows={3} className="bg-transparent outline-none text-sm w-full resize-y" style={{ color: TEXT }} />
          </div>
          <div className="rounded-xl px-4 py-2" style={{ background: BG, border: `1px solid ${BORDER}` }}>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="bg-transparent outline-none text-sm w-full py-2.5" style={{ color: TEXT }}>
              <option value="active" style={{ background: CARD }}>Active</option>
              <option value="hidden" style={{ background: CARD }}>Hidden (out of stock)</option>
            </select>
          </div>
        </div>

        {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Cancel</button>
          <button onClick={save} disabled={saving} className="flex-1 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>{saving ? "Saving…" : "Save"}</button>
        </div>
      </div>
    </div>
  );
}

/* ---------- CARGO VEHICLE FORM (add/edit, with photo upload) ---------- */
function CargoVehicleFormModal({ logisticsCompanyId, vehicle, onClose, onSaved }) {
  const [plateNumber, setPlateNumber] = useState(vehicle?.plate_number || "");
  const [model, setModel] = useState(vehicle?.model || "");
  const [category, setCategory] = useState(vehicle?.category || "Van");
  const [driverName, setDriverName] = useState(vehicle?.driver_name || "");
  const [status, setStatus] = useState(vehicle?.status || "active");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(vehicle?.photo_urls?.[0] || null);
  const photoInputRef = useRef(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const isEdit = !!vehicle;

  function handlePhotoSelected(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    e.target.value = "";
  }

  async function save() {
    setError("");
    if (!plateNumber.trim()) { setError("Please enter a plate number."); return; }
    setSaving(true);
    try {
      let photoUrls = vehicle?.photo_urls || [];
      if (photoFile) {
        const ext = photoFile.name.split(".").pop() || "jpg";
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage.from("cargo-vehicle-photos").upload(fileName, photoFile);
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from("cargo-vehicle-photos").getPublicUrl(fileName);
        photoUrls = [pub.publicUrl];
      }
      const payload = { plate_number: plateNumber.trim(), model: model.trim() || null, category, driver_name: driverName.trim() || null, status, photo_urls: photoUrls };
      if (isEdit) {
        const { error: updErr } = await supabase.from("cargo_vehicles").update(payload).eq("id", vehicle.id);
        if (updErr) throw updErr;
      } else {
        const { error: insErr } = await supabase.from("cargo_vehicles").insert({ ...payload, logistics_company_id: logisticsCompanyId });
        if (insErr) throw insErr;
      }
      onSaved();
    } catch (e) {
      setError(e.message || "Couldn't save this vehicle — please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ background: "rgba(0,0,0,0.6)" }} onClick={onClose}>
      <div className="w-full max-w-md rounded-t-3xl p-5 max-h-[85vh] overflow-y-auto" style={{ background: CARD, border: `1px solid ${BORDER}` }} onClick={(e) => e.stopPropagation()}>
        <p className="text-sm font-semibold mb-4">{isEdit ? "Edit vehicle" : "Add vehicle"}</p>

        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => photoInputRef.current?.click()} className="w-16 h-16 rounded-xl overflow-hidden flex items-center justify-center shrink-0" style={{ background: BG, border: `1px dashed ${BORDER}` }}>
            {photoPreview ? <img loading="lazy" decoding="async" src={photoPreview} alt="" className="w-full h-full object-cover" /> : <ImageIcon size={18} color={FAINT} />}
          </button>
          <button onClick={() => photoInputRef.current?.click()} className="text-xs font-semibold" style={{ color: GOLD }}>{photoPreview ? "Change photo" : "Add photo"}</button>
          <input ref={photoInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoSelected} />
        </div>

        <div className="flex flex-col gap-3 mb-4">
          <div className="rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
            <input value={plateNumber} onChange={(e) => setPlateNumber(e.target.value)} placeholder="Plate number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          <div className="rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
            <input value={model} onChange={(e) => setModel(e.target.value)} placeholder="Vehicle model (e.g. Hyundai H100)" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          <div className="rounded-xl px-4 py-2" style={{ background: BG, border: `1px solid ${BORDER}` }}>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="bg-transparent outline-none text-sm w-full py-2.5" style={{ color: TEXT }}>
              {["Van", "Small Truck", "Large Truck", "Pickup", "Motorcycle", "Refrigerated Truck"].map((c) => <option key={c} value={c} style={{ background: CARD }}>{c}</option>)}
            </select>
          </div>
          <div className="rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
            <input value={driverName} onChange={(e) => setDriverName(e.target.value)} placeholder="Assigned driver (optional)" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          <div className="rounded-xl px-4 py-2" style={{ background: BG, border: `1px solid ${BORDER}` }}>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="bg-transparent outline-none text-sm w-full py-2.5" style={{ color: TEXT }}>
              <option value="active" style={{ background: CARD }}>Active</option>
              <option value="maintenance" style={{ background: CARD }}>In maintenance</option>
            </select>
          </div>
        </div>

        {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Cancel</button>
          <button onClick={save} disabled={saving} className="flex-1 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>{saving ? "Saving…" : "Save"}</button>
        </div>
      </div>
    </div>
  );
}

function StoreLoginScreen({ goBack, navigate, onLoggedIn }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showForgot, setShowForgot] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  async function login() {
    setError("");
    if (!email.trim() || !password) { setError("Please enter your email and password."); return; }
    setLoading(true);
    try {
      const { error: loginError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (loginError) throw loginError;
      const { data: { user } } = await supabase.auth.getUser();
      const { data: store } = await supabase.from("stores").select("id, owner_name, owner_phone, store_name, store_type, logo_url, city, hours, description, status, lat, lng, address").eq("auth_user_id", user.id).maybeSingle();
      if (!store) throw new Error("No store is linked to this account yet.");
      if (onLoggedIn) onLoggedIn({ email: email.trim(), profile: store });
      navigate("store_dashboard");
    } catch (e) {
      setError(e.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address above first.");
      return;
    }
    setLoading(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      });
      if (resetError) throw resetError;
      setResetSent(true);
    } catch (e) {
      setError(e.message || "Couldn't send reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (showForgot) {
    return (
      <div style={{ color: TEXT }}>
        <Header title="Reset password" onBack={() => { setShowForgot(false); setResetSent(false); setError(""); }} />
        <div className="px-5">
          {!resetSent ? (
            <>
              <p className="text-sm mb-4" style={{ color: MUTE }}>Enter your store's email — we'll send a password reset link to it.</p>
              <div className="flex items-center gap-3 rounded-xl px-4 py-3 mb-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <Mail size={14} color={GOLD} />
                <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Store email" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} autoFocus />
              </div>
              {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
              <button onClick={handleForgotPassword} disabled={loading} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: loading ? BORDER : GOLD, color: loading ? "#5C736D" : BG }}>
                {loading ? "Sending…" : "Send reset link"}
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center text-center py-8">
              <CheckCircle2 size={44} color={GREEN} />
              <h2 className="mt-4 text-lg font-semibold">Check your email</h2>
              <p className="mt-1 text-sm" style={{ color: MUTE }}>We sent a password reset link to {email.trim()}. Follow it to set a new password.</p>
              <button onClick={() => { setShowForgot(false); setResetSent(false); }} className="w-full mt-6 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Back to login</button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="Store login" onBack={goBack} />
      <div className="px-5">
        <div className="flex flex-col gap-3 mb-4">
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <Mail size={14} color={GOLD} />
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Store email" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} autoFocus />
          </div>
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <Key size={14} color={GOLD} />
            <input value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && login()} placeholder="Password" type="password" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
        </div>
        <button onClick={() => { setShowForgot(true); setError(""); }} className="text-[12px] mb-3" style={{ color: GOLD }}>Forgot password?</button>
        {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
        <button onClick={login} disabled={loading} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: loading ? BORDER : GOLD, color: loading ? "#5C736D" : BG }}>
          {loading ? "Logging in…" : "Log in"}
        </button>
        <button onClick={() => navigate("register_store")} className="w-full mt-3 rounded-full py-3 text-sm font-semibold" style={{ background: "transparent", color: MUTE }}>Don't have a store? Register one</button>
      </div>
    </div>
  );
}

function RegisteredStoresList({ navigate }) { const country=useCountry();
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openStore, setOpenStore] = useState(null);
  const [query, setQuery] = useState("");
  useEffect(()=>{ setOpenStore(null); },[country]);
  const visibleStores = stores.filter((st)=>inCountry(country,st.city,st.address)&&smartMatch([st.store_name,st.store_type,st.city].join(" "),query));

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data } = await supabase.from("stores").select("id, owner_name, owner_phone, store_name, store_type, logo_url, city, hours, description, status, created_at, lat, lng, address").eq("status", "active").order("created_at", { ascending: false }).limit(1000);
      if (!cancelled) { setStores(data || []); setLoading(false); }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="px-5">
      <button onClick={() => navigate("register_store")} className="w-full mb-2.5 flex items-center justify-between rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${GOLD}` }}>
        <span className="flex items-center gap-2 text-sm font-semibold"><ShoppingBag size={15} color={GOLD} /> Register your store</span>
        <ChevronRight size={14} color={GOLD} />
      </button>
      <button onClick={() => navigate("store_login")} className="w-full mb-4 flex items-center justify-between rounded-xl px-4 py-3" style={{ background: "transparent", border: `1px solid ${BORDER}` }}>
        <span className="flex items-center gap-2 text-sm font-semibold" style={{ color: MUTE }}><Key size={15} color={MUTE} /> Already have a store? Log in</span>
        <ChevronRight size={14} color={MUTE} />
      </button>
      <div className="flex items-center gap-2 rounded-full px-4 py-2.5 mb-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}><Search size={15} color={FAINT} /><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder={`Search stores in ${countryName(country)}...`} className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} /></div>
      {loading ? (
        <div className="flex justify-center py-10"><SearchingAnimation /></div>
      ) : visibleStores.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="No stores yet" subtitle={`Registered stores in ${countryName(country)} will appear here.`} />
      ) : (
        <div className="flex flex-col gap-2 pb-6">
          {visibleStores.map((s) => (
            <button key={s.id} onClick={() => setOpenStore(s)} className="w-full text-left flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0 flex items-center justify-center" style={{ background: BORDER }}>
                {s.logo_url ? <img loading="lazy" decoding="async" src={s.logo_url} alt={s.store_name} className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} /> : <ShoppingBag size={16} color={FAINT} />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{s.store_name}</p>
                <p className="text-[11px] mt-0.5" style={{ color: FAINT }}>{s.store_type} · {s.city}</p>
              </div>
              <ChevronRight size={14} color={FAINT} />
            </button>
          ))}
        </div>
      )}
      {openStore && <StoreProfileModal store={openStore} onClose={() => setOpenStore(null)} />}
    </div>
  );
}

function StoreProfileModal({ store, onClose }) { const currency=countryCurrency(inferCountry(store.city)||inferCountry(store.address)||getSelectedCountry());
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState({}); // itemId -> qty
  const [stage, setStage] = useState("browse"); // "browse" | "checkout" | "confirmed"
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [placing, setPlacing] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [bookingRef, setBookingRef] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data } = await supabase.from("marketplace_listings").select("*").eq("store_id", store.id).eq("status", "active").order("created_at", { ascending: false });
      if (!cancelled) { setItems(data || []); setLoading(false); }
    }
    load();
    return () => { cancelled = true; };
  }, [store.id]);

  const byCategory = items.reduce((acc, i) => {
    const cat = i.category || "Other";
    (acc[cat] = acc[cat] || []).push(i);
    return acc;
  }, {});

  function changeQty(itemId, delta) {
    setCart((prev) => {
      const next = Math.max(0, (prev[itemId] || 0) + delta);
      const updated = { ...prev };
      if (next === 0) delete updated[itemId];
      else updated[itemId] = next;
      return updated;
    });
  }

  const cartItems = Object.entries(cart).map(([id, qty]) => ({ item: items.find((i) => i.id === id), qty })).filter((c) => c.item);
  const cartTotal = cartItems.reduce((s, c) => s + c.item.price * c.qty, 0);
  const cartCount = cartItems.reduce((s, c) => s + c.qty, 0);

  async function placeOrder() {
    setOrderError("");
    if (!customerName.trim() || !customerPhone.trim()) { setOrderError("Please enter your name and mobile number."); return; }
    setPlacing(true);
    const ref = `STORE-${Date.now().toString(36).toUpperCase()}`;
    try {
      const { error } = await supabase.from("store_orders").insert({
        booking_ref: ref,
        store_id: store.id,
        store_name: store.store_name,
        store_phone: store.owner_phone,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        delivery_address: deliveryAddress.trim() || null,
        items: cartItems.map((c) => ({ id: c.item.id, title: c.item.title, price: c.item.price, qty: c.qty })),
        total: cartTotal,
        status: "placed",
        payment_method: paymentMethod,
      });
      if (error) throw error;
      setBookingRef(ref);
      setStage("confirmed");
    } catch (e) {
      setOrderError("Couldn't place your order — please try again.");
    } finally {
      setPlacing(false);
    }
  }

  if (stage === "confirmed") {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto" style={{ background: BG }}>
        <Header title={store.store_name} onBack={onClose} />
        <div className="px-5 pt-8 flex flex-col items-center text-center">
          <CheckCircle2 size={44} color={GREEN} />
          <h2 className="mt-4 text-lg font-semibold">Order placed</h2>
          <p className="text-sm mt-1" style={{ color: MUTE }}>{store.store_name} will prepare your order and follow up on delivery — same as food delivery, tracked start to finish.</p>
          <p className="text-xs mt-3" style={{ color: FAINT }}>Order ref: {bookingRef}</p>
          {store.owner_phone && (
            <a
              href={`https://wa.me/${store.owner_phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi, I just placed an order (${bookingRef}) with ${store.store_name} on SayyaraDrive.`)}`}
              target="_blank" rel="noopener noreferrer"
              className="w-full mt-6 flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold"
              style={{ background: GOLD, color: BG }}
            >
              <Bot size={15} /> Message store on WhatsApp
            </a>
          )}
          <button onClick={onClose} className="w-full mt-2 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Done</button>
        </div>
      </div>
    );
  }

  if (stage === "checkout") {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto" style={{ background: BG }}>
        <Header title="Checkout" onBack={() => setStage("browse")} />
        <div className="px-5">
          <p className="text-sm font-semibold mb-3" style={{ color: GREEN }}>ORDER SUMMARY</p>
          <div className="rounded-2xl mb-5 overflow-hidden" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            {cartItems.map((c) => (
              <div key={c.item.id} className="flex items-center justify-between px-4 py-3" style={{ borderBottom: `1px solid ${BORDER}` }}>
                <p className="text-xs">{c.item.title} <span style={{ color: FAINT }}>× {c.qty}</span></p>
                <p className="text-xs font-semibold" style={{ color: GOLD }}>{c.item.price * c.qty} {currency}</p>
              </div>
            ))}
            <div className="flex items-center justify-between px-4 py-3">
              <p className="text-sm font-semibold">Total</p>
              <p className="text-sm font-semibold" style={{ color: GOLD }}>{cartTotal} {currency}</p>
            </div>
          </div>
          <div className="flex flex-col gap-3 mb-4">
            <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <User size={14} color={GOLD} />
              <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Your full name" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
            </div>
            <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <Phone size={14} color={GOLD} />
              <input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Mobile number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
            </div>
            <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <MapPin size={14} color={GOLD} />
              <input value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} placeholder="Delivery address" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
            </div>
          </div>
          <PaymentMethodSelector value={paymentMethod} onChange={setPaymentMethod} />
          {orderError && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{orderError}</p>}
          <button onClick={placeOrder} disabled={placing} className="w-full mb-6 rounded-full py-3 text-sm font-semibold" style={{ background: placing ? BORDER : GOLD, color: placing ? "#5C736D" : BG }}>
            {placing ? "Placing order…" : `Place order — ${cartTotal} {currency}`}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" style={{ background: BG }}>
      <Header title={store.store_name} onBack={onClose} />
      <div className="px-5" style={{ paddingBottom: cartCount > 0 ? 90 : 32 }}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 flex items-center justify-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            {store.logo_url ? <img loading="lazy" decoding="async" src={store.logo_url} alt={store.store_name} className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} /> : <ShoppingBag size={22} color={FAINT} />}
          </div>
          <div>
            <p className="text-base font-semibold">{store.store_name}</p>
            <p className="text-xs mt-0.5" style={{ color: GOLD }}>{store.store_type}</p>
            <p className="text-[11px] mt-0.5" style={{ color: FAINT }}>{store.city}{store.hours ? ` · ${store.hours}` : ""}</p>
          </div>
        </div>
        {store.description && <p className="text-xs mb-4" style={{ color: MUTE }}>{store.description}</p>}

        {store.lat && store.lng && (
          <>
            <p className="text-sm font-semibold mb-2" style={{ color: GREEN }}>LOCATION</p>
            {store.address && <p className="text-xs mb-2 flex items-center gap-1.5" style={{ color: MUTE }}><MapPin size={12} color={GOLD} /> {store.address}</p>}
            <div className="rounded-2xl overflow-hidden mb-2.5" style={{ border: `1px solid ${BORDER}` }}>
              <PinMapPicker coords={{ lat: store.lat, lng: store.lng }} onMove={() => {}} height={160} />
            </div>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${store.lat},${store.lng}`}
              target="_blank" rel="noopener noreferrer"
              className="w-full mb-6 flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold"
              style={{ background: GOLD, color: BG }}
            >
              <Navigation size={13} /> Get directions
            </a>
          </>
        )}

        <div className="flex gap-2 mb-6">
          {store.owner_phone && (
            <a href={`tel:${store.owner_phone}`} className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>
              <Phone size={13} /> Call
            </a>
          )}
          {store.owner_phone && (
            <a
              href={`https://wa.me/${store.owner_phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi, I found ${store.store_name} on SayyaraDrive.`)}`}
              target="_blank" rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold"
              style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}
            >
              <Bot size={13} /> WhatsApp
            </a>
          )}
        </div>

        <p className="text-sm font-semibold mb-3" style={{ color: GREEN }}>ITEMS — {items.length}</p>
        {loading ? (
          <div className="flex justify-center py-10"><SearchingAnimation /></div>
        ) : items.length === 0 ? (
          <EmptyState icon={ShoppingBag} title="No items listed yet" subtitle="This store hasn't posted anything yet." />
        ) : (
          Object.entries(byCategory).map(([cat, catItems]) => (
            <div key={cat} className="mb-5">
              <p className="text-xs font-semibold mb-2" style={{ color: GOLD }}>{cat.toUpperCase()} ({catItems.length})</p>
              <div className="grid grid-cols-2 gap-2.5">
                {catItems.map((item) => {
                  const qty = cart[item.id] || 0;
                  return (
                    <div key={item.id} className="rounded-xl overflow-hidden" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                      {(item.image_url || asArray(item.image_urls)[0]) ? <img loading="lazy" decoding="async" src={item.image_url || asArray(item.image_urls)[0]} alt={item.title} className="w-full h-24 object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} /> : <div className="w-full h-24 flex items-center justify-center" style={{ background: BORDER }}><ShoppingBag size={24} color={GOLD} /></div>}
                      <div className="p-2.5">
                        <p className="text-xs font-semibold truncate">{item.title}</p>
                        <p className="text-xs mt-0.5" style={{ color: GOLD }}>{item.price} {currency}</p>
                        {qty === 0 ? (
                          <button onClick={() => changeQty(item.id, 1)} className="w-full mt-2 rounded-full py-1.5 text-[10px] font-semibold flex items-center justify-center gap-1" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>
                            <Plus size={10} /> Add
                          </button>
                        ) : (
                          <div className="flex items-center justify-between mt-2 rounded-full" style={{ background: GOLD }}>
                            <button onClick={() => changeQty(item.id, -1)} className="w-7 h-7 flex items-center justify-center"><Minus size={12} color={BG} /></button>
                            <span className="text-xs font-semibold" style={{ color: BG }}>{qty}</span>
                            <button onClick={() => changeQty(item.id, 1)} className="w-7 h-7 flex items-center justify-center"><Plus size={12} color={BG} /></button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
      {cartCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 px-5 py-4" style={{ background: CARD, borderTop: `1px solid ${BORDER}` }}>
          <button onClick={() => setStage("checkout")} className="w-full flex items-center justify-between rounded-full px-5 py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>
            <span>{cartCount} item{cartCount > 1 ? "s" : ""} in cart</span>
            <span>{cartTotal} {currency} — Checkout</span>
          </button>
        </div>
      )}
    </div>
  );
}

function Marketplace({ goBack, navigate }) { const country=useCountry(); const currency=countryCurrency(country);
  const [view, setView] = useState("browse");
  const [category, setCategory] = useState("All"); const [query, setQuery] = useState("");
  const [dbListings, setDbListings] = useState([]);
  const [contactListing, setContactListing] = useState(null);
  const [reportListing, setReportListing] = useState(null);
  const [openStoreOf, setOpenStoreOf] = useState(null);
  const [storeLoading, setStoreLoading] = useState(false);

  async function openStore(storeId) {
    setStoreLoading(true);
    const { data } = await supabase.from("stores").select("id, owner_name, owner_phone, store_name, store_type, logo_url, city, hours, description, status, created_at, lat, lng, address").eq("id", storeId).maybeSingle();
    setStoreLoading(false);
    if (data) setOpenStoreOf(data);
  }

  useEffect(() => {
    async function loadListings() {
      const data = await cachedFetch("marketplace_listings", async () => {
        const { data } = await supabase.from("marketplace_listings").select("*").eq("status", "active").order("created_at", { ascending: false }).limit(1000);
        return data;
      });
      if (data) {
        setDbListings(data.map((r) => ({
          id: `db-${r.id}`,
          title: r.title || "Listing",
          price: Number(r.price) > 0 ? Number(r.price) : null,
          category: r.category || "Other",
          location: cleanListingText(r.location) || "Contact seller for city",
          description: cleanListingText(r.description),
          sourceUrl: r.source_url || r.external_url || r.website || firstUrlIn(r.description),
          tag: r.tag || null,
          condition: r.condition || null,
          year: r.year || null,
          km: r.km || null,
          seller: cleanListingText(r.seller_name) || "Seller — contact for details",
          phone: r.seller_phone || null,
          img: r.image_url || asArray(r.image_urls)[0] || null,
          photoCount: asArray(r.image_urls).length,
          storeId: r.store_id || null,
        })));
      }
    }
    loadListings();
  }, []);

  const allListings = dbListings.filter(l=>inCountry(country,l.location)); const myCityRaw=useMyCity(); const myCity=countryCities(country).includes(myCityRaw)?myCityRaw:"";
  const [cityFilter,setCityFilter]=useState("All"); useEffect(()=>{ setCityFilter("All"); setOpenStoreOf(null); setContactListing(null); setReportListing(null); },[country]);
  const searchedListings = allListings.filter((l)=>(category==="All"||l.category===category)&&smartMatch([l.title,l.seller,l.location,l.category,l.description].join(" "),query));
  const localFiltered = cityFilter!=="All" ? searchedListings.filter((l)=>isLocal(l.location,cityFilter)) : (query.trim()||!myCity ? searchedListings : searchedListings.filter((l)=>isLocal(l.location,myCity)));
  const filtered = localFiltered.length ? localFiltered : searchedListings;
  return (
    <div style={{ color: TEXT }}>
      <div className="relative overflow-hidden" style={{ height: 280 }}>
        <img loading="lazy" decoding="async" src="https://images.pexels.com/photos/3786091/pexels-photo-3786091.jpeg?auto=compress&cs=tinysrgb&w=1200" alt="Marketplace" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0" style={{ background: `linear-gradient(100deg, ${BG} 0%, rgba(7,14,31,0.85) 45%, rgba(7,14,31,0.25) 100%)` }} />
        <div className="relative px-5 pt-6">
          <div className="flex items-center justify-between mb-5">
            <button onClick={goBack} aria-label="Go back" className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.12)" }}>
              <ArrowLeft size={16} color="#fff" />
            </button>
          </div>
          <h1 className="text-[26px] font-bold text-white leading-tight" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
            Marketplace <span style={{ color: GOLD }}>listings.</span>
          </h1>
          <p className="text-xs mt-1.5 max-w-[260px] leading-snug" style={{ color: "rgba(255,255,255,0.75)" }}>Browse cars, electronics, furniture and more. Shopping checkout coming soon — contact the seller directly.</p>
        </div>
      </div>

      <div className="px-5 mt-4 mb-3 flex gap-2">
        <button onClick={() => navigate("post_marketplace_item")} className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold" style={{ background: GOLD, color: BG }}>
          <Plus size={13} /> Post New Listing
        </button>
        <button onClick={() => setView("chats")} className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }}>
          <MessageCircle size={13} /> My Chats
        </button>
      </div>

      <div className="px-5 mb-4 flex gap-2">
        <button onClick={() => setView("browse")} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-semibold" style={{ background: view === "browse" ? GOLD : CARD, color: view === "browse" ? BG : MUTE, border: view === "browse" ? "none" : `1px solid ${BORDER}` }}>
          <Tag size={12} /> Listings
        </button>
        <button onClick={() => setView("stores")} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-semibold" style={{ background: view === "stores" ? GOLD : CARD, color: view === "stores" ? BG : MUTE, border: view === "stores" ? "none" : `1px solid ${BORDER}` }}>
          <ShoppingBag size={12} /> Registered Stores
        </button>
        <button onClick={() => setView("platforms")} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-semibold" style={{ background: view === "platforms" ? GOLD : CARD, color: view === "platforms" ? BG : MUTE, border: view === "platforms" ? "none" : `1px solid ${BORDER}` }}>
          <Globe size={12} /> External Marketplaces
        </button>
      </div>

      {view === "chats" && (
        <div className="px-5 flex flex-col items-center text-center py-12">
          <MessageCircle size={32} color={FAINT} />
          <p className="text-sm font-semibold mt-3">No chats yet</p>
          <p className="text-xs mt-1" style={{ color: FAINT }}>Message a seller from a listing and your conversations will show up here.</p>
        </div>
      )}

      {view === "stores" && <RegisteredStoresList navigate={navigate} />}

      {view === "browse" && (
        <>
          <div className="px-5 mb-3">
            <button onClick={() => navigate("register_store")} className="w-full flex items-center justify-between rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${GOLD}` }}>
              <span className="flex items-center gap-2 text-sm font-semibold"><ShoppingBag size={15} color={GOLD} /> Register your store</span>
              <ChevronRight size={14} color={GOLD} />
            </button>
          </div>
          <div className="px-5 mb-3 flex gap-2"><div className="flex items-center gap-2 rounded-full px-4 py-2.5 flex-1" style={{ background: CARD, border: `1px solid ${BORDER}` }}><Search size={15} color={FAINT} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search item or city..." className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} /></div><div className="flex items-center gap-1.5 rounded-full px-3 py-2.5 shrink-0" style={{ background: CARD, border: `1px solid ${BORDER}` }}><MapPin size={13} color={GOLD} /><select value={cityFilter} onChange={(e)=>setCityFilter(e.target.value)} aria-label="City" className="bg-transparent outline-none text-xs max-w-[110px]" style={{ color: TEXT }}><option value="All" style={{ background: CARD }}>All {countryName(country)} cities</option>{countryCities(country).map((c)=><option key={c} value={c} style={{ background: CARD }}>{c}</option>)}</select></div></div>
          <p className="px-5 mb-3 text-[11px]" style={{ color: FAINT }}>{filtered.length} listings in {countryName(country)}{cityFilter!=="All"?` · ${cityFilter}`:""}</p>
          <div className="px-5 mb-4 flex gap-2 overflow-x-auto">
            {CATEGORIES.map((c) => <button key={c} onClick={() => setCategory(c)} className="px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0" style={{ background: category === c ? GOLD : CARD, color: category === c ? BG : MUTE, border: category === c ? "none" : `1px solid ${BORDER}` }}>{c}</button>)}
          </div>
          <div className="px-3 grid grid-cols-2 lg:grid-cols-4 gap-2">
            {filtered.map((l) => (
              <div key={l.id} onClick={() => l.storeId && openStore(l.storeId)} className="rounded-2xl overflow-hidden" style={{ background: CARD, border: `1px solid ${BORDER}`, cursor: l.storeId ? "pointer" : "default" }}>
                <div className="relative" style={{ background: BORDER, aspectRatio:"1/1" }}>
                  {l.img ? <img src={l.img} alt={l.title} loading="lazy" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} /> : <div className="w-full h-full flex items-center justify-center"><ShoppingBag size={28} color={GOLD} /></div>}
                  {l.tag && <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[9px] font-semibold flex items-center gap-1" style={{ background: GOLD, color: BG }}><Star size={9} /> {l.tag}</span>}
                  {l.condition && <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[9px] font-semibold" style={{ background: "rgba(91,143,212,0.85)", color: "#fff" }}>{l.condition}</span>}
                  {l.photoCount > 1 && (
                    <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-full text-[9px] font-semibold flex items-center gap-1" style={{ background: "rgba(7,14,31,0.75)", color: "#fff" }}>
                      <ImageIcon size={9} /> {l.photoCount}
                    </span>
                  )}
                  {l.storeId && (
                    <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-full text-[9px] font-semibold flex items-center gap-1" style={{ background: "rgba(217,166,83,0.9)", color: BG }}>
                      <ShoppingBag size={9} /> Visit store
                    </span>
                  )}
                </div>
                <div className="p-2.5"><p className="text-base font-bold" style={{color:GOLD}}>{l.price ? `${l.price.toLocaleString("en-SA")} ${currency}` : "Contact for price"}</p><p className="text-[13px] leading-tight mt-0.5">{l.title}</p>
                  <p className="text-[11px] mt-1" style={{ color: MUTE }}>📍 {l.location}</p>
                  <p className="text-[11px] mt-0.5 font-semibold" style={{ color: GOLD }}>{l.seller} · {l.category}</p>
                  {l.description && <p className="text-[11px] mt-1" style={{ color: FAINT }}>{l.description.slice(0, 110)}{l.description.length > 110 ? "…" : ""}</p>}

                  {(l.year || l.km) && (
                    <div className="flex gap-2 mt-2.5">
                      {l.year && <div className="flex-1 rounded-lg py-1.5 text-center" style={{ background: BG }}><p className="text-[9px]" style={{ color: FAINT }}>Year</p><p className="text-xs font-semibold">{l.year}</p></div>}
                      {l.km && <div className="flex-1 rounded-lg py-1.5 text-center" style={{ background: BG }}><p className="text-[9px]" style={{ color: FAINT }}>Mileage</p><p className="text-xs font-semibold">{l.km}</p></div>}
                    </div>
                  )}

                  <p className="text-base font-semibold mt-2.5 flex items-center gap-1" style={{ color: GOLD }}><Tag size={13} /> {l.price ? `${l.price.toLocaleString("en-SA", { maximumFractionDigits: 2 })} ${currency}` : "Contact for price"}</p>

                  {l.phone && (
                    <div className="flex items-center gap-1.5 mt-2 text-xs" style={{ color: MUTE }}>
                      <Phone size={12} /> {l.phone}
                    </div>
                  )}

                  <div className="flex gap-2 mt-3">
                    {l.phone ? (
                    <a href={`https://wa.me/${String(l.phone).replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold" style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}>
                      <MessageCircle size={13} /> Contact Seller
                    </a>) : l.sourceUrl ? (
                    <a href={l.sourceUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold" style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}>View at source</a>
                    ) : (
                    <span className="flex-1 flex items-center justify-center rounded-full py-2.5 text-xs font-semibold" style={{ background: CARD, border: `1px dashed ${BORDER}`, color: FAINT }}>Shopping coming soon</span>)}
                    <button
                      onClick={(e) => { e.stopPropagation(); setReportListing(l); }}
                      aria-label="Report listing"
                      className="w-10 flex items-center justify-center rounded-full"
                      style={{ background: CARD, border: `1px solid ${BORDER}` }}
                    >
                      <Flag size={13} color={FAINT} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {filtered.length === 0 && <p className="text-sm text-center py-8" style={{ color: FAINT }}>No listings match your search.</p>}
          </div>
        </>
      )}

      {contactListing && (
        <ContactModal
          context="marketplace"
          referenceTitle={contactListing.title}
          recipientPhone={contactListing.phone}
          onClose={() => setContactListing(null)}
        />
      )}
      {reportListing && (
        <ReportModal
          context="marketplace"
          referenceId={reportListing.id}
          referenceTitle={reportListing.title}
          onClose={() => setReportListing(null)}
        />
      )}
      {storeLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.5)" }}>
          <SearchingAnimation />
        </div>
      )}
      {openStoreOf && <StoreProfileModal store={openStoreOf} onClose={() => setOpenStoreOf(null)} />}

      {view === "platforms" && (
        <div className="px-5">
          <h2 className="text-lg font-bold text-center" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>External Marketplaces</h2>
          <p className="text-xs text-center mt-1.5 mb-5" style={{ color: MUTE }}>External sites are not partners of SayyaraDrive. Verify listings and prices there.</p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {PARTNER_PLATFORMS.filter((s)=>country==="SA"||!s.saudiOnly).map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.name} className="rounded-2xl p-5 relative overflow-hidden" style={{ background: s.gradient, border: `1px solid ${BORDER}` }}>
                  <span className="absolute top-4 right-4 px-2.5 py-1 rounded-full text-[9px] font-bold" style={{ background: "rgba(0,0,0,0.35)", color: s.tagColor }}>{s.tag}</span>
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4" style={{ background: "rgba(255,255,255,0.12)" }}>
                    <Icon size={24} color="#fff" />
                  </div>
                  <p className="text-base font-bold" style={{ color: "#fff" }}>{s.name}</p>
                  <p className="text-[12px] mt-1.5 leading-relaxed" style={{ color: "rgba(255,255,255,0.75)" }}>{s.description}</p>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 rounded-full py-3 text-xs font-semibold mt-4"
                    style={{ background: "rgba(255,255,255,0.16)", color: "#fff" }}
                  >
                    <ArrowRightLeft size={12} style={{ transform: "rotate(45deg)" }} /> Open Platform
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- FOOD LISTINGS (database only; no demo restaurants or menus) ---------- */
/* ---------- FOOD PHOTO (real, category-matched images from a live food-photo API) ---------- */
function FoodPhoto({ category, className, style, label }) {
  return (
    <div className={className} style={{ ...style, background: BORDER, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 4 }}>
      <UtensilsCrossed size={22} color={GOLD} />
      {label && <span className="text-[10px] font-semibold" style={{ color: MUTE }}>{label}</span>}
    </div>
  );
}

function FoodDelivery({ goBack, navigate }) { const country=useCountry(); const currency=countryCurrency(country);
  const [openRestaurant, setOpenRestaurant] = useState(null);
  const [cart, setCart] = useState({}); const [stage, setStage] = useState("browse");
  const [query, setQuery] = useState("");
  const [city, setCity] = useState(localStorage.getItem("sd_food_city")||""); const [myCity,setMyCity]=useState("");
  const [dbRestaurants, setDbRestaurants] = useState([]);
  const [bookingRef, setBookingRef] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [customerName, setCustomerName] = useState(""); const [customerPhone, setCustomerPhone] = useState(""); const [paymentMethod, setPaymentMethod] = useState("cash");
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (stage === "browse") setBookingRef(null); }, [stage]);

  useEffect(() => {
    async function loadRestaurants() {
      const data = await cachedFetch("restaurants", async () => {
        const { data } = await supabase.from("restaurants").select("*").eq("status", "active").order("created_at", { ascending: false }).limit(1000);
        return data;
      });
      if (data) {
        setDbRestaurants(data.map((r) => ({
          id: `db-${r.id}`,
          dbId: r.id,
          name: r.name,
          cuisine: r.cuisine || "Food listing",
          phone: r.owner_phone || null,
          email: r.email || null,
          website: r.website || r.website_url || r.source_url || null,
          rating: r.rating || null,
          eta: r.eta || null,
          city: r.city || null,
          hours: r.hours || null,
          foodCategory: r.food_category || "food",
          logoUrl: r.logo_url || null,
          galleryUrls: asArray(r.gallery_urls),
          lat: r.lat || null,
          lng: r.lng || null,
          address: r.address || null,
          isReal: true,
        })));
      }
    }
    loadRestaurants();
    if(navigator.geolocation){navigator.geolocation.getCurrentPosition(async(pos)=>{try{const r=await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${pos.coords.latitude}&longitude=${pos.coords.longitude}&localityLanguage=en`);const d=await r.json();const c=normalizeCityName(d.city||d.locality||"");if(c){setMyCity(c); if(countryCities(getSelectedCountry()).includes(c)){ setCity(c); localStorage.setItem("sd_food_city",c); }}}catch(e){}},()=>{});}
  }, []);

  const allRestaurants = dbRestaurants.filter(r=>inCountry(country,r.city,r.address,r.name));
  const [realMenu, setRealMenu] = useState([]);
  const [menuLoading, setMenuLoading] = useState(false);
  useEffect(() => {
    if (!openRestaurant?.isReal) { setRealMenu([]); return; }
    let cancelled = false;
    async function loadMenu() {
      setMenuLoading(true);
      const { data } = await supabase.from("menu_items").select("*").eq("restaurant_id", openRestaurant.dbId).eq("status", "active").order("created_at", { ascending: false });
      if (!cancelled) {
        setRealMenu((data || []).map((m) => ({ id: m.id, category: m.category || "Mains", name: m.name, desc: m.description || "", price: Number(m.price) || 0, photoUrl: m.photo_url || m.image_url || asArray(m.gallery_urls)[0] || asArray(m.image_urls)[0] || null })));
        setMenuLoading(false);
      }
    }
    loadMenu();
    return () => { cancelled = true; };
  }, [openRestaurant?.id]);
  function addItem(item) { setCart((c) => ({ ...c, [item.id]: (c[item.id] || 0) + 1 })); }
  function removeItem(item) { setCart((c) => { const n = { ...c }; if (n[item.id] > 1) n[item.id]--; else delete n[item.id]; return n; }); }
  const menu = realMenu;
  const menuByCategory = menu.reduce((acc, m) => { (acc[m.category] = acc[m.category] || []).push(m); return acc; }, {});
  const cartItems = menu.filter((m) => cart[m.id]);
  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);
  const cartTotal = menu.reduce((s, m) => s + (cart[m.id] || 0) * m.price, 0);
  const cityOptions = Array.from(new Set([...countryCities(country),...allRestaurants.map((r) => r.city).filter(Boolean)]));
  useEffect(()=>{ const cities=countryCities(country); if(myCity&&cities.includes(myCity)) setCity(myCity); else if(!city||!cities.includes(city)) setCity(cities[0]); },[country,myCity]);
  useEffect(()=>{ setOpenRestaurant(null); setStage("browse"); setCart({}); },[country]);
  const q=query.trim().toLowerCase();
  const localRestaurants = allRestaurants.filter((r) => q ? smartMatch([r.name,r.cuisine,r.city,r.foodCategory].join(" "),q) : (!city || isLocal(r.city,city)));
  const filteredRestaurants = localRestaurants.length||q ? localRestaurants : allRestaurants;

  function openMenu(r) { setOpenRestaurant(r); setCart({}); setStage("menu"); }

  async function confirmOrder() {
    window.open(openRestaurant?.website||"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent((openRestaurant?.name||"")+" "+(openRestaurant?.city||"")),"_blank");
    return;
    const ref = `ORDER-${Date.now().toString(36).toUpperCase()}`;
    setSaving(true);
    try {
      const { error: orderError } = await supabase.from("food_orders").insert({
        booking_ref: ref,
        restaurant_name: openRestaurant?.name || null,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        city: openRestaurant?.city || null,
        items: cartItems.map((m) => ({ name: m.name, qty: cart[m.id], price: m.price })),
        total: cartTotal,
        status: "placed",
        payment_method: paymentMethod,
      });
      if (orderError) throw orderError;
    } catch (e) {
      setSaving(false);
      alert("Couldn't place your order — please check your connection and try again.");
      return;
    }
    setSaving(false);
    setBookingRef(ref);
    setStage("confirmed");
  }

  if (stage === "confirmed") return (
    <div className="px-5 pt-20 flex flex-col items-center text-center" style={{ color: TEXT }}>
      <CheckCircle2 size={44} color={GREEN} /><h2 className="mt-4 text-lg font-semibold">Order placed</h2>
      <p className="mt-1 text-sm" style={{ color: MUTE }}>{openRestaurant.name} is preparing your order.</p>
      <div className="w-full">
        <RatingPrompt ratingType="restaurant" targetId={openRestaurant.dbId || openRestaurant.id} targetLabel={openRestaurant.name} bookingRef={bookingRef} prompt={`Rate ${openRestaurant.name}`} />
      </div>
      <button onClick={() => setChatOpen(true)} className="w-full mt-6 flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold" style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}><MessageCircle size={15} /> Chat about this order</button>
      <button onClick={goBack} className="w-full mt-2 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Back home</button>
      <button onClick={() => setStage("cancelled")} className="w-full mt-2 rounded-full py-3 text-sm font-semibold" style={{ background: "transparent", color: "#C0755B" }}>Cancel order</button>
      {chatOpen && bookingRef && (
        <RideChat bookingRef={bookingRef} contextLabel={`Food order — ${openRestaurant.name}`} onClose={() => setChatOpen(false)} />
      )}
    </div>
  );
  if (stage === "cancelled") return (
    <div className="px-5 pt-20 flex flex-col items-center text-center" style={{ color: TEXT }}>
      <X size={44} color="#C0755B" /><h2 className="mt-4 text-lg font-semibold">Order cancelled</h2>
      <p className="mt-1 text-sm" style={{ color: MUTE }}>No charge — your order has been cancelled.</p>
      <button onClick={goBack} className="w-full mt-6 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Back home</button>
    </div>
  );

  if (stage === "cart" && openRestaurant) return (
    <div style={{ color: TEXT }}>
      <Header title="Your cart" onBack={() => setStage("menu")} />
      <div className="px-5">
        <p className="text-xs mb-3" style={{ color: FAINT }}>{openRestaurant.name}</p>
        <div className="flex flex-col gap-2 mb-5">
          {cartItems.map((m) => (
            <div key={m.id} className="flex items-center gap-3 rounded-xl px-3 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <FoodPhoto category={openRestaurant.foodCategory} alt={m.name} className="w-12 h-12 rounded-lg object-cover shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-semibold">{m.name}</p>
                <p className="text-[11px]" style={{ color: GOLD }}>{m.price} {currency}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => removeItem(m)} className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: BORDER }}><Minus size={12} color={TEXT} /></button>
                <span className="text-sm w-3 text-center">{cart[m.id]}</span>
                <button onClick={() => addItem(m)} className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: GOLD }}><Plus size={12} color={BG} /></button>
              </div>
            </div>
          ))}
          {cartItems.length === 0 && <p className="text-sm text-center py-8" style={{ color: FAINT }}>Your cart is empty.</p>}
        </div>
        {cartItems.length > 0 && (
          <>
            <div className="rounded-2xl px-4 py-2 mb-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <div className="flex items-center gap-3 py-3" style={{ borderBottom: `1px solid ${BORDER}` }}><User size={14} color={GREEN} /><input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Your full name" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} /></div>
              <div className="flex items-center gap-3 py-3"><Phone size={14} color={GOLD} /><input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Your mobile number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} /></div>
            </div>
            <PaymentMethodSelector value={paymentMethod} onChange={setPaymentMethod} />
            <div className="rounded-xl px-4 py-3 mb-4 flex items-center justify-between" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <p className="text-sm font-semibold" style={{ color: MUTE }}>Total</p>
              <p className="text-lg font-semibold" style={{ color: GOLD }}>{cartTotal} {currency}</p>
            </div>
            <button onClick={() => customerName.trim() && customerPhone.trim() && !saving && confirmOrder()} disabled={!customerName.trim() || !customerPhone.trim() || saving} className="w-full rounded-full py-3.5 text-sm font-semibold" style={{ background: customerName.trim() && customerPhone.trim() && !saving ? GOLD : BORDER, color: customerName.trim() && customerPhone.trim() && !saving ? BG : "#5C736D" }}>Contact restaurant</button>
          </>
        )}
      </div>
      <div className="h-8" />
    </div>
  );

  if (stage === "menu" && openRestaurant) return (
    <div style={{ color: TEXT }}>
      <Header title={openRestaurant.name} onBack={() => { setOpenRestaurant(null); setStage("browse"); }} />
      <div className="mx-5 mb-4 rounded-2xl overflow-hidden flex items-center justify-center" style={{ height: 140, background: CARD, border: `1px solid ${BORDER}` }}>
        {openRestaurant.isReal && (openRestaurant.logoUrl || openRestaurant.galleryUrls?.[0]) ? (
          <img
            src={openRestaurant.logoUrl || openRestaurant.galleryUrls?.[0]}
            alt={openRestaurant.name}
            className="w-full h-full object-cover"
            onError={(e) => { e.currentTarget.style.display = "none"; }}
          />
        ) : (
          <FoodPhoto category={openRestaurant.foodCategory} alt={openRestaurant.name} className="w-full h-full object-cover" />
        )}
      </div>
      <div className="px-5 mb-2">
        <p className="text-xs" style={{ color: GOLD }}>{openRestaurant.cuisine}</p>
        <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px]" style={{ color: FAINT }}>
          <span className="flex items-center gap-1"><MapPin size={11} /> {openRestaurant.city || countryName(country)}</span>
          {openRestaurant.hours && <span className="flex items-center gap-1"><Clock size={11} /> {openRestaurant.hours}</span>}
          {openRestaurant.rating && <span className="flex items-center gap-1"><Star size={11} color={GOLD} /> {openRestaurant.rating}</span>}
          <span className="flex items-center gap-1"><Truck size={11} color={GREEN} /> Menu & prices</span>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {openRestaurant.phone && <a href={`tel:${openRestaurant.phone}`} className="px-4 py-2 rounded-full text-xs font-semibold" style={{ background: GOLD, color: BG }}>Call restaurant</a>}
          {openRestaurant.phone && <a href={`https://wa.me/${String(openRestaurant.phone).replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-full text-xs font-semibold" style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}>WhatsApp</a>}
          {openRestaurant.email && <a href={`mailto:${openRestaurant.email}`} className="px-4 py-2 rounded-full text-xs font-semibold" style={{ background: CARD, border: `1px solid ${BORDER}`, color: MUTE }}>Email</a>}
          {openRestaurant.website && <a href={openRestaurant.website} target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-full text-xs font-semibold" style={{ background: CARD, border: `1px solid ${BORDER}`, color: MUTE }}>Menu / website</a>}
          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${openRestaurant.name} ${openRestaurant.address || openRestaurant.city || ""} ${countryName(country)}`)}`} target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-full text-xs font-semibold" style={{ background: CARD, border: `1px solid ${BORDER}`, color: GOLD }}>📍 Google Maps</a>
        </div>
        {openRestaurant.address && <p className="text-[11px] mt-2" style={{ color: MUTE }}>📍 {openRestaurant.address}</p>}
      </div>

      {openRestaurant.isReal && openRestaurant.lat && openRestaurant.lng && (
        <div className="px-5 mb-4">
          <p className="text-xs font-semibold mb-2" style={{ color: GREEN }}>LOCATION</p>
          {openRestaurant.address && <p className="text-[11px] mb-2 flex items-center gap-1.5" style={{ color: MUTE }}><MapPin size={12} color={GOLD} /> {openRestaurant.address}</p>}
          <div className="rounded-2xl overflow-hidden mb-2.5" style={{ border: `1px solid ${BORDER}` }}>
            <PinMapPicker coords={{ lat: openRestaurant.lat, lng: openRestaurant.lng }} onMove={() => {}} height={150} />
          </div>
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${openRestaurant.lat},${openRestaurant.lng}`}
            target="_blank" rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold"
            style={{ background: GOLD, color: BG }}
          >
            <Navigation size={13} /> Get directions
          </a>
        </div>
      )}

      <div className="px-5 flex flex-col gap-5 mt-4 pb-6">
        {menuLoading ? (
          <div className="flex justify-center py-10"><SearchingAnimation /></div>
        ) : openRestaurant.isReal && menu.length === 0 ? (
          <EmptyState icon={UtensilsCrossed} title="No menu items yet" subtitle="This restaurant hasn't added their menu yet — check back soon." />
        ) : (
          Object.entries(menuByCategory).map(([cat, items]) => (
          <div key={cat}>
            <div className="flex items-center gap-2 mb-2.5">
              <div className="w-1 h-4 rounded-full" style={{ background: GOLD }} />
              <p className="text-sm font-semibold">{cat}</p>
            </div>
            <div className="flex flex-col gap-2">
              {items.map((m) => (
                <div key={m.id} className="flex items-center gap-3 rounded-xl px-3 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                  {m.photoUrl ? (
                    <img loading="lazy" decoding="async" src={m.photoUrl} alt={m.name} className="w-14 h-14 rounded-lg object-cover shrink-0" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                  ) : (
                    <FoodPhoto category={openRestaurant.foodCategory} alt={m.name} className="w-14 h-14 rounded-lg object-cover shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold">{m.name}</p>
                    <p className="text-[11px] mt-0.5" style={{ color: FAINT }}>{m.desc}</p>
                    <p className="text-xs font-semibold mt-1" style={{ color: GOLD }}>{Number(m.price) > 0 ? `${Number(m.price).toFixed(2)} ${currency}` : "Price on request"}</p>
                  </div>
                  <a href={openRestaurant.website||`https://www.google.com/search?q=${encodeURIComponent(openRestaurant.name+" "+countryName(country)+" order app")}`}  target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-full px-3 py-2 text-[11px] font-bold" style={{background:GOLD,color:BG}}>Order</a>
                </div>
              ))}
            </div>
          </div>
          ))
        )}
      </div>
      

      {cartCount > 0 && (
        <div className="px-5 mt-6 sticky bottom-3">
          <button onClick={() => setStage("cart")} className="w-full rounded-full py-3.5 text-sm font-semibold flex items-center justify-between px-5" style={{ background: GOLD, color: BG, boxShadow: "0 8px 20px rgba(217,166,83,0.35)" }}>
            <span className="flex items-center gap-2"><Bag size={15} /> {cartCount} item{cartCount > 1 ? "s" : ""}</span>
            <span>View cart · {cartTotal} {currency}</span>
          </button>
        </div>
      )}
      <div className="h-8" />
    </div>
  );

  return (
    <div style={{ color: TEXT }}>
      <Header title="Food listings" onBack={goBack} />

      {/* Hero */}
      <div className="px-5 mb-6 text-center">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full mb-4" style={{ background: "rgba(217,166,83,0.14)", border: `1px solid rgba(217,166,83,0.3)` }}>
          <UtensilsCrossed size={11} color={GOLD} />
          <span className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: GOLD }}>Food listings</span>
        </div>
        <h2 className="text-2xl font-bold leading-tight" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Restaurants & menus</h2>
        <p className="text-xs mt-2" style={{ color: MUTE }}>Browse restaurants, locations and menu prices in {countryName(country)}.</p>
        <div className="flex flex-wrap justify-center gap-2 mt-4">
          <button onClick={() => navigate("register_food")} className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold" style={{ background: GOLD, color: BG }}>
            <UtensilsCrossed size={13} /> List your restaurant
          </button>
          <button onClick={() => navigate("restaurant_login")} className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }}>
            <Key size={13} /> Restaurant login
          </button>
          <button onClick={() => navigate("activity")} className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }}>
            <Bag size={13} /> My orders
          </button>
          <button onClick={() => navigate("driver_login")} className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }}>
            <Car size={13} /> Driver dashboard
          </button>
        </div>
      </div>

      {/* Search + city filter */}
      <div className="px-5 mb-4">
        <div className="flex items-center gap-2 rounded-full px-4 py-2.5 mb-2.5" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <Search size={15} color={FAINT} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search restaurant, cuisine or city..." className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 rounded-full px-3.5 py-2 flex-1" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <MapPin size={13} color={GOLD} />
            <select value={city} onChange={(e) => setCity(e.target.value)} className="bg-transparent outline-none text-xs w-full" style={{ color: TEXT }}>
              {myCity && countryCities(country).includes(myCity) && <option value={myCity} style={{ background: CARD }}>📍 {myCity} (my city)</option>}{cityOptions.filter(c=>c!==myCity).map((c) => <option key={c} value={c} style={{ background: CARD }}>{c}</option>)}
            </select>
          </div>
          <span className="text-[11px] ml-3 shrink-0" style={{ color: FAINT }}>{filteredRestaurants.length} restaurants</span>
        </div>
      </div>

      {/* Restaurant cards */}
      <div className="px-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredRestaurants.map((r) => (
          <button key={r.id} onClick={() => openMenu(r)} className="text-left rounded-2xl overflow-hidden" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <div className="relative" style={{ height: 130 }}>
              {(r.galleryUrls?.[0]||r.logoUrl) ? (
                <img loading="lazy" decoding="async" src={r.galleryUrls?.[0]||r.logoUrl} alt={r.name} className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} />
              ) : (
                <FoodPhoto category={r.foodCategory} alt={r.name} className="w-full h-full object-cover" />
              )}
              <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[9px] font-semibold flex items-center gap-1" style={{ background: "rgba(91,143,212,0.85)", color: "#fff" }}>
                <UtensilsCrossed size={9} /> Menu
              </span>
              <div className="absolute -bottom-5 left-3 w-11 h-11 rounded-xl overflow-hidden" style={{ border: `2px solid ${CARD}` }}>
                {r.logoUrl ? (
                  <img loading="lazy" decoding="async" src={r.logoUrl} alt="" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                ) : (
                  <FoodPhoto category={r.foodCategory} alt="" className="w-full h-full object-cover" />
                )}
              </div>
            </div>
            <div className="pt-7 pb-3 px-3.5">
              <p className="text-sm font-bold" style={{ color: "#FFFFFF" }}>{r.name}</p>
              <p className="text-[11px] mt-0.5" style={{ color: FAINT }}>{r.cuisine}</p>
              <div className="flex items-center gap-3 mt-2 text-[10px]" style={{ color: FAINT }}>
                <span className="flex items-center gap-1"><MapPin size={10} /> {r.city || countryName(country)}</span>
                {r.hours && <span className="flex items-center gap-1"><Clock size={10} /> {r.hours}</span>}
                {r.rating && <span className="flex items-center gap-1"><Star size={10} color={GOLD} /> {r.rating}</span>}
              </div>
              <div className="flex items-center gap-2 mt-3">
                <span className="flex-1 text-center rounded-full py-2 text-xs font-semibold" style={{ background: GOLD, color: BG }}>View menu</span>
                <span className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: "rgba(91,143,212,0.15)" }}><Bot size={14} color={GREEN} /></span>
              </div>
            </div>
          </button>
        ))}
        {filteredRestaurants.length === 0 && <p className="text-sm text-center py-8" style={{ color: FAINT }}>No restaurants match your search.</p>}
      </div>

      <div className="h-6" />
    </div>
  );
}

/* ---------- LOGISTICS ---------- */
const PARCEL_SIZES = [{ id: "small", label: "Small", sub: "Up to 5kg", price: 20 }, { id: "medium", label: "Medium", sub: "Up to 20kg", price: 40 }, { id: "large", label: "Large", sub: "Needs a van", price: 90 }];
/* ---------- CARGO COMPANIES STRIP (shown on the cargo landing page) ---------- */

/* Cargo service_area encoding (existing rows): "branches | services | website | email"
   Enriched rows may add: "| address:<...> | maps:<url> | vehicles:<a; b> | logo:<url>"
   Parser also accepts real columns logo_url/email/address/maps_link/vehicle_types if present. */
function parseCargoCompany(c) {
  const out = { branches: null, services: typeof c.services === "string" ? c.services.split(";").map((x) => x.trim()).filter(Boolean) : (Array.isArray(c.services) ? c.services : []), website: c.website || null, email: c.email || null, address: c.address || null, maps: c.maps_link || null, vehicles: [], logo: c.logo_url || null };
  const parts = String(c.service_area || "").split("|").map((x) => x.trim()).filter(Boolean);
  const plain = [];
  for (const part of parts) {
    const m = part.match(/^(address|maps|vehicles|vehicle_types|logo|website|email|branches|services)\s*:\s*(.+)$/i);
    if (m) {
      const k = m[1].toLowerCase(), v = m[2].trim();
      if (k === "address") out.address = out.address || v;
      else if (k === "maps") out.maps = out.maps || v;
      else if (k === "vehicles" || k === "vehicle_types") out.vehicles = v.split(";").map((x) => x.trim()).filter(Boolean);
      else if (k === "logo") out.logo = out.logo || v;
      else if (k === "website") out.website = out.website || v;
      else if (k === "email") out.email = out.email || v;
      else if (k === "branches") out.branches = out.branches || v;
      else if (k === "services") out.services = v.split(";").map((x) => x.trim()).filter(Boolean);
    } else if (/^https?:\/\//i.test(part)) out.website = out.website || part;
    else if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(part)) out.email = out.email || part;
    else plain.push(part);
  }
  if (!out.branches && plain[0]) out.branches = plain[0];
  if (!out.services.length && plain[1]) out.services = plain[1].split(";").map((x) => x.trim()).filter(Boolean);
  if (Array.isArray(c.vehicle_types)) out.vehicles = c.vehicle_types;
  else if (typeof c.vehicle_types === "string" && c.vehicle_types.trim()) out.vehicles = c.vehicle_types.split(";").map((x) => x.trim()).filter(Boolean);
  if (!out.maps && (out.address || c.city)) out.maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.company_name || ""} ${out.address || c.city || ""} ${countryName(inferCountry(c.city)||inferCountry(out.address)||"SA")}`)}`;
  return out;
}
function CargoLogo({ company, info, size = 44 }) {
  return (
    <div className="rounded-xl overflow-hidden shrink-0 flex items-center justify-center" style={{ width: size, height: size, background: info.logo ? "#FFFFFF" : BORDER, border: `1px solid ${BORDER}` }}>
      {info.logo ? <img loading="lazy" decoding="async" src={info.logo} alt={company.company_name} className="w-full h-full object-contain p-1" onError={(e) => { e.currentTarget.style.display = "none"; }} /> : <Truck size={Math.round(size * 0.45)} color={GOLD} />}
    </div>
  );
}

function CargoCompaniesStrip({ navigate, setView }) { const country=useCountry();
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openCompany, setOpenCompany] = useState(null);
  useEffect(()=>{ setOpenCompany(null); },[country]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data } = await supabase.from("logistics_companies").select("*").eq("status", "active").order("created_at", { ascending: false }).limit(1000);
      if (!cancelled) { setCompanies((data || []).filter(c=>inCountry(country,c.city,c.address,c.service_area)).slice(0,10)); setLoading(false); }
    }
    load();
    return () => { cancelled = true; };
  }, [country]);

  if (loading) return null;

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: GREEN }}><Building2 size={13} /> Registered cargo companies</p>
        <button onClick={() => setView("companies")} className="text-[11px]" style={{ color: GOLD }}>View all</button>
      </div>
      {companies.length === 0 ? (
        <button onClick={() => navigate("register_logistics_company")} className="w-full flex items-center justify-between rounded-xl px-4 py-3" style={{ background: CARD, border: `1px dashed ${BORDER}` }}>
          <span className="text-xs" style={{ color: FAINT }}>No companies registered yet — be the first</span>
          <ChevronRight size={14} color={FAINT} />
        </button>
      ) : (
        <div className="flex overflow-x-auto gap-2 pb-1" style={{ scrollbarWidth: "none" }}>
          {companies.map((c) => (
            <button key={c.id} onClick={() => setOpenCompany(c)} className="shrink-0 w-40 text-left rounded-xl px-3 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <p className="text-xs font-bold truncate" style={{ color: "#FFFFFF" }}>{c.company_name}</p>
              <p className="text-[10px] mt-1 truncate" style={{ color: MUTE }}>📍 {c.city || countryName(country)}</p>
            </button>
          ))}
        </div>
      )}
      {openCompany && <CargoCompanyProfileModal company={openCompany} onClose={() => setOpenCompany(null)} />}
    </div>
  );
}

/* ---------- CARGO COMPANIES DIRECTORY ---------- */
function CargoCompaniesList({ navigate, onSelectCompany }) { const country=useCountry();
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openCompany, setOpenCompany] = useState(null);
  const [query, setQuery] = useState(""); const [cityFilter, setCityFilter] = useState("All");
  useEffect(()=>{ setOpenCompany(null); setCityFilter("All"); },[country]);
  const visibleCompanies = companies.filter((c)=>inCountry(country,c.city,c.address,c.service_area)&&(cityFilter==="All"||isLocal(c.city,cityFilter)||isLocal(c.service_area,cityFilter))&&smartMatch([c.company_name,c.city,c.service_area].join(" "),query));

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data } = await supabase.from("logistics_companies").select("*").eq("status", "active").order("created_at", { ascending: false }).limit(1000);
      if (!cancelled) { setCompanies(data || []); setLoading(false); }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="px-5">
      <button onClick={() => navigate("register_logistics_company")} className="w-full mb-2.5 flex items-center justify-between rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${GOLD}` }}>
        <span className="flex items-center gap-2 text-sm font-semibold"><Building2 size={15} color={GOLD} /> Register your cargo company</span>
        <ChevronRight size={14} color={GOLD} />
      </button>
      <button onClick={() => navigate("cargo_company_login")} className="w-full mb-4 flex items-center justify-between rounded-xl px-4 py-3" style={{ background: "transparent", border: `1px solid ${BORDER}` }}>
        <span className="flex items-center gap-2 text-sm font-semibold" style={{ color: MUTE }}><Key size={15} color={MUTE} /> Already registered? Log in</span>
        <ChevronRight size={14} color={MUTE} />
      </button>
      <div className="flex gap-2 mb-3"><div className="flex items-center gap-2 rounded-full px-4 py-2.5 flex-1" style={{ background: CARD, border: `1px solid ${BORDER}` }}><Search size={15} color={FAINT} /><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder={`Search cargo companies in ${countryName(country)}...`} className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} /></div><div className="flex items-center gap-1.5 rounded-full px-3 py-2.5 shrink-0" style={{ background: CARD, border: `1px solid ${BORDER}` }}><MapPin size={13} color={GOLD} /><select value={cityFilter} onChange={(e)=>setCityFilter(e.target.value)} aria-label="City" className="bg-transparent outline-none text-xs max-w-[110px]" style={{ color: TEXT }}><option value="All" style={{ background: CARD }}>All cities</option>{countryCities(country).map((c)=><option key={c} value={c} style={{ background: CARD }}>{c}</option>)}</select></div></div>
      <p className="text-[11px] mb-3" style={{ color: FAINT }}>{visibleCompanies.length} cargo companies in {countryName(country)}</p>
      {loading ? (
        <div className="flex justify-center py-10"><SearchingAnimation /></div>
      ) : visibleCompanies.length === 0 ? (
        <EmptyState icon={Building2} title="No cargo companies yet" subtitle={`Registered logistics companies in ${countryName(country)} will appear here.`} />
      ) : (
        <div className="flex flex-col gap-2 pb-6">
          {visibleCompanies.map((c) => { const info = parseCargoCompany(c); return (
            <button key={c.id} onClick={() => setOpenCompany(c)} className="w-full text-left rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <div className="flex items-start gap-3">
                <CargoLogo company={c} info={info} size={48} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold" style={{ color: "#FFFFFF" }}>{c.company_name}</p>
                    {c.verified && <span className="text-[9px] px-2 py-0.5 rounded-full font-semibold shrink-0" style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}>VERIFIED</span>}
                  </div>
                  <p className="text-[11px] mt-0.5" style={{ color: MUTE }}>📍 {c.city || countryName(country)}{info.address ? ` — ${info.address}` : ""}</p>
                  {info.branches && <p className="text-[11px] mt-0.5" style={{ color: FAINT }}>{info.branches}</p>}
                  {info.services.length > 0 && <p className="text-[11px] mt-1" style={{ color: MUTE }}>{info.services.slice(0, 4).join(" · ")}</p>}
                  {info.vehicles.length > 0 && <p className="text-[11px] mt-1 font-semibold" style={{ color: GOLD }}>🚚 {info.vehicles.slice(0, 5).join(" · ")}</p>}
                  {c.fleet_size > 0 && <p className="text-[11px] mt-0.5" style={{ color: FAINT }}>{c.fleet_size} vehicles</p>}
                </div>
                <ChevronRight size={14} color={FAINT} />
              </div>
              {asArray(c.gallery_urls).length > 0 && (
                <div className="flex gap-1.5 mt-2.5 overflow-x-auto">
                  {asArray(c.gallery_urls).slice(0, 6).map((url, i) => (
                    <img loading="lazy" decoding="async" key={i} src={url} alt="" className="w-14 h-14 rounded-lg object-cover shrink-0" style={{ border: `1px solid ${BORDER}` }} onError={(e) => { e.currentTarget.style.display = "none"; }} />
                  ))}
                </div>
              )}
            </button>
          ); })}
        </div>
      )}
      {openCompany && <CargoCompanyProfileModal company={openCompany} onClose={() => setOpenCompany(null)} onSelectCompany={onSelectCompany} />}
    </div>
  );
}

function CargoCompanyProfileModal({ company, onClose, onSelectCompany }) { const country=useCountry();
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data } = await supabase.from("cargo_vehicles").select("*").eq("logistics_company_id", company.id).eq("status", "active").order("created_at", { ascending: false });
      if (!cancelled) { setVehicles(data || []); setLoading(false); }
    }
    load();
    return () => { cancelled = true; };
  }, [company.id]);

  const categoryCounts = vehicles.reduce((acc, v) => {
    const cat = v.category || "Other";
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});
  const info = parseCargoCompany(company);
  const allPhotos = [
    ...asArray(company.gallery_urls),
    ...vehicles.flatMap((v) => asArray(v.photo_urls)),
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" style={{ background: BG }}>
      <Header title={company.company_name} onBack={onClose} />
      <div className="px-5 pb-8">
        <div className="flex items-start gap-3 mb-4">
          <CargoLogo company={company} info={info} size={64} />
          <div className="min-w-0">
            <p className="text-base font-bold" style={{ color: "#FFFFFF" }}>{company.company_name}</p>
            <p className="text-xs mt-0.5" style={{ color: MUTE }}>📍 {company.city || countryName(country)}{info.address ? ` — ${info.address}` : ""}</p>
            {info.branches && <p className="text-xs mt-0.5" style={{ color: FAINT }}>Branches / service area: {info.branches}</p>}
            {info.maps && <a href={info.maps} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold" style={{ color: GOLD }}>Open in Google Maps</a>}
          </div>
        </div>
        {info.services.length > 0 && (<div className="mb-4"><p className="text-sm font-semibold mb-2" style={{ color: GREEN }}>SERVICES</p><div className="flex flex-wrap gap-1.5">{info.services.map((x) => <a key={x} href={`https://www.google.com/search?q=${encodeURIComponent(company.company_name+" "+x+" "+countryName(country))}`} target="_blank" rel="noopener noreferrer" className="text-[11px] px-2.5 py-1 rounded-full" style={{ background: CARD, border: `1px solid ${BORDER}`, color: GOLD }}>{x} ↗</a>)}</div></div>)}
        {info.vehicles.length > 0 && (<div className="mb-4"><p className="text-sm font-semibold mb-2" style={{ color: GREEN }}>VEHICLE TYPES</p><div className="flex flex-wrap gap-1.5">{info.vehicles.map((x) => <span key={x} className="text-[11px] px-2.5 py-1 rounded-full font-semibold" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>🚚 {x}</span>)}</div></div>)}
        <p className="text-[11px] mb-4" style={{ color: FAINT }}>Parcel shipping — contact the company directly to book.</p>

        <a href={company.owner_phone?`https://wa.me/${company.owner_phone.replace(/\D/g,"")}?text=${encodeURIComponent("Hi, I want to ship a parcel with "+company.company_name+" via SayyaraDrive. Please share price.")}`:`https://www.google.com/search?q=${encodeURIComponent(company.company_name+" parcel shipping "+countryName(country))}`} target="_blank" rel="noopener noreferrer" className="w-full mb-4 flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold" style={{background:GOLD,color:BG}}><Package size={15}/> Book Parcel Shipping</a>

        <div className="flex gap-2 mb-6">
          {company.owner_phone && (
            <a href={`tel:${company.owner_phone}`} className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>
              <Phone size={13} /> Call
            </a>
          )}
          {company.owner_phone && (
            <a
              href={`https://wa.me/${company.owner_phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi, I found ${company.company_name} on SayyaraDrive and I'd like to know more.`)}`}
              target="_blank" rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold"
              style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}
            >
              <Bot size={13} /> WhatsApp
            </a>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-10"><SearchingAnimation /></div>
        ) : (
          <>
            {allPhotos.length > 0 && (
              <>
                <p className="text-sm font-semibold mb-3" style={{ color: GREEN }}>PHOTOS</p>
                <div className="grid grid-cols-3 gap-2">
                  {allPhotos.map((url, i) => (
                    <img loading="lazy" decoding="async" key={i} src={url} alt="" className="aspect-square rounded-lg object-cover" style={{ border: `1px solid ${BORDER}` }} onError={(e) => { e.currentTarget.style.display = "none"; }} />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Logistics({ goBack, navigate, currentDriver }) {
  const [view, setView] = useState("companies");
  const [openCourier, setOpenCourier] = useState(null);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [pickupAddress, setPickupAddress] = useState(""); const [dropoffAddress, setDropoffAddress] = useState("");
  const [pickupContact, setPickupContact] = useState(""); const [dropoffContact, setDropoffContact] = useState("");
  const [senderName, setSenderName] = useState("");
  const [notes, setNotes] = useState("");
  const [size, setSize] = useState("small"); const [stage, setStage] = useState("input");
  const [chosenTier, setChosenTier] = useState(null);
  const chosen = PARCEL_SIZES.find((s) => s.id === size);
  const can = pickupAddress.trim() && dropoffAddress.trim() && dropoffContact.trim();
  const [bookingRef, setBookingRef] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeField, setActiveField] = useState(null); // "pickup" | "dropoff" | null
  const [pickupLive, setPickupLive] = useState([]);
  const [dropoffLive, setDropoffLive] = useState([]);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState("");
  const [pickupCoords, setPickupCoords] = useState(SAUDI_CITY_COORDS.Riyadh);
  const [dropoffCoords, setDropoffCoords] = useState(null);
  const [routeRequestId, setRouteRequestId] = useState(0);
  const [findingRoute, setFindingRoute] = useState(false);
  useEffect(() => { if (stage === "input") setBookingRef(null); }, [stage]);

  async function onPickupPinMove(coords) {
    setPickupCoords(coords);
    const label = await reverseGeocodeCoords(coords.lat, coords.lng);
    setPickupAddress(label);
  }

  async function findRoute() {
    if (!pickupAddress.trim() || !dropoffAddress.trim()) return;
    setFindingRoute(true);
    try {
      const res = await hereFetch(`https://geocode.search.hereapi.com/v1/geocode?q=${encodeURIComponent(dropoffAddress + ", Saudi Arabia")}`);
      const data = await res.json();
      const pos = data?.items?.[0]?.position;
      if (pos) {
        setDropoffCoords({ lat: pos.lat, lng: pos.lng });
        setRouteRequestId((n) => n + 1);
      }
    } catch (e) { /* best-effort */ }
    setFindingRoute(false);
  }

  // live autosuggest — same as ride booking
  useEffect(() => {
    if (activeField !== "pickup" || !pickupAddress.trim()) { setPickupLive([]); return; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const center = SAUDI_CITY_COORDS.Riyadh;
        const res = await hereFetch(`https://autosuggest.search.hereapi.com/v1/autosuggest?q=${encodeURIComponent(pickupAddress)}&at=${center.lat},${center.lng}&in=countryCode:SAU&limit=6&lang=en-US`);
        const data = await res.json();
        setPickupLive((data?.items || []).filter((it) => it.address?.label || it.title).map((it) => ({ label: it.address?.label || it.title })));
      } catch (e) {}
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [pickupAddress, activeField]);

  useEffect(() => {
    if (activeField !== "dropoff" || !dropoffAddress.trim()) { setDropoffLive([]); return; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const center = SAUDI_CITY_COORDS.Riyadh;
        const res = await hereFetch(`https://autosuggest.search.hereapi.com/v1/autosuggest?q=${encodeURIComponent(dropoffAddress)}&at=${center.lat},${center.lng}&in=countryCode:SAU&limit=6&lang=en-US`);
        const data = await res.json();
        setDropoffLive((data?.items || []).filter((it) => it.address?.label || it.title).map((it) => ({ label: it.address?.label || it.title })));
      } catch (e) {}
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [dropoffAddress, activeField]);

  function useMyLocationForPickup() {
    detectLocation({
      onStart: () => { setLocating(true); setLocError(""); },
      onSuccess: ({ label, lat, lng }) => { setPickupAddress(label); setPickupCoords({ lat, lng }); setLocating(false); setActiveField(null); },
      onError: (msg) => { setLocating(false); setLocError(msg); },
    });
  }

  function useMyLocationForDropoff() {
    detectLocation({
      onStart: () => { setLocating(true); setLocError(""); },
      onSuccess: ({ label }) => { setDropoffAddress(label); setLocating(false); setActiveField(null); },
      onError: (msg) => { setLocating(false); setLocError(msg); },
    });
  }

  async function confirmPickup() {
    alert("Pickup request sent! Cargo company will contact you.");
    return;
    const ref = `PARCEL-${Date.now().toString(36).toUpperCase()}`;
    setSaving(true);
    try {
      const { error: insertError } = await supabase.from("logistics_parcels").insert({
        booking_ref: ref,
        sender_name: senderName.trim() || currentDriver?.profile?.full_name || null,
        sender_phone: pickupContact.trim() || currentDriver?.profile?.mobile_number || null,
        recipient_phone: dropoffContact.trim(),
        pickup_address: pickupAddress.trim(),
        dropoff_address: dropoffAddress.trim(),
        pickup_lat: pickupCoords.lat,
        pickup_lng: pickupCoords.lng,
        parcel_size: size,
        courier: selectedCompany?.company_name || openCourier?.name || null,
        logistics_company_id: selectedCompany?.id || null,
        price: chosenTier ? chosenTier.price : chosen.price,
        notes: notes.trim() || null,
        status: "requested",
      });
      if (insertError) throw insertError;
    } catch (e) {
      setSaving(false);
      alert("Couldn't save your pickup request — please check your connection and try again.");
      return;
    }
    setSaving(false);
    setBookingRef(ref);
    setStage("confirmed");
  }
  if (stage === "confirmed") return (
    <div className="px-5 pt-20 flex flex-col items-center text-center" style={{ color: TEXT, background: LUX_BG, minHeight: "100%" }}>
      <CheckCircle2 size={44} color={GREEN} /><h2 className="mt-4 text-lg font-semibold">Pickup requested</h2>
      <p className="mt-1 text-sm" style={{ color: MUTE }}>{(selectedCompany?.company_name || openCourier?.name) ? `${selectedCompany?.company_name || openCourier?.name} will contact you on WhatsApp.` : "Driver will contact you on WhatsApp."}</p>
      <button onClick={() => setChatOpen(true)} className="w-full mt-6 flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold" style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}><MessageCircle size={15} /> Chat about this pickup</button>
      <button onClick={goBack} className="w-full mt-2 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Back home</button>
      <button onClick={() => setStage("cancelled")} className="w-full mt-2 rounded-full py-3 text-sm font-semibold" style={{ background: "transparent", color: "#C0755B" }}>Cancel pickup</button>
      {chatOpen && bookingRef && (
        <RideChat bookingRef={bookingRef} contextLabel={openCourier ? `Logistics — ${openCourier.name}` : "Logistics pickup"} onClose={() => setChatOpen(false)} />
      )}
    </div>
  );
  if (stage === "cancelled") return (
    <div className="px-5 pt-20 flex flex-col items-center text-center" style={{ color: TEXT }}>
      <X size={44} color="#C0755B" /><h2 className="mt-4 text-lg font-semibold">Pickup cancelled</h2>
      <p className="mt-1 text-sm" style={{ color: MUTE }}>No charge — your pickup request has been cancelled.</p>
      <button onClick={goBack} className="w-full mt-6 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Back home</button>
    </div>
  );

  return (
    <div style={{ color: LUX_TEXT, background: LUX_BG, minHeight: "100%" }}>
      {/* Dark hero + tabs panel (seamless) */}
      <div className="relative overflow-hidden" style={{ borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}>
        <img loading="lazy" decoding="async" src="https://images.pexels.com/photos/11040957/pexels-photo-11040957.jpeg?auto=compress&cs=tinysrgb&w=1200" alt="Logistics" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0" style={{ background: `linear-gradient(100deg, rgba(16,36,61,0.94) 0%, rgba(16,36,61,0.75) 55%, rgba(16,36,61,0.35) 100%)` }} />
        <div className="relative px-5 pt-6">
          <button onClick={goBack} aria-label="Go back" className="w-9 h-9 rounded-full flex items-center justify-center mb-5" style={{ background: "rgba(255,255,255,0.12)" }}>
            <ArrowLeft size={16} color="#fff" />
          </button>
          <h1 className="text-[30px] font-bold leading-[1.1] text-white" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
            Cargo<br /><span style={{ color: LUX_GOLD }}>Companies</span>
          </h1>
          <p className="text-xs font-semibold mt-3" style={{ color: "rgba(255,255,255,0.9)" }}>Gulf cargo & transport listings</p>
          <p className="text-xs mt-1 max-w-[220px]" style={{ color: "rgba(255,255,255,0.7)" }}>Browse companies, locations and services, then contact the company directly.</p>

          <div className="flex gap-5 mt-6 border-t" style={{ borderColor: "rgba(255,255,255,0.12)" }}>
            {[
              { id: "request", label: "Parcel Pickup", icon: Package },
              { id: "companies", label: "Cargo Companies", icon: Building2 },
            ].map((tb) => {
              const Icon = tb.icon;
              const active = view === tb.id;
              return (
                <button key={tb.id} onClick={() => setView(tb.id)} className="flex flex-col items-center gap-1.5 pt-4 pb-3 text-[11px] font-semibold" style={{ color: active ? LUX_GOLD : "rgba(255,255,255,0.6)", borderTop: active ? `2px solid ${LUX_GOLD}` : "2px solid transparent", marginTop: -1 }}>
                  <Icon size={16} />
                  {tb.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {view === "companies" && <div className="pt-5"><CargoCompaniesList navigate={navigate} onSelectCompany={(c) => { setSelectedCompany(c); setView("request"); }} /></div>}

      {view === "request" && (
      <div className="px-5 pt-5 max-w-5xl mx-auto">
        {selectedCompany && (
          <div className="rounded-2xl px-4 py-3 mb-4 flex items-center justify-between gap-3" style={{ background: "rgba(212,175,55,0.1)", border: `1px solid ${LUX_GOLD}` }}>
            <p className="text-sm" style={{ color: LUX_TEXT }}>Requesting via <span style={{ fontWeight: 700 }}>{selectedCompany.company_name}</span></p>
            <button onClick={() => setSelectedCompany(null)} className="text-xs font-semibold shrink-0" style={{ color: LUX_MUTE }}>Clear</button>
          </div>
        )}
        <div className="rounded-2xl p-4 mb-5 flex items-center justify-between gap-3" style={{ background: LUX_NAVY }}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full flex items-center justify-center shrink-0" style={{ background: "rgba(212,175,55,0.18)" }}><Truck size={18} color={LUX_GOLD} /></div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white">List Your Cargo Company</p>
              <p className="text-[11px] leading-snug mt-0.5" style={{ color: "rgba(255,255,255,0.65)" }}>Register your cargo or transport company listing.</p>
            </div>
          </div>
          <button onClick={() => navigate("register_logistics")} className="shrink-0 rounded-full px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5" style={luxGoldBtn}>
            Apply Now <ChevronRight size={13} />
          </button>
        </div>

        {chosenTier && (
          <div className="rounded-xl px-4 py-3 mb-4 flex items-center justify-between" style={{ background: LUX_CARD_TINT, border: `1px solid ${LUX_BORDER}` }}>
            <p className="text-xs" style={{ color: LUX_MUTE }}>Selected: <span style={{ color: LUX_GOLD_DEEP, fontWeight: 600 }}>{openCourier?.name || chosenTier.label}</span></p>
            <button onClick={() => setChosenTier(null)} className="text-[11px]" style={{ color: "#C0755B" }}>Clear</button>
          </div>
        )}

        <CargoCompaniesStrip navigate={navigate} setView={setView} />

        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-semibold" style={{ color: LUX_NAVY }}>Pickup Location on Map</p>
          <span className="text-[10px]" style={{ color: LUX_FAINT }}>Drag pin to fine-tune</span>
        </div>
        <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${LUX_BORDER}` }}>
          <PinMapPicker coords={pickupCoords} onMove={onPickupPinMove} height={190} destination={dropoffCoords} routeRequestId={routeRequestId} />
        </div>
        <button
          onClick={findRoute}
          disabled={findingRoute || !pickupAddress.trim() || !dropoffAddress.trim()}
          className="w-full mt-2 mb-6 flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold"
          style={(!pickupAddress.trim() || !dropoffAddress.trim()) ? { background: LUX_BORDER_SOFT, color: LUX_FAINT } : luxGoldBtn}
        >
          <Route size={13} /> {findingRoute ? "Finding route…" : "Find route to drop-off"}
        </button>

        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold" style={{ color: LUX_NAVY }}>Pickup Details</p>
          <button onClick={useMyLocationForPickup} disabled={locating} className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: LUX_GOLD_DEEP }}>
            <Navigation size={13} /> {locating ? "Detecting…" : "Use my current location"}
          </button>
        </div>
        {locError && <p className="text-[11px] mb-2" style={{ color: "#C0755B" }}>{locError}</p>}

        <div className="rounded-2xl mb-6 overflow-hidden" style={luxCardStyle}>
          <div className="relative flex items-center gap-3 px-4 py-3.5" style={{ borderBottom: `1px solid ${LUX_BORDER_SOFT}` }}>
            <MapPin size={15} color={LUX_ACCENT} />
            <input
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              onFocus={() => setActiveField("pickup")}
              onBlur={() => setTimeout(() => setActiveField((f) => (f === "pickup" ? null : f)), 150)}
              placeholder="Pickup address"
              className="bg-transparent outline-none text-sm w-full"
              style={{ color: LUX_TEXT }}
            />
            <button onClick={useMyLocationForPickup} aria-label="Use current location for pickup"><Navigation size={14} color={LUX_FAINT} /></button>
            {activeField === "pickup" && pickupAddress.trim() && pickupLive.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 rounded-xl overflow-hidden z-20" style={{ background: LUX_CARD, border: `1px solid ${LUX_BORDER}` }}>
                {pickupLive.map((p) => (
                  <button key={p.label} onMouseDown={() => { setPickupAddress(p.label); setActiveField(null); }} className="w-full flex items-center gap-2 px-4 py-2.5 text-left text-xs" style={{ borderBottom: `1px solid ${LUX_BORDER_SOFT}`, color: LUX_TEXT }}>
                    <MapPin size={12} color={LUX_FAINT} /> {p.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative flex items-center gap-3 px-4 py-3.5" style={{ borderBottom: `1px solid ${LUX_BORDER_SOFT}` }}>
            <MapPin size={15} color={LUX_GOLD_DEEP} />
            <input
              value={dropoffAddress}
              onChange={(e) => setDropoffAddress(e.target.value)}
              onFocus={() => setActiveField("dropoff")}
              onBlur={() => setTimeout(() => setActiveField((f) => (f === "dropoff" ? null : f)), 150)}
              placeholder="Drop-off address"
              className="bg-transparent outline-none text-sm w-full"
              style={{ color: LUX_TEXT }}
            />
            <button onClick={useMyLocationForDropoff} aria-label="Use current location for drop-off"><Navigation size={14} color={LUX_FAINT} /></button>
            {activeField === "dropoff" && dropoffAddress.trim() && dropoffLive.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 rounded-xl overflow-hidden z-20" style={{ background: LUX_CARD, border: `1px solid ${LUX_BORDER}` }}>
                {dropoffLive.map((p) => (
                  <button key={p.label} onMouseDown={() => { setDropoffAddress(p.label); setActiveField(null); }} className="w-full flex items-center gap-2 px-4 py-2.5 text-left text-xs" style={{ borderBottom: `1px solid ${LUX_BORDER_SOFT}`, color: LUX_TEXT }}>
                    <MapPin size={12} color={LUX_FAINT} /> {p.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 px-4 py-3.5" style={{ borderBottom: `1px solid ${LUX_BORDER_SOFT}` }}>
            <Phone size={15} color={LUX_MUTE} />
            <input value={dropoffContact} onChange={(e) => setDropoffContact(e.target.value)} placeholder="Recipient contact" className="bg-transparent outline-none text-sm w-full" style={{ color: LUX_TEXT }} />
          </div>

          <div className="flex items-center gap-3 px-4 py-3.5">
            <Send size={14} color={LUX_MUTE} style={{ transform: "rotate(45deg)" }} />
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Additional notes (optional)" className="bg-transparent outline-none text-sm w-full" style={{ color: LUX_TEXT }} />
          </div>
        </div>

        <p className="text-sm font-semibold mb-3" style={{ color: LUX_NAVY }}>Select Vehicle Size</p>
        <div className="grid grid-cols-3 gap-2.5 mb-6">
          {PARCEL_SIZES.map((s) => {
            const isSel = size === s.id;
            return (
              <button key={s.id} onClick={() => setSize(s.id)} className="flex flex-col items-center gap-1.5 rounded-xl px-2 py-4 text-center" style={isSel ? { background: LUX_CARD_TINT, border: `1.5px solid ${LUX_GOLD}` } : { background: LUX_CARD, border: `1px solid ${LUX_BORDER_SOFT}` }}>
                <Package size={20} color={isSel ? LUX_GOLD_DEEP : LUX_FAINT} />
                <p className="text-xs font-semibold" style={{ color: isSel ? LUX_NAVY : LUX_TEXT }}>{s.label}</p>
                <p className="text-[10px]" style={{ color: LUX_FAINT }}>{s.sub}</p>
              </button>
            );
          })}
        </div>

        <button onClick={() => can && !saving && confirmPickup()} disabled={!can || saving} className="w-full rounded-full py-3.5 text-sm font-semibold mb-6 flex items-center justify-center gap-2" style={can && !saving ? luxGoldBtn : { background: LUX_BORDER_SOFT, color: LUX_FAINT }}>
          <Package size={15} /> {saving ? "Requesting..." : "Request Pickup"} {can && !saving && <ChevronRight size={15} />}
        </button>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8 pb-2">
          {[
            { icon: Shield, title: "Verify First", sub: "Check company details" },
            { icon: Clock, title: "Direct Contact", sub: "Ask price & timing" },
            { icon: MapPin, title: "Locations", sub: "Cities & branches" },
            { icon: HelpCircle, title: "Support", sub: SUPPORT_EMAIL },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="flex items-start gap-2">
                <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0" style={{ background: "rgba(212,175,55,0.14)" }}><Icon size={14} color={LUX_GOLD_DEEP} /></div>
                <div><p className="text-[11px] font-semibold" style={{ color: LUX_NAVY }}>{f.title}</p><p className="text-[10px]" style={{ color: LUX_FAINT }}>{f.sub}</p></div>
              </div>
            );
          })}
        </div>
      </div>
      )}
    </div>
  );
}

function cleanListingText(text) {
  return String(text || "")
    .replace(/https?:\/\/[^\s)]+/gi, "")
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "")
    .split("||").map((x) => x.replace(/^\s*(source|checked|note|apply|url|link)\s*:\s*/i, "").trim()).filter(Boolean).join(" · ")
    .replace(/\s+/g, " ").trim();
}
function firstUrlIn(text) { const m = String(text || "").match(/https?:\/\/[^\s)]+/i); return m ? m[0] : null; }

/* ---------- JOBS ---------- */
const JOB_CATEGORIES = ["All", "General", "Driving", "Delivery", "Support", "Operations"];
const EXTERNAL_JOB_SITES = [
  { name: "LinkedIn", url: "https://www.linkedin.com/jobs/search/?keywords=driver%20saudi%20arabia", icon: Link, tag: "Global", tagColor: "#5B8FD4", gradient: "linear-gradient(135deg, #2C4EA8, #1B2F6B)", description: "World's largest professional network. Find driver and logistics roles across KSA." },
  { name: "Bayt", url: "https://www.bayt.com/en/saudi-arabia/jobs/driver-jobs/", icon: Briefcase, tag: "Job site", tagColor: "#E05C7A", gradient: "linear-gradient(135deg, #C0447A, #7A2050)", description: "Middle East's leading job site. Transport & driving jobs in Gulf countries." },
  { name: "GulfTalent", url: "https://www.gulftalent.com/saudi-arabia/jobs", icon: Globe, tag: "Gulf Jobs", tagColor: "#3FBFA6", gradient: "linear-gradient(135deg, #14453F, #0B2320)" , description: "Premier Gulf region job board. Driver, chauffeur, and fleet positions in KSA." },
  { name: "Indeed KSA", saudiOnly: true, url: "https://sa.indeed.com/jobs?q=driver", icon: Search, tag: "Job site", tagColor: "#5B8FD4", gradient: "linear-gradient(135deg, #1E3A72, #12234A)", description: "Search millions of jobs. Driving, delivery, and logistics across all Saudi cities." },
  { name: "Tanqeeb", saudiOnly: true, url: "https://sa.tanqeeb.com/", icon: MapPinned, tag: "Saudi Platform", tagColor: "#3FBFA6", gradient: "linear-gradient(135deg, #15505B, #0C2E35)", description: "Saudi Arabia's national employment platform. Local driver & logistics jobs." },
  { name: "NaukriGulf", url: "https://www.naukrigulf.com/", icon: Trophy, tag: "Job site", tagColor: "#A78BFA", gradient: "linear-gradient(135deg, #4C3D8C, #2A2255)", description: "Trusted Gulf job portal. Transport & driving vacancies in KSA." },
];
const JOB_TABS = [
  { id: "openings", label: "Job Openings", icon: Search },
  { id: "post", label: "Post a Job", icon: Plus },
  { id: "platforms", label: "Job Platforms", icon: Circle },
];

function JobDescription({ text }) {
  const [expanded, setExpanded] = useState(false);
  const LIMIT = 90;
  const clean = cleanListingText(text);
  if (!clean) return null;
  const isLong = clean.length > LIMIT;
  const shown = expanded || !isLong ? clean : clean.slice(0, LIMIT).trim() + "…";
  return (
    <p className="text-[11px] mt-2 leading-relaxed" style={{ color: MUTE }}>
      {shown}
      {isLong && (
        <button
          onClick={(e) => { e.stopPropagation(); setExpanded((v) => !v); }}
          className="ml-1 font-semibold"
          style={{ color: GOLD }}
        >
          {expanded ? "Show less" : "Read more"}
        </button>
      )}
    </p>
  );
}

function JobsPortal({ goBack, navigate }) { const country=useCountry();
  const [tab, setTab] = useState("openings");
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [dbJobs, setDbJobs] = useState([]);
  const [applyJob, setApplyJob] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [applicantsLoading, setApplicantsLoading] = useState(true);
  const [form, setForm] = useState({ name: "", phone: "", email: "", cv: null, extraDocs: null, cover: "" });
  const [submitted, setSubmitted] = useState(false);
  const can = form.name.trim() && form.phone.trim() && form.cv;
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState("");

  async function submitApplication() {
    if (!can || !applyJob) return;
    setApplying(true);
    setApplyError("");
    try {
      let cvUrl = null;
      if (form.cv) {
        const ext = form.cv.name.split(".").pop() || "pdf";
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: cvErr } = await supabase.storage.from("job-applications").upload(fileName, form.cv);
        if (cvErr) throw cvErr;
        const { data: pub } = supabase.storage.from("job-applications").getPublicUrl(fileName);
        cvUrl = pub.publicUrl;
      }
      const extraUrls = [];
      if (form.extraDocs && form.extraDocs.length > 0) {
        for (const file of Array.from(form.extraDocs)) {
          const ext = file.name.split(".").pop() || "pdf";
          const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
          const { error: docErr } = await supabase.storage.from("job-applications").upload(fileName, file);
          if (docErr) continue;
          const { data: pub } = supabase.storage.from("job-applications").getPublicUrl(fileName);
          extraUrls.push(pub.publicUrl);
        }
      }
      const realJobId = typeof applyJob.id === "string" && applyJob.id.startsWith("db-") ? applyJob.id.slice(3) : null;
      const { error: insertError } = await supabase.from("job_applications").insert({
        job_id: realJobId,
        job_title: applyJob.title,
        job_company: applyJob.company,
        employer_email: applyJob.email || null,
        employer_phone: applyJob.phone || null,
        applicant_name: form.name.trim(),
        applicant_phone: form.phone.trim(),
        applicant_email: form.email.trim() || null,
        cover_message: form.cover.trim() || null,
        cv_url: cvUrl,
        extra_doc_urls: extraUrls,
        status: "new",
      });
      if (insertError) throw insertError;
      // Best-effort email notification — application is already saved regardless of outcome.
      if (applyJob.email) {
        supabase.functions.invoke("notify-job-application", {
          body: {
            employerEmail: applyJob.email,
            jobTitle: applyJob.title,
            jobCompany: applyJob.company,
            applicantName: form.name.trim(),
            applicantPhone: form.phone.trim(),
            applicantEmail: form.email.trim() || null,
            coverMessage: form.cover.trim() || null,
            cvUrl,
          },
        }).then(({ data, error }) => {
          if (error) console.error("Job notification email failed:", error);
          else if (data && !data.success) console.warn("Job notification email did not send:", data.reason);
        }).catch((e) => console.error("Job notification email failed:", e));
      } else {
        console.warn("No employer email on this job posting — notification email skipped.");
      }
      setSubmitted(true);
    } catch (e) {
      setApplyError(e.message || "Couldn't submit your application. Please try again.");
    } finally {
      setApplying(false);
    }
  }

  const [postForm, setPostForm] = useState({ title: "", company: "", email: "", password: "", city: "" }); useEffect(()=>{ setPostForm((f)=>countryCities(country).includes(f.city)?f:{...f,city:countryCities(country)[0]}); },[country]);
  const [postSubmitting, setPostSubmitting] = useState(false);
  const [postDone, setPostDone] = useState(false);
  const [postError, setPostError] = useState("");
  const postCan = postForm.title.trim() && postForm.company.trim() && postForm.email.trim() && postForm.password.length >= 6;

  async function loadJobs() {
    const { data } = await supabase.from("jobs").select("id,title,company,location,pay,job_type,category,created_at,phone,email,description,source,external_url").eq("status", "active").order("created_at", { ascending: false }).limit(1000);
    if (data) {
      setDbJobs(data.map((r) => ({
        id: `db-${r.id}`,
        title: r.title || "Driver job",
        company: r.company || "Employer — contact for details",
        location: r.location || "Contact employer for city",
        pay: r.pay || "Salary on request",
        type: r.job_type || null,
        category: /delivery/i.test(`${r.title || ""} ${r.description || ""}`) ? "Delivery" : (r.category || null),
        posted: r.created_at ? new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : null,
        phone: r.phone,
        email: r.email,
        description: r.description,
        source: r.source || "sayyaradrive",
        externalUrl: r.external_url || firstUrlIn(r.description),
      })));
    }
  }
  useEffect(() => { loadJobs(); }, []);
  useEffect(() => {
    if (tab !== "applicants") return;
    let cancelled = false;
    async function loadApplicants() {
      setApplicantsLoading(true);
      const { data } = await supabase.from("job_applications").select("*").order("created_at", { ascending: false });
      if (!cancelled) { setApplicants(data || []); setApplicantsLoading(false); }
    }
    loadApplicants();
    return () => { cancelled = true; };
  }, [tab]);

  const allJobs = dbJobs.filter(j=>inCountry(country,j.location,j.company));
  const [showCount,setShowCount]=useState(20); const [cityFilter,setCityFilter]=useState("All");
  useEffect(()=>{ setShowCount(20); setCityFilter("All"); setApplyJob(null); },[country,category,query]);
  const filteredAll = [...allJobs].sort((a,b)=>(/driver/i.test(b.title+" "+b.category)?1:0)-(/driver/i.test(a.title+" "+a.category)?1:0)).filter((j) =>
    (category === "All" || j.category === category) &&
    (cityFilter === "All" || isLocal(j.location,cityFilter)) &&
    smartMatch([j.title,j.company,j.location,j.description,j.category].join(" "),query)
  ); const filtered=filteredAll.slice(0,showCount);

  async function submitPost() {
    setPostSubmitting(true);
    setPostError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(postForm.email.trim())) {
      setPostError("Please enter a valid email — this is how you'll log in to manage this posting.");
      setPostSubmitting(false);
      return;
    }
    if (postForm.password.length < 6) {
      setPostError("Password must be at least 6 characters.");
      setPostSubmitting(false);
      return;
    }
    let authUserId = null;
    // If already logged in (e.g. posting a second job), reuse the session
    // instead of trying to sign up again.
    const { data: { user: existingUser } } = await supabase.auth.getUser();
    if (existingUser) {
      authUserId = existingUser.id;
    } else {
      try {
        authUserId = await signUpOrLinkExisting(postForm.email.trim(), postForm.password, { role: "employer" });
      } catch (e) {
        setPostError(e.message || "Couldn't create your login — please try again.");
        setPostSubmitting(false);
        return;
      }
    }
    // Supabase queries return an { error } object on failure rather than throwing —
    // that error must be checked explicitly, or a failed post silently shows as "success".
    const { error } = await supabase.from("jobs").insert({
      title: postForm.title,
      company: postForm.company,
      location: `${postForm.city || countryCities(country)[0]}, ${countryName(country)}`,
      pay: "Salary on request",
      job_type: "Full-time",
      category: "Driving",
      phone: "",
      email: postForm.email,
      auth_user_id: authUserId,
      description: postForm.title,
      status: "active",
    });
    if (error) {
      setPostError("Couldn't post your job. Please check your details and try again.");
      setPostSubmitting(false);
      return;
    }
    await loadJobs();
    setPostSubmitting(false);
    setPostDone(true);
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="Jobs" onBack={goBack} />

      {/* Hero */}
      <div className="px-5 mb-6 text-center">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full mb-4" style={{ background: "rgba(217,166,83,0.14)", border: `1px solid rgba(217,166,83,0.3)` }}>
          <Briefcase size={11} color={GOLD} />
          <span className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: GOLD }}>Jobs portal</span>
        </div>
        <h2 className="text-2xl font-bold leading-tight" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Driver Jobs Portal</h2>
        <p className="text-xs mt-2" style={{ color: MUTE }}>Driver openings in {countryName(country)}. Verify with the employer — never pay a fee to apply.</p>
        <div className="flex flex-wrap justify-center gap-3 mt-4 text-[10px]" style={{ color: FAINT }}>
          <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full" style={{ background: GREEN }} /> {allJobs.length} active openings</span>
          <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full" style={{ background: GOLD }} /> {countryName(country)}</span>
          <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full" style={{ background: GREEN }} /> Multiple cities</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-5 mb-5 flex gap-2 overflow-x-auto">
        {JOB_TABS.map((tb) => {
          const Icon = tb.icon;
          return (
            <button key={tb.id} onClick={() => setTab(tb.id)} className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0" style={{ background: tab === tb.id ? GOLD : CARD, color: tab === tb.id ? BG : MUTE, border: tab === tb.id ? "none" : `1px solid ${BORDER}` }}>
              <Icon size={12} /> {tb.label}
            </button>
          );
        })}
        <button onClick={() => navigate("employer_login")} className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0" style={{ background: "transparent", border: `1px solid ${BORDER}`, color: MUTE }}>
          <Key size={12} /> Manage my postings
        </button>
      </div>

      {/* Job Openings tab */}
      {tab === "openings" && (
        <>
          <div className="px-5 mb-4">
            <div className="flex gap-2 mb-2.5"><div className="flex items-center gap-2 rounded-full px-4 py-2.5 flex-1" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <Search size={15} color={FAINT} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search job title, company, city..." className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
            </div><div className="flex items-center gap-1.5 rounded-full px-3 py-2.5 shrink-0" style={{ background: CARD, border: `1px solid ${BORDER}` }}><MapPin size={13} color={GOLD} /><select value={cityFilter} onChange={(e)=>setCityFilter(e.target.value)} aria-label="City" className="bg-transparent outline-none text-xs max-w-[110px]" style={{ color: TEXT }}><option value="All" style={{ background: CARD }}>All cities</option>{countryCities(country).map((c)=><option key={c} value={c} style={{ background: CARD }}>{c}</option>)}</select></div></div>
            <div className="flex items-center justify-between">
              <div className="flex gap-2 overflow-x-auto">
                {JOB_CATEGORIES.map((c) => (
                  <button key={c} onClick={() => setCategory(c)} className="px-3 py-1.5 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0" style={{ background: category === c ? GOLD : CARD, color: category === c ? BG : MUTE, border: category === c ? "none" : `1px solid ${BORDER}` }}>{c}</button>
                ))}
              </div>
              <span className="text-[11px] ml-3 shrink-0" style={{ color: FAINT }}>{filteredAll.length} openings</span>
            </div>
          </div>

          <div className="px-5 grid grid-cols-1 lg:grid-cols-2 gap-2.5">
            {filtered.map((j) => (
              <div key={j.id} className="rounded-2xl px-4 py-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-sm font-bold" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>
                    {j.company.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold leading-tight">{j.title}</p>
                    <p className="text-[12px] mt-0.5" style={{ color: GOLD }}>{j.company}</p>
                  </div>
                  {j.externalUrl ? (
                    <a href={j.externalUrl} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-full text-[11px] font-semibold shrink-0" style={{ background: GOLD, color: BG }}>Apply now</a>
                  ) : (
                    <button onClick={() => setApplyJob(j)} className="px-3 py-1.5 rounded-full text-[11px] font-semibold shrink-0" style={{ background: GOLD, color: BG }}>Apply now</button>
                  )}
                </div>
                
                {(j.type || j.category) && <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {j.type && <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold" style={{ background: "rgba(91,143,212,0.15)", color: GREEN }}>{j.type}</span>}
                  {j.category && <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold" style={{ background: BORDER, color: MUTE }}>{j.category}</span>}
                </div>}
                <JobDescription text={j.description} />
                <div className="flex flex-wrap items-center gap-3 mt-3 text-[11px]" style={{ color: MUTE }}>
                  <span className="flex items-center gap-1">📍 {j.location}</span>
                  <span className="flex items-center gap-1 font-semibold" style={{ color: GOLD }}>{j.pay}</span>
                  {j.posted && <span>Posted {j.posted}</span>}
                  {j.phone && <span className="flex items-center gap-1"><Phone size={11} /> {j.phone}</span>}
                </div>
              </div>
            ))}
            {filteredAll.length === 0 && <p className="text-sm text-center py-8" style={{ color: FAINT }}>No openings match your search.</p>}{showCount<filteredAll.length && <button onClick={()=>setShowCount(c=>c+20)} className="w-full rounded-full py-3 text-sm font-semibold" style={{background:GOLD,color:BG}}>Show more jobs ({filteredAll.length-showCount} more)</button>}
          </div>
        </>
      )}

      {/* Post a Job tab */}
      {tab === "post" && (
        <div className="px-5">
          {!postDone ? (
            <>
              <div className="rounded-2xl px-4 py-4 mb-5" style={{ background: "rgba(217,166,83,0.1)", border: `1px solid rgba(217,166,83,0.3)` }}>
                <div className="flex items-center gap-2">
                  <Plus size={16} color={GOLD} />
                  <h2 className="text-base font-semibold">Post a Job Opening</h2>
                </div>
                <p className="text-[11px] mt-1" style={{ color: MUTE }}>Jobs page only: driver/work vacancies. Cars for rent go to Car Rentals, items for sale to Marketplace, restaurants to Food, cargo companies to Cargo.</p>
              </div>

              <div className="flex flex-col gap-4">
                <div>
                  <p className="text-xs font-medium mb-1.5" style={{ color: MUTE }}>Job Title & Details <span style={{ color: "#C0755B" }}>*</span></p>
                  <textarea value={postForm.title} onChange={(e) => setPostForm({ ...postForm, title: e.target.value })} placeholder={`e.g. Senior Delivery Driver — full-time, ${postForm.city || countryCities(country)[0]}, 4000–6000 ${countryCurrency(country)}/month, valid license required...`} rows={6} className="w-full rounded-xl px-4 py-3 text-sm outline-none resize-none" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }} />
                </div>

                <div>
                  <p className="text-xs font-medium mb-1.5" style={{ color: MUTE }}>Company Name <span style={{ color: "#C0755B" }}>*</span></p>
                  <div className="flex items-center gap-2 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                    <Briefcase size={13} color={GOLD} />
                    <input value={postForm.company} onChange={(e) => setPostForm({ ...postForm, company: e.target.value })} placeholder="e.g. Golden Transport Fleet" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium mb-1.5" style={{ color: MUTE }}>City ({countryName(country)})</p>
                  <select value={postForm.city} onChange={(e)=>setPostForm({ ...postForm, city: e.target.value })} aria-label="Job city" className="w-full rounded-xl px-4 py-3 text-sm outline-none" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }}>{countryCities(country).map((c)=><option key={c} value={c} style={{ background: CARD }}>{c}</option>)}</select>
                </div>
                <div>
                  <p className="text-xs font-medium mb-1.5" style={{ color: MUTE }}>Contact Email <span style={{ color: "#C0755B" }}>*</span></p>
                  <input value={postForm.email} onChange={(e) => setPostForm({ ...postForm, email: e.target.value })} placeholder="hr@company.com" className="w-full rounded-xl px-4 py-3 text-sm outline-none" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }} />
                </div>

                <div>
                  <p className="text-xs font-medium mb-1.5" style={{ color: MUTE }}>Set a Password <span style={{ color: "#C0755B" }}>*</span></p>
                  <input value={postForm.password} onChange={(e) => setPostForm({ ...postForm, password: e.target.value })} placeholder="Min 6 characters" type="password" className="w-full rounded-xl px-4 py-3 text-sm outline-none" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }} />
                  <p className="text-[10px] mt-1.5" style={{ color: FAINT }}>This becomes your login — only you can edit or remove this posting later.</p>
                </div>

                {postError && <p className="text-[12px] text-center" style={{ color: "#C0755B" }}>{postError}</p>}
                <button onClick={submitPost} disabled={!postCan || postSubmitting} className="w-full flex items-center justify-center gap-2 rounded-full py-3.5 text-sm font-semibold mt-2" style={{ background: postCan ? GOLD : BORDER, color: postCan ? BG : "#5C736D" }}>
                  <Send size={14} /> {postSubmitting ? "Publishing…" : "Publish Job Opening"}
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center text-center py-8">
              <CheckCircle2 size={44} color={GREEN} />
              <h2 className="mt-4 text-lg font-semibold">Job posted</h2>
              <p className="text-xs mt-1" style={{ color: MUTE }}>Your listing is now live under Job Openings.</p>
              <button onClick={() => { setPostDone(false); setPostForm({ title: "", company: "", email: "", password: "", city: countryCities(country)[0] }); setTab("openings"); }} className="w-full max-w-xs mt-6 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>View openings</button>
            </div>
          )}
        </div>
      )}

      {/* My Applicants tab */}
      {tab === "applicants" && (
        <div className="px-5">
          {applicantsLoading ? (
            <div className="flex justify-center py-12"><SearchingAnimation /></div>
          ) : applicants.length === 0 ? (
            <div className="flex flex-col items-center text-center py-12">
              <Users size={32} color={FAINT} />
              <p className="text-sm font-semibold mt-3">No applicants yet</p>
              <p className="text-xs mt-1" style={{ color: FAINT }}>Once candidates apply to your posted jobs, they'll show up here.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 pb-6">
              {applicants.map((a) => (
                <div key={a.id} className="rounded-2xl p-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-semibold">{a.applicant_name}</p>
                      <p className="text-[11px] mt-0.5" style={{ color: FAINT }}>Applied for {a.job_title || "a job"}{a.job_company ? ` · ${a.job_company}` : ""}</p>
                    </div>
                    <span className="text-[9px] px-2 py-0.5 rounded-full font-semibold shrink-0" style={{ background: "rgba(217,166,83,0.15)", color: GOLD }}>NEW</span>
                  </div>
                  <div className="flex flex-wrap gap-3 mt-2.5 text-xs" style={{ color: MUTE }}>
                    <a href={`tel:${a.applicant_phone}`} className="flex items-center gap-1.5" style={{ color: GREEN }}><Phone size={12} /> {a.applicant_phone}</a>
                    {a.applicant_email && <span className="flex items-center gap-1.5"><Mail size={12} /> {a.applicant_email}</span>}
                  </div>
                  {a.cover_message && <p className="text-xs mt-2 leading-relaxed" style={{ color: MUTE }}>{a.cover_message}</p>}
                  <div className="flex gap-2 mt-3">
                    {a.cv_url && (
                      <a href={a.cv_url} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>
                        <Send size={12} style={{ transform: "rotate(-45deg)" }} /> View CV
                      </a>
                    )}
                    <a
                      href={`https://wa.me/${a.applicant_phone.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold"
                      style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}
                    >
                      <Bot size={12} /> WhatsApp
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Job Platforms tab */}
      {tab === "platforms" && (
        <div className="px-5">
          <h2 className="text-lg font-bold text-center" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Trusted Job Platforms</h2>
          <p className="text-xs text-center mt-1.5 mb-5" style={{ color: MUTE }}>Browse the largest, most trusted job platforms in {countryName(country)} and the Gulf.</p>
          <div className="flex flex-col gap-4">
            {EXTERNAL_JOB_SITES.filter((s)=>country==="SA"||!s.saudiOnly).map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.name} className="rounded-2xl p-5 relative overflow-hidden" style={{ background: s.gradient, border: `1px solid ${BORDER}` }}>
                  <span className="absolute top-4 right-4 px-2.5 py-1 rounded-full text-[9px] font-bold" style={{ background: "rgba(0,0,0,0.35)", color: s.tagColor }}>{s.tag}</span>
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4" style={{ background: "rgba(255,255,255,0.12)" }}>
                    <Icon size={24} color="#fff" />
                  </div>
                  <p className="text-base font-bold" style={{ color: "#fff" }}>{s.name}</p>
                  <p className="text-[12px] mt-1.5 leading-relaxed" style={{ color: "rgba(255,255,255,0.75)" }}>{s.description}</p>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 rounded-full py-3 text-xs font-semibold mt-4"
                    style={{ background: "rgba(255,255,255,0.16)", color: "#fff" }}
                  >
                    <ArrowRightLeft size={12} style={{ transform: "rotate(45deg)" }} /> Browse Jobs
                  </a>
                </div>
              );
            })}
          </div>
          <p className="text-[10px] text-center mt-5" style={{ color: FAINT }}>SayyaraDrive does not control external job platform content. Links open official websites.</p>
        </div>
      )}

      {applyJob && (
        <div className="fixed inset-0 flex items-end justify-center z-40" style={{ background: "rgba(0,0,0,0.6)" }}>
          <div className="w-full max-w-md rounded-t-3xl p-5 overflow-y-auto" style={{ background: CARD, border: `1px solid ${BORDER}`, maxHeight: "88vh" }}>
            {!submitted ? (
              <>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h2 className="text-base font-semibold">Apply for this Job</h2>
                    <p className="text-xs mt-0.5" style={{ color: FAINT }}>{applyJob.title} · {applyJob.company} · {applyJob.location}</p>
                  </div>
                  <button onClick={() => setApplyJob(null)}><X size={18} color={MUTE} /></button>
                </div>

                <div className="flex flex-col gap-4">
                  <div>
                    <p className="text-xs font-medium mb-1.5" style={{ color: MUTE }}>Full Name <span style={{ color: "#C0755B" }}>*</span></p>
                    <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your full name" className="w-full rounded-xl px-4 py-3 text-sm outline-none" style={{ background: BG, border: `1px solid ${BORDER}`, color: TEXT }} />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-xs font-medium mb-1.5" style={{ color: MUTE }}>Phone <span style={{ color: "#C0755B" }}>*</span></p>
                      <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder={`${countryDial(country)} 5X XXX XXXX`} className="w-full rounded-xl px-4 py-3 text-sm outline-none" style={{ background: BG, border: `1px solid ${BORDER}`, color: TEXT }} />
                    </div>
                    <div>
                      <p className="text-xs font-medium mb-1.5" style={{ color: MUTE }}>Email</p>
                      <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@email.com" className="w-full rounded-xl px-4 py-3 text-sm outline-none" style={{ background: BG, border: `1px solid ${BORDER}`, color: TEXT }} />
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium mb-1.5" style={{ color: MUTE }}>CV / Resume (PDF, DOC, DOCX) <span style={{ color: "#C0755B" }}>*</span></p>
                    <label className="flex flex-col items-center justify-center gap-2 rounded-xl py-6 cursor-pointer" style={{ background: BG, border: `1.5px dashed ${BORDER}` }}>
                      <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={(e) => setForm({ ...form, cv: e.target.files?.[0] || null })} />
                      <Send size={18} color={form.cv ? GREEN : FAINT} style={{ transform: "rotate(-45deg)" }} />
                      <p className="text-xs font-medium" style={{ color: form.cv ? GREEN : MUTE }}>{form.cv ? form.cv.name : "Click to upload your CV"}</p>
                      {!form.cv && <p className="text-[10px]" style={{ color: FAINT }}>PDF, DOC, DOCX</p>}
                    </label>
                  </div>

                  <div>
                    <p className="text-xs font-medium mb-1.5" style={{ color: MUTE }}>Additional Documents (optional)</p>
                    <label className="flex items-center justify-center gap-2 rounded-xl py-3 cursor-pointer" style={{ background: BG, border: `1px solid ${BORDER}` }}>
                      <input type="file" multiple className="hidden" onChange={(e) => setForm({ ...form, extraDocs: e.target.files })} />
                      <Send size={13} color={MUTE} style={{ transform: "rotate(-45deg)" }} />
                      <p className="text-xs font-medium" style={{ color: MUTE }}>{form.extraDocs && form.extraDocs.length > 0 ? `${form.extraDocs.length} file(s) selected` : "Add documents"}</p>
                    </label>
                  </div>

                  <div>
                    <p className="text-xs font-medium mb-1.5 flex items-center gap-1.5" style={{ color: MUTE }}>Cover Message</p>
                    <textarea value={form.cover} onChange={(e) => setForm({ ...form, cover: e.target.value })} placeholder="Why are you a good fit for this role?" rows={3} className="w-full rounded-xl px-4 py-3 text-sm outline-none resize-none" style={{ background: BG, border: `1px solid ${BORDER}`, color: TEXT }} />
                  </div>

                  {applyJob.phone && (
                    <a
                      href={`https://wa.me/${applyJob.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi, I'm interested in the ${applyJob.title} position at ${applyJob.company}.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold"
                      style={{ background: "rgba(91,143,212,0.18)", color: GREEN }}
                    >
                      <Bot size={15} /> Contact employer on WhatsApp
                    </a>
                  )}

                  {applyError && <p className="text-[12px] text-center" style={{ color: "#C0755B" }}>{applyError}</p>}
                  <div className="flex gap-2 mt-1">
                    <button onClick={() => setApplyJob(null)} className="flex-1 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Cancel</button>
                    <button onClick={submitApplication} disabled={!can || applying} className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-3 text-sm font-semibold" style={{ background: can ? GOLD : BORDER, color: can ? BG : "#5C736D" }}>
                      <Send size={13} /> {applying ? "Submitting…" : "Submit Application"}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center text-center py-4">
                <CheckCircle2 size={40} color={GREEN} /><h2 className="mt-3 text-base font-semibold">Application sent</h2>
                <p className="text-xs mt-1" style={{ color: MUTE }}>{applyJob.company} will contact you on WhatsApp.</p>
                <button onClick={() => { setApplyJob(null); setSubmitted(false); setApplyError(""); setForm({ name: "", phone: "", email: "", cv: null, extraDocs: null, cover: "" }); }} className="w-full mt-4 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Done</button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="h-6" />
    </div>
  );
}

/* ---------- PROFILE ---------- */
/* ---------- SAFETY CENTER ---------- */
function SafetyCenter({ goBack, navigate }) {
  const emergencyNumbers = [
    { label: "Police", number: "999" },
    { label: "Ambulance", number: "997" },
    { label: "Civil Defence (Fire)", number: "998" },
    { label: "Unified Emergency", number: "911" },
  ];
  async function shareLiveLocation() {
    detectLocation({
      onSuccess: ({ lat, lng, label }) => {
        const url = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
        const text = `I'm sharing my current location for safety: ${label}\n${url}`;
        if (navigator.share) {
          navigator.share({ title: "My current location", text, url }).catch(() => {});
        } else {
          navigator.clipboard?.writeText(text).catch(() => {});
        }
      },
      onError: () => {},
    });
  }
  return (
    <div style={{ color: TEXT }}>
      <Header title="Safety" onBack={goBack} />
      <div className="px-5 mb-5">
        <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: "#C0755B" }}>Emergency numbers</p>
        <div className="grid grid-cols-2 gap-2">
          {emergencyNumbers.map((e) => (
            <a key={e.number} href={`tel:${e.number}`} className="rounded-2xl px-4 py-3 flex flex-col" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <span className="text-lg font-bold" style={{ color: "#C0755B" }}>{e.number}</span>
              <span className="text-[11px] mt-0.5" style={{ color: MUTE }}>{e.label}</span>
            </a>
          ))}
        </div>
      </div>
      <div className="px-5 mb-5">
        <button onClick={shareLiveLocation} className="w-full flex items-center gap-3 rounded-2xl px-4 py-3.5" style={{ background: "rgba(217,166,83,0.1)", border: `1px solid ${GOLD}` }}>
          <MapPin size={18} color={GOLD} />
          <div className="text-left flex-1">
            <p className="text-sm font-semibold">Share my live location</p>
            <p className="text-[11px]" style={{ color: FAINT }}>Send your current location to a trusted contact</p>
          </div>
        </button>
      </div>
      <div className="px-5 mb-5">
        <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: FAINT }}>Before every ride</p>
        <div className="flex flex-col gap-2">
          {[
            "Check the driver's name, photo, and vehicle plate match what's shown in the app before getting in.",
            "Share your trip details with a friend or family member, especially at night.",
            "Sit in the back seat when riding alone.",
            "Trust your instincts — if something feels wrong, end the ride in a safe, public location.",
          ].map((tip, i) => (
            <div key={i} className="flex items-start gap-2.5 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <Shield size={13} color={GOLD} className="mt-0.5 shrink-0" />
              <p className="text-xs" style={{ color: MUTE }}>{tip}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="px-5">
        <button onClick={() => navigate("support_chat")} className="w-full flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>
          <HelpCircle size={15} /> Report a safety concern
        </button>
      </div>
    </div>
  );
}

function Profile({ goBack, navigate, currentDriver, driverLogout }) {
  const identity = resolveIdentity(currentDriver);
  const [rating, setRating] = useState(null);
  const [showLangPicker, setShowLangPicker] = useState(false);
  const [lang, setLang] = useState(() => { try { return localStorage.getItem("sayyara_lang") || "en"; } catch (e) { return "en"; } });
  function updateLang(code) {
    setLang(code);
    try { localStorage.setItem("sayyara_lang", code); } catch (e) {}
  }

  useEffect(() => {
    async function loadRating() {
      if (!currentDriver?.profile?.id) { setRating(null); return; }
      const { data } = await supabase.from("ratings").select("rating").eq("rating_type", "driver").eq("target_id", String(currentDriver.profile.id)).eq("status", "visible");
      if (data && data.length > 0) setRating((data.reduce((s, r) => s + r.rating, 0) / data.length).toFixed(1));
    }
    loadRating();
  }, [currentDriver]);

  function handleSignOut() {
    if (currentDriver) {
      driverLogout();
    } else {
      try { localStorage.removeItem("sayyara_chat_name"); localStorage.removeItem("sayyara_chat_phone"); } catch (e) {}
      navigate("home");
    }
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="Profile" onBack={goBack} />
      <div className="px-5 flex flex-col items-center text-center mb-5">
        <div className="w-20 h-20 rounded-full flex items-center justify-center text-xl font-semibold" style={{ background: BORDER, color: GOLD }}>{identity.name.charAt(0).toUpperCase()}</div>
        <h2 className="mt-3 text-base font-semibold">{identity.name}</h2>
        <p className="text-xs flex items-center gap-1 mt-1" style={{ color: MUTE }}>
          {rating && <><Star size={11} color={GOLD} /> {rating} · </>}Riyadh, Saudi Arabia
        </p>
        {identity.type && (
          <span className="inline-block mt-2 px-2.5 py-1 rounded-full text-[10px] font-semibold" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>{identity.type}</span>
        )}
      </div>
      <div className="px-5 mb-5">
        <div className="rounded-2xl px-4 py-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <div className="flex items-center gap-3 py-3"><Phone size={14} color={FAINT} /><span className="text-sm">{identity.id}</span></div>
        </div>
      </div>
      <div className="px-5 mb-5 flex flex-col gap-2">
        {currentDriver?.type === "driver" && (
          <button onClick={() => navigate("driver_edit_profile")} className="w-full flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <span className="flex items-center gap-3 text-sm"><User size={15} color={GOLD} /> Edit profile / My ID</span>
            <ChevronRight size={14} color="#5C736D" />
          </button>
        )}
        <button onClick={() => setShowLangPicker(true)} className="w-full flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <span className="flex items-center gap-3 text-sm"><Globe size={15} color={GOLD} /> Language</span>
          <span className="flex items-center gap-1 text-xs" style={{ color: FAINT }}>{lang.toUpperCase()} <ChevronRight size={14} color="#5C736D" /></span>
        </button>
        <button onClick={() => navigate("wallet")} className="w-full flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <span className="flex items-center gap-3 text-sm"><Wallet size={15} color={GOLD} /> Payments & wallet</span>
          <ChevronRight size={14} color="#5C736D" />
        </button>
        <button onClick={() => navigate("activity")} className="w-full flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <span className="flex items-center gap-3 text-sm"><Route size={15} color={GOLD} /> Ride history</span>
          <ChevronRight size={14} color="#5C736D" />
        </button>
        <button onClick={() => navigate("friends")} className="w-full flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <span className="flex items-center gap-3 text-sm"><MessageCircle size={15} color={GOLD} /> Friends & family chat</span>
          <ChevronRight size={14} color="#5C736D" />
        </button>
        <button onClick={() => navigate("driver")} className="w-full flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <span className="flex items-center gap-3 text-sm"><Car size={15} color={GOLD} /> Switch to driver mode</span>
          <ChevronRight size={14} color="#5C736D" />
        </button>
        <div className="rounded-2xl px-4 py-3" style={{background:CARD,border:`1px solid ${BORDER}`}}><p className="text-sm font-semibold mb-2">🔔 Notify me for</p>{["Driver Jobs","Engineer Jobs","HSE Jobs","Surveyor Jobs","Manager Jobs","Other Jobs","Car Rentals","Food","Cargo","Marketplace"].map(c=>{const on=(localStorage.getItem("sd_notify")||"").split(",").includes(c);return <button key={c} onClick={async e=>{let a=(localStorage.getItem("sd_notify")||"").split(",").filter(Boolean);a=a.includes(c)?a.filter(x=>x!==c):[...a,c];localStorage.setItem("sd_notify",a.join(","));if(a.length&&"Notification" in window)await Notification.requestPermission();e.currentTarget.style.background=a.includes(c)?GOLD:BORDER;e.currentTarget.style.color=a.includes(c)?BG:MUTE;}} className="px-3 py-1.5 rounded-full text-[11px] m-1" style={{background:on?GOLD:BORDER,color:on?BG:MUTE}}>{c}</button>})}</div>
        <button onClick={() => navigate("notifications")} className="w-full flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <span className="flex items-center gap-3 text-sm"><Bell size={15} color={GOLD} /> Notifications</span>
          <ChevronRight size={14} color="#5C736D" />
        </button>
        <button onClick={() => navigate("safety_center")} className="w-full flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <span className="flex items-center gap-3 text-sm"><Shield size={15} color={GOLD} /> Safety</span>
          <ChevronRight size={14} color="#5C736D" />
        </button>
        <CommentsBox/><button onClick={() => navigate("support_chat")} className="w-full flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${GOLD}` }}>
          <span className="flex items-center gap-3 text-sm"><HelpCircle size={15} color={GOLD} /> Message support</span>
          <ChevronRight size={14} color="#5C736D" />
        </button>
      </div>
      <div className="px-5">
        <button onClick={handleSignOut} className="w-full flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold" style={{ background: CARD, border: `1px solid ${BORDER}`, color: "#C0755B" }}>
          <LogOut size={15} /> {currentDriver ? "Sign out" : "Reset guest ID"}
        </button>
      </div>
      {showLangPicker && <LanguagePicker lang={lang} setLang={updateLang} onClose={() => setShowLangPicker(false)} />}
    </div>
  );
}

/* ---------- ACTIVITY ---------- */
const TYPE_META = { ride: { icon: Car, label: "Ride" }, city: { icon: Car, label: "City ride" }, airport: { icon: Plane, label: "Airport transfer" }, intercity: { icon: Route, label: "Outside city trip" } };
/* ---------- STATUS → PROGRESS HELPER (shared across My Activity) ---------- */
function statusProgress(status) {
  const s = (status || "").toLowerCase();
  if (["cancelled", "canceled", "rejected", "hidden"].includes(s)) return { percent: 0, label: "Cancelled", color: "#C0755B" };
  if (["completed", "delivered", "done", "active", "confirmed"].includes(s)) return { percent: 100, label: s === "active" ? "Live" : "Completed", color: GREEN };
  if (["in_progress", "in_transit", "out_for_delivery", "arrived", "picked_up"].includes(s)) return { percent: 75, label: "In progress", color: GOLD };
  if (["accepted", "preparing", "assigned", "offered"].includes(s)) return { percent: 50, label: "Accepted", color: GOLD };
  if (["pending", "new"].includes(s)) return { percent: 35, label: "Pending review", color: GOLD };
  return { percent: 15, label: "Requested", color: FAINT };
}
// A rough, honest time estimate based on order stage — not a precise ETA,
// since that would need real dispatch/routing data we don't track yet.
function orderTimeEstimate(status) {
  const s = (status || "").toLowerCase();
  if (["delivered", "completed", "done"].includes(s)) return null;
  if (["cancelled", "canceled", "rejected"].includes(s)) return null;
  if (["out_for_delivery", "in_transit", "picked_up"].includes(s)) return "On the way — arriving soon";
  if (["preparing", "accepted"].includes(s)) return "Being prepared, usually ready in 20–40 min";
  return "Just placed — the other side will confirm shortly";
}
function timeAgo(dateStr) {
  if (!dateStr) return "";
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

const ACTIVITY_TABS = [
  { id: "all", label: "All" },
  { id: "rides", label: "Rides" },
  { id: "cargo", label: "Cargo" },
  { id: "rentals", label: "Rentals" },
  { id: "mycars", label: "My Cars" },
  { id: "food", label: "Food" },
  { id: "marketplace", label: "Marketplace" },
  { id: "jobs", label: "Jobs" },
  { id: "mystore", label: "My Store" },
  { id: "myrestaurant", label: "My Restaurant" },
  { id: "cargocompany", label: "Cargo Co." },
  { id: "transportco", label: "Transport Co." },
  { id: "history", label: "History" },
];

function MyActivity({ goBack, currentDriver }) {
  const [tab, setTab] = useState("all");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [editAddressItem, setEditAddressItem] = useState(null);
  const [editLocationItem, setEditLocationItem] = useState(null);
  const [editDatesItem, setEditDatesItem] = useState(null);
  const phone = currentDriver?.profile?.mobile_number;

  useEffect(() => { loadAll(); }, [phone]);

  async function loadAll() {
    setLoading(true);
    let rideRefs = [];
    try { rideRefs = JSON.parse(localStorage.getItem("sayyara_my_rides") || "[]"); } catch (e) {}

    const queries = [];
    // Rides — by account if logged in, otherwise fall back to this device's history
    queries.push(
      (phone
        ? supabase.from("rides").select("*").eq("passenger_phone", phone)
        : rideRefs.length
        ? supabase.from("rides").select("*").in("booking_ref", rideRefs)
        : Promise.resolve({ data: [] })
      ).then(({ data }) => (data || []).map((r) => ({
        category: "rides", id: r.id, ref: r.booking_ref, title: `${TYPE_META[r.ride_type]?.label || "Ride"}: ${r.pickup_label} → ${r.dropoff_label}`,
        status: r.status, created_at: r.created_at, assigned: r.driver_id ? "Driver assigned" : null, driver_id: r.driver_id,
        raw: r, table: "rides",
      })))
    );
    if (phone) {
      queries.push(
        supabase.from("logistics_parcels").select("*").eq("sender_phone", phone).then(({ data }) => (data || []).map((r) => ({
          category: "cargo", id: r.id, ref: r.booking_ref, title: `Parcel: ${r.pickup_address} → ${r.dropoff_address}`,
          status: r.status, created_at: r.created_at, assigned: r.courier || null, raw: r, table: "logistics_parcels",
        })))
      );
      queries.push(
        supabase.from("rental_listings").select("*").eq("owner_phone", phone).then(({ data }) => (data || []).map((r) => ({
          category: "mycars", id: r.id, ref: null, title: `${r.model} — listed for rent`,
          status: r.status, created_at: r.created_at, assigned: "Visible to renters", raw: r, table: "rental_listings", editable: true,
        })))
      );
      queries.push(
        supabase.from("stores").select("id, owner_name, owner_phone, store_name, store_type, logo_url, city, hours, description, status, created_at, lat, lng, address").eq("owner_phone", phone).then(({ data }) => (data || []).map((r) => ({
          category: "mystore", id: r.id, ref: null, title: r.store_name,
          status: r.status, created_at: r.created_at, assigned: "Visible to shoppers", raw: r, table: "stores", editable: true,
        })))
      );
      queries.push(
        supabase.from("restaurants").select("*").eq("owner_phone", phone).then(({ data }) => (data || []).map((r) => ({
          category: "myrestaurant", id: r.id, ref: null, title: r.name,
          status: r.status, created_at: r.created_at, assigned: "Visible in Food", raw: r, table: "restaurants", editable: true,
        })))
      );
      queries.push(
        supabase.from("logistics_companies").select("*").eq("owner_phone", phone).then(({ data }) => (data || []).map((r) => ({
          category: "cargocompany", id: r.id, ref: null, title: r.company_name,
          status: r.status, created_at: r.created_at, assigned: "Visible in Cargo Companies", raw: r, table: "logistics_companies", editable: true,
        })))
      );
      queries.push(
        supabase.from("companies").select("*").eq("mobile_number", phone).then(({ data }) => (data || []).map((r) => ({
          category: "transportco", id: r.id, ref: null, title: r.name,
          status: r.status, created_at: r.created_at, assigned: "Visible in Transport Companies", raw: r, table: "companies", editable: true,
        })))
      );
      queries.push(
        supabase.from("rental_bookings").select("*").eq("renter_phone", phone).then(({ data }) => (data || []).map((r) => ({
          category: "rentals", id: r.id, ref: r.booking_ref, title: `${r.car_model || "Car rental"} — ${r.provider || ""}`,
          status: r.status, created_at: r.created_at, assigned: r.provider || null, raw: r, table: "rental_bookings",
        })))
      );
      queries.push(
        supabase.from("food_orders").select("*").eq("customer_phone", phone).then(({ data }) => (data || []).map((r) => ({
          category: "food", id: r.id, ref: r.booking_ref, title: `Order from ${r.restaurant_name || "restaurant"}`,
          status: r.status, created_at: r.created_at, assigned: r.restaurant_name || null, raw: r, table: "food_orders",
        })))
      );
      queries.push(
        supabase.from("store_orders").select("*").eq("customer_phone", phone).then(({ data }) => (data || []).map((r) => ({
          category: "marketplace", id: r.id, ref: r.booking_ref, title: `Order from ${r.store_name || "store"}`,
          status: r.status, created_at: r.created_at, assigned: r.store_name || null, raw: r, table: "store_orders",
        })))
      );
      queries.push(
        supabase.from("marketplace_listings").select("*").eq("seller_phone", phone).then(({ data }) => (data || []).map((r) => ({
          category: "marketplace", id: r.id, ref: null, title: r.title, status: r.status, created_at: r.created_at,
          assigned: "Visible to buyers", raw: r, table: "marketplace_listings", editable: true,
        })))
      );
      queries.push(
        supabase.from("jobs").select("*").eq("phone", phone).then(({ data }) => (data || []).map((r) => ({
          category: "jobs", id: r.id, ref: null, title: r.title, status: r.status, created_at: r.created_at,
          assigned: "Visible to applicants", raw: r, table: "jobs", editable: true,
        })))
      );
    }
    const results = (await Promise.all(queries)).flat();

    // Resolve assigned driver names for rides that have one
    const driverIds = [...new Set(results.filter((r) => r.category === "rides" && r.driver_id).map((r) => r.driver_id))];
    if (driverIds.length) {
      const { data: driverRows } = await supabase.from("drivers").select("id, full_name").in("id", driverIds);
      const nameById = Object.fromEntries((driverRows || []).map((d) => [d.id, d.full_name]));
      results.forEach((r) => { if (r.category === "rides" && r.driver_id) r.assigned = nameById[r.driver_id] || "Driver assigned"; });
    }

    results.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    setItems(results);
    setLoading(false);
  }

  async function cancelItem(item) {
    if (!confirm("Cancel this request?")) return;
    const { error } = await supabase.from(item.table).update({ status: "cancelled" }).eq("id", item.id);
    if (error) { alert("Couldn't cancel — please try again."); return; }
    loadAll();
  }

  async function deleteListing(item) {
    if (!confirm("Delete this listing permanently?")) return;
    const { error } = await supabase.from(item.table).delete().eq("id", item.id);
    if (error) { alert("Couldn't delete — please try again."); return; }
    loadAll();
  }

  const isCancelled = (i) => (i.status || "").toLowerCase() === "cancelled";
  const filtered = tab === "history"
    ? items.filter(isCancelled)
    : (tab === "all" ? items : items.filter((i) => i.category === tab)).filter((i) => !isCancelled(i));
  const cancellableTables = ["rides", "logistics_parcels", "rental_bookings", "food_orders", "store_orders"];
  const cancellableStatuses = ["requested", "pending", "placed", "confirmed", "new"];

  return (
    <div style={{ color: TEXT }}>
      <Header title="My Activity" onBack={goBack} />
      {!phone && (
        <div className="mx-5 mb-4 rounded-xl px-4 py-3" style={{ background: "rgba(217,166,83,0.1)", border: `1px solid ${BORDER}` }}>
          <p className="text-xs" style={{ color: MUTE }}>Log in to see every request tied to your account — cargo, rentals, food, marketplace, and jobs, not just rides on this device.</p>
        </div>
      )}
      <div className="flex gap-2 px-5 mb-4 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
        {ACTIVITY_TABS.map((tb) => (
          <button key={tb.id} onClick={() => setTab(tb.id)} className="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold" style={{ background: tab === tb.id ? GOLD : CARD, color: tab === tb.id ? BG : MUTE, border: tab === tb.id ? "none" : `1px solid ${BORDER}` }}>
            {tb.label}
          </button>
        ))}
      </div>

      {loading && <div className="px-5 flex flex-col gap-2">{[1, 2, 3].map((i) => <SkeletonRow key={i} />)}</div>}
      {!loading && filtered.length === 0 && (
        <EmptyState icon={Route} title={tab === "history" ? "No cancelled items" : "Nothing here yet"} subtitle={tab === "history" ? "Cancelled requests and posts will show up here." : "Requests and posts you make will show up here."} />
      )}

      <div className="px-5 grid grid-cols-1 lg:grid-cols-2 gap-2.5 pb-6">
        {!loading && filtered.map((item) => {
          const prog = statusProgress(item.status);
          const isExpanded = expandedId === item.id;
          const canCancel = cancellableTables.includes(item.table) && cancellableStatuses.includes((item.status || "").toLowerCase());
          return (
            <div key={`${item.table}-${item.id}`} className="rounded-2xl px-4 py-3.5" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[9px] uppercase tracking-wide font-semibold" style={{ color: GREEN }}>{ACTIVITY_TABS.find((t) => t.id === item.category)?.label}</p>
                  <p className="text-sm font-semibold mt-0.5 leading-snug">{item.title}</p>
                </div>
                <span className="shrink-0 px-2 py-0.5 rounded-full text-[9px] font-semibold" style={{ background: `${prog.color}22`, color: prog.color }}>{prog.label}</span>
              </div>

              <div className="mt-2.5 h-1.5 rounded-full overflow-hidden" style={{ background: BORDER }}>
                <div className="h-full rounded-full transition-all" style={{ width: `${prog.percent}%`, background: prog.color }} />
              </div>

              {(item.table === "food_orders" || item.table === "store_orders" || item.table === "rides" || item.table === "logistics_parcels") && orderTimeEstimate(item.status) && (
                <p className="text-[11px] mt-2 flex items-center gap-1.5" style={{ color: GOLD }}>
                  <Clock size={11} /> {item.table === "rides" || item.table === "logistics_parcels"
                    ? (["out_for_delivery", "in_transit", "picked_up"].includes((item.status || "").toLowerCase()) ? "On the way" : ["accepted", "preparing"].includes((item.status || "").toLowerCase()) ? "Driver assigned — heading your way" : "Waiting for a driver to accept")
                    : orderTimeEstimate(item.status)}
                </p>
              )}

              {(item.table === "food_orders" || item.table === "store_orders") && Array.isArray(item.raw?.items) && item.raw.items.length > 0 && (
                <div className="mt-2 pt-2" style={{ borderTop: `1px solid ${BORDER}` }}>
                  {item.raw.items.map((it, i) => (
                    <p key={i} className="text-[11px]" style={{ color: MUTE }}>{it.name || it.title} × {it.qty} — <span style={{ color: TEXT }}>{(it.price * it.qty).toFixed(2)} SAR</span></p>
                  ))}
                </div>
              )}

              {(item.table === "food_orders" || item.table === "store_orders") && item.raw?.delivery_address && (
                <p className="text-[11px] mt-2 flex items-start gap-1.5" style={{ color: FAINT }}>
                  <MapPin size={11} className="mt-0.5 shrink-0" /> {item.raw.delivery_address}
                </p>
              )}

              <div className="flex items-center justify-between mt-2">
                <p className="text-[10px]" style={{ color: FAINT }}>
                  {item.assigned ? <span style={{ color: MUTE }}>{item.assigned} · </span> : null}
                  {timeAgo(item.created_at)}
                </p>
                <button onClick={() => setExpandedId(isExpanded ? null : item.id)} className="text-[10px] font-semibold" style={{ color: GOLD }}>{isExpanded ? "Hide details" : "View details"}</button>
              </div>

              {(canCancel || item.editable) && (
                <div className="flex gap-2 mt-2.5">
                  {canCancel && (
                    <button onClick={() => cancelItem(item)} className="flex-1 rounded-full py-2 text-[11px] font-semibold" style={{ background: "rgba(192,117,91,0.14)", color: "#C0755B" }}>Cancel request</button>
                  )}
                  {item.editable && (
                    <>
                      <button onClick={() => setEditItem(item)} className="flex-1 rounded-full py-2 text-[11px] font-semibold" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>Edit</button>
                      <button onClick={() => deleteListing(item)} className="flex-1 rounded-full py-2 text-[11px] font-semibold" style={{ background: "rgba(192,117,91,0.14)", color: "#C0755B" }}>Delete</button>
                    </>
                  )}
                  {(item.table === "food_orders" || item.table === "store_orders") && canCancel && (
                    <button onClick={() => setEditAddressItem(item)} className="flex-1 rounded-full py-2 text-[11px] font-semibold" style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}>Change address</button>
                  )}
                  {(item.table === "rides" || item.table === "logistics_parcels") && canCancel && (
                    <button onClick={() => setEditLocationItem(item)} className="flex-1 rounded-full py-2 text-[11px] font-semibold" style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}>Change location</button>
                  )}
                  {item.table === "rental_bookings" && canCancel && (
                    <button onClick={() => setEditDatesItem(item)} className="flex-1 rounded-full py-2 text-[11px] font-semibold" style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}>Change dates</button>
                  )}
                </div>
              )}

              {isExpanded && (
                <div className="mt-3 pt-3 flex flex-col gap-1.5" style={{ borderTop: `1px solid ${BORDER}` }}>
                  {item.ref && <p className="text-[11px]" style={{ color: MUTE }}>Reference: <span style={{ color: TEXT }}>{item.ref}</span></p>}
                  <p className="text-[11px]" style={{ color: MUTE }}>Status: <span style={{ color: TEXT }}>{item.status}</span></p>
                  <p className="text-[11px]" style={{ color: MUTE }}>Posted: <span style={{ color: TEXT }}>{new Date(item.created_at).toLocaleString()}</span></p>
                  {item.raw?.total != null && <p className="text-[11px]" style={{ color: MUTE }}>Total: <span style={{ color: TEXT }}>{item.raw.total} SAR</span></p>}
                  {item.raw?.price != null && <p className="text-[11px]" style={{ color: MUTE }}>Price: <span style={{ color: TEXT }}>{item.raw.price} SAR</span></p>}
                  {item.raw?.fare_estimate != null && <p className="text-[11px]" style={{ color: MUTE }}>Fare estimate: <span style={{ color: TEXT }}>{item.raw.fare_estimate} SAR</span></p>}
                  {item.raw?.total_price != null && <p className="text-[11px]" style={{ color: MUTE }}>Total: <span style={{ color: TEXT }}>{item.raw.total_price} SAR</span></p>}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {editItem && <EditActivityItemModal item={editItem} onClose={() => setEditItem(null)} onSaved={() => { setEditItem(null); loadAll(); }} />}
      {editAddressItem && <EditAddressModal item={editAddressItem} onClose={() => setEditAddressItem(null)} onSaved={() => { setEditAddressItem(null); loadAll(); }} />}
      {editLocationItem && <EditLocationModal item={editLocationItem} onClose={() => setEditLocationItem(null)} onSaved={() => { setEditLocationItem(null); loadAll(); }} />}
      {editDatesItem && <EditRentalDatesModal item={editDatesItem} onClose={() => setEditDatesItem(null)} onSaved={() => { setEditDatesItem(null); loadAll(); }} />}
    </div>
  );
}

const EDIT_TABLE_CONFIG = {
  marketplace_listings: { label: "listing", nameField: "title", nameLabel: "Title", hasPrice: true, priceField: "price", hasDescription: true },
  jobs: { label: "job posting", nameField: "title", nameLabel: "Title", hasPrice: false, hasDescription: true },
  rental_listings: { label: "car listing", nameField: "model", nameLabel: "Car model", hasPrice: true, priceField: "price_per_day", priceLabel: "Price per day (SAR)", hasDescription: false },
  stores: { label: "store", nameField: "store_name", nameLabel: "Store name", hasPrice: false, hasDescription: true },
  restaurants: { label: "restaurant", nameField: "name", nameLabel: "Restaurant name", hasPrice: false, hasDescription: false },
  logistics_companies: { label: "cargo company", nameField: "company_name", nameLabel: "Company name", hasPrice: false, hasDescription: false },
  companies: { label: "transport company", nameField: "name", nameLabel: "Company name", hasPrice: false, hasDescription: false },
};

/* ---------- EDIT PICKUP/DROPOFF (rides & cargo, before someone accepts) ---------- */
function EditLocationModal({ item, onClose, onSaved }) {
  const isRide = item.table === "rides";
  const pickupField = isRide ? "pickup_label" : "pickup_address";
  const dropoffField = isRide ? "dropoff_label" : "dropoff_address";

  const [pickupLabel, setPickupLabel] = useState(item.raw?.[pickupField] || "");
  const [dropoffLabel, setDropoffLabel] = useState(item.raw?.[dropoffField] || "");
  const [coords, setCoords] = useState(
    item.raw?.pickup_lat && item.raw?.pickup_lng ? { lat: item.raw.pickup_lat, lng: item.raw.pickup_lng } : SAUDI_CITY_COORDS.Riyadh
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function reverseGeocodeCoords(lat, lng) {
    try {
      const res = await hereFetch(`https://revgeocode.search.hereapi.com/v1/revgeocode?at=${lat},${lng}&lang=en-US`);
      const data = await res.json();
      return data?.items?.[0]?.address?.label || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    } catch (e) { return `${lat.toFixed(4)}, ${lng.toFixed(4)}`; }
  }

  async function onPinMove(newCoords) {
    setCoords(newCoords);
    const label = await reverseGeocodeCoords(newCoords.lat, newCoords.lng);
    setPickupLabel(label);
  }

  function useMyLocation() {
    detectLocation({
      onStart: () => {},
      onSuccess: ({ label, lat, lng }) => { setPickupLabel(label); setCoords({ lat, lng }); },
      onError: () => {},
    });
  }

  async function save() {
    if (!pickupLabel.trim() || !dropoffLabel.trim()) { setError("Please fill in both pickup and dropoff."); return; }
    setSaving(true);
    const payload = {
      [pickupField]: pickupLabel.trim(),
      [dropoffField]: dropoffLabel.trim(),
      pickup_lat: coords.lat,
      pickup_lng: coords.lng,
    };
    const { error: updErr } = await supabase.from(item.table).update(payload).eq("id", item.id);
    setSaving(false);
    if (updErr) { setError("Couldn't update — please try again."); return; }
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ background: "rgba(0,0,0,0.6)" }} onClick={onClose}>
      <div className="w-full max-w-md rounded-t-3xl p-5 max-h-[85vh] overflow-y-auto" style={{ background: CARD, border: `1px solid ${BORDER}` }} onClick={(e) => e.stopPropagation()}>
        <p className="text-sm font-semibold mb-4">Change pickup & dropoff</p>

        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold" style={{ color: GOLD }}>PICKUP</p>
          <button onClick={useMyLocation} className="flex items-center gap-1 text-[11px] font-semibold" style={{ color: GOLD }}><Navigation size={11} /> Use my location</button>
        </div>
        <div className="rounded-xl overflow-hidden mb-2.5" style={{ border: `1px solid ${BORDER}` }}>
          <PinMapPicker coords={coords} onMove={onPinMove} height={150} />
        </div>
        <div className="rounded-xl px-4 py-3 mb-4" style={{ background: BG, border: `1px solid ${BORDER}` }}>
          <input value={pickupLabel} onChange={(e) => setPickupLabel(e.target.value)} placeholder="Pickup address" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
        </div>

        <p className="text-xs font-semibold mb-2" style={{ color: GOLD }}>DROPOFF</p>
        <div className="rounded-xl px-4 py-3 mb-4" style={{ background: BG, border: `1px solid ${BORDER}` }}>
          <input value={dropoffLabel} onChange={(e) => setDropoffLabel(e.target.value)} placeholder="Dropoff address" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
        </div>

        {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Cancel</button>
          <button onClick={save} disabled={saving} className="flex-1 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>{saving ? "Saving…" : "Save"}</button>
        </div>
      </div>
    </div>
  );
}

/* ---------- EDIT RENTAL DATES (before confirmed) ---------- */
function EditRentalDatesModal({ item, onClose, onSaved }) {
  const [pickupDate, setPickupDate] = useState(item.raw?.pickup_date || "");
  const [returnDate, setReturnDate] = useState(item.raw?.return_date || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    if (!pickupDate || !returnDate) { setError("Please choose both dates."); return; }
    if (returnDate < pickupDate) { setError("Return date must be after pickup date."); return; }
    setSaving(true);
    const days = Math.max(1, Math.round((new Date(returnDate) - new Date(pickupDate)) / 86400000) || 1);
    const payload = { pickup_date: pickupDate, return_date: returnDate, days };
    if (item.raw?.price_per_day) payload.total_price = item.raw.price_per_day * days;
    const { error: updErr } = await supabase.from(item.table).update(payload).eq("id", item.id);
    setSaving(false);
    if (updErr) { setError("Couldn't update — please try again."); return; }
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ background: "rgba(0,0,0,0.6)" }} onClick={onClose}>
      <div className="w-full max-w-md rounded-t-3xl p-5" style={{ background: CARD, border: `1px solid ${BORDER}` }} onClick={(e) => e.stopPropagation()}>
        <p className="text-sm font-semibold mb-4">Change rental dates</p>
        <div className="flex flex-col gap-3 mb-4">
          <div className="rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
            <input type="date" value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          <div className="rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
            <input type="date" value={returnDate} onChange={(e) => setReturnDate(e.target.value)} className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
        </div>
        {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Cancel</button>
          <button onClick={save} disabled={saving} className="flex-1 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>{saving ? "Saving…" : "Save"}</button>
        </div>
      </div>
    </div>
  );
}

function EditAddressModal({ item, onClose, onSaved }) {
  const [address, setAddress] = useState(item.raw?.delivery_address || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    if (!address.trim()) { setError("Please enter a delivery address."); return; }
    setSaving(true);
    const { error: updErr } = await supabase.from(item.table).update({ delivery_address: address.trim() }).eq("id", item.id);
    setSaving(false);
    if (updErr) { setError("Couldn't update your address — please try again."); return; }
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ background: "rgba(0,0,0,0.6)" }} onClick={onClose}>
      <div className="w-full max-w-md rounded-t-3xl p-5" style={{ background: CARD, border: `1px solid ${BORDER}` }} onClick={(e) => e.stopPropagation()}>
        <p className="text-sm font-semibold mb-4">Change delivery address</p>
        <div className="rounded-xl px-4 py-3 mb-4" style={{ background: BG, border: `1px solid ${BORDER}` }}>
          <textarea value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Delivery address" rows={3} className="bg-transparent outline-none text-sm w-full resize-y" style={{ color: TEXT }} autoFocus />
        </div>
        {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Cancel</button>
          <button onClick={save} disabled={saving} className="flex-1 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>{saving ? "Saving…" : "Save address"}</button>
        </div>
      </div>
    </div>
  );
}

function EditActivityItemModal({ item, onClose, onSaved }) {
  const cfg = EDIT_TABLE_CONFIG[item.table] || EDIT_TABLE_CONFIG.marketplace_listings;
  const [name, setName] = useState(item.raw[cfg.nameField] || "");
  const [price, setPrice] = useState(cfg.hasPrice && item.raw[cfg.priceField] != null ? String(item.raw[cfg.priceField]) : "");
  const [description, setDescription] = useState(item.raw.description || "");
  const [status, setStatus] = useState(item.raw.status || "active");
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    const payload = { [cfg.nameField]: name.trim(), status };
    if (cfg.hasPrice) payload[cfg.priceField] = price ? Number(price) : null;
    if (cfg.hasDescription) payload.description = description.trim() || null;
    const { error } = await supabase.from(item.table).update(payload).eq("id", item.id);
    setSaving(false);
    if (!error) onSaved();
    else alert("Couldn't save changes — please try again.");
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ background: "rgba(0,0,0,0.6)" }} onClick={onClose}>
      <div className="w-full max-w-md rounded-t-3xl p-5" style={{ background: CARD, border: `1px solid ${BORDER}` }} onClick={(e) => e.stopPropagation()}>
        <p className="text-sm font-semibold mb-4">Edit {cfg.label}</p>
        <div className="flex flex-col gap-3 mb-4">
          <div className="rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={cfg.nameLabel} className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          {cfg.hasPrice && (
            <div className="rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
              <input value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ""))} placeholder={(cfg.priceLabel || "Price (SAR)").replace("SAR", countryCurrency(getSelectedCountry()))} inputMode="decimal" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
            </div>
          )}
          {cfg.hasDescription && (
            <div className="rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" rows={3} className="bg-transparent outline-none text-sm w-full resize-y" style={{ color: TEXT }} />
            </div>
          )}
          <div className="rounded-xl px-4 py-2" style={{ background: BG, border: `1px solid ${BORDER}` }}>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="bg-transparent outline-none text-sm w-full py-2.5" style={{ color: TEXT }}>
              <option value="active" style={{ background: CARD }}>Active</option>
              <option value="hidden" style={{ background: CARD }}>Hidden</option>
            </select>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Cancel</button>
          <button onClick={save} disabled={saving} className="flex-1 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>{saving ? "Saving…" : "Save changes"}</button>
        </div>
      </div>
    </div>
  );
}

function TripHistory({ goBack }) {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      let refs = [];
      try { refs = JSON.parse(localStorage.getItem("sayyara_my_rides") || "[]"); } catch (e) {}
      if (refs.length === 0) { setLoading(false); return; }
      const { data } = await supabase.from("rides").select("*").in("booking_ref", refs).order("created_at", { ascending: false });
      setTrips(data || []);
      setLoading(false);
    }
    load();
  }, []);

  return (
    <div style={{ color: TEXT }}>
      <Header title="Activity" onBack={goBack} />
      <div className="px-5 mb-4">
        <div className="rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <p className="text-xs" style={{ color: FAINT }}>Total trips</p>
          <p className="text-lg font-semibold">{trips.length}</p>
        </div>
      </div>
      {loading && <div className="px-5 flex flex-col gap-2">{[1, 2, 3].map((i) => <SkeletonRow key={i} />)}</div>}
      {!loading && trips.length === 0 && (
        <EmptyState icon={Route} title="No trips yet" subtitle="Rides you book on this device will show up here." />
      )}
      <div className="px-5 grid grid-cols-1 lg:grid-cols-2 gap-2">
        {!loading && trips.map((t) => {
          const meta = TYPE_META[t.ride_type] || TYPE_META.ride;
          const Icon = meta.icon;
          const statusColor = t.status === "completed" ? GREEN : t.status === "cancelled" ? "#C0755B" : GOLD;
          return (
            <div key={t.id} className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ background: "rgba(217,166,83,0.12)" }}><Icon size={17} color={GOLD} /></div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">{meta.label}</p>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold" style={{ background: `${statusColor}22`, color: statusColor }}>{t.status}</span>
                </div>
                <p className="text-[11px] mt-0.5" style={{ color: FAINT }}>{t.pickup_label} → {t.dropoff_label}</p>
                {t.distance_km && <p className="text-[10px] mt-0.5" style={{ color: FAINT }}>{t.distance_km} km · ~{t.duration_min} min</p>}
                <p className="text-[10px] mt-1" style={{ color: FAINT }}>{new Date(t.created_at).toLocaleDateString()}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- DRIVER TRIP HISTORY ---------- */

function DriverTripHistory({ goBack, currentDriver }) {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const driverId = currentDriver?.profile?.id;

  useEffect(() => {
    async function load() {
      if (!driverId) { setLoading(false); return; }
      const { data } = await supabase.from("rides").select("*").eq("driver_id", driverId).eq("status", "completed").order("created_at", { ascending: false });
      setTrips(data || []);
      setLoading(false);
    }
    load();
  }, [driverId]);

  const totalDistance = trips.reduce((s, t) => s + (t.distance_km || 0), 0);

  return (
    <div style={{ color: TEXT }}>
      <Header title="Trip history" onBack={goBack} />
      <div className="px-5 mb-4">
        <div className="rounded-2xl px-4 py-3 flex items-center justify-between" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <div><p className="text-xs" style={{ color: FAINT }}>Total distance</p><p className="text-lg font-semibold" style={{ color: GOLD }}>{totalDistance.toFixed(1)} km</p></div>
          <div className="text-right"><p className="text-xs" style={{ color: FAINT }}>Trips completed</p><p className="text-lg font-semibold">{trips.length}</p></div>
        </div>
      </div>
      {loading && <div className="px-5 flex flex-col gap-2">{[1, 2, 3].map((i) => <SkeletonRow key={i} />)}</div>}
      {!loading && !driverId && (
        <EmptyState icon={Route} title="Log in to see your trips" subtitle="Your real trip history will appear here once you're logged in." />
      )}
      {!loading && driverId && trips.length === 0 && (
        <EmptyState icon={Route} title="No completed trips yet" subtitle="Trips you complete will show up here." />
      )}
      <div className="px-5 grid grid-cols-1 lg:grid-cols-2 gap-2">
        {!loading && trips.map((t) => {
          const meta = TYPE_META[t.ride_type] || TYPE_META.ride;
          const Icon = meta.icon;
          return (
            <div key={t.id} className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ background: "rgba(217,166,83,0.12)" }}><Icon size={17} color={GOLD} /></div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">{meta.label}</p>
                  {t.distance_km && <p className="text-[11px] font-semibold" style={{ color: GREEN }}>{t.distance_km} km</p>}
                </div>
                <p className="text-[11px] mt-0.5" style={{ color: FAINT }}>{t.pickup_label} → {t.dropoff_label}</p>
                <p className="text-[10px] mt-1" style={{ color: FAINT }}>{new Date(t.created_at).toLocaleDateString()}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
/* ---------- WALLET (placeholder tab) ---------- */
function WalletTab({ goBack, currentDriver, navigate }) {
  const isDriver = currentDriver?.type === "driver";
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, week: 0, month: 0, trips: 0 });

  useEffect(() => {
    async function loadDriverEarnings() {
      const startOfWeek = new Date(); startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay()); startOfWeek.setHours(0, 0, 0, 0);
      const startOfMonth = new Date(); startOfMonth.setDate(1); startOfMonth.setHours(0, 0, 0, 0);
      const { data } = await supabase.from("rides").select("fare_estimate, created_at").eq("driver_id", currentDriver.profile.id).eq("status", "completed");
      const rows = data || [];
      const total = rows.reduce((s, r) => s + (r.fare_estimate || 0), 0);
      const week = rows.filter((r) => new Date(r.created_at) >= startOfWeek).reduce((s, r) => s + (r.fare_estimate || 0), 0);
      const month = rows.filter((r) => new Date(r.created_at) >= startOfMonth).reduce((s, r) => s + (r.fare_estimate || 0), 0);
      setStats({ total, week, month, trips: rows.length });
      setLoading(false);
    }
    async function loadPassengerSpend() {
      let refs = [];
      try { refs = JSON.parse(localStorage.getItem("sayyara_my_rides") || "[]"); } catch (e) {}
      if (refs.length === 0) { setLoading(false); return; }
      const { data } = await supabase.from("rides").select("fare_estimate, status").in("booking_ref", refs).eq("status", "completed");
      const rows = data || [];
      setStats({ total: rows.reduce((s, r) => s + (r.fare_estimate || 0), 0), week: 0, month: 0, trips: rows.length });
      setLoading(false);
    }
    if (isDriver && currentDriver?.profile?.id) loadDriverEarnings();
    else if (!isDriver) loadPassengerSpend();
    else setLoading(false);
  }, [isDriver, currentDriver?.profile?.id]);

  return (
    <div style={{ color: TEXT }}>
      <Header title="Wallet" onBack={goBack} />
      <div className="px-5 mb-4">
        <div className="rounded-2xl px-4 py-5 text-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <p className="text-xs" style={{ color: FAINT }}>{isDriver ? "Total earnings (all time)" : "Total spent (all time)"}</p>
          <p className="text-3xl font-bold mt-1" style={{ color: GOLD }}>{loading ? "…" : stats.total.toFixed(0)} <span className="text-sm font-normal" style={{ color: FAINT }}>SAR</span></p>
          <p className="text-xs mt-2" style={{ color: MUTE }}>Cash payments only for now — no wallet top-up needed.</p>
        </div>
      </div>
      {isDriver && (
        <div className="px-5 mb-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-[11px]" style={{ color: FAINT }}>This week</p>
            <p className="text-lg font-semibold mt-0.5">{loading ? "…" : stats.week.toFixed(0)} SAR</p>
          </div>
          <div className="rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-[11px]" style={{ color: FAINT }}>This month</p>
            <p className="text-lg font-semibold mt-0.5">{loading ? "…" : stats.month.toFixed(0)} SAR</p>
          </div>
        </div>
      )}
      <div className="px-5 mb-4">
        <div className="rounded-2xl px-4 py-3 flex items-center justify-between" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <p className="text-xs" style={{ color: FAINT }}>Completed trips</p>
          <p className="text-sm font-semibold">{loading ? "…" : stats.trips}</p>
        </div>
      </div>
      <div className="px-5">
        <button onClick={() => navigate(isDriver ? "driver_trips" : "activity")} className="w-full flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }}>
          <Route size={15} /> View full trip history
        </button>
      </div>
    </div>
  );
}
/* ---------- BOTTOM NAV ---------- */
const TABS = [
  { id: "home", key: "home" },
  { id: "activity", key: "activity" },
  { id: "wallet", key: "wallet" },
  { id: "profile", key: "profile" },
];
function BottomNav({ screen, navigate, t, currentDriver }) {
  const isDriverAccount = currentDriver?.type === "driver";
  const tabs = isDriverAccount ? [...TABS.slice(0, 3), { id: "driver", key: "driver", label: "Driver" }, TABS[3]] : TABS;
  return (
    <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md lg:max-w-5xl flex justify-around items-center py-3 px-5" style={{ background: "#0F211E", borderTop: `1px solid ${BORDER}` }}>
      {tabs.map((tab) => (
        <button key={tab.id} onClick={() => navigate(tab.id)} className="flex flex-col items-center gap-1" style={{ color: screen === tab.id ? GOLD : "#6C847E" }}>
          <div className="w-1.5 h-1.5 rounded-full" style={{ background: screen === tab.id ? GOLD : "transparent" }} />
          <span className="text-[10px] font-medium">{tab.label || (t ? t(tab.key) : tab.key)}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------- WELCOME / ENTRY SCREEN ---------- */
function LegalScreen({ goBack, type }) {
  const pages = {
    terms: { title: "Terms", body: [
      "SayyaraDrive currently provides listings and information for driver jobs, car rentals, cargo companies, restaurants and marketplace items in Gulf countries.",
      "SayyaraDrive does not arrange rides, food delivery, parcel delivery or shopping checkout at this time. Ride booking and shopping are coming soon.",
      "Listings, prices, salaries, menus and availability are provided by third parties or public sources and can change. Verify details directly with the company, employer, restaurant or seller before paying or travelling.",
      "Never pay a fee to apply for a job. Report suspicious listings to " + SUPPORT_EMAIL + ".",
      "Use the service lawfully and respectfully. Listings may be updated or removed without notice."
    ]},
    privacy: { title: "Privacy", body: [
      "We use account and listing information to operate SayyaraDrive, show listings, and respond to support messages.",
      "Public listings may show company, employer, restaurant or seller contact details that they provided or published for that purpose.",
      "Do not send passwords or one-time codes by email. For privacy questions or listing removal, contact " + SUPPORT_EMAIL + ".",
      "We do not sell personal information. Service providers used to run the app may process data needed for hosting, authentication and security."
    ]},
    contact: { title: "Contact", body: [
      "Email: " + SUPPORT_EMAIL,
      "Website: sayyaradrive.com",
      "For a job, rental, cargo, food or marketplace listing, contact the listed company or seller directly and verify price and availability.",
      "Ride booking and shopping checkout are coming soon and are not available yet."
    ]}
  };
  const page = pages[type] || pages.contact;
  return (
    <div style={{ color: TEXT }}>
      <Header title={page.title} onBack={goBack} />
      <div className="px-5 pb-10 max-w-2xl mx-auto">
        <p className="text-xs mb-4" style={{ color: FAINT }}>SayyaraDrive · Gulf countries · {SUPPORT_EMAIL}</p>
        {page.body.map((line, i) => <p key={i} className="text-sm leading-relaxed mb-4" style={{ color: MUTE }}>{line}</p>)}
        <p className="text-sm leading-relaxed" dir="rtl" style={{ color: MUTE }}>حجز الرحلات والتسوق قريباً. تحقق دائماً من السعر والتفاصيل مباشرة مع الشركة أو البائع.</p>
      </div>
    </div>
  );
}

function WelcomeScreen({ navigate, lang, setLang }) {
  const ar = lang === "ar";
  const ur = lang === "ur";
  const tiles = [
    { icon: Briefcase, label: ar ? "وظائف" : ur ? "نوکریاں" : "Jobs", route: "jobs" },
    { icon: Key, label: ar ? "تأجير" : ur ? "کرایہ" : "Rentals", route: "rentals" },
    { icon: Truck, label: ar ? "شحن" : ur ? "کارگو" : "Cargo", route: "logistics" },
    { icon: UtensilsCrossed, label: ar ? "طعام" : ur ? "کھانا" : "Food", route: "food" },
    { icon: ShoppingBag, label: ar ? "السوق" : ur ? "مارکیٹ" : "Market", route: "market" },
  ];
  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col justify-end" style={{ background: BG, color: TEXT }} dir={ar || ur ? "rtl" : "ltr"}>
      <SkylineBackground opacity={1} />
      <div className="relative z-10 px-6 pb-8 flex flex-col items-center text-center">
        <div className="flex items-center gap-2 mb-5" dir="ltr">
          {[["en","English"],["ar","العربية"],["ur","اردو"]].map(([code,label]) => (
            <button key={code} onClick={() => setLang && setLang(code)} className="px-3 py-1.5 rounded-full text-[11px] font-semibold" style={{ background: lang === code ? GOLD : CARD, color: lang === code ? BG : TEXT, border: `1px solid ${BORDER}` }}>{label}</button>
          ))}
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full mb-5" style={{ background: "rgba(217,166,83,0.14)", border: `1px solid rgba(217,166,83,0.3)` }}>
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: GOLD }} />
          <span className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: GOLD }}>{ar ? "السعودية · قوائم ومعلومات" : ur ? "سعودی عرب · فہرست اور معلومات" : "Gulf countries · Listings & information"}</span>
        </div>
        <div className="flex items-center gap-2.5 mb-3">
          <img loading="lazy" decoding="async" src={LOGO_URI} alt="SayyaraDrive" className="h-16 w-auto" style={{ filter: "drop-shadow(0 6px 18px rgba(217,166,83,0.4))" }} />
        </div>
        <h2 className="text-lg font-semibold leading-snug max-w-xs" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
          {ar ? "وظائف سائقين وتأجير سيارات وشحن وطعام وسوق" : ur ? "ڈرائیور نوکریاں، گاڑی کرایہ، کارگو، کھانا اور مارکیٹ" : "Driver jobs, car rentals, cargo, food & marketplace"}
        </h2>
        <p className="text-sm mt-2 mb-5 max-w-xs" style={{ color: MUTE }}>
          {ar ? "تصفح القوائم في السعودية وتواصل مباشرة مع الشركة. حجز الرحلات والتسوق قريباً." : ur ? "سعودی عرب میں فہرست دیکھیں اور کمپنی سے براہ راست رابطہ کریں۔ رائیڈ بکنگ اور شاپنگ جلد آ رہی ہے۔" : "Browse listings in Gulf countries and contact companies directly. Ride booking & shopping coming soon."}
        </p>
        <div className="grid grid-cols-5 gap-2 mb-6 w-full max-w-sm">
          {tiles.map(({ icon: Icon, label, route }) => (
            <button key={route} onClick={() => navigate(route)} className="flex flex-col items-center gap-1.5 rounded-2xl py-3 px-1" style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${BORDER}` }}>
              <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "rgba(217,166,83,0.14)" }}>
                <Icon size={15} color={GOLD} />
              </div>
              <span className="text-[9px] font-medium" style={{ color: MUTE }}>{label}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap justify-center items-center gap-x-4 gap-y-2 mb-7 text-[11px]" style={{ color: FAINT }}>
          <span className="flex items-center gap-1.5"><MapPin size={12} color={GREEN} /> {ar ? "قوائم سعودية" : ur ? "سعودی فہرست" : "Saudi listings"}</span>
          <span className="flex items-center gap-1.5"><Shield size={12} color={GREEN} /> {ar ? "تحقق من التفاصيل" : ur ? "تفصیل چیک کریں" : "Verify details"}</span>
          <span className="flex items-center gap-1.5"><Wallet size={12} color={GREEN} /> SAR</span>
        </div>
        <button onClick={() => navigate("home")} className="w-full max-w-sm rounded-full py-4 text-sm font-semibold mb-3" style={{ background: GOLD, color: BG, boxShadow: "0 8px 20px rgba(217,166,83,0.3)" }}>
          {ar ? "دخول التطبيق" : ur ? "ایپ میں داخل ہوں" : "Enter App"}
        </button>
        <button onClick={() => navigate("auth_choice")} className="w-full max-w-sm rounded-full py-4 text-sm font-semibold mb-3" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }}>
          {ar ? "تسجيل الدخول / إنشاء حساب" : ur ? "لاگ ان / اکاؤنٹ بنائیں" : "Log in / Sign up"}
        </button>
        <button onClick={() => navigate("register_choice")} className="w-full max-w-sm rounded-full py-4 text-sm font-semibold mb-5" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }}>
          {ar ? "تسجيل شركة" : ur ? "رجسٹر کریں" : "Register"}
        </button>
        <div className="flex items-center gap-4 text-[11px] font-semibold" style={{ color: GOLD }}>
          <button onClick={() => navigate("terms")}>{ar ? "الشروط" : ur ? "شرائط" : "Terms"}</button>
          <button onClick={() => navigate("privacy")}>{ar ? "الخصوصية" : ur ? "پرائیویسی" : "Privacy"}</button>
          <button onClick={() => navigate("contact")}>{ar ? "تواصل" : ur ? "رابطہ" : "Contact"}</button>
        </div>
        <p className="text-[10px] mt-3" style={{ color: FAINT }}>{SUPPORT_EMAIL}</p>
      </div>
    </div>
  );
}

/* ---------- AUTH CHOICE (passenger vs driver) ---------- */
function AuthChoiceScreen({ goBack, navigate }) {
  return (
    <div style={{ color: TEXT }}>
      <Header title="Log in / Sign up" onBack={goBack} />
      <div className="px-5 flex flex-col gap-3 mt-2">
        <button onClick={() => navigate("passenger_login")} className="w-full rounded-full py-4 text-sm font-semibold" style={{ background: GOLD, color: BG, boxShadow: "0 8px 20px rgba(217,166,83,0.3)" }}>
          Log in / Sign up as passenger
        </button>
        <button onClick={() => navigate("driver_login")} className="w-full rounded-full py-4 text-sm font-semibold" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }}>
          Driver login / sign up
        </button>
      </div>
    </div>
  );
}

/* ---------- REGISTER CHOICE (business applications) ---------- */
function RegisterChoiceScreen({ goBack, navigate }) {
  return (
    <div style={{ color: TEXT }}>
      <Header title="Register" onBack={goBack} />
      <div className="px-5">
        <p className="text-[11px] font-semibold uppercase tracking-widest mb-3" style={{ color: FAINT }}>Apply as a business (subject to review)</p>
        <div className="flex flex-col gap-2">
          <button onClick={() => navigate("register_fleet")} className="w-full flex items-center justify-between rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${GREEN}` }}>
            <span className="flex items-center gap-2 text-sm font-semibold" style={{ color: TEXT }}><Users size={15} color={GREEN} /> Apply to register your company</span>
            <ChevronRight size={14} color={GREEN} />
          </button>
          <button onClick={() => navigate("register_rental")} className="w-full flex items-center justify-between rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${GOLD}` }}>
            <span className="flex items-center gap-2 text-sm font-semibold" style={{ color: TEXT }}><Key size={15} color={GOLD} /> Own a car? List it for rent</span>
            <ChevronRight size={14} color={GOLD} />
          </button>
          <button onClick={() => navigate("company_login")} className="w-full flex items-center justify-between rounded-xl px-4 py-3" style={{ background: "transparent", border: `1px solid ${BORDER}` }}>
            <span className="flex items-center gap-2 text-sm font-semibold" style={{ color: MUTE }}><Briefcase size={15} color={MUTE} /> Already registered? Company login</span>
            <ChevronRight size={14} color={MUTE} />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- AUTH (SIGN UP / LOGIN) ---------- */
function AuthScreen({ goBack, type, navigate, onLoggedIn }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState(() => {
    try { return localStorage.getItem(`sayyara_last_email_${type}`) || ""; } catch (e) { return ""; }
  });
  const [rememberMe, setRememberMe] = useState(true);
  const [loginMethod, setLoginMethod] = useState("email");
  const [mobileLogin, setMobileLogin] = useState("");
  const [usernameLogin, setUsernameLogin] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [mobile, setMobile] = useState("");
  const [iqama, setIqama] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [cityType, setCityType] = useState("inside_city");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [phase, setPhase] = useState("phone"); // "phone" | "password" | "signup_details" | "email_fallback"

  const isDriver = type === "driver";

  async function handleGoogleSignIn() {
    setError("");
    try {
      // Remember which role the person intended (driver vs passenger) so that
      // once Google redirects back, CompleteProfile knows which form to show.
      localStorage.setItem("sayyara_google_signup_type", type);
    } catch (e) { /* localStorage unavailable, not critical */ }
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + window.location.pathname },
    });
    if (oauthError) setError(oauthError.message || "Could not start Google sign-in.");
  }

  async function handlePhoneContinue() {
    setError("");
    if (!mobileLogin.trim()) { setError("Please enter your mobile number."); return; }
    setLoading(true);
    try {
      const table = isDriver ? "drivers" : "passengers";
      const { data: foundEmail } = await supabase.rpc("lookup_login_email", { p_table: table, p_field: "mobile_number", p_value: mobileLogin.trim() });
      if (foundEmail) {
        setMode("login");
        setLoginMethod("mobile");
        setPhase("password");
      } else {
        setMode("signup");
        setMobile(mobileLogin.trim());
        setPhase("signup_details");
      }
    } catch (e) {
      setError("Couldn't check that number. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function backToPhone() {
    setError("");
    setPassword("");
    setPhase("phone");
  }

  function rememberEmail(emailToSave) {
    try {
      if (rememberMe) localStorage.setItem(`sayyara_last_email_${type}`, (emailToSave || email).trim());
      else localStorage.removeItem(`sayyara_last_email_${type}`);
    } catch (e) {}
  }

  function validateSignup() {
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return "That email doesn't look right — check it, or leave it blank.";
    }
    if (password.length < 6) {
      return "Password must be at least 6 characters.";
    }
    if (!fullName.trim()) {
      return "Please enter your full name.";
    }
    if (!mobile.trim()) {
      return "Please enter your mobile number.";
    }
    if (isDriver) {
      if (!iqama.trim()) {
        return "Please enter your Iqama number.";
      }
      if (!vehicleNumber.trim()) {
        return "Please enter your vehicle number.";
      }
    }
    return null;
  }

  const [forgotMethod, setForgotMethod] = useState("email");
  const [forgotMobile, setForgotMobile] = useState("");
  const [forgotUsername, setForgotUsername] = useState("");
  const [resolvedResetEmail, setResolvedResetEmail] = useState("");

  async function handleForgotPassword() {
    setError(""); setLoading(true);
    try {
      let resetEmail = email.trim();
      if (forgotMethod === "mobile") {
        if (!forgotMobile.trim()) { setError("Please enter your mobile number."); setLoading(false); return; }
        const table = isDriver ? "drivers" : "passengers";
        const { data: found } = await supabase.rpc("lookup_login_email", { p_table: table, p_field: "mobile_number", p_value: forgotMobile.trim() });
        if (!found) { setError("No account found with this mobile number."); setLoading(false); return; }
        resetEmail = found;
      } else if (forgotMethod === "username") {
        if (!forgotUsername.trim()) { setError("Please enter your username."); setLoading(false); return; }
        const table = isDriver ? "drivers" : "passengers";
        const { data: found } = await supabase.rpc("lookup_login_email", { p_table: table, p_field: "username", p_value: forgotUsername.trim() });
        if (!found) { setError("No account found with this username."); setLoading(false); return; }
        resetEmail = found;
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail)) {
        setError("Please enter a valid email address.");
        setLoading(false);
        return;
      }
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: window.location.origin,
      });
      if (resetError) throw resetError;
      setResolvedResetEmail(resetEmail);
      setResetSent(true);
    } catch (e) {
      setError(e.message || "Couldn't send reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSignup() {
    setError(""); setLoading(true);
    const validationError = validateSignup();
    if (validationError) {
      setError(validationError);
      setLoading(false);
      return;
    }
    try {
      if (isDriver) {
        const { data: existingStatus } = await supabase.rpc("check_iqama_status", { p_iqama: iqama });
        if (existingStatus) {
          if (existingStatus === "blocked") {
            setError("This Iqama number belongs to a blocked driver account. Contact support for help.");
          } else {
            setError("An account already exists with this Iqama number. Please log in instead.");
          }
          setLoading(false);
          return;
        }
      }
      const table = isDriver ? "drivers" : "passengers";
      let finalUsername = username.trim();
      if (!finalUsername) {
        // Username is optional now — auto-generate one from the person's name so
        // it's never a reason signup gets blocked or feels like extra work.
        const base = fullName.trim().toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12) || "user";
        let candidate = `${base}${Math.floor(1000 + Math.random() * 9000)}`;
        for (let attempt = 0; attempt < 5; attempt++) {
          const { data: taken } = await supabase.from(table).select("id").eq("username", candidate).maybeSingle();
          if (!taken) break;
          candidate = `${base}${Math.floor(1000 + Math.random() * 9000)}`;
        }
        finalUsername = candidate;
      } else {
        const { data: existingUsername } = await supabase.from(table).select("id").eq("username", finalUsername).maybeSingle();
        if (existingUsername) {
          setError("That username is already taken. Please choose another.");
          setLoading(false);
          return;
        }
      }
      const { data: existingMobile } = await supabase.from(table).select("id").eq("mobile_number", mobile.trim()).maybeSingle();
      if (existingMobile) {
        setError(`This mobile number is already registered to a ${isDriver ? "driver" : "passenger"} account. Please log in instead.`);
        setLoading(false);
        return;
      }
      // Email is optional — if skipped, generate one from the mobile number so
      // signup still works. This is never shown to the person; they log in with
      // their mobile number or username instead.
      const finalEmail = email.trim() || `mobile.${mobile.trim().replace(/\D/g, "")}@app.sayyaradrive.com`;
      // Profile row is created automatically by a database trigger in the same
      // transaction as the auth account — passing the details as signup metadata
      // avoids a race condition where a separate insert can fire before the
      // auth user is fully visible to the database.
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: finalEmail, password,
        options: {
          data: isDriver
            ? { role: "driver", full_name: fullName, mobile_number: mobile, iqama_number: iqama, vehicle_number: vehicleNumber, city_type: cityType, username: finalUsername }
            : { role: "passenger", full_name: fullName, mobile_number: mobile, username: finalUsername },
        },
      });
      if (signUpError) throw signUpError;
      const authUserId = data.user?.id;
      // The trigger runs synchronously in the same transaction, so the row should
      // already exist — but retry briefly in case of any read-replica lag.
      let profile = null;
      for (let attempt = 0; attempt < 4 && !profile; attempt++) {
        if (attempt > 0) await new Promise((r) => setTimeout(r, 400));
        const { data: found } = await supabase.from(table).select("*").eq("auth_user_id", authUserId).maybeSingle();
        if (found) profile = found;
      }
      if (!profile) throw new Error("Account created, but your profile couldn't be set up — this usually means the mobile number, username, or Iqama is already in use on another account. Try logging in instead, or use different details.");
      if (onLoggedIn) onLoggedIn({ email: finalEmail, type: isDriver ? "driver" : "passenger", profile });
      rememberEmail();
      setSuccess(true);
    } catch (e) {
      setError(e.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin() {
    setError(""); setLoading(true);
    let loginEmail = email.trim();
    if (loginMethod === "mobile") {
      if (!mobileLogin.trim()) {
        setError("Please enter your mobile number.");
        setLoading(false);
        return;
      }
      const table = isDriver ? "drivers" : "passengers";
      const { data: foundEmail } = await supabase.rpc("lookup_login_email", { p_table: table, p_field: "mobile_number", p_value: mobileLogin.trim() });
      if (!foundEmail) {
        setError("No account found with this mobile number. Try email instead, or sign up.");
        setLoading(false);
        return;
      }
      loginEmail = foundEmail;
    } else if (loginMethod === "username") {
      if (!usernameLogin.trim()) {
        setError("Please enter your username.");
        setLoading(false);
        return;
      }
      const table = isDriver ? "drivers" : "passengers";
      const { data: foundEmail } = await supabase.rpc("lookup_login_email", { p_table: table, p_field: "username", p_value: usernameLogin.trim() });
      if (!foundEmail) {
        setError("No account found with this username. Try email instead, or sign up.");
        setLoading(false);
        return;
      }
      loginEmail = foundEmail;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail)) {
      setError("Please enter a valid email address.");
      setLoading(false);
      return;
    }
    try {
      const { data: signInData, error: loginError } = await supabase.auth.signInWithPassword({ email: loginEmail, password });
      if (loginError) throw loginError;
      let profile = null;
      if (isDriver) {
        const authUserId = signInData?.user?.id;
        const { data } = await supabase.from("drivers").select("*").eq("auth_user_id", authUserId).maybeSingle();
        profile = data;
        if (profile && profile.status === "blocked") {
          setError("This driver account has been blocked. Contact support.");
          setLoading(false);
          return;
        }
        if (!profile) {
          setError("No driver profile found for this account. Please sign up first.");
          setLoading(false);
          return;
        }
      }
      if (onLoggedIn) onLoggedIn({ email: loginEmail, type, profile });
      setEmail(loginEmail);
      rememberEmail(loginEmail);
      setSuccess(true);
    } catch (e) {
      setError(e.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="px-5 mt-8 flex flex-col items-center text-center" style={{ color: TEXT }}>
        <CheckCircle2 size={44} color={GREEN} />
        <h2 className="mt-4 text-lg font-semibold">
          {mode === "signup" ? "Account created" : "Logged in"}
        </h2>
        <p className="mt-1 text-sm" style={{ color: MUTE }}>
          {mode === "signup"
            ? "Your account is ready. You can now log in anytime."
            : "Welcome back!"}
        </p>
        <button onClick={() => navigate(isDriver ? "driver" : "home")} className="w-full mt-6 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>
          Continue
        </button>
      </div>
    );
  }

  if (mode === "forgot") {
    return (
      <div style={{ color: TEXT }}>
        <Header title="Reset password" onBack={() => { setMode("login"); setResetSent(false); setError(""); }} />
        <div className="px-5">
          {!resetSent ? (
            <>
              <p className="text-sm mb-4" style={{ color: MUTE }}>Enter your email, mobile number, or username — we'll find your account and send a reset link to the email on file.</p>
              <div className="flex rounded-full p-1 mb-4" style={{ background: BG, border: `1px solid ${BORDER}` }}>
                <button onClick={() => setForgotMethod("email")} className="flex-1 rounded-full py-1.5 text-[10px] font-semibold" style={{ background: forgotMethod === "email" ? CARD : "transparent", color: forgotMethod === "email" ? GOLD : MUTE }}>Email</button>
                <button onClick={() => setForgotMethod("mobile")} className="flex-1 rounded-full py-1.5 text-[10px] font-semibold" style={{ background: forgotMethod === "mobile" ? CARD : "transparent", color: forgotMethod === "mobile" ? GOLD : MUTE }}>Mobile</button>
                <button onClick={() => setForgotMethod("username")} className="flex-1 rounded-full py-1.5 text-[10px] font-semibold" style={{ background: forgotMethod === "username" ? CARD : "transparent", color: forgotMethod === "username" ? GOLD : MUTE }}>Username</button>
              </div>
              {forgotMethod === "mobile" ? (
                <div className="flex items-center gap-3 rounded-xl px-4 py-3 mb-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                  <Phone size={14} color={GOLD} />
                  <input value={forgotMobile} onChange={(e) => setForgotMobile(e.target.value)} placeholder="Mobile number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
                </div>
              ) : forgotMethod === "username" ? (
                <div className="flex items-center gap-3 rounded-xl px-4 py-3 mb-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                  <User size={14} color={GOLD} />
                  <input value={forgotUsername} onChange={(e) => setForgotUsername(e.target.value)} placeholder="Username" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-xl px-4 py-3 mb-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                  <Mail size={14} color={GOLD} />
                  <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
                </div>
              )}
              {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
              <button onClick={handleForgotPassword} disabled={loading} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: loading ? BORDER : GOLD, color: loading ? "#5C736D" : BG }}>
                {loading ? "Sending…" : "Send reset link"}
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center text-center py-8">
              <CheckCircle2 size={44} color={GREEN} />
              <h2 className="mt-4 text-lg font-semibold">Check your email</h2>
              <p className="mt-1 text-sm" style={{ color: MUTE }}>We sent a password reset link to {resolvedResetEmail || email}. Follow it to set a new password.</p>
              <button onClick={() => { setMode("login"); setResetSent(false); }} className="w-full mt-6 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Back to login</button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ color: TEXT }}>
      <Header
        title={phase === "password" ? "Welcome back" : phase === "signup_details" ? "Create your account" : isDriver ? "Driver account" : "Passenger account"}
        onBack={phase === "phone" ? goBack : backToPhone}
      />
      <div className="px-5">

        {phase === "phone" && (
          <>
            <p className="text-sm mb-5" style={{ color: MUTE }}>Enter your mobile number to log in or sign up.</p>
            <div className="flex items-center gap-3 rounded-xl px-4 py-3 mb-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <Phone size={14} color={GOLD} />
              <input
                value={mobileLogin}
                onChange={(e) => setMobileLogin(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handlePhoneContinue()}
                placeholder="Mobile number (e.g. 05XXXXXXXX)"
                className="bg-transparent outline-none text-sm w-full"
                style={{ color: TEXT }}
                autoFocus
              />
            </div>
            {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
            <button
              onClick={handlePhoneContinue}
              disabled={loading || !mobileLogin.trim()}
              className="w-full rounded-full py-3 text-sm font-semibold"
              style={{ background: (loading || !mobileLogin.trim()) ? BORDER : GOLD, color: (loading || !mobileLogin.trim()) ? "#5C736D" : BG }}
            >
              {loading ? "Checking…" : "Continue"}
            </button>
            <button onClick={() => { setPhase("email_fallback"); setLoginMethod("email"); setError(""); }} className="w-full mt-4 text-[12px]" style={{ color: MUTE }}>
              Have an account under an email instead?
            </button>
            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px" style={{ background: BORDER }} />
              <span className="text-[11px]" style={{ color: FAINT }}>OR</span>
              <div className="flex-1 h-px" style={{ background: BORDER }} />
            </div>
            <button
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2.5 rounded-full py-3 text-sm font-semibold"
              style={{ background: "#FFFFFF", color: "#3C4043", border: "1px solid #DADCE0" }}
            >
              <svg width="16" height="16" viewBox="0 0 48 48">
                <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.4 29.3 35 24 35c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.1 8 3l5.7-5.7C34.5 5.1 29.5 3 24 3 12.4 3 3 12.4 3 24s9.4 21 21 21 21-9.4 21-21c0-1.4-.1-2.7-.4-3.5z"/>
                <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.9 18.9 13 24 13c3.1 0 5.9 1.1 8 3l5.7-5.7C34.5 7.1 29.5 5 24 5c-7.6 0-14.1 4.3-17.4 10.7z"/>
                <path fill="#4CAF50" d="M24 45c5.4 0 10.3-2 14-5.4l-6.5-5.5C29.4 35.6 26.9 36.5 24 36.5c-5.3 0-9.7-3.4-11.3-8.1l-6.5 5C9.8 40.5 16.3 45 24 45z"/>
                <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.2-4.3 5.6l6.5 5.5C40.9 37.1 44 31.1 44 24c0-1.4-.1-2.7-.4-3.5z"/>
              </svg>
              Continue with Google
            </button>
          </>
        )}

        {phase === "password" && (
          <>
            <div className="flex items-center justify-between rounded-xl px-4 py-3 mb-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <span className="flex items-center gap-3 text-sm"><Phone size={14} color={GOLD} /> {mobileLogin}</span>
              <button onClick={backToPhone} className="text-[11px]" style={{ color: GOLD }}>Change</button>
            </div>
            <div className="flex items-center gap-3 rounded-xl px-4 py-3 mb-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <Key size={14} color={GOLD} />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                placeholder="Password"
                className="bg-transparent outline-none text-sm w-full"
                style={{ color: TEXT }}
                autoFocus
              />
            </div>
            <div className="flex items-center justify-between mb-4">
              <button onClick={() => setRememberMe((r) => !r)} className="flex items-center gap-2 text-[12px]" style={{ color: MUTE }}>
                <span className="w-4 h-4 rounded flex items-center justify-center shrink-0" style={{ background: rememberMe ? GOLD : "transparent", border: `1px solid ${rememberMe ? GOLD : BORDER}` }}>
                  {rememberMe && <Check size={11} color={BG} />}
                </span>
                Remember me
              </button>
              <button onClick={() => { setForgotMethod("mobile"); setForgotMobile(mobileLogin); setMode("forgot"); setError(""); }} className="text-[12px]" style={{ color: GOLD }}>Forgot password?</button>
            </div>
            {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
            <button
              onClick={handleLogin}
              disabled={loading || !password}
              className="w-full rounded-full py-3 text-sm font-semibold"
              style={{ background: (loading || !password) ? BORDER : GOLD, color: (loading || !password) ? "#5C736D" : BG }}
            >
              {loading ? "Please wait…" : "Log in"}
            </button>
          </>
        )}

        {phase === "signup_details" && (
          <>
            <div className="flex items-center justify-between rounded-xl px-4 py-3 mb-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <span className="flex items-center gap-3 text-sm"><Phone size={14} color={GOLD} /> {mobile}</span>
              <button onClick={backToPhone} className="text-[11px]" style={{ color: GOLD }}>Change</button>
            </div>
            <div className="flex flex-col gap-3 mb-4">
              <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <User size={14} color={GOLD} />
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} autoFocus />
              </div>
              <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <Key size={14} color={GOLD} />
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (6+ characters)" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
              </div>
              {isDriver && (
                <>
                  <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                    <User size={14} color={GOLD} />
                    <input value={iqama} onChange={(e) => setIqama(e.target.value)} placeholder="Iqama number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
                  </div>
                  <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                    <Car size={14} color={GOLD} />
                    <input value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value)} placeholder="Vehicle number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
                  </div>
                  <div className="rounded-xl px-4 py-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                    <select value={cityType} onChange={(e) => setCityType(e.target.value)} className="bg-transparent outline-none text-sm w-full py-2.5" style={{ color: TEXT }}>
                      <option value="inside_city" style={{ background: CARD }}>Inside-city driver</option>
                      <option value="intercity" style={{ background: CARD }}>Outside-city driver</option>
                    </select>
                  </div>
                </>
              )}
            </div>
            {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
            {(() => {
              const canSubmit = !!(password && fullName.trim() && mobile.trim()) && (!isDriver || (iqama.trim() && vehicleNumber.trim()));
              return (
                <button
                  onClick={handleSignup}
                  disabled={loading || !canSubmit}
                  className="w-full rounded-full py-3 text-sm font-semibold"
                  style={{ background: (loading || !canSubmit) ? BORDER : GOLD, color: (loading || !canSubmit) ? "#5C736D" : BG }}
                >
                  {loading ? "Please wait…" : "Create account"}
                </button>
              );
            })()}
          </>
        )}

        {phase === "email_fallback" && (
          <>
            <div className="flex rounded-full p-1 mb-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <button onClick={() => setLoginMethod("email")} className="flex-1 rounded-full py-1.5 text-[10px] font-semibold" style={{ background: loginMethod === "email" ? GOLD : "transparent", color: loginMethod === "email" ? BG : MUTE }}>Email</button>
              <button onClick={() => setLoginMethod("username")} className="flex-1 rounded-full py-1.5 text-[10px] font-semibold" style={{ background: loginMethod === "username" ? GOLD : "transparent", color: loginMethod === "username" ? BG : MUTE }}>Username</button>
            </div>
            {loginMethod === "username" ? (
              <div className="flex items-center gap-3 rounded-xl px-4 py-3 mb-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <User size={14} color={GOLD} />
                <input value={usernameLogin} onChange={(e) => setUsernameLogin(e.target.value)} placeholder="Username" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-xl px-4 py-3 mb-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <Mail size={14} color={GOLD} />
                <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
              </div>
            )}
            <div className="flex items-center gap-3 rounded-xl px-4 py-3 mb-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <Key size={14} color={GOLD} />
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
            </div>
            {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
            {(() => {
              const canSubmit = loginMethod === "username" ? !!(usernameLogin && password) : !!(email && password);
              return (
                <button
                  onClick={handleLogin}
                  disabled={loading || !canSubmit}
                  className="w-full rounded-full py-3 text-sm font-semibold"
                  style={{ background: (loading || !canSubmit) ? BORDER : GOLD, color: (loading || !canSubmit) ? "#5C736D" : BG }}
                >
                  {loading ? "Please wait…" : "Log in"}
                </button>
              );
            })()}
            <button onClick={() => { setPhase("phone"); setError(""); }} className="w-full mt-4 text-[12px]" style={{ color: MUTE }}>
              Use mobile number instead
            </button>
          </>
        )}

      </div>
    </div>
  );
}

/* ---------- COMPLETE PROFILE (after Google sign-in) ---------- */
function CompleteProfile({ type, navigate, onLoggedIn }) {
  const isDriver = type === "driver";
  const [checking, setChecking] = useState(true);
  const [sessionEmail, setSessionEmail] = useState("");
  const [authUserId, setAuthUserId] = useState(null);
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [iqama, setIqama] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [cityType, setCityType] = useState("inside_city");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadSession() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { navigate("welcome"); return; }
      setSessionEmail(session.user.email || "");
      setAuthUserId(session.user.id);
      const meta = session.user.user_metadata || {};
      setFullName(meta.full_name || meta.name || "");
      setChecking(false);
    }
    loadSession();
  }, []);

  function cancelAndLogout() {
    try { localStorage.removeItem("sayyara_google_signup_type"); } catch (e) {}
    supabase.auth.signOut();
    navigate("welcome");
  }

  async function submit() {
    setError("");
    if (!fullName.trim()) { setError("Please enter your full name."); return; }
    if (!mobile.trim()) { setError("Please enter your mobile number."); return; }
    if (isDriver) {
      if (!iqama.trim()) { setError("Please enter your Iqama number."); return; }
      if (!vehicleNumber.trim()) { setError("Please enter your vehicle number."); return; }
    }
    setLoading(true);
    try {
      const table = isDriver ? "drivers" : "passengers";
      if (isDriver) {
        const { data: existingStatus } = await supabase.rpc("check_iqama_status", { p_iqama: iqama.trim() });
        if (existingStatus) {
          setError(existingStatus === "blocked" ? "This Iqama number belongs to a blocked driver account. Contact support for help." : "An account already exists with this Iqama number. Please log in instead.");
          setLoading(false);
          return;
        }
      }
      const { data: existingMobile } = await supabase.from(table).select("id").eq("mobile_number", mobile.trim()).maybeSingle();
      if (existingMobile) {
        setError(`This mobile number is already registered to a ${isDriver ? "driver" : "passenger"} account. Please log in instead.`);
        setLoading(false);
        return;
      }
      const base = fullName.trim().toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12) || "user";
      let finalUsername = `${base}${Math.floor(1000 + Math.random() * 9000)}`;
      for (let attempt = 0; attempt < 5; attempt++) {
        const { data: taken } = await supabase.from(table).select("id").eq("username", finalUsername).maybeSingle();
        if (!taken) break;
        finalUsername = `${base}${Math.floor(1000 + Math.random() * 9000)}`;
      }
      const insertPayload = isDriver
        ? { auth_user_id: authUserId, full_name: fullName.trim(), mobile_number: mobile.trim(), email: sessionEmail, username: finalUsername, iqama_number: iqama.trim(), vehicle_number: vehicleNumber.trim(), city_type: cityType }
        : { auth_user_id: authUserId, full_name: fullName.trim(), mobile_number: mobile.trim(), email: sessionEmail, username: finalUsername };
      const { data: newRow, error: insertError } = await supabase.from(table).insert(insertPayload).select().single();
      if (insertError) throw insertError;
      try { localStorage.removeItem("sayyara_google_signup_type"); } catch (e) {}
      if (onLoggedIn) onLoggedIn({ email: sessionEmail, type, profile: newRow });
      navigate(isDriver ? "driver" : "home");
    } catch (e) {
      setError(e.message || "Something went wrong completing your profile.");
    } finally {
      setLoading(false);
    }
  }

  if (checking) {
    return (
      <div style={{ color: TEXT }}>
        <Header title="Almost there" onBack={cancelAndLogout} />
        <div className="px-5 py-10 flex justify-center"><SearchingAnimation /></div>
      </div>
    );
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title={isDriver ? "Finish driver signup" : "Finish signup"} onBack={cancelAndLogout} />
      <div className="px-5">
        <div className="flex items-center gap-3 rounded-xl px-4 py-3 mb-4" style={{ background: "rgba(91,143,212,0.1)", border: `1px solid ${BORDER}` }}>
          <CheckCircle2 size={16} color={GREEN} />
          <div>
            <p className="text-[10px] uppercase tracking-wide" style={{ color: GREEN }}>Email detected from Google</p>
            <p className="text-sm font-medium">{sessionEmail}</p>
          </div>
        </div>
        <p className="text-xs mb-4" style={{ color: MUTE }}>Just a couple more details and you're set.</p>
        <div className="flex flex-col gap-3 mb-4">
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <User size={14} color={GOLD} />
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <Phone size={14} color={GOLD} />
            <input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="Mobile number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          {isDriver && (
            <>
              <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <User size={14} color={GOLD} />
                <input value={iqama} onChange={(e) => setIqama(e.target.value)} placeholder="Iqama number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
              </div>
              <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <Car size={14} color={GOLD} />
                <input value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value)} placeholder="Vehicle number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
              </div>
              <div className="rounded-xl px-4 py-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <select value={cityType} onChange={(e) => setCityType(e.target.value)} className="bg-transparent outline-none text-sm w-full py-2.5" style={{ color: TEXT }}>
                  <option value="inside_city" style={{ background: CARD }}>Inside-city driver</option>
                  <option value="intercity" style={{ background: CARD }}>Outside-city driver</option>
                </select>
              </div>
            </>
          )}
        </div>
        {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
        <button onClick={submit} disabled={loading} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: loading ? BORDER : GOLD, color: loading ? "#5C736D" : BG }}>
          {loading ? "Please wait…" : "Finish signup"}
        </button>
      </div>
    </div>
  );
}

/* ---------- DRIVER PROFILE ---------- */
function DriverProfile({ goBack, navigate, currentDriver, onLogout }) {
  const profile = currentDriver?.profile;
  const statusColor = profile?.status === "blocked" ? "#C0755B" : profile?.status === "warned" ? GOLD : GREEN;
  const [avgRating, setAvgRating] = useState(null);
  const [ratingCount, setRatingCount] = useState(0);

  useEffect(() => {
    async function loadRating() {
      if (!profile?.id) return;
      const { data } = await supabase.from("ratings").select("rating").eq("rating_type", "driver").eq("target_id", String(profile.id)).eq("status", "visible");
      if (data && data.length > 0) {
        const avg = data.reduce((s, r) => s + r.rating, 0) / data.length;
        setAvgRating(avg);
        setRatingCount(data.length);
      }
    }
    loadRating();
  }, [profile?.id]);

  if (!profile) {
    return (
      <div style={{ color: TEXT }}>
        <Header title="My profile" onBack={goBack} />
        <div className="px-5 flex flex-col items-center text-center py-12">
          <User size={32} color={FAINT} />
          <p className="text-sm font-semibold mt-3">No profile loaded</p>
          <p className="text-xs mt-1" style={{ color: FAINT }}>Log in with your mobile number to see your driver profile.</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="My profile" onBack={goBack} />
      <div className="px-5 flex flex-col items-center text-center mb-5">
        <div className="w-20 h-20 rounded-full flex items-center justify-center text-xl font-semibold" style={{ background: BORDER, color: GOLD }}>
          {profile.full_name?.charAt(0) || "D"}
        </div>
        <div className="flex items-center gap-1.5 mt-3">
          <h2 className="text-base font-semibold">{profile.full_name}</h2>
          {profile.verified && <CheckCircle2 size={15} color={GREEN} />}
        </div>
        {profile.verified ? (
          <p className="text-[11px] mt-1" style={{ color: GREEN }}>Verified driver</p>
        ) : (
          <p className="text-[11px] mt-1" style={{ color: GOLD }}>Verification pending</p>
        )}
        <span className="mt-2 px-2.5 py-1 rounded-full text-[10px] font-semibold" style={{ background: `${statusColor}22`, color: statusColor }}>
          {profile.status || "active"} · {profile.warning_count || 0}/5 warnings
        </span>
        {avgRating !== null && (
          <span className="mt-2 flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold" style={{ background: "rgba(217,166,83,0.14)", color: GOLD }}>
            <Star size={11} fill={GOLD} color={GOLD} /> {avgRating.toFixed(1)} ({ratingCount} rating{ratingCount !== 1 ? "s" : ""})
          </span>
        )}
      </div>

      <div className="px-5 mb-5">
        <div className="rounded-2xl px-4 py-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <div className="flex items-center gap-3 py-3" style={{ borderBottom: `1px solid ${BORDER}` }}>
            <Phone size={14} color={FAINT} /><span className="text-sm">{profile.mobile_number}</span>
          </div>
          <div className="flex items-center gap-3 py-3" style={{ borderBottom: `1px solid ${BORDER}` }}>
            <User size={14} color={FAINT} /><span className="text-sm">Iqama: {profile.iqama_number}</span>
          </div>
          <div className="flex items-center gap-3 py-3" style={{ borderBottom: `1px solid ${BORDER}` }}>
            <Car size={14} color={FAINT} /><span className="text-sm">{profile.vehicle_number}</span>
          </div>
          <div className="flex items-center gap-3 py-3">
            <MapPin size={14} color={FAINT} /><span className="text-sm">{profile.city_type === "intercity" ? "Outside-city driver" : "Inside-city driver"}</span>
          </div>
        </div>
      </div>

      {profile.status === "blocked" && (
        <div className="px-5 mb-5">
          <div className="rounded-2xl px-4 py-3" style={{ background: "rgba(192,117,91,0.12)", border: `1px solid rgba(192,117,91,0.35)` }}>
            <p className="text-xs font-semibold" style={{ color: "#C0755B" }}>Your account is blocked</p>
            <p className="text-[11px] mt-1" style={{ color: MUTE }}>Contact SayyaraDrive support to resolve this.</p>
          </div>
        </div>
      )}

      <div className="px-5 mb-5 flex flex-col gap-2">
        <button onClick={() => navigate("driver_edit_profile")} className="w-full flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <span className="flex items-center gap-3 text-sm"><User size={15} color={GOLD} /> Edit profile</span>
          <ChevronRight size={14} color="#5C736D" />
        </button>
        <button onClick={() => navigate("driver_trips")} className="w-full flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <span className="flex items-center gap-3 text-sm"><Route size={15} color={GOLD} /> Trip history & earnings</span>
          <ChevronRight size={14} color="#5C736D" />
        </button>
        <button onClick={() => navigate("driver_documents")} className="w-full flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <span className="flex items-center gap-3 text-sm"><Package size={15} color={GOLD} /> Documents</span>
          <ChevronRight size={14} color="#5C736D" />
        </button>
        <button onClick={() => navigate("notifications")} className="w-full flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <span className="flex items-center gap-3 text-sm"><Bell size={15} color={GOLD} /> Notifications</span>
          <ChevronRight size={14} color="#5C736D" />
        </button>
        <button onClick={() => navigate("driver_messages")} className="w-full flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <span className="flex items-center gap-3 text-sm"><MessageCircle size={15} color={GOLD} /> Messages</span>
          <ChevronRight size={14} color="#5C736D" />
        </button>
        <button onClick={() => navigate("push_settings")} className="w-full flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <span className="flex items-center gap-3 text-sm"><Zap size={15} color={GOLD} /> Push notification settings</span>
          <ChevronRight size={14} color="#5C736D" />
        </button>
      </div>

      <div className="px-5">
        <button onClick={onLogout} className="w-full flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold" style={{ background: CARD, border: `1px solid ${BORDER}`, color: "#C0755B" }}>
          <LogOut size={15} /> Log out
        </button>
      </div>
    </div>
  );
}

/* ---------- DRIVER EDIT PROFILE ---------- */
function DriverEditProfile({ goBack, currentDriver, setCurrentDriver }) {
  const profile = currentDriver?.profile;
  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [mobile, setMobile] = useState(profile?.mobile_number || "");
  const [iqama, setIqama] = useState(profile?.iqama_number || "");
  const [vehicleNumber, setVehicleNumber] = useState(profile?.vehicle_number || "");
  const [cityType, setCityType] = useState(profile?.city_type || "inside_city");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  if (!profile) {
    return (
      <div style={{ color: TEXT }}>
        <Header title="Edit profile" onBack={goBack} />
        <div className="px-5 flex flex-col items-center text-center py-12">
          <User size={32} color={FAINT} />
          <p className="text-sm font-semibold mt-3">No profile loaded</p>
        </div>
      </div>
    );
  }

  async function save() {
    if (!fullName.trim() || !mobile.trim() || !iqama.trim() || !vehicleNumber.trim()) {
      setError("Please fill in all fields.");
      return;
    }
    setSaving(true);
    setError("");
    const { data, error: updErr } = await supabase
      .from("drivers")
      .update({
        full_name: fullName.trim(),
        mobile_number: mobile.trim(),
        iqama_number: iqama.trim(),
        vehicle_number: vehicleNumber.trim(),
        city_type: cityType,
      })
      .eq("id", profile.id)
      .select()
      .maybeSingle();
    setSaving(false);
    if (updErr) {
      setError(updErr.message.includes("duplicate") ? "That mobile number or Iqama is already in use." : "Could not save changes. Please try again.");
      return;
    }
    setCurrentDriver({ ...currentDriver, profile: data });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="Edit profile" onBack={goBack} />
      <div className="px-5 flex flex-col gap-3 mb-4">
        <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <User size={14} color={GOLD} />
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
        </div>
        <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <Phone size={14} color={GOLD} />
          <input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="Mobile number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
        </div>
        <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <User size={14} color={GOLD} />
          <input value={iqama} onChange={(e) => setIqama(e.target.value)} placeholder="Iqama number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
        </div>
        <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <Car size={14} color={GOLD} />
          <input value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value)} placeholder="Vehicle number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
        </div>
        <div className="rounded-xl px-4 py-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <select value={cityType} onChange={(e) => setCityType(e.target.value)} className="bg-transparent outline-none text-sm w-full py-2.5" style={{ color: TEXT }}>
            <option value="inside_city" style={{ background: CARD }}>Inside-city driver</option>
            <option value="intercity" style={{ background: CARD }}>Outside-city driver</option>
          </select>
        </div>
      </div>
      {error && <p className="px-5 text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
      {saved && <p className="px-5 text-[12px] mb-3" style={{ color: GREEN }}>Saved!</p>}
      <div className="px-5">
        <button onClick={save} disabled={saving} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: saving ? BORDER : GOLD, color: saving ? "#5C736D" : BG }}>
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
}

/* ---------- NOTIFICATIONS ---------- */
function NotificationsScreen({ goBack, currentDriver, currentAdmin }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadNotifications() {
    setLoading(true);
    let query = supabase.from("notifications").select("*").order("created_at", { ascending: false });
    if (currentAdmin) {
      query = query.eq("recipient_type", "admin");
    } else if (currentDriver?.profile) {
      query = query.or(`recipient_phone.eq.${currentDriver.profile.mobile_number},recipient_type.eq.all`);
    } else {
      query = query.eq("recipient_type", "all");
    }
    const { data } = await query;
    setItems(data || []);
    setLoading(false);
  }
  useEffect(() => { loadNotifications(); }, []);

  async function markRead(n) {
    if (!n.read) {
      await supabase.from("notifications").update({ read: true }).eq("id", n.id);
      loadNotifications();
    }
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="Notifications" onBack={goBack} />
      <div className="px-5">
        {loading && <p className="text-sm text-center mt-6" style={{ color: MUTE }}>Loading…</p>}
        {!loading && items.length === 0 && (
          <div className="flex flex-col items-center text-center py-12">
            <Bell size={32} color={FAINT} />
            <p className="text-sm font-semibold mt-3">No notifications yet</p>
            <p className="text-xs mt-1" style={{ color: FAINT }}>Updates about your account and activity will show up here.</p>
          </div>
        )}
        <div className="flex flex-col gap-2">
          {items.map((n) => (
            <button key={n.id} onClick={() => markRead(n)} className="w-full text-left rounded-xl px-4 py-3" style={{ background: n.read ? CARD : "rgba(217,166,83,0.08)", border: `1px solid ${n.read ? BORDER : "rgba(217,166,83,0.3)"}` }}>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">{n.title}</p>
                {!n.read && <span className="w-2 h-2 rounded-full shrink-0" style={{ background: GOLD }} />}
              </div>
              {n.body && <p className="text-[11px] mt-1" style={{ color: FAINT }}>{n.body}</p>}
              <p className="text-[10px] mt-1.5" style={{ color: FAINT }}>{new Date(n.created_at).toLocaleString()}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- CONTACT / MESSAGE MODAL (reusable) ---------- */
/* ---------- RIDE CHAT (real in-app passenger <-> driver/support messaging) ---------- */
/* ---------- RATING PROMPT (reusable) ---------- */
function RatingPrompt({ ratingType, targetId, targetLabel, bookingRef, prompt, reviewerName }) {
  const [stars, setStars] = useState(0);
  const [review, setReview] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function submit() {
    if (!stars) return;
    setSubmitting(true);
    await supabase.from("ratings").insert({
      rating_type: ratingType,
      target_id: targetId ? String(targetId) : null,
      target_label: targetLabel,
      booking_ref: bookingRef || null,
      rating: stars,
      review: review.trim() || null,
      reviewer_name: reviewerName || null,
    });
    setSubmitting(false);
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="rounded-2xl px-4 py-4 mt-4 flex items-center gap-3" style={{ background: "rgba(91,143,212,0.1)", border: `1px solid rgba(91,143,212,0.3)` }}>
        <CheckCircle2 size={18} color={GREEN} />
        <p className="text-xs" style={{ color: MUTE }}>Thanks for your feedback!</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl px-4 py-4 mt-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
      <p className="text-sm font-semibold mb-3">{prompt || `Rate ${targetLabel || "this"}`}</p>
      <div className="flex items-center gap-1.5 mb-3">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} onClick={() => setStars(n)}>
            <Star size={26} color={n <= stars ? GOLD : BORDER} fill={n <= stars ? GOLD : "none"} />
          </button>
        ))}
      </div>
      {stars > 0 && (
        <>
          <textarea value={review} onChange={(e) => setReview(e.target.value)} placeholder="Add a comment (optional)" rows={2} className="w-full rounded-xl px-4 py-3 text-sm outline-none resize-none mb-3" style={{ background: BG, border: `1px solid ${BORDER}`, color: TEXT }} />
          <button onClick={submit} disabled={submitting} className="w-full rounded-full py-2.5 text-sm font-semibold" style={{ background: GOLD, color: BG }}>
            {submitting ? "Submitting…" : "Submit rating"}
          </button>
        </>
      )}
    </div>
  );
}

function RideChat({ bookingRef, contextLabel, onClose, senderRole, senderName }) {
  const role = senderRole || "passenger";
  const name = senderName || (role === "driver" ? "Driver" : "Passenger");
  const otherRole = role === "passenger" ? "driver" : "passenger";
  const [items, setItems] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordError, setRecordError] = useState("");
  const [otherTyping, setOtherTyping] = useState(false);
  const [translations, setTranslations] = useState({});
  const [translating, setTranslating] = useState(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const typingTimeoutRef = useRef(null);
  const scrollRef = useRef(null);

  /* ---- Voice call (WebRTC, signaled over Supabase Realtime broadcast) ---- */
  const [callState, setCallState] = useState("idle"); // idle | calling | ringing | connected
  const [callError, setCallError] = useState("");
  const [callSeconds, setCallSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const pcRef = useRef(null);
  const callChannelRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const localStreamRef = useRef(null);
  const callTimerRef = useRef(null);
  const ringTimeoutRef = useRef(null);
  const pendingOfferRef = useRef(null);
  const ringtoneIntervalRef = useRef(null);
  const ICE_SERVERS = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:openrelay.metered.ca:80" },
    { urls: "turn:openrelay.metered.ca:80", username: "openrelayproject", credential: "openrelayproject" },
    { urls: "turn:openrelay.metered.ca:443", username: "openrelayproject", credential: "openrelayproject" },
    { urls: "turn:openrelay.metered.ca:443?transport=tcp", username: "openrelayproject", credential: "openrelayproject" },
  ];

  function getCallChannel() {
    if (!callChannelRef.current) {
      callChannelRef.current = supabase.channel(`call:${bookingRef}`, { config: { broadcast: { self: false } } });
      callChannelRef.current
        .on("broadcast", { event: "signal" }, ({ payload }) => handleSignal(payload))
        .subscribe();
    }
    return callChannelRef.current;
  }

  useEffect(() => {
    getCallChannel();
    return () => {
      endCall(false);
      if (callChannelRef.current) { supabase.removeChannel(callChannelRef.current); callChannelRef.current = null; }
    };
  }, []);

  function sendSignal(data) {
    getCallChannel().send({ type: "broadcast", event: "signal", payload: { ...data, from: role } });
  }

  function newPeerConnection() {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    pc.onicecandidate = (e) => { if (e.candidate) sendSignal({ kind: "ice", candidate: e.candidate }); };
    pc.ontrack = (e) => { if (remoteAudioRef.current) remoteAudioRef.current.srcObject = e.streams[0]; };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        setCallState("connected");
        setCallError("");
        callTimerRef.current = setInterval(() => setCallSeconds((s) => s + 1), 1000);
      }
      if (["failed", "disconnected", "closed"].includes(pc.connectionState) && callState !== "idle") {
        if (pc.connectionState === "failed") setCallError("Call connection failed — this can happen on some mobile networks.");
      }
    };
    pcRef.current = pc;
    return pc;
  }

  const isCallerRef = useRef(false);

  async function startCall() {
    setCallError("");
    isCallerRef.current = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      const pc = newPeerConnection();
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      sendSignal({ kind: "offer", sdp: offer, callerName: name });
      setCallState("calling");
      ringTimeoutRef.current = setTimeout(() => { if (callState !== "connected") { setCallError("No answer."); endCall(true); } }, 30000);
    } catch (e) {
      setCallError("Couldn't access your microphone. Check browser permissions.");
    }
  }

  async function acceptCall() {
    const offerPayload = pendingOfferRef.current;
    if (!offerPayload) return;
    setCallError("");
    isCallerRef.current = false;
    stopRingtone(ringtoneIntervalRef);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      const pc = newPeerConnection();
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      await pc.setRemoteDescription(new RTCSessionDescription(offerPayload.sdp));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      sendSignal({ kind: "answer", sdp: answer });
      setCallState("connected");
    } catch (e) {
      setCallError("Couldn't access your microphone. Check browser permissions.");
      declineCall();
    }
  }

  function declineCall() {
    sendSignal({ kind: "hangup" });
    stopRingtone(ringtoneIntervalRef);
    pendingOfferRef.current = null;
    setCallState("idle");
  }

  function endCall(notify = true) {
    if (notify && callState !== "idle") sendSignal({ kind: "hangup" });
    if (isCallerRef.current && callState !== "idle") {
      supabase.from("call_logs").insert({
        thread_id: bookingRef, caller_name: name, callee_name: contextLabel,
        connected: callState === "connected", duration_seconds: callSeconds,
      }).then(() => {});
    }
    isCallerRef.current = false;
    stopRingtone(ringtoneIntervalRef);
    if (callTimerRef.current) { clearInterval(callTimerRef.current); callTimerRef.current = null; }
    if (ringTimeoutRef.current) { clearTimeout(ringTimeoutRef.current); ringTimeoutRef.current = null; }
    if (pcRef.current) { pcRef.current.close(); pcRef.current = null; }
    if (localStreamRef.current) { localStreamRef.current.getTracks().forEach((t) => t.stop()); localStreamRef.current = null; }
    pendingOfferRef.current = null;
    setCallSeconds(0);
    setMuted(false);
    setCallState("idle");
  }

  function toggleMute() {
    if (!localStreamRef.current) return;
    localStreamRef.current.getAudioTracks().forEach((t) => { t.enabled = muted; });
    setMuted((m) => !m);
  }

  function handleSignal(payload) {
    if (payload.from === role) return;
    if (payload.kind === "offer") {
      if (callState !== "idle") { getCallChannel().send({ type: "broadcast", event: "signal", payload: { kind: "hangup", from: role } }); return; }
      pendingOfferRef.current = payload;
      setCallState("ringing");
      startRingtone(ringtoneIntervalRef);
    } else if (payload.kind === "answer") {
      if (pcRef.current) pcRef.current.setRemoteDescription(new RTCSessionDescription(payload.sdp));
      if (ringTimeoutRef.current) { clearTimeout(ringTimeoutRef.current); ringTimeoutRef.current = null; }
    } else if (payload.kind === "ice") {
      if (pcRef.current) pcRef.current.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(() => {});
    } else if (payload.kind === "hangup") {
      stopRingtone(ringtoneIntervalRef);
      endCall(false);
    }
  }

  function formatCallTime(s) {
    const m = Math.floor(s / 60), sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  }

  const hasLoadedOnceRef = useRef(false);
  async function load() {
    const { data } = await supabase.from("messages").select("*").eq("booking_ref", bookingRef).order("created_at", { ascending: true });
    setItems(data || []);
    // mark incoming messages as read
    const unread = (data || []).filter((m) => m.sender_role !== role && !m.read);
    // Play an audible alert for new incoming messages — but only after the chat has
    // already loaded once, so opening a chat with old unread messages doesn't ring.
    if (hasLoadedOnceRef.current && unread.length > 0) playOfferAlertSound();
    hasLoadedOnceRef.current = true;
    if (unread.length > 0) {
      await supabase.from("messages").update({ read: true }).in("id", unread.map((m) => m.id));
    }
  }

  async function pollTyping() {
    const { data } = await supabase.from("chat_typing").select("*").eq("booking_ref", bookingRef).eq("role", otherRole).maybeSingle();
    if (data) {
      const secondsAgo = (Date.now() - new Date(data.updated_at).getTime()) / 1000;
      setOtherTyping(secondsAgo < 4);
    } else {
      setOtherTyping(false);
    }
  }

  useEffect(() => {
    load();
    const interval = setInterval(() => { if (!document.hidden) { load(); pollTyping(); } }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [items, otherTyping]);

  function notifyTyping() {
    supabase.from("chat_typing").upsert({ booking_ref: bookingRef, role, updated_at: new Date().toISOString() }).then(() => {});
  }

  function onTextChange(v) {
    setText(v);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    notifyTyping();
    typingTimeoutRef.current = setTimeout(() => {}, 2000);
  }

  async function notifyOtherParty(preview) {
    // Push notifications (for when the app is closed/backgrounded) currently only work
    // driver → passenger direction is not wired: the rides table has no passenger
    // phone/ID stored against it, so there's no reliable way to look up who to notify.
    // That's a schema-level gap, not fixable from the chat UI alone. The audible
    // in-app alert in load() above still rings on both sides whenever the chat is open.
    if (role !== "passenger") return;
    const { data: ride } = await supabase.from("rides").select("driver_id").eq("booking_ref", bookingRef).maybeSingle();
    if (!ride?.driver_id) return;
    const { data: driver } = await supabase.from("drivers").select("mobile_number").eq("id", ride.driver_id).maybeSingle();
    if (driver?.mobile_number) {
      await supabase.from("notifications").insert({ recipient_phone: driver.mobile_number, recipient_type: "driver", title: "New message from passenger", body: preview });
      sendPush(driver.mobile_number, "New message from passenger", preview);
    }
  }

  async function send() {
    if (!text.trim()) return;
    const body = text.trim();
    setText("");
    setSending(true);
    const { data } = await supabase.from("messages").insert({
      context: "ride",
      reference_title: contextLabel,
      booking_ref: bookingRef,
      sender_role: role,
      sender_name: name,
      sender_phone: "N/A",
      body,
    }).select().single();
    if (data) setItems((prev) => [...prev, data]);
    notifyOtherParty(body.slice(0, 80));
    setSending(false);
  }

  async function startRecording() {
    setRecordError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        await uploadVoice(blob);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
    } catch (e) {
      setRecordError("Couldn't access your microphone. Check browser permissions.");
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current) mediaRecorderRef.current.stop();
    setRecording(false);
  }

  async function uploadVoice(blob) {
    setSending(true);
    try {
      const fileName = `${bookingRef}-${Date.now()}.webm`;
      const { error: uploadError } = await supabase.storage.from("voice-messages").upload(fileName, blob, { contentType: "audio/webm" });
      if (uploadError) throw uploadError;
      const { data: publicData } = supabase.storage.from("voice-messages").getPublicUrl(fileName);
      const { data } = await supabase.from("messages").insert({
        context: "ride", reference_title: contextLabel, booking_ref: bookingRef,
        sender_role: role, sender_name: name, sender_phone: "N/A",
        body: "🎤 Voice message", audio_url: publicData.publicUrl,
      }).select().single();
      if (data) setItems((prev) => [...prev, data]);
      notifyOtherParty("🎤 Sent a voice message");
    } catch (e) {
      setRecordError("Couldn't send voice message. Please try again.");
    }
    setSending(false);
  }

  async function uploadImage(file) {
    if (!file) return;
    setSending(true);
    try {
      const ext = file.name.split(".").pop();
      const fileName = `${bookingRef}-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("chat-images").upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data: publicData } = supabase.storage.from("chat-images").getPublicUrl(fileName);
      const { data } = await supabase.from("messages").insert({
        context: "ride", reference_title: contextLabel, booking_ref: bookingRef,
        sender_role: role, sender_name: name, sender_phone: "N/A",
        body: "📷 Photo", image_url: publicData.publicUrl,
      }).select().single();
      if (data) setItems((prev) => [...prev, data]);
      notifyOtherParty("📷 Sent a photo");
    } catch (e) {
      setRecordError("Couldn't send image. Please try again.");
    }
    setSending(false);
  }

  function shareLocation() {
    setSending(true);
    detectLocation({
      onSuccess: async ({ lat, lng, label }) => {
        const { data } = await supabase.from("messages").insert({
          context: "ride", reference_title: contextLabel, booking_ref: bookingRef,
          sender_role: role, sender_name: name, sender_phone: "N/A",
          body: `📍 ${label}`, location_lat: lat, location_lng: lng,
        }).select().single();
        if (data) setItems((prev) => [...prev, data]);
        notifyOtherParty("📍 Shared their location");
        setSending(false);
      },
      onError: () => { setRecordError("Couldn't get your location."); setSending(false); },
    });
  }

  async function translate(m) {
    if (translations[m.id]) { setTranslations((t) => { const n = { ...t }; delete n[m.id]; return n; }); return; }
    setTranslating(m.id);
    try {
      const targetLang = /[\u0600-\u06FF]/.test(m.body) ? "en" : "ar";
      const res = await fetch("https://libretranslate.com/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: m.body, source: "auto", target: targetLang, format: "text" }),
      });
      const data = await res.json();
      setTranslations((t) => ({ ...t, [m.id]: data.translatedText || "Translation unavailable right now." }));
    } catch (e) {
      setTranslations((t) => ({ ...t, [m.id]: "Translation unavailable right now." }));
    }
    setTranslating(null);
  }

  return (
    <div className="fixed inset-0 flex items-end justify-center z-50" style={{ background: "rgba(0,0,0,0.6)" }}>
      <audio ref={remoteAudioRef} autoPlay playsInline style={{ display: "none" }} />
      {callState !== "idle" && (
        <div className="fixed inset-0 flex flex-col items-center justify-center z-[60]" style={{ background: BG }}>
          <div className="w-24 h-24 rounded-full flex items-center justify-center mb-6" style={{ background: "rgba(217,166,83,0.14)" }}>
            <PhoneCall size={36} color={GOLD} className={callState !== "connected" ? "animate-pulse" : ""} />
          </div>
          <p className="text-lg font-semibold" style={{ color: TEXT }}>{otherRole === "driver" ? "Driver" : "Passenger"}</p>
          <p className="text-sm mt-2" style={{ color: MUTE }}>
            {callState === "calling" && "Calling…"}
            {callState === "ringing" && "Incoming call…"}
            {callState === "connected" && formatCallTime(callSeconds)}
          </p>
          {callError && <p className="text-xs mt-3 text-center px-8" style={{ color: "#C0755B" }}>{callError}</p>}
          <div className="flex items-center gap-6 mt-10">
            {callState === "ringing" ? (
              <>
                <button onClick={declineCall} className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: "#C0755B" }}><PhoneOff size={22} color="#fff" /></button>
                <button onClick={acceptCall} className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: GREEN }}><PhoneCall size={22} color="#fff" /></button>
              </>
            ) : (
              <>
                {callState === "connected" && (
                  <button onClick={toggleMute} className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: muted ? GOLD : BORDER }}>
                    <Mic size={20} color={muted ? BG : TEXT} />
                  </button>
                )}
                <button onClick={() => endCall(true)} className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: "#C0755B" }}><PhoneOff size={22} color="#fff" /></button>
              </>
            )}
          </div>
        </div>
      )}
      <div className="w-full max-w-md rounded-t-3xl flex flex-col" style={{ background: CARD, border: `1px solid ${BORDER}`, height: "75vh" }}>
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: `1px solid ${BORDER}` }}>
          <div>
            <p className="text-sm font-semibold">Chat about your trip</p>
            <p className="text-[11px]" style={{ color: FAINT }}>{otherTyping ? `${otherRole === "driver" ? "Driver" : "Passenger"} is typing…` : contextLabel}</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={startCall} aria-label="Start voice call"><PhoneCall size={18} color={GREEN} /></button>
            <button onClick={onClose} aria-label="Close chat"><X size={18} color={MUTE} /></button>
          </div>
        </div>
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-2">
          {items.length === 0 && (
            <p className="text-xs text-center mt-6" style={{ color: FAINT }}>Send a message and the {otherRole} will reply here.</p>
          )}
          {items.map((m) => {
            const mine = m.sender_role === role;
            return (
              <div key={m.id} className={`max-w-[80%] rounded-xl px-3.5 py-2.5 ${mine ? "self-end" : "self-start"}`} style={{ background: mine ? GOLD : BG, border: mine ? "none" : `1px solid ${BORDER}` }}>
                {m.audio_url ? (
                  <audio controls src={m.audio_url} style={{ height: 32, width: 180 }} />
                ) : m.image_url ? (
                  <img src={m.image_url} alt="Shared" loading="lazy" className="rounded-lg" style={{ maxWidth: 200, maxHeight: 200 }} />
                ) : m.location_lat ? (
                  <a href={`https://www.google.com/maps/search/?api=1&query=${m.location_lat},${m.location_lng}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs underline" style={{ color: mine ? BG : GREEN }}>
                    <MapPin size={12} /> {m.body}
                  </a>
                ) : (
                  <>
                    <p className="text-xs" style={{ color: mine ? BG : TEXT }}>{m.body}</p>
                    {translations[m.id] && <p className="text-xs mt-1.5 pt-1.5" style={{ color: mine ? "rgba(15,33,30,0.75)" : MUTE, borderTop: `1px solid ${mine ? "rgba(15,33,30,0.2)" : BORDER}` }}>{translations[m.id]}</p>}
                  </>
                )}
                <div className="flex items-center gap-1.5 mt-1">
                  <p className="text-[9px]" style={{ color: mine ? "rgba(15,33,30,0.6)" : FAINT }}>{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
                  {mine && m.read && <span className="text-[9px]" style={{ color: "rgba(15,33,30,0.6)" }}>· Seen</span>}
                  {!m.audio_url && !m.image_url && !m.location_lat && (
                    <button onClick={() => translate(m)} className="text-[9px] underline" style={{ color: mine ? "rgba(15,33,30,0.7)" : FAINT }}>
                      {translating === m.id ? "…" : translations[m.id] ? "Hide" : "Translate"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {recordError && <p className="px-5 text-[11px] mb-1" style={{ color: "#C0755B" }}>{recordError}</p>}
        <div className="flex items-center gap-1.5 px-5 py-4" style={{ borderTop: `1px solid ${BORDER}` }}>
          <input value={text} onChange={(e) => onTextChange(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder={recording ? "Recording…" : "Type a message…"} disabled={recording} className="flex-1 rounded-full px-4 py-2.5 text-sm outline-none min-w-0" style={{ background: BG, border: `1px solid ${BORDER}`, color: TEXT }} />
          <label className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer" style={{ background: "rgba(217,166,83,0.14)" }}>
            <ImageIcon size={14} color={GOLD} />
            <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadImage(e.target.files[0])} disabled={sending} />
          </label>
          <button onClick={shareLocation} disabled={sending} aria-label="Share location" className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: "rgba(217,166,83,0.14)" }}>
            <MapPin size={14} color={GOLD} />
          </button>
          <button
            onClick={recording ? stopRecording : startRecording}
            disabled={sending}
            aria-label={recording ? "Stop recording" : "Record voice message"}
            className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
            style={{ background: recording ? "#C0755B" : "rgba(91,143,212,0.16)" }}
          >
            <Mic size={14} color={recording ? "#fff" : GREEN} className={recording ? "animate-pulse" : ""} />
          </button>
          <button onClick={send} disabled={sending || !text.trim() || recording} aria-label="Send message" className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: GOLD }}><Send size={14} color={BG} /></button>
        </div>
      </div>
    </div>
  );
}

/* ---------- FRIENDS & FAMILY ---------- */
function FriendsListScreen({ goBack, navigate, setActiveFriendChat }) {
  const [myPhone, setMyPhone] = useState("");
  const [myName, setMyName] = useState("");
  const [needsSetup, setNeedsSetup] = useState(false);
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [addName, setAddName] = useState("");
  const [addPhone, setAddPhone] = useState("");
  const [error, setError] = useState("");
  const [showEditMe, setShowEditMe] = useState(false);

  useEffect(() => {
    const storedPhone = localStorage.getItem("sayyara_chat_phone") || "";
    const storedName = localStorage.getItem("sayyara_chat_name") || "";
    if (!storedPhone || !storedName) {
      setNeedsSetup(true);
      setLoading(false);
    } else {
      setMyPhone(storedPhone);
      setMyName(storedName);
      loadFriends(storedPhone);
    }
  }, []);

  async function loadFriends(phone) {
    setLoading(true);
    const { data } = await supabase.from("friends").select("*").eq("owner_phone", phone).order("friend_name", { ascending: true });
    setFriends(data || []);
    setLoading(false);
  }

  function saveMyIdentity() {
    if (!myName.trim() || !myPhone.trim()) { setError("Enter your name and mobile number."); return; }
    localStorage.setItem("sayyara_chat_name", myName.trim());
    localStorage.setItem("sayyara_chat_phone", myPhone.trim());
    setNeedsSetup(false);
    setShowEditMe(false);
    setError("");
    loadFriends(myPhone.trim());
  }

  async function addFriend() {
    if (!addName.trim() || !addPhone.trim()) { setError("Enter a name and mobile number."); return; }
    if (addPhone.trim() === myPhone) { setError("That's your own number."); return; }
    setError("");
    const { error: insErr } = await supabase.from("friends").upsert({
      owner_phone: myPhone, owner_name: myName, friend_phone: addPhone.trim(), friend_name: addName.trim(),
    }, { onConflict: "owner_phone,friend_phone" });
    if (insErr) { setError("Couldn't add contact. Try again."); return; }
    setAddName(""); setAddPhone(""); setShowAdd(false);
    loadFriends(myPhone);
  }

  async function removeFriend(id) {
    await supabase.from("friends").delete().eq("id", id);
    loadFriends(myPhone);
  }

  function openChat(friend) {
    setActiveFriendChat({ phone: friend.friend_phone, name: friend.friend_name, myPhone, myName });
    navigate("friend_chat");
  }

  if (needsSetup) {
    return (
      <div style={{ color: TEXT }}>
        <Header title="Friends & Family" onBack={goBack} />
        <div className="px-5">
          <p className="text-sm mb-4" style={{ color: MUTE }}>Set up your name and mobile number once so friends recognize your messages.</p>
          <div className="flex flex-col gap-3 mb-4">
            <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <User size={14} color={GOLD} />
              <input value={myName} onChange={(e) => setMyName(e.target.value)} placeholder="Your name" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
            </div>
            <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <Phone size={14} color={GOLD} />
              <input value={myPhone} onChange={(e) => setMyPhone(e.target.value)} placeholder="Your mobile number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
            </div>
          </div>
          {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
          <button onClick={saveMyIdentity} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>Continue</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="Friends & Family" onBack={goBack} />
      <div className="px-5 mb-4 flex items-center justify-between">
        <p className="text-xs" style={{ color: FAINT }}>Chatting as <span style={{ color: TEXT, fontWeight: 600 }}>{myName}</span></p>
        <button onClick={() => setShowEditMe(true)} className="text-[11px] underline" style={{ color: GOLD }}>Edit</button>
      </div>
      <div className="px-5 mb-4">
        <button onClick={() => setShowAdd(true)} className="w-full flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>
          <Plus size={15} /> Add friend or family
        </button>
      </div>
      {loading && <div className="px-5 flex flex-col gap-2">{[1, 2, 3].map((i) => <SkeletonRow key={i} />)}</div>}
      {!loading && friends.length === 0 && (
        <EmptyState icon={Users} title="No contacts yet" subtitle="Add a friend or family member's mobile number to start chatting." />
      )}
      <div className="px-5 flex flex-col gap-2">
        {friends.map((f) => (
          <div key={f.id} className="w-full flex items-center gap-3 rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <button onClick={() => openChat(f)} className="flex items-center gap-3 flex-1 text-left min-w-0">
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold shrink-0" style={{ background: BORDER, color: GOLD }}>{f.friend_name.charAt(0)}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{f.friend_name}</p>
                <p className="text-[11px]" style={{ color: FAINT }}>{f.friend_phone}</p>
              </div>
              <ChevronRight size={14} color="#5C736D" />
            </button>
            <button onClick={() => removeFriend(f.id)} aria-label="Remove contact"><X size={14} color={FAINT} /></button>
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="fixed inset-0 flex items-end justify-center z-50" style={{ background: "rgba(0,0,0,0.6)" }} onClick={() => setShowAdd(false)}>
          <div className="w-full max-w-md rounded-t-3xl p-5" style={{ background: CARD, border: `1px solid ${BORDER}` }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">Add contact</h2>
              <button onClick={() => setShowAdd(false)}><X size={18} color={MUTE} /></button>
            </div>
            {typeof navigator !== "undefined" && "contacts" in navigator && "ContactsManager" in window && (
              <button
                onClick={async () => {
                  try {
                    const picked = await navigator.contacts.select(["name", "tel"], { multiple: false });
                    if (picked && picked[0]) {
                      if (picked[0].name?.[0]) setAddName(picked[0].name[0]);
                      if (picked[0].tel?.[0]) setAddPhone(picked[0].tel[0]);
                    }
                  } catch (e) { /* user cancelled the picker */ }
                }}
                className="w-full mb-3 flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold"
                style={{ background: "rgba(217,166,83,0.14)", border: `1px solid ${GOLD}`, color: GOLD }}
              >
                <Users size={15} /> Choose from phone contacts
              </button>
            )}
            <div className="flex flex-col gap-3 mb-4">
              <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
                <User size={14} color={GOLD} />
                <input value={addName} onChange={(e) => setAddName(e.target.value)} placeholder="Name" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
              </div>
              <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
                <Phone size={14} color={GOLD} />
                <input value={addPhone} onChange={(e) => setAddPhone(e.target.value)} placeholder="Mobile number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
              </div>
            </div>
            {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
            <button onClick={addFriend} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>Add contact</button>
          </div>
        </div>
      )}

      {showEditMe && (
        <div className="fixed inset-0 flex items-end justify-center z-50" style={{ background: "rgba(0,0,0,0.6)" }} onClick={() => setShowEditMe(false)}>
          <div className="w-full max-w-md rounded-t-3xl p-5" style={{ background: CARD, border: `1px solid ${BORDER}` }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">Your info</h2>
              <button onClick={() => setShowEditMe(false)}><X size={18} color={MUTE} /></button>
            </div>
            <div className="flex flex-col gap-3 mb-4">
              <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
                <User size={14} color={GOLD} />
                <input value={myName} onChange={(e) => setMyName(e.target.value)} placeholder="Your name" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
              </div>
              <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
                <Phone size={14} color={GOLD} />
                <input value={myPhone} onChange={(e) => setMyPhone(e.target.value)} placeholder="Your mobile number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
              </div>
            </div>
            {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
            <button onClick={saveMyIdentity} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>Save</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- SUPPORT CHAT (built-in, replaces WhatsApp as primary contact channel) ---------- */

function CommentsBox(){
 const [list,setList]=useState(()=>JSON.parse(localStorage.getItem("sd_comments")||"[]"));
 const [txt,setTxt]=useState("");
 function send(){ if(!txt.trim())return; const c={t:txt.trim(),r:"Thank you for your comment! SayyaraDrive team will check and reply soon. Shukriya!",d:new Date().toLocaleDateString()}; const n=[c,...list]; setList(n); localStorage.setItem("sd_comments",JSON.stringify(n)); setTxt(""); }
 return <div className="rounded-2xl px-4 py-3" style={{background:CARD,border:`1px solid ${BORDER}`}}><p className="text-sm font-semibold mb-2">💬 Comments</p><div className="flex gap-2"><input value={txt} onChange={e=>setTxt(e.target.value)} placeholder="Write your comment..." className="flex-1 rounded-full px-3 py-2 text-sm" style={{background:BG,color:"#fff",border:`1px solid ${BORDER}`}}/><button onClick={send} className="px-4 rounded-full text-sm font-semibold" style={{background:GOLD,color:BG}}>Post</button></div>{list.map((c,i)=><div key={i} className="mt-3 text-sm"><p>{c.t}</p><p className="text-xs mt-1" style={{color:GOLD}}>SayyaraDrive: {c.r}</p></div>)}</div>;
}


function SaudiNewsScreen({goBack}){ const country=useCountry(); const heading=newsHeading(country);
 const news=[
  {date:"29 Dec 2026",t:"Thunderstorms, hail and dust forecast for Riyadh, Qassim and Eastern Province",u:"ریاض، قصیم اور مشرقی صوبے میں گرج چمک، ژالہ باری اور گرد و غبار کی پیش گوئی",d:"سعودی عرب کے قومی مرکز برائے موسمیات نے منگل 29 دسمبر 2026 کو پیش گوئی کی کہ قصیم، ریاض اور مشرقی صوبے کے بعض حصوں میں گرج چمک کے ساتھ بارش، ژالہ باری اور گرد و غبار اٹھانے والی تیز ہوائیں ممکن ہیں۔ ان علاقوں کے بعض حصوں میں دھند بھی پڑ سکتی ہے۔ ریاض میں زیادہ سے زیادہ درجہ حرارت 25 ڈگری اور کم سے کم 13 ڈگری، دمام میں 24 اور 14 ڈگری، جبکہ جدہ میں 28 اور 22 ڈگری کے ساتھ بارش اور دھند کی پیش گوئی کی گئی۔\n\nSaudi Arabia's National Center for Meteorology forecast on Tuesday 29 December 2026 that thunderstorms with hail and active winds raising dust and sand remained possible over parts of Qassim, Riyadh and the Eastern Province, with fog also possible. Riyadh was forecast at 25°C maximum and 13°C minimum, Dammam 24°C and 14°C, and Jeddah 28°C and 22°C with rain and fog."},
  {date:"29 Dec 2026",t:"Saudi Cabinet authorises signing of GCC-Pakistan free trade agreement",u:"سعودی کابینہ نے خلیجی تعاون کونسل اور پاکستان کے آزاد تجارتی معاہدے پر دستخط کی منظوری دے دی",d:"سعودی کابینہ نے 29 دسمبر 2026 کو ریاض میں خلیجی تعاون کونسل کے ممالک اور پاکستان کے درمیان آزاد تجارتی معاہدے کے مسودے پر دستخط کی منظوری دی۔ کابینہ نے قطر اور منگولیا کے ساتھ توانائی کے شعبے میں تعاون کی یادداشتوں کی بھی منظوری دی، اور سرمایہ مارکیٹ قانون میں ترمیم منظور کی جس کے تحت بروکریج کمپنیوں کے لیے کم از کم سرمایے کی شرط ختم کر دی گئی۔\n\nThe Saudi Cabinet authorised on 29 December 2026 in Riyadh the signing of a draft free trade agreement between the Gulf Cooperation Council states and Pakistan. It also approved energy-cooperation memorandums with Qatar and Mongolia, and an amendment to the Capital Market Law removing the minimum-capital provision for brokerage companies."},
  {date:"29 Dec 2026",t:"Djokovic and Musetti reach Six Kings Slam final in Riyadh",u:"جوکووچ اور موسیٹی ریاض میں سکس کنگز سلیم کے فائنل میں پہنچ گئے",d:"اٹلی کے لورینزو موسیٹی اور سربیا کے نوواک جوکووچ پیر 28 دسمبر 2026 کو اپنے سیمی فائنل جیت کر ریاض میں سکس کنگز سلیم ٹینس ٹورنامنٹ کے فائنل میں پہنچ گئے۔ موسیٹی نے کارلوس الکاراز کو 6-4، 7-5 سے اور جوکووچ نے الیگزینڈر زویریف کو 6-3، 6-4 سے شکست دی۔ فائنل بدھ 30 دسمبر کو ریاض کے وقت کے مطابق رات نو بجے سے پہلے شروع نہیں ہوگا۔\n\nItaly's Lorenzo Musetti and Serbia's Novak Djokovic advanced to the Six Kings Slam final in Riyadh after winning their semi-finals on Monday 28 December 2026. Musetti beat Carlos Alcaraz 6-4, 7-5 and Djokovic beat Alexander Zverev 6-3, 6-4. The final is scheduled no earlier than 9 p.m. Riyadh time on Wednesday 30 December."},
  {date:"28 Dec 2026",t:"Jeddah Season opens Winter Wonderland with 19 rides",u:"جدہ سیزن نے 19 جھولوں کے ساتھ ونٹر ونڈرلینڈ کھول دیا",d:"ونٹر ونڈرلینڈ پیر 28 دسمبر 2026 کو جدہ سیزن کے حصے کے طور پر جدہ کی شاہ عبدالعزیز روڈ پر کھل گیا۔ اس کے دو حصے ہیں جہاں 19 جھولے، آٹھ انٹرایکٹو تجربات، مہارت کے کھیل اور کھانے پینے و خریداری کے 35 سے زیادہ مقامات موجود ہیں۔ یہ ہفتے سے بدھ تک شام پانچ بجے سے آدھی رات تک اور جمعرات و جمعے کو رات ایک بجے تک کھلا رہتا ہے۔\n\nWinter Wonderland opened on King Abdulaziz Road in Jeddah on Monday 28 December 2026 as part of Jeddah Season, with two zones, 19 rides, eight interactive experiences, skill games and more than 35 dining and shopping destinations. It is open 5 p.m. to midnight Saturday to Wednesday, and until 1 a.m. on Thursdays and Fridays."},
  {date:"29 Dec 2026",t:"Riyadh's Red Palace begins new chapter as heritage hotel",u:"ریاض کا ریڈ پیلس تاریخی ہوٹل کے طور پر نئے دور کا آغاز کر رہا ہے",d:"ریاض کا ریڈ پیلس 28 دسمبر 2026 کو بحالی کے بعد پیش کیا گیا۔ اس ہوٹل میں 70 کمرے اور سوئٹس ہوں گے اور یہ یکم جنوری 2027 کو اپنے پہلے مہمانوں کا استقبال کرنے کی تیاری کر رہا ہے، جبکہ بکنگ 17 دسمبر کو کھل چکی تھی۔ یہاں کھانے کے چار مقامات، باغات، صحن اور تاریخی جگہیں موجود ہیں۔\n\nRiyadh's Red Palace was unveiled after restoration on 28 December 2026. The heritage hotel will have 70 rooms and suites and is preparing to welcome its first overnight guests on 1 January 2027, with bookings opened on 17 December. It has four dining destinations, gardens, courtyards and historic spaces."},
  {date:"29 Dec 2026",t:"Dammam hospital receives five stars in Newsweek global rating",u:"دمام کے اسپتال کو نیوز ویک کی عالمی درجہ بندی میں پانچ ستارے مل گئے",d:"دمام کے سیکیورٹی فورسز اسپتال کو نیوز ویک اور اسٹیٹسٹا کی مشترکہ عالمی اسپتال درجہ بندی میں پانچ ستارے ملے ہیں، جو سب سے زیادہ ممکنہ درجہ ہے۔ اس درجہ بندی میں طبی خدمات، بروقت علاج، مریض کے تجربے و حفاظت اور طبی ٹیکنالوجی کو دیکھا جاتا ہے۔\n\nThe Security Forces Hospital in Dammam received five stars, the highest possible score, in the Global Hospital Rating by Newsweek with Statista, which measures healthcare delivery, timeliness, patient experience and safety, and health technologies."},
 ];
 const [open,setOpen]=useState(null);
 if(country!=="SA") return <div style={{color:TEXT}}><Header title={heading} onBack={goBack}/><div className="px-5"><p className="text-sm" style={{color:MUTE}}>No {countryName(country)} news added yet. / ابھی {COUNTRY_URDU[country]} کی خبر شامل نہیں۔</p></div></div>;
 if(open!==null){const n=news[open];return <div style={{color:TEXT}}><Header title={heading} onBack={()=>setOpen(null)}/><div className="px-5"><p className="text-[11px]" style={{color:MUTE}}>{n.date} · SayyaraDrive News</p><h2 className="text-xl font-bold mt-2" style={{color:GOLD}}>{n.t}</h2><p className="text-lg mt-1" style={{color:GOLD}}>{n.u}</p><p className="text-sm mt-4 whitespace-pre-line leading-relaxed">{n.d}</p></div></div>;}
 return <div style={{color:TEXT}}><Header title={heading} onBack={goBack}/><div className="px-5 flex flex-col gap-3">{news.map((n,i)=><button key={i} onClick={()=>setOpen(i)} className="text-left rounded-2xl px-4 py-4" style={{background:CARD,border:`1px solid ${BORDER}`}}><p className="text-[10px]" style={{color:MUTE}}>{n.date}</p><p className="text-base font-bold mt-1" style={{color:GOLD}}>{n.t} / {n.u}</p><p className="text-xs mt-1" style={{color:MUTE}}>Tap to read · پڑھنے کے لیے دبائیں</p></button>)}</div></div>;
}

function SupportChatScreen({ goBack, currentDriver }) {
  const identity = resolveIdentity(currentDriver);
  const me = { phone: identity.id, name: identity.name };
  const threadId = `support:${me.phone}`;
  const [items, setItems] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordError, setRecordError] = useState("");
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const scrollRef = useRef(null);

  const hasLoadedOnceRef = useRef(false);
  async function load() {
    const { data } = await supabase.from("messages").select("*").eq("context", "support").eq("booking_ref", threadId).order("created_at", { ascending: true });
    setItems(data || []);
    const unread = (data || []).filter((m) => m.sender_role === "support" && !m.read);
    if (hasLoadedOnceRef.current && unread.length > 0) playOfferAlertSound();
    hasLoadedOnceRef.current = true;
    if (unread.length > 0) await supabase.from("messages").update({ read: true }).in("id", unread.map((m) => m.id));
  }

  useEffect(() => {
    load();
    const interval = setInterval(() => { if (!document.hidden) load(); }, 4000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [items]);

  async function send() {
    if (!text.trim()) return;
    const body = text.trim();
    setText("");
    setSending(true);
    const { data } = await supabase.from("messages").insert({
      context: "support", reference_title: me.name, booking_ref: threadId,
      sender_role: "user", sender_name: me.name, sender_phone: me.phone, recipient_phone: "support",
      body,
    }).select().single();
    if (data) setItems((prev) => [...prev, data]);
    setSending(false);
  }

  async function startRecording() {
    setRecordError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        await uploadVoice(blob);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
    } catch (e) {
      setRecordError("Couldn't access your microphone. Check browser permissions.");
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current) mediaRecorderRef.current.stop();
    setRecording(false);
  }

  async function uploadVoice(blob) {
    setSending(true);
    try {
      const fileName = `${threadId}-${Date.now()}.webm`;
      const { error: uploadError } = await supabase.storage.from("voice-messages").upload(fileName, blob, { contentType: "audio/webm" });
      if (uploadError) throw uploadError;
      const { data: publicData } = supabase.storage.from("voice-messages").getPublicUrl(fileName);
      const { data } = await supabase.from("messages").insert({
        context: "support", reference_title: me.name, booking_ref: threadId,
        sender_role: "user", sender_name: me.name, sender_phone: me.phone, recipient_phone: "support",
        body: "🎤 Voice message", audio_url: publicData.publicUrl,
      }).select().single();
      if (data) setItems((prev) => [...prev, data]);
    } catch (e) {
      setRecordError("Couldn't send voice message. Please try again.");
    }
    setSending(false);
  }

  async function uploadImage(file) {
    if (!file) return;
    setSending(true);
    try {
      const ext = file.name.split(".").pop();
      const fileName = `${threadId}-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("chat-images").upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data: publicData } = supabase.storage.from("chat-images").getPublicUrl(fileName);
      const { data } = await supabase.from("messages").insert({
        context: "support", reference_title: me.name, booking_ref: threadId,
        sender_role: "user", sender_name: me.name, sender_phone: me.phone, recipient_phone: "support",
        body: "📷 Photo", image_url: publicData.publicUrl,
      }).select().single();
      if (data) setItems((prev) => [...prev, data]);
    } catch (e) {
      setRecordError("Couldn't send image. Please try again.");
    }
    setSending(false);
  }

  return (
    <div style={{ color: TEXT }} className="flex flex-col">
      <Header title="SayyaraDrive Support" onBack={goBack} />
      <p className="px-5 -mt-3 mb-2 text-[11px]" style={{ color: FAINT }}>We usually reply within a few hours</p>
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-2 flex flex-col gap-2" style={{ minHeight: "55vh", maxHeight: "65vh" }}>
        {items.length === 0 && (
          <p className="text-xs text-center mt-6" style={{ color: FAINT }}>Send a message and our team will get back to you here.</p>
        )}
        {items.map((m) => {
          const mine = m.sender_role === "user";
          return (
            <div key={m.id} className={`max-w-[80%] rounded-xl px-3.5 py-2.5 ${mine ? "self-end" : "self-start"}`} style={{ background: mine ? GOLD : CARD, border: mine ? "none" : `1px solid ${BORDER}` }}>
              {m.audio_url ? (
                <audio controls src={m.audio_url} style={{ height: 32, width: 180 }} />
              ) : m.image_url ? (
                <img src={m.image_url} alt="Shared" loading="lazy" className="rounded-lg" style={{ maxWidth: 200, maxHeight: 200 }} />
              ) : (
                <p className="text-xs" style={{ color: mine ? BG : TEXT }}>{m.body}</p>
              )}
              <p className="text-[9px] mt-1" style={{ color: mine ? "rgba(15,33,30,0.6)" : FAINT }}>{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
            </div>
          );
        })}
      </div>
      {recordError && <p className="px-5 text-[11px] mb-1" style={{ color: "#C0755B" }}>{recordError}</p>}
      <div className="flex items-center gap-1.5 px-5 py-4" style={{ borderTop: `1px solid ${BORDER}` }}>
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder={recording ? "Recording…" : "Type a message…"} disabled={recording} className="flex-1 rounded-full px-4 py-2.5 text-sm outline-none min-w-0" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }} />
        <label className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer" style={{ background: "rgba(217,166,83,0.14)" }}>
          <ImageIcon size={14} color={GOLD} />
          <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadImage(e.target.files[0])} disabled={sending} />
        </label>
        <button
          onClick={recording ? stopRecording : startRecording}
          disabled={sending}
          aria-label={recording ? "Stop recording" : "Record voice message"}
          className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
          style={{ background: recording ? "#C0755B" : "rgba(91,143,212,0.16)" }}
        >
          <Mic size={14} color={recording ? "#fff" : GREEN} className={recording ? "animate-pulse" : ""} />
        </button>
        <button onClick={send} disabled={sending || !text.trim() || recording} aria-label="Send message" className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: GOLD }}><Send size={14} color={BG} /></button>
      </div>
    </div>
  );
}

function FriendChatScreen({ goBack, activeFriendChat }) {
  const friend = activeFriendChat;
  const me = { phone: friend?.myPhone, name: friend?.myName };
  const threadId = friend ? `friend:${[me.phone, friend.phone].sort().join("_")}` : null;
  const [items, setItems] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordError, setRecordError] = useState("");
  const [otherTyping, setOtherTyping] = useState(false);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const scrollRef = useRef(null);

  /* ---- Voice call (WebRTC, signaled over Supabase Realtime broadcast) ---- */
  const [callState, setCallState] = useState("idle"); // idle | calling | ringing | connected
  const [callError, setCallError] = useState("");
  const [callSeconds, setCallSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const pcRef = useRef(null);
  const callChannelRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const localStreamRef = useRef(null);
  const callTimerRef = useRef(null);
  const ringTimeoutRef = useRef(null);
  const pendingOfferRef = useRef(null);
  const ringtoneIntervalRef = useRef(null);
  const ICE_SERVERS = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:openrelay.metered.ca:80" },
    { urls: "turn:openrelay.metered.ca:80", username: "openrelayproject", credential: "openrelayproject" },
    { urls: "turn:openrelay.metered.ca:443", username: "openrelayproject", credential: "openrelayproject" },
    { urls: "turn:openrelay.metered.ca:443?transport=tcp", username: "openrelayproject", credential: "openrelayproject" },
  ];

  function getCallChannel() {
    if (!callChannelRef.current && threadId) {
      callChannelRef.current = supabase.channel(`call:${threadId}`, { config: { broadcast: { self: false } } });
      callChannelRef.current
        .on("broadcast", { event: "signal" }, ({ payload }) => handleSignal(payload))
        .subscribe();
    }
    return callChannelRef.current;
  }

  useEffect(() => {
    if (!threadId) return;
    getCallChannel();
    return () => {
      endCall(false);
      if (callChannelRef.current) { supabase.removeChannel(callChannelRef.current); callChannelRef.current = null; }
    };
  }, [threadId]);

  function sendSignal(data) {
    const ch = getCallChannel();
    if (ch) ch.send({ type: "broadcast", event: "signal", payload: { ...data, from: me.phone } });
  }

  function newPeerConnection() {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    pc.onicecandidate = (e) => { if (e.candidate) sendSignal({ kind: "ice", candidate: e.candidate }); };
    pc.ontrack = (e) => { if (remoteAudioRef.current) remoteAudioRef.current.srcObject = e.streams[0]; };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        setCallState("connected");
        setCallError("");
        callTimerRef.current = setInterval(() => setCallSeconds((s) => s + 1), 1000);
      }
      if (["failed", "disconnected", "closed"].includes(pc.connectionState) && callState !== "idle") {
        if (pc.connectionState === "failed") setCallError("Call connection failed — this can happen on some mobile networks.");
      }
    };
    pcRef.current = pc;
    return pc;
  }

  const isCallerRef = useRef(false);

  async function startCall() {
    setCallError("");
    isCallerRef.current = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      const pc = newPeerConnection();
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      sendSignal({ kind: "offer", sdp: offer, callerName: me.name });
      setCallState("calling");
      ringTimeoutRef.current = setTimeout(() => { if (callState !== "connected") { setCallError("No answer."); endCall(true); } }, 30000);
    } catch (e) {
      setCallError("Couldn't access your microphone. Check browser permissions.");
    }
  }

  async function acceptCall() {
    const offerPayload = pendingOfferRef.current;
    if (!offerPayload) return;
    setCallError("");
    isCallerRef.current = false;
    stopRingtone(ringtoneIntervalRef);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      const pc = newPeerConnection();
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      await pc.setRemoteDescription(new RTCSessionDescription(offerPayload.sdp));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      sendSignal({ kind: "answer", sdp: answer });
      setCallState("connected");
    } catch (e) {
      setCallError("Couldn't access your microphone. Check browser permissions.");
      declineCall();
    }
  }

  function declineCall() {
    sendSignal({ kind: "hangup" });
    stopRingtone(ringtoneIntervalRef);
    pendingOfferRef.current = null;
    setCallState("idle");
  }

  function endCall(notify = true) {
    if (notify && callState !== "idle") sendSignal({ kind: "hangup" });
    if (isCallerRef.current && callState !== "idle") {
      supabase.from("call_logs").insert({
        thread_id: threadId, caller_name: me.name, callee_name: friend?.name,
        connected: callState === "connected", duration_seconds: callSeconds,
      }).then(() => {});
    }
    isCallerRef.current = false;
    stopRingtone(ringtoneIntervalRef);
    if (callTimerRef.current) { clearInterval(callTimerRef.current); callTimerRef.current = null; }
    if (ringTimeoutRef.current) { clearTimeout(ringTimeoutRef.current); ringTimeoutRef.current = null; }
    if (pcRef.current) { pcRef.current.close(); pcRef.current = null; }
    if (localStreamRef.current) { localStreamRef.current.getTracks().forEach((t) => t.stop()); localStreamRef.current = null; }
    pendingOfferRef.current = null;
    setCallSeconds(0);
    setMuted(false);
    setCallState("idle");
  }

  function toggleMute() {
    if (!localStreamRef.current) return;
    localStreamRef.current.getAudioTracks().forEach((t) => { t.enabled = muted; });
    setMuted((m) => !m);
  }

  function handleSignal(payload) {
    if (payload.from === me.phone) return;
    if (payload.kind === "offer") {
      if (callState !== "idle") { const ch = getCallChannel(); if (ch) ch.send({ type: "broadcast", event: "signal", payload: { kind: "hangup", from: me.phone } }); return; }
      pendingOfferRef.current = payload;
      setCallState("ringing");
      startRingtone(ringtoneIntervalRef);
    } else if (payload.kind === "answer") {
      if (pcRef.current) pcRef.current.setRemoteDescription(new RTCSessionDescription(payload.sdp));
      if (ringTimeoutRef.current) { clearTimeout(ringTimeoutRef.current); ringTimeoutRef.current = null; }
    } else if (payload.kind === "ice") {
      if (pcRef.current) pcRef.current.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(() => {});
    } else if (payload.kind === "hangup") {
      stopRingtone(ringtoneIntervalRef);
      endCall(false);
    }
  }

  function formatCallTime(s) {
    const m = Math.floor(s / 60), sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  }

  const hasLoadedOnceRef = useRef(false);
  async function load() {
    if (!threadId) return;
    const { data } = await supabase.from("messages").select("*").eq("context", "friend").eq("booking_ref", threadId).order("created_at", { ascending: true });
    setItems(data || []);
    const unread = (data || []).filter((m) => m.sender_phone !== me.phone && !m.read);
    if (hasLoadedOnceRef.current && unread.length > 0) playOfferAlertSound();
    hasLoadedOnceRef.current = true;
    if (unread.length > 0) await supabase.from("messages").update({ read: true }).in("id", unread.map((m) => m.id));
  }

  async function pollTyping() {
    if (!threadId) return;
    const { data } = await supabase.from("chat_typing").select("*").eq("booking_ref", threadId).eq("role", friend.phone).maybeSingle();
    if (data) {
      const secondsAgo = (Date.now() - new Date(data.updated_at).getTime()) / 1000;
      setOtherTyping(secondsAgo < 4);
    } else setOtherTyping(false);
  }

  useEffect(() => {
    if (!threadId) return;
    load();
    const interval = setInterval(() => { if (!document.hidden) { load(); pollTyping(); } }, 3000);
    return () => clearInterval(interval);
  }, [threadId]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [items, otherTyping]);

  function notifyTyping() {
    if (!threadId) return;
    supabase.from("chat_typing").upsert({ booking_ref: threadId, role: me.phone, updated_at: new Date().toISOString() }).then(() => {});
  }

  async function send() {
    if (!text.trim() || !threadId) return;
    const body = text.trim();
    setText("");
    setSending(true);
    const { data } = await supabase.from("messages").insert({
      context: "friend", reference_title: friend.name, booking_ref: threadId,
      sender_role: me.phone, sender_name: me.name, sender_phone: me.phone, recipient_phone: friend.phone,
      body,
    }).select().single();
    if (data) setItems((prev) => [...prev, data]);
    setSending(false);
  }

  async function startRecording() {
    setRecordError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        await uploadVoice(blob);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
    } catch (e) {
      setRecordError("Couldn't access your microphone. Check browser permissions.");
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current) mediaRecorderRef.current.stop();
    setRecording(false);
  }

  async function uploadVoice(blob) {
    setSending(true);
    try {
      const fileName = `${threadId}-${Date.now()}.webm`;
      const { error: uploadError } = await supabase.storage.from("voice-messages").upload(fileName, blob, { contentType: "audio/webm" });
      if (uploadError) throw uploadError;
      const { data: publicData } = supabase.storage.from("voice-messages").getPublicUrl(fileName);
      const { data } = await supabase.from("messages").insert({
        context: "friend", reference_title: friend.name, booking_ref: threadId,
        sender_role: me.phone, sender_name: me.name, sender_phone: me.phone, recipient_phone: friend.phone,
        body: "🎤 Voice message", audio_url: publicData.publicUrl,
      }).select().single();
      if (data) setItems((prev) => [...prev, data]);
    } catch (e) {
      setRecordError("Couldn't send voice message. Please try again.");
    }
    setSending(false);
  }

  async function uploadImage(file) {
    if (!file || !threadId) return;
    setSending(true);
    try {
      const ext = file.name.split(".").pop();
      const fileName = `${threadId}-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("chat-images").upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data: publicData } = supabase.storage.from("chat-images").getPublicUrl(fileName);
      const { data } = await supabase.from("messages").insert({
        context: "friend", reference_title: friend.name, booking_ref: threadId,
        sender_role: me.phone, sender_name: me.name, sender_phone: me.phone, recipient_phone: friend.phone,
        body: "📷 Photo", image_url: publicData.publicUrl,
      }).select().single();
      if (data) setItems((prev) => [...prev, data]);
    } catch (e) {
      setRecordError("Couldn't send image. Please try again.");
    }
    setSending(false);
  }

  function shareLocation() {
    setSending(true);
    detectLocation({
      onSuccess: async ({ lat, lng, label }) => {
        const { data } = await supabase.from("messages").insert({
          context: "friend", reference_title: friend.name, booking_ref: threadId,
          sender_role: me.phone, sender_name: me.name, sender_phone: me.phone, recipient_phone: friend.phone,
          body: `📍 ${label}`, location_lat: lat, location_lng: lng,
        }).select().single();
        if (data) setItems((prev) => [...prev, data]);
        setSending(false);
      },
      onError: () => { setRecordError("Couldn't get your location."); setSending(false); },
    });
  }

  if (!friend) {
    return (
      <div style={{ color: TEXT }}>
        <Header title="Chat" onBack={goBack} />
        <div className="px-5 flex flex-col items-center text-center py-12">
          <MessageCircle size={32} color={FAINT} />
          <p className="text-sm font-semibold mt-3">No chat selected</p>
          <p className="text-xs mt-1" style={{ color: FAINT }}>Go back and pick a contact from Friends & Family.</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ color: TEXT }} className="flex flex-col">
      <audio ref={remoteAudioRef} autoPlay playsInline style={{ display: "none" }} />
      {callState !== "idle" && (
        <div className="fixed inset-0 flex flex-col items-center justify-center z-[60]" style={{ background: BG }}>
          <div className="w-24 h-24 rounded-full flex items-center justify-center mb-6" style={{ background: "rgba(217,166,83,0.14)" }}>
            <PhoneCall size={36} color={GOLD} className={callState !== "connected" ? "animate-pulse" : ""} />
          </div>
          <p className="text-lg font-semibold" style={{ color: TEXT }}>{friend.name}</p>
          <p className="text-sm mt-2" style={{ color: MUTE }}>
            {callState === "calling" && "Calling…"}
            {callState === "ringing" && "Incoming call…"}
            {callState === "connected" && formatCallTime(callSeconds)}
          </p>
          {callError && <p className="text-xs mt-3 text-center px-8" style={{ color: "#C0755B" }}>{callError}</p>}
          <div className="flex items-center gap-6 mt-10">
            {callState === "ringing" ? (
              <>
                <button onClick={declineCall} className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: "#C0755B" }}><PhoneOff size={22} color="#fff" /></button>
                <button onClick={acceptCall} className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: GREEN }}><PhoneCall size={22} color="#fff" /></button>
              </>
            ) : (
              <>
                {callState === "connected" && (
                  <button onClick={toggleMute} className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: muted ? GOLD : BORDER }}>
                    <Mic size={20} color={muted ? BG : TEXT} />
                  </button>
                )}
                <button onClick={() => endCall(true)} className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: "#C0755B" }}><PhoneOff size={22} color="#fff" /></button>
              </>
            )}
          </div>
        </div>
      )}
      <Header title={friend.name} onBack={goBack} right={
        <button onClick={startCall} aria-label="Start voice call" className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: CARD }}>
          <PhoneCall size={16} color={GREEN} />
        </button>
      } />
      <p className="px-5 -mt-3 mb-2 text-[11px]" style={{ color: FAINT }}>{otherTyping ? "typing…" : friend.phone}</p>
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-2 flex flex-col gap-2" style={{ minHeight: "55vh", maxHeight: "65vh" }}>
        {items.length === 0 && (
          <p className="text-xs text-center mt-6" style={{ color: FAINT }}>Send a message to {friend.name} to start chatting.</p>
        )}
        {items.map((m) => {
          const mine = m.sender_phone === me.phone;
          return (
            <div key={m.id} className={`max-w-[80%] rounded-xl px-3.5 py-2.5 ${mine ? "self-end" : "self-start"}`} style={{ background: mine ? GOLD : CARD, border: mine ? "none" : `1px solid ${BORDER}` }}>
              {m.audio_url ? (
                <audio controls src={m.audio_url} style={{ height: 32, width: 180 }} />
              ) : m.image_url ? (
                <img src={m.image_url} alt="Shared" loading="lazy" className="rounded-lg" style={{ maxWidth: 200, maxHeight: 200 }} />
              ) : m.location_lat ? (
                <a href={`https://www.google.com/maps/search/?api=1&query=${m.location_lat},${m.location_lng}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs underline" style={{ color: mine ? BG : GREEN }}>
                  <MapPin size={12} /> {m.body}
                </a>
              ) : (
                <p className="text-xs" style={{ color: mine ? BG : TEXT }}>{m.body}</p>
              )}
              <p className="text-[9px] mt-1" style={{ color: mine ? "rgba(15,33,30,0.6)" : FAINT }}>{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
            </div>
          );
        })}
      </div>
      {recordError && <p className="px-5 text-[11px] mb-1" style={{ color: "#C0755B" }}>{recordError}</p>}
      <div className="flex items-center gap-1.5 px-5 py-4" style={{ borderTop: `1px solid ${BORDER}` }}>
        <input value={text} onChange={(e) => { setText(e.target.value); notifyTyping(); }} onKeyDown={(e) => e.key === "Enter" && send()} placeholder={recording ? "Recording…" : "Type a message…"} disabled={recording} className="flex-1 rounded-full px-4 py-2.5 text-sm outline-none min-w-0" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }} />
        <label className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer" style={{ background: "rgba(217,166,83,0.14)" }}>
          <ImageIcon size={14} color={GOLD} />
          <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadImage(e.target.files[0])} disabled={sending} />
        </label>
        <button onClick={shareLocation} disabled={sending} aria-label="Share location" className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: "rgba(217,166,83,0.14)" }}>
          <MapPin size={14} color={GOLD} />
        </button>
        <button
          onClick={recording ? stopRecording : startRecording}
          disabled={sending}
          aria-label={recording ? "Stop recording" : "Record voice message"}
          className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
          style={{ background: recording ? "#C0755B" : "rgba(91,143,212,0.16)" }}
        >
          <Mic size={14} color={recording ? "#fff" : GREEN} className={recording ? "animate-pulse" : ""} />
        </button>
        <button onClick={send} disabled={sending || !text.trim() || recording} aria-label="Send message" className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: GOLD }}><Send size={14} color={BG} /></button>
      </div>
    </div>
  );
}

/* ---------- REPORT MODAL (reusable) ---------- */
const REPORT_REASONS = ["Scam or fraud", "Fake or misleading", "Inappropriate content", "Already sold / unavailable", "Other"];
function ReportModal({ context, referenceId, referenceTitle, onClose }) {
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    if (!reason) return;
    setSending(true);
    setError("");
    const { error: insertError } = await supabase.from("reports").insert({
      context, reference_id: referenceId ? String(referenceId) : null, reference_title: referenceTitle, reason,
    });
    setSending(false);
    if (insertError) { setError("Couldn't submit your report — please try again."); return; }
    setSent(true);
  }

  return (
    <div className="fixed inset-0 flex items-end justify-center z-50" style={{ background: "rgba(0,0,0,0.6)" }}>
      <div className="w-full max-w-md rounded-t-3xl p-5" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
        {!sent ? (
          <>
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-semibold">Report this listing</h2>
              <button onClick={onClose}><X size={18} color={MUTE} /></button>
            </div>
            <p className="text-xs mb-4" style={{ color: FAINT }}>{referenceTitle}</p>
            <div className="flex flex-col gap-2 mb-4">
              {REPORT_REASONS.map((r) => (
                <button key={r} onClick={() => setReason(r)} className="text-left rounded-xl px-4 py-3 text-sm" style={{ background: reason === r ? BORDER : BG, border: reason === r ? `1px solid ${"#C0755B"}` : `1px solid ${BORDER}`, color: TEXT }}>{r}</button>
              ))}
            </div>
            {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
            <button onClick={submit} disabled={!reason || sending} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: reason ? "#C0755B" : BORDER, color: reason ? "#fff" : "#5C736D" }}>
              {sending ? "Submitting…" : "Submit report"}
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center text-center py-4">
            <CheckCircle2 size={40} color={GREEN} /><h2 className="mt-3 text-base font-semibold">Report submitted</h2>
            <p className="text-xs mt-1" style={{ color: MUTE }}>Our team will review this shortly.</p>
            <button onClick={onClose} className="w-full mt-4 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Done</button>
          </div>
        )}
      </div>
    </div>
  );
}

function ContactModal({ context, referenceTitle, recipientPhone, whatsappNumber, whatsappMessage, onClose }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [validationError, setValidationError] = useState("");
  const can = name.trim() && phone.trim() && body.trim();

  async function send() {
    const phoneDigits = phone.replace(/[\s-]/g, "");
    if (!/^(05\d{8}|9665\d{8}|\+9665\d{8})$/.test(phoneDigits)) {
      setValidationError("Please enter a valid Saudi mobile number (e.g. 05XXXXXXXX).");
      return;
    }
    setValidationError("");
    setSending(true);
    try {
      await supabase.from("messages").insert({
        context,
        reference_title: referenceTitle,
        sender_name: name,
        sender_phone: phone,
        recipient_phone: recipientPhone || null,
        body,
      });
      await supabase.from("notifications").insert({
        recipient_type: "admin",
        title: "New message received",
        body: `${name} sent a message about "${referenceTitle}"`,
      });
      setSent(true);
    } catch (e) { /* still show sent state so user isn't blocked */ setSent(true); }
    setSending(false);
  }

  return (
    <div className="fixed inset-0 flex items-end justify-center z-50" style={{ background: "rgba(0,0,0,0.6)" }}>
      <div className="w-full max-w-md rounded-t-3xl p-5" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
        {!sent ? (
          <>
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-semibold">Send a message</h2>
              <button onClick={onClose}><X size={18} color={MUTE} /></button>
            </div>
            {referenceTitle && <p className="text-xs mb-4" style={{ color: FAINT }}>About: <span style={{ color: GOLD }}>{referenceTitle}</span></p>}
            <div className="flex flex-col gap-3">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="rounded-xl px-4 py-3 text-sm outline-none" style={{ background: BG, border: `1px solid ${BORDER}`, color: TEXT }} />
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Your phone" className="rounded-xl px-4 py-3 text-sm outline-none" style={{ background: BG, border: `1px solid ${BORDER}`, color: TEXT }} />
              <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write your message…" rows={3} className="rounded-xl px-4 py-3 text-sm outline-none resize-none" style={{ background: BG, border: `1px solid ${BORDER}`, color: TEXT }} />
              {validationError && <p className="text-[12px]" style={{ color: "#C0755B" }}>{validationError}</p>}
              <button onClick={send} disabled={!can || sending} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: can ? GOLD : BORDER, color: can ? BG : "#5C736D" }}>
                {sending ? "Sending…" : "Send message"}
              </button>
              {whatsappNumber && (
                <a
                  href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage || "Hi, I have a question.")}`}
                  target="_blank" rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-1.5 rounded-full py-3 text-xs font-semibold"
                  style={{ background: "rgba(91,143,212,0.16)", color: GREEN }}
                >
                  <MessageCircle size={13} /> Or continue on WhatsApp
                </a>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center text-center py-4">
            <CheckCircle2 size={40} color={GREEN} /><h2 className="mt-3 text-base font-semibold">Message sent</h2>
            <p className="text-xs mt-1" style={{ color: MUTE }}>They'll get back to you soon.</p>
            <button onClick={onClose} className="w-full mt-4 rounded-full py-3 text-sm font-semibold" style={{ background: BORDER, color: TEXT }}>Done</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- push notifications ---------- */
const VAPID_PUBLIC_KEY = "BIF6pt0TZ39nUQfCCOfyXIqqlj5vQJ6TZ3nziSBlCE5KgL16zjnaluHgcLlGs_sFfHw2TU-hL5dXJGQNqqK623Q";

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

/* ---------- DRIVER MESSAGES ---------- */
function DriverMessages({ goBack, currentDriver }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const phone = currentDriver?.profile?.mobile_number;

  useEffect(() => {
    async function load() {
      if (!phone) { setLoading(false); return; }
      const { data } = await supabase.from("messages").select("*").eq("recipient_phone", phone).order("created_at", { ascending: false });
      setItems(data || []);
      setLoading(false);
    }
    load();
  }, [phone]);

  return (
    <div style={{ color: TEXT }}>
      <Header title="Messages" onBack={goBack} />
      <div className="px-5">
        {!phone && <p className="text-sm text-center mt-6" style={{ color: FAINT }}>Log in to see your messages.</p>}
        {loading && phone && <p className="text-sm text-center mt-6" style={{ color: MUTE }}>Loading…</p>}
        {!loading && phone && items.length === 0 && (
          <div className="flex flex-col items-center text-center py-12">
            <MessageCircle size={32} color={FAINT} />
            <p className="text-sm font-semibold mt-3">No messages yet</p>
          </div>
        )}
        <div className="flex flex-col gap-2">
          {items.map((m) => (
            <div key={m.id} className="rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">{m.sender_name}</p>
                <p className="text-[10px]" style={{ color: FAINT }}>{new Date(m.created_at).toLocaleDateString()}</p>
              </div>
              {m.reference_title && <p className="text-[11px] mt-0.5" style={{ color: GOLD }}>About: {m.reference_title}</p>}
              <p className="text-xs mt-1.5" style={{ color: MUTE }}>{m.body}</p>
              <p className="text-[10px] mt-1.5 flex items-center gap-1" style={{ color: FAINT }}><Phone size={9} /> {m.sender_phone}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- PUSH NOTIFICATION SETTINGS ---------- */
/* ---------- RESET PASSWORD (reached via email link) ---------- */
/* ---------- COMPANY AUTH (login / signup) ---------- */
function CompanyAuthScreen({ goBack, navigate, onLoggedIn }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [crNumber, setCrNumber] = useState("");
  const [contactName, setContactName] = useState("");
  const [mobile, setMobile] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  function validate() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Please enter a valid email address.";
    if (password.length < 6) return "Password must be at least 6 characters.";
    if (mode === "signup") {
      if (!companyName.trim()) return "Please enter your company name.";
      if (!crNumber.trim()) return "Please enter your Commercial Registration number.";
      if (!contactName.trim()) return "Please enter a contact person's name.";
      if (!mobile.trim()) return "Please enter your mobile number.";
    }
    return null;
  }

  async function handleSignup() {
    setError(""); setLoading(true);
    const v = validate();
    if (v) { setError(v); setLoading(false); return; }
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(), password,
        options: { data: { role: "company", name: companyName, cr_number: crNumber, contact_name: contactName, mobile_number: mobile } },
      });
      if (signUpError) throw signUpError;
      const authUserId = data.user?.id;
      let profile = null;
      for (let attempt = 0; attempt < 4 && !profile; attempt++) {
        if (attempt > 0) await new Promise((r) => setTimeout(r, 400));
        const { data: found } = await supabase.from("companies").select("*").eq("auth_user_id", authUserId).maybeSingle();
        if (found) profile = found;
      }
      if (!profile) throw new Error("Account created, but your profile couldn't be set up — this usually means the mobile number, CR number, or email is already in use on another company account. Try logging in instead.");
      if (onLoggedIn) onLoggedIn({ email, profile });
      setSuccess(true);
    } catch (e) {
      setError(e.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin() {
    setError(""); setLoading(true);
    const v = validate();
    if (v) { setError(v); setLoading(false); return; }
    try {
      const { error: loginError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (loginError) throw loginError;
      const { data: profile } = await supabase.from("companies").select("*").eq("email", email.trim().toLowerCase()).maybeSingle();
      if (onLoggedIn) onLoggedIn({ email, profile });
      setSuccess(true);
    } catch (e) {
      setError(e.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="px-5 mt-8 flex flex-col items-center text-center" style={{ color: TEXT }}>
        <CheckCircle2 size={44} color={GREEN} />
        <h2 className="mt-4 text-lg font-semibold">{mode === "signup" ? "Company account created" : "Logged in"}</h2>
        <p className="mt-1 text-sm" style={{ color: MUTE }}>{mode === "signup" ? "Our team will review your Commercial Registration before you're fully verified." : "Welcome back!"}</p>
        <button onClick={() => navigate("company_dashboard")} className="w-full mt-6 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>Continue</button>
      </div>
    );
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="Company account" onBack={goBack} />
      <div className="px-5">
        <div className="flex rounded-full p-1 mb-5" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <button onClick={() => setMode("login")} className="flex-1 rounded-full py-2 text-xs font-semibold" style={{ background: mode === "login" ? GOLD : "transparent", color: mode === "login" ? BG : MUTE }}>Log in</button>
          <button onClick={() => setMode("signup")} className="flex-1 rounded-full py-2 text-xs font-semibold" style={{ background: mode === "signup" ? GOLD : "transparent", color: mode === "signup" ? BG : MUTE }}>Register company</button>
        </div>

        <div className="flex flex-col gap-3 mb-4">
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <Mail size={14} color={GOLD} />
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Company email" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <Key size={14} color={GOLD} />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
        </div>

        {mode === "signup" && (
          <div className="flex flex-col gap-3 mb-4">
            <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <Briefcase size={14} color={GOLD} />
              <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Company name" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
            </div>
            <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <User size={14} color={GOLD} />
              <input value={crNumber} onChange={(e) => setCrNumber(e.target.value)} placeholder="Commercial Registration number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
            </div>
            <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <User size={14} color={GOLD} />
              <input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Contact person name" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
            </div>
            <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <Phone size={14} color={GOLD} />
              <input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="Mobile number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
            </div>
          </div>
        )}

        {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}

        <button
          onClick={mode === "signup" ? handleSignup : handleLogin}
          disabled={loading || !email || !password}
          className="w-full rounded-full py-3 text-sm font-semibold"
          style={{ background: (loading || !email || !password) ? BORDER : GOLD, color: (loading || !email || !password) ? "#5C736D" : BG }}
        >
          {loading ? "Please wait…" : mode === "signup" ? "Register company" : "Log in"}
        </button>
      </div>
    </div>
  );
}

function ResetPassword({ navigate }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const can = password.length >= 6 && password === confirm;

  async function submit() {
    if (!can) return;
    setLoading(true); setError("");
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setDone(true);
    } catch (e) {
      setError(e.message || "Couldn't update your password. Try requesting a new reset link.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="px-5 pt-20 flex flex-col items-center text-center" style={{ color: TEXT }}>
        <CheckCircle2 size={44} color={GREEN} />
        <h2 className="mt-4 text-lg font-semibold">Password updated</h2>
        <p className="mt-1 text-sm" style={{ color: MUTE }}>You can now log in with your new password.</p>
        <button onClick={() => navigate("welcome")} className="w-full mt-6 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>Continue</button>
      </div>
    );
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="Set a new password" />
      <div className="px-5">
        <p className="text-sm mb-4" style={{ color: MUTE }}>Choose a new password for your account.</p>
        <div className="flex flex-col gap-3 mb-4">
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <Key size={14} color={GOLD} />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <Key size={14} color={GOLD} />
            <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm new password" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
        </div>
        {password && password.length < 6 && <p className="text-[12px] mb-2" style={{ color: "#C0755B" }}>Password must be at least 6 characters.</p>}
        {confirm && password !== confirm && <p className="text-[12px] mb-2" style={{ color: "#C0755B" }}>Passwords don't match.</p>}
        {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
        <button onClick={submit} disabled={!can || loading} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: can ? GOLD : BORDER, color: can ? BG : "#5C736D" }}>
          {loading ? "Updating…" : "Update password"}
        </button>
      </div>
    </div>
  );
}

/* ---------- DRIVER DOCUMENTS ---------- */
const DOC_TYPES = [
  { key: "vehicle_photo_path", label: "Vehicle photo", icon: Car },
  { key: "license_path", label: "Driving license", icon: User },
  { key: "insurance_path", label: "Vehicle insurance", icon: Shield },
  { key: "id_photo_path", label: "Iqama / National ID", icon: User },
];

/* ---------- COMPANY DASHBOARD ---------- */
function CompanyDashboard({ goBack, navigate, currentCompany, onLogout }) {
  const profile = currentCompany?.profile;
  const [fleet, setFleet] = useState([]);
  const [uploading, setUploading] = useState(null);
  const [uploadError, setUploadError] = useState("");
  const [localProfile, setLocalProfile] = useState(profile);
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [vModel, setVModel] = useState(""); const [vPlate, setVPlate] = useState(""); const [vDriver, setVDriver] = useState("");
  const [vCategory, setVCategory] = useState("Sedan");
  const [vPhotoFiles, setVPhotoFiles] = useState([]); // { file, previewUrl }
  const vPhotoInputRef = useRef(null);
  const [addingVehicle, setAddingVehicle] = useState(false);
  const [vehicleError, setVehicleError] = useState("");

  function handleVPhotosSelected(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setVPhotoFiles((prev) => [...prev, ...files.map((file) => ({ file, previewUrl: URL.createObjectURL(file) }))]);
    e.target.value = "";
  }
  function removeVPhoto(idx) {
    setVPhotoFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  async function loadFleet() {
    if (!profile?.id) return;
    const { data } = await supabase.from("fleet_vehicles").select("*").eq("company_id", profile.id).order("created_at", { ascending: false });
    setFleet(data || []);
  }
  useEffect(() => { loadFleet(); }, [profile?.id]);

  async function addVehicle() {
    if (!vModel.trim() || !vPlate.trim()) { setVehicleError("Enter at least a model and plate number."); return; }
    setAddingVehicle(true);
    setVehicleError("");
    const photoUrls = [];
    for (const p of vPhotoFiles) {
      const ext = p.file.name.split(".").pop() || "jpg";
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage.from("vehicle-photos").upload(fileName, p.file);
      if (upErr) continue;
      const { data: pub } = supabase.storage.from("vehicle-photos").getPublicUrl(fileName);
      photoUrls.push(pub.publicUrl);
    }
    const { error } = await supabase.from("fleet_vehicles").insert({
      company_id: profile.id, model: vModel.trim(), plate_number: vPlate.trim(),
      driver_name: vDriver.trim() || null, category: vCategory, photo_urls: photoUrls, status: "idle",
    });
    if (error) { setVehicleError("Couldn't add vehicle. Please try again."); setAddingVehicle(false); return; }
    setVModel(""); setVPlate(""); setVDriver(""); setVCategory("Sedan"); setVPhotoFiles([]); setShowAddVehicle(false);
    setAddingVehicle(false);
    loadFleet();
  }

  async function removeVehicle(id) {
    await supabase.from("fleet_vehicles").delete().eq("id", id);
    loadFleet();
  }

  function cycleVehicleStatus(v) {
    const order = ["idle", "active", "maintenance"];
    const next = order[(order.indexOf(v.status) + 1) % order.length];
    supabase.from("fleet_vehicles").update({ status: next }).eq("id", v.id).then(() => loadFleet());
  }

  const [routes, setRoutes] = useState([]);
  const [showAddRoute, setShowAddRoute] = useState(false);
  const [routeFrom, setRouteFrom] = useState(""); const [routeTo, setRouteTo] = useState("");
  const [routeDeparture, setRouteDeparture] = useState(""); const [routeReturn, setRouteReturn] = useState("");
  const [addingRoute, setAddingRoute] = useState(false);

  async function loadRoutes() {
    if (!profile?.id) return;
    const { data } = await supabase.from("fleet_routes").select("*").eq("company_id", profile.id).order("created_at", { ascending: false });
    setRoutes(data || []);
  }
  useEffect(() => { loadRoutes(); }, [profile?.id]);

  async function addRoute() {
    if (!routeFrom.trim() || !routeTo.trim()) return;
    setAddingRoute(true);
    await supabase.from("fleet_routes").insert({
      company_id: profile.id, route_name: `${routeFrom.trim()} → ${routeTo.trim()}`,
      from_city: routeFrom.trim(), to_city: routeTo.trim(),
      departure_time: routeDeparture || null, return_time: routeReturn || null, status: "active",
    });
    setRouteFrom(""); setRouteTo(""); setRouteDeparture(""); setRouteReturn(""); setShowAddRoute(false); setAddingRoute(false);
    loadRoutes();
  }

  async function removeRoute(id) {
    await supabase.from("fleet_routes").delete().eq("id", id);
    loadRoutes();
  }

  async function uploadLogo(file) {
    if (!file || !profile?.auth_user_id) return;
    setUploading("logo"); setUploadError("");
    try {
      const ext = file.name.split(".").pop();
      const path = `${profile.auth_user_id}/logo.${ext}`;
      const { error: upErr } = await supabase.storage.from("company-logos").upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from("company-logos").getPublicUrl(path);
      const { error: updateErr } = await supabase.from("companies").update({ logo_url: pub.publicUrl }).eq("id", profile.id);
      if (updateErr) throw updateErr;
      setLocalProfile((p) => ({ ...p, logo_url: pub.publicUrl }));
    } catch (e) { setUploadError("Couldn't upload logo. Please try again."); }
    setUploading(null);
  }

  async function uploadCR(file) {
    if (!file || !profile?.auth_user_id) return;
    setUploading("cr"); setUploadError("");
    try {
      const ext = file.name.split(".").pop();
      const path = `${profile.auth_user_id}/cr-document.${ext}`;
      const { error: upErr } = await supabase.storage.from("company-documents").upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { error: updateErr } = await supabase.from("companies").update({ cr_document_path: path }).eq("id", profile.id);
      if (updateErr) throw updateErr;
      setLocalProfile((p) => ({ ...p, cr_document_path: path }));
    } catch (e) { setUploadError("Couldn't upload document. Please try again."); }
    setUploading(null);
  }

  async function uploadGalleryPhoto(file) {
    if (!file || !profile?.auth_user_id) return;
    setUploading("gallery"); setUploadError("");
    try {
      const ext = file.name.split(".").pop();
      const path = `${profile.auth_user_id}/gallery-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("company-photos").upload(path, file);
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from("company-photos").getPublicUrl(path);
      const nextPhotos = [...(localProfile?.photo_urls || []), pub.publicUrl];
      await supabase.from("companies").update({ photo_urls: nextPhotos }).eq("id", profile.id);
      setLocalProfile((p) => ({ ...p, photo_urls: nextPhotos }));
    } catch (e) { setUploadError("Couldn't upload photo. Please try again."); }
    setUploading(null);
  }

  async function removeGalleryPhoto(url) {
    const nextPhotos = (localProfile?.photo_urls || []).filter((p) => p !== url);
    await supabase.from("companies").update({ photo_urls: nextPhotos }).eq("id", profile.id);
    setLocalProfile((p) => ({ ...p, photo_urls: nextPhotos }));
  }

  if (!profile) {
    return (
      <div style={{ color: TEXT }}>
        <Header title="Company dashboard" onBack={goBack} />
        <EmptyState icon={Briefcase} title="No company account loaded" subtitle="Log in to see your company dashboard." action={
          <button onClick={() => navigate("company_login")} className="mt-4 px-5 py-2 rounded-full text-xs font-semibold" style={{ background: GOLD, color: BG }}>Company login</button>
        } />
      </div>
    );
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="Company dashboard" onBack={goBack} right={
        <button onClick={onLogout} aria-label="Log out" className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: CARD }}><LogOut size={15} color="#C0755B" /></button>
      } />
      <div className="px-5 flex flex-col items-center text-center mb-5">
        <label className="relative cursor-pointer">
          <div className="w-20 h-20 rounded-full flex items-center justify-center overflow-hidden" style={{ background: BORDER }}>
            {localProfile?.logo_url ? <img loading="lazy" decoding="async" src={localProfile.logo_url} alt="Logo" className="w-full h-full object-cover" /> : <Briefcase size={26} color={GOLD} />}
          </div>
          <div className="absolute bottom-0 right-0 w-7 h-7 rounded-full flex items-center justify-center" style={{ background: GOLD }}>
            {uploading === "logo" ? <span className="text-[8px]" style={{ color: BG }}>…</span> : <ImageIcon size={12} color={BG} />}
          </div>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadLogo(e.target.files[0])} disabled={!!uploading} />
        </label>
        <div className="flex items-center gap-1.5 mt-3">
          <h2 className="text-base font-semibold">{localProfile?.name}</h2>
          {localProfile?.verified && <CheckCircle2 size={15} color={GREEN} />}
        </div>
        <p className="text-[11px] mt-1" style={{ color: localProfile?.verified ? GREEN : GOLD }}>{localProfile?.verified ? "Verified company" : "Verification pending"}</p>
        {uploadError && <p className="text-[11px] mt-2" style={{ color: "#C0755B" }}>{uploadError}</p>}
      </div>

      <div className="px-5 mb-5">
        <p className="text-xs font-semibold mb-2" style={{ color: MUTE }}>Company photos</p>
        <div className="grid grid-cols-3 gap-2">
          {(localProfile?.photo_urls || []).map((url) => (
            <div key={url} className="relative rounded-xl overflow-hidden" style={{ height: 80, background: CARD, border: `1px solid ${BORDER}` }}>
              <img loading="lazy" decoding="async" src={url} alt="Company" className="w-full h-full object-cover" />
              <button onClick={() => removeGalleryPhoto(url)} className="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center" style={{ background: "rgba(0,0,0,0.6)" }}>
                <X size={10} color="#fff" />
              </button>
            </div>
          ))}
          <label className="flex flex-col items-center justify-center rounded-xl cursor-pointer" style={{ height: 80, background: CARD, border: `1px dashed ${BORDER}` }}>
            {uploading === "gallery" ? <span className="text-[10px]" style={{ color: MUTE }}>…</span> : <><Plus size={16} color={GOLD} /><span className="text-[9px] mt-1" style={{ color: FAINT }}>Add photo</span></>}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadGalleryPhoto(e.target.files[0])} disabled={!!uploading} />
          </label>
        </div>
      </div>

      <div className="px-5 mb-5">
        <div className="rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <div className="flex items-center justify-between py-1.5"><span className="text-xs" style={{ color: FAINT }}>CR Number</span><span className="text-xs font-semibold">{localProfile?.cr_number || "—"}</span></div>
          <div className="flex items-center justify-between py-1.5"><span className="text-xs" style={{ color: FAINT }}>Contact</span><span className="text-xs font-semibold">{localProfile?.contact_name || "—"}</span></div>
          <div className="flex items-center justify-between py-1.5"><span className="text-xs" style={{ color: FAINT }}>Mobile</span><span className="text-xs font-semibold">{localProfile?.mobile_number || "—"}</span></div>
        </div>
      </div>

      <div className="px-5 mb-5">
        <label className="w-full flex items-center justify-between rounded-2xl px-4 py-3 cursor-pointer" style={{ background: CARD, border: `1px solid ${localProfile?.cr_document_path ? "rgba(91,143,212,0.4)" : GOLD}` }}>
          <span className="flex items-center gap-2 text-sm font-semibold">
            <Package size={15} color={localProfile?.cr_document_path ? GREEN : GOLD} />
            {uploading === "cr" ? "Uploading…" : localProfile?.cr_document_path ? "CR document uploaded — tap to replace" : "Upload CR document"}
          </span>
          {localProfile?.cr_document_path ? <CheckCircle2 size={15} color={GREEN} /> : <ChevronRight size={14} color={GOLD} />}
          <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => uploadCR(e.target.files[0])} disabled={!!uploading} />
        </label>
      </div>

      <div className="px-5 mb-3 grid grid-cols-3 gap-2">
        <div className="rounded-2xl px-3 py-3 text-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <p className="text-base font-bold">{fleet.length}</p>
          <p className="text-[9px] mt-0.5" style={{ color: FAINT }}>Total vehicles</p>
        </div>
        <div className="rounded-2xl px-3 py-3 text-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <p className="text-base font-bold" style={{ color: GREEN }}>{fleet.filter((v) => v.status === "active").length}</p>
          <p className="text-[9px] mt-0.5" style={{ color: FAINT }}>Active</p>
        </div>
        <div className="rounded-2xl px-3 py-3 text-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <p className="text-base font-bold" style={{ color: GOLD }}>{fleet.filter((v) => v.status === "maintenance").length}</p>
          <p className="text-[9px] mt-0.5" style={{ color: FAINT }}>Maintenance</p>
        </div>
      </div>
      <div className="px-5 mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold">Your fleet</p>
        <button onClick={() => setShowAddVehicle(true)} className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-full" style={{ background: GOLD, color: BG }}>
          <Plus size={13} /> Add vehicle
        </button>
      </div>
      {fleet.length === 0 ? (
        <EmptyState icon={Car} title="No vehicles yet" subtitle="Tap 'Add vehicle' to register your first car." />
      ) : (
        <div className="px-5 grid grid-cols-1 lg:grid-cols-2 gap-2">
          {fleet.map((v) => (
            <div key={v.id} className="rounded-xl px-4 py-3 flex items-center justify-between" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <button onClick={() => cycleVehicleStatus(v)} className="text-left flex-1">
                <p className="text-sm font-semibold">{v.model || "Vehicle"} {v.category ? `· ${v.category}` : ""}</p>
                <p className="text-[11px] mt-0.5" style={{ color: FAINT }}>{v.plate_number} · {v.driver_name || "Unassigned"}{v.photo_urls?.length ? ` · ${v.photo_urls.length} photo${v.photo_urls.length > 1 ? "s" : ""}` : ""}</p>
                <span
                  className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[9px] font-semibold"
                  style={{
                    background: v.status === "active" ? "rgba(91,143,212,0.14)" : v.status === "maintenance" ? "rgba(192,117,91,0.14)" : "rgba(255,255,255,0.06)",
                    color: v.status === "active" ? GREEN : v.status === "maintenance" ? "#C0755B" : FAINT,
                  }}
                >
                  {v.status === "active" ? "Active" : v.status === "maintenance" ? "Maintenance" : "Idle"} · tap to change
                </span>
              </button>
              <button onClick={() => removeVehicle(v.id)} aria-label="Remove vehicle"><X size={14} color={FAINT} /></button>
            </div>
          ))}
        </div>
      )}
      <div className="px-5 mt-5 mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold">Fleet routes</p>
        <button onClick={() => setShowAddRoute(true)} className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-full" style={{ background: GOLD, color: BG }}>
          <Plus size={13} /> Add route
        </button>
      </div>
      {routes.length === 0 ? (
        <EmptyState icon={MapPin} title="No routes yet" subtitle="Add scheduled intercity routes your fleet operates." />
      ) : (
        <div className="px-5 grid grid-cols-1 lg:grid-cols-2 gap-2">
          {routes.map((r) => (
            <div key={r.id} className="rounded-xl px-4 py-3 flex items-center justify-between" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <div>
                <p className="text-sm font-semibold">{r.route_name}</p>
                {(r.departure_time || r.return_time) && (
                  <p className="text-[11px] mt-0.5" style={{ color: FAINT }}>
                    {r.departure_time ? `Departs ${r.departure_time}` : ""}{r.departure_time && r.return_time ? " · " : ""}{r.return_time ? `Returns ${r.return_time}` : ""}
                  </p>
                )}
              </div>
              <button onClick={() => removeRoute(r.id)} aria-label="Remove route"><X size={14} color={FAINT} /></button>
            </div>
          ))}
        </div>
      )}
      <div className="h-8" />
      {showAddRoute && (
        <div className="fixed inset-0 flex items-end justify-center z-50" style={{ background: "rgba(0,0,0,0.6)" }} onClick={() => setShowAddRoute(false)}>
          <div className="w-full max-w-md rounded-t-3xl p-5" style={{ background: CARD, border: `1px solid ${BORDER}` }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">Add route</h2>
              <button onClick={() => setShowAddRoute(false)}><X size={18} color={MUTE} /></button>
            </div>
            <div className="flex flex-col gap-3 mb-4">
              <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
                <MapPin size={14} color={GOLD} />
                <input value={routeFrom} onChange={(e) => setRouteFrom(e.target.value)} placeholder="From city" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
              </div>
              <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
                <MapPin size={14} color={GOLD} />
                <input value={routeTo} onChange={(e) => setRouteTo(e.target.value)} placeholder="To city" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
              </div>
              <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
                <Clock size={14} color={GREEN} />
                <input type="time" value={routeDeparture} onChange={(e) => setRouteDeparture(e.target.value)} placeholder="Departure time" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
              </div>
              <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
                <Clock size={14} color={GOLD} />
                <input type="time" value={routeReturn} onChange={(e) => setRouteReturn(e.target.value)} placeholder="Return time" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
              </div>
            </div>
            <button onClick={addRoute} disabled={addingRoute} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>{addingRoute ? "Adding…" : "Add route"}</button>
          </div>
        </div>
      )}
      {showAddVehicle && (
        <div className="fixed inset-0 flex items-end justify-center z-50" style={{ background: "rgba(0,0,0,0.6)" }} onClick={() => setShowAddVehicle(false)}>
          <div className="w-full max-w-md rounded-t-3xl p-5" style={{ background: CARD, border: `1px solid ${BORDER}` }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">Add vehicle</h2>
              <button onClick={() => setShowAddVehicle(false)}><X size={18} color={MUTE} /></button>
            </div>
            <div className="flex flex-col gap-3 mb-4">
              <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
                <Car size={14} color={GOLD} />
                <input value={vModel} onChange={(e) => setVModel(e.target.value)} placeholder="Model (e.g. Toyota Camry 2024)" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
              </div>
              <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
                <Package size={14} color={GOLD} />
                <input value={vPlate} onChange={(e) => setVPlate(e.target.value)} placeholder="Plate number" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
              </div>
              <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: BG, border: `1px solid ${BORDER}` }}>
                <User size={14} color={GOLD} />
                <input value={vDriver} onChange={(e) => setVDriver(e.target.value)} placeholder="Assigned driver (optional)" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
              </div>
              <div className="rounded-xl px-4 py-2" style={{ background: BG, border: `1px solid ${BORDER}` }}>
                <select value={vCategory} onChange={(e) => setVCategory(e.target.value)} className="bg-transparent outline-none text-sm w-full py-2.5" style={{ color: TEXT }}>
                  {["Sedan", "SUV", "Van", "Minivan", "Pickup", "Bus", "Luxury", "Economy"].map((cat) => (
                    <option key={cat} value={cat} style={{ background: CARD }}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>
            <p className="text-xs font-semibold mb-2" style={{ color: GREEN }}>VEHICLE PHOTOS ({vPhotoFiles.length})</p>
            <p className="text-[10px] mb-2.5" style={{ color: FAINT }}>Add as many as you like — no limit.</p>
            <div className="grid grid-cols-4 gap-2 mb-4">
              {vPhotoFiles.map((p, i) => (
                <div key={i} className="relative aspect-square rounded-lg overflow-hidden" style={{ border: `1px solid ${BORDER}` }}>
                  <img loading="lazy" decoding="async" src={p.previewUrl} alt="" className="w-full h-full object-cover" />
                  <button onClick={() => removeVPhoto(i)} className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full flex items-center justify-center" style={{ background: "rgba(7,14,31,0.75)" }}>
                    <X size={9} color="#fff" />
                  </button>
                </div>
              ))}
              <button onClick={() => vPhotoInputRef.current?.click()} className="aspect-square rounded-lg flex flex-col items-center justify-center" style={{ background: BG, border: `1px dashed ${BORDER}` }}>
                <Plus size={14} color={FAINT} />
              </button>
            </div>
            <input ref={vPhotoInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleVPhotosSelected} />
            {vehicleError && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{vehicleError}</p>}
            <button onClick={addVehicle} disabled={addingVehicle} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>{addingVehicle ? "Adding…" : "Add vehicle"}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function DriverDocuments({ goBack, currentDriver }) {
  const [docs, setDocs] = useState(currentDriver?.profile || {});
  const [uploading, setUploading] = useState(null);
  const [error, setError] = useState("");
  const authUserId = currentDriver?.profile?.auth_user_id;

  async function handleUpload(docKey, file) {
    if (!file || !authUserId) return;
    setUploading(docKey);
    setError("");
    try {
      const ext = file.name.split(".").pop();
      const path = `${authUserId}/${docKey}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("driver-documents").upload(path, file, { upsert: true });
      if (uploadError) throw uploadError;
      await supabase.from("drivers").update({ [docKey]: path }).eq("auth_user_id", authUserId);
      setDocs((d) => ({ ...d, [docKey]: path }));
    } catch (e) {
      setError("Couldn't upload that file. Please try again.");
    } finally {
      setUploading(null);
    }
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="Documents" onBack={goBack} />
      <div className="px-5">
        <p className="text-xs mb-4" style={{ color: MUTE }}>Upload clear photos of these documents so our team can verify your account. Your files are private and only visible to you and SayyaraDrive admin.</p>
        {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
        <div className="flex flex-col gap-2">
          {DOC_TYPES.map((d) => {
            const Icon = d.icon;
            const has = !!docs[d.key];
            return (
              <label key={d.key} className="flex items-center gap-3 rounded-xl px-4 py-3 cursor-pointer" style={{ background: CARD, border: `1px solid ${has ? "rgba(91,143,212,0.4)" : BORDER}` }}>
                <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ background: has ? "rgba(91,143,212,0.14)" : "rgba(217,166,83,0.12)" }}>
                  <Icon size={17} color={has ? GREEN : GOLD} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold">{d.label}</p>
                  <p className="text-[11px]" style={{ color: has ? GREEN : FAINT }}>
                    {uploading === d.key ? "Uploading…" : has ? "Uploaded — tap to replace" : "Tap to upload a photo"}
                  </p>
                </div>
                {has && <CheckCircle2 size={16} color={GREEN} />}
                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleUpload(d.key, e.target.files[0])} disabled={uploading === d.key} />
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function PushSettings({ goBack, currentDriver }) {
  const [status, setStatus] = useState("checking"); // checking | unsupported | denied | off | on | working
  const [error, setError] = useState("");
  const phone = currentDriver?.profile?.mobile_number;

  useEffect(() => {
    async function check() {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) { setStatus("unsupported"); return; }
      if (Notification.permission === "denied") { setStatus("denied"); return; }
      try {
        const reg = await navigator.serviceWorker.register("/sw.js");
        const sub = await reg.pushManager.getSubscription();
        setStatus(sub ? "on" : "off");
      } catch (e) { setStatus("off"); }
    }
    check();
  }, []);

  async function enablePush() {
    if (!phone) { setError("Log in as a driver first."); return; }
    setStatus("working");
    setError("");
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") { setStatus("denied"); return; }
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
      await supabase.from("push_subscriptions").insert({ driver_phone: phone, subscription: sub.toJSON() });
      setStatus("on");
    } catch (e) {
      setError("Couldn't enable push notifications on this device.");
      setStatus("off");
    }
  }

  async function disablePush() {
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) await sub.unsubscribe();
    } catch (e) { /* ignore */ }
    setStatus("off");
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="Push notifications" onBack={goBack} />
      <div className="px-5">
        <div className="rounded-2xl px-4 py-4 mb-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <div className="flex items-center gap-3 mb-2">
            <Zap size={18} color={GOLD} />
            <p className="text-sm font-semibold">Get notified instantly</p>
          </div>
          <p className="text-xs" style={{ color: MUTE }}>Turn on push notifications to get alerted about new ride requests, warnings, and account updates — even when the app is closed.</p>
        </div>

        {status === "unsupported" && <p className="text-xs text-center" style={{ color: FAINT }}>Push notifications aren't supported on this browser/device.</p>}
        {status === "denied" && <p className="text-xs text-center" style={{ color: "#C0755B" }}>Notifications are blocked for this site. Enable them in your browser settings to turn this on.</p>}
        {error && <p className="text-xs text-center mb-2" style={{ color: "#C0755B" }}>{error}</p>}

        {(status === "on") && (
          <button onClick={disablePush} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: "rgba(192,117,91,0.12)", color: "#C0755B" }}>Turn off push notifications</button>
        )}
        {(status === "off" || status === "working") && (
          <button onClick={enablePush} disabled={status === "working"} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>
            {status === "working" ? "Enabling…" : "Turn on push notifications"}
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------- ADMIN LOGIN ---------- */
function AdminLogin({ goBack, navigate, onLoggedIn }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleAdminLogin() {
    setError(""); setLoading(true);
    try {
      const { error: loginError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (loginError) throw loginError;
      const { data: adminRow, error: adminError } = await supabase.from("admins").select("*").eq("email", email.trim().toLowerCase()).maybeSingle();
      if (adminError) throw adminError;
      if (!adminRow) {
        setError("This account doesn't have admin access.");
        setLoading(false);
        return;
      }
      if (onLoggedIn) onLoggedIn(adminRow);
      navigate("admin");
    } catch (e) {
      setError(e.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="Admin login" onBack={goBack} />
      <div className="px-5">
        <div className="flex flex-col gap-3 mb-4">
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <Mail size={14} color={GOLD} />
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Admin email" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
          <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <Key size={14} color={GOLD} />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          </div>
        </div>
        {error && <p className="text-[12px] mb-3" style={{ color: "#C0755B" }}>{error}</p>}
        <button
          onClick={handleAdminLogin}
          disabled={loading || !email || !password}
          className="w-full rounded-full py-3 text-sm font-semibold"
          style={{ background: (loading || !email || !password) ? BORDER : GOLD, color: (loading || !email || !password) ? "#5C736D" : BG }}
        >
          {loading ? "Checking…" : "Log in"}
        </button>
      </div>
    </div>
  );
}

/* ---------- GENERIC ADMIN LIST (drivers, passengers, companies, marketplace, jobs, food, logistics, fleet, violations) ---------- */
function relativeTimeFrom(iso) {
  if (!iso) return null;
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function AdminListPage({ goBack, navigate, title, table, columns, showDriverActions, deletable, blockable, addFields, statusToggle, approvalActions, resolveToggle, companyActions, passengerActions }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newRow, setNewRow] = useState({});
  const [addSubmitting, setAddSubmitting] = useState(false);
  const [viewingDocs, setViewingDocs] = useState(null);
  const [docUrls, setDocUrls] = useState({});

  function logAction(action, targetTable, targetLabel) {
    supabase.from("audit_logs").insert({ action, target_table: targetTable, target_label: targetLabel, performed_by: "admin" }).then(() => {});
  }

  async function blockPassenger(passenger) {
    await supabase.from("passengers").update({ status: "blocked" }).eq("id", passenger.id);
    logAction("Blocked passenger", "passengers", passenger.full_name);
    loadRows();
  }

  async function unblockPassenger(passenger) {
    await supabase.from("passengers").update({ status: "active" }).eq("id", passenger.id);
    logAction("Unblocked passenger", "passengers", passenger.full_name);
    loadRows();
  }

  async function openDocuments(row) {
    setViewingDocs(row);
    const urls = {};
    for (const d of DOC_TYPES) {
      if (row[d.key]) {
        const { data } = await supabase.storage.from("driver-documents").createSignedUrl(row[d.key], 3600);
        if (data?.signedUrl) urls[d.key] = data.signedUrl;
      }
    }
    setDocUrls(urls);
  }

  async function loadRows() {
    setLoading(true);
    const { data, error: fetchError } = await supabase.from(table).select("*").order("created_at", { ascending: false });
    if (fetchError) setError(fetchError.message);
    else setRows(data || []);
    setLoading(false);
  }

  useEffect(() => { loadRows(); }, []);

  async function addWarning(driver) {
    const newCount = (driver.warning_count || 0) + 1;
    const newStatus = newCount >= 5 ? "blocked" : "warned";
    await supabase.from("violations").insert({ driver_id: driver.id, reason: "Manual warning from admin" });
    await supabase.from("drivers").update({ warning_count: newCount, status: newStatus }).eq("id", driver.id);
    const title = newStatus === "blocked" ? "Your account has been blocked" : "You received a warning";
    const body = newStatus === "blocked" ? "You've reached 5 warnings and your account is now blocked. Contact support." : `Warning ${newCount}/5. Please review SayyaraDrive's driver guidelines.`;
    await supabase.from("notifications").insert({ recipient_phone: driver.mobile_number, recipient_type: "driver", title, body });
    sendPush(driver.mobile_number, title, body);
    logAction(newStatus === "blocked" ? "Blocked driver" : "Warned driver", "drivers", driver.full_name);
    loadRows();
  }

  async function unblockDriver(driver) {
    await supabase.from("drivers").update({ status: "active", warning_count: 0 }).eq("id", driver.id);
    const title = "Your account has been unblocked";
    const body = "You can now go online and accept rides again.";
    await supabase.from("notifications").insert({ recipient_phone: driver.mobile_number, recipient_type: "driver", title, body });
    sendPush(driver.mobile_number, title, body);
    logAction("Unblocked driver", "drivers", driver.full_name);
    loadRows();
  }

  async function toggleVerified(driver) {
    const nowVerified = !driver.verified;
    await supabase.from("drivers").update({ verified: nowVerified }).eq("id", driver.id);
    if (nowVerified) {
      const title = "You're verified!";
      const body = "Your documents have been approved. You now have a verified badge.";
      await supabase.from("notifications").insert({ recipient_phone: driver.mobile_number, recipient_type: "driver", title, body });
      sendPush(driver.mobile_number, title, body);
    }
    logAction(nowVerified ? "Verified driver" : "Unverified driver", "drivers", driver.full_name);
    loadRows();
  }

  async function toggleCompanyVerified(company) {
    const nowVerified = !company.verified;
    await supabase.from("companies").update({ verified: nowVerified }).eq("id", company.id);
    logAction(nowVerified ? "Verified company" : "Unverified company", "companies", company.name);
    loadRows();
  }

  async function viewCRDocument(company) {
    if (!company.cr_document_path) return;
    const { data } = await supabase.storage.from("company-documents").createSignedUrl(company.cr_document_path, 3600);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
  }

  async function deleteRow(row) {
    const { error } = await supabase.from(table).delete().eq("id", row.id);
    if (error) { alert("Couldn't delete this — " + error.message); return; }
    logAction(`Deleted ${table} record`, table, columns.map((c) => row[c.key]).filter(Boolean)[0] || row.id);
    loadRows();
  }


  // Wrong-page moderation: move a listing to the right page (insert mapped copy, then delete original).
  async function moveToPage(row, target) {
    if (!target || target === table) return;
    const name = row.title || row.model || row.name || row.company_name || row.company || "Listing";
    const city = row.city || row.location || "Saudi Arabia";
    const phone = row.owner_phone || row.seller_phone || row.phone || null;
    const desc = row.description || row.services || row.service_area || "";
    const payloads = {
      jobs: { title: name, company: row.company || row.provider || row.seller_name || row.company_name || "Employer", location: city, pay: row.pay || (row.price_per_day ? `${row.price_per_day} SAR/day` : row.price ? `${row.price} SAR` : "Salary on request"), phone, email: row.email || null, description: desc, status: "active" },
      rental_listings: { provider: row.company || row.seller_name || row.company_name || name, owner_name: row.company || row.seller_name || row.company_name || name, owner_phone: phone, model: name, city, price_per_day: row.price_per_day || row.price || null, image_url: row.image_url || row.logo_url || null, status: "active" },
      logistics_companies: { company_name: row.company_name || row.company || row.provider || name, owner_name: row.company_name || row.company || name, owner_phone: phone, city, service_area: desc || city, logo_url: row.logo_url || row.image_url || null, status: "active" },
      restaurants: { name, cuisine: row.cuisine || row.category || "Food listing", city, owner_phone: phone, email: row.email || null, logo_url: row.logo_url || row.image_url || null, address: row.address || null, status: "active" },
      marketplace_listings: { title: name, price: row.price || row.price_per_day || null, category: row.category || "Other", location: city, seller_name: row.seller_name || row.company || row.provider || row.company_name || "Seller", seller_phone: phone, description: desc, image_url: row.image_url || row.logo_url || null, status: "active" },
    };
    if (!payloads[target]) return;
    if (!window.confirm(`Move "${name}" from ${table} to ${target}?`)) return;
    const { error: insErr } = await supabase.from(target).insert(payloads[target]);
    if (insErr) { alert("Couldn't move this — " + insErr.message); return; }
    const { error: delErr } = await supabase.from(table).delete().eq("id", row.id);
    if (delErr) { await supabase.from(table).update({ status: "blocked" }).eq("id", row.id); alert("Copied to the right page. Original could not be deleted, so it was blocked/hidden."); }
    logAction(`Moved listing ${table} -> ${target}`, target, name);
    loadRows();
  }

  async function toggleSold(row) {
    const { error } = await supabase.from(table).update({ status: row.status === "sold" ? "active" : "sold" }).eq("id", row.id);
    if (error) { alert("Couldn't update this — " + error.message); return; }
    loadRows();
  }

  async function toggleBlocked(row) {
    const isBlocked = row.status === "blocked" || row.status === "hidden";
    const { error } = await supabase.from(table).update({ status: isBlocked ? "active" : "blocked" }).eq("id", row.id);
    if (error) { alert("Couldn't update this — " + error.message); return; }
    logAction(isBlocked ? `Unblocked ${table} record` : `Blocked ${table} record`, table, columns.map((c) => row[c.key]).filter(Boolean)[0] || row.id);
    loadRows();
  }

  async function toggleResolved(row) {
    const { error } = await supabase.from(table).update({ status: row.status === "resolved" ? "open" : "resolved" }).eq("id", row.id);
    if (error) { alert("Couldn't update this — " + error.message); return; }
    loadRows();
  }

  async function setApplicationStatus(row, newStatus) {
    await supabase.from(table).update({ status: newStatus }).eq("id", row.id);
    if (table === "partner_applications" && (newStatus === "approved" || newStatus === "rejected")) {
      const title = newStatus === "approved" ? "Your application was approved" : "Your application was not approved";
      const body = newStatus === "approved" ? `Your ${row.type} application has been approved. Our team will be in touch.` : `Your ${row.type} application was not approved this time.`;
      await supabase.from("notifications").insert({ recipient_phone: row.phone, recipient_type: "driver", title, body });
      sendPush(row.phone, title, body);
      logAction(newStatus === "approved" ? "Approved application" : "Rejected application", "partner_applications", row.full_name);
    }
    loadRows();
  }

  async function submitNewRow() {
    setAddSubmitting(true);
    const payload = { ...newRow, status: "active" };
    await supabase.from(table).insert(payload);
    setAddSubmitting(false);
    setShowAddForm(false);
    setNewRow({});
    loadRows();
  }

  const filteredByTab = showDriverActions
    ? rows.filter((r) => filter === "all" ? true : filter === "pending" ? !r.verified : filter === "online" ? r.is_online : r.verified)
    : rows;
  const displayRows = search.trim()
    ? filteredByTab.filter((r) => Object.values(r).some((v) => v && String(v).toLowerCase().includes(search.trim().toLowerCase())))
    : filteredByTab;
  const pendingCount = showDriverActions ? rows.filter((r) => !r.verified).length : 0;
  const addCan = addFields ? addFields.every((f) => !f.required || (newRow[f.key] || "").toString().trim()) : false;

  return (
    <div style={{ color: TEXT }}>
      <Header title={title} onBack={goBack} right={
        <div className="flex items-center gap-2">
          <button onClick={loadRows} aria-label="Refresh" className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}><RefreshCw size={15} color={TEXT} className={loading ? "animate-spin" : ""} /></button>
          {addFields && (
            <button onClick={() => setShowAddForm(true)} aria-label="Add new" className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: GOLD }}><Plus size={18} color={BG} /></button>
          )}
        </div>
      } />
      <div className="px-5 mb-3">
        <div className="flex items-center gap-2 rounded-full px-4 py-2.5" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <Search size={14} color={FAINT} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={`Search ${title.toLowerCase()}…`} className="bg-transparent outline-none text-sm w-full" style={{ color: TEXT }} />
          {search && <button onClick={() => setSearch("")}><X size={14} color={FAINT} /></button>}
        </div>
        {table === "rides" && (
          <p className="text-[11px] mt-2" style={{ color: FAINT }}>
            Only rides from the last 24h show here — older rides roll into <button onClick={() => navigate("admin_ride_stats")} className="underline font-semibold" style={{ color: GOLD }}>daily & monthly stats</button> automatically.
          </p>
        )}
      </div>
      {companyActions && (
        <div className="px-5 mb-4 grid grid-cols-3 gap-2">
          <div className="rounded-2xl px-3 py-3 text-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-lg font-bold">{rows.length}</p>
            <p className="text-[9px] mt-0.5" style={{ color: FAINT }}>Registered</p>
          </div>
          <div className="rounded-2xl px-3 py-3 text-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-lg font-bold" style={{ color: GREEN }}>{rows.filter((r) => r.verified).length}</p>
            <p className="text-[9px] mt-0.5" style={{ color: FAINT }}>Verified</p>
          </div>
          <div className="rounded-2xl px-3 py-3 text-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-lg font-bold" style={{ color: GOLD }}>{rows.filter((r) => !r.verified).length}</p>
            <p className="text-[9px] mt-0.5" style={{ color: FAINT }}>Pending</p>
          </div>
        </div>
      )}
      {table === "jobs" && (
        <div className="px-5 mb-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl px-3 py-3 text-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-lg font-bold">{rows.length}</p>
            <p className="text-[9px] mt-0.5" style={{ color: FAINT }}>Jobs posted</p>
          </div>
          <div className="rounded-2xl px-3 py-3 text-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-lg font-bold" style={{ color: GREEN }}>{rows.filter((r) => r.status === "active").length}</p>
            <p className="text-[9px] mt-0.5" style={{ color: FAINT }}>Active</p>
          </div>
        </div>
      )}
      {table === "marketplace_listings" && (
        <div className="px-5 mb-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl px-3 py-3 text-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-lg font-bold">{rows.length}</p>
            <p className="text-[9px] mt-0.5" style={{ color: FAINT }}>Items posted</p>
          </div>
          <div className="rounded-2xl px-3 py-3 text-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-lg font-bold" style={{ color: GREEN }}>{rows.filter((r) => r.status !== "sold").length}</p>
            <p className="text-[9px] mt-0.5" style={{ color: FAINT }}>Still available</p>
          </div>
        </div>
      )}
      {showDriverActions && (
        <div className="px-5 mb-4 grid grid-cols-3 gap-2">
          <div className="rounded-2xl px-3 py-3 text-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-lg font-bold">{rows.length}</p>
            <p className="text-[9px] mt-0.5" style={{ color: FAINT }}>Registered</p>
          </div>
          <div className="rounded-2xl px-3 py-3 text-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-lg font-bold" style={{ color: GREEN }}>{rows.filter((r) => r.is_online).length}</p>
            <p className="text-[9px] mt-0.5" style={{ color: FAINT }}>Online now</p>
          </div>
          <div className="rounded-2xl px-3 py-3 text-center" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-lg font-bold" style={{ color: FAINT }}>{rows.filter((r) => !r.is_online).length}</p>
            <p className="text-[9px] mt-0.5" style={{ color: FAINT }}>Offline</p>
          </div>
        </div>
      )}
      {showDriverActions && (
        <div className="px-5 mb-4 flex gap-2">
          {[
            { id: "all", label: "All" },
            { id: "pending", label: `Pending (${pendingCount})` },
            { id: "verified", label: "Verified" },
            { id: "online", label: "Online" },
          ].map((f) => (
            <button key={f.id} onClick={() => setFilter(f.id)} className="px-3.5 py-1.5 rounded-full text-xs font-medium" style={{ background: filter === f.id ? GOLD : CARD, color: filter === f.id ? BG : MUTE, border: filter === f.id ? "none" : `1px solid ${BORDER}` }}>{f.label}</button>
          ))}
        </div>
      )}
      <div className="px-5">
        {loading && (
          <div className="flex flex-col gap-2">
            {[1, 2, 3, 4].map((i) => <SkeletonRow key={i} />)}
          </div>
        )}
        {!loading && error && (
          <EmptyState
            icon={Zap}
            title="Couldn't load this data"
            subtitle="Check your connection and try again."
            action={<button onClick={loadRows} className="mt-4 px-5 py-2 rounded-full text-xs font-semibold" style={{ background: GOLD, color: BG }}>Retry</button>}
          />
        )}
        {!loading && !error && displayRows.length === 0 && (
          <EmptyState icon={Package} title="No records here" subtitle="Nothing to show yet." />
        )}
        <div className="flex flex-col gap-2">
          {!loading && displayRows.map((r) => {
            const statusColor = r.status === "blocked" || r.status === "rejected" || r.status === "hidden" ? "#C0755B" : r.status === "warned" || r.status === "pending" || r.status === "open" ? GOLD : GREEN;
            return (
              <div key={r.id} className="rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold">{columns.map((c) => r[c.key]).filter(Boolean)[0] || "—"}</p>
                    {showDriverActions && r.verified && <CheckCircle2 size={13} color={GREEN} />}
                  </div>
                  <div className="flex items-center gap-2">
                    {r.status && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold" style={{ background: `${statusColor}22`, color: statusColor }}>
                        {r.status}{showDriverActions ? ` · ${r.warning_count || 0}/5 warnings` : ""}
                      </span>
                    )}
                    {deletable && (
                      <button onClick={() => deleteRow(r)} aria-label="Delete">
                        <X size={14} color="#C0755B" />
                      </button>
                    )}
                  </div>
                </div>
                {columns.slice(1).map((c) => r[c.key] ? (
                  <p key={c.key} className="text-[11px]" style={{ color: FAINT }}>{c.label}: {String(r[c.key])}</p>
                ) : null)}
                {showDriverActions && (
                  <div className="flex items-center justify-between mt-2 rounded-lg px-3 py-2" style={{ background: "rgba(255,255,255,0.03)" }}>
                    <div className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: r.is_online ? GREEN : FAINT }} />
                      <p className="text-[10px]" style={{ color: r.is_online ? GREEN : FAINT }}>
                        {r.is_online ? "Online" : "Offline"}{r.last_seen_at ? ` · seen ${relativeTimeFrom(r.last_seen_at)}` : ""}
                      </p>
                    </div>
                    {r.last_lat && (
                      <a href={`https://www.google.com/maps/search/?api=1&query=${r.last_lat},${r.last_lng}`} target="_blank" rel="noopener noreferrer" className="text-[10px] font-semibold underline" style={{ color: GOLD }}>
                        View on map
                      </a>
                    )}
                  </div>
                )}
                {showDriverActions && (
                  <div className="flex gap-2 mt-3">
                    <button onClick={() => toggleVerified(r)} className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold" style={{ background: r.verified ? "rgba(192,117,91,0.12)" : "rgba(91,143,212,0.15)", color: r.verified ? "#C0755B" : GREEN }}>
                      <CheckCircle2 size={12} /> {r.verified ? "Unverify" : "Verify driver"}
                    </button>
                    {r.status !== "blocked" ? (
                      <button onClick={() => addWarning(r)} className="flex-1 rounded-full py-2 text-xs font-semibold" style={{ background: "rgba(217,166,83,0.15)", color: GOLD }}>
                        Add warning
                      </button>
                    ) : (
                      <button onClick={() => unblockDriver(r)} className="flex-1 rounded-full py-2 text-xs font-semibold" style={{ background: "rgba(91,143,212,0.15)", color: GREEN }}>
                        Unblock driver
                      </button>
                    )}
                  </div>
                )}
                {showDriverActions && (
                  <button onClick={() => openDocuments(r)} className="w-full mt-2 flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }}>
                    <Package size={12} /> View documents
                  </button>
                )}

                {["jobs","rental_listings","logistics_companies","restaurants","marketplace_listings"].includes(table) && (
                  <div className="flex items-center gap-2 mt-3">
                    <span className="text-[10px] font-semibold shrink-0" style={{ color: FAINT }}>Wrong page? Move to:</span>
                    <select defaultValue="" onChange={(e) => { moveToPage(r, e.target.value); e.target.value = ""; }} className="flex-1 rounded-full px-3 py-2 text-xs font-semibold outline-none" style={{ background: BG, border: `1px solid ${BORDER}`, color: GOLD }}>
                      <option value="" style={{ background: CARD }}>Choose right page…</option>
                      {[["jobs","Jobs"],["rental_listings","Car Rentals"],["logistics_companies","Cargo / Transport"],["restaurants","Food"],["marketplace_listings","Marketplace"]].filter(([t]) => t !== table).map(([t, label]) => <option key={t} value={t} style={{ background: CARD }}>{label}</option>)}
                    </select>
                  </div>
                )}
                {statusToggle && (
                  <button onClick={() => toggleSold(r)} className="w-full mt-3 rounded-full py-2 text-xs font-semibold" style={{ background: r.status === "sold" ? "rgba(91,143,212,0.15)" : "rgba(192,117,91,0.12)", color: r.status === "sold" ? GREEN : "#C0755B" }}>
                    {r.status === "sold" ? "Mark as available again" : "Mark as sold"}
                  </button>
                )}
                {blockable && (
                  <button onClick={() => toggleBlocked(r)} className="w-full mt-3 rounded-full py-2 text-xs font-semibold" style={{ background: (r.status === "blocked" || r.status === "hidden") ? "rgba(91,143,212,0.15)" : "rgba(192,117,91,0.12)", color: (r.status === "blocked" || r.status === "hidden") ? GREEN : "#C0755B" }}>
                    {(r.status === "blocked" || r.status === "hidden") ? "Unblock" : "Block"}
                  </button>
                )}
                {resolveToggle && (
                  <button onClick={() => toggleResolved(r)} className="w-full mt-3 rounded-full py-2 text-xs font-semibold" style={{ background: r.status === "resolved" ? "rgba(217,166,83,0.15)" : "rgba(91,143,212,0.15)", color: r.status === "resolved" ? GOLD : GREEN }}>
                    {r.status === "resolved" ? "Reopen" : "Mark resolved"}
                  </button>
                )}
                {companyActions && (
                  <div className="flex gap-2 mt-3">
                    <button onClick={() => toggleCompanyVerified(r)} className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold" style={{ background: r.verified ? "rgba(192,117,91,0.12)" : "rgba(91,143,212,0.15)", color: r.verified ? "#C0755B" : GREEN }}>
                      <CheckCircle2 size={12} /> {r.verified ? "Unverify" : "Verify company"}
                    </button>
                    {r.cr_document_path && (
                      <button onClick={() => viewCRDocument(r)} className="flex-1 rounded-full py-2 text-xs font-semibold" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }}>
                        View CR document
                      </button>
                    )}
                  </div>
                )}
                {passengerActions && (
                  <button onClick={() => r.status === "blocked" ? unblockPassenger(r) : blockPassenger(r)} className="w-full mt-3 rounded-full py-2 text-xs font-semibold" style={{ background: r.status === "blocked" ? "rgba(91,143,212,0.15)" : "rgba(192,117,91,0.12)", color: r.status === "blocked" ? GREEN : "#C0755B" }}>
                    {r.status === "blocked" ? "Unblock passenger" : "Block passenger"}
                  </button>
                )}
                {approvalActions && r.status === "pending" && (
                  <div className="flex gap-2 mt-3">
                    <button onClick={() => setApplicationStatus(r, "rejected")} className="flex-1 rounded-full py-2 text-xs font-semibold" style={{ background: "rgba(192,117,91,0.12)", color: "#C0755B" }}>
                      Reject
                    </button>
                    <button onClick={() => setApplicationStatus(r, "approved")} className="flex-1 rounded-full py-2 text-xs font-semibold" style={{ background: "rgba(91,143,212,0.15)", color: GREEN }}>
                      Approve
                    </button>
                  </div>
                )}
                {approvalActions && r.status !== "pending" && (
                  <button onClick={() => setApplicationStatus(r, "pending")} className="w-full mt-3 rounded-full py-2 text-xs font-semibold" style={{ background: CARD, border: `1px solid ${BORDER}`, color: MUTE }}>
                    Reset to pending
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {showAddForm && addFields && (
        <div className="fixed inset-0 flex items-end justify-center z-40" style={{ background: "rgba(0,0,0,0.6)" }}>
          <div className="w-full max-w-md rounded-t-3xl p-5" style={{ background: CARD, border: `1px solid ${BORDER}`, maxHeight: "85vh", overflowY: "auto" }}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">Add new</h2>
              <button onClick={() => { setShowAddForm(false); setNewRow({}); }}><X size={18} color={MUTE} /></button>
            </div>
            <div className="flex flex-col gap-3">
              {addFields.map((f) => (
                f.type === "select" ? (
                  <div key={f.key} className="rounded-xl px-4 py-1" style={{ background: BG, border: `1px solid ${BORDER}` }}>
                    <select value={newRow[f.key] || ""} onChange={(e) => setNewRow({ ...newRow, [f.key]: e.target.value })} className="bg-transparent outline-none text-sm w-full py-3" style={{ color: newRow[f.key] ? TEXT : FAINT }}>
                      <option value="" style={{ background: CARD }}>{f.label}</option>
                      {f.options.map((o) => <option key={o} value={o} style={{ background: CARD }}>{o}</option>)}
                    </select>
                  </div>
                ) : (
                  <input key={f.key} value={newRow[f.key] || ""} onChange={(e) => setNewRow({ ...newRow, [f.key]: e.target.value })} placeholder={f.label} className="rounded-xl px-4 py-3 text-sm outline-none" style={{ background: BG, border: `1px solid ${BORDER}`, color: TEXT }} />
                )
              ))}
              <button onClick={submitNewRow} disabled={!addCan || addSubmitting} className="w-full rounded-full py-3 text-sm font-semibold mt-1" style={{ background: addCan ? GOLD : BORDER, color: addCan ? BG : "#5C736D" }}>
                {addSubmitting ? "Adding…" : "Add"}
              </button>
            </div>
          </div>
        </div>
      )}
      {viewingDocs && (
        <div className="fixed inset-0 flex items-end justify-center z-50" style={{ background: "rgba(0,0,0,0.6)" }}>
          <div className="w-full max-w-md rounded-t-3xl p-5" style={{ background: CARD, border: `1px solid ${BORDER}`, maxHeight: "85vh", overflowY: "auto" }}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">Documents — {viewingDocs.full_name}</h2>
              <button onClick={() => { setViewingDocs(null); setDocUrls({}); }}><X size={18} color={MUTE} /></button>
            </div>
            <div className="flex flex-col gap-3">
              {DOC_TYPES.map((d) => (
                <div key={d.key}>
                  <p className="text-xs font-semibold mb-1.5" style={{ color: MUTE }}>{d.label}</p>
                  {docUrls[d.key] ? (
                    <img src={docUrls[d.key]} alt={d.label} loading="lazy" className="w-full rounded-xl object-cover" style={{ maxHeight: 220, background: BG }} />
                  ) : (
                    <div className="w-full rounded-xl flex items-center justify-center py-6" style={{ background: BG, border: `1px solid ${BORDER}` }}>
                      <p className="text-[11px]" style={{ color: FAINT }}>Not uploaded yet</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- ADMIN SUPPORT INBOX ---------- */
function AdminSupportInbox({ goBack }) {
  const [threads, setThreads] = useState([]);
  const [openThread, setOpenThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadThreads() {
    setLoading(true);
    const { data } = await supabase.from("messages").select("*").eq("context", "support").order("created_at", { ascending: false });
    const grouped = {};
    (data || []).forEach((m) => {
      if (!grouped[m.booking_ref]) grouped[m.booking_ref] = { booking_ref: m.booking_ref, reference_title: m.reference_title, last: m, count: 0, unread: 0 };
      grouped[m.booking_ref].count++;
      if (m.sender_role === "user" && !m.read) grouped[m.booking_ref].unread++;
      if (new Date(m.created_at) > new Date(grouped[m.booking_ref].last.created_at)) grouped[m.booking_ref].last = m;
    });
    setThreads(Object.values(grouped).sort((a, b) => new Date(b.last.created_at) - new Date(a.last.created_at)));
    setLoading(false);
  }
  useEffect(() => { loadThreads(); }, []);

  async function openChat(t) {
    setOpenThread(t);
    const { data } = await supabase.from("messages").select("*").eq("booking_ref", t.booking_ref).order("created_at", { ascending: true });
    setMessages(data || []);
    const unread = (data || []).filter((m) => m.sender_role === "user" && !m.read);
    if (unread.length > 0) await supabase.from("messages").update({ read: true }).in("id", unread.map((m) => m.id));
  }

  async function sendReply() {
    if (!reply.trim() || !openThread) return;
    await supabase.from("messages").insert({
      context: "support",
      reference_title: openThread.reference_title,
      booking_ref: openThread.booking_ref,
      sender_role: "support",
      sender_name: "SayyaraDrive Team",
      sender_phone: "support",
      recipient_phone: openThread.booking_ref.replace("support:", ""),
      body: reply.trim(),
    });
    setReply("");
    openChat(openThread);
  }

  if (openThread) return (
    <div style={{ color: TEXT }}>
      <Header title={openThread.reference_title || "Support chat"} onBack={() => { setOpenThread(null); loadThreads(); }} />
      <div className="px-5 flex flex-col gap-2 mb-4" style={{ maxHeight: "60vh", overflowY: "auto" }}>
        {messages.map((m) => (
          <div key={m.id} className={`max-w-[80%] rounded-xl px-3.5 py-2.5 ${m.sender_role === "user" ? "self-start" : "self-end ml-auto"}`} style={{ background: m.sender_role === "user" ? CARD : GOLD, border: m.sender_role === "user" ? `1px solid ${BORDER}` : "none" }}>
            {m.audio_url ? (
              <audio controls src={m.audio_url} style={{ height: 32, width: 180 }} />
            ) : m.image_url ? (
              <img src={m.image_url} alt="Shared" loading="lazy" className="rounded-lg" style={{ maxWidth: 200, maxHeight: 200 }} />
            ) : (
              <p className="text-xs" style={{ color: m.sender_role === "user" ? TEXT : BG }}>{m.body}</p>
            )}
            <p className="text-[9px] mt-1" style={{ color: m.sender_role === "user" ? FAINT : "rgba(15,33,30,0.6)" }}>{new Date(m.created_at).toLocaleString()}</p>
          </div>
        ))}
      </div>
      <div className="px-5 flex items-center gap-2">
        <input value={reply} onChange={(e) => setReply(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendReply()} placeholder="Reply as SayyaraDrive Team…" className="flex-1 rounded-full px-4 py-3 text-sm outline-none" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }} />
        <button onClick={sendReply} className="w-11 h-11 rounded-full flex items-center justify-center shrink-0" style={{ background: GOLD }}><Send size={16} color={BG} /></button>
      </div>
    </div>
  );

  return (
    <div style={{ color: TEXT }}>
      <Header title="Support inbox" onBack={goBack} />
      <div className="px-5">
        {loading && <p className="text-sm text-center mt-6" style={{ color: MUTE }}>Loading…</p>}
        {!loading && threads.length === 0 && (
          <div className="flex flex-col items-center text-center py-12">
            <MessageCircle size={32} color={FAINT} />
            <p className="text-sm font-semibold mt-3">No support messages yet</p>
          </div>
        )}
        <div className="flex flex-col gap-2">
          {threads.map((t) => (
            <button key={t.booking_ref} onClick={() => openChat(t)} className="w-full text-left rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">{t.reference_title || t.booking_ref}</p>
                <div className="flex items-center gap-2">
                  {t.unread > 0 && <span className="w-2 h-2 rounded-full" style={{ background: GOLD }} />}
                  <span className="text-[10px]" style={{ color: FAINT }}>{t.count} msg{t.count > 1 ? "s" : ""}</span>
                </div>
              </div>
              <p className="text-[11px] mt-1 truncate" style={{ color: FAINT }}>{t.last.sender_role === "user" ? "" : "You: "}{t.last.body}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- ADMIN RIDE CHATS ---------- */
function AdminRideChats({ goBack }) {
  const [threads, setThreads] = useState([]);
  const [openThread, setOpenThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadThreads() {
    setLoading(true);
    const { data } = await supabase.from("messages").select("*").eq("context", "ride").not("booking_ref", "is", null).order("created_at", { ascending: false });
    const grouped = {};
    (data || []).forEach((m) => {
      if (!grouped[m.booking_ref]) grouped[m.booking_ref] = { booking_ref: m.booking_ref, reference_title: m.reference_title, last: m, count: 0 };
      grouped[m.booking_ref].count++;
      if (new Date(m.created_at) > new Date(grouped[m.booking_ref].last.created_at)) grouped[m.booking_ref].last = m;
    });
    setThreads(Object.values(grouped).sort((a, b) => new Date(b.last.created_at) - new Date(a.last.created_at)));
    setLoading(false);
  }
  useEffect(() => { loadThreads(); }, []);

  async function openChat(t) {
    setOpenThread(t);
    const { data } = await supabase.from("messages").select("*").eq("booking_ref", t.booking_ref).order("created_at", { ascending: true });
    setMessages(data || []);
  }

  async function sendReply() {
    if (!reply.trim() || !openThread) return;
    await supabase.from("messages").insert({
      context: "ride",
      reference_title: openThread.reference_title,
      booking_ref: openThread.booking_ref,
      sender_role: "driver",
      sender_name: "SayyaraDrive Team",
      sender_phone: "N/A",
      body: reply.trim(),
    });
    setReply("");
    openChat(openThread);
  }

  if (openThread) return (
    <div style={{ color: TEXT }}>
      <Header title={openThread.reference_title || "Chat"} onBack={() => { setOpenThread(null); loadThreads(); }} />
      <div className="px-5 flex flex-col gap-2 mb-4" style={{ maxHeight: "60vh", overflowY: "auto" }}>
        {messages.map((m) => (
          <div key={m.id} className={`max-w-[80%] rounded-xl px-3.5 py-2.5 ${m.sender_role === "passenger" ? "self-start" : "self-end ml-auto"}`} style={{ background: m.sender_role === "passenger" ? CARD : GOLD, border: m.sender_role === "passenger" ? `1px solid ${BORDER}` : "none" }}>
            {m.audio_url ? (
              <audio controls src={m.audio_url} style={{ height: 32, width: 180 }} />
            ) : m.image_url ? (
              <img src={m.image_url} alt="Shared" loading="lazy" className="rounded-lg" style={{ maxWidth: 200, maxHeight: 200 }} />
            ) : m.location_lat ? (
              <a href={`https://www.google.com/maps/search/?api=1&query=${m.location_lat},${m.location_lng}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs underline" style={{ color: m.sender_role === "passenger" ? GREEN : BG }}>
                <MapPin size={12} /> {m.body}
              </a>
            ) : (
              <p className="text-xs" style={{ color: m.sender_role === "passenger" ? TEXT : BG }}>{m.body}</p>
            )}
            <p className="text-[9px] mt-1" style={{ color: m.sender_role === "passenger" ? FAINT : "rgba(15,33,30,0.6)" }}>{new Date(m.created_at).toLocaleString()}</p>
          </div>
        ))}
      </div>
      <div className="px-5 flex items-center gap-2">
        <input value={reply} onChange={(e) => setReply(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendReply()} placeholder="Reply as SayyaraDrive Team…" className="flex-1 rounded-full px-4 py-3 text-sm outline-none" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }} />
        <button onClick={sendReply} className="w-11 h-11 rounded-full flex items-center justify-center shrink-0" style={{ background: GOLD }}><Send size={16} color={BG} /></button>
      </div>
    </div>
  );

  return (
    <div style={{ color: TEXT }}>
      <Header title="Ride chats" onBack={goBack} />
      <div className="px-5">
        {loading && <p className="text-sm text-center mt-6" style={{ color: MUTE }}>Loading…</p>}
        {!loading && threads.length === 0 && (
          <div className="flex flex-col items-center text-center py-12">
            <MessageCircle size={32} color={FAINT} />
            <p className="text-sm font-semibold mt-3">No active chats</p>
          </div>
        )}
        <div className="flex flex-col gap-2">
          {threads.map((t) => (
            <button key={t.booking_ref} onClick={() => openChat(t)} className="w-full text-left rounded-xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">{t.reference_title || t.booking_ref}</p>
                <span className="text-[10px]" style={{ color: FAINT }}>{t.count} msg{t.count > 1 ? "s" : ""}</span>
              </div>
              <p className="text-[11px] mt-1 truncate" style={{ color: FAINT }}>{t.last.sender_role === "passenger" ? "Passenger: " : "You: "}{t.last.body}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- ADMIN ANALYTICS ---------- */
function AdminAnalytics({ goBack }) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [rideTrend, setRideTrend] = useState([]);
  const [driverTrend, setDriverTrend] = useState([]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const since7 = new Date(Date.now() - 7 * 86400000).toISOString();
      const todayStart = new Date(new Date().setHours(0, 0, 0, 0)).toISOString();

      const [
        { count: totalDrivers },
        { count: verifiedDrivers },
        { count: onlineDrivers },
        { count: totalRides },
        { count: completedRides },
        { count: activeRides },
        { count: ridesToday },
        { count: openReports },
        { data: ratingsData },
        { count: marketplaceCount },
        { count: companiesCount },
        { count: jobsCount },
        { count: applicationsCount },
        { count: restaurantsCount },
        { count: crashCount7d },
        { data: perfData },
        { data: recentRides },
        { data: recentDrivers },
      ] = await Promise.all([
        supabase.from("drivers").select("*", { count: "exact", head: true }),
        supabase.from("drivers").select("*", { count: "exact", head: true }).eq("verified", true),
        supabase.from("drivers").select("*", { count: "exact", head: true }).eq("is_online", true),
        supabase.from("rides").select("*", { count: "exact", head: true }),
        supabase.from("rides").select("*", { count: "exact", head: true }).eq("status", "completed"),
        supabase.from("rides").select("*", { count: "exact", head: true }).in("status", ["accepted", "arrived", "in_progress"]),
        supabase.from("rides").select("*", { count: "exact", head: true }).gte("created_at", todayStart),
        supabase.from("reports").select("*", { count: "exact", head: true }).eq("status", "open"),
        supabase.from("ratings").select("rating").eq("status", "visible"),
        supabase.from("marketplace_listings").select("*", { count: "exact", head: true }).eq("status", "active"),
        supabase.from("companies").select("*", { count: "exact", head: true }),
        supabase.from("jobs").select("*", { count: "exact", head: true }),
        supabase.from("partner_applications").select("*", { count: "exact", head: true }),
        supabase.from("restaurants").select("*", { count: "exact", head: true }),
        supabase.from("crash_reports").select("*", { count: "exact", head: true }).gte("created_at", since7),
        supabase.from("performance_logs").select("load_time_ms").gte("created_at", since7),
        supabase.from("rides").select("created_at").gte("created_at", since7),
        supabase.from("drivers").select("created_at").gte("created_at", since7),
      ]);

      const avgRating = ratingsData && ratingsData.length > 0 ? (ratingsData.reduce((s, r) => s + r.rating, 0) / ratingsData.length).toFixed(1) : "—";
      const avgLoadMs = perfData && perfData.length > 0 ? Math.round(perfData.reduce((s, p) => s + (p.load_time_ms || 0), 0) / perfData.length) : null;

      const days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(Date.now() - (6 - i) * 86400000);
        return d.toISOString().slice(0, 10);
      });
      const countByDay = (rows) => days.map((day) => (rows || []).filter((r) => r.created_at.slice(0, 10) === day).length);

      setStats({
        totalDrivers, verifiedDrivers, onlineDrivers, totalRides, completedRides, activeRides, ridesToday,
        openReports, avgRating, marketplaceCount, companiesCount, jobsCount, applicationsCount, restaurantsCount,
        crashCount7d, avgLoadMs,
      });
      setRideTrend(countByDay(recentRides));
      setDriverTrend(countByDay(recentDrivers));
      setLoading(false);
    }
    load();
  }, []);

  function BarChart({ data, color, labels }) {
    const max = Math.max(...data, 1);
    return (
      <div className="flex items-end gap-2" style={{ height: 90 }}>
        {data.map((v, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <div className="w-full rounded-t-md" style={{ height: `${Math.max((v / max) * 70, 3)}px`, background: color }} />
            <p className="text-[9px]" style={{ color: FAINT }}>{labels[i]}</p>
          </div>
        ))}
      </div>
    );
  }

  const dayLabels = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * 86400000);
    return d.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2);
  });

  return (
    <div style={{ color: TEXT }}>
      <Header title="Analytics" onBack={goBack} />
      <div className="px-5">
        {loading ? (
          <div className="grid grid-cols-2 gap-3">{[1, 2, 3, 4].map((i) => <SkeletonCard key={i} />)}</div>
        ) : (
          <>
            <p className="text-[10px] uppercase tracking-widest mb-2" style={{ color: FAINT }}>Drivers & Rides</p>
            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <p className="text-[11px]" style={{ color: FAINT }}>Total drivers</p>
                <p className="text-xl font-semibold mt-1">{stats.totalDrivers ?? 0}</p>
                <p className="text-[10px] mt-0.5" style={{ color: GREEN }}>{stats.verifiedDrivers ?? 0} verified · {stats.onlineDrivers ?? 0} online now</p>
              </div>
              <div className="rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <p className="text-[11px]" style={{ color: FAINT }}>Active rides right now</p>
                <p className="text-xl font-semibold mt-1" style={{ color: stats.activeRides > 0 ? GOLD : TEXT }}>{stats.activeRides ?? 0}</p>
              </div>
              <div className="rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <p className="text-[11px]" style={{ color: FAINT }}>Rides booked today</p>
                <p className="text-xl font-semibold mt-1">{stats.ridesToday ?? 0}</p>
                <p className="text-[9px] mt-0.5" style={{ color: FAINT }}>closest available proxy for daily users</p>
              </div>
              <div className="rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <p className="text-[11px]" style={{ color: FAINT }}>Total rides</p>
                <p className="text-xl font-semibold mt-1">{stats.totalRides ?? 0}</p>
                <p className="text-[10px] mt-0.5" style={{ color: GREEN }}>{stats.completedRides ?? 0} completed</p>
              </div>
              <div className="rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <p className="text-[11px]" style={{ color: FAINT }}>Avg. rating</p>
                <p className="text-xl font-semibold mt-1 flex items-center gap-1"><Star size={16} fill={GOLD} color={GOLD} /> {stats.avgRating}</p>
              </div>
              <div className="rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${stats.openReports > 0 ? "rgba(192,117,91,0.4)" : BORDER}` }}>
                <p className="text-[11px]" style={{ color: FAINT }}>Open reports</p>
                <p className="text-xl font-semibold mt-1" style={{ color: stats.openReports > 0 ? "#C0755B" : TEXT }}>{stats.openReports ?? 0}</p>
              </div>
            </div>

            <div className="rounded-2xl px-4 py-4 mb-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <p className="text-xs font-semibold mb-3">Rides — last 7 days</p>
              <BarChart data={rideTrend} color={GOLD} labels={dayLabels} />
            </div>
            <div className="rounded-2xl px-4 py-4 mb-5" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <p className="text-xs font-semibold mb-3">New driver signups — last 7 days</p>
              <BarChart data={driverTrend} color={GREEN} labels={dayLabels} />
            </div>

            <p className="text-[10px] uppercase tracking-widest mb-2" style={{ color: FAINT }}>Marketplace, Jobs & Companies</p>
            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <p className="text-[11px]" style={{ color: FAINT }}>Active marketplace listings</p>
                <p className="text-xl font-semibold mt-1">{stats.marketplaceCount ?? 0}</p>
              </div>
              <div className="rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <p className="text-[11px]" style={{ color: FAINT }}>Registered companies</p>
                <p className="text-xl font-semibold mt-1">{stats.companiesCount ?? 0}</p>
              </div>
              <div className="rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <p className="text-[11px]" style={{ color: FAINT }}>Jobs posted</p>
                <p className="text-xl font-semibold mt-1">{stats.jobsCount ?? 0}</p>
                <p className="text-[10px] mt-0.5" style={{ color: GREEN }}>{stats.applicationsCount ?? 0} applications received</p>
              </div>
              <div className="rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <p className="text-[11px]" style={{ color: FAINT }}>Restaurants listed</p>
                <p className="text-xl font-semibold mt-1">{stats.restaurantsCount ?? 0}</p>
                <p className="text-[9px] mt-0.5" style={{ color: FAINT }}>order tracking not yet wired to DB</p>
              </div>
            </div>

            <p className="text-[10px] uppercase tracking-widest mb-2" style={{ color: FAINT }}>System Health</p>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${stats.crashCount7d > 0 ? "rgba(192,117,91,0.4)" : BORDER}` }}>
                <p className="text-[11px]" style={{ color: FAINT }}>Errors — last 7 days</p>
                <p className="text-xl font-semibold mt-1" style={{ color: stats.crashCount7d > 0 ? "#C0755B" : GREEN }}>{stats.crashCount7d ?? 0}</p>
              </div>
              <div className="rounded-2xl px-4 py-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
                <p className="text-[11px]" style={{ color: FAINT }}>Avg. app load time</p>
                <p className="text-xl font-semibold mt-1">{stats.avgLoadMs ? `${(stats.avgLoadMs / 1000).toFixed(1)}s` : "—"}</p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- ADMIN RIDE STATS (daily/monthly rollups) ---------- */
function AdminRideStats({ goBack }) {
  const [daily, setDaily] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data } = await supabase.from("ride_stats_daily").select("*").order("date", { ascending: false }).limit(90);
      setDaily(data || []);
      setLoading(false);
    }
    load();
  }, []);

  const monthly = {};
  daily.forEach((d) => {
    const key = d.date.slice(0, 7);
    if (!monthly[key]) monthly[key] = { total: 0, completed: 0, cancelled: 0, requested: 0, other: 0 };
    monthly[key].total += d.total;
    monthly[key].completed += d.completed;
    monthly[key].cancelled += d.cancelled;
    monthly[key].requested += d.requested;
    monthly[key].other += d.other;
  });
  const monthlyRows = Object.entries(monthly).sort((a, b) => b[0].localeCompare(a[0]));

  return (
    <div style={{ color: TEXT }}>
      <Header title="Ride Stats" onBack={goBack} />
      <div className="px-5 mb-2">
        <p className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: FAINT }}>This month so far</p>
      </div>
      <div className="px-5 mb-5">
        {monthlyRows.length === 0 && !loading ? (
          <EmptyState icon={Route} title="No rollup data yet" subtitle="Stats appear once rides older than 24h are rolled up (automatic nightly, or from Data Cleanup)." />
        ) : (
          monthlyRows.map(([month, m]) => (
            <div key={month} className="rounded-2xl px-4 py-3 mb-2" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold">{new Date(month + "-01").toLocaleDateString(undefined, { month: "long", year: "numeric" })}</p>
                <p className="text-sm font-bold" style={{ color: GOLD }}>{m.total} rides</p>
              </div>
              <div className="flex gap-3 text-[11px]" style={{ color: FAINT }}>
                <span style={{ color: GREEN }}>{m.completed} completed</span>
                <span style={{ color: "#C0755B" }}>{m.cancelled} cancelled</span>
                <span>{m.requested} unfulfilled</span>
              </div>
            </div>
          ))
        )}
      </div>
      <div className="px-5 mb-2">
        <p className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: FAINT }}>Daily breakdown</p>
      </div>
      <div className="px-5">
        {loading && <div className="flex flex-col gap-2">{[1, 2, 3].map((i) => <SkeletonRow key={i} />)}</div>}
        {!loading && daily.map((d) => (
          <div key={d.date} className="rounded-xl px-4 py-2.5 mb-2 flex items-center justify-between" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-xs font-semibold">{new Date(d.date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</p>
            <div className="flex gap-2 text-[10px]" style={{ color: FAINT }}>
              <span>{d.total} total</span>
              <span style={{ color: GREEN }}>{d.completed} done</span>
              <span style={{ color: "#C0755B" }}>{d.cancelled} cancelled</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


function AdminDataCleanup({ goBack, navigate }) {
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [cleaning, setCleaning] = useState(null);
  const [done, setDone] = useState("");
  const [oldRidesCount, setOldRidesCount] = useState(0);

  const tasks = [
    { id: "old_crash_reports", label: "Error reports older than 30 days", table: "crash_reports", filter: (q) => q.lt("created_at", new Date(Date.now() - 30 * 86400000).toISOString()) },
    { id: "resolved_reports", label: "Resolved user reports", table: "reports", filter: (q) => q.eq("status", "resolved") },
    { id: "stale_typing", label: "Stale typing indicators (>1 day old)", table: "chat_typing", filter: (q) => q.lt("updated_at", new Date(Date.now() - 86400000).toISOString()) },
    { id: "old_rejected_apps", label: "Rejected applications older than 90 days", table: "partner_applications", filter: (q) => q.eq("status", "rejected").lt("created_at", new Date(Date.now() - 90 * 86400000).toISOString()) },
    { id: "sold_listings_old", label: "Sold marketplace items older than 60 days", table: "marketplace_listings", filter: (q) => q.eq("status", "sold").lt("created_at", new Date(Date.now() - 60 * 86400000).toISOString()) },
  ];

  async function loadCounts() {
    setLoading(true);
    const results = {};
    for (const t of tasks) {
      const { count } = await t.filter(supabase.from(t.table).select("*", { count: "exact", head: true }));
      results[t.id] = count || 0;
    }
    setCounts(results);
    const { count: rideCount } = await supabase.from("rides").select("*", { count: "exact", head: true }).lt("created_at", new Date(Date.now() - 86400000).toISOString());
    setOldRidesCount(rideCount || 0);
    setLoading(false);
  }
  useEffect(() => { loadCounts(); }, []);

  async function runRidePurge() {
    setCleaning("old_rides");
    setDone("");
    const { error } = await supabase.rpc("purge_old_rides");
    if (!error) {
      await supabase.from("audit_logs").insert({ action: "data_cleanup", target_table: "rides", target_label: "Rolled rides older than 24h into daily stats", performed_by: "admin" });
      setDone("old_rides");
    }
    setCleaning(null);
    loadCounts();
  }

  async function runCleanup(task) {
    setCleaning(task.id);
    setDone("");
    const { error } = await task.filter(supabase.from(task.table).delete());
    if (!error) {
      await supabase.from("audit_logs").insert({ action: "data_cleanup", target_table: task.table, target_label: task.label, performed_by: "admin" });
      setDone(task.id);
    }
    setCleaning(null);
    loadCounts();
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="Data Cleanup" onBack={goBack} />
      <div className="px-5 mb-4">
        <p className="text-xs" style={{ color: MUTE }}>Remove old, resolved, or stale records to keep your database tidy. These actions can't be undone.</p>
      </div>
      <div className="px-5 mb-2">
        <div className="rounded-xl px-4 py-3" style={{ background: "rgba(217,166,83,0.08)", border: `1px solid ${GOLD}` }}>
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-sm font-semibold">Rides older than 24 hours</p>
              <p className="text-[11px] mt-0.5" style={{ color: FAINT }}>{loading ? "…" : `${oldRidesCount} ride${oldRidesCount !== 1 ? "s" : ""}`} · rolled into daily totals automatically at 3 AM, or tap to run now</p>
            </div>
            <button
              onClick={runRidePurge}
              disabled={cleaning === "old_rides" || oldRidesCount === 0}
              className="px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0"
              style={{ background: oldRidesCount === 0 ? BORDER : GOLD, color: oldRidesCount === 0 ? "#5C736D" : BG }}
            >
              {cleaning === "old_rides" ? "Rolling up…" : done === "old_rides" ? "Done ✓" : "Roll up now"}
            </button>
          </div>
          <button onClick={() => navigate("admin_ride_stats")} className="text-[11px] underline" style={{ color: GOLD }}>View daily & monthly ride stats →</button>
        </div>
      </div>
      <div className="px-5 flex flex-col gap-2">
        {tasks.map((t) => (
          <div key={t.id} className="rounded-xl px-4 py-3 flex items-center justify-between" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <div>
              <p className="text-sm font-semibold">{t.label}</p>
              <p className="text-[11px] mt-0.5" style={{ color: FAINT }}>{loading ? "…" : `${counts[t.id] ?? 0} record${(counts[t.id] ?? 0) !== 1 ? "s" : ""}`}</p>
            </div>
            <button
              onClick={() => runCleanup(t)}
              disabled={cleaning === t.id || (counts[t.id] ?? 0) === 0}
              className="px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0"
              style={{ background: (counts[t.id] ?? 0) === 0 ? BORDER : "rgba(192,117,91,0.14)", color: (counts[t.id] ?? 0) === 0 ? "#5C736D" : "#C0755B" }}
            >
              {cleaning === t.id ? "Clearing…" : done === t.id ? "Cleared ✓" : "Clear"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- ADMIN SECURITY ---------- */
function AdminSecurity({ goBack }) {
  const measures = [
    { title: "Personal data protection", detail: "Emails, Iqama numbers, and account IDs are blocked from public/anonymous access at the database level — only logged-in accounts can read their own full profile." },
    { title: "Row-level security", detail: "Every table enforces database-level access rules (RLS), not just app-level checks, so data can't be pulled directly even by bypassing the app." },
    { title: "Secure authentication", detail: "Real email/password accounts via Supabase Auth, with sessions that persist safely and mobile/username login resolved through a protected lookup function — never a raw table query." },
    { title: "Driver verification workflow", detail: "New drivers submit an application for review before gaining account access. Verified badge and document checks are admin-controlled." },
    { title: "Account moderation", detail: "Drivers and passengers can be warned, blocked, or unblocked from the admin panel, with automatic notifications sent to the affected account." },
    { title: "Audit trail", detail: "Key admin actions are logged with a timestamp so there's a record of what changed and when." },
  ];
  return (
    <div style={{ color: TEXT }}>
      <Header title="Security" onBack={goBack} />
      <div className="px-5 flex flex-col gap-2">
        {measures.map((m) => (
          <div key={m.title} className="rounded-xl px-4 py-3 flex items-start gap-3" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <Shield size={15} color={GREEN} className="mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold">{m.title}</p>
              <p className="text-[11px] mt-1" style={{ color: FAINT }}>{m.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminBroadcast({ goBack }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState("all");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const can = title.trim();

  async function send() {
    setSending(true);
    await supabase.from("notifications").insert({
      recipient_type: audience,
      recipient_phone: null,
      title,
      body,
    });
    setSending(false);
    setSent(true);
  }

  return (
    <div style={{ color: TEXT }}>
      <Header title="Send announcement" onBack={goBack} />
      <div className="px-5">
        {!sent ? (
          <div className="flex flex-col gap-3">
            <p className="text-xs" style={{ color: MUTE }}>This appears in the notification bell for everyone in the audience you pick.</p>
            <div className="rounded-xl px-4 py-1" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <select value={audience} onChange={(e) => setAudience(e.target.value)} className="bg-transparent outline-none text-sm w-full py-3" style={{ color: TEXT }}>
                <option value="all" style={{ background: CARD }}>Everyone (passengers & drivers)</option>
                <option value="driver" style={{ background: CARD }}>All drivers only</option>
              </select>
            </div>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (e.g. Eid holiday hours)" className="rounded-xl px-4 py-3 text-sm outline-none" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }} />
            <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Message (optional)" rows={3} className="rounded-xl px-4 py-3 text-sm outline-none resize-none" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }} />
            <button onClick={send} disabled={!can || sending} className="w-full rounded-full py-3 text-sm font-semibold mt-1" style={{ background: can ? GOLD : BORDER, color: can ? BG : "#5C736D" }}>
              {sending ? "Sending…" : "Send announcement"}
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center text-center py-8">
            <CheckCircle2 size={44} color={GREEN} />
            <h2 className="mt-4 text-lg font-semibold">Announcement sent</h2>
            <button onClick={() => { setSent(false); setTitle(""); setBody(""); }} className="w-full max-w-xs mt-6 rounded-full py-3 text-sm font-semibold" style={{ background: GOLD, color: BG }}>Send another</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- ADMIN OVERVIEW (sidebar-style dashboard) ---------- */
const ADMIN_SECTIONS = [
  { id: "drivers", label: "Drivers", table: "drivers", icon: Car },
  { id: "rides", label: "Rides", table: "rides", icon: Route },
  { id: "ratings", label: "Ratings", table: "ratings", icon: Star },
  { id: "reports", label: "Reports", table: "reports", icon: Flag },
  { id: "crash_reports", label: "Errors", table: "crash_reports", icon: Zap },
  { id: "passengers", label: "Passengers", table: "passengers", icon: Users },
  { id: "partner_applications", label: "Applications", table: "partner_applications", icon: Briefcase },
  { id: "messages", label: "Messages", table: "messages", icon: MessageCircle },
  { id: "companies", label: "Companies", table: "companies", icon: Briefcase },
  { id: "marketplace_listings", label: "Marketplace", table: "marketplace_listings", icon: ShoppingBag },
  { id: "rental_listings", label: "Car Listings", table: "rental_listings", icon: Key },
  { id: "restaurants", label: "Restaurants", table: "restaurants", icon: UtensilsCrossed },
  { id: "jobs", label: "Jobs", table: "jobs", icon: Briefcase },
  { id: "rental_bookings", label: "Rentals", table: "rental_bookings", icon: Key },
  { id: "food_orders", label: "Food Orders", table: "food_orders", icon: UtensilsCrossed },
  { id: "logistics_parcels", label: "Logistics", table: "logistics_parcels", icon: Truck },
  { id: "fleet_vehicles", label: "Fleet", table: "fleet_vehicles", icon: Car },
  { id: "fleet_routes", label: "Fleet Routes", table: "fleet_routes", icon: MapPin },
  { id: "stores", label: "Stores", table: "stores", icon: ShoppingBag },
  { id: "store_orders", label: "Store Orders", table: "store_orders", icon: ShoppingBag },
  { id: "logistics_companies", label: "Cargo Companies", table: "logistics_companies", icon: Truck },
  { id: "agents", label: "Agents", table: "agents", icon: Users2 },
  { id: "call_logs", label: "Calls", table: "call_logs", icon: PhoneCall },
  { id: "violations", label: "Violations", table: "violations", icon: Shield },
  { id: "audit_logs", label: "Audit Logs", table: "audit_logs", icon: Package },
];

function AdminOverview({ navigate, goBack, onLogout }) {
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [traffic, setTraffic] = useState(null);
  const [trafficLoading, setTrafficLoading] = useState(true); const [byCountry,setByCountry]=useState(null);

  useEffect(() => {
    async function loadCounts() {
      const results = {};
      for (const s of ADMIN_SECTIONS) {
        const { count } = await supabase.from(s.table).select("*", { count: "exact", head: true });
        results[s.id] = count || 0;
      }
      setCounts(results);
      setLoading(false);
    }
    loadCounts();
  }, []);

  useEffect(() => {
    async function loadTraffic() {
      const since7 = new Date(Date.now() - 7 * 86400000).toISOString();
      const { data } = await supabase.from("analytics_events").select("page, session_id, created_at").gte("created_at", since7);
      const rows = data || [];
      const totalVisits = rows.length;
      const uniqueVisitors = new Set(rows.map((r) => r.session_id)).size;
      const days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(Date.now() - (6 - i) * 86400000);
        return d.toISOString().slice(0, 10);
      });
      const dailyCounts = days.map((day) => rows.filter((r) => r.created_at.slice(0, 10) === day).length);
      const dayLabels = days.map((day) => new Date(day).toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2));
      const pageCounts = {};
      rows.forEach((r) => { pageCounts[r.page] = (pageCounts[r.page] || 0) + 1; });
      const topPages = Object.entries(pageCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
      const liveNow=new Set(rows.filter(r=>Date.now()-new Date(r.created_at)<30*60000).map(r=>r.session_id)).size; const dailyVisitors=days.map(day=>new Set(rows.filter(r=>r.created_at.slice(0,10)===day).map(r=>r.session_id)).size); setTraffic({ totalVisits, uniqueVisitors, dailyCounts, dayLabels, topPages, liveNow, dailyVisitors, days });
      setTrafficLoading(false);
    }
    loadTraffic();
  }, []);

  const [adminCountry,setAdminCountry]=useState(getSelectedCountry());
  useEffect(()=>{ (async()=>{ const tables=[["jobs",["location","company"],"Jobs"],["restaurants",["city","address","name"],"Food"],["marketplace_listings",["location"],"Marketplace"],["rental_listings",["city","branch","address","provider"],"Rentals"],["logistics_companies",["city","address","service_area"],"Cargo"],["stores",["city","address"],"Stores"],["companies",["city","address","service_area"],"Transport"]];
    const out={}; GULF_COUNTRIES.forEach(c=>out[c.id]={id:c.id,name:c.name,currency:c.currency,cities:c.cities,total:0,parts:{Jobs:0,Food:0,Marketplace:0,Rentals:0,Cargo:0,Stores:0,Transport:0}});
    for(const [t,cols,label] of tables){ let q=supabase.from(t).select("*").limit(1000); if(t!=="companies") q=q.eq("status","active"); const {data}=await q;
      (data||[]).forEach(r=>{ let id=null; for(const col of cols){ id=inferCountry(r[col]); if(id) break; } id=id||"SA"; if(out[id]){ out[id].total++; out[id].parts[label]++; } }); }
    setByCountry(Object.values(out)); })(); },[]);
  const viewLocal=(countryId,screen)=>{ setSelectedCountry(countryId); setAdminCountry(countryId); navigate(screen); };
  return (
    <div style={{ color: TEXT }}>
      <div className="flex items-center justify-between px-5 sm:px-8 pt-6 pb-4">
        <div className="flex items-center gap-3">
          <button onClick={goBack} className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: CARD }}>
            <ArrowLeft size={17} color={TEXT} />
          </button>
          <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 20, fontWeight: 700, color: TEXT }}>Admin dashboard</h1>
        </div>
        <button onClick={onLogout} className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-full" style={{ background: CARD, border: `1px solid ${BORDER}`, color: "#C0755B" }}>
          <LogOut size={13} /> Log out
        </button>
      </div>

      <div className="px-5 sm:px-8 mb-6 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold mb-1">Platform overview</p>
          <p className="text-[11px]" style={{ color: FAINT }}>Live stats across all modules</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => navigate("notifications")} aria-label="Notifications" className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <Bell size={15} color={TEXT} />
          </button>
          <button onClick={() => navigate("admin_analytics")} className="flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-full shrink-0" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }}>
            <Zap size={13} /> Analytics
          </button>
          <button onClick={() => navigate("admin_ride_chats")} className="flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-full shrink-0" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }}>
            <MessageCircle size={13} /> Chats
          </button>
          <button onClick={() => navigate("admin_support_inbox")} className="flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-full shrink-0" style={{ background: CARD, border: `1px solid ${GOLD}`, color: GOLD }}>
            <HelpCircle size={13} /> Support
          </button>
          <button onClick={() => navigate("admin_security")} className="flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-full shrink-0" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }}>
            <Shield size={13} /> Security
          </button>
          <button onClick={() => navigate("admin_data_cleanup")} className="flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-full shrink-0" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }}>
            <RefreshCw size={13} /> Data Cleanup
          </button>
          <button onClick={() => navigate("admin_earnings")} className="flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-full shrink-0" style={{ background: CARD, border: `1px solid ${BORDER}`, color: TEXT }}>
            <Wallet size={13} /> Earnings
          </button>
          <button onClick={() => navigate("admin_broadcast")} className="flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-full shrink-0" style={{ background: GOLD, color: BG }}>
            <Bell size={13} /> Announce
          </button>
        </div>
      </div>

      <div className="px-5 sm:px-8 grid grid-cols-2 sm:grid-cols-3 gap-3">
        {ADMIN_SECTIONS.map((s) => {
          const Icon = s.icon;
          return (
            <button key={s.id} onClick={() => navigate(`admin_${s.id}`)} className="text-left rounded-2xl px-4 py-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs" style={{ color: FAINT }}>{s.label}</p>
                <Icon size={16} color={GOLD} />
              </div>
              <p className="text-2xl font-semibold" style={{ color: GOLD }}>{loading ? "…" : counts[s.id] ?? 0}</p>
            </button>
          );
        })}
      </div>

      <div className="px-5 sm:px-8 mt-8 mb-3">
        <p className="text-sm font-semibold mb-1">Country dashboards — admin only</p>
        <p className="text-[11px]" style={{ color: FAINT }}>Separate dashboard for every Gulf country, same like Saudi Arabia. Users see only their own country. You (Admin) can open every country and view its local pages.</p>
      </div>
      <div className="px-5 sm:px-8 flex gap-2 flex-wrap mb-3">
        {GULF_COUNTRIES.map(c=>(
          <button key={c.id} onClick={()=>setAdminCountry(c.id)} className="px-3.5 py-2 rounded-full text-xs font-semibold" style={{ background: adminCountry===c.id?GOLD:CARD, color: adminCountry===c.id?BG:TEXT, border: `1px solid ${adminCountry===c.id?GOLD:BORDER}` }}>{c.name}</button>))}
      </div>
      <div className="px-5 sm:px-8 grid grid-cols-2 sm:grid-cols-3 gap-3">
        {(byCountry||GULF_COUNTRIES.map(c=>({id:c.id,name:c.name,total:"…",parts:{}}))).map(c=>(
          <button key={c.id} onClick={()=>setAdminCountry(c.id)} className="text-left rounded-2xl px-4 py-4" style={{ background: CARD, border: `1px solid ${adminCountry===c.id?GOLD:BORDER}` }}>
            <p className="text-xs" style={{ color: FAINT }}>{c.name} dashboard</p>
            <p className="text-2xl font-semibold mt-1" style={{ color: GOLD }}>{c.total}</p>
            <p className="text-[10px]" style={{ color: FAINT }}>active listings</p>
          </button>))}
      </div>
      {(()=>{ const c=(byCountry||[]).find(x=>x.id===adminCountry); const meta=GULF_COUNTRIES.find(x=>x.id===adminCountry);
        const pages=[["Home","home"],["Jobs","jobs"],["Food","food"],["Rentals","rentals"],["Cargo","logistics"],["Marketplace","market"]];
        return (
        <div className="px-5 sm:px-8 mt-4">
          <div className="rounded-2xl px-4 py-4" style={{ background: CARD, border: `1px solid ${GOLD}` }}>
            <p className="text-base font-bold">{meta.name} dashboard</p>
            <p className="text-[11px] mt-0.5" style={{ color: FAINT }}>Currency {meta.currency} · Cities: {meta.cities.slice(0,8).join(", ")}{meta.cities.length>8?"…":""}</p>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-3">
              {["Jobs","Food","Rentals","Cargo","Marketplace","Stores","Transport"].map(k=>(
                <div key={k} className="rounded-xl px-3 py-3 text-center" style={{ background: BG, border: `1px solid ${BORDER}` }}>
                  <p className="text-lg font-semibold" style={{ color: GOLD }}>{c?c.parts[k]:"…"}</p>
                  <p className="text-[10px]" style={{ color: FAINT }}>{k}</p>
                </div>))}
            </div>
            <p className="text-xs font-semibold mt-4 mb-2">View {meta.name} local pages (admin access)</p>
            <div className="flex gap-2 flex-wrap">
              {pages.map(([label,screen])=>(
                <button key={screen} onClick={()=>viewLocal(adminCountry,screen)} className="px-3.5 py-2 rounded-full text-xs font-semibold" style={{ background: GOLD, color: BG }}>{label}</button>))}
            </div>
            <p className="text-[10px] mt-3" style={{ color: FAINT }}>Opening a page switches the app to {meta.name}, so you see exactly what {meta.name} users see. Come back to Admin to open another country.</p>
          </div>
        </div>); })()}
      <div className="px-5 sm:px-8 mt-8 mb-3">
        <p className="text-sm font-semibold mb-1">Analytics</p>
        <p className="text-[11px]" style={{ color: FAINT }}>App traffic, last 7 days</p>
      </div>

      {trafficLoading ? (
        <div className="px-5 sm:px-8 flex justify-center py-8"><SearchingAnimation /></div>
      ) : (
        <div className="px-5 sm:px-8">
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="rounded-2xl px-4 py-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <p className="text-xs" style={{ color: FAINT }}>Live now (30 min)</p><p className="text-2xl font-semibold mt-1" style={{ color: GOLD }}>{traffic.liveNow}</p></div><div className="rounded-2xl px-4 py-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}><p className="text-xs" style={{ color: FAINT }}>Total Visits</p>
              <p className="text-2xl font-semibold mt-1" style={{ color: GOLD }}>{traffic.totalVisits}</p>
            </div>
            <div className="rounded-2xl px-4 py-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
              <p className="text-xs" style={{ color: FAINT }}>Unique Visitors</p>
              <p className="text-2xl font-semibold mt-1" style={{ color: GOLD }}>{traffic.uniqueVisitors}</p>
            </div>
          </div>

          <div className="rounded-2xl px-4 py-4 mb-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-xs mb-3" style={{ color: FAINT }}>Persons per day (1 week)</p>{traffic.days.map((d,i)=>(<div key={d} className="flex justify-between text-xs py-1"><span>{d}</span><b style={{color:GOLD}}>{traffic.dailyVisitors[i]} persons</b></div>))}<p className="text-xs mb-3 mt-3" style={{ color: FAINT }}>Visits per day</p>
            <div className="flex items-end gap-2" style={{ height: 90 }}>
              {traffic.dailyCounts.map((v, i) => {
                const max = Math.max(...traffic.dailyCounts, 1);
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div className="w-full rounded-t-md" style={{ height: `${Math.max((v / max) * 70, 3)}px`, background: GOLD }} />
                    <p className="text-[9px]" style={{ color: FAINT }}>{traffic.dayLabels[i]}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl px-4 py-4 mb-4" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
            <p className="text-xs mb-3" style={{ color: FAINT }}>Page Traffic</p>
            {traffic.topPages.length === 0 ? (
              <p className="text-xs" style={{ color: FAINT }}>No visits recorded yet.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {traffic.topPages.map(([page, count]) => (
                  <div key={page} className="flex items-center justify-between">
                    <p className="text-xs" style={{ color: TEXT }}>{page}</p>
                    <p className="text-xs font-semibold" style={{ color: GOLD }}>{count}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="h-10" />
    </div>
  );
}

/* ---------- APP ROOT ---------- */
const TAB_SCREENS = ["home", "activity", "wallet", "profile", "driver"];

export default function SayyaraDriveApp() {
  const isAdminLink = typeof window !== "undefined" && window.location.search.includes("owner2026");
  const PUBLIC_PATHS = { "/jobs": "jobs", "/rentals": "rentals", "/cargo": "logistics", "/transport": "logistics", "/food": "food", "/marketplace": "market", "/terms": "terms", "/privacy": "privacy", "/contact": "contact" };
  const initialPublicScreen = typeof window !== "undefined" ? PUBLIC_PATHS[window.location.pathname.replace(/\/+$/, "") || "/"] : null;
  const [history, setHistory] = useState([isAdminLink ? "admin_login" : (initialPublicScreen || "welcome")]);
  const [currentDriver, setCurrentDriver] = useState(null);
  const [activeFriendChat, setActiveFriendChat] = useState(null);
  const [currentCompany, setCurrentCompany] = useState(null);
  const [currentStore, setCurrentStore] = useState(null);
  const [currentBusiness, setCurrentBusiness] = useState(null);
  const [currentListings, setCurrentListings] = useState(null);
  const [currentAgent, setCurrentAgent] = useState(null);
  const [isOffline, setIsOffline] = useState(typeof navigator !== "undefined" ? !navigator.onLine : false);
  useEffect(() => {
    function handleOnline() { setIsOffline(false); }
    function handleOffline() { setIsOffline(true); }
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);
  const [currentAdmin, setCurrentAdmin] = useState(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  // Register the service worker unconditionally on load. This is required
  // (along with the manifest) for Chrome/Android to consider the app
  // installable — previously it only registered once a user opted into push
  // notifications, so most visitors never got an install prompt at all.
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  const [lang, setLangRaw] = useState(() => {
    try { return localStorage.getItem("sayyara_lang") || "en"; } catch (e) { return "en"; }
  });
  function setLang(code) {
    setLangRaw(code);
    try { localStorage.setItem("sayyara_lang", code); } catch (e) {}
  }
  const screen = history[history.length - 1];

  // App-wide crash reporting — catches real errors, no third-party service needed
  useEffect(() => {
    function reportCrash(message, stack) {
      supabase.from("crash_reports").insert({
        message: String(message).slice(0, 500),
        stack: stack ? String(stack).slice(0, 2000) : null,
        url: window.location.href,
        user_agent: navigator.userAgent,
      }).then(() => {});
    }
    function onError(event) {
      reportCrash(event.message, event.error?.stack);
    }
    function onRejection(event) {
      reportCrash(`Unhandled promise rejection: ${event.reason?.message || event.reason}`, event.reason?.stack);
    }
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  // Lightweight performance monitoring — logs how long the app took to become interactive
  useEffect(() => {
    try {
      const nav = performance.getEntriesByType("navigation")[0];
      const loadTimeMs = nav ? Math.round(nav.loadEventEnd - nav.startTime) : Math.round(performance.now());
      if (loadTimeMs > 0 && loadTimeMs < 60000) {
        supabase.from("performance_logs").insert({ load_time_ms: loadTimeMs, screen: "app_start" }).then(() => {});
      }
    } catch (e) { /* performance API not available */ }
  }, []);

  const t = (key) => TRANSLATIONS[lang][key] || key;

  useEffect(() => {
    async function restoreSession() {
      // A password-recovery link lands here with #...type=recovery in the URL.
      // That still creates a valid session, so without this check the normal
      // "already logged in" redirect below would race with it and win,
      // sending the person to their dashboard instead of the reset screen.
      const isRecoveryLink = typeof window !== "undefined" && window.location.hash.includes("type=recovery");
      if (isRecoveryLink) {
        setHistory(["reset_password"]);
        setSessionChecked(true);
        return;
      }
      if (initialPublicScreen && !isAdminLink) { setSessionChecked(true); return; }
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user?.email) {
          const email = session.user.email;
          const { data: adminRow } = await supabase.from("admins").select("*").eq("email", email.trim().toLowerCase()).maybeSingle();
          if (adminRow) {
            setCurrentAdmin(adminRow);
            setHistory(["admin"]);
          } else {
            const { data: driverRow } = await supabase.from("drivers").select("*").eq("auth_user_id", session.user.id).maybeSingle();
            if (driverRow) {
              setCurrentDriver({ email, type: "driver", profile: driverRow });
              setHistory(["driver"]);
            } else {
              const { data: passengerRow } = await supabase.from("passengers").select("*").eq("auth_user_id", session.user.id).maybeSingle();
              if (passengerRow) {
                setCurrentDriver({ email, type: "passenger", profile: passengerRow });
                setHistory(["home"]);
              } else {
                const { data: companyRow } = await supabase.from("companies").select("*").eq("auth_user_id", session.user.id).maybeSingle();
                if (companyRow) {
                  setCurrentCompany({ email, profile: companyRow });
                  setHistory(["company_dashboard"]);
                } else {
                  const { data: restaurantRow } = await supabase.from("restaurants").select("*").eq("auth_user_id", session.user.id).maybeSingle();
                  if (restaurantRow) {
                    setCurrentBusiness({ email, profile: restaurantRow, table: "restaurants", nameField: "name" });
                    setHistory(["restaurant_dashboard"]);
                  } else {
                    const { data: logisticsRow } = await supabase.from("logistics_companies").select("*").eq("auth_user_id", session.user.id).maybeSingle();
                    if (logisticsRow) {
                      setCurrentBusiness({ email, profile: logisticsRow, table: "logistics_companies", nameField: "company_name" });
                      setHistory(["cargo_company_dashboard"]);
                    } else {
                      const { data: agentRow } = await supabase.from("agents").select("*").eq("auth_user_id", session.user.id).maybeSingle();
                      if (agentRow) {
                        setCurrentAgent(agentRow);
                        setHistory(["agent_dashboard"]);
                      } else {
                        // Signed in (e.g. via Google) but no profile row exists yet in any
                        // table — this is a first-time Google sign-in that still needs a
                        // mobile number and (for drivers) Iqama/vehicle details.
                        const signedInWithGoogle = (session.user.app_metadata?.provider === "google")
                          || (session.user.identities || []).some((i) => i.provider === "google");
                        if (signedInWithGoogle) {
                          setHistory(["complete_profile"]);
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      } catch (e) { /* no active session, stay logged out */ }
      setSessionChecked(true);
    }
    restoreSession();
  }, []);

  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setHistory(["reset_password"]);
      }
    });
    return () => authListener?.subscription?.unsubscribe();
  }, []);

  function driverLogout() {
    supabase.auth.signOut();
    setCurrentDriver(null);
    setHistory(["welcome"]);
  }

  function companyLogout() {
    supabase.auth.signOut();
    setCurrentCompany(null);
    setHistory(["welcome"]);
  }

  function storeLogout() {
    supabase.auth.signOut();
    setCurrentStore(null);
    setHistory(["welcome"]);
  }

  function businessLogout() {
    supabase.auth.signOut();
    setCurrentBusiness(null);
    setHistory(["welcome"]);
  }

  function navigate(next) {
    if (TAB_SCREENS.includes(next)) setHistory([next]);
    else setHistory((h) => [...h, next]);
    const publicPath = Object.keys(PUBLIC_PATHS).find((path) => PUBLIC_PATHS[path] === next);
    if (publicPath && typeof window !== "undefined") window.history.pushState({}, "", publicPath);
    if (next === "welcome" && typeof window !== "undefined") window.history.pushState({}, "", "/");
    logPageView(next);
  }
  function goBack() {
    if (history.length <= 1) {
      setHistory(["welcome"]);
      if (typeof window !== "undefined") window.history.pushState({}, "", "/");
      return;
    }
    setHistory((h) => h.slice(0, -1));
  }
  useEffect(() => { logPageView(history[0]); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const isTab = TAB_SCREENS.includes(screen);

  const SCREEN_MAP = {
    welcome: <WelcomeScreen navigate={navigate} lang={lang} setLang={setLang} />,
    terms: <LegalScreen goBack={goBack} type="terms" />,
    privacy: <LegalScreen goBack={goBack} type="privacy" />,
    contact: <LegalScreen goBack={goBack} type="contact" />,
    auth_choice: <AuthChoiceScreen goBack={goBack} navigate={navigate} />,
    register_choice: <RegisterChoiceScreen goBack={goBack} navigate={navigate} />,
    home: <Home navigate={navigate} lang={lang} setLang={setLang} t={t} currentDriver={currentDriver} driverLogout={driverLogout} />,
    ride: <BookRide goBack={goBack} lang={lang} t={t} currentDriver={currentDriver} />,
    driver: <DriverApp goBack={goBack} navigate={navigate} currentDriver={currentDriver} lang={lang} t={t} />,
    driver_profile: <DriverProfile goBack={goBack} navigate={navigate} currentDriver={currentDriver} onLogout={driverLogout} />,
    driver_edit_profile: <DriverEditProfile goBack={goBack} currentDriver={currentDriver} setCurrentDriver={setCurrentDriver} />,
    driver_trips: <DriverTripHistory goBack={goBack} currentDriver={currentDriver} />,
    driver_documents: <DriverDocuments goBack={goBack} currentDriver={currentDriver} />,
    notifications: <NotificationsScreen goBack={goBack} currentDriver={currentDriver} currentAdmin={currentAdmin} />,
    friends: <FriendsListScreen goBack={goBack} navigate={navigate} setActiveFriendChat={setActiveFriendChat} />,
    friend_chat: <FriendChatScreen goBack={goBack} activeFriendChat={activeFriendChat} />,
    driver_messages: <DriverMessages goBack={goBack} currentDriver={currentDriver} />,
    push_settings: <PushSettings goBack={goBack} currentDriver={currentDriver} />,
    airport: <BookRide goBack={goBack} lang={lang} t={t} currentDriver={currentDriver} />,
    intercity: <BookRide goBack={goBack} lang={lang} t={t} currentDriver={currentDriver} />,
    rentals: <CarRental goBack={goBack} navigate={navigate} />,
    market: <Marketplace goBack={goBack} navigate={navigate} />,
    food: <FoodDelivery goBack={goBack} navigate={navigate} />,
    logistics: <Logistics goBack={goBack} navigate={navigate} currentDriver={currentDriver} />,
    jobs: <JobsPortal goBack={goBack} navigate={navigate} />,
    profile: <Profile goBack={goBack} navigate={navigate} currentDriver={currentDriver} driverLogout={driverLogout} />,
    safety_center: <SafetyCenter goBack={goBack} navigate={navigate} />,
    activity: <MyActivity goBack={goBack} currentDriver={currentDriver} />,
    wallet: <WalletTab goBack={goBack} currentDriver={currentDriver} navigate={navigate} />,
    admin: currentAdmin ? <AdminOverview navigate={navigate} goBack={goBack} onLogout={() => { supabase.auth.signOut(); setCurrentAdmin(null); navigate("welcome"); }} /> : <AdminLogin goBack={goBack} navigate={navigate} onLoggedIn={setCurrentAdmin} />,
    register_driver: <PartnerRegister goBack={goBack} type="driver" />,
    register_rental: <PartnerRegister goBack={goBack} type="rental_owner" />,
    register_seller: <PartnerRegister goBack={goBack} type="seller" />,
    register_store: <StoreRegister goBack={goBack} navigate={navigate} onLoggedIn={setCurrentStore} />,
    store_login: <StoreLoginScreen goBack={goBack} navigate={navigate} onLoggedIn={setCurrentStore} />,
    store_dashboard: <StoreDashboard goBack={goBack} navigate={navigate} currentStore={currentStore} onLogout={storeLogout} />,
    post_marketplace_item: <PostMarketplaceItem goBack={goBack} navigate={navigate} onLoggedIn={setCurrentStore} />,
    register_food: <PartnerRegister goBack={goBack} type="food_partner" />,
    register_logistics: <PartnerRegister goBack={goBack} type="logistics_partner" />,
    register_logistics_company: <PartnerRegister goBack={goBack} type="logistics_company" />,
    register_fleet: <PartnerRegister goBack={goBack} type="fleet_owner" />,
    register_agent: <PartnerRegister goBack={goBack} type="agent" />,
    agent_login: <AgentLoginScreen goBack={goBack} navigate={navigate} onLoggedIn={setCurrentAgent} />,
    agent_dashboard: <AgentDashboard goBack={goBack} currentAgent={currentAgent} onLogout={() => { supabase.auth.signOut(); setCurrentAgent(null); navigate("home"); }} />,
    restaurant_login: <BusinessLoginScreen goBack={goBack} navigate={navigate} businessType="restaurant" onLoggedIn={setCurrentBusiness} />,
    restaurant_dashboard: <BusinessDashboard goBack={goBack} navigate={navigate} currentBusiness={currentBusiness} onLogout={businessLogout} />,
    cargo_company_login: <BusinessLoginScreen goBack={goBack} navigate={navigate} businessType="logistics_company" onLoggedIn={setCurrentBusiness} />,
    cargo_company_dashboard: <BusinessDashboard goBack={goBack} navigate={navigate} currentBusiness={currentBusiness} onLogout={businessLogout} />,
    car_owner_login: <BusinessLoginScreen goBack={goBack} navigate={navigate} businessType="car_owner" onLoggedIn={setCurrentListings} />,
    employer_login: <BusinessLoginScreen goBack={goBack} navigate={navigate} businessType="employer" onLoggedIn={setCurrentListings} />,
    my_listings: <MyListingsScreen goBack={goBack} currentListings={currentListings} />,
    driver_login: <AuthScreen goBack={goBack} type="driver" navigate={navigate} onLoggedIn={setCurrentDriver} />,
    company_login: <CompanyAuthScreen goBack={goBack} navigate={navigate} onLoggedIn={setCurrentCompany} />,
    company_dashboard: <CompanyDashboard goBack={goBack} navigate={navigate} currentCompany={currentCompany} onLogout={companyLogout} />,
    reset_password: <ResetPassword navigate={navigate} />,
    passenger_login: <AuthScreen goBack={goBack} type="passenger" navigate={navigate} onLoggedIn={setCurrentDriver} />,
    complete_profile: <CompleteProfile type={(typeof window !== "undefined" && localStorage.getItem("sayyara_google_signup_type")) || "passenger"} navigate={navigate} onLoggedIn={setCurrentDriver} />,
    admin_login: <AdminLogin goBack={goBack} navigate={navigate} onLoggedIn={setCurrentAdmin} />,
    admin_drivers: <AdminListPage goBack={goBack} title="Drivers" table="drivers" showDriverActions deletable columns={[{key:"full_name",label:"Name"},{key:"iqama_number",label:"Iqama"},{key:"vehicle_number",label:"Vehicle"},{key:"mobile_number",label:"Mobile"},{key:"city_type",label:"City type"}]} />,
    admin_passengers: <AdminListPage goBack={goBack} title="Passengers" table="passengers" passengerActions columns={[{key:"full_name",label:"Name"},{key:"mobile_number",label:"Mobile"}]} />,
    admin_rides: <AdminListPage goBack={goBack} navigate={navigate} title="Rides" table="rides" deletable columns={[{key:"ride_type",label:"Type"},{key:"pickup_label",label:"Pickup"},{key:"dropoff_label",label:"Dropoff"},{key:"city",label:"City"},{key:"status",label:"Status"}]} />,
    admin_ratings: <AdminListPage goBack={goBack} title="Ratings & Reviews" table="ratings" deletable columns={[{key:"target_label",label:"About"},{key:"rating_type",label:"Type"},{key:"rating",label:"Stars"},{key:"review",label:"Review"},{key:"reviewer_name",label:"By"}]} />,
    admin_crash_reports: <AdminListPage goBack={goBack} title="Errors" table="crash_reports" deletable columns={[{key:"message",label:"Error"},{key:"url",label:"Page"},{key:"user_agent",label:"Device"}]} />,
    admin_reports: <AdminListPage goBack={goBack} title="Reports" table="reports" deletable resolveToggle columns={[{key:"reference_title",label:"Listing"},{key:"context",label:"Section"},{key:"reason",label:"Reason"}]} />,
    admin_companies: <AdminListPage goBack={goBack} title="Companies" table="companies" deletable blockable companyActions columns={[{key:"name",label:"Name"},{key:"cr_number",label:"CR Number"},{key:"contact_name",label:"Contact"},{key:"mobile_number",label:"Mobile"},{key:"email",label:"Email"}]} />,
    admin_rental_listings: <AdminListPage goBack={goBack} title="Car Listings" table="rental_listings" deletable blockable columns={[{key:"model",label:"Model"},{key:"owner_name",label:"Owner"},{key:"owner_phone",label:"Phone"},{key:"city",label:"City"},{key:"price_per_day",label:"Price/day"}]} />,
    admin_audit_logs: <AdminListPage goBack={goBack} title="Audit Logs" table="audit_logs" columns={[{key:"action",label:"Action"},{key:"target_label",label:"Target"},{key:"performed_by",label:"By"},{key:"target_table",label:"Table"}]} />,
    admin_call_logs: <AdminListPage goBack={goBack} title="Calls" table="call_logs" deletable columns={[{key:"caller_name",label:"Caller"},{key:"callee_name",label:"Callee"},{key:"connected",label:"Connected"},{key:"duration_seconds",label:"Duration (s)"}]} />,
    admin_fleet_routes: <AdminListPage goBack={goBack} title="Fleet Routes" table="fleet_routes" deletable blockable columns={[{key:"route_name",label:"Route"},{key:"from_city",label:"From"},{key:"to_city",label:"To"}]} />,
    admin_data_cleanup: <AdminDataCleanup goBack={goBack} navigate={navigate} />,
    admin_ride_stats: <AdminRideStats goBack={goBack} />,
    admin_security: <AdminSecurity goBack={goBack} />,
    admin_marketplace_listings: <AdminListPage goBack={goBack} title="Marketplace" table="marketplace_listings" deletable statusToggle columns={[{key:"title",label:"Title"},{key:"seller_name",label:"Seller"},{key:"price",label:"Price"},{key:"category",label:"Category"},{key:"location",label:"Location"}]} addFields={[{key:"title",label:"Title",required:true},{key:"price",label:"Price (local currency)",required:true},{key:"category",label:"Category",type:"select",options:["Cars","Electronics","Furniture","Fashion","Spare parts","Other"],required:true},{key:"location",label:"City, Country (e.g. Doha, Qatar)",required:true},{key:"seller_name",label:"Seller name"},{key:"seller_phone",label:"Seller phone"},{key:"condition",label:"Condition (e.g. Excellent, Like New)"},{key:"year",label:"Year (cars only)"},{key:"km",label:"Mileage (cars only)"},{key:"image_url",label:"Image URL (optional)"}]} />,
    admin_restaurants: <AdminListPage goBack={goBack} title="Restaurants" table="restaurants" deletable blockable columns={[{key:"name",label:"Name"},{key:"cuisine",label:"Cuisine"},{key:"city",label:"City"},{key:"hours",label:"Hours"}]} addFields={[{key:"name",label:"Restaurant name",required:true},{key:"cuisine",label:"Cuisine (e.g. Arabic, Fast food)",required:true},{key:"city",label:"City",required:true},{key:"hours",label:"Hours (e.g. 10:00–23:00)"},{key:"food_category",label:"Photo type",type:"select",options:["rice","burger","dessert","pasta","butter-chicken"],required:true}]} />,
    admin_jobs: <AdminListPage goBack={goBack} title="Jobs" table="jobs" deletable blockable columns={[{key:"title",label:"Title"},{key:"company",label:"Company"},{key:"location",label:"Location"},{key:"pay",label:"Pay"}]} addFields={[{key:"title",label:"Job title",required:true},{key:"company",label:"Company name",required:true},{key:"location",label:"City",required:true},{key:"pay",label:"Pay",required:true},{key:"job_type",label:"Type",type:"select",options:["Full-time","Part-time","Flexible","Freelance"]},{key:"phone",label:"Contact phone"},{key:"description",label:"Description"}]} />,
    admin_partner_applications: <AdminListPage goBack={goBack} title="Applications" table="partner_applications" deletable columns={[{key:"full_name",label:"Name"},{key:"type",label:"Type"},{key:"phone",label:"Phone"},{key:"email",label:"Email"},{key:"city",label:"City"},{key:"district",label:"District"},{key:"details",label:"Details"}]} />,
    admin_messages: <AdminListPage goBack={goBack} title="Messages" table="messages" deletable columns={[{key:"sender_name",label:"From"},{key:"sender_phone",label:"Phone"},{key:"context",label:"About"},{key:"reference_title",label:"Reference"},{key:"body",label:"Message"}]} />,
    admin_broadcast: <AdminBroadcast goBack={goBack} />,
    admin_analytics: <AdminAnalytics goBack={goBack} />,
    admin_ride_chats: <AdminRideChats goBack={goBack} />,
    admin_support_inbox: <AdminSupportInbox goBack={goBack} />,
    saudi_news: <SaudiNewsScreen goBack={goBack} />,
    support_chat: <SupportChatScreen goBack={goBack} currentDriver={currentDriver} />,
    admin_rental_bookings: <AdminListPage goBack={goBack} title="Car Rentals" table="rental_bookings" deletable blockable columns={[{key:"renter_name",label:"Renter"},{key:"provider",label:"Company"},{key:"car_model",label:"Car"},{key:"pickup_date",label:"Pickup"},{key:"return_date",label:"Return"},{key:"total_price",label:"Total"}]} />,
    admin_food_orders: <AdminListPage goBack={goBack} title="Food Delivery" table="food_orders" deletable blockable columns={[{key:"restaurant_name",label:"Restaurant"},{key:"customer_name",label:"Customer"},{key:"total",label:"Total"}]} />,
    admin_logistics_parcels: <AdminListPage goBack={goBack} title="Logistics" table="logistics_parcels" deletable blockable columns={[{key:"sender_name",label:"Sender"},{key:"pickup_address",label:"Pickup"},{key:"dropoff_address",label:"Dropoff"}]} />,
    admin_fleet_vehicles: <AdminListPage goBack={goBack} title="Fleet" table="fleet_vehicles" deletable blockable columns={[{key:"plate_number",label:"Plate"},{key:"model",label:"Model"},{key:"driver_name",label:"Driver"}]} />,
    admin_stores: <AdminListPage goBack={goBack} title="Stores" table="stores" deletable blockable columns={[{key:"store_name",label:"Store"},{key:"store_type",label:"Type"},{key:"owner_name",label:"Owner"},{key:"owner_phone",label:"Phone"},{key:"city",label:"City"}]} />,
    admin_store_orders: <AdminListPage goBack={goBack} title="Store Orders" table="store_orders" deletable blockable columns={[{key:"store_name",label:"Store"},{key:"customer_name",label:"Customer"},{key:"customer_phone",label:"Phone"},{key:"total",label:"Total"},{key:"status",label:"Status"}]} />,
    admin_logistics_companies: <AdminListPage goBack={goBack} title="Cargo Companies" table="logistics_companies" deletable blockable columns={[{key:"company_name",label:"Company"},{key:"owner_name",label:"Owner"},{key:"owner_phone",label:"Phone"},{key:"city",label:"City"},{key:"fleet_size",label:"Fleet size"}]} />,
    admin_agents: <AdminListPage goBack={goBack} title="Agents" table="agents" deletable blockable columns={[{key:"full_name",label:"Name"},{key:"referral_code",label:"Code"},{key:"phone",label:"Phone"},{key:"email",label:"Email"},{key:"city",label:"City"},{key:"default_commission_rate",label:"Rate %"}]} />,
    admin_earnings: <AdminEarningsToggle goBack={goBack} />,
    admin_violations: <AdminListPage goBack={goBack} title="Violations" table="violations" deletable columns={[{key:"reason",label:"Reason"},{key:"driver_id",label:"Driver ID"}]} />,
  };

  return (
    <div className="min-h-screen w-full flex justify-center relative" style={{ background: BG, fontFamily: "'Inter', sans-serif" }}>
      {isOffline && (
        <div className="fixed top-0 left-0 right-0 z-[60] flex items-center justify-center gap-2 py-2 text-[12px] font-semibold" style={{ background: "#C0755B", color: "#fff" }}>
          <Zap size={13} /> You're offline — some features may not work until you're back online.
        </div>
      )}
      <div className="fixed inset-0 pointer-events-none z-0 flex justify-center">
        <div className={`w-full relative h-full ${screen === "admin" ? "max-w-6xl" : "max-w-md lg:max-w-5xl"}`}>
          <SkylineBackground opacity={0.25} />
        </div>
      </div>
      <div className={`w-full relative z-10 ${screen === "admin" ? "max-w-6xl" : "max-w-md lg:max-w-5xl"}`} style={{ paddingBottom: isTab ? 70 : 20, paddingTop: isOffline ? 32 : 0 }}>
        {screen.startsWith("admin") && screen !== "admin_login" && !currentAdmin
          ? <AdminLogin goBack={goBack} navigate={navigate} onLoggedIn={setCurrentAdmin} />
          : (SCREEN_MAP[screen] || <Home navigate={navigate} lang={lang} setLang={setLang} t={t} />)}

        {isTab && <BottomNav screen={screen} navigate={navigate} t={t} currentDriver={currentDriver} />}
      </div>
    </div>
  );
}
