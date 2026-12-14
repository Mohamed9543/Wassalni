require("dotenv").config();
const connectDB = require("../config/db");
const Line = require("../models/Line");
const Stop = require("../models/Stop");
const Vehicle = require("../models/Vehicle");
const Pricing = require("../models/Pricing");

// Full Tunis Light Metro network (6 lines, opened 1985-2008) plus the TGM.
// Station names, order and coordinates are sourced from Wikipedia's
// "List of Tunis Metro stations" (real, surveyed coordinates - not
// interpolated). Shared/interchange stations (e.g. Place de Barcelone,
// Place de la Republique) are defined once and reused across every line
// that serves them, matching the real network topology. "Habib-Thameur"
// is omitted: Wikipedia marks it unserved since 2019.
//
// Bus lines are intentionally NOT included: TRANSTU operates 190+ bus
// lines and no reliable public GTFS/route dataset was found for them - do
// not fabricate bus routes here.
const STATIONS = {
  place_barcelone: { fr: "Place de Barcelone", ar: "ساحة برشلونة", lng: 10.18053, lat: 36.79607 },
  bab_alioua: { fr: "Bab Alioua", ar: "باب عليوة", lng: 10.17982, lat: 36.78576 },
  mohamed_manachou: { fr: "Mohamed-Manachou", ar: "محمد المناشو", lng: 10.17984, lat: 36.7821 },
  treize_aout: { fr: "13-Aout", ar: "13 أوت", lng: 10.1792, lat: 36.77506 },
  mohamed_ali: { fr: "Mohamed Ali", ar: "محمد علي", lng: 10.18386, lat: 36.7679 },
  el_kabaria: { fr: "El Kabaria", ar: "القبارية", lng: 10.19055, lat: 36.75986 },
  ibn_sina: { fr: "Ibn Sina", ar: "ابن سينا", lng: 10.19395, lat: 36.75429 },
  el_ouardia_vi: { fr: "El Ouardia VI", ar: "الوردية 6", lng: 10.19907, lat: 36.75422 },
  cite_ennour: { fr: "Cite Ennour", ar: "حي النور", lng: 10.20471, lat: 36.75147 },
  abou_el_kacem_echebbi: { fr: "Abou El Kacem Echebbi", ar: "أبو القاسم الشابي", lng: 10.21474, lat: 36.75243 },
  ben_arous: { fr: "Ben Arous", ar: "بن عروس", lng: 10.22022, lat: 36.75548 },

  place_republique: { fr: "Place de la Republique", ar: "ساحة الجمهورية", lng: 10.18082, lat: 36.80648 },
  nelson_mandela: { fr: "Nelson-Mandela", ar: "نلسون مانديلا", lng: 10.18256, lat: 36.81112 },
  mohammed_v: { fr: "Mohammed-V", ar: "محمد الخامس", lng: 10.18321, lat: 36.81595 },
  place_palestine: { fr: "Place de Palestine", ar: "ساحة فلسطين", lng: 10.18099, lat: 36.8191 },
  les_jardins: { fr: "Les Jardins", ar: "الحدائق", lng: 10.18555, lat: 36.82342 },
  cite_el_khadra: { fr: "Cite El Khadra", ar: "المدينة الخضراء", lng: 10.19037, lat: 36.82925 },
  la_jeunesse: { fr: "La Jeunesse", ar: "الشبيبة", lng: 10.18276, lat: 36.83332 },
  cite_sportive: { fr: "Cite sportive", ar: "المدينة الرياضية", lng: 10.182, lat: 36.8385 },
  dix_decembre: { fr: "10-Decembre-1984", ar: "10 ديسمبر 1984", lng: 10.18431, lat: 36.84438 },
  cite_des_sciences: { fr: "Cite des sciences (El Fell)", ar: "مدينة العلوم", lng: 10.19237, lat: 36.84698 },
  independance: { fr: "L'Independance", ar: "الاستقلال", lng: 10.19588, lat: 36.85442 },
  ariana: { fr: "Ariana", ar: "أريانة", lng: 10.19748, lat: 36.85975 },

  tunis_marine: { fr: "Tunis Marine", ar: "تونس البحرية", lng: 10.19289, lat: 36.80013 },
  farhat_hached: { fr: "Farhat-Hached", ar: "فرحات حشاد", lng: 10.1861, lat: 36.79789 },
  bab_el_khadra: { fr: "Bab El Khadra", ar: "باب الخضراء", lng: 10.17244, lat: 36.81025 },
  bab_laassal: { fr: "Bab Laassal", ar: "باب العسل", lng: 10.16815, lat: 36.81329 },
  bab_saadoun: { fr: "Bab Saadoun", ar: "باب سعدون", lng: 10.16198, lat: 36.80977 },
  meftah_saadallah: { fr: "Meftah Saadallah", ar: "مفتاح سعد الله", lng: 10.15629, lat: 36.81305 },
  rommana: { fr: "Rommana", ar: "الرمانة", lng: 10.1508, lat: 36.8235 },
  universite_el_manar: { fr: "Universite de Tunis - El Manar", ar: "جامعة تونس المنار", lng: 10.144, lat: 36.826 },
  quatorze_janvier: { fr: "14-Janvier 2011", ar: "14 جانفي 2011", lng: 10.1399, lat: 36.8229 },
  les_jasmins: { fr: "Les Jasmins", ar: "الياسمين", lng: 10.1346, lat: 36.8259 },
  ibn_khaldoun: { fr: "Ibn Khaldoun", ar: "ابن خلدون", lng: 10.1342, lat: 36.8308 },

  bouchoucha: { fr: "Bouchoucha", ar: "بوشوشة", lng: 10.14901, lat: 36.80924 },
  vingt_mars: { fr: "20-Mars", ar: "20 مارس", lng: 10.1429, lat: 36.80829 },
  bardo: { fr: "Bardo", ar: "باردو", lng: 10.13523, lat: 36.80722 },
  essaidia: { fr: "Essaidia", ar: "السعيدية", lng: 10.12671, lat: 36.8054 },
  khaznadar: { fr: "Khaznadar", ar: "خزندار", lng: 10.12174, lat: 36.80416 },
  artisanat: { fr: "L'Artisanat", ar: "الصناعات التقليدية", lng: 10.11601, lat: 36.80288 },
  den_den: { fr: "Den Den", ar: "دن دان", lng: 10.11078, lat: 36.80221 },
  manouba: { fr: "Manouba", ar: "منوبة", lng: 10.1026, lat: 36.80209 },
  slimane_kahia: { fr: "Slimane-Kahia", ar: "سليمان القهية", lng: 10.09904, lat: 36.80329 },
  moncef_bey: { fr: "Moncef-Bey", ar: "المنصف باي", lng: 10.09065, lat: 36.80525 },
  aboubaker_el_razi: { fr: "Aboubaker El Razi", ar: "أبو بكر الرازي", lng: 10.08242, lat: 36.80744 },
  pole_technologique: { fr: "Le Pole technologique", ar: "القطب التكنولوجي", lng: 10.07547, lat: 36.80907 },
  ksar_el_warda: { fr: "Ksar El Warda", ar: "قصر الوردة", lng: 10.06792, lat: 36.81032 },
  campus_manouba: { fr: "Campus de Manouba", ar: "الحرم الجامعي بمنوبة", lng: 10.06191, lat: 36.81296 },
  kheireddine: { fr: "Kheireddine", ar: "خير الدين", lng: 10.05675, lat: 36.81527 },

  ettahrir: { fr: "Ettahrir", ar: "التحرير", lng: 10.12867, lat: 36.82907 },
  omrane_superieur: { fr: "Omrane superieur", ar: "العمران الأعلى", lng: 10.12401, lat: 36.83058 },
  ettadhamen: { fr: "Ettadhamen", ar: "التضامن", lng: 10.11764, lat: 36.83576 },
  intilaka: { fr: "Intilaka", ar: "الانطلاقة", lng: 10.11701, lat: 36.83917 },

  tahar_haddad: { fr: "Tahar-Haddad", ar: "الطاهر الحداد", lng: 10.18694, lat: 36.7609 },
  ghazeli: { fr: "Ghazeli", ar: "الغزالي", lng: 10.18764, lat: 36.75472 },
  cite_municipale: { fr: "Cite municipale", ar: "الحي البلدي", lng: 10.18877, lat: 36.74838 },
  ennesri: { fr: "Ennesri", ar: "النصري", lng: 10.19041, lat: 36.7451 },
  el_montazah: { fr: "El Montazah", ar: "المنتزه", lng: 10.1935, lat: 36.74289 },
  el_mourouj_2: { fr: "El Mourouj 2", ar: "المروج 2", lng: 10.19781, lat: 36.74212 },
  el_mourouj_1: { fr: "El Mourouj 1", ar: "المروج 1", lng: 10.20667, lat: 36.73844 },
  environnement: { fr: "Environnement", ar: "البيئة", lng: 10.21039, lat: 36.73314 },
  el_mourouj_3: { fr: "El Mourouj 3", ar: "المروج 3", lng: 10.21075, lat: 36.72873 },
  martyrs: { fr: "Martyrs", ar: "الشهداء", lng: 10.21208, lat: 36.72357 },
  el_mourouj_4: { fr: "El Mourouj 4", ar: "المروج 4", lng: 10.21647, lat: 36.7198 },

  tgm_tunis_marine: { fr: "Tunis Marine (TGM)", ar: "تونس البحرية (تي جي أم)", lng: 10.1817, lat: 36.8018 },
  la_marsa: { fr: "La Marsa", ar: "المرسى", lng: 10.3247, lat: 36.8781 },
};

// App color coding for map clarity (not official TRANSTU line colors, which
// are not publicly documented).
const METRO_LINES = [
  {
    number: "M1",
    name: { fr: "Place de Barcelone - Ben Arous", ar: "ساحة برشلونة - بن عروس" },
    color: "#2E8B47",
    stations: [
      "place_barcelone",
      "bab_alioua",
      "mohamed_manachou",
      "treize_aout",
      "mohamed_ali",
      "el_kabaria",
      "ibn_sina",
      "el_ouardia_vi",
      "cite_ennour",
      "abou_el_kacem_echebbi",
      "ben_arous",
    ],
  },
  {
    number: "M2",
    name: { fr: "Place de la Republique - Ariana", ar: "ساحة الجمهورية - أريانة" },
    color: "#3F8F2F",
    stations: [
      "place_republique",
      "nelson_mandela",
      "mohammed_v",
      "place_palestine",
      "les_jardins",
      "cite_el_khadra",
      "la_jeunesse",
      "cite_sportive",
      "dix_decembre",
      "cite_des_sciences",
      "independance",
      "ariana",
    ],
  },
  {
    number: "M3",
    name: { fr: "Tunis Marine - Ibn Khaldoun", ar: "تونس البحرية - ابن خلدون" },
    color: "#237A45",
    stations: [
      "tunis_marine",
      "farhat_hached",
      "place_barcelone",
      "place_republique",
      "bab_el_khadra",
      "bab_laassal",
      "bab_saadoun",
      "meftah_saadallah",
      "rommana",
      "universite_el_manar",
      "quatorze_janvier",
      "les_jasmins",
      "ibn_khaldoun",
    ],
  },
  {
    number: "M4",
    name: { fr: "Place de Barcelone - Kheireddine", ar: "ساحة برشلونة - خير الدين" },
    color: "#5A9C3F",
    stations: [
      "place_barcelone",
      "place_republique",
      "bab_el_khadra",
      "bab_laassal",
      "bab_saadoun",
      "bouchoucha",
      "vingt_mars",
      "bardo",
      "essaidia",
      "khaznadar",
      "artisanat",
      "den_den",
      "manouba",
      "slimane_kahia",
      "moncef_bey",
      "aboubaker_el_razi",
      "pole_technologique",
      "ksar_el_warda",
      "campus_manouba",
      "kheireddine",
    ],
  },
  {
    number: "M5",
    name: { fr: "Place de Barcelone - Intilaka", ar: "ساحة برشلونة - الانطلاقة" },
    color: "#1F6B3A",
    stations: [
      "place_barcelone",
      "place_republique",
      "bab_el_khadra",
      "bab_laassal",
      "bab_saadoun",
      "meftah_saadallah",
      "rommana",
      "universite_el_manar",
      "quatorze_janvier",
      "les_jasmins",
      "ettahrir",
      "omrane_superieur",
      "ettadhamen",
      "intilaka",
    ],
  },
  {
    number: "M6",
    name: { fr: "Tunis Marine - El Mourouj 4", ar: "تونس البحرية - المروج 4" },
    color: "#4C8B2E",
    stations: [
      "tunis_marine",
      "farhat_hached",
      "place_barcelone",
      "bab_alioua",
      "mohamed_manachou",
      "treize_aout",
      "mohamed_ali",
      "tahar_haddad",
      "ghazeli",
      "cite_municipale",
      "ennesri",
      "el_montazah",
      "el_mourouj_2",
      "el_mourouj_1",
      "environnement",
      "el_mourouj_3",
      "martyrs",
      "el_mourouj_4",
    ],
  },
];

async function seed() {
  await connectDB();

  await Promise.all([Line.deleteMany({}), Stop.deleteMany({}), Vehicle.deleteMany({}), Pricing.deleteMany({})]);

  // Create every unique station once, keyed by slug for reuse across lines.
  const stopBySlug = {};
  for (const [slug, st] of Object.entries(STATIONS)) {
    const doc = await Stop.create({
      name: { fr: st.fr, ar: st.ar, tn: st.ar, en: st.fr },
      location: { type: "Point", coordinates: [st.lng, st.lat] },
    });
    stopBySlug[slug] = doc;
  }

  const createdLines = [];
  for (const line of METRO_LINES) {
    const stopDocs = line.stations.map((slug) => stopBySlug[slug]);
    const created = await Line.create({
      number: line.number,
      type: "metro",
      name: {
        fr: line.name.fr,
        ar: line.name.ar,
        tn: line.name.ar,
        en: line.name.fr,
      },
      color: line.color,
      stops: stopDocs.map((s) => s._id),
      path: { type: "LineString", coordinates: stopDocs.map((s) => s.location.coordinates) },
    });
    createdLines.push({ line: created, stopDocs });
  }

  const tgm = await Line.create({
    number: "TGM",
    type: "train",
    name: {
      fr: "Tunis - Goulette - Marsa",
      ar: "تونس - حلق الوادي - المرسى",
      tn: "تونس - حلق الوادي - المرسى",
      en: "Tunis - La Goulette - La Marsa",
    },
    color: "#1C75BC",
    stops: [stopBySlug.tgm_tunis_marine._id, stopBySlug.la_marsa._id],
    path: {
      type: "LineString",
      coordinates: [stopBySlug.tgm_tunis_marine.location.coordinates, stopBySlug.la_marsa.location.coordinates],
    },
  });

  // Two demo vehicles per metro line, positioned at real stations along
  // their route, plus one on the TGM. Occupancy is randomized for the demo
  // since there's no real passenger-counting hardware to source it from.
  const OCCUPANCY_LEVELS = ["empty", "low", "medium", "high", "full"];
  const randomOccupancy = () => OCCUPANCY_LEVELS[Math.floor(Math.random() * OCCUPANCY_LEVELS.length)];

  const vehicles = [];
  for (const { line, stopDocs } of createdLines) {
    const midA = stopDocs[Math.floor(stopDocs.length / 3)];
    const midB = stopDocs[Math.floor((stopDocs.length * 2) / 3)];
    vehicles.push(
      {
        code: `${line.number}-01`,
        line: line._id,
        location: { type: "Point", coordinates: midA.location.coordinates },
        heading: 0,
        speedKmh: 28,
        status: "in_service",
        occupancy: randomOccupancy(),
      },
      {
        code: `${line.number}-02`,
        line: line._id,
        location: { type: "Point", coordinates: midB.location.coordinates },
        heading: 180,
        speedKmh: 22,
        status: "in_service",
        occupancy: randomOccupancy(),
      }
    );
  }
  vehicles.push({
    code: "TGM-01",
    line: tgm._id,
    location: { type: "Point", coordinates: [10.25, 36.83] },
    heading: 45,
    speedKmh: 35,
    status: "in_service",
    occupancy: randomOccupancy(),
  });

  // Demo bus lines. These are NOT real TRANSTU routes (see note at top of
  // file) - they connect real, existing stations so the bus UI, map markers
  // and occupancy badges have data to show in development.
  const DEMO_BUS_LINES = [
    {
      number: "B101",
      color: "#FFD400",
      name: { fr: "Barcelone - Ariana (demo)", ar: "برشلونة - أريانة (تجريبي)" },
      stations: ["place_barcelone", "place_republique", "nelson_mandela", "mohammed_v", "les_jardins", "dix_decembre", "ariana"],
    },
    {
      number: "B102",
      color: "#F59E0B",
      name: { fr: "Barcelone - Ben Arous (demo)", ar: "برشلونة - بن عروس (تجريبي)" },
      stations: ["place_barcelone", "bab_alioua", "treize_aout", "mohamed_ali", "el_kabaria", "ibn_sina", "ben_arous"],
    },
    {
      number: "B103",
      color: "#EAB308",
      name: { fr: "Republique - Manouba (demo)", ar: "الجمهورية - منوبة (تجريبي)" },
      stations: ["place_republique", "bab_el_khadra", "bab_saadoun", "bardo", "den_den", "manouba", "campus_manouba"],
    },
    {
      number: "B104",
      color: "#FACC15",
      name: { fr: "Tunis Marine - El Manar (demo)", ar: "تونس البحرية - المنار (تجريبي)" },
      stations: ["tunis_marine", "farhat_hached", "bab_laassal", "meftah_saadallah", "rommana", "universite_el_manar"],
    },
  ];
  const BUS_STATUSES = ["in_service", "in_service", "delayed"];

  for (const def of DEMO_BUS_LINES) {
    const stopDocs = def.stations.map((slug) => stopBySlug[slug]);
    const busLine = await Line.create({
      number: def.number,
      type: "bus",
      name: { fr: def.name.fr, ar: def.name.ar, tn: def.name.ar, en: def.name.fr },
      color: def.color,
      stops: stopDocs.map((s) => s._id),
      path: { type: "LineString", coordinates: stopDocs.map((s) => s.location.coordinates) },
    });
    // 3 buses spread evenly along the route.
    BUS_STATUSES.forEach((status, i) => {
      const stop = stopDocs[Math.floor(((i + 0.5) * stopDocs.length) / BUS_STATUSES.length)];
      vehicles.push({
        code: `${def.number}-0${i + 1}`,
        line: busLine._id,
        location: { type: "Point", coordinates: stop.location.coordinates },
        heading: i % 2 ? 180 : 0,
        speedKmh: status === "delayed" ? 9 : 24 + i * 4,
        status,
        occupancy: randomOccupancy(),
      });
    });
  }

  await Vehicle.create(vehicles);

  // Placeholder pricing - not confirmed by any operator. `verified: false` so
  // the app clearly marks this as unconfirmed until real figures are supplied.
  await Pricing.create([
    {
      network: "bus",
      label: { fr: "Ticket unitaire", ar: "تذكرة عادية", tn: "تذكرة عادية", en: "Single ticket" },
      priceMillimes: 500,
      verified: false,
    },
    {
      network: "metro",
      label: { fr: "Ticket unitaire", ar: "تذكرة عادية", tn: "تذكرة عادية", en: "Single ticket" },
      priceMillimes: 500,
      verified: false,
    },
    {
      network: "train",
      label: { fr: "Ticket TGM", ar: "تذكرة تي جي أم", tn: "تذكرة تي جي أم", en: "TGM ticket" },
      priceMillimes: 900,
      verified: false,
    },
  ]);

  console.log(
    `[seed] Created ${METRO_LINES.length} metro lines + TGM, ${Object.keys(STATIONS).length} stops, ${vehicles.length} vehicles, pricing.`
  );
  process.exit(0);
}

seed().catch((err) => {
  console.error("[seed] failed:", err);
  process.exit(1);
});
