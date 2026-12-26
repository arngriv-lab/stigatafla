# Spil með vistuðum reglum – hönnun

**Tilgangur:** Velja hvaða spil er spilað og láta appið muna hvenær því lýkur og hver vinnur.

- „Nýtt spil“ byrjar á lista yfir spil, síðast spiluðu fremst. „Annað spil“ leyfir reglur í eitt skipti.
- Lok: ákveðin stig, ákveðinn fjöldi umferða (má deila með fjölda leikmanna) eða engin mörk. Appið býður að ljúka, lýkur ekki sjálft.
- Notandi getur bætt við spilum, breytt öllum og eytt sínum eigin. Breyttum spilum sem fylgja má skila í upphaflegt horf.
- Stigatafla sýnir nafn og stöðu („Umferð 4 af 11“). Sigra má sía eftir spili.
- Leikur geymir eigið afrit af reglunum, svo breytingar á spili breyta ekki gömlum leikjum. Eldri leikir án nafns virka áfram.

**Leiðir:** (1) spilasafn í appinu, valin; (2) sækja reglur af netinu jafnóðum, hafnað: engin áreiðanleg skrá og appið þarf að virka án nets.

**Skrár:** `kinds.js` spilin sem fylgja; `logic.js` reglur; `store.js` vistun undir `stigatafla-tegundir`.

**Afrit án nets:** appið er nú afgreitt úr einu heilu afriti hverrar útgáfu, svo skrár úr ólíkum útgáfum blandist ekki. Hækka þarf útgáfunúmerið í `sw.js` við hverja breytingu.

**Heimildir:** pagat.com (Hjörtu, Kanasta, Gin rommí), spilareglur.is (Kani, Manni, Rommí, Félagsvist), wikipedia.org (Yatzy, Tíuþúsund), Schmidt Spiele (Hi-lo), Mattel (Uno), officialgamerules.org (Five Crowns, Wizard), gamerules.com (Skyjo), Amigo (6 nimmt!). Lesið í gegnum leitarniðurstöður.
