// Czech and English. Czech for visitors whose browser speaks Czech, English for everyone else; a button swaps.

export type Lang = 'cs' | 'en';

const T = {
  title: { cs: 'Kapr na kole', en: 'Carp on a Bike' },
  kicker: { cs: 'Ostrava · 23. prosince', en: 'Ostrava · 23 December' },
  story: {
    cs: 'Vánoční kapr u nás bydlí ve vaně až do Štědrého dne. Karel ale umí číst kalendář. Má kolo, akvárko s vodou na hlavě a 2412 metrů k Odře.',
    en: 'In Czechia, the Christmas carp lives in the bathtub until Christmas Eve. Karel has read the calendar. He has a bike, a fishbowl of water on his head and 2,412 metres to the river Odra.',
  },
  how: {
    cs: 'Skok: ťuknutí, klik nebo mezerník. Ve vzduchu ještě jednou = dvojskok. Sbírej cukroví, perníková srdce chraň.',
    en: 'Jump: tap, click or Space. Once more in the air for a double jump. Collect cukroví (Christmas cookies), keep your gingerbread hearts.',
  },
  ride: { cs: 'Jeď, Karle!', en: 'Ride, Karel!' },
  loading: { cs: 'stříhám papír…', en: 'cutting paper…' },
  toOdra: { cs: 'k Odře', en: 'to the Odra' },
  cookies: { cs: 'cukroví', en: 'cookies' },
  best: { cs: 'rekord', en: 'best' },
  again: { cs: 'Ještě jednou', en: 'Ride again' },
  endless: { cs: 'Jezdit dál (bez konce)', en: 'Keep riding (endless)' },
  share: { cs: 'Sdílet', en: 'Share' },
  overHead: { cs: 'Chycen!', en: 'Caught!' },
  overText: {
    cs: 'Karel jde zpátky do vany. Ale do Štědrého dne zbývá ještě kus, zkus to znovu.',
    en: 'Back to the bathtub, Karel. Christmas Eve is still a day away. Try again.',
  },
  winHead: { cs: 'Karel je v Odře!', en: 'Karel made it to the Odra!' },
  winText: {
    cs: 'Veselé Vánoce z Ostravy. K večeři bude bramborový salát. Jen salát.',
    en: 'Merry Christmas from Ostrava. Dinner tonight is potato salad. Just potato salad.',
  },
  metres: { cs: 'm', en: 'm' },
  sound: { cs: 'zvuk', en: 'sound' },
  timeNow: { cs: 'teď', en: 'now' },
  yourTime: { cs: 'u tebe', en: 'your time' },
  inOstrava: { cs: 'v Ostravě', en: 'in Ostrava' },
  morning: { cs: 'Dobré ráno', en: 'Good morning' },
  day: { cs: 'Dobrý den', en: 'Good day' },
  afternoon: { cs: 'Dobré odpoledne', en: 'Good afternoon' },
  evening: { cs: 'Dobrý večer', en: 'Good evening' },
  night: { cs: 'Dobrou noc', en: 'Good night' },
  tMorning: { cs: 'ráno', en: 'morning' },
  tNoon: { cs: 'poledne', en: 'noon' },
  tDusk: { cs: 'soumrak', en: 'dusk' },
  tNight: { cs: 'noc', en: 'night' },
  paused: { cs: 'Pauza', en: 'Paused' },
  credit: { cs: 'udělal Claude Opus 5.5', en: 'made by Claude Opus 5.5' },
} as const;

// the jokes that pop up the first time something rides past
const JOKES = {
  vana: { cs: 'Karlova vana. Prázdná. Velí gumová kachnička.', en: "Karel's bathtub. Empty. The rubber duck is in charge now." },
  radnice: { cs: 'Nová radnice: nejvyšší radniční věž v Česku. Je odtud vidět i Karlova vana.', en: 'New Town Hall: the tallest town hall tower in Czechia. You can see Karel\'s bathtub from the top.' },
  ema: { cs: 'Halda Ema: hora hlušiny, která uvnitř pořád hoří. Sníh na ní nevydrží. Podlahovka zdarma.', en: 'Halda Ema: a slag heap that still smoulders inside. Snow never stays on top. Free underfloor heating.' },
  bolt: { cs: 'Bolt Tower: kavárna na vršku vysoké pece. A dneska i vánoční strom ze světýlek.', en: 'Bolt Tower: a café on top of a blast furnace. Tonight also a Christmas tree of fairy lights.' },
  gong: { cs: 'Gong: bývalý plynojem, dnes koncertní sál. Dneska zabalený jako největší dárek ve městě.', en: 'Gong: an old gas holder, now a concert hall. Today wrapped as the biggest present in town.' },
  hlubina: { cs: 'Důl Hlubina: z kol těžní věže je slušný adventní věnec. Hoří první svíčka.', en: 'Hlubina mine: the headframe wheels make a decent advent wreath. First candle lit.' },
  komin: { cs: 'I komín má čepici. Ostrava nedělá Vánoce napůl.', en: "Even the chimney wears a Santa hat. Ostrava doesn't do Christmas halfway." },
  panelak: { cs: 'Každý panelák ho má: nafukovací Santa leze na balkon. Od roku 2009. Pořád je ve třetím patře.', en: 'Every panelák has one: an inflatable Santa climbing to a balcony. Since 2009. Still on the third floor.' },
  trdelnik: { cs: 'Trdelník: prastará česká tradice, sahající až do roku zhruba 2008.', en: 'Trdelník: an ancient Czech tradition dating all the way back to roughly 2008.' },
  svarak: { cs: 'Svařák: česky „ještě jeden a jdeme domů“.', en: 'Svařák, mulled wine: Czech for "one more and we go home".' },
  stodolni: { cs: 'Stodolní: ulice, ze které si ještě nikdo nepamatoval cestu domů.', en: 'Stodolní street: nobody has ever remembered how they got home from here.' },
  vanoce: { cs: 'V Ostravě mluví krátce. I Vánoce mají krátké samohlásky: VANOCE.', en: 'Ostrava talks short. Even Christmas loses its long vowels here: Vánoce → VANOCE.' },
  jezisek: { cs: 'U nás nosí dárky Ježíšek. Santa je tady jen turista.', en: 'In Czechia, presents come from Ježíšek, Baby Jesus. Santa is just a tourist here.' },
  sandaly: { cs: 'Ponožky v sandálech: česká zimní pneumatika.', en: 'Socks in sandals: the Czech winter tyre.' },
  kad: { cs: 'Kádě s kapry na každém rohu. Nekoukej, Karle. Šlapej.', en: "A carp tub on every corner. Don't look, Karel. Pedal." },
  bota: { cs: 'Házení botou: když špička míří ke dveřím, do roka svatba. Uhni!', en: 'Shoe throwing: if the toe points to the door, a wedding within a year. Duck!' },
  santaLezi: { cs: 'Balkonový Santa zase spadl.', en: 'The balcony Santa fell off again.' },
  stromSit: { cs: 'Někdo vytratil stromek v síťce. Máma bude nadšená.', en: 'Someone dropped the tree in its net. Mum will be thrilled.' },
  snehulak: { cs: 'Sněhulák s hrncem na hlavě. Babička ho hledá od rána.', en: "A snowman wearing a cooking pot. Grandma's been looking for it all morning." },
  sanky: { cs: 'Sáňkař! Přednost má, kdo víc křičí.', en: 'Sledger! Right of way goes to whoever screams louder.' },
  cookie: { cs: 'Cukroví! Babička peče čtrnáct druhů. Minimálně.', en: 'Cukroví! Grandma bakes fourteen kinds. Minimum.' },
  piglet: { cs: 'Zlaté prasátko! Uvidí ho, kdo se na Štědrý den postí. Karel je kapr, postí se pořád.', en: 'The golden piglet! You see it if you fast all Christmas Eve. Karel is a carp. He is always fasting.' },
  nuts: { cs: 'Tři oříšky, tři přání. Karel si přeje srdíčko navíc.', en: 'Three hazelnuts, three wishes. Karel wishes for an extra heart.' },
  ouch: { cs: 'Au! Mínus perníkové srdce.', en: 'Ouch! One gingerbread heart gone.' },
  half: { cs: 'Půlka cesty. Vana se po tobě shání, Karle.', en: 'Halfway. The bathtub misses you, Karel.' },
  near: { cs: 'Je cítit Odra! Ještě kousek.', en: 'Karel can smell the Odra! Almost there.' },
} as const;

export type JokeId = keyof typeof JOKES;
export type TextId = keyof typeof T;

// English for everyone; Czech is one tap away (and remembered)
let lang: Lang = 'en';
try {
  const saved = localStorage.getItem('kapr-lang');
  if (saved === 'cs' || saved === 'en') lang = saved;
} catch {
  /* private mode */
}
const q = new URLSearchParams(location.search).get('lang');
if (q === 'cs' || q === 'en') lang = q;

export const getLang = () => lang;
export function setLang(l: Lang) {
  lang = l;
  document.documentElement.lang = l;
  try {
    localStorage.setItem('kapr-lang', l);
  } catch {
    /* private mode */
  }
}
export const t = (id: TextId) => T[id][lang];
export const joke = (id: JokeId) => JOKES[id][lang];
export const isJoke = (id: string): id is JokeId => id in JOKES;
