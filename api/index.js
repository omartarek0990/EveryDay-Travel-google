// server/app.ts
import "dotenv/config";
import "express-async-errors";
import express2 from "express";

// server/cache-headers.ts
var PUBLIC_CACHE_CONTROL = "public, s-maxage=60, stale-while-revalidate=600";
var NO_STORE = "no-store";
function cacheControlForRequest(path4, query = {}) {
  const fresh = query.fresh === "1" || query.fresh === 1;
  if (path4.startsWith("/api/public/")) {
    return fresh ? NO_STORE : PUBLIC_CACHE_CONTROL;
  }
  if (path4.startsWith("/api/auth/") || path4.startsWith("/api/admin/") || path4.startsWith("/api/uploads/")) {
    return NO_STORE;
  }
  return null;
}
function applyApiCacheHeaders(req, res, next) {
  const value = cacheControlForRequest(req.path, req.query);
  if (value) {
    res.setHeader("Cache-Control", value);
  }
  next();
}

// server/supabase.ts
import { createClient } from "@supabase/supabase-js";
var client = null;
var DEFAULT_STORAGE_BUCKET = "site-images";
var SUPABASE_TIMEOUT_MS = 8e3;
function supabaseAbortSignal() {
  return AbortSignal.timeout(SUPABASE_TIMEOUT_MS);
}
async function withSupabaseTimeout(promise, label = "Supabase", ms = SUPABASE_TIMEOUT_MS) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
function getSupabaseUrl() {
  const url = process.env.SUPABASE_URL?.trim();
  if (!url) return null;
  return url.replace(/\/+$/, "").replace(/\/rest\/v1$/i, "");
}
function getSupabaseServiceRoleKey() {
  return process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || null;
}
function isSupabaseConfigured() {
  return Boolean(getSupabaseUrl() && getSupabaseServiceRoleKey());
}
function getSupabaseAdmin() {
  const url = getSupabaseUrl();
  const serviceRoleKey = getSupabaseServiceRoleKey();
  if (!url || !serviceRoleKey) {
    throw new Error(
      "Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the server environment."
    );
  }
  if (!client) {
    client = createClient(url, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      },
      global: {
        headers: { "x-application-name": "everyday-travel" }
      }
    });
  }
  return client;
}
function getStorageBucket() {
  return process.env.SUPABASE_STORAGE_BUCKET?.trim() || DEFAULT_STORAGE_BUCKET;
}

// src/data/discovery.ts
var destinationFallbacks = {
  dahab: { seasons: ["summer", "autumn"], themes: ["beach", "adventure"], departureCity: "Cairo" },
  siwa: { seasons: ["winter"], themes: ["desert", "adventure"], departureCity: "Cairo" },
  "sharm-el-sheikh": {
    seasons: ["spring", "summer", "autumn"],
    themes: ["beach", "family"],
    departureCity: "Cairo"
  },
  alexandria: {
    seasons: ["spring", "autumn"],
    themes: ["weekend", "culture", "beach"],
    departureCity: "Cairo"
  },
  hurghada: {
    seasons: ["spring", "summer", "autumn"],
    themes: ["beach", "family"],
    departureCity: "Cairo"
  },
  nuweiba: { seasons: ["autumn", "winter"], themes: ["beach", "desert"], departureCity: "Cairo" }
};
var emptyDiscovery = { seasons: [], themes: [], departureCity: null };
function getTripDiscovery(trip) {
  const fallback = trip.destination ? destinationFallbacks[trip.destination.slug] : void 0;
  const base = fallback ?? emptyDiscovery;
  return {
    seasons: trip.seasons?.length ? trip.seasons : base.seasons,
    themes: trip.themes?.length ? trip.themes : base.themes,
    departureCity: trip.departureCity ?? base.departureCity
  };
}

// src/shared/guide.ts
var GUIDE_SCRIPT_KEYS = [
  "welcome",
  "trips",
  "whyUs",
  "reviews",
  "gallery",
  "contact",
  "about"
];
var DEFAULT_GUIDE_NAME = {
  ar: "\u0645\u0631\u0634\u062F everyDay",
  en: "everyDay Guide",
  enManual: true
};
var script = (ar, en) => ({ ar, en, enManual: true });
var DEFAULT_GUIDE_SCRIPTS = {
  welcome: script(
    "\u0623\u0647\u0644\u0627\u064B \u0628\u0643 \u0641\u064A everyDay \u0644\u0644\u0633\u064A\u0627\u062D\u0629. \u0623\u0646\u0627 \u0645\u0631\u0634\u062F\u0643. \u0633\u0622\u062E\u0630\u0643 \u0641\u064A \u062C\u0648\u0644\u0629 \u0633\u0631\u064A\u0639\u0629 \u0648\u0623\u062D\u062F\u0651\u062B\u0643 \u0639\u0646 \u0631\u062D\u0644\u0627\u062A\u0646\u0627 \u062F\u0627\u062E\u0644 \u0645\u0635\u0631. \u0627\u0641\u062A\u062D \u0623\u064A \u0631\u062D\u0644\u0629 \u0648\u0633\u0623\u0634\u0631\u062D \u0644\u0643 \u062A\u0641\u0627\u0635\u064A\u0644\u0647\u0627.",
    "Welcome to everyDay Travel Agency. I am your guide. I will take you on a quick tour and tell you about our trips across Egypt. Open any trip and I will walk you through its details."
  ),
  trips: script(
    "\u0647\u0630\u0647 \u0631\u062D\u0644\u0627\u062A\u0646\u0627. \u0627\u062E\u062A\u0631 \u0627\u0644\u0648\u062C\u0647\u0629 \u0627\u0644\u062A\u064A \u062A\u0639\u062C\u0628\u0643\u060C \u0648\u0627\u0641\u062A\u062D \u0623\u064A \u0631\u062D\u0644\u0629 \u0644\u062A\u0639\u0631\u0641 \u0628\u0631\u0646\u0627\u0645\u062C\u0647\u0627 \u0648\u0633\u0639\u0631\u0647\u0627.",
    "These are our trips. Pick a destination you like, and open any trip to see its program and price."
  ),
  whyUs: script(
    "\u0644\u0645\u0627\u0630\u0627 everyDay\u061F \u0628\u0631\u0627\u0645\u062C \u0648\u0627\u0636\u062D\u0629 \u064A\u0648\u0645\u0627\u064B \u0628\u064A\u0648\u0645\u060C \u0648\u0623\u0646\u0634\u0637\u0629 \u0627\u062E\u062A\u064A\u0627\u0631\u064A\u0629 \u064A\u0645\u0643\u0646\u0643 \u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631 \u0645\u0646\u0647\u0627\u060C \u0648\u062A\u0648\u0627\u0635\u0644 \u0645\u0628\u0627\u0634\u0631 \u0645\u0639\u0646\u0627.",
    "Why everyDay? Clear day-by-day programs, optional activities you can choose from, and direct contact with us."
  ),
  reviews: script(
    "\u0647\u0646\u0627 \u0642\u0635\u0635 \u0645\u0633\u0627\u0641\u0631\u064A\u0646.",
    "Here are some traveler stories."
  ),
  gallery: script(
    "\u0644\u062D\u0638\u0627\u062A \u0645\u0646 \u0631\u062D\u0644\u0627\u062A\u0646\u0627. \u0627\u0636\u063A\u0637 \u0639\u0644\u0649 \u0623\u064A \u0635\u0648\u0631\u0629 \u0644\u062A\u0643\u0628\u064A\u0631\u0647\u0627.",
    "Moments from our trips. Tap any photo to enlarge it."
  ),
  contact: script(
    "\u0647\u0644 \u0644\u062F\u064A\u0643 \u0633\u0624\u0627\u0644\u061F \u062A\u0648\u0627\u0635\u0644 \u0645\u0639\u0646\u0627 \u0639\u0644\u0649 \u0648\u0627\u062A\u0633\u0627\u0628 \u0648\u0633\u0646\u0633\u0627\u0639\u062F\u0643 \u0641\u064A \u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u0631\u062D\u0644\u0629 \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0629.",
    "Have a question? Message us on WhatsApp and we will help you choose the right trip."
  ),
  about: script(
    "\u0646\u062D\u0646 everyDay \u0644\u0644\u0633\u064A\u0627\u062D\u0629\u060C \u0645\u062A\u062E\u0635\u0635\u0648\u0646 \u0641\u064A \u0627\u0644\u0631\u062D\u0644\u0627\u062A \u0627\u0644\u062F\u0627\u062E\u0644\u064A\u0629 \u062F\u0627\u062E\u0644 \u0645\u0635\u0631.",
    "We are everyDay Travel Agency, specialists in domestic trips across Egypt."
  )
};
function normalizeLocalized(value, fallback) {
  if (!value || typeof value !== "object") return fallback;
  const raw = value;
  return {
    ar: typeof raw.ar === "string" ? raw.ar : fallback.ar,
    en: typeof raw.en === "string" ? raw.en : fallback.en,
    enManual: typeof raw.enManual === "boolean" ? raw.enManual : fallback.enManual
  };
}
function resolveGuideName(value) {
  return normalizeLocalized(value, DEFAULT_GUIDE_NAME);
}
function resolveGuideScripts(value) {
  const source = value && typeof value === "object" ? value : {};
  const resolved = {};
  for (const key of GUIDE_SCRIPT_KEYS) {
    resolved[key] = key in source ? normalizeLocalized(source[key], DEFAULT_GUIDE_SCRIPTS[key]) : DEFAULT_GUIDE_SCRIPTS[key];
  }
  return resolved;
}

// server/db.ts
var CACHE_TTL_MS = 1e3;
var memoryCache = null;
var memoryCacheLoadedAt = 0;
var loadInFlight = null;
var saveQueue = Promise.resolve();
function createSeedDatabase() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const images = [
    {
      id: "img-hero-dahab",
      provider: "STATIC",
      publicId: "seed/hero_dahab_redsea",
      url: "/assets/img/hero_dahab_redsea_1795599272813-w1200.webp",
      width: 1376,
      height: 768,
      bytes: 221002,
      format: "webp",
      variants: { format: "webp", widths: [480, 768, 1200], basePath: "assets/img/hero_dahab_redsea_1795599272813" },
      avgColor: "#9d9787",
      createdAt: now
    },
    {
      id: "img-hero-siwa",
      provider: "STATIC",
      publicId: "seed/hero_siwa_oasis",
      url: "/assets/img/hero_siwa_oasis_1795599273206-w1200.webp",
      width: 1376,
      height: 768,
      bytes: 153296,
      format: "webp",
      variants: { format: "webp", widths: [480, 768, 1200], basePath: "assets/img/hero_siwa_oasis_1795599273206" },
      avgColor: "#987d5d",
      createdAt: now
    },
    {
      id: "img-trip-dahab",
      provider: "STATIC",
      publicId: "seed/trip_dahab_snorkeling",
      url: "/assets/img/trip_dahab_snorkeling_1795599274928-w1200.webp",
      width: 1200,
      height: 896,
      bytes: 378218,
      format: "webp",
      variants: { format: "webp", widths: [480, 768, 1200], basePath: "assets/img/trip_dahab_snorkeling_1795599274928" },
      avgColor: "#80928a",
      createdAt: now
    },
    {
      id: "img-trip-siwa",
      provider: "STATIC",
      publicId: "seed/trip_siwa_safari",
      url: "/assets/img/trip_siwa_safari_1795599273291-w1200.webp",
      width: 1200,
      height: 896,
      bytes: 221900,
      format: "webp",
      variants: { format: "webp", widths: [480, 768, 1200], basePath: "assets/img/trip_siwa_safari_1795599273291" },
      avgColor: "#a07547",
      createdAt: now
    },
    {
      id: "img-trip-alex",
      provider: "STATIC",
      publicId: "seed/trip_alexandria_corniche",
      url: "/assets/img/trip_alexandria_corniche_1795599275506-w1200.webp",
      width: 1200,
      height: 896,
      bytes: 299936,
      format: "webp",
      variants: { format: "webp", widths: [480, 768, 1200], basePath: "assets/img/trip_alexandria_corniche_1795599275506" },
      avgColor: "#9c9c94",
      createdAt: now
    },
    {
      id: "img-gallery-nuweiba",
      provider: "STATIC",
      publicId: "seed/gallery_nuweiba_camp",
      url: "/assets/img/gallery_nuweiba_camp_1795599275538-w1200.webp",
      width: 1200,
      height: 896,
      bytes: 253030,
      format: "webp",
      variants: { format: "webp", widths: [480, 768, 1200], basePath: "assets/img/gallery_nuweiba_camp_1795599275538" },
      avgColor: "#5b483f",
      createdAt: now
    },
    {
      id: "img-hero-catherine",
      provider: "STATIC",
      publicId: "seed/hero_saint_catherine_snow",
      url: "/assets/img/hero_saint_catherine_snow_1795616932524-w1200.webp",
      width: 1376,
      height: 768,
      bytes: 320184,
      format: "webp",
      variants: { format: "webp", widths: [480, 768, 1200], basePath: "assets/img/hero_saint_catherine_snow_1795616932524" },
      avgColor: "#89858a",
      createdAt: now
    },
    {
      id: "img-hero-siwa-4x4",
      provider: "STATIC",
      publicId: "seed/hero_siwa_4x4",
      url: "/assets/img/hero_siwa_4x4_1795616932838-w1200.webp",
      width: 1376,
      height: 768,
      bytes: 105196,
      format: "webp",
      variants: { format: "webp", widths: [480, 768, 1200], basePath: "assets/img/hero_siwa_4x4_1795616932838" },
      avgColor: "#965e2d",
      createdAt: now
    },
    {
      id: "img-hero-farsha",
      provider: "STATIC",
      publicId: "seed/hero_farsha_sharm",
      url: "/assets/img/hero_farsha_sharm_1795616934669-w1200.webp",
      width: 1376,
      height: 768,
      bytes: 222090,
      format: "webp",
      variants: { format: "webp", widths: [480, 768, 1200], basePath: "assets/img/hero_farsha_sharm_1795616934669" },
      avgColor: "#504042",
      createdAt: now
    }
  ];
  const siteSettings = {
    id: "default",
    companyName: { ar: "everyDay \u0644\u0644\u0633\u064A\u0627\u062D\u0629", en: "everyDay Travel Agency", enManual: true },
    logoImageId: null,
    faviconImageId: null,
    phone: "",
    whatsapp: "",
    email: "",
    address: { ar: "", en: "", enManual: true },
    mapUrl: "",
    tiktokUrl: "",
    facebookUrl: "",
    instagramUrl: "",
    whatsappMessage: {
      ar: "\u0645\u0631\u062D\u0628\u0627\u064B\u060C \u0623\u0648\u062F \u0627\u0644\u0627\u0633\u062A\u0641\u0633\u0627\u0631 \u0639\u0646 \u0631\u062D\u0644\u0629: {trip} {url}",
      en: "Hello, I would like to ask about this trip: {trip} {url}",
      enManual: true
    },
    seoTitle: {
      ar: "everyDay | \u0631\u062D\u0644\u0627\u062A \u062F\u0627\u062E\u0644 \u0645\u0635\u0631",
      en: "everyDay | Trips across Egypt",
      enManual: true
    },
    seoDescription: {
      ar: "\u0631\u062D\u0644\u0627\u062A \u0645\u0646\u0638\u0645\u0629 \u0644\u0623\u062C\u0645\u0644 \u0627\u0644\u0648\u062C\u0647\u0627\u062A \u062F\u0627\u062E\u0644 \u0645\u0635\u0631\u060C \u0628\u0628\u0631\u0627\u0645\u062C \u0648\u0627\u0636\u062D\u0629 \u064A\u0648\u0645 \u0628\u064A\u0648\u0645\u060C \u0639\u0634\u0627\u0646 \u062A\u0633\u0627\u0641\u0631 \u0648\u0627\u0646\u062A \u0645\u0637\u0645\u0651\u0646.",
      en: "Well-organized trips to the most beautiful destinations across Egypt, with clear day-by-day programs, so you can travel with peace of mind.",
      enManual: true
    },
    ogImageId: "img-hero-dahab",
    aboutTitle: { ar: "\u0645\u0646 \u0646\u062D\u0646", en: "About us", enManual: true },
    aboutBody: {
      ar: "\u0625\u062D\u0646\u0627 everyDay \u0644\u0644\u0633\u064A\u0627\u062D\u0629\u060C \u0634\u0631\u0643\u0629 \u0645\u062A\u062E\u0635\u0635\u0629 \u0641\u064A \u0627\u0644\u0631\u062D\u0644\u0627\u062A \u0627\u0644\u062F\u0627\u062E\u0644\u064A\u0629 \u062F\u0627\u062E\u0644 \u0645\u0635\u0631. \u0628\u0646\u062E\u062A\u0627\u0631 \u0627\u0644\u0648\u062C\u0647\u0627\u062A \u0648\u0646\u0631\u062A\u0628 \u0627\u0644\u0628\u0631\u0627\u0645\u062C \u0628\u0639\u0646\u0627\u064A\u0629\u060C \u0639\u0634\u0627\u0646 \u0643\u0644 \u0631\u062D\u0644\u0629 \u062A\u0628\u0642\u0649 \u062A\u062C\u0631\u0628\u0629 \u062A\u0633\u062A\u0627\u0647\u0644. \u0633\u0648\u0627\u0621 \u0628\u062A\u062F\u0648\u0631 \u0639\u0644\u0649 \u0647\u062F\u0648\u0621 \u0627\u0644\u0634\u0627\u0637\u0626 \u0623\u0648 \u0645\u063A\u0627\u0645\u0631\u0629 \u0641\u064A \u0627\u0644\u0635\u062D\u0631\u0627\u0621\u060C \u0647\u062A\u0644\u0627\u0642\u064A \u0639\u0646\u062F\u0646\u0627 \u0631\u062D\u0644\u0629 \u062A\u0646\u0627\u0633\u0628\u0643.",
      en: "We are everyDay Travel Agency, specialized in domestic trips across Egypt. We choose destinations and plan every program with care, so each trip is an experience worth having. Whether you want a quiet beach or a desert adventure, you will find a trip that suits you.",
      enManual: true
    },
    heroBadge: { ar: "\u0631\u062D\u0644\u0627\u062A \u062F\u0627\u062E\u0644 \u0645\u0635\u0631", en: "Trips across Egypt", enManual: true },
    heroTitle: { ar: "\u0643\u0644 \u064A\u0648\u0645 \u0631\u062D\u0644\u0629 \u062C\u062F\u064A\u062F\u0629", en: "Every day, a new journey", enManual: true },
    heroSubtitle: { ar: "\u0627\u0643\u062A\u0634\u0641 \u0645\u0635\u0631 \u0645\u0639 everyDay", en: "Discover Egypt with everyDay", enManual: true },
    heroDescription: {
      ar: "\u0631\u062D\u0644\u0627\u062A \u0645\u0646\u0638\u0645\u0629 \u0644\u0623\u062C\u0645\u0644 \u0627\u0644\u0648\u062C\u0647\u0627\u062A \u062F\u0627\u062E\u0644 \u0645\u0635\u0631\u060C \u0628\u0628\u0631\u0627\u0645\u062C \u0648\u0627\u0636\u062D\u0629 \u064A\u0648\u0645 \u0628\u064A\u0648\u0645\u060C \u0639\u0634\u0627\u0646 \u062A\u0633\u0627\u0641\u0631 \u0648\u0627\u0646\u062A \u0645\u0637\u0645\u0651\u0646.",
      en: "Well-organized trips to the most beautiful destinations across Egypt, with clear day-by-day programs, so you can travel with peace of mind.",
      enManual: true
    },
    heroFeatures: [
      { ar: "\u0648\u062C\u0647\u0627\u062A \u0645\u062A\u0646\u0648\u0639\u0629", en: "Diverse destinations", enManual: true },
      { ar: "\u0628\u0631\u0646\u0627\u0645\u062C \u0648\u0627\u0636\u062D \u0644\u0643\u0644 \u0631\u062D\u0644\u0629", en: "A clear program for every trip", enManual: true },
      { ar: "\u062A\u0648\u0627\u0635\u0644 \u0645\u0628\u0627\u0634\u0631 \u0645\u0639\u0646\u0627", en: "Direct contact with us", enManual: true }
    ],
    heroIntervalSeconds: 5,
    showTripsSection: true,
    showWhyUsSection: true,
    showGallerySection: true,
    showContactSection: true,
    whyUsItems: [
      {
        id: "why-1",
        title: { ar: "\u0628\u0631\u0627\u0645\u062C \u0648\u0627\u0636\u062D\u0629", en: "Clear programs", enManual: true },
        body: {
          ar: "\u0643\u0644 \u0631\u062D\u0644\u0629 \u0644\u064A\u0647\u0627 \u0628\u0631\u0646\u0627\u0645\u062C \u064A\u0648\u0645 \u0628\u064A\u0648\u0645\u060C \u0648\u0627\u0646\u062A \u0639\u0627\u0631\u0641 \u0647\u062A\u0639\u0645\u0644 \u0625\u064A\u0647.",
          en: "Every trip has a day-by-day program, so you always know what to expect.",
          enManual: true
        }
      },
      {
        id: "why-2",
        title: { ar: "\u0623\u0646\u0634\u0637\u0629 \u0627\u062E\u062A\u064A\u0627\u0631\u064A\u0629", en: "Optional activities", enManual: true },
        body: {
          ar: "\u0627\u062E\u062A\u0627\u0631 \u0627\u0644\u0644\u064A \u064A\u0646\u0627\u0633\u0628\u0643\u060C \u0648\u0643\u0644 \u0646\u0634\u0627\u0637 \u0645\u0648\u0636\u062D \u0625\u0646 \u0643\u0627\u0646 \u0645\u062C\u0627\u0646\u064A \u0623\u0648 \u0628\u0645\u0635\u0627\u0631\u064A\u0641 \u0625\u0636\u0627\u0641\u064A\u0629.",
          en: "Pick what suits you; each one is marked free or extra cost.",
          enManual: true
        }
      },
      {
        id: "why-3",
        title: { ar: "\u062A\u0648\u0627\u0635\u0644 \u0645\u0628\u0627\u0634\u0631", en: "Direct contact", enManual: true },
        body: {
          ar: "\u0627\u0633\u0623\u0644 \u0639\u0646 \u0623\u064A \u0631\u062D\u0644\u0629 \u0648\u0627\u062D\u0646\u0627 \u0646\u0631\u062F \u0639\u0644\u064A\u0643.",
          en: "Ask about any trip and we will get back to you.",
          enManual: true
        }
      }
    ],
    tripsIntro: {
      ar: "\u0631\u062D\u0644\u0627\u062A\u0646\u0627: \u0627\u062E\u062A\u0627\u0631 \u0627\u0644\u0648\u062C\u0647\u0629 \u0627\u0644\u0644\u064A \u062A\u0646\u0627\u0633\u0628\u0643 \u0648\u0627\u0643\u062A\u0634\u0641 \u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644.",
      en: "Our trips: choose the destination that suits you and explore the details.",
      enManual: true
    },
    galleryTitle: {
      ar: "\u0644\u062D\u0638\u0627\u062A \u0645\u0646 \u0631\u062D\u0644\u0627\u062A\u0646\u0627",
      en: "Moments from our trips",
      enManual: true
    },
    contactIntro: {
      ar: "\u0639\u0646\u062F\u0643 \u0633\u0624\u0627\u0644 \u0639\u0646 \u0631\u062D\u0644\u0629\u061F \u0643\u0644\u0645\u0646\u0627 \u0648\u0647\u0646\u0633\u0627\u0639\u062F\u0643 \u062A\u062E\u062A\u0627\u0631 \u0627\u0644\u0623\u0646\u0633\u0628 \u0644\u0643.",
      en: "Have a question about a trip? Message us and we will help you choose.",
      enManual: true
    },
    footerTagline: {
      ar: "everyDay \u0644\u0644\u0633\u064A\u0627\u062D\u0629\u060C \u0631\u062D\u0644\u0627\u062A \u062F\u0627\u062E\u0644 \u0645\u0635\u0631",
      en: "everyDay Travel Agency, trips across Egypt",
      enManual: true
    },
    guideEnabled: true,
    guideName: DEFAULT_GUIDE_NAME,
    guideScripts: DEFAULT_GUIDE_SCRIPTS
  };
  const heroImages = [
    { id: "hero-1", imageId: "img-hero-catherine", sortOrder: 0 },
    { id: "hero-2", imageId: "img-hero-siwa-4x4", sortOrder: 1 },
    { id: "hero-3", imageId: "img-hero-farsha", sortOrder: 2 }
  ];
  const destinations = [
    { id: "dest-dahab", slug: "dahab", name: { ar: "\u062F\u0647\u0628", en: "Dahab", enManual: true }, sortOrder: 0, isActive: true },
    { id: "dest-siwa", slug: "siwa", name: { ar: "\u0633\u064A\u0648\u0629", en: "Siwa", enManual: true }, sortOrder: 1, isActive: true },
    { id: "dest-sharm", slug: "sharm-el-sheikh", name: { ar: "\u0634\u0631\u0645 \u0627\u0644\u0634\u064A\u062E", en: "Sharm El Sheikh", enManual: true }, sortOrder: 2, isActive: true },
    { id: "dest-alex", slug: "alexandria", name: { ar: "\u0627\u0644\u0625\u0633\u0643\u0646\u062F\u0631\u064A\u0629", en: "Alexandria", enManual: true }, sortOrder: 3, isActive: true },
    { id: "dest-hurghada", slug: "hurghada", name: { ar: "\u0627\u0644\u063A\u0631\u062F\u0642\u0629", en: "Hurghada", enManual: true }, sortOrder: 4, isActive: true },
    { id: "dest-nuweiba", slug: "nuweiba", name: { ar: "\u0646\u0648\u064A\u0628\u0639", en: "Nuweiba", enManual: true }, sortOrder: 5, isActive: true }
  ];
  const trips = [
    {
      id: "trip-dahab-escape",
      slug: "dahab-red-sea-escape",
      title: {
        ar: "\u0631\u062D\u0644\u0629 \u062F\u0647\u0628: \u0627\u0644\u0628\u062D\u0631 \u0627\u0644\u0623\u062D\u0645\u0631 \u0648\u0627\u0644\u0644\u0627\u062C\u0648\u0646\u0627",
        en: "Dahab: Red Sea & Lagoon Escape",
        enManual: true
      },
      destinationId: "dest-dahab",
      tagline: {
        ar: "\u0623\u0631\u0628\u0639\u0629 \u0623\u064A\u0627\u0645 \u0645\u0646 \u0627\u0644\u0647\u062F\u0648\u0621 \u0648\u0627\u0644\u063A\u0637\u0633 \u0628\u064A\u0646 \u0627\u0644\u0634\u0639\u0627\u0628 \u0627\u0644\u0645\u0631\u062C\u0627\u0646\u064A\u0629 \u0648\u062C\u0628\u0627\u0644 \u0633\u064A\u0646\u0627\u0621",
        en: "Four calm days of snorkeling coral reefs framed by Sinai mountains",
        enManual: true
      },
      badge: { ar: "\u0627\u0644\u0623\u0643\u062B\u0631 \u0637\u0644\u0628\u0627\u064B", en: "Popular choice", enManual: true },
      features: [
        { ar: "\u0625\u0642\u0627\u0645\u0629 \u0641\u0646\u062F\u0642\u064A\u0629 \u0634\u0627\u0645\u0644\u0629 \u0627\u0644\u0625\u0641\u0637\u0627\u0631 \u0642\u0631\u064A\u0628\u0629 \u0645\u0646 \u0627\u0644\u0645\u0645\u0634\u0649", en: "Boutique stay with breakfast near the promenade", enManual: true },
        { ar: "\u0627\u0646\u062A\u0642\u0627\u0644\u0627\u062A \u0630\u0647\u0627\u0628 \u0648\u0639\u0648\u062F\u0629 \u0628\u0633\u064A\u0627\u0631\u0627\u062A \u0633\u064A\u0627\u062D\u064A\u0629 \u0645\u0643\u064A\u0641\u0629", en: "Round-trip air-conditioned coach transfers", enManual: true },
        { ar: "\u0631\u062D\u0644\u0629 \u0628\u062D\u0631\u064A\u0629 \u0625\u0644\u0649 \u0627\u0644\u0628\u0644\u0648 \u0647\u0648\u0644 \u0648\u0627\u0644\u0644\u0627\u062C\u0648\u0646\u0627", en: "Guided visit to the Blue Hole and Lagoon", enManual: true }
      ],
      description: {
        ar: "\u0627\u0633\u062A\u0645\u062A\u0639 \u0628\u0623\u062C\u0648\u0627\u0621 \u062F\u0647\u0628 \u0627\u0644\u0628\u0633\u064A\u0637\u0629 \u0628\u064A\u0646 \u0627\u0644\u0628\u062D\u0631 \u0648\u0627\u0644\u062C\u0628\u0644.\n\u0627\u0644\u0628\u0631\u0646\u0627\u0645\u062C \u0645\u0646\u0627\u0633\u0628 \u0644\u0645\u0646 \u064A\u0628\u062D\u062B \u0639\u0646 \u0627\u0644\u0627\u0633\u062A\u0631\u062E\u0627\u0621 \u0648\u0627\u0644\u0623\u0646\u0634\u0637\u0629 \u0627\u0644\u0628\u062D\u0631\u064A\u0629 \u0641\u064A \u0646\u0641\u0633 \u0627\u0644\u0648\u0642\u062A\u060C \u0645\u0639 \u0623\u0648\u0642\u0627\u062A \u062D\u0631\u0629 \u0641\u064A \u0627\u0644\u0645\u0645\u0634\u0649 \u0648\u0645\u0633\u0627\u0621 \u0647\u0627\u062F\u0626 \u0641\u064A \u0627\u0644\u062C\u0628\u0644.",
        en: "Enjoy Dahab\u2019s laid-back rhythm where desert mountains meet turquoise water.\nDesigned for travelers who want relaxed beach mornings paired with optional reef and canyon excursions.",
        enManual: true
      },
      durationDays: 4,
      priceAmount: 4800,
      pricePrefix: "STARTING_FROM",
      priceUnit: "PER_PERSON",
      status: "PUBLISHED",
      sortOrder: 0,
      createdAt: now,
      updatedAt: now
    },
    {
      id: "trip-siwa-oasis",
      slug: "siwa-oasis-desert-retreat",
      title: {
        ar: "\u0633\u0641\u0627\u0631\u064A \u0648\u0627\u062D\u0629 \u0633\u064A\u0648\u0629 \u0648\u0628\u062D\u0631 \u0627\u0644\u0631\u0645\u0627\u0644 \u0627\u0644\u0623\u0639\u0638\u0645",
        en: "Siwa Oasis & Great Sand Sea Retreat",
        enManual: true
      },
      destinationId: "dest-siwa",
      tagline: {
        ar: "\u062A\u062C\u0631\u0628\u0629 \u0635\u062D\u0631\u0627\u0648\u064A\u0629 \u0623\u0635\u064A\u0644\u0629 \u0628\u064A\u0646 \u0628\u062D\u064A\u0631\u0627\u062A \u0627\u0644\u0645\u0644\u062D \u0648\u0627\u0644\u0639\u064A\u0648\u0646 \u0627\u0644\u0643\u0628\u0631\u064A\u062A\u064A\u0629",
        en: "An authentic desert journey across salt lakes and warm springs",
        enManual: true
      },
      badge: { ar: "\u0645\u0648\u0633\u0645 \u0627\u0644\u0634\u062A\u0627\u0621", en: "Winter season", enManual: true },
      features: [
        { ar: "\u0625\u0642\u0627\u0645\u0629 \u0641\u064A \u0646\u064F\u0632\u0644 \u0628\u064A\u0626\u064A \u0639\u0644\u0649 \u0627\u0644\u0637\u0631\u0627\u0632 \u0627\u0644\u0633\u064A\u0648\u064A", en: "Eco-lodge stay built in traditional Siwan style", enManual: true },
        { ar: "\u0632\u064A\u0627\u0631\u0629 \u0642\u0644\u0639\u0629 \u0634\u0627\u0644\u064A \u0648\u0645\u0639\u0628\u062F \u0622\u0645\u0648\u0646 \u0648\u062C\u0628\u0644 \u0627\u0644\u0645\u0648\u062A\u0649", en: "Guided visits to Shali Fortress and Amun Temple", enManual: true },
        { ar: "\u0633\u0641\u0627\u0631\u064A 4x4 \u0641\u064A \u0628\u062D\u0631 \u0627\u0644\u0631\u0645\u0627\u0644 \u0627\u0644\u0623\u0639\u0638\u0645 \u0645\u0639 \u063A\u0631\u0648\u0628 \u0627\u0644\u0634\u0645\u0633", en: "4x4 sunset safari into the Great Sand Sea", enManual: true }
      ],
      description: {
        ar: "\u0627\u0643\u062A\u0634\u0641 \u0647\u062F\u0648\u0621 \u0648\u0627\u062D\u0629 \u0633\u064A\u0648\u0629 \u0627\u0644\u0628\u0639\u064A\u062F\u0629 \u0639\u0646 \u0635\u062E\u0628 \u0627\u0644\u0645\u062F\u064A\u0646\u0629.\n\u0628\u0631\u0646\u0627\u0645\u062C \u0645\u062A\u0643\u0627\u0645\u0644 \u064A\u062C\u0645\u0639 \u0628\u064A\u0646 \u0627\u0644\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0633\u064A\u0648\u064A\u060C \u0648\u0627\u0644\u0633\u0628\u0627\u062D\u0629 \u0641\u064A \u0628\u062D\u064A\u0631\u0627\u062A \u0627\u0644\u0645\u0644\u062D \u0627\u0644\u0635\u0627\u0641\u064A\u0629\u060C \u0648\u0633\u0647\u0631\u0629 \u0628\u062F\u0648\u064A\u0629 \u062A\u062D\u062A \u0627\u0644\u0646\u062C\u0648\u0645.",
        en: "Step away from city noise into the calm palm groves of Siwa Oasis.\nOur itinerary blends ancient Siwan heritage, floating in crystalline salt lakes, and starlit desert evenings.",
        enManual: true
      },
      durationDays: 3,
      priceAmount: 5500,
      pricePrefix: "STARTING_FROM",
      priceUnit: "PER_PERSON",
      status: "PUBLISHED",
      sortOrder: 1,
      createdAt: now,
      updatedAt: now
    },
    {
      id: "trip-alexandria-heritage",
      slug: "alexandria-coastal-heritage",
      title: {
        ar: "\u0639\u0637\u0644\u0629 \u0627\u0644\u0625\u0633\u0643\u0646\u062F\u0631\u064A\u0629: \u0627\u0644\u0643\u0648\u0631\u0646\u064A\u0634 \u0648\u0642\u0644\u0639\u0629 \u0642\u0627\u064A\u062A\u0628\u0627\u064A",
        en: "Alexandria Coastal Heritage Weekend",
        enManual: true
      },
      destinationId: "dest-alex",
      tagline: {
        ar: "\u064A\u0648\u0645\u0627\u0646 \u0639\u0644\u0649 \u0627\u0644\u0628\u062D\u0631 \u0627\u0644\u0645\u062A\u0648\u0633\u0637 \u0628\u064A\u0646 \u0627\u0644\u0645\u0639\u0627\u0644\u0645 \u0627\u0644\u062A\u0627\u0631\u064A\u062E\u064A\u0629 \u0648\u0627\u0644\u0643\u0648\u0631\u0646\u064A\u0634",
        en: "Two Mediterranean days exploring historic landmarks and the Corniche",
        enManual: true
      },
      badge: null,
      features: [
        { ar: "\u062C\u0648\u0644\u0629 \u0641\u064A \u0642\u0644\u0639\u0629 \u0642\u0627\u064A\u062A\u0628\u0627\u064A \u0648\u0645\u0643\u062A\u0628\u0629 \u0627\u0644\u0625\u0633\u0643\u0646\u062F\u0631\u064A\u0629", en: "Guided tour of Qaitbay Citadel and Bibliotheca Alexandrina", enManual: true },
        { ar: "\u0625\u0642\u0627\u0645\u0629 \u0644\u064A\u0644\u0629 \u0645\u0637\u0644\u0629 \u0639\u0644\u0649 \u0627\u0644\u0628\u062D\u0631 \u0634\u0627\u0645\u0644\u0629 \u0627\u0644\u0625\u0641\u0637\u0627\u0631", en: "Sea-view overnight stay including breakfast", enManual: true },
        { ar: "\u0648\u0642\u062A \u062D\u0631 \u0644\u0644\u062A\u0645\u0634\u064A\u0629 \u0639\u0644\u0649 \u0627\u0644\u0643\u0648\u0631\u0646\u064A\u0634 \u0648\u0648\u0633\u0637 \u0627\u0644\u0628\u0644\u062F", en: "Free evening walk along the Corniche and downtown", enManual: true }
      ],
      description: {
        ar: "\u0631\u062D\u0644\u0629 \u062E\u0641\u064A\u0641\u0629 \u0644\u0639\u0637\u0644\u0629 \u0646\u0647\u0627\u064A\u0629 \u0627\u0644\u0623\u0633\u0628\u0648\u0639 \u0641\u064A \u0639\u0631\u0648\u0633 \u0627\u0644\u0628\u062D\u0631 \u0627\u0644\u0645\u062A\u0648\u0633\u0637.\n\u062A\u0646\u0627\u0633\u0628 \u0627\u0644\u0639\u0627\u0626\u0644\u0627\u062A \u0648\u0627\u0644\u0623\u0635\u062F\u0642\u0627\u0621 \u0645\u0639 \u062C\u062F\u0648\u0644 \u0645\u0631\u064A\u062D \u064A\u063A\u0637\u064A \u0623\u0647\u0645 \u0627\u0644\u0645\u0639\u0627\u0644\u0645 \u062F\u0648\u0646 \u0627\u0633\u062A\u0639\u062C\u0627\u0644.",
        en: "An easygoing weekend escape to Egypt\u2019s Mediterranean jewel.\nCrafted for families and friends with a unhurried schedule covering iconic landmarks.",
        enManual: true
      },
      durationDays: 2,
      priceAmount: 2400,
      pricePrefix: "NONE",
      priceUnit: "PER_PERSON",
      status: "PUBLISHED",
      sortOrder: 2,
      createdAt: now,
      updatedAt: now
    }
  ];
  const tripImages = [
    { id: "ti-1", tripId: "trip-dahab-escape", imageId: "img-trip-dahab", sortOrder: 0 },
    { id: "ti-2", tripId: "trip-dahab-escape", imageId: "img-hero-dahab", sortOrder: 1 },
    { id: "ti-3", tripId: "trip-dahab-escape", imageId: "img-gallery-nuweiba", sortOrder: 2 },
    { id: "ti-4", tripId: "trip-siwa-oasis", imageId: "img-trip-siwa", sortOrder: 0 },
    { id: "ti-5", tripId: "trip-siwa-oasis", imageId: "img-hero-siwa", sortOrder: 1 },
    { id: "ti-6", tripId: "trip-alexandria-heritage", imageId: "img-trip-alex", sortOrder: 0 }
  ];
  const itineraryDays = [
    {
      id: "it-dahab-1",
      tripId: "trip-dahab-escape",
      sortOrder: 0,
      title: { ar: "\u0627\u0644\u0648\u0635\u0648\u0644 \u0648\u0627\u0644\u062A\u0633\u0643\u064A\u0646 \u0648\u062C\u0648\u0644\u0629 \u0627\u0644\u0645\u0645\u0634\u0649", en: "Arrival, check-in & promenade stroll", enManual: true },
      description: {
        ar: "\u0627\u0644\u0648\u0635\u0648\u0644 \u0625\u0644\u0649 \u062F\u0647\u0628 \u0635\u0628\u0627\u062D\u0627\u064B\u060C \u0627\u0644\u062A\u0633\u0643\u064A\u0646 \u0641\u064A \u0627\u0644\u0641\u0646\u062F\u0642\u060C \u0648\u0642\u062A \u0644\u0644\u0631\u0627\u062D\u0629 \u0639\u0644\u0649 \u0627\u0644\u0634\u0627\u0637\u0626\u060C \u0648\u062C\u0648\u0644\u0629 \u0645\u0633\u0627\u0626\u064A\u0629 \u062D\u0631\u0629 \u0641\u064A \u0627\u0644\u0645\u0645\u0634\u0649.",
        en: "Arrive in Dahab in the morning, check in to the hotel, unwind by the shore, and enjoy an unhurried evening walk along the promenade.",
        enManual: true
      }
    },
    {
      id: "it-dahab-2",
      tripId: "trip-dahab-escape",
      sortOrder: 1,
      title: { ar: "\u0627\u0644\u0628\u0644\u0648 \u0647\u0648\u0644 \u0648\u0627\u0644\u0644\u0627\u062C\u0648\u0646\u0627", en: "Blue Hole snorkeling & Lagoon sunset", enManual: true },
      description: {
        ar: "\u0627\u0644\u062A\u062D\u0631\u0643 \u0635\u0628\u0627\u062D\u0627\u064B \u0625\u0644\u0649 \u0645\u062D\u0645\u064A\u0629 \u0627\u0644\u0628\u0644\u0648 \u0647\u0648\u0644 \u0644\u0644\u0627\u0633\u062A\u0645\u062A\u0627\u0639 \u0628\u0627\u0644\u0633\u0628\u0627\u062D\u0629 \u0648\u0627\u0644\u0633\u0646\u0648\u0631\u0643\u0644\u064A\u0646\u062C\u060C \u062B\u0645 \u0627\u0644\u062A\u0648\u062C\u0647 \u0625\u0644\u0649 \u0627\u0644\u0644\u0627\u062C\u0648\u0646\u0627 \u0648\u0642\u062A \u0627\u0644\u063A\u0631\u0648\u0628.",
        en: "Morning departure to the Blue Hole marine reserve for snorkeling, followed by sunset views at Dahab Lagoon.",
        enManual: true
      }
    },
    {
      id: "it-dahab-3",
      tripId: "trip-dahab-escape",
      sortOrder: 2,
      title: { ar: "\u064A\u0648\u0645 \u062D\u0631 \u0623\u0648 \u0631\u062D\u0644\u0629 \u0648\u0627\u062F\u064A \u0627\u0644\u0648\u0634\u0648\u0627\u0634", en: "Free beach day or Wadi El Weshwash", enManual: true },
      description: {
        ar: "\u064A\u0648\u0645 \u0645\u0641\u062A\u0648\u062D \u0644\u0644\u0627\u0633\u062A\u0631\u062E\u0627\u0621 \u0623\u0648 \u0627\u0644\u0627\u0646\u0636\u0645\u0627\u0645 \u0625\u0644\u0649 \u0627\u0644\u0623\u0646\u0634\u0637\u0629 \u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631\u064A\u0629 \u0641\u064A \u0627\u0644\u062C\u0628\u0644 \u0648\u0627\u0644\u0628\u062D\u0631.",
        en: "An open day to relax by the sea or join optional canyon and marine excursions.",
        enManual: true
      }
    },
    {
      id: "it-dahab-4",
      tripId: "trip-dahab-escape",
      sortOrder: 3,
      title: { ar: "\u0627\u0644\u0625\u0641\u0637\u0627\u0631 \u0648\u0627\u0644\u0639\u0648\u062F\u0629", en: "Breakfast & return journey", enManual: true },
      description: {
        ar: "\u0627\u0644\u0625\u0641\u0637\u0627\u0631 \u0641\u064A \u0627\u0644\u0641\u0646\u062F\u0642\u060C \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0645\u063A\u0627\u062F\u0631\u0629\u060C \u0648\u0627\u0644\u062A\u062D\u0631\u0643 \u0644\u0644\u0639\u0648\u062F\u0629 \u0645\u0633\u0627\u0621\u064B.",
        en: "Breakfast at the hotel, check-out, and comfortable return transfer.",
        enManual: true
      }
    },
    {
      id: "it-siwa-1",
      tripId: "trip-siwa-oasis",
      sortOrder: 0,
      title: { ar: "\u0627\u0644\u0648\u0635\u0648\u0644 \u0648\u0628\u062D\u064A\u0631\u0627\u062A \u0627\u0644\u0645\u0644\u062D", en: "Arrival & Salt Lakes float", enManual: true },
      description: {
        ar: "\u0627\u0644\u062A\u0633\u0643\u064A\u0646 \u0641\u064A \u0627\u0644\u0646\u064F\u0632\u0644 \u0627\u0644\u0633\u064A\u0648\u064A \u062B\u0645 \u0627\u0644\u062A\u0648\u062C\u0647 \u0644\u0644\u0633\u0628\u0627\u062D\u0629 \u0641\u064A \u0628\u062D\u064A\u0631\u0627\u062A \u0627\u0644\u0645\u0644\u062D \u0648\u0632\u064A\u0627\u0631\u0629 \u0639\u064A\u0646 \u0643\u0644\u064A\u0648\u0628\u0627\u062A\u0631\u0627.",
        en: "Settle into the Siwan eco-lodge, then visit the crystal salt lakes and Cleopatra\u2019s Spring.",
        enManual: true
      }
    },
    {
      id: "it-siwa-2",
      tripId: "trip-siwa-oasis",
      sortOrder: 1,
      title: { ar: "\u0642\u0644\u0639\u0629 \u0634\u0627\u0644\u064A \u0648\u0633\u0641\u0627\u0631\u064A \u0628\u062D\u0631 \u0627\u0644\u0631\u0645\u0627\u0644", en: "Shali Fortress & Great Sand Sea safari", enManual: true },
      description: {
        ar: "\u062C\u0648\u0644\u0629 \u0635\u0628\u0627\u062D\u064A\u0629 \u0641\u064A \u0627\u0644\u0645\u0639\u0627\u0644\u0645 \u0627\u0644\u062A\u0627\u0631\u064A\u062E\u064A\u0629\u060C \u0648\u0628\u062F\u0627\u064A\u0629 \u0631\u062D\u0644\u0629 \u0627\u0644\u0633\u0641\u0627\u0631\u064A \u0628\u0633\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u062F\u0641\u0639 \u0627\u0644\u0631\u0628\u0627\u0639\u064A \u0642\u0628\u0644 \u0627\u0644\u063A\u0631\u0648\u0628.",
        en: "Morning heritage tour followed by an afternoon 4x4 dune adventure and sunset tea in the desert.",
        enManual: true
      }
    },
    {
      id: "it-siwa-3",
      tripId: "trip-siwa-oasis",
      sortOrder: 2,
      title: { ar: "\u0627\u0644\u0633\u0648\u0642 \u0627\u0644\u0633\u064A\u0648\u064A \u0648\u0627\u0644\u0639\u0648\u062F\u0629", en: "Siwa market & departure", enManual: true },
      description: {
        ar: "\u0648\u0642\u062A \u062D\u0631 \u0644\u0634\u0631\u0627\u0621 \u0627\u0644\u062A\u0645\u0648\u0631 \u0648\u0632\u064A\u062A \u0627\u0644\u0632\u064A\u062A\u0648\u0646 \u0627\u0644\u0633\u064A\u0648\u064A \u062B\u0645 \u0627\u0644\u0639\u0648\u062F\u0629.",
        en: "Morning stroll through the local market for dates and olive oil before heading back.",
        enManual: true
      }
    },
    {
      id: "it-alex-1",
      tripId: "trip-alexandria-heritage",
      sortOrder: 0,
      title: { ar: "\u0642\u0644\u0639\u0629 \u0642\u0627\u064A\u062A\u0628\u0627\u064A \u0648\u0627\u0644\u0645\u0643\u062A\u0628\u0629", en: "Qaitbay Citadel & Bibliotheca", enManual: true },
      description: {
        ar: "\u0632\u064A\u0627\u0631\u0629 \u0642\u0644\u0639\u0629 \u0642\u0627\u064A\u062A\u0628\u0627\u064A \u0645\u0637\u0644\u0629 \u0639\u0644\u0649 \u0627\u0644\u0645\u064A\u0646\u0627\u0621 \u0627\u0644\u0634\u0631\u0642\u064A\u060C \u062B\u0645 \u062C\u0648\u0644\u0629 \u0641\u064A \u0645\u0643\u062A\u0628\u0629 \u0627\u0644\u0625\u0633\u0643\u0646\u062F\u0631\u064A\u0629.",
        en: "Explore Qaitbay Citadel overlooking the Eastern Harbor followed by a visit to the Bibliotheca Alexandrina.",
        enManual: true
      }
    },
    {
      id: "it-alex-2",
      tripId: "trip-alexandria-heritage",
      sortOrder: 1,
      title: { ar: "\u062D\u062F\u0627\u0626\u0642 \u0627\u0644\u0645\u0646\u062A\u0632\u0647 \u0648\u0627\u0644\u0639\u0648\u062F\u0629", en: "Montaza Gardens & return", enManual: true },
      description: {
        ar: "\u0635\u0628\u0627\u062D \u0647\u0627\u062F\u0626 \u0641\u064A \u062D\u062F\u0627\u0626\u0642 \u0627\u0644\u0645\u0646\u062A\u0632\u0647 \u0639\u0644\u0649 \u0627\u0644\u0628\u062D\u0631 \u0627\u0644\u0645\u062A\u0648\u0633\u0637 \u062B\u0645 \u0627\u0644\u0639\u0648\u062F\u0629 \u0645\u0633\u0627\u0621\u064B.",
        en: "A peaceful morning walk through Montaza Palace gardens before returning.",
        enManual: true
      }
    }
  ];
  const optionalActivities = [
    {
      id: "act-dahab-1",
      tripId: "trip-dahab-escape",
      sortOrder: 0,
      title: { ar: "\u0633\u0647\u0631\u0629 \u062C\u0628\u0644 \u0627\u0644\u0637\u0648\u064A\u0644\u0627\u062A", en: "El-Tawilat mountain stargazing night", enManual: true },
      description: { ar: "\u062C\u0644\u0633\u0629 \u0628\u062F\u0648\u064A\u0629 \u0647\u0627\u062F\u0626\u0629 \u0641\u064A \u0642\u0644\u0628 \u0627\u0644\u062C\u0628\u0644 \u0645\u0639 \u0627\u0644\u0634\u0627\u064A \u0627\u0644\u0628\u062F\u0648\u064A.", en: "Bedouin tea evening nestled between Sinai peaks.", enManual: true },
      pricing: "FREE",
      priceAmount: null
    },
    {
      id: "act-dahab-2",
      tripId: "trip-dahab-escape",
      sortOrder: 1,
      title: { ar: "\u062A\u062C\u0631\u0628\u0629 \u0627\u0644\u063A\u0637\u0633 (Intro Dive)", en: "Introductory scuba dive", enManual: true },
      description: { ar: "\u063A\u0637\u0633\u0629 \u0628\u0631\u0641\u0642\u0629 \u0645\u062F\u0631\u0628 \u0645\u0639\u062A\u0645\u062F \u0648\u0645\u0639\u062F\u0627\u062A \u0643\u0627\u0645\u0644\u0629.", en: "Guided shore dive with certified instructor and gear.", enManual: true },
      pricing: "EXTRA_COST",
      priceAmount: 950
    },
    {
      id: "act-siwa-1",
      tripId: "trip-siwa-oasis",
      sortOrder: 0,
      title: { ar: "\u0627\u0644\u062A\u0632\u062D\u0644\u0642 \u0639\u0644\u0649 \u0627\u0644\u0631\u0645\u0627\u0644 (Sandboarding)", en: "Desert sandboarding", enManual: true },
      description: { ar: "\u062A\u062C\u0647\u064A\u0632 \u0627\u0644\u0623\u0644\u0648\u0627\u062D \u0639\u0644\u0649 \u0627\u0644\u0643\u062B\u0628\u0627\u0646 \u0627\u0644\u0631\u0645\u0644\u064A\u0629 \u0623\u062B\u0646\u0627\u0621 \u0627\u0644\u0633\u0641\u0627\u0631\u064A.", en: "Boards provided on the dunes during the 4x4 safari.", enManual: true },
      pricing: "FREE",
      priceAmount: null
    },
    {
      id: "act-siwa-2",
      tripId: "trip-siwa-oasis",
      sortOrder: 1,
      title: { ar: "\u0639\u0634\u0627\u0621 \u0633\u064A\u0648\u064A \u062A\u0642\u0644\u064A\u062F\u064A \u0641\u064A \u0627\u0644\u0643\u0627\u0645\u0628", en: "Traditional Siwan desert dinner", enManual: true },
      description: { ar: "\u0648\u062C\u0628\u0629 \u0637\u0627\u0632\u062C\u0629 \u0645\u0637\u0647\u0648\u0629 \u0639\u0644\u0649 \u0627\u0644\u0637\u0631\u064A\u0642\u0629 \u0627\u0644\u0645\u062D\u0644\u064A\u0629 \u0641\u064A \u0627\u0644\u0645\u062E\u064A\u0645 \u0627\u0644\u0635\u062D\u0631\u0627\u0648\u064A.", en: "Freshly prepared local dishes at the desert camp.", enManual: true },
      pricing: "EXTRA_COST",
      priceAmount: null
    }
  ];
  const galleryImages = [
    {
      id: "gal-1",
      imageId: "img-hero-dahab",
      caption: { ar: "\u063A\u0631\u0648\u0628 \u0627\u0644\u0634\u0645\u0633 \u0639\u0644\u0649 \u062E\u0644\u064A\u062C \u062F\u0647\u0628 \u0648\u062C\u0628\u0627\u0644 \u0633\u064A\u0646\u0627\u0621", en: "Sunset over Dahab Bay and Sinai mountains", enManual: true },
      sortOrder: 0,
      createdAt: now
    },
    {
      id: "gal-2",
      imageId: "img-hero-siwa",
      caption: { ar: "\u0628\u062D\u064A\u0631\u0627\u062A \u0627\u0644\u0645\u0644\u062D \u0648\u0646\u062E\u064A\u0644 \u0648\u0627\u062D\u0629 \u0633\u064A\u0648\u0629", en: "Salt lakes and palm groves in Siwa Oasis", enManual: true },
      sortOrder: 1,
      createdAt: now
    },
    {
      id: "gal-3",
      imageId: "img-trip-dahab",
      caption: { ar: "\u0627\u0644\u0645\u064A\u0627\u0647 \u0627\u0644\u0635\u0627\u0641\u064A\u0629 \u0648\u0627\u0644\u0634\u0639\u0627\u0628 \u0627\u0644\u0645\u0631\u062C\u0627\u0646\u064A\u0629 \u0641\u064A \u062F\u0647\u0628", en: "Turquoise coral lagoon in Dahab", enManual: true },
      sortOrder: 2,
      createdAt: now
    },
    {
      id: "gal-4",
      imageId: "img-trip-siwa",
      caption: { ar: "\u0643\u062B\u0628\u0627\u0646 \u0628\u062D\u0631 \u0627\u0644\u0631\u0645\u0627\u0644 \u0627\u0644\u0623\u0639\u0638\u0645 \u0648\u0642\u062A \u0627\u0644\u0645\u063A\u064A\u0628", en: "Great Sand Sea dunes at golden hour", enManual: true },
      sortOrder: 3,
      createdAt: now
    },
    {
      id: "gal-5",
      imageId: "img-trip-alex",
      caption: { ar: "\u0642\u0644\u0639\u0629 \u0642\u0627\u064A\u062A\u0628\u0627\u064A \u0648\u0643\u0648\u0631\u0646\u064A\u0634 \u0627\u0644\u0625\u0633\u0643\u0646\u062F\u0631\u064A\u0629", en: "Qaitbay Citadel along the Alexandria Corniche", enManual: true },
      sortOrder: 4,
      createdAt: now
    },
    {
      id: "gal-6",
      imageId: "img-gallery-nuweiba",
      caption: { ar: "\u0623\u062C\u0648\u0627\u0621 \u0627\u0644\u0645\u062E\u064A\u0645\u0627\u062A \u0627\u0644\u0647\u0627\u062F\u0626\u0629 \u0639\u0644\u0649 \u0634\u0627\u0637\u0626 \u0646\u0648\u064A\u0628\u0639", en: "Evening lanterns by the sea in Nuweiba", enManual: true },
      sortOrder: 5,
      createdAt: now
    }
  ];
  return {
    images,
    siteSettings,
    heroImages,
    destinations,
    trips,
    tripImages,
    itineraryDays,
    optionalActivities,
    galleryImages
  };
}
function asString(value, fallback = "") {
  return typeof value === "string" ? value : fallback;
}
function asNumber(value, fallback = 0) {
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : fallback;
}
function asBoolean(value, fallback = false) {
  return typeof value === "boolean" ? value : fallback;
}
function asRows(value) {
  return Array.isArray(value) ? value : [];
}
function asJson(value, fallback) {
  return value === null || value === void 0 ? fallback : value;
}
function toSnakeImage(image) {
  return {
    id: image.id,
    provider: image.provider,
    public_id: image.publicId,
    url: image.url,
    width: image.width,
    height: image.height,
    bytes: image.bytes,
    format: image.format,
    variants: image.variants ?? null,
    avg_color: image.avgColor ?? null,
    created_at: image.createdAt
  };
}
function asImageVariants(value) {
  if (!value || typeof value !== "object") return null;
  const raw = value;
  const format = raw.format === "webp" || raw.format === "jpg" ? raw.format : null;
  const basePath = typeof raw.basePath === "string" ? raw.basePath : "";
  const widths = Array.isArray(raw.widths) ? raw.widths.filter((width) => typeof width === "number" && width > 0) : [];
  if (!format || !basePath || widths.length === 0) return null;
  return { format, widths, basePath };
}
function fromSnakeImage(row) {
  return {
    id: asString(row.id),
    provider: asString(row.provider, "STATIC"),
    publicId: asString(row.public_id),
    url: asString(row.url),
    width: asNumber(row.width, 1600),
    height: asNumber(row.height, 1200),
    bytes: asNumber(row.bytes, 0),
    format: asString(row.format, "jpg"),
    variants: asImageVariants(row.variants),
    avgColor: typeof row.avg_color === "string" ? row.avg_color : null,
    createdAt: asString(row.created_at, (/* @__PURE__ */ new Date()).toISOString())
  };
}
function toSnakeSettings(settings) {
  return {
    id: settings.id,
    company_name: settings.companyName,
    logo_image_id: settings.logoImageId,
    favicon_image_id: settings.faviconImageId,
    phone: settings.phone,
    whatsapp: settings.whatsapp,
    email: settings.email,
    address: settings.address,
    map_url: settings.mapUrl,
    tiktok_url: settings.tiktokUrl,
    facebook_url: settings.facebookUrl,
    instagram_url: settings.instagramUrl,
    whatsapp_message: settings.whatsappMessage,
    seo_title: settings.seoTitle,
    seo_description: settings.seoDescription,
    og_image_id: settings.ogImageId,
    about_title: settings.aboutTitle,
    about_body: settings.aboutBody,
    hero_badge: settings.heroBadge,
    hero_title: settings.heroTitle,
    hero_subtitle: settings.heroSubtitle,
    hero_description: settings.heroDescription,
    hero_features: settings.heroFeatures,
    hero_interval_seconds: settings.heroIntervalSeconds,
    show_trips_section: settings.showTripsSection,
    show_why_us_section: settings.showWhyUsSection,
    show_gallery_section: settings.showGallerySection,
    show_contact_section: settings.showContactSection,
    why_us_items: settings.whyUsItems,
    trips_intro: settings.tripsIntro,
    gallery_title: settings.galleryTitle,
    contact_intro: settings.contactIntro,
    footer_tagline: settings.footerTagline,
    guide_enabled: settings.guideEnabled,
    guide_name: settings.guideName,
    guide_scripts: settings.guideScripts
  };
}
function fromSnakeSettings(row) {
  return {
    id: asString(row.id, "default"),
    companyName: asJson(row.company_name, { ar: "", en: "", enManual: false }),
    logoImageId: row.logo_image_id ?? null,
    faviconImageId: row.favicon_image_id ?? null,
    phone: asString(row.phone),
    whatsapp: asString(row.whatsapp),
    email: asString(row.email),
    address: asJson(row.address, { ar: "", en: "", enManual: false }),
    mapUrl: asString(row.map_url),
    tiktokUrl: asString(row.tiktok_url),
    facebookUrl: asString(row.facebook_url),
    instagramUrl: asString(row.instagram_url),
    whatsappMessage: asJson(row.whatsapp_message, { ar: "", en: "", enManual: false }),
    seoTitle: asJson(row.seo_title, { ar: "", en: "", enManual: false }),
    seoDescription: asJson(row.seo_description, { ar: "", en: "", enManual: false }),
    ogImageId: row.og_image_id ?? null,
    aboutTitle: asJson(row.about_title, { ar: "", en: "", enManual: false }),
    aboutBody: asJson(row.about_body, { ar: "", en: "", enManual: false }),
    heroBadge: asJson(row.hero_badge, { ar: "", en: "", enManual: false }),
    heroTitle: asJson(row.hero_title, { ar: "", en: "", enManual: false }),
    heroSubtitle: asJson(row.hero_subtitle, { ar: "", en: "", enManual: false }),
    heroDescription: asJson(row.hero_description, { ar: "", en: "", enManual: false }),
    heroFeatures: asJson(row.hero_features, []),
    heroIntervalSeconds: asNumber(row.hero_interval_seconds, 5),
    showTripsSection: asBoolean(row.show_trips_section, true),
    showWhyUsSection: asBoolean(row.show_why_us_section, true),
    showGallerySection: asBoolean(row.show_gallery_section, true),
    showContactSection: asBoolean(row.show_contact_section, true),
    whyUsItems: asJson(row.why_us_items, []),
    tripsIntro: asJson(row.trips_intro, { ar: "", en: "", enManual: false }),
    galleryTitle: asJson(row.gallery_title, { ar: "", en: "", enManual: false }),
    contactIntro: asJson(row.contact_intro, { ar: "", en: "", enManual: false }),
    footerTagline: asJson(row.footer_tagline, { ar: "", en: "", enManual: false }),
    guideEnabled: asBoolean(row.guide_enabled, true),
    guideName: resolveGuideName(row.guide_name),
    guideScripts: resolveGuideScripts(row.guide_scripts)
  };
}
function toDbState(state) {
  return {
    images: state.images.map(toSnakeImage),
    siteSettings: toSnakeSettings(state.siteSettings),
    heroImages: state.heroImages.map((row) => ({
      id: row.id,
      image_id: row.imageId,
      sort_order: row.sortOrder
    })),
    destinations: state.destinations.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      sort_order: row.sortOrder,
      is_active: row.isActive
    })),
    trips: state.trips.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      destination_id: row.destinationId,
      tagline: row.tagline,
      badge: row.badge,
      features: row.features,
      description: row.description,
      duration_days: row.durationDays,
      price_amount: row.priceAmount,
      price_prefix: row.pricePrefix,
      price_unit: row.priceUnit,
      status: row.status,
      sort_order: row.sortOrder,
      created_at: row.createdAt,
      updated_at: row.updatedAt
    })),
    tripImages: state.tripImages.map((row) => ({
      id: row.id,
      trip_id: row.tripId,
      image_id: row.imageId,
      sort_order: row.sortOrder
    })),
    itineraryDays: state.itineraryDays.map((row) => ({
      id: row.id,
      trip_id: row.tripId,
      sort_order: row.sortOrder,
      title: row.title,
      description: row.description
    })),
    optionalActivities: state.optionalActivities.map((row) => ({
      id: row.id,
      trip_id: row.tripId,
      sort_order: row.sortOrder,
      title: row.title,
      description: row.description,
      pricing: row.pricing,
      price_amount: row.priceAmount
    })),
    galleryImages: state.galleryImages.map((row) => ({
      id: row.id,
      image_id: row.imageId,
      caption: row.caption,
      sort_order: row.sortOrder,
      created_at: row.createdAt
    }))
  };
}
function fromDbState(raw) {
  const state = raw ?? {};
  const settingsRow = state.siteSettings;
  return {
    images: asRows(state.images).map(fromSnakeImage),
    siteSettings: fromSnakeSettings(settingsRow ?? {}),
    heroImages: asRows(state.heroImages).map((row) => ({
      id: asString(row.id),
      imageId: asString(row.image_id),
      sortOrder: asNumber(row.sort_order)
    })),
    destinations: asRows(state.destinations).map((row) => ({
      id: asString(row.id),
      slug: asString(row.slug),
      name: asJson(row.name, { ar: "", en: "", enManual: false }),
      sortOrder: asNumber(row.sort_order),
      isActive: asBoolean(row.is_active, true)
    })),
    trips: asRows(state.trips).map((row) => ({
      id: asString(row.id),
      slug: asString(row.slug),
      title: asJson(row.title, { ar: "", en: "", enManual: false }),
      destinationId: asString(row.destination_id),
      tagline: asJson(row.tagline, { ar: "", en: "", enManual: false }),
      badge: row.badge ?? null,
      features: asJson(row.features, []),
      description: asJson(row.description, { ar: "", en: "", enManual: false }),
      durationDays: row.duration_days === null ? null : asNumber(row.duration_days),
      priceAmount: row.price_amount === null ? null : asNumber(row.price_amount),
      pricePrefix: asString(row.price_prefix, "NONE"),
      priceUnit: asString(row.price_unit, "PER_PERSON"),
      status: asString(row.status, "DRAFT"),
      sortOrder: asNumber(row.sort_order),
      createdAt: asString(row.created_at, (/* @__PURE__ */ new Date()).toISOString()),
      updatedAt: asString(row.updated_at, (/* @__PURE__ */ new Date()).toISOString())
    })),
    tripImages: asRows(state.tripImages).map((row) => ({
      id: asString(row.id),
      tripId: asString(row.trip_id),
      imageId: asString(row.image_id),
      sortOrder: asNumber(row.sort_order)
    })),
    itineraryDays: asRows(state.itineraryDays).map((row) => ({
      id: asString(row.id),
      tripId: asString(row.trip_id),
      sortOrder: asNumber(row.sort_order),
      title: asJson(row.title, { ar: "", en: "", enManual: false }),
      description: asJson(row.description, { ar: "", en: "", enManual: false })
    })),
    optionalActivities: asRows(state.optionalActivities).map((row) => ({
      id: asString(row.id),
      tripId: asString(row.trip_id),
      sortOrder: asNumber(row.sort_order),
      title: asJson(row.title, { ar: "", en: "", enManual: false }),
      description: asJson(row.description, { ar: "", en: "", enManual: false }),
      pricing: asString(row.pricing, "FREE"),
      priceAmount: row.price_amount === null ? null : asNumber(row.price_amount)
    })),
    galleryImages: asRows(state.galleryImages).map((row) => ({
      id: asString(row.id),
      imageId: asString(row.image_id),
      caption: row.caption ?? null,
      sortOrder: asNumber(row.sort_order),
      createdAt: asString(row.created_at, (/* @__PURE__ */ new Date()).toISOString())
    }))
  };
}
async function persistState(state) {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.rpc("replace_site_state", { payload: toDbState(state) }).abortSignal(supabaseAbortSignal());
  if (error) {
    throw new Error(`Failed to save site state to Supabase: ${error.message}`);
  }
}
async function loadDb(options = {}) {
  if (!options.force && memoryCache && Date.now() - memoryCacheLoadedAt < CACHE_TTL_MS) {
    return memoryCache;
  }
  if (loadInFlight) return loadInFlight;
  loadInFlight = (async () => {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.rpc("get_site_state").abortSignal(supabaseAbortSignal());
    if (error) {
      throw new Error(
        `Failed to load site state from Supabase: ${error.message}. Make sure supabase/migrations/0001_init.sql has been applied.`
      );
    }
    const rawSettings = data?.siteSettings;
    if (!rawSettings) {
      const seeded = createSeedDatabase();
      await persistState(seeded);
      memoryCache = seeded;
      memoryCacheLoadedAt = Date.now();
      return seeded;
    }
    const state = fromDbState(data);
    memoryCache = state;
    memoryCacheLoadedAt = Date.now();
    return state;
  })().finally(() => {
    loadInFlight = null;
  });
  return loadInFlight;
}
function getDb() {
  if (!memoryCache) {
    throw new Error("Database not loaded. Call loadDb() before getDb().");
  }
  return memoryCache;
}
async function saveDb(next) {
  const run = saveQueue.then(() => persistState(next));
  saveQueue = run.catch(() => void 0);
  await run;
  memoryCache = next;
  memoryCacheLoadedAt = Date.now();
}
function hydrateTrips(db, includeUnpublished = false) {
  const imageMap = new Map(db.images.map((img) => [img.id, img]));
  const destMap = new Map(db.destinations.map((d) => [d.id, d]));
  return [...db.trips].filter((trip) => includeUnpublished || trip.status === "PUBLISHED").sort((a, b) => a.sortOrder - b.sortOrder).map((trip) => {
    const images = db.tripImages.filter((ti) => ti.tripId === trip.id).sort((a, b) => a.sortOrder - b.sortOrder).map((ti) => ({ ...ti, image: imageMap.get(ti.imageId) })).filter((ti) => Boolean(ti.image));
    const itinerary = db.itineraryDays.filter((d) => d.tripId === trip.id).sort((a, b) => a.sortOrder - b.sortOrder);
    const optionalActivities = db.optionalActivities.filter((a) => a.tripId === trip.id).sort((a, b) => a.sortOrder - b.sortOrder);
    return {
      ...trip,
      destination: destMap.get(trip.destinationId) ?? null,
      images,
      itinerary,
      optionalActivities
    };
  });
}
function buildPublicPayload(db) {
  const imageMap = new Map(db.images.map((img) => [img.id, img]));
  const heroImages = [...db.heroImages].sort((a, b) => a.sortOrder - b.sortOrder).map((hi) => ({ ...hi, image: imageMap.get(hi.imageId) })).filter((hi) => Boolean(hi.image));
  const destinations = [...db.destinations].filter((d) => d.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const trips = hydrateTrips(db, false);
  const galleryImages = [...db.galleryImages].sort((a, b) => a.sortOrder - b.sortOrder).map((gi) => ({ ...gi, image: imageMap.get(gi.imageId) })).filter((gi) => Boolean(gi.image));
  return {
    settings: {
      ...db.siteSettings,
      logoImage: db.siteSettings.logoImageId ? imageMap.get(db.siteSettings.logoImageId) ?? null : null,
      faviconImage: db.siteSettings.faviconImageId ? imageMap.get(db.siteSettings.faviconImageId) ?? null : null,
      ogImage: db.siteSettings.ogImageId ? imageMap.get(db.siteSettings.ogImageId) ?? null : null
    },
    heroImages,
    destinations,
    trips,
    galleryImages
  };
}
var LANDING_TRIP_IMAGE_LIMIT = 3;
var LANDING_GALLERY_LIMIT = 9;
function publicSettings(db, imageMap) {
  return {
    ...db.siteSettings,
    logoImage: db.siteSettings.logoImageId ? imageMap.get(db.siteSettings.logoImageId) ?? null : null,
    faviconImage: db.siteSettings.faviconImageId ? imageMap.get(db.siteSettings.faviconImageId) ?? null : null,
    ogImage: db.siteSettings.ogImageId ? imageMap.get(db.siteSettings.ogImageId) ?? null : null
  };
}
function galleryWithImages(db, imageMap) {
  return [...db.galleryImages].sort((a, b) => a.sortOrder - b.sortOrder).map((gi) => ({ ...gi, image: imageMap.get(gi.imageId) })).filter((gi) => Boolean(gi.image));
}
function buildLandingPayload(db, galleryLimit = LANDING_GALLERY_LIMIT) {
  const imageMap = new Map(db.images.map((img) => [img.id, img]));
  const destinationMap = new Map(db.destinations.map((dest) => [dest.id, dest]));
  const heroImages = [...db.heroImages].sort((a, b) => a.sortOrder - b.sortOrder).map((hi) => ({ ...hi, image: imageMap.get(hi.imageId) })).filter((hi) => Boolean(hi.image));
  const destinations = [...db.destinations].filter((d) => d.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const tripImagesByTrip = /* @__PURE__ */ new Map();
  for (const tripImage of [...db.tripImages].sort((a, b) => a.sortOrder - b.sortOrder)) {
    const bucket = tripImagesByTrip.get(tripImage.tripId) ?? [];
    const image = imageMap.get(tripImage.imageId);
    if (image) bucket.push({ id: tripImage.id, image });
    tripImagesByTrip.set(tripImage.tripId, bucket);
  }
  const trips = [...db.trips].filter((trip) => trip.status === "PUBLISHED").sort((a, b) => a.sortOrder - b.sortOrder).map((trip) => {
    const destination = destinationMap.get(trip.destinationId) ?? null;
    const destinationCard = destination ? { name: destination.name, slug: destination.slug } : null;
    return {
      id: trip.id,
      slug: trip.slug,
      title: trip.title,
      tagline: trip.tagline,
      badge: trip.badge,
      features: trip.features,
      durationDays: trip.durationDays,
      priceAmount: trip.priceAmount,
      pricePrefix: trip.pricePrefix,
      priceUnit: trip.priceUnit,
      destination: destinationCard,
      images: (tripImagesByTrip.get(trip.id) ?? []).slice(0, LANDING_TRIP_IMAGE_LIMIT),
      ...getTripDiscovery({
        slug: trip.slug,
        destination: destinationCard,
        seasons: trip.seasons,
        themes: trip.themes,
        departureCity: trip.departureCity
      })
    };
  });
  const gallery = galleryWithImages(db, imageMap);
  return {
    settings: publicSettings(db, imageMap),
    heroImages,
    destinations,
    trips,
    gallery: {
      items: gallery.slice(0, galleryLimit),
      total: gallery.length
    }
  };
}
function buildTripPayload(db, slug) {
  const trip = hydrateTrips(db, false).find((item) => item.slug === slug);
  if (!trip) return null;
  return {
    ...trip,
    ...getTripDiscovery({
      slug: trip.slug,
      destination: trip.destination,
      seasons: trip.seasons,
      themes: trip.themes,
      departureCity: trip.departureCity
    })
  };
}
function buildGalleryPage(db, offset, limit) {
  const imageMap = new Map(db.images.map((img) => [img.id, img]));
  const all = galleryWithImages(db, imageMap);
  return {
    items: all.slice(offset, offset + limit),
    total: all.length,
    offset,
    limit
  };
}

// server/html-shell.ts
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// src/lib/image-url.ts
var FALLBACK_IMAGE_WIDTH = 1600;
var FALLBACK_IMAGE_HEIGHT = 1200;
function normalizeWidths(widths, maxWidth) {
  const unique = Array.from(new Set(widths.filter((w) => Number.isFinite(w) && w > 0)));
  unique.sort((a, b) => a - b);
  return typeof maxWidth === "number" && maxWidth > 0 ? unique.filter((w) => w <= maxWidth) : unique;
}
function selectVariantWidths(variants, sourceWidth, maxWidth) {
  if (!variants || !Array.isArray(variants.widths)) return [];
  const limit = Math.min(
    typeof maxWidth === "number" && maxWidth > 0 ? maxWidth : Number.POSITIVE_INFINITY,
    typeof sourceWidth === "number" && sourceWidth > 0 ? sourceWidth : Number.POSITIVE_INFINITY
  );
  return normalizeWidths(variants.widths, limit);
}
function stripExtension(path4) {
  return path4.replace(/\.[a-z0-9]{2,5}$/i, "");
}
function supabasePublicPrefix(url) {
  const match = /^(.*\/storage\/v1\/object\/public\/[^/]+\/)/.exec(url);
  return match ? match[1] : null;
}
function variantUrl(image, width) {
  const variants = image.variants;
  if (!variants || !variants.basePath || !variants.format) return null;
  if (!selectVariantWidths(variants, image.width).includes(width)) return null;
  const base = stripExtension(variants.basePath);
  const fileName = `${base}-w${width}.${variants.format}`;
  if (image.provider === "SUPABASE") {
    const prefix = supabasePublicPrefix(image.url);
    return prefix ? `${prefix}${fileName}` : null;
  }
  if (image.provider === "STATIC") {
    return `/${fileName}`;
  }
  return null;
}
function buildSrcSet(image, widths) {
  const entries = widths.map((width) => {
    const url = variantUrl(image, width);
    return url ? `${url} ${width}w` : null;
  }).filter((entry) => Boolean(entry));
  return entries.length >= 2 ? entries.join(", ") : void 0;
}
function imageProps(image, options = {}) {
  const width = Math.max(1, Math.round(image?.width || FALLBACK_IMAGE_WIDTH));
  const height = Math.max(1, Math.round(image?.height || FALLBACK_IMAGE_HEIGHT));
  if (!image?.url) {
    return { src: null, width, height };
  }
  const widths = selectVariantWidths(image.variants, image.width, options.maxWidth);
  const usable = widths.map((w) => ({ width: w, url: variantUrl(image, w) })).filter((v) => v.url);
  const base = {
    width,
    height,
    backgroundColor: image.avgColor ?? void 0
  };
  if (usable.length === 0) {
    return { ...base, src: image.url };
  }
  const largest = usable[usable.length - 1];
  const srcSet = buildSrcSet(image, usable.map((v) => v.width));
  return {
    ...base,
    src: largest.url,
    srcSet,
    sizes: srcSet ? options.sizes : void 0
  };
}

// src/shared/format.ts
function formatWesternNumber(value, locale) {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-US", {
    numberingSystem: "latn",
    maximumFractionDigits: 0
  }).format(value);
}
function formatDaysCount(count, locale) {
  const num = formatWesternNumber(count, locale);
  if (locale === "en") {
    return count === 1 ? `${num} day` : `${num} days`;
  }
  if (count === 1) return "\u064A\u0648\u0645";
  if (count === 2) return "\u064A\u0648\u0645\u0627\u0646";
  const mod100 = count % 100;
  if (mod100 >= 3 && mod100 <= 10) {
    return `${num} \u0623\u064A\u0627\u0645`;
  }
  return `${num} \u064A\u0648\u0645\u0627\u064B`;
}
function resolveLocalizedText(field, locale) {
  if (!field) return { text: "", isFallbackAr: false };
  if (locale === "ar") {
    return { text: field.ar || field.en || "", isFallbackAr: false };
  }
  if (field.en && field.en.trim().length > 0) {
    return { text: field.en, isFallbackAr: false };
  }
  return { text: field.ar || "", isFallbackAr: Boolean(field.ar) };
}
function slugifyAscii(input, fallbackPrefix = "trip") {
  const cleaned = input.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  if (cleaned) return cleaned;
  const rand = Math.random().toString(36).slice(2, 8);
  return `${fallbackPrefix}-${rand}`;
}

// src/shared/seo.ts
var META_MIN = 140;
var META_MAX = 160;
function absoluteUrl(origin, url) {
  if (/^https?:\/\//i.test(url)) return url;
  return `${origin}${url.startsWith("/") ? "" : "/"}${url}`;
}
function clean(value) {
  return value.replace(/\s+/g, " ").trim();
}
function asSentence(value) {
  const cleaned = clean(value);
  return clearedIfSentence(cleaned);
}
function clearedIfSentence(value) {
  if (!value) return value;
  return /[.!?؟]$/u.test(value) ? value : `${value}.`;
}
function truncateMeta(value, max = META_MAX) {
  if (value.length <= max) return value;
  const slice = value.slice(0, max + 1);
  const lastSpace = Math.max(slice.lastIndexOf(" "), slice.lastIndexOf("\u060C"), slice.lastIndexOf(","));
  const cut = lastSpace > 80 ? slice.slice(0, lastSpace) : slice.slice(0, max);
  return cut.replace(/[\s،,.;:!?\-–—]+$/u, "").trim();
}
function buildMetaDescription(parts, locale) {
  const sentences = parts.map((part) => asSentence(part)).filter(Boolean);
  if (sentences.length === 0) return "";
  const fillers = locale === "ar" ? [
    "\u0628\u0631\u0646\u0627\u0645\u062C \u0645\u0646\u0638\u0645 \u0628\u0639\u0646\u0627\u064A\u0629.",
    "\u062F\u0639\u0645 \u0645\u0628\u0627\u0634\u0631 \u0642\u0628\u0644 \u0627\u0644\u0633\u0641\u0631.",
    "\u062A\u0641\u0627\u0635\u064A\u0644 \u0648\u0627\u0636\u062D\u0629 \u0648\u062D\u062C\u0632 \u0633\u0647\u0644.",
    "\u0625\u0642\u0627\u0645\u0629 \u0648\u0627\u0646\u062A\u0642\u0627\u0644\u0627\u062A \u0645\u062E\u062A\u0627\u0631\u0629.",
    "\u0628\u0631\u0646\u0627\u0645\u062C \u064A\u0648\u0645 \u0628\u064A\u0648\u0645.",
    "\u062A\u0648\u0627\u0635\u0644 \u0645\u0628\u0627\u0634\u0631 \u0645\u0639 \u0627\u0644\u0641\u0631\u064A\u0642."
  ] : [
    "Well-planned itineraries.",
    "Direct support before you travel.",
    "Clear details and easy booking.",
    "Handpicked stays and transfers.",
    "A clear day-by-day plan.",
    "Direct contact with the team."
  ];
  let output = sentences[0];
  if (output.length > META_MAX) output = truncateMeta(output);
  for (const sentence of sentences.slice(1)) {
    if (output.length >= META_MAX) break;
    const next = clean(`${output} ${sentence}`);
    if (next.length <= META_MAX) output = next;
  }
  for (const filler of fillers) {
    if (output.length >= META_MIN) break;
    const next = clean(`${output} ${filler}`);
    if (next.length <= META_MAX) output = next;
  }
  if (output.length < META_MIN) {
    const tail = locale === "ar" ? "\u062E\u0637\u0637 \u0648\u0627\u0636\u062D\u0629 \u0648\u062A\u0648\u0627\u0635\u0644 \u0645\u0628\u0627\u0634\u0631 \u0645\u0639 \u0641\u0631\u064A\u0642 everyDay." : "Clear plans and direct contact with the everyDay team.";
    for (const word of tail.split(" ")) {
      if (output.length >= META_MIN) break;
      const next = clean(`${output} ${word}`);
      if (next.length <= META_MAX) output = next;
    }
  }
  return truncateMeta(output);
}
function brandText(locale, brand) {
  if (brand && brand.trim()) return brand.trim();
  return locale === "ar" ? "everyDay \u0644\u0644\u0633\u064A\u0627\u062D\u0629" : "everyDay Travel";
}
function buildTripSeo(trip, options) {
  const { locale, origin, path: path4 } = options;
  const brand = brandText(locale, options.brand);
  const title = resolveLocalizedText(trip.title, locale).text;
  const tagline = resolveLocalizedText(trip.tagline, locale).text;
  const destination = trip.destination ? resolveLocalizedText(trip.destination.name, locale).text : locale === "ar" ? "\u0645\u0635\u0631" : "Egypt";
  const cover = trip.images?.[0]?.image?.url ?? null;
  const canonicalUrl = absoluteUrl(origin, path4);
  const durationPart = trip.durationDays ? locale === "ar" ? `\u0631\u062D\u0644\u0629 ${formatDaysCount(trip.durationDays, locale)} \u0641\u064A \u0645\u0635\u0631` : `${trip.durationDays}-Day Egypt Trip` : locale === "ar" ? "\u0631\u062D\u0644\u0629 \u0645\u0646\u0638\u0645\u0629 \u0641\u064A \u0645\u0635\u0631" : "Egypt Trip";
  const seoTitle = clean([title, durationPart, brand].filter(Boolean).join(" | "));
  const featureCopy = (trip.features ?? []).map((feature) => resolveLocalizedText(feature, locale).text).filter(Boolean).slice(0, 2).join(locale === "ar" ? " \xB7 " : " \xB7 ");
  const description = buildMetaDescription(
    locale === "ar" ? [
      `${title} \u2014 \u0631\u062D\u0644\u0629 ${trip.durationDays ? formatDaysCount(trip.durationDays, locale) : "\u0645\u0646\u0638\u0645\u0629"} \u0625\u0644\u0649 ${destination} \u0641\u064A \u0645\u0635\u0631.`,
      tagline,
      featureCopy,
      `\u0628\u0631\u0646\u0627\u0645\u062C \u064A\u0648\u0645 \u0628\u064A\u0648\u0645 \u0648\u062A\u0641\u0627\u0635\u064A\u0644 \u0648\u0627\u0636\u062D\u0629 \u0648\u062D\u062C\u0632 \u0645\u0628\u0627\u0634\u0631 \u0645\u0639 ${brand}.`
    ] : [
      `${title} \u2014 a ${trip.durationDays ? `${trip.durationDays}-day` : "curated"} trip to ${destination}, Egypt.`,
      tagline,
      featureCopy,
      `A day-by-day itinerary, clear inclusions and direct booking support with ${brand}.`
    ],
    locale
  );
  return { title: seoTitle, description, canonicalUrl, imageUrl: cover };
}
function buildTripJsonLd(trip, options) {
  const { locale, origin, path: path4 } = options;
  const brand = brandText(locale, options.brand);
  const name = resolveLocalizedText(trip.title, locale).text;
  const destination = trip.destination ? resolveLocalizedText(trip.destination.name, locale).text : null;
  const url = absoluteUrl(origin, path4);
  const images = (trip.images ?? []).map((item) => item.image?.url).filter((value) => Boolean(value)).slice(0, 6).map((image) => absoluteUrl(origin, image));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name,
    description: resolveLocalizedText(trip.description ?? trip.tagline, locale).text || resolveLocalizedText(trip.tagline, locale).text,
    url,
    ...images.length ? { image: images } : {},
    touristType: locale === "ar" ? "\u0645\u0633\u0627\u0641\u0631\u0648\u0646 \u062F\u0627\u062E\u0644 \u0645\u0635\u0631" : "Domestic and international travelers",
    ...trip.durationDays ? { duration: `P${trip.durationDays}D` } : {},
    ...destination ? {
      touristDestination: {
        "@type": "Place",
        name: destination,
        address: { "@type": "PostalAddress", addressCountry: "EG" }
      }
    } : {},
    provider: { "@type": "TravelAgency", name: brand, url: origin }
  };
  if (trip.itinerary && trip.itinerary.length > 0) {
    jsonLd.itinerary = {
      "@type": "ItemList",
      numberOfItems: trip.itinerary.length,
      itemListElement: trip.itinerary.map((day, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: resolveLocalizedText(day.title, locale).text
      }))
    };
  }
  if (trip.priceAmount !== null) {
    jsonLd.offers = {
      "@type": "Offer",
      price: trip.priceAmount,
      priceCurrency: "EGP",
      url
    };
  }
  return jsonLd;
}
function buildDestinationSeo(guide, options) {
  const { locale, origin, path: path4 } = options;
  const brand = brandText(locale, options.brand);
  const name = resolveLocalizedText(guide.name, locale).text;
  const summary = resolveLocalizedText(guide.summary, locale).text;
  const bestTime = resolveLocalizedText(guide.bestTime, locale).text;
  const canonicalUrl = absoluteUrl(origin, path4);
  const tripCount = options.tripCount ?? 0;
  const title = locale === "ar" ? clean([`${name} \u2014 \u062F\u0644\u064A\u0644 \u0627\u0644\u0633\u0641\u0631 \u0648\u0627\u0644\u0631\u062D\u0644\u0627\u062A`, brand].join(" | ")) : clean([`${name} Travel Guide \u2014 Trips & Best Time to Visit`, brand].join(" | "));
  const description = buildMetaDescription(
    locale === "ar" ? [
      `${name}: ${summary}`,
      `\u0623\u0641\u0636\u0644 \u0648\u0642\u062A \u0644\u0644\u0632\u064A\u0627\u0631\u0629: ${bestTime}`,
      tripCount > 0 ? `${tripCount} ${tripCount === 1 ? "\u0631\u062D\u0644\u0629 \u0645\u062A\u0627\u062D\u0629" : "\u0631\u062D\u0644\u0627\u062A \u0645\u062A\u0627\u062D\u0629"} \u0645\u0639 \u0628\u0631\u0627\u0645\u062C \u064A\u0648\u0645 \u0628\u064A\u0648\u0645.` : "\u0631\u062D\u0644\u0627\u062A \u0645\u0646\u0638\u0645\u0629 \u0648\u0628\u0631\u0627\u0645\u062C \u0648\u0627\u0636\u062D\u0629 \u0645\u0639 everyDay."
    ] : [
      `${name}: ${summary}`,
      `Best time to visit: ${bestTime}`,
      tripCount > 0 ? `${tripCount} available ${tripCount === 1 ? "trip" : "trips"} with day-by-day programmes.` : "Organised trips and clear programmes with everyDay."
    ],
    locale
  );
  return {
    title,
    description,
    canonicalUrl,
    imageUrl: options.imageUrl ?? null
  };
}
function buildDestinationJsonLd(guide, options) {
  const { locale, origin, path: path4 } = options;
  const brand = brandText(locale, options.brand);
  const name = resolveLocalizedText(guide.name, locale).text;
  const url = absoluteUrl(origin, path4);
  const image = options.imageUrl ? absoluteUrl(origin, options.imageUrl) : null;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristDestination",
    name,
    description: resolveLocalizedText(guide.description, locale).text,
    url,
    ...image ? { image: [image] } : {},
    touristType: locale === "ar" ? "\u0645\u0633\u0627\u0641\u0631\u0648\u0646 \u062F\u0627\u062E\u0644 \u0645\u0635\u0631" : "Domestic and international travelers",
    ...guide.highlights.length ? {
      includesAttraction: guide.highlights.map((highlight) => ({
        "@type": "TouristAttraction",
        name: resolveLocalizedText(highlight, locale).text
      }))
    } : {}
  };
  if (options.trips && options.trips.length > 0) {
    jsonLd.hasPart = options.trips.map((trip) => ({
      "@type": "TouristTrip",
      name: trip.name,
      url: trip.url,
      ...trip.priceAmount !== null && trip.priceAmount !== void 0 ? {
        offers: {
          "@type": "Offer",
          price: trip.priceAmount,
          priceCurrency: "EGP",
          url: trip.url
        }
      } : {}
    }));
  }
  jsonLd.provider = { "@type": "TravelAgency", name: brand, url: origin };
  return jsonLd;
}

// server/html-shell.ts
var HERE = path.dirname(fileURLToPath(import.meta.url));
var TEMPLATE_CANDIDATES = [
  path.join(process.cwd(), "dist", "index.html"),
  path.join(HERE, "dist", "index.html"),
  path.join(HERE, "..", "dist", "index.html"),
  "/var/task/dist/index.html"
];
var cachedTemplate = null;
function loadHtmlTemplate() {
  if (cachedTemplate) return cachedTemplate;
  for (const candidate of TEMPLATE_CANDIDATES) {
    try {
      if (fs.existsSync(candidate)) {
        cachedTemplate = fs.readFileSync(candidate, "utf8");
        return cachedTemplate;
      }
    } catch {
    }
  }
  return null;
}
function escapeJsonForScript(value) {
  return value.replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}
function escapeHtml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function pickHeroImage(landing) {
  return landing.heroImages[0]?.image ?? landing.settings.ogImage ?? null;
}
function absoluteUrl2(origin, url) {
  return /^https?:\/\//i.test(url) ? url : `${origin}${url.startsWith("/") ? "" : "/"}${url}`;
}
function heroPreloadLinks(image) {
  if (!image) return "";
  const props = imageProps(image, { sizes: "100vw", maxWidth: 2e3 });
  if (!props.src) return "";
  if (props.srcSet) {
    const sizes = props.sizes ? ` imagesizes="${escapeHtml(props.sizes)}"` : "";
    return `<link rel="preload" as="image" imagesrcset="${escapeHtml(
      props.srcSet
    )}"${sizes} fetchpriority="high">`;
  }
  return `<link rel="preload" as="image" href="${escapeHtml(props.src)}" fetchpriority="high">`;
}
function supabasePreconnect(origin) {
  if (!origin) return "";
  return `<link rel="preconnect" href="${escapeHtml(origin)}" crossorigin>`;
}
function buildHeadTags(options) {
  const { locale, origin, path: routePath, title, description, imageUrl } = options;
  const subPath = routePath.replace(/^\/(ar|en)/, "");
  const canonical = `${origin}/${locale}${subPath}`;
  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}">`,
    `<link rel="canonical" href="${escapeHtml(canonical)}">`,
    `<link rel="alternate" hreflang="ar" href="${escapeHtml(`${origin}/ar${subPath}`)}">`,
    `<link rel="alternate" hreflang="en" href="${escapeHtml(`${origin}/en${subPath}`)}">`,
    `<link rel="alternate" hreflang="x-default" href="${escapeHtml(`${origin}/ar${subPath}`)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="everyDay Travel Agency">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${escapeHtml(canonical)}">`,
    `<meta property="og:locale" content="${locale === "ar" ? "ar_EG" : "en_US"}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeHtml(title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(description)}">`
  ];
  if (imageUrl) {
    const absolute = absoluteUrl2(origin, imageUrl);
    tags.push(`<meta property="og:image" content="${escapeHtml(absolute)}">`);
    tags.push(`<meta name="twitter:image" content="${escapeHtml(absolute)}">`);
  }
  return tags.join("\n    ");
}
function pickDestinationImage(guide, landing) {
  for (const id of guide.galleryImageIds) {
    const image = landing.gallery.items.find((item) => item.id === id)?.image;
    if (image) return image;
  }
  return pickHeroImage(landing);
}
function localized(value, locale, fallbackAr = true) {
  if (!value) return "";
  const preferred = locale === "en" ? value.en : value.ar;
  if (preferred) return preferred;
  return fallbackAr ? value.ar : "";
}
function renderShell(options) {
  const { template, locale, origin, path: routePath, landing, trip, destinationGuide } = options;
  const dir = locale === "ar" ? "rtl" : "ltr";
  const settings = landing.settings;
  const brand = localized(settings.companyName, locale);
  let title = localized(settings.seoTitle, locale);
  let description = localized(settings.seoDescription, locale);
  let coverImage = pickHeroImage(landing);
  let jsonLd = null;
  if (trip) {
    const seo = buildTripSeo(trip, {
      locale,
      brand,
      origin,
      path: routePath
    });
    title = seo.title;
    description = seo.description;
    coverImage = trip.images[0]?.image ?? coverImage;
    jsonLd = buildTripJsonLd(trip, { locale, brand, origin, path: routePath });
  } else if (destinationGuide) {
    const destinationCover = pickDestinationImage(destinationGuide, landing);
    const seo = buildDestinationSeo(destinationGuide, {
      locale,
      brand,
      origin,
      path: routePath,
      imageUrl: destinationCover?.url ?? null,
      tripCount: landing.trips.filter((trip2) => trip2.destination?.slug === destinationGuide.slug).length
    });
    title = seo.title;
    description = seo.description;
    coverImage = destinationCover ?? coverImage;
    jsonLd = buildDestinationJsonLd(destinationGuide, {
      locale,
      brand,
      origin,
      path: routePath,
      imageUrl: destinationCover?.url ?? null,
      trips: landing.trips.filter((trip2) => trip2.destination?.slug === destinationGuide.slug).map((trip2) => ({
        name: localized(trip2.title, locale),
        url: `${origin}/${locale}/trips/${encodeURIComponent(trip2.slug)}`,
        priceAmount: trip2.priceAmount
      }))
    });
  }
  const siteData = escapeJsonForScript(JSON.stringify(trip ? { ...landing, trip } : landing));
  let head = template.replace(/<title>[\s\S]*?<\/title>/i, "").replace(/<meta\s+name="description"[^>]*>/i, "").replace(/<meta\s+property="og:[^"]*"[^>]*>/gi, "").replace(/<meta\s+name="twitter:[^"]*"[^>]*>/gi, "");
  const injectedHead = [
    buildHeadTags({ locale, origin, path: routePath, title, description, imageUrl: coverImage?.url ?? null }),
    heroPreloadLinks(pickHeroImage(landing)),
    supabasePreconnect(options.supabaseOrigin ?? null),
    `<script id="site-data" type="application/json">${siteData}</script>`,
    jsonLd ? `<script id="everyday-jsonld" type="application/ld+json">${escapeJsonForScript(
      JSON.stringify(jsonLd)
    )}</script>` : ""
  ].filter(Boolean).join("\n    ");
  head = head.replace("</head>", `    ${injectedHead}
  </head>`);
  head = head.replace(/<html[^>]*>/i, `<html lang="${locale}" dir="${dir}">`);
  return head;
}
function safeRenderShell(options) {
  if (!options.template) {
    return { html: "", injected: false };
  }
  try {
    return { html: renderShell({ ...options, template: options.template }), injected: true };
  } catch (error) {
    console.error("[html-shell] injection failed, serving the plain template:", error);
    return { html: options.template, injected: false };
  }
}

// server/routes.ts
import crypto3 from "node:crypto";
import fs3 from "node:fs";
import path3 from "node:path";
import express from "express";
import { z as z2 } from "zod";

// server/auth.ts
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
var BCRYPT_COST = 12;
var SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1e3;
var SESSION_REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1e3;
var LOCKOUT_WINDOW_MS = 15 * 60 * 1e3;
var MAX_LOGIN_FAILURES = 5;
var DUMMY_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKcEe.W0zQ6n4q5R7sT8uV9wX0yZ1aB2cD3e.";
var SESSION_COOKIE_NAME = "__Host-session";
var FALLBACK_COOKIE_NAME = "ed_session";
function toUser(row) {
  return {
    id: String(row.id),
    username: String(row.username),
    passwordHash: String(row.password_hash),
    role: row.role ?? "OWNER",
    mustChangePassword: Boolean(row.must_change_password),
    createdAt: String(row.created_at)
  };
}
function toSession(row) {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    tokenHash: String(row.token_hash),
    expiresAt: String(row.expires_at),
    lastRefreshedAt: String(row.last_refreshed_at),
    createdAt: String(row.created_at)
  };
}
function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_COST);
}
function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}
async function runDummyHashCheck(password) {
  await bcrypt.compare(password, DUMMY_HASH);
}
function hashSessionToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}
function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket.remoteAddress || "unknown";
}
function getAttemptKey(username, ip) {
  return crypto.createHash("sha256").update(`${username.toLowerCase().trim()}|${ip}`).digest("hex");
}
async function countOwners() {
  const { count, error } = await getSupabaseAdmin().from("users").select("id", { count: "exact", head: true }).eq("role", "OWNER");
  if (error) throw new Error(`Failed to count owners: ${error.message}`);
  return count ?? 0;
}
async function findOwnerByUsername(username) {
  const { data, error } = await getSupabaseAdmin().from("users").select("*").eq("username", username.toLowerCase()).eq("role", "OWNER").maybeSingle();
  if (error) throw new Error(`Failed to load user: ${error.message}`);
  return data ? toUser(data) : null;
}
async function findFirstOwner() {
  const { data, error } = await getSupabaseAdmin().from("users").select("*").eq("role", "OWNER").order("created_at", { ascending: true }).limit(1).maybeSingle();
  if (error) throw new Error(`Failed to load owner: ${error.message}`);
  return data ? toUser(data) : null;
}
async function findUserById(id) {
  const { data, error } = await getSupabaseAdmin().from("users").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Failed to load user: ${error.message}`);
  return data ? toUser(data) : null;
}
async function createUser(input) {
  const row = {
    id: crypto.randomUUID(),
    username: input.username.toLowerCase(),
    password_hash: input.passwordHash,
    role: input.role ?? "OWNER",
    must_change_password: input.mustChangePassword ?? false,
    created_at: (/* @__PURE__ */ new Date()).toISOString()
  };
  const { data, error } = await getSupabaseAdmin().from("users").insert(row).select("*").single();
  if (error || !data) {
    throw new Error(`Failed to create user: ${error?.message ?? "unknown error"}`);
  }
  return toUser(data);
}
async function updateUser(id, patch) {
  const row = {};
  if (patch.username !== void 0) row.username = patch.username.toLowerCase();
  if (patch.passwordHash !== void 0) row.password_hash = patch.passwordHash;
  if (patch.mustChangePassword !== void 0) row.must_change_password = patch.mustChangePassword;
  const { data, error } = await getSupabaseAdmin().from("users").update(row).eq("id", id).select("*").single();
  if (error || !data) {
    throw new Error(`Failed to update user: ${error?.message ?? "unknown error"}`);
  }
  return toUser(data);
}
async function createSessionForUser(userId) {
  const supabase = getSupabaseAdmin();
  const token = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(token);
  const now = Date.now();
  const expiresAt = new Date(now + SESSION_TTL_MS).toISOString();
  await supabase.from("sessions").delete().lt("expires_at", new Date(now).toISOString());
  const { error } = await supabase.from("sessions").insert({
    id: crypto.randomUUID(),
    user_id: userId,
    token_hash: tokenHash,
    expires_at: expiresAt,
    last_refreshed_at: new Date(now).toISOString(),
    created_at: new Date(now).toISOString()
  });
  if (error) throw new Error(`Failed to create session: ${error.message}`);
  return { token, expiresAt };
}
async function findSessionByToken(token) {
  const tokenHash = hashSessionToken(token);
  const { data, error } = await getSupabaseAdmin().from("sessions").select("*").eq("token_hash", tokenHash).maybeSingle();
  if (error) throw new Error(`Failed to load session: ${error.message}`);
  return data ? toSession(data) : null;
}
async function deleteSessionById(id) {
  const { error } = await getSupabaseAdmin().from("sessions").delete().eq("id", id);
  if (error) throw new Error(`Failed to delete session: ${error.message}`);
}
async function deleteSessionByToken(token) {
  const tokenHash = hashSessionToken(token);
  const { error } = await getSupabaseAdmin().from("sessions").delete().eq("token_hash", tokenHash);
  if (error) throw new Error(`Failed to delete session: ${error.message}`);
}
async function deleteOtherSessions(userId, keepToken) {
  let query = getSupabaseAdmin().from("sessions").delete().eq("user_id", userId);
  if (keepToken) {
    query = query.neq("token_hash", hashSessionToken(keepToken));
  }
  const { error } = await query;
  if (error) throw new Error(`Failed to delete sessions: ${error.message}`);
}
async function deleteAllSessions() {
  const { error } = await getSupabaseAdmin().from("sessions").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  if (error) throw new Error(`Failed to delete sessions: ${error.message}`);
}
async function refreshSession(session) {
  const now = Date.now();
  const { error } = await getSupabaseAdmin().from("sessions").update({
    expires_at: new Date(now + SESSION_TTL_MS).toISOString(),
    last_refreshed_at: new Date(now).toISOString()
  }).eq("id", session.id);
  if (error) throw new Error(`Failed to refresh session: ${error.message}`);
}
async function isLoginLocked(username, ip) {
  const key = getAttemptKey(username, ip);
  const cutoff = new Date(Date.now() - LOCKOUT_WINDOW_MS).toISOString();
  const { count, error } = await getSupabaseAdmin().from("login_attempts").select("id", { count: "exact", head: true }).eq("key", key).gte("created_at", cutoff);
  if (error) throw new Error(`Failed to check login attempts: ${error.message}`);
  return (count ?? 0) >= MAX_LOGIN_FAILURES;
}
async function recordFailedLogin(username, ip) {
  const supabase = getSupabaseAdmin();
  const key = getAttemptKey(username, ip);
  const cutoff = new Date(Date.now() - LOCKOUT_WINDOW_MS).toISOString();
  await supabase.from("login_attempts").delete().lt("created_at", cutoff);
  const { error } = await supabase.from("login_attempts").insert({
    id: crypto.randomUUID(),
    key,
    created_at: (/* @__PURE__ */ new Date()).toISOString()
  });
  if (error) throw new Error(`Failed to record login attempt: ${error.message}`);
}
async function clearFailedLogins(username, ip) {
  const key = getAttemptKey(username, ip);
  const { error } = await getSupabaseAdmin().from("login_attempts").delete().eq("key", key);
  if (error) throw new Error(`Failed to clear login attempts: ${error.message}`);
}
function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}
function extractTokenFromRequest(req) {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith("Bearer ")) {
    const bearer = auth.slice("Bearer ".length).trim();
    if (bearer) return { token: bearer, source: "bearer" };
  }
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME] || cookies[FALLBACK_COOKIE_NAME] || null;
  if (cookieToken) return { token: cookieToken, source: "cookie" };
  return { token: null, source: null };
}
function isSecureRequest(req) {
  const proto = req.headers["x-forwarded-proto"];
  return req.secure || proto === "https";
}
function setSessionCookie(req, res, token) {
  const secure = isSecureRequest(req);
  const maxAge = Math.floor(SESSION_TTL_MS / 1e3);
  if (secure) {
    const parts = [
      `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
      "Path=/",
      `Max-Age=${maxAge}`,
      "HttpOnly",
      "Secure",
      "SameSite=None",
      "Partitioned"
    ];
    res.setHeader("Set-Cookie", parts.join("; "));
  } else {
    const parts = [
      `${FALLBACK_COOKIE_NAME}=${encodeURIComponent(token)}`,
      "Path=/",
      `Max-Age=${maxAge}`,
      "HttpOnly",
      "SameSite=Lax"
    ];
    res.setHeader("Set-Cookie", parts.join("; "));
  }
}
function clearSessionCookie(req, res) {
  const secure = isSecureRequest(req);
  if (secure) {
    res.setHeader(
      "Set-Cookie",
      `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`
    );
  } else {
    res.setHeader(
      "Set-Cookie",
      `${FALLBACK_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`
    );
  }
}
function verifyMutationOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  const expectedHost = req.headers["x-forwarded-host"] || req.headers.host;
  if (!expectedHost) return false;
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host === expectedHost;
  } catch {
    return false;
  }
}
async function resolveOwnerFromRequest(req) {
  const { token } = extractTokenFromRequest(req);
  if (!token) return null;
  const session = await findSessionByToken(token);
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    await deleteSessionById(session.id);
    return null;
  }
  const user = await findUserById(session.userId);
  if (!user || user.role !== "OWNER") return null;
  return user;
}
async function requireOwner(req, res, next) {
  try {
    const { token, source } = extractTokenFromRequest(req);
    if (!token) {
      res.status(401).json({ error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D. \u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644." });
      return;
    }
    if (source === "cookie" && ["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
      if (!verifyMutationOrigin(req)) {
        res.status(403).json({ error: "Origin mismatch" });
        return;
      }
    }
    const session = await findSessionByToken(token);
    if (!session) {
      res.status(401).json({ error: "\u0627\u0646\u062A\u0647\u062A \u0627\u0644\u062C\u0644\u0633\u0629. \u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B." });
      return;
    }
    if (new Date(session.expiresAt).getTime() <= Date.now()) {
      await deleteSessionById(session.id);
      res.status(401).json({ error: "\u0627\u0646\u062A\u0647\u062A \u0627\u0644\u062C\u0644\u0633\u0629. \u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B." });
      return;
    }
    const user = await findUserById(session.userId);
    if (!user || user.role !== "OWNER") {
      res.status(401).json({ error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D." });
      return;
    }
    const lastRefreshed = new Date(session.lastRefreshedAt).getTime();
    if (Date.now() - lastRefreshed >= SESSION_REFRESH_INTERVAL_MS) {
      await refreshSession(session);
    }
    req.ownerUser = user;
    req.sessionToken = token;
    next();
  } catch (err) {
    next(err);
  }
}

// server/storage.ts
import crypto2 from "node:crypto";
import fs2 from "node:fs";
import path2 from "node:path";
var IS_SERVERLESS_READONLY = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
var LOCAL_UPLOAD_DIR = IS_SERVERLESS_READONLY ? path2.join("/tmp", "everyday-uploads") : path2.resolve(process.cwd(), "public", "uploads");
var MIME_TO_EXT = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif"
};
function extensionFor(options) {
  const mime = options?.mimeType?.toLowerCase() || "";
  if (MIME_TO_EXT[mime]) return MIME_TO_EXT[mime];
  const ext = options?.fileName?.split(".").pop()?.toLowerCase() || "";
  return /^[a-z0-9]{2,5}$/.test(ext) ? ext : "jpg";
}
function sanitizeFolder(folder) {
  return folder.replace(/[^a-z0-9/_-]/gi, "").replace(/^\/+|\/+$/g, "").slice(0, 120) || "everyday";
}
function sanitizeUploadKey(key) {
  if (!key) return null;
  const cleaned = key.replace(/[^a-z0-9-]/gi, "").toLowerCase().slice(0, 80);
  return /^[a-z0-9][a-z0-9-]{5,79}$/.test(cleaned) ? cleaned : null;
}
function imageVariantObjectId(provider, basePublicId, width, format) {
  const base = basePublicId.replace(/\.[a-z0-9]{2,5}$/i, "");
  if (provider === "STATIC") {
    return `local/${base.replace(/^local\//, "")}-w${width}.${format}`;
  }
  return `${base}-w${width}.${format}`;
}
function imageVariantBasePath(provider, basePublicId) {
  const base = basePublicId.replace(/\.[a-z0-9]{2,5}$/i, "");
  if (provider === "STATIC") {
    return `uploads/${base.replace(/^local\//, "")}`;
  }
  return base;
}
function getUploadTokenSecret() {
  return process.env.SESSION_SECRET || globalThis.__everydayUploadSecret || (globalThis.__everydayUploadSecret = crypto2.randomBytes(32).toString("hex"));
}
var SupabaseStorage = class {
  constructor() {
    this.provider = "SUPABASE";
  }
  async signUpload(folder = "everyday", options) {
    const bucket = getStorageBucket();
    const key = sanitizeUploadKey(options?.key) ?? crypto2.randomUUID();
    const objectPath = `${sanitizeFolder(folder)}/${key}.${extensionFor(options)}`;
    const { data, error } = await withSupabaseTimeout(
      getSupabaseAdmin().storage.from(bucket).createSignedUploadUrl(objectPath),
      "Supabase signed upload"
    );
    if (error || !data) {
      throw new Error(`Failed to sign Supabase upload: ${error?.message ?? "unknown error"}`);
    }
    const baseUrl = getSupabaseUrl() ?? "";
    const uploadUrl = /^https?:\/\//i.test(data.signedUrl) ? data.signedUrl : `${baseUrl}${data.signedUrl.startsWith("/") ? "" : "/"}${data.signedUrl}`;
    return {
      provider: "SUPABASE",
      uploadUrl,
      fields: {
        path: data.path ?? objectPath,
        token: data.token,
        bucket
      }
    };
  }
  async verify(publicId) {
    const bucket = getStorageBucket();
    const supabase = getSupabaseAdmin();
    const slash = publicId.lastIndexOf("/");
    const dir = slash >= 0 ? publicId.slice(0, slash) : "";
    const name = slash >= 0 ? publicId.slice(slash + 1) : publicId;
    const { data, error } = await withSupabaseTimeout(
      supabase.storage.from(bucket).list(dir, { search: name, limit: 100 }),
      "Supabase storage list"
    );
    if (error) {
      throw new Error(`Failed to verify Supabase upload: ${error.message}`);
    }
    const file = (data ?? []).find((item) => item.name === name);
    if (!file) {
      throw new Error("Uploaded file not found in Supabase Storage");
    }
    const metadata = file.metadata ?? {};
    const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(publicId);
    const format = MIME_TO_EXT[metadata.mimetype?.toLowerCase() ?? ""] || name.split(".").pop()?.toLowerCase() || "jpg";
    return {
      provider: "SUPABASE",
      publicId,
      url: publicData.publicUrl,
      width: 1600,
      height: 1200,
      bytes: metadata.size ?? metadata.contentLength ?? 0,
      format
    };
  }
  async destroy(publicId) {
    if (publicId.startsWith("seed/") || publicId.startsWith("local/")) return;
    const { error } = await withSupabaseTimeout(
      getSupabaseAdmin().storage.from(getStorageBucket()).remove([publicId]),
      "Supabase storage remove"
    );
    if (error) {
      console.error(`[ImageStorage] Supabase remove failed for ${publicId}: ${error.message}`);
    }
  }
  async exists(publicId) {
    const bucket = getStorageBucket();
    const slash = publicId.lastIndexOf("/");
    const dir = slash >= 0 ? publicId.slice(0, slash) : "";
    const name = slash >= 0 ? publicId.slice(slash + 1) : publicId;
    const { data, error } = await getSupabaseAdmin().storage.from(bucket).list(dir, { search: name, limit: 100 });
    if (error) {
      console.error(`[ImageStorage] Supabase exists check failed for ${publicId}: ${error.message}`);
      return false;
    }
    return (data ?? []).some((item) => item.name === name);
  }
  url(image) {
    return image.url;
  }
};
var CloudinaryStorage = class {
  constructor() {
    this.provider = "CLOUDINARY";
  }
  get config() {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;
    return { cloudName, apiKey, apiSecret, uploadPreset };
  }
  async signUpload(folder = "everyday") {
    const { cloudName, apiKey, apiSecret, uploadPreset } = this.config;
    const timestamp = Math.floor(Date.now() / 1e3).toString();
    const paramsToSign = {
      folder,
      timestamp,
      upload_preset: uploadPreset
    };
    const sortedString = Object.keys(paramsToSign).sort().map((k) => `${k}=${paramsToSign[k]}`).join("&");
    const signature = crypto2.createHash("sha1").update(`${sortedString}${apiSecret}`).digest("hex");
    return {
      provider: "CLOUDINARY",
      uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      fields: {
        api_key: apiKey,
        timestamp,
        folder,
        upload_preset: uploadPreset,
        signature
      }
    };
  }
  async verify(publicId) {
    const { cloudName, apiKey, apiSecret } = this.config;
    const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");
    const url = `https://api.cloudinary.com/v1_1/${cloudName}/resources/image/upload/${encodeURIComponent(publicId)}`;
    const res = await fetch(url, {
      headers: { Authorization: `Basic ${auth}` },
      signal: AbortSignal.timeout(8e3)
    });
    if (!res.ok) {
      throw new Error(`Cloudinary verification failed (${res.status})`);
    }
    const data = await res.json();
    return {
      provider: "CLOUDINARY",
      publicId: data.public_id,
      url: data.secure_url,
      width: data.width,
      height: data.height,
      bytes: data.bytes,
      format: data.format
    };
  }
  async destroy(publicId) {
    if (publicId.startsWith("seed/") || publicId.startsWith("local/")) return;
    const { cloudName, apiKey, apiSecret } = this.config;
    const timestamp = Math.floor(Date.now() / 1e3).toString();
    const signature = crypto2.createHash("sha1").update(`public_id=${publicId}&timestamp=${timestamp}${apiSecret}`).digest("hex");
    const body = new URLSearchParams({
      public_id: publicId,
      timestamp,
      api_key: apiKey,
      signature
    });
    try {
      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
        method: "POST",
        body,
        signal: AbortSignal.timeout(8e3)
      });
      if (!res.ok) {
        console.error(`[ImageStorage] Cloudinary destroy failed for ${publicId}: ${res.status}`);
      }
    } catch (err) {
      console.error(`[ImageStorage] Cloudinary destroy error for ${publicId}:`, err);
    }
  }
  /** Cloudinary URLs are transformed on the fly, so the app never stores variants there. */
  async exists() {
    return false;
  }
  url(image, opts) {
    if (image.provider !== "CLOUDINARY") return image.url;
    const { cloudName } = this.config;
    const width = opts?.width ? Math.min(2560, Math.max(200, Math.round(opts.width))) : 1200;
    return `https://res.cloudinary.com/${cloudName}/image/upload/f_auto,q_auto,c_fill,g_auto,w_${width}/${image.publicId}`;
  }
};
var StaticStorage = class {
  constructor() {
    this.provider = "STATIC";
  }
  async signUpload(folder = "everyday", options) {
    const exp = String(Date.now() + 5 * 60 * 1e3);
    const nonce = crypto2.randomBytes(12).toString("hex");
    const key = sanitizeUploadKey(options?.key);
    const sig = crypto2.createHmac("sha256", getUploadTokenSecret()).update(`${folder}:${key ?? ""}:${exp}:${nonce}`).digest("hex");
    return {
      provider: "STATIC",
      uploadUrl: "/api/uploads/local",
      fields: {
        folder,
        exp,
        nonce,
        signature: sig,
        ...key ? { key } : {}
      }
    };
  }
  verifyUploadSignature(fields) {
    const expNum = Number(fields.exp);
    if (!Number.isFinite(expNum) || Date.now() > expNum) return false;
    const expected = crypto2.createHmac("sha256", getUploadTokenSecret()).update(`${fields.folder}:${fields.key ?? ""}:${fields.exp}:${fields.nonce}`).digest("hex");
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(fields.signature || "", "utf8");
    return a.length === b.length && crypto2.timingSafeEqual(a, b);
  }
  async exists(publicId) {
    if (!publicId.startsWith("local/")) return false;
    const resolved = path2.resolve(LOCAL_UPLOAD_DIR, publicId.slice("local/".length));
    return resolved.startsWith(LOCAL_UPLOAD_DIR + path2.sep) && fs2.existsSync(resolved);
  }
  async verify(publicId) {
    if (!publicId.startsWith("local/")) {
      throw new Error("Invalid local publicId");
    }
    const fileName = publicId.slice("local/".length);
    const resolved = path2.resolve(LOCAL_UPLOAD_DIR, fileName);
    if (!resolved.startsWith(LOCAL_UPLOAD_DIR + path2.sep) || !fs2.existsSync(resolved)) {
      throw new Error("Uploaded file not found");
    }
    const stat = fs2.statSync(resolved);
    const ext = path2.extname(fileName).replace(".", "").toLowerCase() || "jpg";
    return {
      provider: "STATIC",
      publicId,
      url: `/uploads/${fileName}`,
      width: 1600,
      height: 1200,
      bytes: stat.size,
      format: ext
    };
  }
  async destroy(publicId) {
    if (!publicId.startsWith("local/")) return;
    const fileName = publicId.slice("local/".length);
    const resolved = path2.resolve(LOCAL_UPLOAD_DIR, fileName);
    if (!resolved.startsWith(LOCAL_UPLOAD_DIR + path2.sep)) return;
    try {
      if (fs2.existsSync(resolved)) {
        fs2.unlinkSync(resolved);
      }
    } catch (err) {
      console.error(`[ImageStorage] Static destroy error for ${publicId}:`, err);
    }
  }
  url(image) {
    return image.url;
  }
};
var staticStorage = new StaticStorage();
function getImageStorage() {
  const preference = process.env.IMAGE_STORAGE?.trim().toLowerCase();
  const hasSupabase = Boolean(
    process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
  const hasCloudinary = Boolean(process.env.CLOUDINARY_CLOUD_NAME) && Boolean(process.env.CLOUDINARY_API_KEY) && Boolean(process.env.CLOUDINARY_API_SECRET) && Boolean(process.env.CLOUDINARY_UPLOAD_PRESET);
  if (preference === "cloudinary" && hasCloudinary) return new CloudinaryStorage();
  if (preference === "static") return staticStorage;
  if (preference === "supabase") return new SupabaseStorage();
  if (hasSupabase) return new SupabaseStorage();
  if (hasCloudinary) return new CloudinaryStorage();
  return staticStorage;
}
function ensureLocalUploadDir() {
  if (!fs2.existsSync(LOCAL_UPLOAD_DIR)) {
    fs2.mkdirSync(LOCAL_UPLOAD_DIR, { recursive: true });
  }
  return LOCAL_UPLOAD_DIR;
}

// server/translation.ts
import { GoogleGenAI, Type } from "@google/genai";

// src/shared/translate-diff.ts
function prepareTranslationTasks(entries) {
  const tasks = [];
  const prepared = /* @__PURE__ */ new Map();
  for (const entry of entries) {
    const ar = entry.next.ar.trim();
    const en = entry.next.en.trim();
    const enManual = entry.force ? false : Boolean(entry.next.enManual);
    if (!ar) {
      prepared.set(entry.path, { ar: "", en: enManual ? en : "", enManual });
      continue;
    }
    const prevAr = entry.prev?.ar?.trim() ?? "";
    const arChanged = ar !== prevAr;
    const needsTranslation = entry.force || !enManual && (arChanged || en.length === 0);
    if (needsTranslation) {
      tasks.push({ path: entry.path, ar });
      prepared.set(entry.path, { ar, en, enManual: false });
    } else {
      prepared.set(entry.path, { ar, en, enManual });
    }
  }
  return {
    tasks,
    apply: (translatedMap, failedPaths) => {
      const out = /* @__PURE__ */ new Map();
      for (const [path4, base] of prepared.entries()) {
        if (translatedMap.has(path4)) {
          out.set(path4, {
            ar: base.ar,
            en: translatedMap.get(path4).trim(),
            enManual: false
          });
        } else if (failedPaths.has(path4)) {
          out.set(path4, {
            ar: base.ar,
            en: "",
            enManual: false
          });
        } else {
          out.set(path4, base);
        }
      }
      return out;
    }
  };
}

// server/translation.ts
var GoogleTranslateV2Provider = class {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.name = "google-v2";
  }
  async callApi(texts) {
    const res = await fetch(
      `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(this.apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          q: texts,
          source: "ar",
          target: "en",
          format: "text"
        }),
        signal: AbortSignal.timeout(8e3)
      }
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Google Translate API HTTP ${res.status}: ${errText.slice(0, 120)}`);
    }
    const data = await res.json();
    const items = data.data?.translations;
    if (!items || items.length !== texts.length) {
      throw new Error("Google Translate returned mismatched translation count");
    }
    return items.map((t) => t.translatedText);
  }
  async translate(texts) {
    if (texts.length === 0) return [];
    const totalChars = texts.reduce((sum, t) => sum + t.length, 0);
    try {
      const result = await this.callApi(texts);
      console.info(`[Translation:${this.name}] Translated ${totalChars} chars (${texts.length} fields)`);
      return result;
    } catch (firstErr) {
      console.warn(`[Translation:${this.name}] First attempt failed, retrying once:`, firstErr);
      const retryResult = await this.callApi(texts);
      console.info(`[Translation:${this.name}] Retry succeeded (${totalChars} chars)`);
      return retryResult;
    }
  }
};
var GeminiTranslateProvider = class {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.name = "gemini";
  }
  async callApi(texts) {
    const ai = new GoogleGenAI({ apiKey: this.apiKey });
    const prompt = [
      "Translate the following Egyptian/Modern Standard Arabic travel website texts into natural, concise, welcoming English.",
      'Return ONLY a JSON object matching the schema with a "translations" array of the exact same length and order.',
      "Preserve placeholders like {trip} and {url} untouched.",
      `Inputs JSON: ${JSON.stringify(texts)}`
    ].join("\n");
    const response = await Promise.race([
      ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          temperature: 0.2,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translations: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ["translations"]
          }
        }
      }),
      new Promise(
        (_, reject) => setTimeout(() => reject(new Error("Gemini translation timeout")), 8e3)
      )
    ]);
    const parsed = JSON.parse(response.text || "{}");
    if (!Array.isArray(parsed.translations) || parsed.translations.length !== texts.length) {
      throw new Error("Gemini returned mismatched translation array");
    }
    return parsed.translations;
  }
  async translate(texts) {
    if (texts.length === 0) return [];
    const totalChars = texts.reduce((sum, t) => sum + t.length, 0);
    try {
      const result = await this.callApi(texts);
      console.info(`[Translation:${this.name}] Translated ${totalChars} chars (${texts.length} fields)`);
      return result;
    } catch (firstErr) {
      console.warn(`[Translation:${this.name}] First attempt failed, retrying once:`, firstErr);
      const retryResult = await this.callApi(texts);
      console.info(`[Translation:${this.name}] Retry succeeded (${totalChars} chars)`);
      return retryResult;
    }
  }
};
function getTranslationProvider() {
  const configured = (process.env.TRANSLATION_PROVIDER || "").toLowerCase().trim();
  const googleKey = (process.env.GOOGLE_TRANSLATE_API_KEY || "").trim();
  const geminiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (configured === "none") return null;
  if (configured === "google") {
    return googleKey ? new GoogleTranslateV2Provider(googleKey) : null;
  }
  if (configured === "gemini") {
    return geminiKey ? new GeminiTranslateProvider(geminiKey) : null;
  }
  if (googleKey) return new GoogleTranslateV2Provider(googleKey);
  if (geminiKey) return new GeminiTranslateProvider(geminiKey);
  return null;
}
async function translateEntriesBatch(entries) {
  const diff = prepareTranslationTasks(entries);
  if (diff.tasks.length === 0) {
    return {
      resolved: diff.apply(/* @__PURE__ */ new Map(), /* @__PURE__ */ new Set()),
      failedPaths: [],
      translatedChars: 0
    };
  }
  const provider = getTranslationProvider();
  if (!provider) {
    const failed = new Set(diff.tasks.map((t) => t.path));
    return {
      resolved: diff.apply(/* @__PURE__ */ new Map(), failed),
      failedPaths: Array.from(failed),
      translatedChars: 0
    };
  }
  const texts = diff.tasks.map((t) => t.ar);
  const translatedChars = texts.reduce((sum, t) => sum + t.length, 0);
  try {
    const results = await provider.translate(texts, { source: "ar", target: "en" });
    const translatedMap = /* @__PURE__ */ new Map();
    diff.tasks.forEach((task, i) => {
      translatedMap.set(task.path, results[i] ?? "");
    });
    return {
      resolved: diff.apply(translatedMap, /* @__PURE__ */ new Set()),
      failedPaths: [],
      translatedChars
    };
  } catch (err) {
    console.error("[Translation] Batch translation failed; saving Arabic with empty English:", err);
    const failed = new Set(diff.tasks.map((t) => t.path));
    return {
      resolved: diff.apply(/* @__PURE__ */ new Map(), failed),
      failedPaths: Array.from(failed),
      translatedChars: 0
    };
  }
}

// src/shared/schemas.ts
import { z } from "zod";
var localizedTextSchema = z.object({
  ar: z.string().trim(),
  en: z.string().trim(),
  enManual: z.boolean().default(false)
});
var optionalLocalizedTextSchema = z.object({
  ar: z.string().trim(),
  en: z.string().trim(),
  enManual: z.boolean().default(false)
}).nullable().optional();
var httpsUrlSchema = z.string().trim().refine(
  (val) => {
    if (!val) return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === "https:";
    } catch {
      return false;
    }
  },
  { message: "\u064A\u062C\u0628 \u0623\u0646 \u064A\u0628\u062F\u0623 \u0627\u0644\u0631\u0627\u0628\u0637 \u0628\u0640 https://" }
);
function normalizeEgyptianWhatsapp(input) {
  const digits = input.replace(/\D/g, "");
  if (!digits) return "";
  if (/^01[0125]\d{8}$/.test(digits)) {
    return `2${digits}`;
  }
  if (/^201[0125]\d{8}$/.test(digits)) {
    return digits;
  }
  return "";
}
var egyptianPhoneInputSchema = z.string().trim().refine(
  (val) => {
    if (!val) return true;
    return normalizeEgyptianWhatsapp(val) !== "";
  },
  { message: "\u0623\u062F\u062E\u0644 \u0631\u0642\u0645 \u0647\u0627\u062A\u0641 \u0645\u0635\u0631\u064A \u0635\u062D\u064A\u062D \u064A\u0628\u062F\u0623 \u0628\u0640 010 \u0623\u0648 011 \u0623\u0648 012 \u0623\u0648 015 (11 \u0631\u0642\u0645\u0627\u064B)" }
);
var COMMON_PASSWORDS = /* @__PURE__ */ new Set([
  "1234567890",
  "0123456789",
  "password123",
  "password1234",
  "admin12345",
  "admin123456",
  "qwerty1234",
  "qwertyuiop",
  "everyday123",
  "everyday2026",
  "letmein123",
  "welcome123"
]);
function validatePasswordStrength(password, username) {
  if (password.length < 10) {
    return "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 10 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644";
  }
  const lower = password.toLowerCase();
  if (username && lower.includes(username.toLowerCase()) && username.trim().length >= 3) {
    return "\u0644\u0627 \u064A\u0645\u0643\u0646 \u0623\u0646 \u062A\u062D\u062A\u0648\u064A \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0639\u0644\u0649 \u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645";
  }
  if (COMMON_PASSWORDS.has(lower)) {
    return "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0634\u0627\u0626\u0639\u0629 \u062C\u062F\u0627\u064B\u060C \u0627\u062E\u062A\u0631 \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u0623\u0642\u0648\u0649";
  }
  return null;
}
var loginSchema = z.object({
  username: z.string().trim().min(1, "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0645\u0637\u0644\u0648\u0628").max(64),
  password: z.string().min(1, "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0645\u0637\u0644\u0648\u0628\u0629").max(128)
});
var usernameSchema = z.string().trim().toLowerCase().min(3, "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 3 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644").max(32, "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0637\u0648\u064A\u0644 \u062C\u062F\u0627\u064B").regex(/^[a-z0-9._-]+$/, "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u064A\u0642\u0628\u0644 \u0623\u062D\u0631\u0641 \u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629 \u0648\u0623\u0631\u0642\u0627\u0645 \u0641\u0642\u0637");
var setupOwnerSchema = z.object({
  username: usernameSchema,
  password: z.string().min(10, "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 10 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644").max(128)
});
var changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0645\u0637\u0644\u0648\u0628\u0629").max(128),
  newPassword: z.string().min(10, "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062C\u062F\u064A\u062F\u0629 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 10 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644").max(128)
});
var updateAccountSchema = z.object({
  currentPassword: z.string().min(1, "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0645\u0637\u0644\u0648\u0628\u0629").max(128),
  username: usernameSchema.optional(),
  newPassword: z.string().max(128).optional()
}).refine(
  (data) => Boolean(data.username) || Boolean(data.newPassword && data.newPassword.length > 0),
  { message: "\u0623\u062F\u062E\u0644 \u0627\u0633\u0645 \u0645\u0633\u062A\u062E\u062F\u0645 \u062C\u062F\u064A\u062F \u0623\u0648 \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u062C\u062F\u064A\u062F\u0629" }
);
var resetAccountSchema = z.object({
  recoveryCode: z.string().trim().min(1, "\u0631\u0645\u0632 \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0645\u0637\u0644\u0648\u0628").max(256),
  username: usernameSchema,
  newPassword: z.string().min(10, "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062C\u062F\u064A\u062F\u0629 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 10 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644").max(128)
});
var whyUsItemSchema = z.object({
  id: z.string().min(1),
  title: localizedTextSchema,
  body: localizedTextSchema
});
var updateHomeSettingsSchema = z.object({
  heroBadge: localizedTextSchema,
  heroTitle: localizedTextSchema,
  heroSubtitle: localizedTextSchema,
  heroDescription: localizedTextSchema,
  heroFeatures: z.array(localizedTextSchema).length(3),
  heroIntervalSeconds: z.number().int().min(3).max(15),
  showTripsSection: z.boolean(),
  showWhyUsSection: z.boolean(),
  showGallerySection: z.boolean(),
  showContactSection: z.boolean(),
  whyUsItems: z.array(whyUsItemSchema).max(4),
  heroImageIds: z.array(z.string().min(1))
});
var guideScriptsSchema = z.object({
  welcome: localizedTextSchema,
  trips: localizedTextSchema,
  whyUs: localizedTextSchema,
  reviews: localizedTextSchema,
  gallery: localizedTextSchema,
  contact: localizedTextSchema,
  about: localizedTextSchema
});
var updateSiteSettingsSchema = z.object({
  companyName: localizedTextSchema,
  logoImageId: z.string().nullable(),
  faviconImageId: z.string().nullable(),
  phone: egyptianPhoneInputSchema,
  whatsapp: egyptianPhoneInputSchema,
  email: z.string().trim().refine((v) => !v || z.string().email().safeParse(v).success, {
    message: "\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u063A\u064A\u0631 \u0635\u062D\u064A\u062D"
  }),
  address: localizedTextSchema,
  mapUrl: httpsUrlSchema,
  tiktokUrl: httpsUrlSchema,
  facebookUrl: httpsUrlSchema,
  instagramUrl: httpsUrlSchema,
  whatsappMessage: localizedTextSchema,
  seoTitle: localizedTextSchema,
  seoDescription: localizedTextSchema,
  ogImageId: z.string().nullable(),
  aboutTitle: localizedTextSchema,
  aboutBody: localizedTextSchema,
  tripsIntro: localizedTextSchema,
  galleryTitle: localizedTextSchema,
  contactIntro: localizedTextSchema,
  footerTagline: localizedTextSchema,
  guideEnabled: z.boolean(),
  guideName: localizedTextSchema,
  guideScripts: guideScriptsSchema
});
var destinationInputSchema = z.object({
  id: z.string().optional(),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/, "\u0627\u0644\u0631\u0627\u0628\u0637 \u064A\u062C\u0628 \u0623\u0646 \u064A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 \u0623\u062D\u0631\u0641 \u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629 \u0648\u0623\u0631\u0642\u0627\u0645 \u0648\u0634\u0631\u0637\u0627\u062A \u0641\u0642\u0637").optional(),
  name: localizedTextSchema.refine((v) => v.ar.length > 0, {
    message: "\u0627\u0633\u0645 \u0627\u0644\u0648\u062C\u0647\u0629 \u0628\u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0645\u0637\u0644\u0648\u0628"
  }),
  isActive: z.boolean().default(true)
});
var itineraryDayInputSchema = z.object({
  id: z.string().optional(),
  title: localizedTextSchema.refine((v) => v.ar.length > 0, {
    message: "\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u064A\u0648\u0645 \u0645\u0637\u0644\u0648\u0628"
  }),
  description: localizedTextSchema
});
var optionalActivityInputSchema = z.object({
  id: z.string().optional(),
  title: localizedTextSchema.refine((v) => v.ar.length > 0, {
    message: "\u0627\u0633\u0645 \u0627\u0644\u0646\u0634\u0627\u0637 \u0645\u0637\u0644\u0648\u0628"
  }),
  description: localizedTextSchema,
  pricing: z.enum(["FREE", "EXTRA_COST"]),
  priceAmount: z.number().int().positive().nullable().optional()
});
var tripInputSchema = z.object({
  title: localizedTextSchema.refine((v) => v.ar.length > 0, {
    message: "\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0631\u062D\u0644\u0629 \u0628\u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0645\u0637\u0644\u0648\u0628"
  }),
  destinationId: z.string().min(1, "\u0627\u062E\u062A\u0631 \u0627\u0644\u0648\u062C\u0647\u0629"),
  tagline: localizedTextSchema,
  badge: optionalLocalizedTextSchema,
  features: z.array(localizedTextSchema).min(0).max(4),
  description: localizedTextSchema,
  durationDays: z.number().int().positive().max(90).nullable().optional(),
  priceAmount: z.number().int().nonnegative().nullable().optional(),
  pricePrefix: z.enum(["NONE", "STARTING_FROM"]),
  priceUnit: z.enum(["PER_PERSON", "PER_TRIP", "NONE"]),
  status: z.enum(["DRAFT", "PUBLISHED", "HIDDEN"]),
  imageIds: z.array(z.string().min(1)),
  itinerary: z.array(itineraryDayInputSchema),
  optionalActivities: z.array(optionalActivityInputSchema)
}).superRefine((data, ctx) => {
  if (data.status === "PUBLISHED") {
    if (!data.title.ar.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["title", "ar"],
        message: "\u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0645\u0637\u0644\u0648\u0628 \u0644\u0644\u0646\u0634\u0631"
      });
    }
    if (!data.destinationId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["destinationId"],
        message: "\u0627\u0644\u0648\u062C\u0647\u0629 \u0645\u0637\u0644\u0648\u0628\u0629 \u0644\u0644\u0646\u0634\u0631"
      });
    }
    if (!data.tagline.ar.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["tagline", "ar"],
        message: "\u0627\u0644\u0648\u0635\u0641 \u0627\u0644\u0645\u062E\u062A\u0635\u0631 \u0645\u0637\u0644\u0648\u0628 \u0644\u0644\u0646\u0634\u0631"
      });
    }
    if (data.imageIds.length < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["imageIds"],
        message: "\u064A\u062C\u0628 \u0625\u0636\u0627\u0641\u0629 \u0635\u0648\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644 \u0642\u0628\u0644 \u0627\u0644\u0646\u0634\u0631"
      });
    }
    const validFeatures = data.features.filter((f) => f.ar.trim().length > 0);
    if (validFeatures.length < 2 || validFeatures.length > 4) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["features"],
        message: "\u064A\u062C\u0628 \u0625\u0636\u0627\u0641\u0629 \u0645\u0646 2 \u0625\u0644\u0649 4 \u0645\u0645\u064A\u0632\u0627\u062A \u0642\u0628\u0644 \u0627\u0644\u0646\u0634\u0631"
      });
    }
  }
});

// server/routes.ts
var ALLOWED_IMAGE_MIME_TO_EXT = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif"
};
var signRateWindow = /* @__PURE__ */ new Map();
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
function checkSignRateLimit(key) {
  const now = Date.now();
  const entry = signRateWindow.get(key);
  if (!entry || entry.resetAt <= now) {
    signRateWindow.set(key, { count: 1, resetAt: now + 6e4 });
    return true;
  }
  if (entry.count >= 40) return false;
  entry.count += 1;
  return true;
}
function isImageReferencedElsewhere(db, imageId, exclude) {
  if (db.siteSettings.logoImageId === imageId || db.siteSettings.faviconImageId === imageId || db.siteSettings.ogImageId === imageId) {
    return true;
  }
  if (db.heroImages.some((h) => h.imageId === imageId)) return true;
  if (db.tripImages.some((ti) => ti.imageId === imageId && ti.tripId !== exclude?.tripId)) {
    return true;
  }
  if (db.galleryImages.some((g) => g.imageId === imageId && g.id !== exclude?.galleryId)) {
    return true;
  }
  return false;
}
async function cleanupOrphanImages(imageIds) {
  const db = getDb();
  const storage = getImageStorage();
  const orphanIds = [];
  const remaining = [];
  for (const img of db.images) {
    if (imageIds.includes(img.id) && !isImageReferencedElsewhere(db, img.id)) {
      orphanIds.push(img.publicId);
    } else {
      remaining.push(img);
    }
  }
  await Promise.all(orphanIds.map((publicId) => storage.destroy(publicId)));
  db.images = remaining;
  await saveDb(db);
}
function createApiRouter() {
  const router = express.Router();
  router.get("/public/site", (_req, res) => {
    const db = getDb();
    res.json(buildPublicPayload(db));
  });
  router.get("/public/landing", (_req, res) => {
    const db = getDb();
    res.json(buildLandingPayload(db));
  });
  router.get("/public/trips/:slug", (req, res) => {
    const db = getDb();
    const trip = buildTripPayload(db, String(req.params.slug));
    if (!trip) {
      res.status(404).json({ error: "\u0627\u0644\u0631\u062D\u0644\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629" });
      return;
    }
    res.json({ trip });
  });
  router.get("/public/gallery", (req, res) => {
    const db = getDb();
    const offset = Math.max(0, Number(req.query.offset) || 0);
    const limit = Math.min(48, Math.max(1, Number(req.query.limit) || LANDING_GALLERY_LIMIT));
    res.json(buildGalleryPage(db, offset, limit));
  });
  router.get(
    "/auth/me",
    asyncHandler(async (req, res) => {
      const needsSetup = await countOwners() === 0;
      const user = await resolveOwnerFromRequest(req);
      const recoveryConfigured = Boolean(process.env.OWNER_RECOVERY_CODE?.trim());
      res.json({
        needsSetup,
        recoveryConfigured,
        user: user ? {
          id: user.id,
          username: user.username,
          role: user.role,
          mustChangePassword: user.mustChangePassword
        } : null
      });
    })
  );
  router.post(
    "/auth/setup",
    asyncHandler(async (req, res) => {
      if (await countOwners() > 0) {
        res.status(409).json({ error: "\u062A\u0645 \u0625\u0639\u062F\u0627\u062F \u062D\u0633\u0627\u0628 \u0627\u0644\u0645\u0627\u0644\u0643 \u0628\u0627\u0644\u0641\u0639\u0644." });
        return;
      }
      const parsed = setupOwnerSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || "\u0628\u064A\u0627\u0646\u0627\u062A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629" });
        return;
      }
      const pwError = validatePasswordStrength(parsed.data.password, parsed.data.username);
      if (pwError) {
        res.status(400).json({ error: pwError });
        return;
      }
      const passwordHash = await hashPassword(parsed.data.password);
      let user;
      try {
        user = await createUser({
          username: parsed.data.username,
          passwordHash,
          role: "OWNER",
          mustChangePassword: false
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : "";
        if (message.toLowerCase().includes("duplicate")) {
          res.status(409).json({ error: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0627\u0644\u0641\u0639\u0644." });
          return;
        }
        throw err;
      }
      const { token } = await createSessionForUser(user.id);
      setSessionCookie(req, res, token);
      res.status(201).json({
        token,
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
          mustChangePassword: user.mustChangePassword
        }
      });
    })
  );
  router.post(
    "/auth/login",
    asyncHandler(async (req, res) => {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0623\u0648 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629" });
        return;
      }
      const username = parsed.data.username.toLowerCase();
      const ip = getClientIp(req);
      if (await isLoginLocked(username, ip)) {
        res.status(429).json({
          error: "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0639\u062F\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0628\u0647\u0627. \u064A\u0631\u062C\u0649 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 15 \u062F\u0642\u064A\u0642\u0629 \u0648\u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u062C\u062F\u062F\u0627\u064B."
        });
        return;
      }
      const user = await findOwnerByUsername(username);
      if (!user) {
        await runDummyHashCheck(parsed.data.password);
        await recordFailedLogin(username, ip);
        res.status(401).json({ error: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0623\u0648 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629" });
        return;
      }
      const valid = await verifyPassword(parsed.data.password, user.passwordHash);
      if (!valid) {
        await recordFailedLogin(username, ip);
        res.status(401).json({ error: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0623\u0648 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629" });
        return;
      }
      await clearFailedLogins(username, ip);
      const { token } = await createSessionForUser(user.id);
      setSessionCookie(req, res, token);
      res.json({
        token,
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
          mustChangePassword: user.mustChangePassword
        }
      });
    })
  );
  router.post(
    "/auth/logout",
    asyncHandler(async (req, res) => {
      const { token } = extractTokenFromRequest(req);
      if (token) {
        await deleteSessionByToken(token);
      }
      clearSessionCookie(req, res);
      res.json({ ok: true });
    })
  );
  router.post(
    "/auth/change-password",
    requireOwner,
    asyncHandler(async (req, res) => {
      const parsed = changePasswordSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || "\u0628\u064A\u0627\u0646\u0627\u062A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629" });
        return;
      }
      const user = req.ownerUser;
      const currentValid = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
      if (!currentValid) {
        res.status(400).json({ error: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629" });
        return;
      }
      const strengthError = validatePasswordStrength(parsed.data.newPassword, user.username);
      if (strengthError) {
        res.status(400).json({ error: strengthError });
        return;
      }
      await updateUser(user.id, {
        passwordHash: await hashPassword(parsed.data.newPassword),
        mustChangePassword: false
      });
      await deleteOtherSessions(user.id, req.sessionToken);
      res.json({ ok: true });
    })
  );
  router.post(
    "/auth/update-account",
    requireOwner,
    asyncHandler(async (req, res) => {
      const parsed = updateAccountSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || "\u0628\u064A\u0627\u0646\u0627\u062A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629" });
        return;
      }
      const user = req.ownerUser;
      const currentValid = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
      if (!currentValid) {
        res.status(400).json({ error: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629" });
        return;
      }
      const nextUsername = parsed.data.username || user.username;
      const nextPassword = parsed.data.newPassword?.trim() ? parsed.data.newPassword : null;
      if (nextPassword) {
        const strengthError = validatePasswordStrength(nextPassword, nextUsername);
        if (strengthError) {
          res.status(400).json({ error: strengthError });
          return;
        }
      }
      let updated;
      try {
        updated = await updateUser(user.id, {
          username: nextUsername,
          passwordHash: nextPassword ? await hashPassword(nextPassword) : void 0,
          mustChangePassword: nextPassword ? false : void 0
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : "";
        if (message.toLowerCase().includes("duplicate")) {
          res.status(409).json({ error: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0627\u0644\u0641\u0639\u0644." });
          return;
        }
        throw err;
      }
      await deleteOtherSessions(user.id, req.sessionToken);
      res.json({
        ok: true,
        user: {
          id: updated.id,
          username: updated.username,
          role: updated.role,
          mustChangePassword: updated.mustChangePassword
        }
      });
    })
  );
  router.post(
    "/auth/reset-account",
    asyncHandler(async (req, res) => {
      const expectedCode = process.env.OWNER_RECOVERY_CODE?.trim();
      if (!expectedCode) {
        res.status(503).json({
          error: "\u0645\u064A\u0632\u0629 \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u063A\u064A\u0631 \u0645\u0641\u0639\u0651\u0644\u0629 \u0628\u0639\u062F. \u0623\u0636\u0641 \u0627\u0644\u0645\u062A\u063A\u064A\u0631 OWNER_RECOVERY_CODE \u0641\u064A \u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0628\u064A\u0626\u0629 \u0639\u0644\u0649 \u0627\u0644\u062E\u0627\u062F\u0645 \u0623\u0648\u0644\u0627\u064B."
        });
        return;
      }
      const ip = getClientIp(req);
      if (await isLoginLocked("__owner_recovery__", ip)) {
        res.status(429).json({
          error: "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0639\u062F\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0628\u0647\u0627. \u064A\u0631\u062C\u0649 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 15 \u062F\u0642\u064A\u0642\u0629 \u0648\u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u062C\u062F\u062F\u0627\u064B."
        });
        return;
      }
      const parsed = resetAccountSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || "\u0628\u064A\u0627\u0646\u0627\u062A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629" });
        return;
      }
      const submittedDigest = crypto3.createHash("sha256").update(parsed.data.recoveryCode).digest();
      const expectedDigest = crypto3.createHash("sha256").update(expectedCode).digest();
      if (!crypto3.timingSafeEqual(submittedDigest, expectedDigest)) {
        await recordFailedLogin("__owner_recovery__", ip);
        res.status(401).json({ error: "\u0631\u0645\u0632 \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u063A\u064A\u0631 \u0635\u062D\u064A\u062D" });
        return;
      }
      const strengthError = validatePasswordStrength(parsed.data.newPassword, parsed.data.username);
      if (strengthError) {
        res.status(400).json({ error: strengthError });
        return;
      }
      await clearFailedLogins("__owner_recovery__", ip);
      const passwordHash = await hashPassword(parsed.data.newPassword);
      const existingOwner = await findFirstOwner();
      const owner = existingOwner ? await updateUser(existingOwner.id, {
        username: parsed.data.username,
        passwordHash,
        mustChangePassword: false
      }) : await createUser({
        username: parsed.data.username,
        passwordHash,
        role: "OWNER",
        mustChangePassword: false
      });
      await deleteAllSessions();
      const { token } = await createSessionForUser(owner.id);
      setSessionCookie(req, res, token);
      res.json({
        token,
        user: {
          id: owner.id,
          username: owner.username,
          role: owner.role,
          mustChangePassword: owner.mustChangePassword
        }
      });
    })
  );
  router.post(
    "/uploads/sign",
    requireOwner,
    asyncHandler(async (req, res) => {
      const ip = getClientIp(req);
      if (!checkSignRateLimit(`${req.ownerUser.id}:${ip}`)) {
        res.status(429).json({ error: "\u0637\u0644\u0628\u0627\u062A \u0631\u0641\u0639 \u0643\u062B\u064A\u0631\u0629 \u062C\u062F\u0627\u064B. \u0627\u0646\u062A\u0638\u0631 \u062F\u0642\u064A\u0642\u0629 \u0648\u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B." });
        return;
      }
      const folder = typeof req.body?.folder === "string" ? req.body.folder.replace(/[^a-z0-9/_-]/gi, "") : "everyday";
      const fileName = typeof req.body?.fileName === "string" ? req.body.fileName : void 0;
      const mimeType = typeof req.body?.mimeType === "string" ? req.body.mimeType : void 0;
      const key = typeof req.body?.key === "string" ? req.body.key : void 0;
      const storage = getImageStorage();
      res.json(await storage.signUpload(folder || "everyday", { fileName, mimeType, key }));
    })
  );
  router.post(
    "/uploads/local",
    requireOwner,
    express.raw({ type: ["image/*", "application/octet-stream"], limit: "26mb" }),
    (req, res) => {
      const folder = String(req.headers["x-upload-folder"] || "everyday");
      const exp = String(req.headers["x-upload-exp"] || "");
      const nonce = String(req.headers["x-upload-nonce"] || "");
      const signature = String(req.headers["x-upload-signature"] || "");
      const key = sanitizeUploadKey(String(req.headers["x-upload-key"] || "")) ?? void 0;
      if (!staticStorage.verifyUploadSignature({ folder, exp, nonce, signature, key })) {
        res.status(403).json({ error: "\u062A\u0648\u0642\u064A\u0639 \u0627\u0644\u0631\u0641\u0639 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0623\u0648 \u0645\u0646\u062A\u0647\u064A \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629" });
        return;
      }
      const contentType = String(req.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
      const ext = ALLOWED_IMAGE_MIME_TO_EXT[contentType];
      if (!ext) {
        res.status(400).json({ error: "\u0635\u064A\u063A\u0629 \u0627\u0644\u0645\u0644\u0641 \u063A\u064A\u0631 \u0645\u062F\u0639\u0648\u0645\u0629 (JPEG, PNG, WebP, HEIC \u0641\u0642\u0637)" });
        return;
      }
      const body = req.body;
      if (!Buffer.isBuffer(body) || body.length === 0 || body.length > 25 * 1024 * 1024) {
        res.status(400).json({ error: "\u062D\u062C\u0645 \u0627\u0644\u0635\u0648\u0631\u0629 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0623\u0642\u0644 \u0645\u0646 25 \u0645\u064A\u062C\u0627\u0628\u0627\u064A\u062A" });
        return;
      }
      const uploadDir = ensureLocalUploadDir();
      const fileName = `${key ?? crypto3.randomUUID()}.${ext}`;
      const targetPath = path3.resolve(uploadDir, fileName);
      if (!targetPath.startsWith(uploadDir + path3.sep)) {
        res.status(400).json({ error: "\u0645\u0633\u0627\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" });
        return;
      }
      fs3.writeFileSync(targetPath, body);
      const width = Math.min(2560, Math.max(100, Number(req.headers["x-upload-width"]) || 1600));
      const height = Math.min(2560, Math.max(100, Number(req.headers["x-upload-height"]) || 1200));
      res.json({
        public_id: `local/${fileName}`,
        url: `/uploads/${fileName}`,
        width,
        height,
        bytes: body.length,
        format: ext
      });
    }
  );
  router.post(
    "/uploads/verify",
    requireOwner,
    asyncHandler(async (req, res) => {
      const schema = z2.object({
        publicId: z2.string().min(1),
        widthHint: z2.number().int().positive().max(2560).optional(),
        heightHint: z2.number().int().positive().max(2560).optional(),
        avgColor: z2.string().regex(/^#[0-9a-f]{6}$/i).nullish(),
        variants: z2.object({
          format: z2.enum(["webp", "jpg"]),
          widths: z2.array(z2.number().int().positive()).min(1).max(6)
        }).nullish()
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0635\u0648\u0631\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629" });
        return;
      }
      try {
        const storage = getImageStorage();
        const verified = await storage.verify(parsed.data.publicId);
        const useClientDimensions = verified.provider !== "CLOUDINARY";
        const sourceWidth = parsed.data.widthHint ?? verified.width;
        let variants = null;
        if (parsed.data.variants && verified.provider !== "CLOUDINARY") {
          const format = parsed.data.variants.format;
          const widths = Array.from(new Set(parsed.data.variants.widths)).filter((width) => width <= sourceWidth).sort((a, b) => a - b);
          if (widths.length > 0) {
            const objectIds = widths.map(
              (width) => imageVariantObjectId(verified.provider, verified.publicId, width, format)
            );
            const found = await Promise.all(objectIds.map((objectId) => storage.exists(objectId)));
            if (found.some((exists) => !exists)) {
              res.status(400).json({ error: "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0646\u0633\u062E \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0645\u0631\u0641\u0648\u0639\u0629" });
              return;
            }
            variants = {
              format,
              widths,
              basePath: imageVariantBasePath(verified.provider, verified.publicId)
            };
          }
        }
        const image = {
          id: crypto3.randomUUID(),
          provider: verified.provider,
          publicId: verified.publicId,
          url: storage.url(
            { provider: verified.provider, publicId: verified.publicId, url: verified.url },
            { width: 1600 }
          ),
          width: useClientDimensions && parsed.data.widthHint ? parsed.data.widthHint : verified.width,
          height: useClientDimensions && parsed.data.heightHint ? parsed.data.heightHint : verified.height,
          bytes: verified.bytes,
          format: verified.format,
          variants,
          avgColor: parsed.data.avgColor ?? null,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        const db = getDb();
        db.images.push(image);
        await saveDb(db);
        res.status(201).json({ image });
      } catch (err) {
        console.error("Image verify failed:", err);
        res.status(400).json({ error: "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0645\u0631\u0641\u0648\u0639\u0629" });
      }
    })
  );
  router.get("/admin/data", requireOwner, (_req, res) => {
    const db = getDb();
    const imageMap = new Map(db.images.map((i) => [i.id, i]));
    res.json({
      settings: {
        ...db.siteSettings,
        logoImage: db.siteSettings.logoImageId ? imageMap.get(db.siteSettings.logoImageId) ?? null : null,
        faviconImage: db.siteSettings.faviconImageId ? imageMap.get(db.siteSettings.faviconImageId) ?? null : null,
        ogImage: db.siteSettings.ogImageId ? imageMap.get(db.siteSettings.ogImageId) ?? null : null
      },
      heroImages: [...db.heroImages].sort((a, b) => a.sortOrder - b.sortOrder).map((h) => ({ ...h, image: imageMap.get(h.imageId) })).filter((h) => Boolean(h.image)),
      destinations: [...db.destinations].sort((a, b) => a.sortOrder - b.sortOrder),
      trips: hydrateTrips(db, true),
      galleryImages: [...db.galleryImages].sort((a, b) => a.sortOrder - b.sortOrder).map((g) => ({ ...g, image: imageMap.get(g.imageId) })).filter((g) => Boolean(g.image)),
      images: db.images
    });
  });
  router.put("/admin/home", requireOwner, async (req, res) => {
    const parsed = updateHomeSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "\u0628\u064A\u0627\u0646\u0627\u062A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629" });
      return;
    }
    const forceFields = new Set(Array.isArray(req.body?.forceTranslateFields) ? req.body.forceTranslateFields : []);
    const db = getDb();
    const prev = db.siteSettings;
    const input = parsed.data;
    const entries = [
      { path: "heroBadge", next: input.heroBadge, prev: prev.heroBadge, force: forceFields.has("heroBadge") },
      { path: "heroTitle", next: input.heroTitle, prev: prev.heroTitle, force: forceFields.has("heroTitle") },
      { path: "heroSubtitle", next: input.heroSubtitle, prev: prev.heroSubtitle, force: forceFields.has("heroSubtitle") },
      { path: "heroDescription", next: input.heroDescription, prev: prev.heroDescription, force: forceFields.has("heroDescription") }
    ];
    input.heroFeatures.forEach((f, idx) => {
      entries.push({
        path: `heroFeatures.${idx}`,
        next: f,
        prev: prev.heroFeatures[idx],
        force: forceFields.has(`heroFeatures.${idx}`)
      });
    });
    input.whyUsItems.forEach((item, idx) => {
      const prevItem = prev.whyUsItems.find((p) => p.id === item.id) || prev.whyUsItems[idx];
      entries.push(
        { path: `whyUs.${idx}.title`, next: item.title, prev: prevItem?.title, force: forceFields.has(`whyUs.${idx}.title`) },
        { path: `whyUs.${idx}.body`, next: item.body, prev: prevItem?.body, force: forceFields.has(`whyUs.${idx}.body`) }
      );
    });
    const { resolved, failedPaths, translatedChars } = await translateEntriesBatch(entries);
    const oldHeroIds = db.heroImages.map((h) => h.imageId);
    db.siteSettings = {
      ...prev,
      heroBadge: resolved.get("heroBadge"),
      heroTitle: resolved.get("heroTitle"),
      heroSubtitle: resolved.get("heroSubtitle"),
      heroDescription: resolved.get("heroDescription"),
      heroFeatures: input.heroFeatures.map((_, idx) => resolved.get(`heroFeatures.${idx}`)),
      heroIntervalSeconds: input.heroIntervalSeconds,
      showTripsSection: input.showTripsSection,
      showWhyUsSection: input.showWhyUsSection,
      showGallerySection: input.showGallerySection,
      showContactSection: input.showContactSection,
      whyUsItems: input.whyUsItems.map((item, idx) => ({
        id: item.id,
        title: resolved.get(`whyUs.${idx}.title`),
        body: resolved.get(`whyUs.${idx}.body`)
      }))
    };
    const validImageSet = new Set(db.images.map((i) => i.id));
    db.heroImages = input.heroImageIds.filter((id) => validImageSet.has(id)).map((imageId, idx) => ({
      id: crypto3.randomUUID(),
      imageId,
      sortOrder: idx
    }));
    await saveDb(db);
    const removedIds = oldHeroIds.filter((id) => !input.heroImageIds.includes(id));
    if (removedIds.length > 0) {
      await cleanupOrphanImages(removedIds);
    }
    res.json({ ok: true, failedFields: failedPaths, translatedChars });
  });
  router.put("/admin/settings", requireOwner, async (req, res) => {
    const parsed = updateSiteSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "\u0628\u064A\u0627\u0646\u0627\u062A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629" });
      return;
    }
    const forceFields = new Set(Array.isArray(req.body?.forceTranslateFields) ? req.body.forceTranslateFields : []);
    const db = getDb();
    const prev = db.siteSettings;
    const input = parsed.data;
    const localizedFields = [
      "companyName",
      "address",
      "whatsappMessage",
      "seoTitle",
      "seoDescription",
      "aboutTitle",
      "aboutBody",
      "tripsIntro",
      "galleryTitle",
      "contactIntro",
      "footerTagline"
    ];
    const entries = localizedFields.map((key) => ({
      path: key,
      next: input[key],
      prev: prev[key],
      force: forceFields.has(key)
    }));
    entries.push({
      path: "guideName",
      next: input.guideName,
      prev: prev.guideName,
      force: forceFields.has("guideName")
    });
    for (const key of GUIDE_SCRIPT_KEYS) {
      entries.push({
        path: `guideScripts.${key}`,
        next: input.guideScripts[key],
        prev: prev.guideScripts[key],
        force: forceFields.has(`guideScripts.${key}`)
      });
    }
    const { resolved, failedPaths, translatedChars } = await translateEntriesBatch(entries);
    const oldAssetIds = [prev.logoImageId, prev.faviconImageId, prev.ogImageId].filter(
      (id) => Boolean(id)
    );
    const normalizedWhatsapp = input.whatsapp ? normalizeEgyptianWhatsapp(input.whatsapp) : input.phone ? normalizeEgyptianWhatsapp(input.phone) : "";
    db.siteSettings = {
      ...prev,
      companyName: resolved.get("companyName"),
      logoImageId: input.logoImageId,
      faviconImageId: input.faviconImageId,
      phone: input.phone,
      whatsapp: normalizedWhatsapp,
      email: input.email,
      address: resolved.get("address"),
      mapUrl: input.mapUrl,
      tiktokUrl: input.tiktokUrl,
      facebookUrl: input.facebookUrl,
      instagramUrl: input.instagramUrl,
      whatsappMessage: resolved.get("whatsappMessage"),
      seoTitle: resolved.get("seoTitle"),
      seoDescription: resolved.get("seoDescription"),
      ogImageId: input.ogImageId,
      aboutTitle: resolved.get("aboutTitle"),
      aboutBody: resolved.get("aboutBody"),
      tripsIntro: resolved.get("tripsIntro"),
      galleryTitle: resolved.get("galleryTitle"),
      contactIntro: resolved.get("contactIntro"),
      footerTagline: resolved.get("footerTagline"),
      guideEnabled: input.guideEnabled,
      guideName: resolved.get("guideName"),
      guideScripts: Object.fromEntries(
        GUIDE_SCRIPT_KEYS.map((key) => [key, resolved.get(`guideScripts.${key}`)])
      )
    };
    await saveDb(db);
    const nextAssets = /* @__PURE__ */ new Set([input.logoImageId, input.faviconImageId, input.ogImageId]);
    const removed = oldAssetIds.filter((id) => !nextAssets.has(id));
    if (removed.length > 0) {
      await cleanupOrphanImages(removed);
    }
    res.json({ ok: true, failedFields: failedPaths, translatedChars });
  });
  router.post("/admin/destinations", requireOwner, async (req, res) => {
    const parsed = destinationInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "\u0628\u064A\u0627\u0646\u0627\u062A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629" });
      return;
    }
    const db = getDb();
    const { resolved, failedPaths, translatedChars } = await translateEntriesBatch([
      { path: "name", next: parsed.data.name, prev: null, force: Boolean(req.body?.forceTranslate) }
    ]);
    const name = resolved.get("name");
    const baseSlug = slugifyAscii(parsed.data.slug || name.en || parsed.data.name.ar, "dest");
    let slug = baseSlug;
    let suffix = 2;
    while (db.destinations.some((d) => d.slug === slug)) {
      slug = `${baseSlug}-${suffix++}`;
    }
    const dest = {
      id: crypto3.randomUUID(),
      slug,
      name,
      sortOrder: db.destinations.length,
      isActive: parsed.data.isActive
    };
    db.destinations.push(dest);
    await saveDb(db);
    res.status(201).json({ destination: dest, failedFields: failedPaths, translatedChars });
  });
  router.put("/admin/destinations/:id", requireOwner, async (req, res) => {
    const parsed = destinationInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "\u0628\u064A\u0627\u0646\u0627\u062A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629" });
      return;
    }
    const db = getDb();
    const dest = db.destinations.find((d) => d.id === req.params.id);
    if (!dest) {
      res.status(404).json({ error: "\u0627\u0644\u0648\u062C\u0647\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629" });
      return;
    }
    const { resolved, failedPaths, translatedChars } = await translateEntriesBatch([
      {
        path: "name",
        next: parsed.data.name,
        prev: dest.name,
        force: Boolean(req.body?.forceTranslate)
      }
    ]);
    dest.name = resolved.get("name");
    dest.isActive = parsed.data.isActive;
    await saveDb(db);
    res.json({ destination: dest, failedFields: failedPaths, translatedChars });
  });
  router.patch("/admin/destinations/reorder", requireOwner, async (req, res) => {
    const schema = z2.object({ orderedIds: z2.array(z2.string()) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "\u062A\u0631\u062A\u064A\u0628 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" });
      return;
    }
    const db = getDb();
    const orderMap = new Map(parsed.data.orderedIds.map((id, i) => [id, i]));
    db.destinations.forEach((d) => {
      if (orderMap.has(d.id)) d.sortOrder = orderMap.get(d.id);
    });
    await saveDb(db);
    res.json({ ok: true });
  });
  router.delete("/admin/destinations/:id", requireOwner, async (req, res) => {
    const db = getDb();
    if (db.trips.some((t) => t.destinationId === req.params.id)) {
      res.status(400).json({ error: "\u0644\u0627 \u064A\u0645\u0643\u0646 \u062D\u0630\u0641 \u0648\u062C\u0647\u0629 \u0645\u0631\u062A\u0628\u0637\u0629 \u0628\u0631\u062D\u0644\u0627\u062A \u062D\u0627\u0644\u064A\u0629. \u0642\u0645 \u0628\u062A\u0639\u0637\u064A\u0644\u0647\u0627 \u0623\u0648 \u0646\u0642\u0644 \u0627\u0644\u0631\u062D\u0644\u0627\u062A \u0623\u0648\u0644\u0627\u064B." });
      return;
    }
    db.destinations = db.destinations.filter((d) => d.id !== req.params.id);
    await saveDb(db);
    res.json({ ok: true });
  });
  router.post("/admin/gallery", requireOwner, async (req, res) => {
    const schema = z2.object({ imageIds: z2.array(z2.string().min(1)).min(1) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "\u0627\u062E\u062A\u0631 \u0635\u0648\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644" });
      return;
    }
    const db = getDb();
    const validImages = new Set(db.images.map((i) => i.id));
    let nextOrder = db.galleryImages.length;
    const created = [];
    for (const imageId of parsed.data.imageIds) {
      if (!validImages.has(imageId)) continue;
      const item = {
        id: crypto3.randomUUID(),
        imageId,
        caption: { ar: "", en: "", enManual: false },
        sortOrder: nextOrder++,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      db.galleryImages.push(item);
      created.push(item);
    }
    await saveDb(db);
    res.status(201).json({ items: created });
  });
  router.put("/admin/gallery/:id", requireOwner, async (req, res) => {
    const schema = z2.object({
      caption: localizedTextSchema,
      forceTranslate: z2.boolean().optional()
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "\u062A\u0639\u0644\u064A\u0642 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" });
      return;
    }
    const db = getDb();
    const item = db.galleryImages.find((g) => g.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: "\u0627\u0644\u0635\u0648\u0631\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629" });
      return;
    }
    const { resolved, failedPaths, translatedChars } = await translateEntriesBatch([
      {
        path: "caption",
        next: parsed.data.caption,
        prev: item.caption,
        force: Boolean(parsed.data.forceTranslate)
      }
    ]);
    item.caption = resolved.get("caption");
    await saveDb(db);
    res.json({ item, failedFields: failedPaths, translatedChars });
  });
  router.patch("/admin/gallery/reorder", requireOwner, async (req, res) => {
    const schema = z2.object({ orderedIds: z2.array(z2.string()) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "\u062A\u0631\u062A\u064A\u0628 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" });
      return;
    }
    const db = getDb();
    const orderMap = new Map(parsed.data.orderedIds.map((id, i) => [id, i]));
    db.galleryImages.forEach((g) => {
      if (orderMap.has(g.id)) g.sortOrder = orderMap.get(g.id);
    });
    await saveDb(db);
    res.json({ ok: true });
  });
  router.delete("/admin/gallery/:id", requireOwner, async (req, res) => {
    const db = getDb();
    const item = db.galleryImages.find((g) => g.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: "\u0627\u0644\u0635\u0648\u0631\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629" });
      return;
    }
    db.galleryImages = db.galleryImages.filter((g) => g.id !== item.id);
    await saveDb(db);
    await cleanupOrphanImages([item.imageId]);
    res.json({ ok: true });
  });
  router.post("/admin/trips", requireOwner, async (req, res) => {
    const parsed = tripInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0631\u062D\u0644\u0629 \u063A\u064A\u0631 \u0645\u0643\u062A\u0645\u0644\u0629" });
      return;
    }
    const db = getDb();
    const input = parsed.data;
    const forceFields = new Set(Array.isArray(req.body?.forceTranslateFields) ? req.body.forceTranslateFields : []);
    const entries = [
      { path: "title", next: input.title, prev: null, force: forceFields.has("title") },
      { path: "tagline", next: input.tagline, prev: null, force: forceFields.has("tagline") },
      { path: "description", next: input.description, prev: null, force: forceFields.has("description") }
    ];
    if (input.badge) {
      entries.push({ path: "badge", next: input.badge, prev: null, force: forceFields.has("badge") });
    }
    const cleanFeatures = input.features.filter((f) => f.ar.trim().length > 0);
    cleanFeatures.forEach((f, idx) => {
      entries.push({ path: `features.${idx}`, next: f, prev: null, force: forceFields.has(`features.${idx}`) });
    });
    input.itinerary.forEach((d, idx) => {
      entries.push(
        { path: `itinerary.${idx}.title`, next: d.title, prev: null, force: forceFields.has(`itinerary.${idx}.title`) },
        { path: `itinerary.${idx}.description`, next: d.description, prev: null, force: forceFields.has(`itinerary.${idx}.description`) }
      );
    });
    input.optionalActivities.forEach((a, idx) => {
      entries.push(
        { path: `activities.${idx}.title`, next: a.title, prev: null, force: forceFields.has(`activities.${idx}.title`) },
        { path: `activities.${idx}.description`, next: a.description, prev: null, force: forceFields.has(`activities.${idx}.description`) }
      );
    });
    const { resolved, failedPaths, translatedChars } = await translateEntriesBatch(entries);
    const title = resolved.get("title");
    const baseSlug = slugifyAscii(title.en || "", "trip");
    let slug = baseSlug;
    let suffix = 2;
    while (db.trips.some((t) => t.slug === slug)) {
      slug = `${baseSlug}-${suffix++}`;
    }
    const tripId = crypto3.randomUUID();
    const now = (/* @__PURE__ */ new Date()).toISOString();
    db.trips.push({
      id: tripId,
      slug,
      title,
      destinationId: input.destinationId,
      tagline: resolved.get("tagline"),
      badge: input.badge && input.badge.ar.trim() ? resolved.get("badge") : null,
      features: cleanFeatures.map((_, idx) => resolved.get(`features.${idx}`)),
      description: resolved.get("description"),
      durationDays: input.durationDays ?? null,
      priceAmount: input.priceAmount ?? null,
      pricePrefix: input.pricePrefix,
      priceUnit: input.priceUnit,
      status: input.status,
      sortOrder: db.trips.length,
      createdAt: now,
      updatedAt: now
    });
    const validImageIds = new Set(db.images.map((i) => i.id));
    input.imageIds.filter((id) => validImageIds.has(id)).forEach((imageId, idx) => {
      db.tripImages.push({
        id: crypto3.randomUUID(),
        tripId,
        imageId,
        sortOrder: idx
      });
    });
    input.itinerary.forEach((_, idx) => {
      db.itineraryDays.push({
        id: crypto3.randomUUID(),
        tripId,
        sortOrder: idx,
        title: resolved.get(`itinerary.${idx}.title`),
        description: resolved.get(`itinerary.${idx}.description`)
      });
    });
    input.optionalActivities.forEach((act, idx) => {
      db.optionalActivities.push({
        id: crypto3.randomUUID(),
        tripId,
        sortOrder: idx,
        title: resolved.get(`activities.${idx}.title`),
        description: resolved.get(`activities.${idx}.description`),
        pricing: act.pricing,
        priceAmount: act.pricing === "EXTRA_COST" ? act.priceAmount ?? null : null
      });
    });
    await saveDb(db);
    const created = hydrateTrips(db, true).find((t) => t.id === tripId);
    res.status(201).json({ trip: created, failedFields: failedPaths, translatedChars });
  });
  router.put("/admin/trips/:id", requireOwner, async (req, res) => {
    const parsed = tripInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0631\u062D\u0644\u0629 \u063A\u064A\u0631 \u0645\u0643\u062A\u0645\u0644\u0629" });
      return;
    }
    const db = getDb();
    const existing = db.trips.find((t) => t.id === req.params.id);
    if (!existing) {
      res.status(404).json({ error: "\u0627\u0644\u0631\u062D\u0644\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629" });
      return;
    }
    const input = parsed.data;
    const forceFields = new Set(Array.isArray(req.body?.forceTranslateFields) ? req.body.forceTranslateFields : []);
    const prevItinerary = db.itineraryDays.filter((d) => d.tripId === existing.id).sort((a, b) => a.sortOrder - b.sortOrder);
    const prevActivities = db.optionalActivities.filter((a) => a.tripId === existing.id).sort((a, b) => a.sortOrder - b.sortOrder);
    const entries = [
      { path: "title", next: input.title, prev: existing.title, force: forceFields.has("title") },
      { path: "tagline", next: input.tagline, prev: existing.tagline, force: forceFields.has("tagline") },
      { path: "description", next: input.description, prev: existing.description, force: forceFields.has("description") }
    ];
    if (input.badge) {
      entries.push({ path: "badge", next: input.badge, prev: existing.badge, force: forceFields.has("badge") });
    }
    const cleanFeatures = input.features.filter((f) => f.ar.trim().length > 0);
    cleanFeatures.forEach((f, idx) => {
      entries.push({
        path: `features.${idx}`,
        next: f,
        prev: existing.features[idx],
        force: forceFields.has(`features.${idx}`)
      });
    });
    input.itinerary.forEach((d, idx) => {
      const prevDay = prevItinerary.find((p) => p.id === d.id) || prevItinerary[idx];
      entries.push(
        { path: `itinerary.${idx}.title`, next: d.title, prev: prevDay?.title, force: forceFields.has(`itinerary.${idx}.title`) },
        { path: `itinerary.${idx}.description`, next: d.description, prev: prevDay?.description, force: forceFields.has(`itinerary.${idx}.description`) }
      );
    });
    input.optionalActivities.forEach((a, idx) => {
      const prevAct = prevActivities.find((p) => p.id === a.id) || prevActivities[idx];
      entries.push(
        { path: `activities.${idx}.title`, next: a.title, prev: prevAct?.title, force: forceFields.has(`activities.${idx}.title`) },
        { path: `activities.${idx}.description`, next: a.description, prev: prevAct?.description, force: forceFields.has(`activities.${idx}.description`) }
      );
    });
    const { resolved, failedPaths, translatedChars } = await translateEntriesBatch(entries);
    const oldImageIds = db.tripImages.filter((ti) => ti.tripId === existing.id).map((ti) => ti.imageId);
    existing.title = resolved.get("title");
    existing.destinationId = input.destinationId;
    existing.tagline = resolved.get("tagline");
    existing.badge = input.badge && input.badge.ar.trim() ? resolved.get("badge") : null;
    existing.features = cleanFeatures.map((_, idx) => resolved.get(`features.${idx}`));
    existing.description = resolved.get("description");
    existing.durationDays = input.durationDays ?? null;
    existing.priceAmount = input.priceAmount ?? null;
    existing.pricePrefix = input.pricePrefix;
    existing.priceUnit = input.priceUnit;
    existing.status = input.status;
    existing.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    const validImageIds = new Set(db.images.map((i) => i.id));
    db.tripImages = db.tripImages.filter((ti) => ti.tripId !== existing.id);
    input.imageIds.filter((id) => validImageIds.has(id)).forEach((imageId, idx) => {
      db.tripImages.push({
        id: crypto3.randomUUID(),
        tripId: existing.id,
        imageId,
        sortOrder: idx
      });
    });
    db.itineraryDays = db.itineraryDays.filter((d) => d.tripId !== existing.id);
    input.itinerary.forEach((_, idx) => {
      db.itineraryDays.push({
        id: crypto3.randomUUID(),
        tripId: existing.id,
        sortOrder: idx,
        title: resolved.get(`itinerary.${idx}.title`),
        description: resolved.get(`itinerary.${idx}.description`)
      });
    });
    db.optionalActivities = db.optionalActivities.filter((a) => a.tripId !== existing.id);
    input.optionalActivities.forEach((act, idx) => {
      db.optionalActivities.push({
        id: crypto3.randomUUID(),
        tripId: existing.id,
        sortOrder: idx,
        title: resolved.get(`activities.${idx}.title`),
        description: resolved.get(`activities.${idx}.description`),
        pricing: act.pricing,
        priceAmount: act.pricing === "EXTRA_COST" ? act.priceAmount ?? null : null
      });
    });
    await saveDb(db);
    const removed = oldImageIds.filter((id) => !input.imageIds.includes(id));
    if (removed.length > 0) {
      await cleanupOrphanImages(removed);
    }
    const updated = hydrateTrips(db, true).find((t) => t.id === existing.id);
    res.json({ trip: updated, failedFields: failedPaths, translatedChars });
  });
  router.patch("/admin/trips/reorder", requireOwner, async (req, res) => {
    const schema = z2.object({ orderedIds: z2.array(z2.string()) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "\u062A\u0631\u062A\u064A\u0628 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" });
      return;
    }
    const db = getDb();
    const orderMap = new Map(parsed.data.orderedIds.map((id, i) => [id, i]));
    db.trips.forEach((t) => {
      if (orderMap.has(t.id)) t.sortOrder = orderMap.get(t.id);
    });
    await saveDb(db);
    res.json({ ok: true });
  });
  router.patch("/admin/trips/:id/status", requireOwner, async (req, res) => {
    const schema = z2.object({ status: z2.enum(["DRAFT", "PUBLISHED", "HIDDEN"]) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "\u062D\u0627\u0644\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629" });
      return;
    }
    const db = getDb();
    const trip = db.trips.find((t) => t.id === req.params.id);
    if (!trip) {
      res.status(404).json({ error: "\u0627\u0644\u0631\u062D\u0644\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629" });
      return;
    }
    if (parsed.data.status === "PUBLISHED") {
      const tripImgs = db.tripImages.filter((ti) => ti.tripId === trip.id);
      const validFeatures = trip.features.filter((f) => f.ar.trim().length > 0);
      if (!trip.title.ar.trim() || !trip.destinationId || !trip.tagline.ar.trim() || tripImgs.length < 1 || validFeatures.length < 2 || validFeatures.length > 4) {
        res.status(400).json({
          error: "\u0644\u0627 \u064A\u0645\u0643\u0646 \u0646\u0634\u0631 \u0627\u0644\u0631\u062D\u0644\u0629 \u0642\u0628\u0644 \u0627\u0633\u062A\u064A\u0641\u0627\u0621: \u0627\u0644\u0639\u0646\u0648\u0627\u0646\u060C \u0627\u0644\u0648\u062C\u0647\u0629\u060C \u0627\u0644\u0648\u0635\u0641 \u0627\u0644\u0645\u062E\u062A\u0635\u0631\u060C \u0635\u0648\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644\u060C \u0648\u0645\u0646 2 \u0625\u0644\u0649 4 \u0645\u0645\u064A\u0632\u0627\u062A."
        });
        return;
      }
    }
    trip.status = parsed.data.status;
    trip.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    await saveDb(db);
    res.json({ ok: true, status: trip.status });
  });
  router.delete("/admin/trips/:id", requireOwner, async (req, res) => {
    const db = getDb();
    const trip = db.trips.find((t) => t.id === req.params.id);
    if (!trip) {
      res.status(404).json({ error: "\u0627\u0644\u0631\u062D\u0644\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629" });
      return;
    }
    const imageIds = db.tripImages.filter((ti) => ti.tripId === trip.id).map((ti) => ti.imageId);
    db.trips = db.trips.filter((t) => t.id !== trip.id);
    db.tripImages = db.tripImages.filter((ti) => ti.tripId !== trip.id);
    db.itineraryDays = db.itineraryDays.filter((d) => d.tripId !== trip.id);
    db.optionalActivities = db.optionalActivities.filter((a) => a.tripId !== trip.id);
    await saveDb(db);
    if (imageIds.length > 0) {
      await cleanupOrphanImages(imageIds);
    }
    res.json({ ok: true });
  });
  return router;
}

// src/data/destinationGuides.ts
var text = (ar, en) => ({ ar, en, enManual: true });
var destinationGuides = [
  {
    slug: "dahab",
    name: text("\u062F\u0647\u0628", "Dahab"),
    summary: text(
      "\u0645\u062F\u064A\u0646\u0629 \u0633\u0627\u062D\u0644\u064A\u0629 \u0647\u0627\u062F\u0626\u0629 \u0639\u0644\u0649 \u0627\u0644\u0628\u062D\u0631 \u0627\u0644\u0623\u062D\u0645\u0631 \u062A\u062C\u0645\u0639 \u0628\u064A\u0646 \u0627\u0644\u0634\u0639\u0627\u0628 \u0627\u0644\u0645\u0631\u062C\u0627\u0646\u064A\u0629 \u0648\u062C\u0628\u0627\u0644 \u0633\u064A\u0646\u0627\u0621.",
      "A laid-back Red Sea town where coral reefs meet the Sinai mountains."
    ),
    description: text(
      "\u062F\u0647\u0628 \u0648\u062C\u0647\u0629 \u0645\u062E\u062A\u0644\u0641\u0629 \u0639\u0646 \u0628\u0627\u0642\u064A \u0645\u062F\u0646 \u0627\u0644\u0628\u062D\u0631 \u0627\u0644\u0623\u062D\u0645\u0631\u061B \u0647\u0646\u0627 \u0627\u0644\u0628\u062D\u0631 \u0642\u0631\u064A\u0628 \u0645\u0646 \u0627\u0644\u0645\u0645\u0634\u0649\u060C \u0648\u0627\u0644\u062C\u0628\u0627\u0644 \u062E\u0644\u0641 \u0627\u0644\u0641\u0646\u062F\u0642\u060C \u0648\u0627\u0644\u0625\u064A\u0642\u0627\u0639 \u0623\u0628\u0637\u0623. \u062A\u0646\u0627\u0633\u0628 \u0645\u0646 \u064A\u0631\u064A\u062F \u063A\u0637\u0633\u0627\u064B \u0628\u0633\u064A\u0637\u0627\u064B\u060C \u0648\u0642\u062A\u0627\u064B \u062D\u0631\u0627\u064B \u0639\u0644\u0649 \u0627\u0644\u0628\u062D\u0631\u060C \u0648\u0645\u0634\u0627\u0648\u064A\u0631 \u0642\u0635\u064A\u0631\u0629 \u0625\u0644\u0649 \u0627\u0644\u0628\u0644\u0648 \u0647\u0648\u0644 \u0623\u0648 \u0627\u0644\u0644\u0627\u062C\u0648\u0646\u0627.\n\u0627\u062E\u062A\u0631 \u0631\u062D\u0644\u0629 \u062F\u0647\u0628 \u0625\u0630\u0627 \u0643\u0646\u062A \u062A\u0628\u062D\u062B \u0639\u0646 \u0645\u0632\u064A\u062C \u0645\u0646 \u0627\u0644\u0627\u0633\u062A\u0631\u062E\u0627\u0621 \u0648\u0627\u0644\u0645\u063A\u0627\u0645\u0631\u0629 \u0627\u0644\u062E\u0641\u064A\u0641\u0629\u060C \u0645\u0639 \u0628\u0631\u0646\u0627\u0645\u062C \u0648\u0627\u0636\u062D \u0648\u0648\u0642\u062A \u0643\u0627\u0641\u064D \u0644\u0644\u0627\u0643\u062A\u0634\u0627\u0641 \u0628\u0646\u0641\u0633\u0643.",
      "Dahab feels different from Egypt\u2019s bigger resort towns: the reef is close to the promenade, the mountains sit behind the hotel, and the pace is slower. It suits travelers who want easy snorkeling, unhurried beach time, and short trips to the Blue Hole or the Lagoon.\nChoose a Dahab trip if you want a mix of relaxation and light adventure, with a clear plan and enough free time to explore on your own."
    ),
    bestTime: text(
      "\u0645\u0646 \u0623\u0643\u062A\u0648\u0628\u0631 \u0625\u0644\u0649 \u0623\u0628\u0631\u064A\u0644 \u0627\u0644\u0637\u0642\u0633 \u0645\u0646\u0627\u0633\u0628 \u0644\u0644\u063A\u0637\u0633 \u0648\u0627\u0644\u0645\u0634\u064A. \u0627\u0644\u0635\u064A\u0641 \u062D\u0627\u0631 \u0644\u0643\u0646\u0647 \u0645\u0646\u0627\u0633\u0628 \u0644\u0644\u063A\u0648\u0635 \u0641\u064A \u0627\u0644\u0635\u0628\u0627\u062D \u0627\u0644\u0628\u0627\u0643\u0631.",
      "October to April brings comfortable weather for snorkeling and walking. Summer is hot but works well for early-morning dives."
    ),
    highlights: [
      text("\u0627\u0644\u063A\u0637\u0633 \u0641\u064A \u0627\u0644\u0628\u0644\u0648 \u0647\u0648\u0644 \u0648\u0627\u0644\u0634\u0639\u0627\u0628 \u0627\u0644\u0645\u0631\u062C\u0627\u0646\u064A\u0629", "Snorkeling at the Blue Hole and coral reefs"),
      text("\u0627\u0644\u0645\u0645\u0634\u0649 \u0627\u0644\u0628\u062D\u0631\u064A \u0648\u0627\u0644\u0645\u0642\u0627\u0647\u064A \u0627\u0644\u0645\u0637\u0644\u0629 \u0639\u0644\u0649 \u0627\u0644\u0628\u062D\u0631", "The seafront promenade and beach caf\xE9s"),
      text("\u0631\u062D\u0644\u0627\u062A \u0642\u0635\u064A\u0631\u0629 \u0625\u0644\u0649 \u062C\u0628\u0627\u0644 \u0633\u064A\u0646\u0627\u0621 \u0648\u0627\u0644\u0648\u0627\u062D\u0627\u062A \u0627\u0644\u0635\u062D\u0631\u0627\u0648\u064A\u0629", "Short trips into the Sinai mountains and desert oases")
    ],
    galleryImageIds: ["gal-1", "gal-3"],
    relatedTripSlugs: ["dahab-red-sea-escape"]
  },
  {
    slug: "siwa",
    name: text("\u0633\u064A\u0648\u0629", "Siwa"),
    summary: text(
      "\u0648\u0627\u062D\u0629 \u0635\u062D\u0631\u0627\u0648\u064A\u0629 \u0628\u064A\u0646 \u0628\u062D\u064A\u0631\u0627\u062A \u0627\u0644\u0645\u0644\u062D \u0648\u0627\u0644\u0646\u062E\u064A\u0644\u060C \u0644\u0647\u0627 \u062A\u0631\u0627\u062B \u0633\u064A\u0648\u064A \u0645\u0633\u062A\u0642\u0644 \u0648\u0637\u0627\u0628\u0639 \u0647\u0627\u062F\u0626.",
      "A desert oasis of salt lakes and palm groves with a distinct Siwan heritage."
    ),
    description: text(
      "\u0633\u064A\u0648\u0629 \u0644\u064A\u0633\u062A \u0645\u062C\u0631\u062F \u0645\u062D\u0637\u0629 \u0641\u064A \u0627\u0644\u0635\u062D\u0631\u0627\u0621\u061B \u0647\u064A \u0648\u0627\u062D\u0629 \u0643\u0627\u0645\u0644\u0629 \u0644\u0647\u0627 \u0644\u063A\u062A\u0647\u0627 \u0648\u0639\u0645\u0627\u0631\u062A\u0647\u0627 \u0648\u0645\u0648\u0633\u064A\u0642\u0627\u0647\u0627. \u064A\u0645\u0643\u0646\u0643 \u0627\u0644\u0633\u0628\u0627\u062D\u0629 \u0641\u064A \u0628\u062D\u064A\u0631\u0627\u062A \u0627\u0644\u0645\u0644\u062D\u060C \u0632\u064A\u0627\u0631\u0629 \u0642\u0644\u0639\u0629 \u0634\u0627\u0644\u064A \u0648\u0645\u0639\u0628\u062F \u0622\u0645\u0648\u0646\u060C \u062B\u0645 \u0645\u0634\u0627\u0647\u062F\u0629 \u0627\u0644\u063A\u0631\u0648\u0628 \u0645\u0646 \u0643\u062B\u0628\u0627\u0646 \u0628\u062D\u0631 \u0627\u0644\u0631\u0645\u0627\u0644 \u0627\u0644\u0623\u0639\u0638\u0645.\n\u0627\u0644\u0631\u062D\u0644\u0629 \u062A\u0646\u0627\u0633\u0628 \u0645\u0646 \u064A\u0631\u064A\u062F \u062A\u062C\u0631\u0628\u0629 \u0635\u062D\u0631\u0627\u0648\u064A\u0629 \u0623\u0635\u064A\u0644\u0629 \u0645\u0639 \u0625\u0642\u0627\u0645\u0629 \u0628\u064A\u0626\u064A\u0629 \u0648\u0628\u0631\u0646\u0627\u0645\u062C \u0645\u0646\u0638\u0645\u060C \u0628\u0639\u064A\u062F\u0627\u064B \u0639\u0646 \u0631\u062D\u0644\u0627\u062A \u0627\u0644\u0645\u062F\u0646 \u0627\u0644\u0633\u0631\u064A\u0639\u0629.",
      "Siwa is not just a stop in the desert; it is a complete oasis with its own language, architecture and music. Float in salt lakes, visit Shali Fortress and the Temple of Amun, then watch the sun set over the Great Sand Sea.\nIt suits travelers who want an authentic desert experience with an eco-lodge stay and a well-paced programme, away from fast city itineraries."
    ),
    bestTime: text(
      "\u0645\u0646 \u0623\u0643\u062A\u0648\u0628\u0631 \u0625\u0644\u0649 \u0645\u0627\u0631\u0633 \u0623\u0641\u0636\u0644 \u0648\u0642\u062A \u0644\u0644\u0632\u064A\u0627\u0631\u0629\u061B \u0627\u0644\u0623\u064A\u0627\u0645 \u0645\u0639\u062A\u062F\u0644\u0629 \u0648\u0627\u0644\u0644\u064A\u0627\u0644\u064A \u0628\u0627\u0631\u062F\u0629. \u062A\u062C\u0646\u0628 \u064A\u0648\u0644\u064A\u0648 \u0648\u0623\u063A\u0633\u0637\u0633 \u0641\u064A \u0645\u0646\u062A\u0635\u0641 \u0627\u0644\u0646\u0647\u0627\u0631.",
      "October to March is the best window, with mild days and cool nights. Avoid midday heat in July and August."
    ),
    highlights: [
      text("\u0633\u0641\u0627\u0631\u064A 4x4 \u0648\u063A\u0631\u0648\u0628 \u0641\u064A \u0628\u062D\u0631 \u0627\u0644\u0631\u0645\u0627\u0644 \u0627\u0644\u0623\u0639\u0638\u0645", "A 4x4 safari and sunset in the Great Sand Sea"),
      text("\u0627\u0644\u0633\u0628\u0627\u062D\u0629 \u0641\u064A \u0628\u062D\u064A\u0631\u0627\u062A \u0627\u0644\u0645\u0644\u062D \u0648\u0627\u0644\u0639\u064A\u0648\u0646 \u0627\u0644\u0643\u0628\u0631\u064A\u062A\u064A\u0629", "Swimming in salt lakes and warm springs"),
      text("\u0642\u0644\u0639\u0629 \u0634\u0627\u0644\u064A \u0648\u0645\u0639\u0628\u062F \u0622\u0645\u0648\u0646 \u0648\u062C\u0628\u0644 \u0627\u0644\u0645\u0648\u062A\u0649", "Shali Fortress, the Temple of Amun and the Mountain of the Dead")
    ],
    galleryImageIds: ["gal-2", "gal-4"],
    relatedTripSlugs: ["siwa-oasis-desert-retreat"]
  },
  {
    slug: "alexandria",
    name: text("\u0627\u0644\u0625\u0633\u0643\u0646\u062F\u0631\u064A\u0629", "Alexandria"),
    summary: text(
      "\u0639\u0631\u0648\u0633 \u0627\u0644\u0628\u062D\u0631 \u0627\u0644\u0645\u062A\u0648\u0633\u0637 \u0628\u0645\u0632\u064A\u062C \u0645\u0646 \u0627\u0644\u062A\u0627\u0631\u064A\u062E \u0648\u0627\u0644\u0643\u0648\u0631\u0646\u064A\u0634 \u0648\u0627\u0644\u0645\u0642\u0627\u0647\u064A \u0627\u0644\u0642\u062F\u064A\u0645\u0629.",
      "Egypt\u2019s Mediterranean gateway, mixing history with the Corniche and old caf\xE9s."
    ),
    description: text(
      "\u0627\u0644\u0625\u0633\u0643\u0646\u062F\u0631\u064A\u0629 \u0645\u0646\u0627\u0633\u0628\u0629 \u0644\u0639\u0637\u0644\u0629 \u0642\u0635\u064A\u0631\u0629 \u0645\u062E\u062A\u0644\u0641\u0629: \u0642\u0644\u0639\u0629 \u0642\u0627\u064A\u062A\u0628\u0627\u064A \u0639\u0644\u0649 \u0627\u0644\u0628\u062D\u0631\u060C \u0645\u0643\u062A\u0628\u0629 \u0627\u0644\u0625\u0633\u0643\u0646\u062F\u0631\u064A\u0629\u060C \u0648\u0634\u0648\u0627\u0631\u0639 \u0648\u0633\u0637 \u0627\u0644\u0628\u0644\u062F \u0630\u0627\u062A \u0627\u0644\u0637\u0627\u0628\u0639 \u0627\u0644\u0645\u062A\u0648\u0633\u0637\u064A. \u0627\u0644\u0645\u062F\u064A\u0646\u0629 \u0633\u0647\u0644\u0629 \u0627\u0644\u062A\u0646\u0642\u0644 \u0646\u0633\u0628\u064A\u0627\u064B\u060C \u0648\u064A\u0645\u0643\u0646 \u0642\u0636\u0627\u0621 \u064A\u0648\u0645\u064A\u0646 \u0623\u0648 \u062B\u0644\u0627\u062B\u0629 \u0628\u064A\u0646 \u0627\u0644\u0645\u0639\u0627\u0644\u0645 \u0648\u0627\u0644\u0643\u0648\u0631\u0646\u064A\u0634.\n\u0627\u062E\u062A\u0631 \u0627\u0644\u0625\u0633\u0643\u0646\u062F\u0631\u064A\u0629 \u0625\u0630\u0627 \u0643\u0646\u062A \u062A\u0631\u064A\u062F \u0631\u062D\u0644\u0629 \u062B\u0642\u0627\u0641\u064A\u0629 \u062E\u0641\u064A\u0641\u0629 \u0645\u0639 \u0628\u062D\u0631 \u0648\u0625\u0642\u0627\u0645\u0629 \u0645\u0631\u064A\u062D\u0629\u060C \u062F\u0648\u0646 \u0627\u0644\u062D\u0627\u062C\u0629 \u0625\u0644\u0649 \u0637\u064A\u0631\u0627\u0646 \u0623\u0648 \u0628\u0631\u0646\u0627\u0645\u062C \u0645\u0632\u062F\u062D\u0645.",
      "Alexandria works well for a short, different break: Qaitbay Citadel on the water, the Bibliotheca Alexandrina, and the unmistakably Mediterranean streets of downtown. The city is relatively easy to navigate, and two or three days are enough to mix landmarks with the Corniche.\nChoose Alexandria for a light cultural trip with sea views and a comfortable stay, without flights or an overloaded schedule."
    ),
    bestTime: text(
      "\u0645\u0646 \u0645\u0627\u0631\u0633 \u0625\u0644\u0649 \u0645\u0627\u064A\u0648 \u0648\u0645\u0646 \u0633\u0628\u062A\u0645\u0628\u0631 \u0625\u0644\u0649 \u0646\u0648\u0641\u0645\u0628\u0631 \u0623\u0641\u0636\u0644 \u062F\u0631\u062C\u0627\u062A \u062D\u0631\u0627\u0631\u0629. \u0627\u0644\u0635\u064A\u0641 \u0645\u0632\u062F\u062D\u0645 \u0644\u0643\u0646\u0647 \u0645\u0646\u0627\u0633\u0628 \u0644\u0644\u0628\u062D\u0631.",
      "March to May and September to November bring the most comfortable temperatures. Summer is busier but good for the sea."
    ),
    highlights: [
      text("\u0642\u0644\u0639\u0629 \u0642\u0627\u064A\u062A\u0628\u0627\u064A \u0648\u0645\u0643\u062A\u0628\u0629 \u0627\u0644\u0625\u0633\u0643\u0646\u062F\u0631\u064A\u0629", "Qaitbay Citadel and the Bibliotheca Alexandrina"),
      text("\u063A\u0631\u0648\u0628 \u0639\u0644\u0649 \u0643\u0648\u0631\u0646\u064A\u0634 \u0627\u0644\u0625\u0633\u0643\u0646\u062F\u0631\u064A\u0629", "Sunset along the Alexandria Corniche"),
      text("\u0645\u0642\u0627\u0647\u064A \u0648\u0633\u0637 \u0627\u0644\u0628\u0644\u062F \u0648\u0627\u0644\u0645\u0637\u0628\u062E \u0627\u0644\u0633\u0643\u0646\u062F\u0631\u064A", "Downtown caf\xE9s and Alexandrian food")
    ],
    galleryImageIds: ["gal-5"],
    relatedTripSlugs: ["alexandria-coastal-heritage"]
  },
  {
    slug: "nuweiba",
    name: text("\u0646\u0648\u064A\u0628\u0639", "Nuweiba"),
    summary: text(
      "\u0633\u0627\u062D\u0644 \u0647\u0627\u062F\u0626 \u0639\u0644\u0649 \u062E\u0644\u064A\u062C \u0627\u0644\u0639\u0642\u0628\u0629 \u0628\u0645\u062E\u064A\u0645\u0627\u062A \u0628\u0633\u064A\u0637\u0629 \u0648\u0634\u0639\u0627\u0628 \u0645\u0631\u062C\u0627\u0646\u064A\u0629 \u0642\u0631\u064A\u0628\u0629 \u0645\u0646 \u0627\u0644\u0634\u0627\u0637\u0626.",
      "A quiet Gulf of Aqaba coast with simple camps and reefs close to the shore."
    ),
    description: text(
      "\u0646\u0648\u064A\u0628\u0639 \u0647\u064A \u0627\u0644\u0648\u062C\u0647\u0629 \u0644\u0645\u0646 \u064A\u0631\u064A\u062F \u0627\u0644\u0628\u062D\u0631 \u0628\u062F\u0648\u0646 \u0635\u062E\u0628. \u0627\u0644\u0634\u0627\u0637\u0626 \u0637\u0648\u064A\u0644 \u0648\u0627\u0644\u062C\u0628\u0627\u0644 \u062A\u0642\u062A\u0631\u0628 \u0645\u0646 \u0627\u0644\u0645\u0627\u0621\u060C \u0648\u0627\u0644\u0645\u062E\u064A\u0645\u0627\u062A \u0627\u0644\u0628\u0633\u064A\u0637\u0629 \u0647\u064A \u062C\u0632\u0621 \u0645\u0646 \u0627\u0644\u062A\u062C\u0631\u0628\u0629. \u0627\u0644\u0634\u0639\u0627\u0628 \u0627\u0644\u0645\u0631\u062C\u0627\u0646\u064A\u0629 \u0642\u0631\u064A\u0628\u0629 \u062C\u062F\u0627\u064B \u0645\u0646 \u0627\u0644\u0633\u0627\u062D\u0644\u060C \u0645\u0627 \u064A\u062C\u0639\u0644 \u0627\u0644\u0633\u0628\u0627\u062D\u0629 \u0648\u0627\u0644\u063A\u0637\u0633 \u0645\u0646 \u0627\u0644\u0634\u0627\u0637\u0626 \u0645\u0645\u062A\u0639\u064A\u0646.\n\u0627\u0644\u0631\u062D\u0644\u0629 \u0645\u0646\u0627\u0633\u0628\u0629 \u0644\u0645\u0646 \u064A\u0641\u0636\u0644 \u0627\u0644\u0647\u062F\u0648\u0621 \u0648\u0627\u0644\u0637\u0628\u064A\u0639\u0629 \u0639\u0644\u0649 \u0627\u0644\u0641\u0646\u0627\u062F\u0642 \u0627\u0644\u0643\u0628\u064A\u0631\u0629\u060C \u0645\u0639 \u0625\u0645\u0643\u0627\u0646\u064A\u0629 \u0632\u064A\u0627\u0631\u0629 \u0645\u0648\u0627\u0642\u0639 \u0642\u0631\u064A\u0628\u0629 \u0641\u064A \u062C\u0646\u0648\u0628 \u0633\u064A\u0646\u0627\u0621.",
      "Nuweiba is for travelers who want the sea without the crowds. The beach is long, the mountains come close to the water, and simple camps are part of the experience. Reefs sit close to the shore, making swimming and snorkeling from the beach easy.\nIt suits travelers who prefer calm and nature over large resorts, with nearby South Sinai sites within reach."
    ),
    bestTime: text(
      "\u0645\u0646 \u0623\u0643\u062A\u0648\u0628\u0631 \u0625\u0644\u0649 \u0623\u0628\u0631\u064A\u0644 \u0627\u0644\u0637\u0642\u0633 \u0644\u0637\u064A\u0641 \u0648\u0627\u0644\u0644\u064A\u0627\u0644\u064A \u0645\u0646\u0627\u0633\u0628\u0629 \u0644\u0644\u0645\u062E\u064A\u0645\u0627\u062A. \u0627\u0644\u0635\u064A\u0641 \u062D\u0627\u0631 \u0644\u0643\u0646 \u0627\u0644\u0628\u062D\u0631 \u0647\u0627\u062F\u0626.",
      "October to April is mild and good for camp evenings. Summer is hot, though the sea stays calm."
    ),
    highlights: [
      text("\u063A\u0637\u0633 \u0645\u0646 \u0627\u0644\u0634\u0627\u0637\u0626 \u0639\u0644\u0649 \u0627\u0644\u0634\u0639\u0627\u0628 \u0627\u0644\u0642\u0631\u064A\u0628\u0629", "Shore snorkeling on nearby reefs"),
      text("\u0644\u064A\u0627\u0644\u064A \u0627\u0644\u0645\u062E\u064A\u0645\u0627\u062A \u0648\u0627\u0644\u0647\u062F\u0648\u0621 \u0628\u0639\u064A\u062F\u0627\u064B \u0639\u0646 \u0627\u0644\u0645\u062F\u0646", "Camp nights and quiet away from the cities"),
      text("\u0625\u0637\u0644\u0627\u0644\u0627\u062A \u062C\u0628\u0627\u0644 \u0633\u064A\u0646\u0627\u0621 \u0639\u0644\u0649 \u0627\u0644\u0645\u064A\u0627\u0647", "Sinai mountain views over the water")
    ],
    galleryImageIds: ["gal-6"]
  },
  {
    slug: "hurghada",
    name: text("\u0627\u0644\u063A\u0631\u062F\u0642\u0629", "Hurghada"),
    summary: text(
      "\u0645\u062F\u064A\u0646\u0629 \u0645\u0646\u062A\u062C\u0639\u0627\u062A \u0639\u0644\u0649 \u0627\u0644\u0628\u062D\u0631 \u0627\u0644\u0623\u062D\u0645\u0631 \u0645\u0639 \u0631\u062D\u0644\u0627\u062A \u0628\u062D\u0631\u064A\u0629 \u0648\u062C\u0632\u0631 \u0648\u0634\u0639\u0627\u0628 \u0645\u0631\u062C\u0627\u0646\u064A\u0629.",
      "A Red Sea resort city with boat trips, islands and coral reefs."
    ),
    description: text(
      "\u0627\u0644\u063A\u0631\u062F\u0642\u0629 \u0648\u062C\u0647\u0629 \u0633\u0647\u0644\u0629 \u0644\u0644\u0628\u062D\u0631: \u0641\u0646\u0627\u062F\u0642 \u0643\u062B\u064A\u0631\u0629\u060C \u0631\u062D\u0644\u0627\u062A \u064A\u0648\u0645\u064A\u0629 \u0628\u0627\u0644\u0642\u0627\u0631\u0628\u060C \u0648\u062C\u0632\u0631 \u0642\u0631\u064A\u0628\u0629 \u0645\u062B\u0644 \u062C\u0641\u062A\u0648\u0646 \u0648\u0623\u0648\u0631\u0627\u0646\u062C \u0628\u0627\u064A. \u062A\u0646\u0627\u0633\u0628 \u0627\u0644\u0639\u0627\u0626\u0644\u0627\u062A \u0648\u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0627\u062A \u0627\u0644\u062A\u064A \u062A\u0631\u064A\u062F \u0628\u0631\u0646\u0627\u0645\u062C\u0627\u064B \u0645\u0631\u064A\u062D\u0627\u064B \u0645\u0639 \u0623\u0646\u0634\u0637\u0629 \u0628\u062D\u0631\u064A\u0629 \u0627\u062E\u062A\u064A\u0627\u0631\u064A\u0629.\n\u064A\u0645\u0643\u0646 \u0627\u0644\u062C\u0645\u0639 \u0628\u064A\u0646 \u0627\u0644\u0627\u0633\u062A\u0631\u062E\u0627\u0621 \u0641\u064A \u0627\u0644\u0645\u0646\u062A\u062C\u0639 \u0648\u0631\u062D\u0644\u0629 \u063A\u0637\u0633 \u0623\u0648 \u0633\u0641\u0627\u0631\u064A\u060C \u0648\u0627\u062E\u062A\u064A\u0627\u0631 \u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u0641\u0646\u062F\u0642 \u062D\u0633\u0628 \u0627\u0644\u0645\u064A\u0632\u0627\u0646\u064A\u0629.",
      "Hurghada is an easy Red Sea choice: plenty of hotels, daily boat trips, and nearby islands such as Giftun and Orange Bay. It suits families and groups who want a comfortable base with optional water activities.\nCombine resort downtime with a snorkeling or safari day, and choose the hotel level that fits your budget."
    ),
    bestTime: text(
      "\u0627\u0644\u0628\u062D\u0631 \u062C\u064A\u062F \u0637\u0648\u0627\u0644 \u0627\u0644\u0639\u0627\u0645 \u062A\u0642\u0631\u064A\u0628\u0627\u064B. \u0645\u0627\u0631\u0633 \u0625\u0644\u0649 \u0645\u0627\u064A\u0648 \u0648\u0633\u0628\u062A\u0645\u0628\u0631 \u0625\u0644\u0649 \u0646\u0648\u0641\u0645\u0628\u0631 \u0623\u0641\u0636\u0644 \u0644\u0644\u063A\u0637\u0633 \u0648\u0627\u0644\u0631\u062D\u0644\u0627\u062A \u0627\u0644\u0628\u062D\u0631\u064A\u0629.",
      "The sea is good most of the year. March to May and September to November are best for diving and boat trips."
    ),
    highlights: [
      text("\u0631\u062D\u0644\u0627\u062A \u0627\u0644\u0642\u0648\u0627\u0631\u0628 \u0625\u0644\u0649 \u062C\u0641\u062A\u0648\u0646 \u0648\u0623\u0648\u0631\u0627\u0646\u062C \u0628\u0627\u064A", "Boat trips to Giftun and Orange Bay"),
      text("\u063A\u0637\u0633 \u0648\u0633\u0646\u0648\u0631\u0643\u0644\u064A\u0646\u062C \u0639\u0644\u0649 \u0627\u0644\u0634\u0639\u0627\u0628 \u0627\u0644\u0645\u0631\u062C\u0627\u0646\u064A\u0629", "Diving and snorkeling on coral reefs"),
      text("\u0645\u0646\u062A\u062C\u0639\u0627\u062A \u0645\u0646\u0627\u0633\u0628\u0629 \u0644\u0644\u0639\u0627\u0626\u0644\u0627\u062A", "Family-friendly resorts")
    ],
    galleryImageIds: []
  },
  {
    slug: "sharm-el-sheikh",
    name: text("\u0634\u0631\u0645 \u0627\u0644\u0634\u064A\u062E", "Sharm El Sheikh"),
    summary: text(
      "\u0648\u062C\u0647\u0629 \u063A\u0648\u0635 \u0639\u0627\u0644\u0645\u064A\u0629 \u0639\u0644\u0649 \u062E\u0644\u064A\u062C \u0627\u0644\u0639\u0642\u0628\u0629\u060C \u0642\u0631\u064A\u0628\u0629 \u0645\u0646 \u0631\u0623\u0633 \u0645\u062D\u0645\u062F \u0648\u0645\u062D\u0645\u064A\u0627\u062A\u0647 \u0627\u0644\u0628\u062D\u0631\u064A\u0629.",
      "A world-class diving destination on the Gulf of Aqaba, close to Ras Mohammed."
    ),
    description: text(
      "\u0634\u0631\u0645 \u0627\u0644\u0634\u064A\u062E \u0645\u0639\u0631\u0648\u0641\u0629 \u0628\u0634\u0639\u0627\u0628\u0647\u0627 \u0627\u0644\u0645\u0631\u062C\u0627\u0646\u064A\u0629 \u0648\u0645\u062D\u0645\u064A\u0629 \u0631\u0623\u0633 \u0645\u062D\u0645\u062F. \u062A\u0646\u0627\u0633\u0628 \u0627\u0644\u063A\u0648\u0627\u0635\u064A\u0646 \u0648\u0627\u0644\u0645\u0647\u062A\u0645\u064A\u0646 \u0628\u0627\u0644\u0628\u062D\u0631\u060C \u0648\u0643\u0630\u0644\u0643 \u0627\u0644\u0639\u0627\u0626\u0644\u0627\u062A \u0627\u0644\u062A\u064A \u062A\u0631\u064A\u062F \u0645\u0646\u062A\u062C\u0639\u0627\u064B \u0645\u0631\u064A\u062D\u0627\u064B \u0645\u0639 \u0623\u0646\u0634\u0637\u0629 \u0645\u062A\u0646\u0648\u0639\u0629.\n\u0627\u0644\u0628\u0631\u0646\u0627\u0645\u062C \u0627\u0644\u0645\u0639\u062A\u0627\u062F \u064A\u062C\u0645\u0639 \u0628\u064A\u0646 \u064A\u0648\u0645 \u0628\u062D\u0631\u064A\u060C \u0648\u0642\u062A \u062D\u0631 \u0639\u0644\u0649 \u0627\u0644\u0634\u0627\u0637\u0626\u060C \u0648\u0632\u064A\u0627\u0631\u0629 \u0644\u0623\u0633\u0648\u0627\u0642 \u0623\u0648 \u0645\u062D\u0645\u064A\u0629 \u062D\u0633\u0628 \u0627\u0644\u0645\u0648\u0633\u0645. \u0627\u062E\u062A\u0631 \u0627\u0644\u0631\u062D\u0644\u0629 \u062D\u0633\u0628 \u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u063A\u0648\u0635 \u0627\u0644\u0630\u064A \u062A\u0631\u064A\u062F\u0647.",
      "Sharm El Sheikh is known for its reefs and the Ras Mohammed marine park. It suits divers and sea lovers, as well as families who want a comfortable resort with varied activities.\nA typical trip mixes a boat day, free beach time, and a market or nature visit depending on the season. Choose the trip that matches the level of diving you want."
    ),
    bestTime: text(
      "\u0645\u0646 \u0645\u0627\u0631\u0633 \u0625\u0644\u0649 \u0645\u0627\u064A\u0648 \u0648\u0645\u0646 \u0633\u0628\u062A\u0645\u0628\u0631 \u0625\u0644\u0649 \u0646\u0648\u0641\u0645\u0628\u0631 \u0623\u0641\u0636\u0644 \u0644\u0644\u063A\u0637\u0633. \u0627\u0644\u0634\u062A\u0627\u0621 \u0623\u0643\u062B\u0631 \u0647\u062F\u0648\u0621\u0627\u064B \u0648\u0623\u0642\u0644 \u0627\u0632\u062F\u062D\u0627\u0645\u0627\u064B.",
      "March to May and September to November are best for diving. Winter is quieter and less crowded."
    ),
    highlights: [
      text("\u0627\u0644\u063A\u0637\u0633 \u0641\u064A \u0631\u0623\u0633 \u0645\u062D\u0645\u062F \u0648\u0627\u0644\u0634\u0639\u0627\u0628 \u0627\u0644\u0645\u0631\u062C\u0627\u0646\u064A\u0629", "Diving at Ras Mohammed and the coral reefs"),
      text("\u0631\u062D\u0644\u0627\u062A \u0628\u062D\u0631\u064A\u0629 \u0625\u0644\u0649 \u062C\u0632\u0631 \u062E\u0644\u064A\u062C \u0627\u0644\u0639\u0642\u0628\u0629", "Boat trips around the Gulf of Aqaba"),
      text("\u0645\u0646\u062A\u062C\u0639\u0627\u062A \u0648\u0634\u0648\u0627\u0637\u0626 \u0645\u0646\u0627\u0633\u0628\u0629 \u0644\u0644\u0639\u0627\u0626\u0644\u0627\u062A", "Family-friendly resorts and beaches")
    ],
    galleryImageIds: []
  }
];
function getDestinationGuide(slug) {
  return destinationGuides.find((guide) => guide.slug === slug) ?? null;
}
var destinationGuideSlugs = destinationGuides.map((guide) => guide.slug);

// server/seo.ts
function getSiteOrigin(req) {
  const configured = process.env.APP_URL || process.env.VITE_SITE_URL;
  if (configured && configured.startsWith("http")) {
    return configured.replace(/\/+$/, "");
  }
  const proto = req.headers["x-forwarded-proto"] || req.protocol || "http";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost:3000";
  return `${proto}://${host}`;
}
function escapeXml(str) {
  return str.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}
function handleRobotsTxt(req, res) {
  const origin = getSiteOrigin(req);
  const body = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api/",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    ""
  ].join("\n");
  res.type("text/plain").send(body);
}
function handleSitemapXml(req, res) {
  const origin = getSiteOrigin(req);
  const db = getDb();
  const trips = hydrateTrips(db, false);
  const staticPaths = ["", "/trips", "/gallery", "/about", "/contact"];
  const urls = [];
  for (const p of staticPaths) {
    for (const locale of ["ar", "en"]) {
      const loc = `${origin}/${locale}${p}`;
      urls.push(
        `  <url>
    <loc>${escapeXml(loc)}</loc>
    <xhtml:link rel="alternate" hreflang="ar" href="${escapeXml(`${origin}/ar${p}`)}" />
    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(`${origin}/en${p}`)}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(`${origin}/ar${p}`)}" />
  </url>`
      );
    }
  }
  for (const trip of trips) {
    const p = `/trips/${encodeURIComponent(trip.slug)}`;
    for (const locale of ["ar", "en"]) {
      const loc = `${origin}/${locale}${p}`;
      urls.push(
        `  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${escapeXml(trip.updatedAt)}</lastmod>
    <xhtml:link rel="alternate" hreflang="ar" href="${escapeXml(`${origin}/ar${p}`)}" />
    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(`${origin}/en${p}`)}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(`${origin}/ar${p}`)}" />
  </url>`
      );
    }
  }
  for (const slug of destinationGuideSlugs) {
    const p = `/destinations/${encodeURIComponent(slug)}`;
    for (const locale of ["ar", "en"]) {
      const loc = `${origin}/${locale}${p}`;
      urls.push(
        `  <url>
    <loc>${escapeXml(loc)}</loc>
    <xhtml:link rel="alternate" hreflang="ar" href="${escapeXml(`${origin}/ar${p}`)}" />
    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(`${origin}/en${p}`)}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(`${origin}/ar${p}`)}" />
  </url>`
      );
    }
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
` + urls.join("\n") + `
</urlset>
`;
  res.type("application/xml").send(xml);
}

// server/app.ts
var HTML_CACHE_CONTROL = "public, max-age=0, s-maxage=60, stale-while-revalidate=600";
var HTML_FAILSAFE_CACHE_CONTROL = "public, max-age=0, s-maxage=5";
function localeFromPath(path4) {
  return path4.startsWith("/en") ? "en" : "ar";
}
function createApp() {
  const app2 = express2();
  app2.set("trust proxy", 1);
  app2.use(async (req, res, next) => {
    if (req.path.startsWith("/api") || req.path === "/sitemap.xml" || isHtmlRoute(req.path)) {
      try {
        await loadDb();
      } catch (err) {
        if (!isHtmlRoute(req.path)) {
          next(err);
          return;
        }
        console.error("[html-shell] database unavailable, serving the plain shell:", err);
      }
    }
    next();
  });
  app2.use((req, res, next) => {
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "font-src 'self' data:",
      "img-src 'self' https://res.cloudinary.com https://*.supabase.co data: blob:",
      "connect-src 'self' https://api.cloudinary.com https://*.supabase.co ws: wss:",
      "object-src 'none'",
      "base-uri 'self'"
    ].join("; ");
    res.setHeader("Content-Security-Policy", csp);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    if (req.path.startsWith("/admin") || req.path.startsWith("/api/")) {
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
    }
    next();
  });
  app2.use(express2.json({ limit: "2mb" }));
  app2.get("/", (req, res) => {
    const acceptLang = String(req.headers["accept-language"] || "").toLowerCase();
    const prefersEnglish = acceptLang.startsWith("en") && !acceptLang.includes("ar");
    res.redirect(302, prefersEnglish ? "/en" : "/ar");
  });
  app2.get(
    [/^\/ar$/, /^\/en$/, /^\/ar\/.*/, /^\/en\/.*/],
    (req, res, next) => {
      const locale = localeFromPath(req.path);
      const template = loadHtmlTemplate();
      if (!template && process.env.NODE_ENV !== "production") {
        next();
        return;
      }
      const origin = requestOrigin(req);
      let landing;
      try {
        landing = buildLandingPayload(getDb());
      } catch (error) {
        console.error("[html-shell] payload unavailable, serving the plain shell:", error);
        servePlainShell(res, template);
        return;
      }
      const tripMatch = /^\/(?:ar|en)\/trips\/([^/]+)\/?$/.exec(req.path);
      let trip = null;
      if (tripMatch) {
        try {
          trip = buildTripPayload(getDb(), decodeURIComponent(tripMatch[1]));
        } catch (error) {
          console.error("[html-shell] trip lookup failed:", error);
        }
      }
      const destinationMatch = /^\/(?:ar|en)\/destinations\/([^/]+)\/?$/.exec(req.path);
      const destinationGuide = destinationMatch ? getDestinationGuide(decodeURIComponent(destinationMatch[1])) : null;
      const rendered = safeRenderShell({
        template,
        locale,
        origin,
        path: req.path,
        landing,
        trip,
        destinationGuide,
        supabaseOrigin: isSupabaseConfigured() ? getSupabaseUrl() : null
      });
      if (!rendered.injected) {
        servePlainShell(res, template);
        return;
      }
      if (destinationMatch && !destinationGuide) {
        res.status(404);
        res.setHeader("X-Robots-Tag", "noindex");
      }
      res.setHeader("Cache-Control", HTML_CACHE_CONTROL);
      res.type("html").send(rendered.html);
    }
  );
  app2.get("/robots.txt", handleRobotsTxt);
  app2.get("/sitemap.xml", handleSitemapXml);
  try {
    const uploadsDir = ensureLocalUploadDir();
    app2.use("/uploads", express2.static(uploadsDir, { maxAge: "365d", immutable: true }));
  } catch (err) {
    console.warn("Skipping local uploads static directory:", err);
  }
  app2.use(applyApiCacheHeaders);
  app2.use("/api", createApiRouter());
  app2.use((err, req, res, next) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    const status = apiErrorStatus(err);
    if (status >= 500) {
      console.error("[server] Unhandled request error:", err);
    } else {
      console.warn(`[server] Rejected request (${status}) on ${req.method} ${req.path}`);
    }
    if (req.path.startsWith("/api")) {
      res.setHeader("Cache-Control", "no-store");
      res.status(status).json({ error: apiErrorMessage(status) });
    } else {
      res.status(status).type("text/plain").send(status >= 500 ? "Internal Server Error" : "Bad Request");
    }
  });
  return app2;
}
function apiErrorStatus(err) {
  const source = err;
  const raw = source?.status ?? source?.statusCode;
  const value = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isInteger(value) || value < 400 || value > 599) return 500;
  return value;
}
function apiErrorMessage(status) {
  if (status === 413) return "\u062D\u062C\u0645 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0631\u0633\u0644\u0629 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u0645\u0633\u0645\u0648\u062D.";
  if (status === 400) return "\u0628\u064A\u0627\u0646\u0627\u062A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629.";
  if (status === 401) return "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D. \u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644.";
  if (status === 403) return "\u063A\u064A\u0631 \u0645\u0633\u0645\u0648\u062D \u0628\u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628.";
  if (status === 404) return "\u0627\u0644\u0639\u0646\u0635\u0631 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F.";
  if (status === 429) return "\u0637\u0644\u0628\u0627\u062A \u0643\u062B\u064A\u0631\u0629 \u062C\u062F\u0627\u064B. \u062D\u0627\u0648\u0644 \u0628\u0639\u062F \u0642\u0644\u064A\u0644.";
  return "\u062D\u062F\u062B \u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u062E\u0627\u062F\u0645. \u062D\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649.";
}
function isHtmlRoute(path4) {
  return /^\/($|ar(\/|$)|en(\/|$))/.test(path4);
}
function requestOrigin(req) {
  const proto = req.headers["x-forwarded-proto"] || req.protocol || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  if (host) return `${proto}://${host}`;
  const configured = process.env.APP_URL || process.env.VITE_SITE_URL;
  if (configured && configured.startsWith("http")) return configured.replace(/\/+$/, "");
  return "http://localhost:3000";
}
function servePlainShell(res, template) {
  res.setHeader("Cache-Control", HTML_FAILSAFE_CACHE_CONTROL);
  if (!template) {
    res.status(503).type("text/plain").send("Service unavailable");
    return;
  }
  res.type("html").send(template);
}

// server/vercel-entry.ts
var app = createApp();
var vercel_entry_default = app;
export {
  vercel_entry_default as default
};
