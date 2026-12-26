// Alles, was die Seite über Objekte, Marker und Werkzeuge weiß.
// Alle Symbole sind gefüllte Flächen in einem 24er-Raster (GLYPH), damit sie wie aus einem Guss wirken.
export const GRUPPEN = [
  ["Kisten", ["truhe", "truhe100", "selten", "schloss", "tresortruhe", "munition"]],
  ["Heilung und Automaten", ["automat", "feuer", "schild", "kuehl", "fisch"]],
  ["Rotation", ["pad", "riss", "geysir", "kanone", "suv", "sport", "tanke"]],
  ["Team", ["reboot", "tresor"]],
];

// f: Farbe der Punkte aus der Ferne, p: Spawn-Chance laut Spieldateien (pr: in Reload), loot: Behälter-ID der Loot-Tabelle
export const EBENEN = {
  truhe: { name: "Truhe", f: "#f0b541", p: .67, pr: 1, loot: "Loot_AthenaTreasure", an: 1, info: "Fester Platz für eine Truhe." },
  truhe100: { name: "Truhe, immer da", f: "#ffd976", p: 1, loot: "Loot_AthenaTreasure", an: 1, info: "Steht in jeder Runde hier." },
  selten: { name: "Seltene Truhe", f: "#5fa8ff", p: 1, loot: "Loot_ApolloTreasure_Rare", an: 1, info: "Steht in jeder Runde hier und enthält besseren Loot." },
  schloss: { name: "Verschlossene Truhe", f: "#c9d1e0", an: 1, info: "Muss erst freigeschaltet werden. Spawn-Chance nicht bekannt." },
  tresortruhe: { name: "Tresor-Truhe", f: "#aab6ca", an: 1, info: "Steht hinter einer Tresor- oder Turmtür." },
  munition: { name: "Munitionskiste", f: "#d99a6c", p: .75, pr: 1, loot: "Loot_AthenaAmmoLarge", info: "Fester Platz für eine Munitionskiste." },
  automat: { name: "Automat", f: "#6fd3a8", an: 1, info: "Fester Automaten-Standort. Ob er in deiner Runde Heilung oder etwas anderes verkauft, legt erst der Server fest." },
  feuer: { name: "Lagerfeuer", f: "#ff9a5c", an: 1, info: "Heilt alle, die in der Nähe stehen." },
  schild: { name: "Schildflasche", f: "#62c6f2", an: 1, info: "Fester Platz für eine Schildflasche." },
  kuehl: { name: "Kühlbox", f: "#7fdccf", loot: "Loot_AthenaIceBox", an: 1, info: "Kühlbox mit Fisch oder Heilung." },
  fisch: { name: "Angelstelle", f: "#ff8f7a", info: "Möglicher Fischschwarm zum Heilen. Spawn-Chance nicht bekannt." },
  pad: { name: "Startrampe", f: "#9db4ff", an: 1, info: "Wirft dich in die Luft, danach kannst du gleiten." },
  riss: { name: "Dauerhafter Riss", f: "#b79bff", an: 1, info: "Bringt dich zurück in die Luft." },
  geysir: { name: "Geysir", f: "#84d8f5", an: 1, info: "Schleudert dich nach oben." },
  kanone: { name: "Kanone", f: "#c2b199", an: 1, info: "Schießt dich durch die Luft." },
  suv: { name: "Geländewagen", f: "#b4c0d2", info: "Möglicher Standort." },
  sport: { name: "Sportwagen", f: "#f27d8c", info: "Möglicher Standort." },
  tanke: { name: "Zapfsäule", f: "#d5cf8a", info: "Tankt und repariert Fahrzeuge." },
  reboot: { name: "Reboot-Van", f: "#6aa5ff", an: 1, info: "Möglicher Standort zum Zurückholen von Mitspielern." },
  tresor: { name: "Tresortür", f: "#d9b8ff", an: 1, info: "Eingang zu einem Tresor." },
};


// Objekte, die man selbst eintragen kann (Name, Bild)
export const EIGENE = {
  truhe: "Truhe", selten: "Seltene Truhe", munition: "Munitionskiste", floor: "Floor Loot", heilautomat: "Heil-Automat", automat: "Automat",
  slurp: "Slurp", schild: "Schildtrank", feuer: "Lagerfeuer", fisch: "Fisch", pad: "Startrampe", reboot: "Reboot-Van", sport: "Fahrzeug",
};

export const GLYPH = {
  // Werkzeuge
  hand: "M6 2.5 20 11 13.6 12.6 17 19.4 14 21 10.600 14.200 6 18.500Z",
  marker: "M5 2.500H7.500V4H19.500L16.500 8.500 19.500 13H7.500V21.500H5Z",
  objekt: "M12 2 21 6.800 12 11.600 3 6.800ZM3 9 11 13.200V22L3 17.700ZM21 9V17.700L13 22V13.200Z",
  stift: "M17 2.500 21.500 7 19.300 9.200 14.800 4.700ZM13.500 6 18 10.500 8 20.500 2.500 21.500 3.500 16Z",
  route: "M5.500 14A3.500 3.500 0 1 1 5.500 21 3.500 3.500 0 0 1 5.500 14ZM18.500 3A3.500 3.500 0 1 1 18.500 10 3.500 3.500 0 0 1 18.500 3ZM8.800 13.300 13.300 8.800 15.200 10.700 10.700 15.200Z",
  pfeil: "M9 3.500H20.500V15H17.500V8.700L5.700 20.500 3.500 18.300 15.300 6.500H9Z",
  kreis: "M12 2.500A9.500 9.500 0 1 0 12 21.500 9.500 9.500 0 0 0 12 2.500ZM12 5.500A6.500 6.500 0 1 1 12 18.500 6.500 6.500 0 0 1 12 5.500Z",
  text: "M4 3.500H20V8H17.500V6.300H13.500V18H15.500V20.500H8.500V18H10.500V6.300H6.500V8H4Z",
  notiz: "M5 3H19A2 2 0 0 1 21 5V15A2 2 0 0 1 19 17H12L7 21.500V17H5A2 2 0 0 1 3 15V5A2 2 0 0 1 5 3ZM6.500 7V9H17.500V7ZM6.500 11V13H14V11Z",
  radierer: "M14.500 3 21.500 10 13.500 18.500H21V21H8L2.500 15.500ZM8 12.300 5.700 14.800 9.300 18.500H10.500L13 16.500Z",
  undo: "M9 3.500V8H14.500A6.300 6.300 0 0 1 14.500 20.500H7V17.500H14.500A3.300 3.300 0 0 0 14.500 11H9V15.500L2.500 9.500Z",
  glocke: "M12 2A6.500 6.500 0 0 1 18.500 8.500V13L20.500 17V18H3.500V17L5.500 13V8.500A6.500 6.500 0 0 1 12 2ZM9 19.500H15A3 3 0 0 1 9 19.500Z",
  kompass: "M12 2A10 10 0 1 0 12 22 10 10 0 0 0 12 2ZM16.800 7.200 14 14 7.200 16.800 10 10ZM12 10.800A1.200 1.200 0 1 0 12 13.200 1.200 1.200 0 0 0 12 10.800Z",
  // Marker
  drop: "M12 2C17.500 2 21.500 5.500 22 10L18.500 9 15.300 10.300 12 9 8.700 10.300 5.500 9 2 10C2.500 5.500 6.500 2 12 2ZM5 11.500 10.500 16.500V21.500H13.500V16.500L19 11.500 12 14.800Z",
  loot: "M8 2.500H16L14.500 6.500C18.500 8.500 21 12.500 21 16 21 20 18 21.500 12 21.500S3 20 3 16C3 12.500 5.500 8.500 9.500 6.500Z",
  fight: "M3 3H6.500L12 8.800 17.500 3H21V6.500L15.200 12 21 17.500V21H17.500L12 15.200 6.500 21H3V17.500L8.800 12 3 6.500Z",
  achtung: "M12 2.500 22 20.500H2ZM10.800 9 11.200 14.800H12.800L13.200 9ZM10.900 16.200V18.400H13.100V16.200Z",
  heil: "M9 3H15V9H21V15H15V21H9V15H3V9H9Z",
  zone: "M12 2 21 7V17L12 22 3 17V7ZM12 5.500 6 8.800V15.200L12 18.500 18 15.200V8.800Z",
  box: "M3 10 12 3 21 10V21H3ZM6.500 12.500V17.500H10.700V12.500ZM13.300 12.500V17.500H17.500V12.500Z",
  treff: "M8 3.500A3.300 3.300 0 1 0 8 10.100 3.300 3.300 0 0 0 8 3.500ZM16.500 5A2.800 2.800 0 1 0 16.500 10.600 2.800 2.800 0 0 0 16.500 5ZM1.500 20V17A5 5 0 0 1 6.500 12H9.500A5 5 0 0 1 14.500 17V20ZM16.500 20V17A7 7 0 0 0 15 12.500H17.500A5 5 0 0 1 22.500 17.500V20Z",
  // Objekte auf der Karte
  truhe: "M7 4H17A4 4 0 0 1 21 8V10.500H14.500V9H9.500V10.500H3V8A4 4 0 0 1 7 4ZM3 12.500H9.500V15H14.500V12.500H21V20H3Z",
  truhe100: "M7 9H17A4 4 0 0 1 21 13V14H14.500V12.800H9.500V14H3V13A4 4 0 0 1 7 9ZM3 15.800H9.500V18H14.500V15.800H21V21.500H3ZM12 1 13.300 3.700 16.300 4.100 14.100 6.100 14.700 8 12 7.400 9.300 8 9.900 6.100 7.700 4.100 10.700 3.700Z",
  selten: "M7 9H17A4 4 0 0 1 21 13V14H14.500V12.800H9.500V14H3V13A4 4 0 0 1 7 9ZM3 15.800H9.500V18H14.500V15.800H21V21.500H3ZM12 .800 15.500 4.200 12 7.600 8.500 4.200Z",
  schloss: "M12 2A5 5 0 0 1 17 7V10H19V21H5V10H7V7A5 5 0 0 1 12 2ZM12 4.800A2.200 2.200 0 0 0 9.800 7V10H14.200V7A2.200 2.200 0 0 0 12 4.800ZM12 13A1.800 1.800 0 0 0 11 16.300V18.500H13V16.300A1.800 1.800 0 0 0 12 13Z",
  tresortruhe: "M3 3H21V19H19V21.500H16V19H8V21.500H5V19H3ZM12 6.500A4.500 4.500 0 1 0 12 15.500 4.500 4.500 0 0 0 12 6.500ZM11 8.500H13V10H14.500V12H13V13.500H11V12H9.500V10H11Z",
  tresor: "M12 2A10 10 0 1 0 12 22 10 10 0 0 0 12 2ZM10.800 5.500H13.200V8.800A3.400 3.400 0 0 1 15.200 10.800H18.500V13.200H15.200A3.400 3.400 0 0 1 13.200 15.200V18.500H10.800V15.200A3.400 3.400 0 0 1 8.800 13.200H5.500V10.800H8.800A3.400 3.400 0 0 1 10.800 8.800Z",
  munition: "M5.500 2.500C7 4 8 6 8 8.500V15H3V8.500C3 6 4 4 5.500 2.500ZM12 2.500C13.500 4 14.500 6 14.500 8.500V15H9.500V8.500C9.500 6 10.500 4 12 2.500ZM18.500 2.500C20 4 21 6 21 8.500V15H16V8.500C16 6 17 4 18.500 2.500ZM3 17H8V21.500H3ZM9.500 17H14.500V21.500H9.500ZM16 17H21V21.500H16Z",
  floor: "M1.500 8H4V6.500H6V8H22.500V11H14.500V13H11.500L10.500 15.500H8.500L7 20H2.500L4.500 13 1.500 12Z",
  automat: "M5 2H19V20H17.500V22H15V20H9V22H6.500V20H5ZM7.500 4.500V12.500H13.500V4.500ZM15.300 5V7H17V5ZM15.300 8.500V10.500H17V8.500ZM7.500 14.800V17.300H16.500V14.800Z",
  heilautomat: "M5 2H19V20H17.500V22H15V20H9V22H6.500V20H5ZM10.500 5V7.500H8V10.500H10.500V13H13.500V10.500H16V7.500H13.500V5ZM7.500 15V17.300H16.500V15Z",
  feuer: "M12.500 1.500C13 5.500 19 8.500 19 14.500A7 7 0 0 1 5 14.500C5 11.500 6.500 9.500 8 8 8.200 9.800 9 10.800 10 11.200 9.500 7.500 10.500 4 12.500 1.500ZM12.300 13C11 14.500 9.700 15.500 9.700 17.200A2.400 2.400 0 0 0 14.500 17.200C14.500 15.500 13 14.500 12.300 13Z",
  schild: "M9 2H15V4.500H14V8L18.500 13.500A5 5 0 0 1 14.700 21.800H9.300A5 5 0 0 1 5.500 13.500L10 8V4.500H9ZM9.200 13 7.500 15.200H16.500L14.800 13Z",
  slurp: "M6 2.500H18L19.500 8V16L18 21.500H6L4.500 16V8ZM12 6.500C10 9.500 8.700 11.300 8.700 13.500A3.300 3.300 0 0 0 15.300 13.500C15.300 11.300 14 9.500 12 6.500Z",
  kuehl: "M10.800 1.500H13.200V5L15.500 3.500 16.800 5.500 13.200 8V9.900L14.900 8.900 15.300 4.500 17.700 4.700 17.500 7.400 20.500 5.700 21.700 7.800 18.700 9.500 21.100 10.700 20 12.800 16 11 14.300 12 16 13 20 11.200 21.100 13.300 18.700 14.500 21.700 16.200 20.500 18.300 17.500 16.600 17.700 19.300 15.300 19.500 14.900 15.100 13.200 14.100V16L16.800 18.500 15.500 20.500 13.200 19V22.500H10.800V19L8.500 20.500 7.200 18.500 10.800 16V14.100L9.100 15.100 8.700 19.500 6.300 19.300 6.500 16.600 3.500 18.300 2.300 16.200 5.300 14.500 2.900 13.300 4 11.200 8 13 9.700 12 8 11 4 12.800 2.900 10.700 5.300 9.500 2.300 7.800 3.500 5.700 6.500 7.400 6.300 4.700 8.700 4.500 9.100 8.900 10.800 9.900V8L7.200 5.500 8.500 3.500 10.800 5Z",
  fisch: "M1.500 6 6.500 9.500C8.500 7 11 5.500 14 5.500 18 5.500 21 8.500 22.500 12 21 15.500 18 18.500 14 18.500 11 18.500 8.500 17 6.500 14.500L1.500 18 3.500 12ZM17 9.200A1.500 1.500 0 1 0 17 12.200 1.500 1.500 0 0 0 17 9.200Z",
  pad: "M12 2 19 8.500V12L12 5.800 5 12V8.500ZM12 8 19 14.500V17.500L12 11.500 5 17.500V14.500ZM3 19H21V21.500H3Z",
  riss: "M14.500 1.500 6 13H11L8.500 22.500 18.500 9.500H13ZM5.500 4 3 8.500 4.500 11 7.500 7ZM18.500 13 16.500 17 18.500 20 21 15Z",
  geysir: "M10.500 8H13.500V17H10.500ZM12 1.500 15.500 6.500H8.500ZM5 8C7.500 8 9 9.500 9 12V17H6.500V12C6.500 11 6 10.500 5 10.500 4 10.500 3.500 11.200 3.500 12.500H1.500C1.500 9.500 3 8 5 8ZM19 8C16.500 8 15 9.500 15 12V17H17.500V12C17.500 11 18 10.500 19 10.500 20 10.500 20.500 11.200 20.500 12.500H22.500C22.500 9.500 21 8 19 8ZM3 19H21V21.500H3Z",
  kanone: "M20 2.500 22.500 6.500 13 13.500A5.500 5.500 0 1 1 6.500 9ZM7.500 12.500A3.500 3.500 0 1 0 7.500 19.500 3.500 3.500 0 0 0 7.500 12.500ZM14.500 17H22V20H13.500Z",
  suv: "M5 4.500H16L19 10H22.500V17H20.500A2.700 2.700 0 0 1 15 17H9A2.700 2.700 0 0 1 3.500 17H1.500V10H3ZM6.500 6.700 5.500 10H10V6.700ZM12 6.700V10H16.500L14.700 6.700Z",
  sport: "M9.500 7H14.500L18.500 11 22.500 12.500V17H20.500A2.700 2.700 0 0 1 15 17H9A2.700 2.700 0 0 1 3.500 17H1.500V12.500L5.500 11ZM10.200 9 8 11H12V9ZM13.500 9V11H16L14 9Z",
  tanke: "M4 3H14V12H15.500A2 2 0 0 1 17.500 14V17.500A1 1 0 0 0 19.500 17.500V10.500L16.500 7.500 18 6 21.500 9.500V17.500A3 3 0 0 1 15.500 17.500V14H14V19H15.500V21.500H2.500V19H4ZM6.500 5.500V10H11.500V5.500Z",
  reboot: "M12 3A9 9 0 0 1 19.500 7L21.500 5V12H14.500L17.300 9.200A6 6 0 1 0 18 12.500H21A9 9 0 1 1 12 3Z",
  // Ränge
  krone: "M2.500 6 7.500 10 12 3.500 16.500 10 21.500 6 19.500 17H4.500ZM4.500 18.500H19.500V21H4.500Z",
  blitz: "M14 1.500 4.500 13.500H11L9.500 22.500 19.500 9.500H13Z",
  stern: "M12 2 15 8.700 22 9.500 16.800 14.300 18.200 21.500 12 17.800 5.800 21.500 7.200 14.300 2 9.500 9 8.700Z",
  pfeife: "M2 7H15L22 4V9L17.500 11.500A6.500 6.500 0 1 1 5 12.500H2ZM11.300 11.500A3 3 0 1 0 11.300 17.500 3 3 0 0 0 11.300 11.500Z",
  spross: "M11 21.500V14C6 14 3 11 3 6 8 6 10.500 8 11.700 11 13 6.500 16.500 4 21.500 4 21.500 9.500 18 12.500 13.300 12.800V21.500Z",
};
for (const k in GLYPH) GLYPH[k] = GLYPH[k].replace(/(\.\d*?)0+(?=\D|$)/g, "$1").replace(/\.(?=\D|$)/g, "");
export const farbeVonObjekt = k => EBENEN[k]?.f || { floor: "#e6cf74", heilautomat: "#6fe0a0", slurp: "#6fd0e6" }[k] || "#c9d1e0";

// Ränge, die ein Owner an Konten vergibt. Die Effekte stehen in style.css unter .rang
export const RAENGE = { owner: ["Owner", "krone", "#f5c451"], pro: ["Pro", "blitz", "#a58bff"], creator: ["Creator", "stern", "#ff7eb6"], coach: ["Coach", "pfeife", "#58c9d6"], newcomer: ["Newcomer", "spross", "#7fd08a"] };

export const MARKER = {
  drop: "Landung", loot: "Looten", fight: "Fight", zone: "Endzone", heil: "Heilen", box: "Hier boxen", treff: "Treffpunkt", achtung: "Achtung",
  1: "Spieler 1", 2: "Spieler 2", 3: "Spieler 3", 4: "Spieler 4",
};
// Behälter, die im Competitive zählen, in dieser Reihenfolge
export const KASTEN = ["Loot_AthenaFloorLoot", "Loot_AthenaTreasure", "Loot_ApolloTreasure_Rare", "Loot_AthenaAmmoLarge", "PKG_RareAmmoBox", "Loot_ApolloAmmoBox_Rare", "Loot_BlastBerry_AthenaSupplyDrop", "Loot_AthenaSupplyDrop", "Loot_AthenaLlama", "LTG_Reboot_Early", "LTG_Reboot_Mid", "LTG_Reboot_Late", "Loot_FoodBox_Produce", "Loot_AthenaIceBox", "Loot_AthenaFlopper_High"];
export const PHASEN = ["Alles", "Drop", "Loot-Route", "Rotation", "Endgame"];
export const FARBEN = [["Gelb", "#ffd23f"], ["Rot", "#ff3b4e"], ["Pink", "#ff4fd0"], ["Hellblau", "#2fd2ff"], ["Grün", "#2ee66b"], ["Orange", "#ff8a1f"], ["Weiß", "#ffffff"], ["Schwarz", "#12151c"]];
export const RAR = {
  Common: ["Gewöhnlich", "#a7b2b8"], Uncommon: ["Ungewöhnlich", "#5fc33b"], Rare: ["Selten", "#3aa5ff"], Epic: ["Episch", "#b45cff"],
  Legendary: ["Legendär", "#ff9a2e"], Mythic: ["Mythisch", "#ffd84a"], Exotic: ["Exotisch", "#5fe8ee"], Transcendent: ["Sonderklasse", "#ff6a6a"],
};
const DE = {
  Metal: "Metall", Stone: "Stein", Wood: "Holz", "Ammo: Shells": "Schrotpatronen", "Ammo: Light Bullets": "Leichte Munition",
  "Ammo: Medium Bullets": "Mittlere Munition", "Ammo: Heavy Bullets": "Schwere Munition", "Ammo: Rockets": "Raketen",
  "Small Shield Potion": "Kleiner Schildtrank", "Shield Potion": "Schildtrank", "Med Kit": "Medikit", "Shield Keg": "Schildfass",
  "Shockwave Grenade": "Schockwellengranate", Apple: "Apfel", "Golden Apple": "Goldener Apfel", Banana: "Banane", Corn: "Mais", Bars: "Goldbarren", "Gold Bars": "Goldbarren",
};
export const deutsch = n => DE[n] || n;
export const behaelterName = (id, n) => ({
  Loot_AthenaFloorLoot: "Floor Loot (Boden)", Loot_AthenaTreasure: "Truhe", Loot_ApolloTreasure_Rare: "Seltene Truhe",
  Loot_AthenaAmmoLarge: "Munitionskiste", Loot_AthenaSupplyDrop: "Vorratslieferung", Loot_FoodBox_Produce: "Obst- und Gemüsekiste",
  Loot_BlastBerry_AthenaSupplyDrop: "Vorratslieferung (Reload)", LTG_Reboot_Early: "Nach dem Reboot, früh", LTG_Reboot_Mid: "Nach dem Reboot, Mitte", LTG_Reboot_Late: "Nach dem Reboot, spät", PKG_RareAmmoBox: "Seltene Munitionskiste", Loot_AthenaLlama: "Lama", Loot_AthenaSCM: "Reboot-Van",
  Loot_ApolloAmmoBox_Rare: "Große Munitionskiste", Loot_AthenaIceBox: "Kühlbox", Loot_ApolloRodBox: "Angelruten-Fass", Loot_AthenaFlopper_Default: "Angeln ohne Schwarm", Loot_AthenaFlopper_High: "Angeln im Schwarm",
})[id] || n.replace("Vending machines — ", "Automat: ").replace("Fishing — ", "Angeln: ").replace("Food boxes — ", "Essenskiste: ").replace("Reboot van", "Reboot-Van");

export function art(name, typ) {
  if (/^(Metal|Stone|Wood)$|^Ammo/.test(name) || /Ammo|Resource/.test(typ)) return "material";
  if (/Shield (Potion|Keg)|Bandage|Med ?Kit|Chug|Slurp|Flopper|Fish|Apple|Pepper|Banana|Corn|Cabbage|Coconut|Mushroom|Meat|Medkit/i.test(name)) return "heilung";
  if (/ (AR|SMG|DMR|Pistol|Shotgun|Rifle|Sniper)$|Hailstorm/.test(name) || (/Weapon(Ranged|Melee)/.test(typ) && /Common|Uncommon|Rare|Epic|Legendary|Mythic/.test(typ))) return "waffe";
  return "sonst";
}
