/**
 * Voyara seed script — realistic demonstration content.
 * Everything created here is SAMPLE data and is flagged as such where shown
 * to end users (reviews marked isSample = true).
 *
 *   npm run db:seed
 */
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL!,
    ssl: { rejectUnauthorized: false },
  }),
});

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing ${name}. Set it in .env (see .env.example) before running db:seed.`,
    );
  }
  return value;
}

/* ------------------------------------------------------------------ */
/* helpers                                                            */
/* ------------------------------------------------------------------ */

const IMG = (name: string) => `/images/${name}.jpg`;

const daysFromNow = (n: number) => {
  const d = new Date();
  d.setHours(10, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return d;
};

type DaySpec = { title: string; description: string; meals?: string; stay?: string };

function itinerary(days: DaySpec[]) {
  return days.map((d, i) => ({
    dayNumber: i + 1,
    title: d.title,
    description: d.description,
    meals: d.meals ?? "Breakfast",
    stay: d.stay ?? "Hotel",
  }));
}

/* ------------------------------------------------------------------ */
/* categories                                                          */
/* ------------------------------------------------------------------ */

const categories = [
  { name: "Adventure & Trekking", slug: "adventure-trekking", type: "EXPERIENCE" as const, icon: "mountain", sortOrder: 1, description: "High passes, rapids and ridgelines." },
  { name: "Beach & Leisure", slug: "beach-leisure", type: "PACKAGE" as const, icon: "umbrella", sortOrder: 2, description: "Slow days by the water." },
  { name: "Heritage & Culture", slug: "heritage-culture", type: "PACKAGE" as const, icon: "landmark", sortOrder: 3, description: "Forts, temples and old quarters." },
  { name: "Family Holidays", slug: "family-holidays", type: "PACKAGE" as const, icon: "users", sortOrder: 4, description: "Trips everyone remembers." },
  { name: "Honeymoon Escapes", slug: "honeymoon-escapes", type: "PACKAGE" as const, icon: "heart", sortOrder: 5, description: "Just the two of you." },
  { name: "Wildlife & Nature", slug: "wildlife-nature", type: "PACKAGE" as const, icon: "paw-print", sortOrder: 6, description: "Into the green wild." },
  { name: "Wellness & Retreats", slug: "wellness-retreats", type: "PACKAGE" as const, icon: "sparkles", sortOrder: 7, description: "Yoga, spa and stillness." },
];

/* ------------------------------------------------------------------ */
/* destinations                                                        */
/* ------------------------------------------------------------------ */

type DestSpec = {
  name: string; slug: string; tagline: string;
  city: string; state: string; country: string;
  lat: number; lng: number;
  description: string; overview: string; bestTimeToVisit: string;
  thingsToDo: string[];
  attractions: { name: string; note: string }[];
  travelInfo: { howToReach: string; airport: string; railway: string; localTransport: string; language: string; currency: string };
  priceFrom: number; type: "BEACH" | "MOUNTAIN" | "HILL_STATION" | "HERITAGE" | "WILDLIFE" | "CITY" | "ISLAND" | "CULTURAL" | "ADVENTURE";
  tags: string[]; featured: boolean;
  image: string; gallery: string[];
};

const destinations: DestSpec[] = [
  {
    name: "Manali", slug: "manali", tagline: "Where the Himalayas begin",
    city: "Manali", state: "Himachal Pradesh", country: "India",
    lat: 32.2396, lng: 77.1887,
    description: "Cradled in the Beas River valley, Manali is a year-round Himalayan escape — apple orchards and cedar forests in summer, powder snow and roaring fires in winter. It is the gateway to Solang, Rohtang and the wider Lahaul country.",
    overview: "Manali sits at 2,050 m in Himachal's Kullu district, where the Kullu valley meets the roaring Beas. Old Manali's slate-roofed cottages and cafés give way to pine forest, while New Manali buzzes with markets and riverside promenades. Beyond town, the Solang Valley, Rohtang Pass and the desert-spill of Lahaul offer everything from paragliding to high-altitude trekking.",
    bestTimeToVisit: "March to June for pleasant days and treks; December to February for snow. The monsoon (July–September) is lush but brings landslides on hill roads.",
    thingsToDo: ["Solang Valley paragliding & zorbing", "Rohtang Pass snow excursion", "Trek to Beas Kund", "Old Manali café hopping", "Hidimba Devi Temple & cedar groves", "Mountain biking to Naggar"],
    attractions: [
      { name: "Solang Valley", note: "Gondola, paragliding and winter ski slopes" },
      { name: "Rohtang Pass", note: "3,978 m gateway to Lahaul — permit required" },
      { name: "Hidimba Devi Temple", note: "16th-century cave temple in cedar forest" },
      { name: "Old Manali", note: "Stone bridges, trout and bohemian cafés" },
      { name: "Jogini Waterfall", note: "Short forest hike above Old Manali" },
    ],
    travelInfo: { howToReach: "Overnight Volvo buses from Delhi (12–14 hrs); the nearest airport is 50 km away.", airport: "Kullu–Manali (Bhuntar), 50 km", railway: "Joginder Nagar (narrow gauge), 140 km", localTransport: "Taxis, rented bikes and local buses", language: "Hindi, Pahari, English", currency: "Indian Rupee (₹)" },
    priceFrom: 7999, type: "HILL_STATION", tags: ["mountains", "snow", "adventure", "cafés"], featured: true,
    image: IMG("dest-manali"), gallery: [IMG("dest-manali"), IMG("gallery-mountain")],
  },
  {
    name: "Goa", slug: "goa", tagline: "Sun, sand and sauntering",
    city: "Panaji", state: "Goa", country: "India",
    lat: 15.2993, lng: 74.1240,
    description: "India's smallest state packs 100+ kilometres of coastline — from the party belts of Baga and Calangute to the quiet coves of South Goa, backed by Portuguese quarters, spice farms and Sunday flea markets.",
    overview: "Goa runs north to south along the Konkan coast: the north is lively, with beach shacks, water sports and Saturday-night markets; the south is slower — Palolem's crescent bay, Agonda's turtles, and the UNESCO old quarter of Fontainhas in Panaji. Inland, the Basilica of Bom Jesus, Dudhsagar Falls and Portuguese-era villas complete the picture.",
    bestTimeToVisit: "October to March for dry days and warm seas; June to September is monsoon green and dramatically empty.",
    thingsToDo: ["Sunset cruise on the Mandovi", "Dudhsagar Falls jeep trail", "Old Goa heritage walk", "Snorkelling at Grande Island", "Saturday Night Market at Arpora", "South Goa beach-hopping"],
    attractions: [
      { name: "Baga & Calangute", note: "The classic north Goa beach belt" },
      { name: "Basilica of Bom Jesus", note: "UNESCO listed 16th-century church" },
      { name: "Dudhsagar Falls", note: "4-tier waterfall on the Goa–Karnataka border" },
      { name: "Palolem Beach", note: "Quiet crescent bay in the south" },
      { name: "Fontainhas", note: "Latin Quarter of Panaji" },
    ],
    travelInfo: { howToReach: "Direct flights to Goa (Dabolim/Mopa) from all major Indian cities; Konkan Railway runs along the coast.", airport: "Goa International (GOI)", railway: "Madgaon & Vasco da Gama", localTransport: "Taxis, scooters on rent, Kadamba buses", language: "Konkani, Marathi, Hindi, English", currency: "Indian Rupee (₹)" },
    priceFrom: 9999, type: "BEACH", tags: ["beach", "nightlife", "heritage", "food"], featured: true,
    image: IMG("dest-goa"), gallery: [IMG("dest-goa"), IMG("gallery-coast")],
  },
  {
    name: "Lonavala", slug: "lonavala", tagline: "The Western Ghats at your doorstep",
    city: "Lonavala", state: "Maharashtra", country: "India",
    lat: 18.7498, lng: 73.4072,
    description: "Two hours from Mumbai and Pune, Lonavala is Maharashtra's favourite hill station — misty ghats, waterfalls in the monsoon, bhaja caves, chikki and viewpoints that light up at sunset.",
    overview: "Lonavala sits on the Sahyadri plateau between Mumbai and Pune at about 625 m. The region is famous for its monsoon waterfalls, ancient rock-cut Buddhist caves at Bhaja and Karla, and the cliff-edge Rajmachi fort trek. Between Pune and Lonavala, the expressway cuts through some of the Ghats' most dramatic scenery.",
    bestTimeToVisit: "June to September for waterfalls and mist; October to February for clear skies and fort treks.",
    thingsToDo: ["Bhaja & Karla cave exploration", "Rajmachi night trek", "Tiger's Leap sunset point", "Monsoon waterfall hopping", "Pawna Lake camping", "Chikki & fudge tasting"],
    attractions: [
      { name: "Bhaja Caves", note: "2nd-century Buddhist rock-cut caves" },
      { name: "Tiger's Leap", note: "Sheer cliff viewpoint over the valley" },
      { name: "Rajmachi Fort", note: "Twin-fort ridge trek, 15 km" },
      { name: "Pawna Lake", note: "Lakeside camping and kayaking" },
      { name: "Karla Caves", note: "Great chaitya hall, 1st century BCE" },
    ],
    travelInfo: { howToReach: "Mumbai–Pune expressway (2 hrs); frequent local trains from both cities.", airport: "Mumbai (BOM), 83 km", railway: "Lonavala junction (CR main line)", localTransport: "Taxis, autos, rented two-wheelers", language: "Marathi, Hindi, English", currency: "Indian Rupee (₹)" },
    priceFrom: 4999, type: "HILL_STATION", tags: ["weekend", "monsoon", "trekking", "caves"], featured: false,
    image: IMG("dest-lonavala"), gallery: [IMG("dest-lonavala"), IMG("gallery-mountain")],
  },
  {
    name: "Kashmir", slug: "kashmir", tagline: "Paradise, folded into valleys",
    city: "Srinagar", state: "Jammu & Kashmir", country: "India",
    lat: 34.0837, lng: 74.7973,
    description: "Shikaras gliding across Dal Lake, Mughal gardens in bloom, saffron fields and the snowline of Gulmarg — Kashmir is a slow, luminous classic.",
    overview: "The Kashmir Valley is ringed by the Pir Panjal and Zabarwan ranges. Srinagar's Dal Lake and its houseboats, the terraced Mughal gardens, and the meadows of Gulmarg and Pahalgam define the classic circuit, with Dayara and Tosa Maidan for those who want to walk further from the crowd.",
    bestTimeToVisit: "March to early May for tulips and blossom; June to August for alpine meadows; December to March for Gulmarg's powder snow.",
    thingsToDo: ["Shikara ride on Dal Lake", "Gulmarg gondola to Apharwat", "Mughal garden strolls", "Pahalgam valley day trips", "Saffron fields of Pampore", "Snow tubing & skiing"],
    attractions: [
      { name: "Dal Lake", note: "Houseboats, shikaras and floating markets" },
      { name: "Gulmarg", note: "Asia's highest gondola ski area" },
      { name: "Mughal Gardens", note: "Shalimar, Nishat & Chashm-e-Shahi" },
      { name: "Pahalgam", note: "Betaab Valley & Lidder river" },
      { name: "Shankaracharya Temple", note: "Hilltop shrine over Srinagar" },
    ],
    travelInfo: { howToReach: "Direct flights to Srinagar from Delhi, Mumbai and Bengaluru; road via Jammu (8–10 hrs).", airport: "Srinagar (SXR)", railway: "Jammu Tawi (290 km)", localTransport: "Taxis, shikaras, shared cabs", language: "Kashmiri, Urdu, Hindi, English", currency: "Indian Rupee (₹)" },
    priceFrom: 24999, type: "MOUNTAIN", tags: ["lakes", "snow", "romance", "gardens"], featured: true,
    image: IMG("dest-kashmir"), gallery: [IMG("dest-kashmir"), IMG("gallery-mountain")],
  },
  {
    name: "Ladakh", slug: "ladakh", tagline: "Roof of the world",
    city: "Leh", state: "Ladakh", country: "India",
    lat: 34.1526, lng: 77.5771,
    description: "A high-altitude desert of cobalt skies, whitewashed monasteries and passes above 5,000 m — Ladakh is India's most cinematic adventure frontier.",
    overview: "Ladakh is a trans-Himalayan plateau averaging 3,500 m: Pangong's impossible blues, Nubra's double-humped camels, and the magnetic-hill roads to Kargil. Leh's palace and monasteries (Thiksey, Hemis, Diskit) anchor the culture, while the Manali–Leh and Srinagar–Leh highways remain two of the world's great road trips.",
    bestTimeToVisit: "May to September for clear passes and open roads; December to February for frozen lakes and winter festivals.",
    thingsToDo: ["Pangong Tso overnight camp", "Nubra Valley via Khardung La", "Monastery circuit (Thiksey, Hemis)", "Chang La & Tso Moriri", "River rafting on the Zanskar", "Stargazing at Hanle"],
    attractions: [
      { name: "Pangong Tso", note: "120 km endorser lake, colour-shifting blue" },
      { name: "Khardung La", note: "5,359 m pass gateway to Nubra" },
      { name: "Thiksey Monastery", note: "12-storey gompa, 'mini Potala'" },
      { name: "Nubra Valley", note: "Sand dunes and Bactrian camels" },
      { name: "Magnetic Hill", note: "The road that defies gravity" },
    ],
    travelInfo: { howToReach: "Fly direct to Leh; or road-trip the Srinagar–Leh (via Kargil) or Manali–Leh highways.", airport: "Leh (IXL)", railway: "None — nearest rail is Jammu/Pathankot", localTransport: "Shared taxis are the standard", language: "Ladakhi, Hindi, English", currency: "Indian Rupee (₹)" },
    priceFrom: 29999, type: "ADVENTURE", tags: ["road trip", "high altitude", "monasteries", "camping"], featured: true,
    image: IMG("dest-ladakh"), gallery: [IMG("dest-ladakh"), IMG("pkg-trek")],
  },
  {
    name: "Kerala", slug: "kerala", tagline: "Backwaters, spice and slow green",
    city: "Kochi", state: "Kerala", country: "India",
    lat: 9.9312, lng: 76.2673,
    description: "From Fort Kochi's Chinese nets to Alleppey's houseboats and Munnar's tea hills, Kerala is a layered, sensory sweep of coast, canal and cardamom country.",
    overview: "Kerala's 590 km coastline meets a lattice of lakes, canals and paddy — the backwaters — while the Western Ghats behind produce tea, coffee and spice. Fort Kochi carries Portuguese, Dutch and Jewish layers; the hill station of Munnar rolls with tea gardens; and the state's Ayurvedic tradition gives the whole trip an unmistakable rhythm.",
    bestTimeToVisit: "October to March for dry, warm days; June to September for monsoon Ayurveda and green-empty backwaters.",
    thingsToDo: ["Overnight houseboat cruise", "Munnar tea garden walk", "Fort Kochi heritage trail", "Kathakali performance", "Ayurvedic spa ritual", "Alleppey canoe village tour"],
    attractions: [
      { name: "Alleppey Backwaters", note: "The 'Venice of the East'" },
      { name: "Fort Kochi", note: "Chinese nets, spice warehouses, cafés" },
      { name: "Munnar", note: "Teal-clad hills & Eravikulam park" },
      { name: "Kumarakom", note: "Bird sanctuary canals" },
      { name: "Varkala", note: "Cliff-top beach in the south" },
    ],
    travelInfo: { howToReach: "Fly to Kochi or Thiruvananthapuram; the Konkan rail and NH-66 link the coast.", airport: "Kochi (COK)", railway: "Ernakulam Junction", localTransport: "Taxis, auto-rickshaws, ferries, houseboats", language: "Malayalam, English, Hindi", currency: "Indian Rupee (₹)" },
    priceFrom: 18999, type: "CULTURAL", tags: ["backwaters", "houseboat", "tea hills", "wellness"], featured: true,
    image: IMG("dest-kerala"), gallery: [IMG("dest-kerala"), IMG("gallery-coast")],
  },
  {
    name: "Jaipur", slug: "jaipur", tagline: "The Pink City",
    city: "Jaipur", state: "Rajasthan", country: "India",
    lat: 26.9124, lng: 75.7873,
    description: "Rose-pink bazaars, astronomical instruments and hilltop forts — Jaipur is Rajasthan's grand, walkable introduction to royal India.",
    overview: "Founded in 1727 by Maharaja Sawai Jai Singh II, Jaipur's walled city is a grid of rose-coloured facades, jewellers and block-printers. The Amber Fort crowns the ridge beyond, the Jantar Mantar observatory turns geometry into sculpture, and Nahargarh watches the city glow at dusk. Together with Delhi and Agra it forms the Golden Triangle.",
    bestTimeToVisit: "October to March for cool, clear days; avoid May–June when temperatures pass 40 °C.",
    thingsToDo: ["Amber Fort at sunrise", "City Palace & royal textiles", "Jantar Mantar observatory", "Hawa Mahal photo stop", "Johari Bazaar shopping", "Nahargarh sunset dinner"],
    attractions: [
      { name: "Amber Fort", note: "Mirror-work halls above Maota Lake" },
      { name: "Hawa Mahal", note: "953-window palace façade" },
      { name: "City Palace", note: "Still-royal complex in the old city" },
      { name: "Jantar Mantar", note: "UNESCO astronomical instruments" },
      { name: "Nahargarh Fort", note: "Panoramic sunset over the pink city" },
    ],
    travelInfo: { howToReach: "Direct flights and the Delhi–Jaipur Vande Bharat (4 hrs); part of the Golden Triangle circuit.", airport: "Jaipur (JAI)", railway: "Jaipur Junction", localTransport: "Taxis, autos, e-rickshaws in the old city", language: "Hindi, Rajasthani, English", currency: "Indian Rupee (₹)" },
    priceFrom: 11999, type: "HERITAGE", tags: ["forts", "palaces", "markets", "golden triangle"], featured: true,
    image: IMG("dest-jaipur"), gallery: [IMG("dest-jaipur"), IMG("pkg-heritage")],
  },
  {
    name: "Rishikesh", slug: "rishikesh", tagline: "Yoga capital of the world",
    city: "Rishikesh", state: "Uttarakhand", country: "India",
    lat: 30.0869, lng: 78.2676,
    description: "Where the Ganges leaves the mountains — riverside ghats, evening Ganga aarti, rapids for rafting and forest trails for those who walk upward.",
    overview: "Rishikesh sits where the Ganga breaks out of the Himalayan foothills. Laxman Jhula and Ram Jhula link the two banks, ashrams run from dawn yoga to silent retreat, and the season (Sept–June) fills the upper river with white-water runs. Twenty-four kilometres north, the road to Devprayag passes waterfalls and café stops.",
    bestTimeToVisit: "September to November and February to May for rafting and clear days; the monsoon closes the river.",
    thingsToDo: ["White-water rafting (Grade II–III)", "Sunset Ganga aarti at Parmarth", "Cliff-jumping & rappelling", "Sunrise yoga session", "Neer Garh waterfall hike", "Bungee jump at Mohan Chatti"],
    attractions: [
      { name: "Laxman Jhula", note: "Iconic suspension bridge" },
      { name: "Parmarth Niketan", note: "Ashram & evening aarti" },
      { name: "Beatles Ashram", note: "Chaurasi Kutiya meditation cells" },
      { name: "Neer Garh", note: "Two-tier forest waterfall" },
      { name: "Shivpuri", note: "Rafting put-in point" },
    ],
    travelInfo: { howToReach: "Overnight trains/buses to Haridwar, then 20 km by road; Jolly Grant airport is 35 km away.", airport: "Dehradun (DED), 35 km", railway: "Haridwar Junction", localTransport: "Taxis, autos, shared jeeps", language: "Hindi, Garhwali, English", currency: "Indian Rupee (₹)" },
    priceFrom: 8999, type: "ADVENTURE", tags: ["rafting", "yoga", "ghats", "bungee"], featured: false,
    image: IMG("dest-rishikesh"), gallery: [IMG("dest-rishikesh"), IMG("pkg-trek")],
  },
  {
    name: "Bali", slug: "bali", tagline: "Island of the gods",
    city: "Denpasar", state: "Bali", country: "Indonesia",
    lat: -8.4095, lng: 115.1889,
    description: "Terraced rice fields, temple processions, reef breaks and design-led villas — Bali balances spiritual ritual with barefoot luxury.",
    overview: "Bali's south (Seminyak, Canggu, Uluwatu) is surf, beach clubs and sunset temples on lava cliffs; Ubud inland is jungle, rice terraces and craft villages; the east (Amed, Nusa Penida) is coral and manta rays. Ceremonies punctuate daily life — every traveller passes at least one gamelan procession.",
    bestTimeToVisit: "April to October is the dry season; July–August is coolest and busiest.",
    thingsToDo: ["Tegallalang rice terrace walk", "Uluwatu temple & Kecak fire dance", "Snorkel Nusa Penida", "Mount Batur sunrise trek", "Ubud market & silver workshop", "Surf lesson in Canggu"],
    attractions: [
      { name: "Uluwatu Temple", note: "Cliff-top sea temple, Kecak at dusk" },
      { name: "Tegallalang", note: "Iconic terraced paddies" },
      { name: "Tirta Empul", note: "Purification water temple" },
      { name: "Nusa Penida", note: "Kelingking & manta points" },
      { name: "Mount Batur", note: "Sunrise volcano hike" },
    ],
    travelInfo: { howToReach: "Direct international flights to Ngurah Rai (DPS); visas on arrival for most nationalities.", airport: "Ngurah Rai (DPS)", railway: "None — road transfer standard", localTransport: "Grab/Gojek, private drivers, scooters", language: "Balinese, Indonesian, English", currency: "Indonesian Rupiah (Rp)" },
    priceFrom: 39999, type: "ISLAND", tags: ["beach", "temples", "rice fields", "luxury villas"], featured: true,
    image: IMG("dest-bali"), gallery: [IMG("dest-bali"), IMG("gallery-coast")],
  },
  {
    name: "Switzerland", slug: "switzerland", tagline: "The Alps, perfected",
    city: "Interlaken", state: "Bern", country: "Switzerland",
    lat: 46.6863, lng: 7.8632,
    description: "Glacier lakes, cogwheel trains and chocolate-box villages — Switzerland is the original alpine grand tour.",
    overview: "The Bernese Oberland — Interlaken, Lauterbrunnen, Grindelwald — is Switzerland's postcard core: the Eiger, Mönch and Jungfrau massif over emerald valleys. The Glacier Express and GoldenPass lines tie together lakes (Lucerne, Geneva, Brienz) with a rail system so punctual it feels choreographed.",
    bestTimeToVisit: "June to September for hiking and lake days; December to March for skiing and Christmas markets.",
    thingsToDo: ["Jungfraujoch — Top of Europe", "Glacier Express panorama ride", "Lake Brienz boat cruise", "Grindelwald First cliff walk", "Interlaken adventure sports", "Lucerne old town & Rigi"],
    attractions: [
      { name: "Jungfraujoch", note: "3,454 m Sphinx observatory & ice palace" },
      { name: "Lauterbrunnen", note: "72 waterfalls in a U-shaped valley" },
      { name: "Lake Thun & Brienz", note: "Turquoise glacier lakes" },
      { name: "Glacier Express", note: "8-hour panorama rail to Zermatt" },
      { name: "Zermatt", note: "Car-free village under the Matterhorn" },
    ],
    travelInfo: { howToReach: "Fly to Zurich or Geneva; Swiss Travel Pass covers trains, boats and most museums.", airport: "Zurich (ZRH) / Geneva (GVA)", railway: "Extensive SBB network", localTransport: "Trains, PostBuses, lake steamers", language: "German, French, Italian, English", currency: "Swiss Franc (CHF)" },
    priceFrom: 89999, type: "MOUNTAIN", tags: ["alps", "trains", "luxury", "skiing"], featured: true,
    image: IMG("dest-switzerland"), gallery: [IMG("dest-switzerland"), IMG("gallery-mountain")],
  },
  {
    name: "Japan", slug: "japan", tagline: "Tradition at light speed",
    city: "Kyoto", state: "Kyoto", country: "Japan",
    lat: 35.0116, lng: 135.7681,
    description: "Lantern-lit alleys, bullet trains and temple gardens — Japan moves between ancient ritual and neon future without missing a beat.",
    overview: "The classic first journey threads Tokyo's ordered chaos, Hakone's Fuji views and Kyoto's temples, geisha districts and bamboo groves. Seasonality is everything: cherry blossom in late March–April, maple fire in November, snow monkeys and onsen in winter. The Shinkansen makes the whole corridor feel like one city.",
    bestTimeToVisit: "Late March–April for sakura; mid-November for autumn colour; January–February for snow and onsen.",
    thingsToDo: ["Fushimi Inari at dawn", "Arashiyama bamboo grove", "Tokyo skybar night views", "Tea ceremony in Gion", "Hakone ropeway & onsen", "Nara day trip deer park"],
    attractions: [
      { name: "Fushimi Inari", note: "Ten thousand vermilion torii gates" },
      { name: "Kinkaku-ji", note: "Golden Pavilion mirrored in a pond" },
      { name: "Shibuya Crossing", note: "The world's busiest intersection" },
      { name: "Arashiyama", note: "Bamboo grove & togetsukyo bridge" },
      { name: "Nara", note: "Todai-ji's great Buddha & bowing deer" },
    ],
    travelInfo: { howToReach: "Fly into Tokyo (NRT/HND) or Osaka (KIX); the Japan Rail Pass covers the Shinkansen corridor.", airport: "Tokyo Narita/Haneda, Osaka Kansai", railway: "JR Shinkansen & local lines", localTransport: "Metro, buses, IC cards (Suica/Pasmo)", language: "Japanese, English (major cities)", currency: "Japanese Yen (¥)" },
    priceFrom: 109999, type: "CULTURAL", tags: ["temples", "food", "bullet train", "sakura"], featured: true,
    image: IMG("dest-japan"), gallery: [IMG("dest-japan"), IMG("gallery-mountain")],
  },
  {
    name: "Thailand", slug: "thailand", tagline: "Smiles, spice and islands",
    city: "Phuket", state: "Phuket", country: "Thailand",
    lat: 7.8804, lng: 98.3923,
    description: "Limestone karsts, night markets and island hops — Thailand is Southeast Asia's most effortless holiday.",
    overview: "Thailand's south pairs Phuket and Krabi's Andaman beaches with Koh Samui's Gulf side, while Bangkok delivers temple-spiked chaos and some of the world's best street food. Inland, Chiang Mai's hills hold night bazaars, elephant sanctuaries and Lanna cooking schools.",
    bestTimeToVisit: "November to February for dry Andaman weather; May to October is greener and cheaper.",
    thingsToDo: ["Island-hop to Phi Phi & James Bond Island", "Thai cooking class", "Chatuchak & night markets", "Long-tail boat lagoon tour", "Muay Thai match night", "Elephant sanctuary visit"],
    attractions: [
      { name: "Phi Phi Islands", note: "Maya Bay's limestone amphitheatre" },
      { name: "Grand Palace & Wat Pho", note: "Bangkok's gilded heart" },
      { name: "Phang Nga Bay", note: "Karst islands & floating villages" },
      { name: "Chiang Mai Old City", note: "300 temples within a moat" },
      { name: "Wat Arun", note: "River-of-dawn pagoda at sunset" },
    ],
    travelInfo: { howToReach: "Direct flights to Bangkok, Phuket and Samui; domestic hops are cheap and frequent.", airport: "Suvarnabhumi (BKM), Phuket (HKT)", railway: "State Railways & sleeper trains", localTransport: "BTS/MRT, Grab, songthaews, ferries", language: "Thai, English (tourist areas)", currency: "Thai Baht (฿)" },
    priceFrom: 32999, type: "BEACH", tags: ["islands", "street food", "value", "nightlife"], featured: true,
    image: IMG("dest-thailand"), gallery: [IMG("dest-thailand"), IMG("gallery-coast")],
  },
];

/* ------------------------------------------------------------------ */
/* packages                                                            */
/* ------------------------------------------------------------------ */

type PkgSpec = {
  name: string; slug: string; destSlug: string; categorySlug: string;
  shortDescription: string; description: string;
  pricePerPerson: number; originalPrice?: number; childPrice?: number;
  durationDays: number; durationNights: number;
  difficulty: "EASY" | "MODERATE" | "CHALLENGING" | "EXPERT";
  travelStyle?: "SOLO" | "FAMILY" | "FRIENDS" | "COUPLE" | "HONEYMOON";
  includes: string[]; excludes: string[];
  accommodation: string; cancellationPolicy: string;
  minTravellers: number; maxTravellers?: number; seatsTotal: number;
  featured: boolean; image: string; gallery: string[];
  itinerary: DaySpec[];
  dateOffsets: number[]; // departure offsets (days from now)
};

const policies = {
  flexible:
    "Free cancellation up to 15 days before departure — full refund minus processing fee. 7–14 days: 50% refund. Within 7 days: non-refundable. Date changes allowed once, free of charge, subject to availability.",
  standard:
    "Free cancellation up to 30 days before departure (full refund). 15–29 days: 75% refund. 5–14 days: 50% refund. Within 5 days: non-refundable. One free date change permitted with 10+ days' notice.",
  strict:
    "Cancellations 45+ days before departure receive a 90% refund. 20–44 days: 50% refund. Under 20 days: non-refundable. Date changes are subject to inventory and a ₹2,000 amendment fee.",
};

const packages: PkgSpec[] = [
  {
    name: "Manali Snowline Trek & Solang Escape", slug: "manali-snowline-trek",
    destSlug: "manali", categorySlug: "adventure-trekking",
    shortDescription: "Four days of powder, pine forest and Himalayan viewpoints around Solang and Old Manali.",
    description: "A compact Himalayan week built for first-time trekkers: acclimatisation walks through cedar forest, a guided snow-line hike above Solang, an evening by the Beas, and a sunrise point most visitors never reach. Small groups, certified mountain leaders and all transfers included.",
    pricePerPerson: 18999, originalPrice: 22999, childPrice: 9499,
    durationDays: 4, durationNights: 3, difficulty: "MODERATE", travelStyle: "FRIENDS",
    includes: ["3 nights hotel accommodation", "Daily breakfast & 2 dinners", "All local transfers", "Solang gondola ticket", "Certified trek leader", "First-aid & oxygen kit"],
    excludes: ["Flights to/from Delhi", "Lunches & personal expenses", "Rohtang permit (₹550)", "Travel insurance"],
    accommodation: "3★ boutique hotel in Old Manali (2 nights) + 1 nights Swiss cottage camp near Solang",
    cancellationPolicy: policies.flexible, minTravellers: 2, maxTravellers: 12, seatsTotal: 24,
    featured: true, image: IMG("pkg-snow"), gallery: [IMG("pkg-snow"), IMG("dest-manali")],
    itinerary: itinerary([
      { title: "Arrive Manali — Beas sunset walk", description: "Meet at Manali bus stand, transfer to Old Manali. Evening free for the mall road and a sunset walk along the Beas. Bonfire briefing with your trek leader.", meals: "Dinner", stay: "Old Manali hotel" },
      { title: "Solang Valley & snow-line hike", description: "Drive to Solang (30 mins), gondola to the upper station, then a guided 4 km acclimatised hike to the snow line. Zorbing and ATV time for those who want it.", meals: "Breakfast, Dinner", stay: "Solang cottage camp" },
      { title: "Jogini waterfall trail & Old Manali", description: "Morning forest trail to Jogini waterfall (3 km each way), afternoon at leisure — cafés, riverside, or an optional bike ride to Naggar.", meals: "Breakfast", stay: "Old Manali hotel" },
      { title: "Hidimba temple & departure", description: "Early visit to Hidimba Devi Temple before the crowds, apple-orchard stop, then transfer for onward journey.", meals: "Breakfast" },
    ]),
    dateOffsets: [14, 28, 42, 70],
  },
  {
    name: "Kasol & Tosh Village Trail", slug: "kasol-tosh-trail",
    destSlug: "manali", categorySlug: "adventure-trekking",
    shortDescription: "Five days through Parvati's cafés, village trails and hot springs at Tosh.",
    description: "The Parvati valley at walking pace: Israeli cafés in Kasol, a guided village trail to Tosh, Kheerganga's hot springs and a night under stars. Designed for solo travellers and small groups who'd rather walk than bus.",
    pricePerPerson: 21499, childPrice: 10749,
    durationDays: 5, durationNights: 4, difficulty: "MODERATE", travelStyle: "SOLO",
    includes: ["4 nights (hotel + camps)", "Daily breakfast & 3 dinners", "Delhi–Kasol Volvo transfers", "Local taxis to trailheads", "Trek leader & cook", "Camping gear & sleeping bags"],
    excludes: ["Flights", "Lunches", "Personal gear", "Hot-spring entry (₹50)"],
    accommodation: "Guesthouse in Kasol (2 nights), alpine camps at Tosh and Kheerganga (2 nights)",
    cancellationPolicy: policies.standard, minTravellers: 2, maxTravellers: 10, seatsTotal: 16,
    featured: false, image: IMG("pkg-trek"), gallery: [IMG("pkg-trek"), IMG("dest-manali")],
    itinerary: itinerary([
      { title: "Delhi → Kasol overnight", description: "Evening Volvo departure from Delhi's Majnu Ka Tilla. Dinner en route.", meals: "Dinner", stay: "Volvo coach" },
      { title: "Kasol — Malana day walk", description: "Arrive Kasol, settle in, afternoon gentle walk toward Malana road with a riverside picnic.", meals: "Breakfast, Dinner", stay: "Kasol guesthouse" },
      { title: "Tosh village trail", description: "Drive to Barshaini, then a 2.5 km village trail into Tosh. Sunset over the valley from the village edge.", meals: "Breakfast, Dinner", stay: "Tosh camp" },
      { title: "Kheerganga hot springs", description: "Full-day 8 km trek to Kheerganga, soak in the natural hot springs, camp under the stars.", meals: "Breakfast, Dinner", stay: "Kheerganga camp" },
      { title: "Return & Delhi connection", description: "Descend to Barshaini, drive to Kasol for lunch, evening Volvo back to Delhi.", meals: "Breakfast" },
    ]),
    dateOffsets: [10, 24, 38, 52],
  },
  {
    name: "Goa Beach & Sunset Escape", slug: "goa-beach-sunset-escape",
    destSlug: "goa", categorySlug: "beach-leisure",
    shortDescription: "Four unhurried days of north Goa beaches, shack lunches and a sunset cruise.",
    description: "The classic Goa decompression: beach mornings in Candolim, a slow afternoon in Fontainhas, water sports at Calangute and a sunset cruise on the Mandovi with live music. Hotel stays with breakfast, airport transfers and zero compulsory sightseeing.",
    pricePerPerson: 15999, originalPrice: 18999, childPrice: 7999,
    durationDays: 4, durationNights: 3, difficulty: "EASY", travelStyle: "COUPLE",
    includes: ["3 nights beachside hotel", "Daily breakfast", "Airport transfers", "Sunset dinner cruise", "One water-sports package", "All taxes"],
    excludes: ["Flights", "Lunches & dinners (except cruise)", "North Goa sightseeing cabs", "Alcohol"],
    accommodation: "4★ resort in Candolim, 500 m from the beach",
    cancellationPolicy: policies.flexible, minTravellers: 2, maxTravellers: 8, seatsTotal: 30,
    featured: true, image: IMG("dest-goa"), gallery: [IMG("dest-goa"), IMG("gallery-coast")],
    itinerary: itinerary([
      { title: "Arrive Goa — Candolim check-in", description: "Meet at Goa airport, transfer to Candolim. Evening at the beach — sunset from SinQ promenade.", meals: "Breakfast" },
      { title: "Beach day & water sports", description: "Morning at leisure, afternoon jet-ski, banana ride and parasailing at Calangute (included). Dinner at a beach shack.", meals: "Breakfast" },
      { title: "Old Goa & Fontainhas", description: "Heritage half-day: Basilica of Bom Jesus, Sé Cathedral and the Latin Quarter of Panaji. Evening free at Baga.", meals: "Breakfast" },
      { title: "Sunset cruise & departure", description: "Late-morning at leisure, sunset dinner cruise on the Mandovi with live DJ, then transfer for onward flight.", meals: "Breakfast, Dinner on cruise" },
    ]),
    dateOffsets: [7, 14, 21, 35],
  },
  {
    name: "Goa Old Quarter & Dudhsagar Dash", slug: "goa-heritage-dudhsagar",
    destSlug: "goa", categorySlug: "heritage-culture",
    shortDescription: "Five days pairing Portuguese Goa with a jeep safari to India's tallest cascades.",
    description: "For travellers who want more than the beach: two days of UNESCO old Goa and Ancestral Goa villages, then an off-road jeep to Dudhsagar's four-tier waterfall, plus a slow beach finish in South Goa.",
    pricePerPerson: 19499, childPrice: 9749,
    durationDays: 5, durationNights: 4, difficulty: "EASY", travelStyle: "FAMILY",
    includes: ["4 nights hotel (North + South)", "Daily breakfast", "Dudhsagar jeep safari", "Heritage walking tour", "Airport transfers"],
    excludes: ["Flights", "Lunches & dinners", "Church entry donations", "Personal shopping"],
    accommodation: "3★ hotel in Panaji (2 nights) + 4★ beach resort in Palolem (2 nights)",
    cancellationPolicy: policies.standard, minTravellers: 2, maxTravellers: 10, seatsTotal: 24,
    featured: false, image: IMG("pkg-heritage"), gallery: [IMG("pkg-heritage"), IMG("dest-goa")],
    itinerary: itinerary([
      { title: "Arrive & Panaji old quarter", description: "Transfer to Panaji, guided evening walk through Fontainhas with a feni tasting.", meals: "Breakfast" },
      { title: "UNESCO old Goa", description: "Basilica of Bom Jesus, Sé Cathedral, St. Francis of Assisi and the archaeological museum.", meals: "Breakfast" },
      { title: "Dudhsagar jeep safari", description: "Full-day 4×4 safari through the Bhagwan Mahavir sanctuary to the base of the 310 m waterfall. Packed lunch included.", meals: "Breakfast, Lunch" },
      { title: "Transfer to Palolem", description: "Drive south to Palolem via Margao's market. Afternoon on the bay, dolphin-spotting boat optional.", meals: "Breakfast" },
      { title: "South Goa & departure", description: "Colva beach and the Basilica of Bom Jesus of Miracles, then airport transfer.", meals: "Breakfast" },
    ]),
    dateOffsets: [12, 26, 40, 61],
  },
  {
    name: "Lonavala Monsoon Ghats Retreat", slug: "lonavala-monsoon-retreat",
    destSlug: "lonavala", categorySlug: "wellness-retreats",
    shortDescription: "A restorative long weekend of misty viewpoints, cave trails and lakeside campfires.",
    description: "Two days engineered for Mumbai and Pune: Bhaja caves in the morning mist, Tiger's Leap at golden hour, Pawna lakeside camping with a bonfire, and a spa session before you head back down the ghat.",
    pricePerPerson: 7999, originalPrice: 9499, childPrice: 3999,
    durationDays: 2, durationNights: 1, difficulty: "EASY", travelStyle: "COUPLE",
    includes: ["1 night lakeside tent/cottage", "Bonfire & BBQ dinner", "Bhaja caves guided walk", "Sunrise viewpoint transfer", "Breakfast"],
    excludes: ["Transport from Mumbai/Pune", "Lunches", "Water sports at Pawna", "Personal expenses"],
    accommodation: "Luxury safari tent at Pawna Lake (1 night)",
    cancellationPolicy: policies.flexible, minTravellers: 2, maxTravellers: 16, seatsTotal: 20,
    featured: false, image: IMG("dest-lonavala"), gallery: [IMG("dest-lonavala"), IMG("gallery-mountain")],
    itinerary: itinerary([
      { title: "Ghat drive, caves & camp", description: "Arrive Lonavala by noon, guided walk through Bhaja caves, sunset at Tiger's Leap, then BBQ and bonfire at Pawna camp.", meals: "Dinner" },
      { title: "Sunrise, lake & return", description: "Sunrise over the still lake, breakfast, optional kayaking, departure by early afternoon.", meals: "Breakfast" },
    ]),
    dateOffsets: [6, 13, 20, 27],
  },
  {
    name: "Kashmir Tulip & Dal Lake Classic", slug: "kashmir-tulip-dal-classic",
    destSlug: "kashmir", categorySlug: "family-holidays",
    shortDescription: "Six days across Srinagar's lakes, Mughal gardens and the meadows of Gulmarg and Pahalgam.",
    description: "The definitive Kashmir circuit in one unhurried loop: shikara evening on Dal Lake, the terraced Mughal gardens, a full day in Gulmarg's gondola country and a Pahalgam valley run through Lidder's pine banks. Houseboat night included.",
    pricePerPerson: 32999, originalPrice: 36999, childPrice: 16499,
    durationDays: 6, durationNights: 5, difficulty: "EASY", travelStyle: "FAMILY",
    includes: ["5 nights (hotel + 1 houseboat)", "Daily breakfast & dinner", "All airport & sightseeing transfers", "Shikara ride", "Gulmarg gondola (phase 1)", "Local guide"],
    excludes: ["Flights", "Gulmarg phase 2 gondola", "Pony rides", "Lunches"],
    accommodation: "Houseboat on Dal Lake (1 night) + 4★ hotels in Srinagar (4 nights)",
    cancellationPolicy: policies.standard, minTravellers: 2, maxTravellers: 10, seatsTotal: 24,
    featured: true, image: IMG("dest-kashmir"), gallery: [IMG("dest-kashmir"), IMG("pkg-snow")],
    itinerary: itinerary([
      { title: "Arrive Srinagar — shikara evening", description: "Airport transfer to the houseboat. Sunset shikara ride through the lake's canals and floating gardens.", meals: "Dinner", stay: "Dal Lake houseboat" },
      { title: "Mughal gardens & old city", description: "Shalimar, Nishat and Chashm-e-Shahi, then the old city's spice and kahwa markets.", meals: "Breakfast, Dinner", stay: "Srinagar hotel" },
      { title: "Gulmarg day trip", description: "2.5-hour drive to Gulmarg, gondola to Apharwand meadow, snow play or short walk depending on season.", meals: "Breakfast, Dinner", stay: "Srinagar hotel" },
      { title: "Pahalgam & Betaab Valley", description: "Drive via Saffanagri to Pahalgam, Betaab Valley and Aru Valley by local cab.", meals: "Breakfast, Dinner", stay: "Srinagar hotel" },
      { title: "Free day — Dachigam option", description: "Morning at leisure or an optional half-day to Dachigam's trout streams; farewell wazwan dinner.", meals: "Breakfast, Dinner", stay: "Srinagar hotel" },
      { title: "Departure", description: "Transfer to Srinagar airport for your flight home.", meals: "Breakfast" },
    ]),
    dateOffsets: [16, 30, 44, 65],
  },
  {
    name: "Ladakh High Pass Expedition", slug: "ladakh-high-pass-expedition",
    destSlug: "ladakh", categorySlug: "adventure-trekking",
    shortDescription: "Seven days of passes, Pangong blues and monastery mornings above 4,000 m.",
    description: "A road expedition with a walking heart: Khardung La, Nubra's dunes, two nights at Pangong under more stars than you have seen, Tso Moriri's silence and a monastery circuit to close. Includes acclimatisation day in Leh — non-negotiable.",
    pricePerPerson: 38999, originalPrice: 44999, childPrice: 19499,
    durationDays: 7, durationNights: 6, difficulty: "CHALLENGING", travelStyle: "FRIENDS",
    includes: ["6 nights hotel/camp", "Daily breakfast & dinners", "Innova/tempo transfers", "Inner Line Permits", "Oxygen cylinder & first aid", "Acclimatisation day"],
    excludes: ["Flights to Leh", "Lunches", "Camel safari", "Travel insurance (mandatory)"],
    accommodation: "Hotels in Leh (3 nights), Swiss camp at Pangong (1), guesthouse in Nubra (1), hotel in Leh (1)",
    cancellationPolicy: policies.strict, minTravellers: 2, maxTravellers: 10, seatsTotal: 18,
    featured: true, image: IMG("dest-ladakh"), gallery: [IMG("dest-ladakh"), IMG("pkg-trek")],
    itinerary: itinerary([
      { title: "Arrive Leh — absolute rest", description: "Land at 3,500 m. Transfer, no exertion, herbal tea and early night. Briefing on altitude wellness.", meals: "Dinner", stay: "Leh hotel" },
      { title: "Acclimatisation & monasteries", description: "Slow morning, then Shanti Stupa, Leh Palace and a gentle walk to Thiksey's hilltop gompa.", meals: "Breakfast, Dinner", stay: "Leh hotel" },
      { title: "Khardung La → Nubra", description: "Cross the 5,359 m Khardung La, descend into Nubra's dunes, double-humped camel ride optional.", meals: "Breakfast, Dinner", stay: "Nubra guesthouse" },
      { title: "Diskit & Shyok river road", description: "Diskit Monastery's Buddha, then the Shyok river road — the most cinematic stretch of the circuit.", meals: "Breakfast, Dinner", stay: "Pangong camp" },
      { title: "Pangong sunrise → Leh", description: "Sunrise over the lake, back via Chang La, evening free in Leh's markets.", meals: "Breakfast, Dinner", stay: "Leh hotel" },
      { title: "Tso Moriri day run", description: "Optional long day to Tso Moriri's wetlands — flamingos in season — or a free day in Leh.", meals: "Breakfast, Dinner", stay: "Leh hotel" },
      { title: "Departure", description: "Morning transfer to Leh airport.", meals: "Breakfast" },
    ]),
    dateOffsets: [20, 41, 62, 83],
  },
  {
    name: "Kerala Backwaters & Spice Trails", slug: "kerala-backwaters-spice-trails",
    destSlug: "kerala", categorySlug: "family-holidays",
    shortDescription: "Six days from Fort Kochi's warehouses to Munnar's tea hills and Alleppey's canals.",
    description: "The full Kerala sweep: Fort Kochi's Chinese nets and spice lanes, two nights in Munnar's tea country, an overnight houseboat through Alleppey's canals, and a Kathakali evening to close. Slow transfers, generous stays.",
    pricePerPerson: 29499, originalPrice: 33999, childPrice: 14749,
    durationDays: 6, durationNights: 5, difficulty: "EASY", travelStyle: "FAMILY",
    includes: ["5 nights (hotel + houseboat)", "Daily breakfast", "Houseboat full-board night", "All transfers", "Kathakali tickets", "Tea factory visit"],
    excludes: ["Flights", "Lunches (except houseboat)", "Ayurvedic treatments", "Boat rides beyond houseboat"],
    accommodation: "Heritage hotel in Fort Kochi (2), resort in Munnar (2), deluxe houseboat (1)",
    cancellationPolicy: policies.standard, minTravellers: 2, maxTravellers: 10, seatsTotal: 26,
    featured: true, image: IMG("dest-kerala"), gallery: [IMG("dest-kerala"), IMG("gallery-coast")],
    itinerary: itinerary([
      { title: "Arrive Kochi — heritage evening", description: "Transfer to Fort Kochi, evening Kathakali performance and dinner by the harbour.", meals: "Dinner", stay: "Fort Kochi heritage hotel" },
      { title: "Fort Kochi walk & spice lanes", description: "Guided walk: Chinese nets, Mattancherry palace, Jewish quarter and a spice warehouse tasting.", meals: "Breakfast", stay: "Fort Kochi heritage hotel" },
      { title: "Drive to Munnar", description: "Four-hour ghat drive to Munnar via Cheeyappara falls, afternoon at the resort.", meals: "Breakfast", stay: "Munnar resort" },
      { title: "Tea country", description: "Mattupetty dam, Top Station viewpoint and a guided walk through a working tea factory.", meals: "Breakfast", stay: "Munnar resort" },
      { title: "Alleppey houseboat", description: "Descend to Alleppey and board a private kettuvallam — lunch, tea, sunset and dinner served on board as the canals slide past.", meals: "Breakfast, Lunch, Dinner", stay: "Houseboat" },
      { title: "Coir villages & departure", description: "Morning disembark for a coir-village canoe, then transfer to Kochi airport.", meals: "Breakfast" },
    ]),
    dateOffsets: [11, 25, 39, 67],
  },
  {
    name: "Alleppey Houseboat Honeymoon", slug: "alleppey-houseboat-honeymoon",
    destSlug: "kerala", categorySlug: "honeymoon-escapes",
    shortDescription: "Four days of private canals, candlelit decks and slow tropical mornings.",
    description: "A honeymoon built around stillness: two nights in a beach resort near Marari, one full night on a private houseboat with decorated deck and candlelight dinner, and an Ayurvedic couples' ritual on the final morning.",
    pricePerPerson: 24999, originalPrice: 28999, childPrice: null as unknown as number,
    durationDays: 4, durationNights: 3, difficulty: "EASY", travelStyle: "HONEYMOON",
    includes: ["3 nights (resort + private houseboat)", "Daily breakfast", "Candlelight dinner on board", "Couples' Ayurvedic massage (60 min)", "All transfers", "Honeymoon cake"],
    excludes: ["Flights", "Lunches ashore", "Optional backwater canoe", "Alcohol"],
    accommodation: "Beach resort at Marari (2 nights) + private deluxe houseboat (1 night)",
    cancellationPolicy: policies.flexible, minTravellers: 2, maxTravellers: 4, seatsTotal: 12,
    featured: false, image: IMG("dest-kerala"), gallery: [IMG("gallery-coast"), IMG("dest-kerala")],
    itinerary: itinerary([
      { title: "Arrive Marari", description: "Private transfer to the beach resort, evening on Marari's empty sand.", meals: "Breakfast" },
      { title: "Backwater village day", description: "Slow canoe through the Kuttanad canals, toddy-tapper lunch, sunset back at the resort.", meals: "Breakfast, Lunch" },
      { title: "Private houseboat", description: "Board your decorated kettuvallam at noon; candlelight dinner under the canopy as the boat anchors for the night.", meals: "Breakfast, Lunch, Dinner" },
      { title: "Ayurveda & departure", description: "Morning couples' massage, breakfast, transfer to Kochi airport.", meals: "Breakfast" },
    ]),
    dateOffsets: [15, 29, 43, 57],
  },
  {
    name: "Jaipur Pink City Heritage Circuit", slug: "jaipur-pink-city-heritage",
    destSlug: "jaipur", categorySlug: "heritage-culture",
    shortDescription: "Four days of forts, bazaars and rooftop dinners inside the walled city.",
    description: "A curated heritage loop: Amber Fort before the crowds, Jantar Mantar's geometry, a block-printing workshop with local artisans, a rooftop dinner beneath Hawa Mahal's windows and a half-day to the abandoned fort of Nahargarh.",
    pricePerPerson: 16999, originalPrice: 19999, childPrice: 8499,
    durationDays: 4, durationNights: 3, difficulty: "EASY", travelStyle: "FAMILY",
    includes: ["3 nights heritage haveli", "Daily breakfast", "Amber Fort entry & guide", "Block-print workshop", "All transfers", "Rooftop farewell dinner"],
    excludes: ["Flights/trains", "Lunches & dinners (except farewell)", "Elephant/jeep at Amber (optional)", "Shopping"],
    accommodation: "Restored haveli hotel inside the Pink City (3 nights)",
    cancellationPolicy: policies.standard, minTravellers: 2, maxTravellers: 12, seatsTotal: 24,
    featured: true, image: IMG("dest-jaipur"), gallery: [IMG("dest-jaipur"), IMG("pkg-heritage")],
    itinerary: itinerary([
      { title: "Arrive & old-city orientation", description: "Check into the haveli, guided orientation walk through Johari Bazaar, evening on the rooftop.", meals: "Breakfast" },
      { title: "Amber & the astronomical city", description: "Sunrise entry to Amber Fort, Jal Mahal photo stop, afternoon Jantar Mantar and City Palace.", meals: "Breakfast" },
      { title: "Craft & Hawa Mahal", description: "Morning block-printing workshop with a artisan family, Hawa Mahal façade and Sanganeri market.", meals: "Breakfast" },
      { title: "Nahargarh sunset & departure", description: "Free morning, optional Nahargarh half-day, farewell rooftop dinner before departure.", meals: "Breakfast, Dinner" },
    ]),
    dateOffsets: [9, 23, 37, 51],
  },
  {
    name: "Rishikesh Ganga Rafting & Yoga", slug: "rishikesh-rafting-yoga",
    destSlug: "rishikesh", categorySlug: "adventure-trekking",
    shortDescription: "Four days of Grade II rapids, cliff jumps and sunrise yoga on the Ganga.",
    description: "The Rishikesh double bill: two days of white water (16 km Shivpuri run, cliff jump and beach camp night), then two days of ashram mornings, the Beatles ashram and the evening aarti at Parmarth.",
    pricePerPerson: 14999, originalPrice: 17499, childPrice: null as unknown as number,
    durationDays: 4, durationNights: 3, difficulty: "MODERATE", travelStyle: "SOLO",
    includes: ["3 nights (camp + hostel/hotel)", "Daily breakfast & camp dinner", "16 km rafting session", "All gear & safety briefing", "Yoga sessions", "Ganga aarti seats"],
    excludes: ["Delhi transfers", "Lunches", "Bungee jump (optional)", "Personal expenses"],
    accommodation: "Beach camp at Shivpuri (1 night) + riverside hostel in Tapovan (2 nights)",
    cancellationPolicy: policies.flexible, minTravellers: 2, maxTravellers: 14, seatsTotal: 22,
    featured: false, image: IMG("dest-rishikesh"), gallery: [IMG("dest-rishikesh"), IMG("pkg-trek")],
    itinerary: itinerary([
      { title: "Arrive & riverside evening", description: "Transfer to Tapovan, orientation, sunset Ganga aarti at Parmarth Niketan.", meals: "Dinner", stay: "Riverside hostel" },
      { title: "Rafting day & beach camp", description: "Drive to Shivpuri, 16 km Grade II–III rafting with cliff jump, night at a beach camp with bonfire.", meals: "Breakfast, Dinner", stay: "Shivpuri beach camp" },
      { title: "Yoga morning & Beatles ashram", description: "Sunrise yoga class, late breakfast, afternoon at the Beatles ashram's meditation cells.", meals: "Breakfast", stay: "Riverside hostel" },
      { title: "Neer Garh & departure", description: "Early hike to Neer Garh waterfall, café breakfast, departure by noon.", meals: "Breakfast" },
    ]),
    dateOffsets: [8, 15, 29, 43],
  },
  {
    name: "Bali Rice Terraces & Reef Escape", slug: "bali-rice-terraces-reef",
    destSlug: "bali", categorySlug: "honeymoon-escapes",
    shortDescription: "Six days between Ubud's jungle and the reef breaks of the south.",
    description: "Split-stay Bali: three nights in a private pool villa above Ubud's rice terraces, three nights beachside in Seminyak. Includes Uluwatu's Kecak sunset, a Nusa Penida snorkel day and a cooking class in a Balinese family compound.",
    pricePerPerson: 54999, originalPrice: 62999, childPrice: 27499,
    durationDays: 6, durationNights: 5, difficulty: "EASY", travelStyle: "HONEYMOON",
    includes: ["5 nights (villa + beach hotel)", "Daily breakfast", "Private airport transfers", "Nusa Penida snorkel day", "Uluwatu Kecak tickets", "Balinese cooking class"],
    excludes: ["International flights", "Visa on arrival", "Lunches & dinners", "Diving courses"],
    accommodation: "Private pool villa in Ubud (3 nights) + boutique beach hotel in Seminyak (2 nights)",
    cancellationPolicy: policies.standard, minTravellers: 2, maxTravellers: 6, seatsTotal: 16,
    featured: true, image: IMG("dest-bali"), gallery: [IMG("dest-bali"), IMG("gallery-coast")],
    itinerary: itinerary([
      { title: "Arrive & Ubud villa", description: "Private transfer to Ubud, villa check-in, welcome flower bath, evening at leisure.", meals: "Breakfast" },
      { title: "Tegallalang & temple day", description: "Sunrise at Tegallalang rice terraces, Tirta Empul purification temple, afternoon free by the pool.", meals: "Breakfast" },
      { title: "Cooking class & market", description: "Morning market tour with a Balinese family, then cook and eat your own nasi campur.", meals: "Breakfast, Lunch" },
      { title: "Nusa Penida snorkel", description: "Fast boat to Nusa Penida — Manta Point and Crystal Bay snorkelling, back by sunset.", meals: "Breakfast" },
      { title: "Uluwatu & Seminyak move", description: "Transfer south, afternoon beach club, sunset Kecak fire dance at Uluwatu temple.", meals: "Breakfast" },
      { title: "Free morning & departure", description: "Last swim and spa time, transfer to Ngurah Rai airport.", meals: "Breakfast" },
    ]),
    dateOffsets: [13, 27, 41, 63],
  },
  {
    name: "Swiss Alps Lake & Rail Classic", slug: "swiss-alps-lake-rail-classic",
    destSlug: "switzerland", categorySlug: "family-holidays",
    shortDescription: "Seven days of glacier lakes, cogwheel trains and the Jungfrau massif.",
    description: "The grand tour in miniature: Lucerne's lake and lions, a lake cruiser to Brienz, two full days in the Jungfrau region (Jungfraujoch and Grindelwald First), and the Glacier Express panorama ride — all by rail with a Swiss Travel Pass.",
    pricePerPerson: 124999, originalPrice: 139999, childPrice: 93749,
    durationDays: 7, durationNights: 6, difficulty: "EASY", travelStyle: "FAMILY",
    includes: ["6 nights 3–4★ hotels", "Daily breakfast", "Swiss Travel Pass (6 days)", "Jungfraujoch excursion", "Glacier Express reserved seats", "Airport rail transfers"],
    excludes: ["International flights", "Lunches & dinners", "Travel insurance", "City taxes (pay locally)"],
    accommodation: "Hotels in Lucerne (2), Interlaken (3) and Zurich (1)",
    cancellationPolicy: policies.strict, minTravellers: 2, maxTravellers: 8, seatsTotal: 20,
    featured: true, image: IMG("dest-switzerland"), gallery: [IMG("dest-switzerland"), IMG("gallery-mountain")],
    itinerary: itinerary([
      { title: "Arrive Zurich → Lucerne", description: "Rail transfer to Lucerne, evening walk across the Chapel Bridge.", meals: "Breakfast" },
      { title: "Lucerne & Rigi", description: "Lion Monument, cogwheel ride to Rigi Kulm for lake-and-alp panoramas.", meals: "Breakfast" },
      { title: "Lake Brienz & Interlaken", description: "Panoramic train to Interlaken via the goldenpass line; lake cruise to Brienz.", meals: "Breakfast" },
      { title: "Jungfraujoch — Top of Europe", description: "Train via Kleine Scheidegg to the 3,454 m Sphinx observatory, ice palace and snow plateau.", meals: "Breakfast" },
      { title: "Grindelwald First", description: "Cable car to First, cliff walk and the glacial walk; afternoon free in Interlaken.", meals: "Breakfast" },
      { title: "Glacier Express day", description: "Reserved panorama seats through 91 tunnels and 291 bridges to Zermatt country, return by evening.", meals: "Breakfast" },
      { title: "Zurich & departure", description: "Morning in Zurich's old town and Bahnhofstrasse, transfer to the airport.", meals: "Breakfast" },
    ]),
    dateOffsets: [18, 32, 46, 68],
  },
  {
    name: "Japan Sakura & Temple Trail", slug: "japan-sakura-temple-trail",
    destSlug: "japan", categorySlug: "heritage-culture",
    shortDescription: "Eight days from Tokyo's crossings to Kyoto's torii gates, by bullet train.",
    description: "The first-timer's Japan, done properly: Tokyo's ordered chaos and Shibuya night, an Hakone hot-spring stop under Fuji, then Kyoto and Nara — Fushimi Inari at dawn, Arashiyama's bamboo and a tea ceremony in Gion. Rail pass and pocket Wi-Fi included.",
    pricePerPerson: 149999, originalPrice: 169999, childPrice: 112499,
    durationDays: 8, durationNights: 7, difficulty: "EASY", travelStyle: "COUPLE",
    includes: ["7 nights hotel", "Daily breakfast", "7-day Japan Rail Pass", "Nara day trip", "Tea ceremony experience", "Pocket Wi-Fi & airport transfers"],
    excludes: ["International flights", "Visa (if applicable)", "Lunches & dinners", "Metro top-ups outside pass"],
    accommodation: "3–4★ hotels in Tokyo (3), Hakone ryokan (1), Kyoto (3)",
    cancellationPolicy: policies.strict, minTravellers: 2, maxTravellers: 8, seatsTotal: 18,
    featured: true, image: IMG("dest-japan"), gallery: [IMG("dest-japan"), IMG("gallery-mountain")],
    itinerary: itinerary([
      { title: "Arrive Tokyo", description: "Airport Express to the hotel, evening in Shinjuku's neon canyon.", meals: "Breakfast" },
      { title: "Tokyo old & new", description: "Meiji Shrine, Harajuku, Asakusa's Senso-ji and a Skytree night view.", meals: "Breakfast" },
      { title: "Hakone & Fuji views", description: "Romancecar to Hakone, ropeway over the volcanic valley, onsen ryokan night.", meals: "Breakfast, Dinner" },
      { title: "Bullet train to Kyoto", description: "Shinkansen west, afternoon at Fushimi Inari's thousand torii gates.", meals: "Breakfast" },
      { title: "Arashiyama & Gion", description: "Bamboo grove, monkey park, evening tea ceremony in Gion's lanes.", meals: "Breakfast, Tea" },
      { title: "Nara day trip", description: "45 minutes to Todai-ji's great Buddha and the bowing deer of Nara Park.", meals: "Breakfast" },
      { title: "Kyoto temples & markets", description: "Kinkaku-ji's gold pavilion, Nishiki market tasting walk, farewell kaiseki dinner.", meals: "Breakfast, Dinner" },
      { title: "Departure", description: "Haruka express to Kansai airport.", meals: "Breakfast" },
    ]),
    dateOffsets: [35, 49, 63, 91], // sakura season leaning dates
  },
  {
    name: "Thailand Islands & Street Food Trail", slug: "thailand-islands-food-trail",
    destSlug: "thailand", categorySlug: "beach-leisure",
    shortDescription: "Five days of limestone bays, night markets and a Bangkok temple finale.",
    description: "Bangkok's temples and train markets first, then a short hop to the Andaman side — Phang Nga Bay by long-tail, Phi Phi's coves and three unhurried beach days. Street-food crawl and cooking class included.",
    pricePerPerson: 42999, originalPrice: 48999, childPrice: 21499,
    durationDays: 5, durationNights: 4, difficulty: "EASY", travelStyle: "FRIENDS",
    includes: ["4 nights hotel", "Daily breakfast", "Bangkok–Phuket flight", "Phi Phi day cruise", "Street-food crawl", "Cooking class"],
    excludes: ["International flights", "Visa (if applicable)", "Lunches & dinners (except listed)", "Diving & water sports"],
    accommodation: "Boutique hotel in Bangkok (1 night) + beachfront hotel in Phuket (3 nights)",
    cancellationPolicy: policies.standard, minTravellers: 2, maxTravellers: 12, seatsTotal: 26,
    featured: false, image: IMG("dest-thailand"), gallery: [IMG("dest-thailand"), IMG("gallery-coast")],
    itinerary: itinerary([
      { title: "Arrive Bangkok", description: "Check in, evening street-food crawl through Yaowarat (Chinatown).", meals: "Dinner" },
      { title: "Temples & flight south", description: "Grand Palace and Wat Pho at opening, afternoon flight to Phuket.", meals: "Breakfast" },
      { title: "Phang Nga Bay", description: "Long-tail through the karsts to Hong Island's lagoon, seafood lunch on floating village.", meals: "Breakfast, Lunch" },
      { title: "Phi Phi cruise", description: "Speedboat to Maya Bay, Pileh lagoon snorkelling, Monkey Beach, sunset return.", meals: "Breakfast" },
      { title: "Cooking class & departure", description: "Morning market-to-wok Thai cooking class, afternoon free, evening flight home.", meals: "Breakfast, Lunch" },
    ]),
    dateOffsets: [17, 31, 45, 59],
  },
];

/* ------------------------------------------------------------------ */
/* users, reviews, coupons                                             */
/* ------------------------------------------------------------------ */

async function main() {
  console.log("→ wiping existing demo data…");
  await prisma.$transaction([
    prisma.review.deleteMany(),
    prisma.wishlist.deleteMany(),
    prisma.payment.deleteMany(),
    prisma.traveller.deleteMany(),
    prisma.booking.deleteMany(),
    prisma.coupon.deleteMany(),
    prisma.newsletterSubscriber.deleteMany(),
    prisma.itineraryDay.deleteMany(),
    prisma.travelDate.deleteMany(),
    prisma.packageImage.deleteMany(),
    prisma.tourPackage.deleteMany(),
    prisma.destinationImage.deleteMany(),
    prisma.destination.deleteMany(),
    prisma.category.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  /* ---------------- categories ---------------- */
  console.log("→ categories");
  const categoryMap = new Map<string, string>();
  for (const c of categories) {
    const row = await prisma.category.create({ data: c });
    categoryMap.set(c.slug, row.id);
  }

  /* ---------------- destinations ---------------- */
  console.log("→ destinations");
  const destMap = new Map<string, string>();
  for (const d of destinations) {
    const { gallery, image, lat, lng, ...rest } = d;
    const row = await prisma.destination.create({
      data: {
        ...rest,
        latitude: lat,
        longitude: lng,
        attractions: d.attractions,
        travelInfo: d.travelInfo,
        images: {
          create: [
            { url: image, alt: `${d.name} — ${d.tagline}`, sortOrder: 0 },
            ...gallery
              .filter((g) => g !== image)
              .map((g, i) => ({ url: g, alt: `${d.name} travel photograph`, sortOrder: i + 1 })),
          ],
        },
      },
    });
    destMap.set(d.slug, row.id);
  }

  /* ---------------- packages ---------------- */
  console.log("→ packages + itineraries + travel dates");
  const pkgMap = new Map<string, string>();
  for (const p of packages) {
    const destId = destMap.get(p.destSlug);
    const catId = categoryMap.get(p.categorySlug);
    if (!destId || !catId) throw new Error(`Missing ref for ${p.slug}`);
    const { gallery, image, itinerary: itin, dateOffsets, childPrice, destSlug: _ds, categorySlug: _cs, ...rest } = p;
    const row = await prisma.tourPackage.create({
      data: {
        ...rest,
        childPrice: childPrice ?? null,
        destinationId: destId,
        categoryId: catId,
        images: {
          create: [
            { url: image, alt: p.name, sortOrder: 0 },
            ...gallery
              .filter((g) => g !== image)
              .map((g, i) => ({ url: g, alt: `${p.name} — view ${i + 2}`, sortOrder: i + 1 })),
          ],
        },
        itinerary: {
          create: itin.map((d, i) => ({
            dayNumber: i + 1,
            title: d.title,
            description: d.description,
            meals: d.meals ?? "Breakfast",
            stay: d.stay ?? "Hotel",
          })),
        },
        dates: {
          create: dateOffsets.map((offset, i) => ({
            date: daysFromNow(offset),
            seatsTotal: p.seatsTotal,
            seatsBooked: i === 0 ? Math.floor(p.seatsTotal * 0.35) : i === 1 ? Math.floor(p.seatsTotal * 0.2) : 0,
          })),
        },
      },
    });
    pkgMap.set(p.slug, row.id);
  }

  /* ---------------- users ---------------- */
  console.log("→ users");
  const adminPw = await bcrypt.hash(requireEnv("SEED_ADMIN_PASSWORD"), 12);
  const custPw = await bcrypt.hash(requireEnv("SEED_CUSTOMER_PASSWORD"), 12);

  await prisma.user.create({
    data: {
      name: "Meera Kapoor",
      email: "admin@voyara.travel",
      passwordHash: adminPw,
      role: "ADMIN",
      phone: "9876543210",
    },
  });
  const demo = await prisma.user.create({
    data: {
      name: "Arjun Malhotra",
      email: "arjun@example.com",
      passwordHash: custPw,
      role: "CUSTOMER",
      phone: "9812345678",
    },
  });
  const demo2 = await prisma.user.create({
    data: {
      name: "Priya Nair",
      email: "priya@example.com",
      passwordHash: custPw,
      role: "CUSTOMER",
      phone: "9822345678",
    },
  });

  /* ---------------- coupons ---------------- */
  console.log("→ coupons");
  const validUntil = daysFromNow(120);
  await prisma.coupon.createMany({
    data: [
      { code: "WELCOME10", description: "10% off your first booking (max ₹2,000)", type: "PERCENT", value: 10, minOrderAmount: 10000, maxDiscount: 2000, validUntil, active: true },
      { code: "GETAWAY15", description: "15% off trips above ₹25,000 (max ₹4,000)", type: "PERCENT", value: 15, minOrderAmount: 25000, maxDiscount: 4000, validUntil, active: true },
      { code: "FLAT2000", description: "Flat ₹2,000 off orders above ₹30,000", type: "FLAT", value: 2000, minOrderAmount: 30000, maxDiscount: 2000, validUntil, active: true },
      { code: "MONSOON25", description: "Expired monsoon promo (kept for demo)", type: "PERCENT", value: 25, minOrderAmount: 8000, maxDiscount: 3000, validUntil: daysFromNow(-10), active: true },
      { code: "FAMILY5", description: "5% off family holidays (max ₹1,500)", type: "PERCENT", value: 5, minOrderAmount: 15000, maxDiscount: 1500, validUntil, active: false },
    ],
  });

  /* ---------------- reviews (all flagged as sample) ---------------- */
  console.log("→ sample reviews");
  const sampleReviews: Array<{
    email: string; pkg?: string; dest?: string; rating: number; title: string; comment: string;
  }> = [
    { email: "arjun@example.com", pkg: "kerala-backwaters-spice-trails", rating: 5, title: "Flawless from start to finish", comment: "The houseboat night was the highlight — dinner as the canals slipped past, and the Munnar tea walk was genuinely special. Everything ran to time without feeling rushed." },
    { email: "arjun@example.com", dest: "kashmir", rating: 5, title: "Dal Lake at dawn", comment: "Woke up to mist over the shikaras. Gulmarg's gondola was worth every rupee. Sample itinerary suggestions from Voyara were spot on." },
    { email: "priya@example.com", pkg: "japan-sakura-temple-trail", rating: 5, title: "Sakura season done right", comment: "Fushimi Inari at dawn before the crowds, tea ceremony in Gion, and the rail pass made every transfer effortless. The pocket Wi-Fi saved us daily." },
    { email: "priya@example.com", pkg: "swiss-alps-lake-rail-classic", rating: 4, title: "Postcard Switzerland", comment: "Jungfraujoch was breathtaking and the Glacier Express seats were perfectly arranged. Hotel in Interlaken was great; Zurich night felt a little short." },
    { email: "arjun@example.com", pkg: "manali-snowline-trek", rating: 4, title: "Great first Himalayan trek", comment: "Our leader kept the pace honest and the Solang snow-line views were unreal. Cottage camp was cosier than expected for the price." },
    { email: "priya@example.com", dest: "goa", rating: 4, title: "More than beaches", comment: "Loved the Fontainhas walk and the sunset cruise. Goa in the shoulder season means empty beaches — go in October." },
    { email: "arjun@example.com", dest: "ladakh", rating: 5, title: "Pangong is unreal", comment: "The colour of that lake at sunrise does not look real. Acclimatisation day made all the difference — no headache at Khardung La." },
    { email: "priya@example.com", pkg: "alleppey-houseboat-honeymoon", rating: 5, title: "Perfect slow honeymoon", comment: "Marari's empty beach plus a private houseboat — exactly the quiet we wanted. The Ayurvedic massage on the last morning was a lovely touch." },
    { email: "arjun@example.com", pkg: "rishikesh-rafting-yoga", rating: 4, title: "Rapids then stillness", comment: "The 16 km rafting run had proper rapids, and the sunrise yoga the next morning balanced it out. Beach camp bonfire was a great vibe." },
    { email: "priya@example.com", dest: "jaipur", rating: 5, title: "Amber at sunrise", comment: "Reached Amber Fort at opening and had the courtyards almost to ourselves. The block-print workshop was a genuine highlight, not a tourist trap." },
    { email: "arjun@example.com", dest: "bali", rating: 5, title: "Ubud to Seminyak", comment: "Split-stay worked perfectly — jungle villa first, beach hotel second. The cooking class with a Balinese family was the best meal of the trip." },
    { email: "priya@example.com", dest: "thailand", rating: 4, title: "Phi Phi in a day", comment: "Maya Bay is crowded but Pileh lagoon made up for it. The street-food crawl in Bangkok on night one set the tone for the whole trip." },
  ];

  for (const r of sampleReviews) {
    const user = await prisma.user.findUnique({ where: { email: r.email } });
    if (!user) continue;
    await prisma.review.create({
      data: {
        userId: user.id,
        packageId: r.pkg ? pkgMap.get(r.pkg) ?? undefined : undefined,
        destId: r.dest ? destMap.get(r.dest) ?? undefined : undefined,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        status: "APPROVED",
        isSample: true,
      },
    });
  }

  /* ---------------- demo bookings ---------------- */
  console.log("→ demo bookings");
  // One confirmed, paid (demo) booking for the demo user.
  const keralaPkgId = pkgMap.get("kerala-backwaters-spice-trails")!;
  const keralaDate = await prisma.travelDate.findFirst({
    where: { packageId: keralaPkgId, date: { gt: new Date() } },
    orderBy: { date: "asc" },
  });
  if (keralaDate) {
    const base = 29499 * 2;
    const tax = Math.round(base * 0.12);
    const booking = await prisma.booking.create({
      data: {
        reference: "VOY-DEMO-0001",
        userId: demo.id,
        packageId: keralaPkgId,
        travelDateId: keralaDate.id,
        adults: 2,
        children: 0,
        basePrice: base,
        taxAmount: tax,
        discountAmount: 0,
        totalAmount: base + tax,
        status: "CONFIRMED",
        paymentStatus: "SUCCESS",
        travellers: {
          create: [
            { type: "ADULT", name: "Arjun Malhotra", age: 31, gender: "Male", email: "arjun@example.com", phone: "9812345678" },
            { type: "ADULT", name: "Sara Malhotra", age: 29, gender: "Female", email: "arjun@example.com", phone: "9812345678" },
          ],
        },
      },
    });
    await prisma.payment.create({
      data: {
        transactionId: "TXN-DEMO-0001",
        bookingId: booking.id,
        userId: demo.id,
        amount: base + tax,
        method: "UPI",
        status: "SUCCESS",
      },
    });
    await prisma.travelDate.update({
      where: { id: keralaDate.id },
      data: { seatsBooked: { increment: 2 } },
    });
  }

  // One cancelled booking (payment refunded-in-demo terms).
  const goaPkgId = pkgMap.get("goa-beach-sunset-escape")!;
  const goaDate = await prisma.travelDate.findFirst({
    where: { packageId: goaPkgId, date: { gt: new Date() } },
    orderBy: { date: "asc" },
  });
  if (goaDate) {
    const base = 15999 * 2;
    const tax = Math.round(base * 0.12);
    const booking = await prisma.booking.create({
      data: {
        reference: "VOY-DEMO-0002",
        userId: demo2.id,
        packageId: goaPkgId,
        travelDateId: goaDate.id,
        adults: 2,
        children: 0,
        basePrice: base,
        taxAmount: tax,
        discountAmount: 0,
        totalAmount: base + tax,
        status: "CANCELLED",
        paymentStatus: "SUCCESS",
        cancellationReason: "Plans changed — cancelled by customer (demo).",
        travellers: {
          create: [
            { type: "ADULT", name: "Priya Nair", age: 28, gender: "Female", email: "priya@example.com", phone: "9822345678" },
            { type: "ADULT", name: "Rahul Nair", age: 30, gender: "Male", email: "priya@example.com", phone: "9822345678" },
          ],
        },
      },
    });
    await prisma.payment.create({
      data: {
        transactionId: "TXN-DEMO-0002",
        bookingId: booking.id,
        userId: demo2.id,
        amount: base + tax,
        method: "CARD",
        status: "SUCCESS",
      },
    });
  }

  /* ---------------- wishlist + newsletter ---------------- */
  console.log("→ wishlist & newsletter");
  await prisma.wishlist.createMany({
    data: [
      { userId: demo.id, destId: destMap.get("kashmir")! },
      { userId: demo.id, packageId: pkgMap.get("japan-sakura-temple-trail")! },
      { userId: demo2.id, destId: destMap.get("bali")! },
    ],
  });
  await prisma.newsletterSubscriber.createMany({
    data: [
      { email: "arjun@example.com" },
      { email: "wanderer1@example.com" },
      { email: "wanderer2@example.com" },
    ],
    skipDuplicates: true,
  });

  /* ---------------- rating rollups ---------------- */
  console.log("→ recomputing ratings");
  for (const destId of destMap.values()) {
    const agg = await prisma.review.aggregate({
      where: { destId, status: "APPROVED" },
      _avg: { rating: true },
      _count: true,
    });
    await prisma.destination.update({
      where: { id: destId },
      data: { rating: Math.round((agg._avg.rating ?? 0) * 10) / 10, reviewCount: agg._count },
    });
  }
  for (const packageId of pkgMap.values()) {
    const agg = await prisma.review.aggregate({
      where: { packageId, status: "APPROVED" },
      _avg: { rating: true },
      _count: true,
    });
    await prisma.tourPackage.update({
      where: { id: packageId },
      data: { rating: Math.round((agg._avg.rating ?? 0) * 10) / 10, reviewCount: agg._count },
    });
  }

  const counts = {
    categories: await prisma.category.count(),
    destinations: await prisma.destination.count(),
    packages: await prisma.tourPackage.count(),
    travelDates: await prisma.travelDate.count(),
    itineraryDays: await prisma.itineraryDay.count(),
    users: await prisma.user.count(),
    reviews: await prisma.review.count(),
    coupons: await prisma.coupon.count(),
    bookings: await prisma.booking.count(),
  };
  console.log("✓ seed complete:", JSON.stringify(counts, null, 2));
  console.log("  admin login → admin@voyara.travel / Admin@123");
  console.log("  customer    → arjun@example.com / Travel@123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
