// Spilin sem fylgja appinu. target = stig sem ljúka spili, rounds = fjöldi umferða,
// sheet = sérstakt stigablað með föstum reglum, sem ekki er hægt að breyta,
// split = umferðafjöldanum er deilt með fjölda leikmanna.
const kind = (id, name, win, limit, notes) => ({ id, name, win, target: null, rounds: null, split: false, ...limit, notes });

export const BUILTIN = [
  kind("five-crowns", "Five Crowns", "low", { rounds: 11 }, "Refsistig fyrir spil sem eru eftir á hendi: tölugildi, gosi 11, drottning 12, kóngur 13, jóker 50, villt spil umferðarinnar 20."),
  kind("gin-rommi", "Gin rommí", "high", { target: 100 }, "Sá sem bankar fær mismuninn á ósamstæðum spilum. Aukastig fyrir gin eru 20 eða 25 eftir útgáfum."),
  kind("hjortu", "Hjörtu", "low", { target: 100 }, "Hvert hjarta er 1 stig og spaðadrottning 13. Sá sem tekur öll 26 stigin fær 0 en hinir 26 hver."),
  kind("kanasta", "Kanasta", "high", { target: 5000 }, "Hrein kanasta 500, blönduð 300, rauður þristur 100, að loka 100. Spil á hendi dragast frá."),
  kind("kani", "Kani", "high", { target: 100 }, "Eitt stig fyrir hvern slag, 50 fyrir Kana (alla 13). Standist sögnin ekki fá andstæðingarnir stigin. Spilað upp í þá tölu sem þið ákveðið, til dæmis 100."),
  kind("manni", "Manni", "high", { target: 10 }, "Þrír leikmenn með 12 spil hver. Eitt stig fyrir hvern slag umfram fjóra. Sumir draga líka frá stig fyrir hvern slag undir fjórum. Í nóló snýst þetta við."),
  kind("rommi", "Rommí", "high", { target: 500 }, "Sá sem lokar fær stig fyrir spilin sem hinir eiga eftir: ás 1, mannspil 10, önnur tölugildi. Tvöfalt ef öll höndin er lögð út í einu. Spilað upp í þá tölu sem þið ákveðið, til dæmis 500."),
  kind("6-nimmt", "6 nimmt!", "low", { target: 66 }, "Stigin eru nautshausarnir á spilunum sem þú tekur."),
  kind("skyjo", "Skyjo", "low", { target: 100 }, "Stigin eru summa spilanna fyrir framan þig. Sá sem lokar fær tvöföld stig ef hann er ekki einn lægstur."),
  kind("uno", "Uno", "high", { target: 500 }, "Sá sem klárar fær stig fyrir spil hinna: tölugildi, aðgerðaspil 20, villt spil 50."),
  kind("wizard", "Wizard", "high", { rounds: 60, split: true }, "Rétt spá: 20 stig og 10 fyrir hvern slag. Röng spá: mínus 10 fyrir hvern slag sem munar."),
  kind("yatzy", "Yatzy", "high", { rounds: 15, sheet: "yatzy" }, "Fimm teningar og allt að þrjú köst í hverri umferð. Hver fyllir einn reit í umferð eða strikar hann út. Nái efri hlutinn 63 stigum bætast 50 við sjálfkrafa."),
  kind("felagsvist", "Félagsvist", "high", { rounds: 24 }, "Eitt stig fyrir hvern slag, en í nóló fyrir hvern slag sem mótherjarnir taka. Röðin er hjarta, spaði, grand, tígull, lauf og nóló, svo endurtekin. Stundum eru aðeins spiluð 18 eða 12 spil."),
  kind("hi-lo", "Hi-lo", "low", { target: 100 }, "Spil með tölum frá −1 upp í 11. Stigin eru summa spilanna sem þú átt eftir þegar umferð lýkur."),
  kind("tiuthusund", "Tíuþúsund", "high", { target: 10000 }, "Sex teningar. Stakur ás 100, stök fimma 50, þrír ásar 1000, þrír eins annars 100 sinnum talan. Þegar einhver nær 10.000 fá hinir eitt kast enn. Komið ykkur saman um lágmark til að komast inn."),
];

/** Spilin sem fylgja, með breytingum notanda, og hans eigin spil. */
export function mergeKinds(own) {
  const byId = new Map(BUILTIN.map(k => [k.id, k]));
  for (const k of own) if (!byId.get(k.id)?.sheet) byId.set(k.id, k);
  return [...byId.values()];
}
