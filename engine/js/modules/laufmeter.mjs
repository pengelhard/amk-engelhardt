export function dezimalMeter(wert) {
  const zahl = Number(wert);
  if (!Number.isFinite(zahl)) return "";
  return (Math.round(zahl * 10) / 10).toFixed(1).replace(".", ",");
}

/** Laufmeter unter der Menge. Ohne Feldlänge bleibt die Zeile leer. */
export function meterText(produkt, mengen, vorlagen) {
  const feld = Number(produkt && produkt.feldLaenge);
  if (!feld) return "";
  const texte = vorlagen || {};
  const einfach = texte.einfach || "= {summe} m Gesamtlänge ({menge} × {feld} m)";
  const felderWort = texte.felder || "Felder";
  const arten = Array.isArray(produkt.bestellarten) ? produkt.bestellarten.filter((art) => art && art.id && art.name) : [];
  const positiv = [];
  if (!arten.length) {
    const menge = Math.max(0, Math.round(Number(mengen && mengen.menge) || 0));
    if (!menge) return "";
    positiv.push({ menge, name: "", felder: 1 });
  } else {
    for (const art of arten) {
      const menge = Math.max(0, Math.round(Number(mengen && mengen[art.id]) || 0));
      if (!menge) continue;
      const je = Number(art.felder) > 0 ? Math.round(Number(art.felder)) : 1;
      positiv.push({ menge, name: art.name, felder: je });
    }
  }
  if (!positiv.length) return "";
  const felderSumme = positiv.reduce((summe, teil) => summe + teil.menge * teil.felder, 0);
  const summe = dezimalMeter(felderSumme * feld);
  const nurEinfach = positiv.length === 1 && positiv[0].felder === 1;
  if (nurEinfach && Math.abs(feld - 3.5) < 0.05 && positiv[0].menge >= 30) {
    return staenderText(positiv[0].menge);
  }
  if (nurEinfach) {
    return einfach
      .replace("{summe}", summe)
      .replace("{menge}", String(positiv[0].menge))
      .replace("{feld}", dezimalMeter(feld));
  }
  const teile = positiv.map((teil) => {
    const kern = `${teil.menge} × ${teil.name}`;
    return teil.felder > 1 ? `${kern} (${teil.felder} ${felderWort})` : kern;
  });
  return `${teile.join(" + ")} = ${summe} m`;
}

/** Ab 30 Feldern à 3,5 m: Ständer zu je 30 Feldern, Rest als Einzelfelder. */
export function staenderText(felder) {
  const n = Math.max(0, Math.round(Number(felder) || 0));
  if (n < 30) return "";
  const meter = Math.round(n * 3.5 * 10) / 10;
  const summe = Math.abs(meter - Math.round(meter)) < 0.001
    ? String(Math.round(meter))
    : meter.toFixed(1).replace(".", ",");
  const staender = Math.floor(n / 30);
  const rest = n % 30;
  let klammer = `(${staender} Ständer)`;
  if (rest === 1) klammer = `(${staender} Ständer + 1 Feld)`;
  else if (rest > 1) klammer = `(${staender} Ständer + ${rest} Felder)`;
  return `= ${summe} m Gesamtlänge ${klammer}`;
}
