(function () {
  /* Schilderliste. Die Kauf-Kachel kommt über die gemeinsame Typ-Karte.
     Dateien und Lizenz: images/schilder/CREDITS.md */
  var ZEICHEN = [
    { id: "z120", nr: "Z 120", name: "Verengte Fahrbahn", art: "gefahr", bild: "images/schilder/z120.svg" },
    { id: "z121-10", nr: "Z 121-10", name: "Einseitig verengte Fahrbahn, rechts", art: "gefahr", bild: "images/schilder/z121-10.svg" },
    { id: "z121-20", nr: "Z 121-20", name: "Einseitig verengte Fahrbahn, links", art: "gefahr", bild: "images/schilder/z121-20.svg" },
    { id: "z123", nr: "Z 123", name: "Arbeitsstelle", art: "gefahr", bild: "images/schilder/z123.svg" },
    { id: "z101", nr: "Z 101", name: "Gefahrstelle", art: "gefahr", bild: "images/schilder/z101.svg" },
    { id: "z101-10", nr: "Z 101-10", name: "Flugbetrieb – Aufstellung rechts", art: "gefahr", bild: "images/schilder/z101-10.svg" },
    { id: "z101-11", nr: "Z 101-11", name: "Fußgängerüberweg – Aufstellung rechts", art: "gefahr", bild: "images/schilder/z101-11.svg" },
    { id: "z101-12", nr: "Z 101-12", name: "Viehtrieb – Aufstellung rechts", art: "gefahr", bild: "images/schilder/z101-12.svg" },
    { id: "z101-13", nr: "Z 101-13", name: "Reiter – Aufstellung rechts", art: "gefahr", bild: "images/schilder/z101-13.svg" },
    { id: "z101-14", nr: "Z 101-14", name: "Amphibienwanderung – Aufstellung rechts", art: "gefahr", bild: "images/schilder/z101-14.svg" },
    { id: "z101-15", nr: "Z 101-15", name: "Steinschlag – Aufstellung rechts", art: "gefahr", bild: "images/schilder/z101-15.svg" },
    { id: "z101-20", nr: "Z 101-20", name: "Flugbetrieb – Aufstellung links", art: "gefahr", bild: "images/schilder/z101-20.svg" },
    { id: "z101-21", nr: "Z 101-21", name: "Fußgängerüberweg – Aufstellung links", art: "gefahr", bild: "images/schilder/z101-21.svg" },
    { id: "z101-22", nr: "Z 101-22", name: "Viehtrieb – Aufstellung links", art: "gefahr", bild: "images/schilder/z101-22.svg" },
    { id: "z101-23", nr: "Z 101-23", name: "Reiter – Aufstellung links", art: "gefahr", bild: "images/schilder/z101-23.svg" },
    { id: "z101-24", nr: "Z 101-24", name: "Amphibienwanderung – Aufstellung links", art: "gefahr", bild: "images/schilder/z101-24.svg" },
    { id: "z101-25", nr: "Z 101-25", name: "Steinschlag – Aufstellung links", art: "gefahr", bild: "images/schilder/z101-25.svg" },
    { id: "z101-51", nr: "Z 101-51", name: "Schnee- oder Eisglätte", art: "gefahr", bild: "images/schilder/z101-51.svg" },
    { id: "z101-52", nr: "Z 101-52", name: "Splitt, Schotter", art: "gefahr", bild: "images/schilder/z101-52.svg" },
    { id: "z101-53", nr: "Z 101-53", name: "Ufer", art: "gefahr", bild: "images/schilder/z101-53.svg" },
    { id: "z101-54", nr: "Z 101-54", name: "Unzureichendes Lichtraumprofil", art: "gefahr", bild: "images/schilder/z101-54.svg" },
    { id: "z101-55", nr: "Z 101-55", name: "Bewegliche Brücke", art: "gefahr", bild: "images/schilder/z101-55.svg" },
    { id: "z102", nr: "Z 102", name: "Kreuzung oder Einmündung", art: "gefahr", bild: "images/schilder/z102.svg" },
    { id: "z103-10", nr: "Z 103-10", name: "Kurve – links", art: "gefahr", bild: "images/schilder/z103-10.svg" },
    { id: "z103-20", nr: "Z 103-20", name: "Kurve – rechts", art: "gefahr", bild: "images/schilder/z103-20.svg" },
    { id: "z105-10", nr: "Z 105-10", name: "Doppelkurve – zunächst links", art: "gefahr", bild: "images/schilder/z105-10.svg" },
    { id: "z105-20", nr: "Z 105-20", name: "Doppelkurve – zunächst rechts", art: "gefahr", bild: "images/schilder/z105-20.svg" },
    { id: "z108-4", nr: "Z 108-4", name: "Gefälle 4 %", art: "gefahr", bild: "images/schilder/z108-4.svg" },
    { id: "z108-5", nr: "Z 108-5", name: "Gefälle 5 %", art: "gefahr", bild: "images/schilder/z108-5.svg" },
    { id: "z108-6", nr: "Z 108-6", name: "Gefälle 6 %", art: "gefahr", bild: "images/schilder/z108-6.svg" },
    { id: "z108-7", nr: "Z 108-7", name: "Gefälle 7 %", art: "gefahr", bild: "images/schilder/z108-7.svg" },
    { id: "z108-8", nr: "Z 108-8", name: "Gefälle 8 %", art: "gefahr", bild: "images/schilder/z108-8.svg" },
    { id: "z108-9", nr: "Z 108-9", name: "Gefälle 9 %", art: "gefahr", bild: "images/schilder/z108-9.svg" },
    { id: "z108-10", nr: "Z 108-10", name: "Gefälle 10 %", art: "gefahr", bild: "images/schilder/z108-10.svg" },
    { id: "z108-11", nr: "Z 108-11", name: "Gefälle 11 %", art: "gefahr", bild: "images/schilder/z108-11.svg" },
    { id: "z108-12", nr: "Z 108-12", name: "alt=Zeichen 108-12 Gefälle 12 %|Zeichen 108-12 Gefälle 12 %", art: "gefahr", bild: "images/schilder/z108-12.svg" },
    { id: "z108-13", nr: "Z 108-13", name: "Gefälle 13 %", art: "gefahr", bild: "images/schilder/z108-13.svg" },
    { id: "z108-14", nr: "Z 108-14", name: "Gefälle 14 %", art: "gefahr", bild: "images/schilder/z108-14.svg" },
    { id: "z108-15", nr: "Z 108-15", name: "Gefälle 15 %", art: "gefahr", bild: "images/schilder/z108-15.svg" },
    { id: "z108-16", nr: "Z 108-16", name: "Gefälle 16 %", art: "gefahr", bild: "images/schilder/z108-16.svg" },
    { id: "z108-17", nr: "Z 108-17", name: "Gefälle 17 %", art: "gefahr", bild: "images/schilder/z108-17.svg" },
    { id: "z108-18", nr: "Z 108-18", name: "alt=Zeichen 108-18 Gefälle 18 %|Zeichen 108-18 Gefälle 18 %", art: "gefahr", bild: "images/schilder/z108-18.svg" },
    { id: "z108-19", nr: "Z 108-19", name: "Gefälle 19 %", art: "gefahr", bild: "images/schilder/z108-19.svg" },
    { id: "z108-20", nr: "Z 108-20", name: "Gefälle 20 %", art: "gefahr", bild: "images/schilder/z108-20.svg" },
    { id: "z108-21", nr: "Z 108-21", name: "Gefälle 21 %", art: "gefahr", bild: "images/schilder/z108-21.svg" },
    { id: "z108-22", nr: "Z 108-22", name: "Gefälle 22 %", art: "gefahr", bild: "images/schilder/z108-22.svg" },
    { id: "z108-23", nr: "Z 108-23", name: "Gefälle 23 %", art: "gefahr", bild: "images/schilder/z108-23.svg" },
    { id: "z108-24", nr: "Z 108-24", name: "Gefälle 24 %", art: "gefahr", bild: "images/schilder/z108-24.svg" },
    { id: "z108-25", nr: "Z 108-25", name: "Gefälle 25 %", art: "gefahr", bild: "images/schilder/z108-25.svg" },
    { id: "z110-4", nr: "Z 110-4", name: "Steigung 4 %", art: "gefahr", bild: "images/schilder/z110-4.svg" },
    { id: "z110-5", nr: "Z 110-5", name: "alt=Zeichen 110-5Steigung 5 %|Zeichen 110-5 Steigung 5 %", art: "gefahr", bild: "images/schilder/z110-5.svg" },
    { id: "z110-6", nr: "Z 110-6", name: "Steigung 6 %", art: "gefahr", bild: "images/schilder/z110-6.svg" },
    { id: "z110-7", nr: "Z 110-7", name: "Steigung 7 %", art: "gefahr", bild: "images/schilder/z110-7.svg" },
    { id: "z110-8", nr: "Z 110-8", name: "Steigung 8 %", art: "gefahr", bild: "images/schilder/z110-8.svg" },
    { id: "z110-9", nr: "Z 110-9", name: "Steigung 9 %", art: "gefahr", bild: "images/schilder/z110-9.svg" },
    { id: "z110-10", nr: "Z 110-10", name: "Steigung 10 %", art: "gefahr", bild: "images/schilder/z110-10.svg" },
    { id: "z110-11", nr: "Z 110-11", name: "Steigung 11 %", art: "gefahr", bild: "images/schilder/z110-11.svg" },
    { id: "z110-12", nr: "Z 110-12", name: "Steigung 12 %", art: "gefahr", bild: "images/schilder/z110-12.svg" },
    { id: "z110-13", nr: "Z 110-13", name: "Steigung 13 %", art: "gefahr", bild: "images/schilder/z110-13.svg" },
    { id: "z110-14", nr: "Z 110-14", name: "Steigung 14 %", art: "gefahr", bild: "images/schilder/z110-14.svg" },
    { id: "z110-15", nr: "Z 110-15", name: "Steigung 15 %", art: "gefahr", bild: "images/schilder/z110-15.svg" },
    { id: "z110-16", nr: "Z 110-16", name: "Steigung 16 %", art: "gefahr", bild: "images/schilder/z110-16.svg" },
    { id: "z110-17", nr: "Z 110-17", name: "Steigung 17 %", art: "gefahr", bild: "images/schilder/z110-17.svg" },
    { id: "z110-18", nr: "Z 110-18", name: "alt=Zeichen 110-18 Steigung 18 %|Zeichen 110-18 Steigung 18 %", art: "gefahr", bild: "images/schilder/z110-18.svg" },
    { id: "z110-19", nr: "Z 110-19", name: "Steigung 19 %", art: "gefahr", bild: "images/schilder/z110-19.svg" },
    { id: "z110-20", nr: "Z 110-20", name: "Steigung 20 %", art: "gefahr", bild: "images/schilder/z110-20.svg" },
    { id: "z110-21", nr: "Z 110-21", name: "Steigung 21 %", art: "gefahr", bild: "images/schilder/z110-21.svg" },
    { id: "z110-22", nr: "Z 110-22", name: "Steigung 22 %", art: "gefahr", bild: "images/schilder/z110-22.svg" },
    { id: "z110-23", nr: "Z 110-23", name: "Steigung 23 %", art: "gefahr", bild: "images/schilder/z110-23.svg" },
    { id: "z110-24", nr: "Z 110-24", name: "Steigung 24 %", art: "gefahr", bild: "images/schilder/z110-24.svg" },
    { id: "z110-25", nr: "Z 110-25", name: "alt=Zeichen 110-25 Steigung 25 %|Zeichen 110-25 Steigung 25 %", art: "gefahr", bild: "images/schilder/z110-25.svg" },
    { id: "z112", nr: "Z 112", name: "Unebene Fahrbahn", art: "gefahr", bild: "images/schilder/z112.svg" },
    { id: "z114", nr: "Z 114", name: "Schleuder- oder Rutschgefahr", art: "gefahr", bild: "images/schilder/z114.svg" },
    { id: "z117-10", nr: "Z 117-10", name: "Seitenwind von rechts", art: "gefahr", bild: "images/schilder/z117-10.svg" },
    { id: "z117-20", nr: "Z 117-20", name: "Seitenwind von links", art: "gefahr", bild: "images/schilder/z117-20.svg" },
    { id: "z124", nr: "Z 124", name: "Stau", art: "gefahr", bild: "images/schilder/z124.svg" },
    { id: "z125", nr: "Z 125", name: "Gegenverkehr", art: "gefahr", bild: "images/schilder/z125.svg" },
    { id: "z131", nr: "Z 131", name: "Lichtzeichenanlage", art: "gefahr", bild: "images/schilder/z131.svg" },
    { id: "z133-10", nr: "Z 133-10", name: "Fußgänger – Aufstellung rechts", art: "gefahr", bild: "images/schilder/z133-10.svg" },
    { id: "z133-20", nr: "Z 133-20", name: "Fußgänger – Aufstellung links", art: "gefahr", bild: "images/schilder/z133-20.svg" },
    { id: "z136-10", nr: "Z 136-10", name: "Kinder – Aufstellung rechts", art: "gefahr", bild: "images/schilder/z136-10.svg" },
    { id: "z136-20", nr: "Z 136-20", name: "Kinder – Aufstellung links", art: "gefahr", bild: "images/schilder/z136-20.svg" },
    { id: "z138-10", nr: "Z 138-10", name: "Radverkehr – Aufstellung rechts", art: "gefahr", bild: "images/schilder/z138-10.svg" },
    { id: "z138-20", nr: "Z 138-20", name: "Radverkehr – Aufstellung links", art: "gefahr", bild: "images/schilder/z138-20.svg" },
    { id: "z142-10", nr: "Z 142-10", name: "Wildwechsel – Aufstellung rechts", art: "gefahr", bild: "images/schilder/z142-10.svg" },
    { id: "z142-20", nr: "Z 142-20", name: "Wildwechsel – Aufstellung links", art: "gefahr", bild: "images/schilder/z142-20.svg" },
    { id: "z151", nr: "Z 151", name: "Bahnübergang", art: "gefahr", bild: "images/schilder/z151.svg" },
    { id: "z156-10", nr: "Z 156-10", name: "Bahnübergang mit dreistreifiger Bake – Aufstellung rechts", art: "gefahr", bild: "images/schilder/z156-10.svg" },
    { id: "z156-11", nr: "Z 156-11", name: "Bahnübergang mit dreistreifiger Bake, mit Entfernungsangabe – Aufstellung rechts", art: "gefahr", bild: "images/schilder/z156-11.svg" },
    { id: "z156-20", nr: "Z 156-20", name: "Bahnübergang mit dreistreifiger Bake – Aufstellung links", art: "gefahr", bild: "images/schilder/z156-20.svg" },
    { id: "z156-21", nr: "Z 156-21", name: "Bahnübergang mit dreistreifiger Bake, mit Entfernungsangabe – Aufstellung links", art: "gefahr", bild: "images/schilder/z156-21.svg" },
    { id: "z157-10", nr: "Z 157-10", name: "Dreistreifige Bake – Aufstellung rechts", art: "gefahr", bild: "images/schilder/z157-10.svg" },
    { id: "z157-11", nr: "Z 157-11", name: "Dreistreifige Bake mit Entfernungsangabe – Aufstellung rechts", art: "gefahr", bild: "images/schilder/z157-11.svg" },
    { id: "z157-20", nr: "Z 157-20", name: "Dreistreifige Bake – Aufstellung links", art: "gefahr", bild: "images/schilder/z157-20.svg" },
    { id: "z157-21", nr: "Z 157-21", name: "Dreistreifige Bake mit Entfernungsangabe – Aufstellung links", art: "gefahr", bild: "images/schilder/z157-21.svg" },
    { id: "z159-10", nr: "Z 159-10", name: "Zweistreifige Bake – Aufstellung rechts", art: "gefahr", bild: "images/schilder/z159-10.svg" },
    { id: "z159-11", nr: "Z 159-11", name: "Zweistreifige Bake mit Entfernungsangabe – Aufstellung rechts", art: "gefahr", bild: "images/schilder/z159-11.svg" },
    { id: "z159-20", nr: "Z 159-20", name: "Zweistreifige Bake – Aufstellung links", art: "gefahr", bild: "images/schilder/z159-20.svg" },
    { id: "z159-21", nr: "Z 159-21", name: "Zweistreifige Bake mit Entfernungsangabe – Aufstellung links", art: "gefahr", bild: "images/schilder/z159-21.svg" },
    { id: "z162-10", nr: "Z 162-10", name: "Einstreifige Bake – Aufstellung rechts", art: "gefahr", bild: "images/schilder/z162-10.svg" },
    { id: "z162-11", nr: "Z 162-11", name: "Einstreifige Bake mit Entfernungsangabe – Aufstellung rechts", art: "gefahr", bild: "images/schilder/z162-11.svg" },
    { id: "z162-20", nr: "Z 162-20", name: "Einstreifige Bake – Aufstellung links", art: "gefahr", bild: "images/schilder/z162-20.svg" },
    { id: "z162-21", nr: "Z 162-21", name: "Einstreifige Bake mit Entfernungsangabe – Aufstellung links", art: "gefahr", bild: "images/schilder/z162-21.svg" },
    { id: "z208", nr: "Z 208", name: "Dem Gegenverkehr Vorrang gewähren", art: "quadrat", bild: "images/schilder/z208.svg" },
    { id: "z222", nr: "Z 222", name: "Rechts vorbei", art: "gebot", bild: "images/schilder/z222.svg" },
    { id: "z250", nr: "Z 250", name: "Verbot für Fahrzeuge aller Art", art: "verbot", bild: "images/schilder/z250.svg" },
    { id: "z255", nr: "Z 255", name: "Verbot für Krafträder", art: "verbot", bild: "images/schilder/z255.svg" },
    { id: "z259", nr: "Z 259", name: "Verbot für Fußgänger", art: "verbot", bild: "images/schilder/z259.svg" },
    { id: "z267", nr: "Z 267", name: "Verbot der Einfahrt", art: "verbot", bild: "images/schilder/z267.svg" },
    { id: "z274-30", nr: "Z 274-30", name: "Zulässige Höchstgeschwindigkeit 30", art: "verbot", bild: "images/schilder/z274-30.svg" },
    { id: "z274-50", nr: "Z 274-50", name: "Zulässige Höchstgeschwindigkeit 50", art: "verbot", bild: "images/schilder/z274-50.svg" },
    { id: "z274-70", nr: "Z 274-70", name: "Zulässige Höchstgeschwindigkeit 70", art: "verbot", bild: "images/schilder/z274-70.svg" },
    { id: "z276", nr: "Z 276", name: "Überholverbot", art: "verbot", bild: "images/schilder/z276.svg" },
    { id: "z283", nr: "Z 283", name: "Absolutes Haltverbot", art: "halt", bild: "images/schilder/z283.svg" },
    { id: "z286", nr: "Z 286", name: "Eingeschränktes Haltverbot", art: "halt", bild: "images/schilder/z286.svg" },
    { id: "z308", nr: "Z 308", name: "Vorrang vor dem Gegenverkehr", art: "quadrat", bild: "images/schilder/z308.svg" },
    { id: "z201-50", nr: "Z 201-50", name: "Andreaskreuz — stehend: Dem Schienenverkehr Vorrang gewähren!", art: "vorschrift", bild: "images/schilder/z201-50.svg" },
    { id: "z201-51", nr: "Z 201-51", name: "Andreaskreuz — stehend mit Blitzpfeil: Dem Schienenverkehr Vorrang gewähren!", art: "vorschrift", bild: "images/schilder/z201-51.svg" },
    { id: "z201-52", nr: "Z 201-52", name: "Andreaskreuz — liegend: Dem Schienenverkehr Vorrang gewähren!", art: "vorschrift", bild: "images/schilder/z201-52.svg" },
    { id: "z201-53", nr: "Z 201-53", name: "Andreaskreuz — liegend mit Blitzpfeil: Dem Schienenverkehr Vorrang gewähren!", art: "vorschrift", bild: "images/schilder/z201-53.svg" },
    { id: "z205", nr: "Z 205", name: "Vorfahrt gewähren", art: "vorschrift", bild: "images/schilder/z205.svg" },
    { id: "z206", nr: "Z 206", name: "Halt", art: "vorschrift", bild: "images/schilder/z206.svg" },
    { id: "z209", nr: "Z 209", name: "Vorgeschriebene Fahrtrichtung – rechts", art: "vorschrift", bild: "images/schilder/z209.svg" },
    { id: "z209-10", nr: "Z 209-10", name: "Vorgeschriebene Fahrtrichtung – links", art: "vorschrift", bild: "images/schilder/z209-10.svg" },
    { id: "z209-30", nr: "Z 209-30", name: "Vorgeschriebene Fahrtrichtung – geradeaus", art: "vorschrift", bild: "images/schilder/z209-30.svg" },
    { id: "z211", nr: "Z 211", name: "Vorgeschriebene Fahrtrichtung — hier rechts", art: "vorschrift", bild: "images/schilder/z211.svg" },
    { id: "z211-10", nr: "Z 211-10", name: "Vorgeschriebene Fahrtrichtung – hier links", art: "vorschrift", bild: "images/schilder/z211-10.svg" },
    { id: "z214", nr: "Z 214", name: "Vorgeschriebene Fahrtrichtung – geradeaus oder rechts", art: "vorschrift", bild: "images/schilder/z214.svg" },
    { id: "z214-10", nr: "Z 214-10", name: "Vorgeschriebene Fahrtrichtung – geradeaus oder links", art: "vorschrift", bild: "images/schilder/z214-10.svg" },
    { id: "z214-30", nr: "Z 214-30", name: "Vorgeschriebene Fahrtrichtung – rechts oder links", art: "vorschrift", bild: "images/schilder/z214-30.svg" },
    { id: "z215", nr: "Z 215", name: "Kreisverkehr", art: "vorschrift", bild: "images/schilder/z215.svg" },
    { id: "z220-10", nr: "Z 220-10", name: "Einbahnstraße – linksweisend", art: "vorschrift", bild: "images/schilder/z220-10.svg" },
    { id: "z220-20", nr: "Z 220-20", name: "Einbahnstraße – rechtsweisend", art: "vorschrift", bild: "images/schilder/z220-20.svg" },
    { id: "z222-10", nr: "Z 222-10", name: "Vorgeschriebene Vorbeifahrt – links vorbei", art: "vorschrift", bild: "images/schilder/z222-10.svg" },
    { id: "z223-1-50", nr: "Z 223.1-50", name: "Seitenstreifen befahren – 2 Fahrstreifen und Seitenstreifen", art: "vorschrift", bild: "images/schilder/z223-1-50.svg" },
    { id: "z223-1-51", nr: "Z 223.1-51", name: "Seitenstreifen befahrbar – 3 Fahrstreifen und Seitenstreifen", art: "vorschrift", bild: "images/schilder/z223-1-51.svg" },
    { id: "z223-1-52", nr: "Z 223.1-52", name: "Seitenstreifen befahrbar – 4 Fahrstreifen und Seitenstreifen", art: "vorschrift", bild: "images/schilder/z223-1-52.svg" },
    { id: "z223-2-50", nr: "Z 223.2-50", name: "Seitenstreifen nicht mehr befahren – 2 Fahrstreifen und Seitenstreifen", art: "vorschrift", bild: "images/schilder/z223-2-50.svg" },
    { id: "z223-2-51", nr: "Z 223.2-51", name: "Seitenstreifen nicht mehr befahren – 3 Fahrstreifen und Seitenstreifen", art: "vorschrift", bild: "images/schilder/z223-2-51.svg" },
    { id: "z223-2-52", nr: "Z 223.2-52", name: "Seitenstreifen nicht mehr befahren – 4 Fahrstreifen und Seitenstreifen", art: "vorschrift", bild: "images/schilder/z223-2-52.svg" },
    { id: "z223-3-50", nr: "Z 223.3-50", name: "Seitenstreifen räumen – 2 Fahrstreifen und Seitenstreifen;", art: "vorschrift", bild: "images/schilder/z223-3-50.svg" },
    { id: "z223-3-51", nr: "Z 223.3-51", name: "Seitenstreifen räumen – 3 Fahrstreifen und Seitenstreifen", art: "vorschrift", bild: "images/schilder/z223-3-51.svg" },
    { id: "z223-3-52", nr: "Z 223.3-52", name: "Seitenstreifen räumen – 4 Fahrstreifen und Seitenstreifen", art: "vorschrift", bild: "images/schilder/z223-3-52.svg" },
    { id: "z224", nr: "Z 224", name: "Haltestelle;", art: "vorschrift", bild: "images/schilder/z224.svg" },
    { id: "z224-51", nr: "Z 224-51", name: "Schulbushaltestelle (mit Zusatzzeichen 1042-36)", art: "vorschrift", bild: "images/schilder/z224-51.svg" },
    { id: "z229", nr: "Z 229", name: "Taxistand", art: "vorschrift", bild: "images/schilder/z229.svg" },
    { id: "z229-10", nr: "Z 229-10", name: "Taxistand – Anfang – Aufstellung rechts", art: "vorschrift", bild: "images/schilder/z229-10.svg" },
    { id: "z229-11", nr: "Z 229-11", name: "Taxistand – Ende – Aufstellung links", art: "vorschrift", bild: "images/schilder/z229-11.svg" },
    { id: "z229-20", nr: "Z 229-20", name: "Taxistand – Ende – Aufstellung rechts", art: "vorschrift", bild: "images/schilder/z229-20.svg" },
    { id: "z229-21", nr: "Z 229-21", name: "Taxistand – Anfang – Aufstellung links", art: "vorschrift", bild: "images/schilder/z229-21.svg" },
    { id: "z229-30", nr: "Z 229-30", name: "Taxistand – Mitte – Aufstellung rechts", art: "vorschrift", bild: "images/schilder/z229-30.svg" },
    { id: "z229-31", nr: "Z 229-31", name: "Taxistand – Mitte – Aufstellung links", art: "vorschrift", bild: "images/schilder/z229-31.svg" },
    { id: "z230", nr: "Z 230", name: "Ladebereich", art: "vorschrift", bild: "images/schilder/z230.svg" },
    { id: "z230-10", nr: "Z 230-10", name: "Ladebereich – Anfang – Aufstellung rechts", art: "vorschrift", bild: "images/schilder/z230-10.svg" },
    { id: "z230-11", nr: "Z 230-11", name: "Ladebereich – Ende – Aufstellung links", art: "vorschrift", bild: "images/schilder/z230-11.svg" },
    { id: "z230-20", nr: "Z 230-20", name: "Ladebereich – Ende – Aufstellung rechts", art: "vorschrift", bild: "images/schilder/z230-20.svg" },
    { id: "z230-21", nr: "Z 230-21", name: "Ladebereich – Anfang – Aufstellung links", art: "vorschrift", bild: "images/schilder/z230-21.svg" },
    { id: "z230-30", nr: "Z 230-30", name: "Ladebereich – Mitte – Aufstellung rechts", art: "vorschrift", bild: "images/schilder/z230-30.svg" },
    { id: "z230-31", nr: "Z 230-31", name: "Ladebereich – Mitte – Aufstellung links", art: "vorschrift", bild: "images/schilder/z230-31.svg" },
    { id: "z237", nr: "Z 237", name: "Radweg", art: "vorschrift", bild: "images/schilder/z237.svg" },
    { id: "z238", nr: "Z 238", name: "Reitweg", art: "vorschrift", bild: "images/schilder/z238.svg" },
    { id: "z239", nr: "Z 239", name: "Gehweg", art: "vorschrift", bild: "images/schilder/z239.svg" },
    { id: "z240", nr: "Z 240", name: "Gemeinsamer Geh- und Radweg", art: "vorschrift", bild: "images/schilder/z240.svg" },
    { id: "z241-30", nr: "Z 241-30", name: "Getrennter Rad- und Gehweg, Radweg links", art: "vorschrift", bild: "images/schilder/z241-30.svg" },
    { id: "z241-31", nr: "Z 241-31", name: "Getrennter Rad- und Gehweg, Radweg rechts", art: "vorschrift", bild: "images/schilder/z241-31.svg" },
    { id: "z242-1", nr: "Z 242.1", name: "Beginn einer Fußgängerzone", art: "vorschrift", bild: "images/schilder/z242-1.svg" },
    { id: "z242-2", nr: "Z 242.2", name: "Ende einer Fußgängerzone", art: "vorschrift", bild: "images/schilder/z242-2.svg" },
    { id: "z244-1", nr: "Z 244.1", name: "Beginn einer Fahrradstraße", art: "vorschrift", bild: "images/schilder/z244-1.svg" },
    { id: "z244-2", nr: "Z 244.2", name: "Ende einer Fahrradstraße", art: "vorschrift", bild: "images/schilder/z244-2.svg" },
    { id: "z244-3", nr: "Z 244.3", name: "Beginn einer Fahrradzone", art: "vorschrift", bild: "images/schilder/z244-3.svg" },
    { id: "z244-4", nr: "Z 244.4", name: "Ende einer Fahrradzone", art: "vorschrift", bild: "images/schilder/z244-4.svg" },
    { id: "z245", nr: "Z 245", name: "Bussonderfahrstreifen", art: "vorschrift", bild: "images/schilder/z245.svg" },
    { id: "z251", nr: "Z 251", name: "Verbot für Kraftwagen", art: "vorschrift", bild: "images/schilder/z251.svg" },
    { id: "z253", nr: "Z 253", name: "Zeichen 253", art: "vorschrift", bild: "images/schilder/z253.svg" },
    { id: "z254", nr: "Z 254", name: "Verbot für Radverkehr", art: "vorschrift", bild: "images/schilder/z254.svg" },
    { id: "z257-50", nr: "Z 257-50", name: "Verbot für Mofas", art: "vorschrift", bild: "images/schilder/z257-50.svg" },
    { id: "z257-51", nr: "Z 257-51", name: "Verbot für Reiter", art: "vorschrift", bild: "images/schilder/z257-51.svg" },
    { id: "z257-52", nr: "Z 257-52", name: "Verbot für Gespannfuhrwerke", art: "vorschrift", bild: "images/schilder/z257-52.svg" },
    { id: "z257-53", nr: "Z 257-53", name: "Verbot für Viehtrieb", art: "vorschrift", bild: "images/schilder/z257-53.svg" },
    { id: "z257-54", nr: "Z 257-54", name: "Verbot für Kraftomnibusse", art: "vorschrift", bild: "images/schilder/z257-54.svg" },
    { id: "z257-55", nr: "Z 257-55", name: "Verbot für Personenkraftwagen", art: "vorschrift", bild: "images/schilder/z257-55.svg" },
    { id: "z257-56", nr: "Z 257-56", name: "Verbot für Personenkraftwagen mit Anhänger", art: "vorschrift", bild: "images/schilder/z257-56.svg" },
    { id: "z257-57", nr: "Z 257-57", name: "Verbot für Lastkraftwagen mit Anhänger", art: "vorschrift", bild: "images/schilder/z257-57.svg" },
    { id: "z257-58", nr: "Z 257-58", name: "Verbot für Kraftfahrzeuge und Züge, die nicht schneller als 25 km/h fahren…", art: "vorschrift", bild: "images/schilder/z257-58.svg" },
    { id: "z257-59", nr: "Z 257-59", name: "Verbot für Elektrokleinstfahrzeuge im Sinne der…", art: "vorschrift", bild: "images/schilder/z257-59.svg" },
    { id: "z260", nr: "Z 260", name: "Verbot für Kraftfahrzeuge", art: "vorschrift", bild: "images/schilder/z260.svg" },
    { id: "z261", nr: "Z 261", name: "Verbot für kennzeichnungspflichtige Kraftfahrzeuge mit gefährlichen Gütern", art: "vorschrift", bild: "images/schilder/z261.svg" },
    { id: "z262-5-5", nr: "Z 262-5,5", name: "Tatsächliche Masse", art: "vorschrift", bild: "images/schilder/z262-5-5.svg" },
    { id: "z263-8", nr: "Z 263-8", name: "Tatsächliche Achslast", art: "vorschrift", bild: "images/schilder/z263-8.svg" },
    { id: "z264-2", nr: "Z 264-2", name: "Tatsächliche Breite", art: "vorschrift", bild: "images/schilder/z264-2.svg" },
    { id: "z264-2-3", nr: "Z 264-2,3", name: "alternativtext=Zeichen 264-2,3 Tatsächliche Breite; bisher Zeichen…", art: "vorschrift", bild: "images/schilder/z264-2-3.svg" },
    { id: "z265-3-8", nr: "Z 265-3,8", name: "alternativtext=Zeichen 265-3,8 Tatsächliche Höhe; bisher Zeichen 265|Zeichen…", art: "vorschrift", bild: "images/schilder/z265-3-8.svg" },
    { id: "z266-10", nr: "Z 266-10", name: "Tatsächliche Länge", art: "vorschrift", bild: "images/schilder/z266-10.svg" },
    { id: "z268", nr: "Z 268", name: "Schneeketten vorgeschrieben", art: "vorschrift", bild: "images/schilder/z268.svg" },
    { id: "z269", nr: "Z 269", name: "Verbot für Fahrzeuge mit wassergefährdender Ladung", art: "vorschrift", bild: "images/schilder/z269.svg" },
    { id: "z270-1", nr: "Z 270.1", name: "Beginn eines Verkehrsverbots zur Verminderung schädlicher…", art: "vorschrift", bild: "images/schilder/z270-1.svg" },
    { id: "z270-2", nr: "Z 270.2", name: "Ende eines Verkehrsverbots zur Verminderung schädlicher Luftverunreinigungen…", art: "vorschrift", bild: "images/schilder/z270-2.svg" },
    { id: "z272", nr: "Z 272", name: "Verbot des Wendens", art: "vorschrift", bild: "images/schilder/z272.svg" },
    { id: "z273-70", nr: "Z 273-70", name: "Verbot des Unterschreitens des angegebenen Mindestabstandes", art: "vorschrift", bild: "images/schilder/z273-70.svg" },
    { id: "z274-1", nr: "Z 274.1", name: "Beginn einer Tempo 30-Zone", art: "vorschrift", bild: "images/schilder/z274-1.svg" },
    { id: "z274-1-20", nr: "Z 274.1-20", name: "Beginn einer Tempo-20-Zone in verkehrsberuhigten Geschäfts- bereichen", art: "vorschrift", bild: "images/schilder/z274-1-20.svg" },
    { id: "z274-2", nr: "Z 274.2", name: "Ende einer nowrap|Tempo 30-Zone", art: "vorschrift", bild: "images/schilder/z274-2.svg" },
    { id: "z274-2-20", nr: "Z 274.2-20", name: "Ende einer Tempo-20-Zone in verkehrsberuhigten Geschäfts- bereichen", art: "vorschrift", bild: "images/schilder/z274-2-20.svg" },
    { id: "z274-5", nr: "Z 274-5", name: "Zulässige Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z274-5.svg" },
    { id: "z274-10", nr: "Z 274-10", name: "Zulässige Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z274-10.svg" },
    { id: "z274-20", nr: "Z 274-20", name: "Zulässige Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z274-20.svg" },
    { id: "z274-40", nr: "Z 274-40", name: "Zulässige Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z274-40.svg" },
    { id: "z274-60", nr: "Z 274-60", name: "Zulässige Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z274-60.svg" },
    { id: "z274-80", nr: "Z 274-80", name: "Zulässige Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z274-80.svg" },
    { id: "z274-90", nr: "Z 274-90", name: "Zulässige Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z274-90.svg" },
    { id: "z274-100", nr: "Z 274-100", name: "Zulässige Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z274-100.svg" },
    { id: "z274-110", nr: "Z 274-110", name: "Zulässige Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z274-110.svg" },
    { id: "z274-120", nr: "Z 274-120", name: "Zulässige Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z274-120.svg" },
    { id: "z274-130", nr: "Z 274-130", name: "Zulässige Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z274-130.svg" },
    { id: "z275-30", nr: "Z 275-30", name: "Vorgeschriebene Mindestgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z275-30.svg" },
    { id: "z277", nr: "Z 277", name: "Überholverbot für Kraftfahrzeuge über 3,5 t", art: "vorschrift", bild: "images/schilder/z277.svg" },
    { id: "z277-1", nr: "Z 277.1", name: "Verbot des Überholens von einspurigen Fahrzeugen für mehrspurige…", art: "vorschrift", bild: "images/schilder/z277-1.svg" },
    { id: "z278-5", nr: "Z 278-5", name: "Ende der zulässigen Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z278-5.svg" },
    { id: "z278-10", nr: "Z 278-10", name: "Ende der zulässigen Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z278-10.svg" },
    { id: "z278-20", nr: "Z 278-20", name: "Ende der zulässigen Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z278-20.svg" },
    { id: "z278-30", nr: "Z 278-30", name: "Ende der zulässigen Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z278-30.svg" },
    { id: "z278-40", nr: "Z 278-40", name: "Ende der zulässigen Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z278-40.svg" },
    { id: "z278-50", nr: "Z 278-50", name: "Ende der zulässigen Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z278-50.svg" },
    { id: "z278-60", nr: "Z 278-60", name: "Ende der zulässigen Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z278-60.svg" },
    { id: "z278-70", nr: "Z 278-70", name: "Ende der zulässigen Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z278-70.svg" },
    { id: "z278-80", nr: "Z 278-80", name: "Ende der zulässigen Höchstgeschwindigkeit;", art: "vorschrift", bild: "images/schilder/z278-80.svg" },
    { id: "z278-90", nr: "Z 278-90", name: "Ende der zulässigen Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z278-90.svg" },
    { id: "z278-100", nr: "Z 278-100", name: "Ende der zulässigen Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z278-100.svg" },
    { id: "z278-110", nr: "Z 278-110", name: "Ende der zulässigen Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z278-110.svg" },
    { id: "z278-120", nr: "Z 278-120", name: "Ende der zulässigen Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z278-120.svg" },
    { id: "z278-130", nr: "Z 278-130", name: "Ende der zulässigen Höchstgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z278-130.svg" },
    { id: "z279-30", nr: "Z 279-30", name: "Ende der vorgeschriebenen Mindestgeschwindigkeit", art: "vorschrift", bild: "images/schilder/z279-30.svg" },
    { id: "z280", nr: "Z 280", name: "Ende des Überholverbotes für Kraftfahrzeuge aller Art", art: "vorschrift", bild: "images/schilder/z280.svg" },
    { id: "z281", nr: "Z 281", name: "Ende des Überholverbotes für Kraftfahrzeuge über 3,5 t", art: "vorschrift", bild: "images/schilder/z281.svg" },
    { id: "z281-1", nr: "Z 281.1", name: "Ende des Verbots des Überholens von einspurigen Fahrzeugen für mehrspurige…", art: "vorschrift", bild: "images/schilder/z281-1.svg" },
    { id: "z282", nr: "Z 282", name: "Ende sämtlicher streckenbezogener Geschwindigkeitsbeschränkungen und…", art: "vorschrift", bild: "images/schilder/z282.svg" },
    { id: "z283-10", nr: "Z 283-10", name: "Absolutes Haltverbot (Anfang), Aufstellung rechts", art: "vorschrift", bild: "images/schilder/z283-10.svg" },
    { id: "z283-11", nr: "Z 283-11", name: "Absolutes Haltverbot (Ende), Aufstellung links", art: "vorschrift", bild: "images/schilder/z283-11.svg" },
    { id: "z283-20", nr: "Z 283-20", name: "Absolutes Haltverbot (Ende), Aufstellung rechts", art: "vorschrift", bild: "images/schilder/z283-20.svg" },
    { id: "z283-21", nr: "Z 283-21", name: "Absolutes Haltverbot (Anfang), Aufstellung links", art: "vorschrift", bild: "images/schilder/z283-21.svg" },
    { id: "z283-30", nr: "Z 283-30", name: "Absolutes Haltverbot (Mitte), Aufstellung rechts", art: "vorschrift", bild: "images/schilder/z283-30.svg" },
    { id: "z283-31", nr: "Z 283-31", name: "Absolutes Haltverbot (Mitte), Aufstellung links", art: "vorschrift", bild: "images/schilder/z283-31.svg" },
    { id: "z286-10", nr: "Z 286-10", name: "Eingeschränktes Haltverbot (Anfang), Aufstellung rechts", art: "vorschrift", bild: "images/schilder/z286-10.svg" },
    { id: "z286-11", nr: "Z 286-11", name: "Eingeschränktes Haltverbot (Ende), Aufstellung links", art: "vorschrift", bild: "images/schilder/z286-11.svg" },
    { id: "z286-20", nr: "Z 286-20", name: "Eingeschränktes Haltverbot (Ende), Aufstellung rechts", art: "vorschrift", bild: "images/schilder/z286-20.svg" },
    { id: "z286-21", nr: "Z 286-21", name: "Eingeschränktes Haltverbot (Anfang), Aufstellung links", art: "vorschrift", bild: "images/schilder/z286-21.svg" },
    { id: "z286-30", nr: "Z 286-30", name: "Eingeschränktes Haltverbot (Mitte), Aufstellung rechts", art: "vorschrift", bild: "images/schilder/z286-30.svg" },
    { id: "z286-31", nr: "Z 286-31", name: "Eingeschränktes Haltverbot (Mitte), Aufstellung links", art: "vorschrift", bild: "images/schilder/z286-31.svg" },
    { id: "z290-1", nr: "Z 290.1", name: "Beginn eines eingeschränkten Haltverbotes für eine Zone", art: "vorschrift", bild: "images/schilder/z290-1.svg" },
    { id: "z290-2", nr: "Z 290.2", name: "Ende eines eingeschränkten Haltverbotes für eine Zone", art: "vorschrift", bild: "images/schilder/z290-2.svg" },
    { id: "z293", nr: "Z 293", name: "Fußgängerüberweg", art: "vorschrift", bild: "images/schilder/z293.svg" },
    { id: "z294", nr: "Z 294", name: "Haltlinie", art: "vorschrift", bild: "images/schilder/z294.svg" },
    { id: "z295", nr: "Z 295", name: "Fahrstreifenbegrenzung und Fahrbahnbegrenzung", art: "vorschrift", bild: "images/schilder/z295.svg" },
    { id: "z296", nr: "Z 296", name: "Einseitige Fahrstreifenbegrenzung", art: "vorschrift", bild: "images/schilder/z296.svg" },
    { id: "z297", nr: "Z 297", name: "Pfeilmarkierungen", art: "vorschrift", bild: "images/schilder/z297.svg" },
    { id: "z297-1", nr: "Z 297.1", name: "Vorankündigungspfeil", art: "vorschrift", bild: "images/schilder/z297-1.svg" },
    { id: "z297-1-21", nr: "Z 297.1-21", name: "Vorankündigungspfeil zur Anzeige eines Fahrstreifenendes", art: "vorschrift", bild: "images/schilder/z297-1-21.svg" },
    { id: "z298", nr: "Z 298", name: "Sperrfläche", art: "vorschrift", bild: "images/schilder/z298.svg" },
    { id: "z299", nr: "Z 299", name: "Grenzmarkierung für Halt- oder Parkverbote", art: "vorschrift", bild: "images/schilder/z299.svg" },
    { id: "z454", nr: "Z 454-20", name: "Umleitungswegweiser", art: "umleitung", bild: "images/schilder/z454.svg" },
    { id: "z455", nr: "Z 455.1", name: "Ankündigung der Umleitung", art: "umleitung", bild: "images/schilder/z455.svg" },
    { id: "z457", nr: "Z 457.1", name: "Umleitungsankündigung", art: "umleitung", bild: "images/schilder/z457.svg" },
    { id: "z301", nr: "Z 301", name: "Vorfahrt", art: "richt", bild: "images/schilder/z301.svg" },
    { id: "z306", nr: "Z 306", name: "Vorfahrtstraße", art: "richt", bild: "images/schilder/z306.svg" },
    { id: "z307", nr: "Z 307", name: "Ende der Vorfahrtstraße", art: "richt", bild: "images/schilder/z307.svg" },
    { id: "z310", nr: "Z 310", name: "Ortstafel Vorderseite (diese Nummer trug das Zeichen bereits vor 1992)", art: "richt", bild: "images/schilder/z310.svg" },
    { id: "z310-40", nr: "Z 310-40", name: "Ortstafel doppelseitig, Vorderseite Zeichen 310, Rückseite Zeichen 311", art: "richt", bild: "images/schilder/z310-40.svg" },
    { id: "z310-41", nr: "Z 310-41", name: "Ortstafel doppelseitig, Vorderseite Zeichen 310, Rückseite Zeichen 311", art: "richt", bild: "images/schilder/z310-41.svg" },
    { id: "z311", nr: "Z 311", name: "Ortstafel Rückseite (diese Nummer trug das Zeichen bereits vor 1992)", art: "richt", bild: "images/schilder/z311.svg" },
    { id: "z311-1", nr: "Z 311.1", name: "Ortstafel Rückseite ohne Zielangabe", art: "richt", bild: "images/schilder/z311-1.svg" },
    { id: "z311-51", nr: "Z 311-51", name: "Ortstafel einseitig, Rückseite aus je einem weiß- und gelbgrundigen Feld", art: "richt", bild: "images/schilder/z311-51.svg" },
    { id: "z314", nr: "Z 314", name: "Parken", art: "richt", bild: "images/schilder/z314.svg" },
    { id: "z314-1", nr: "Z 314.1", name: "Beginn einer Parkraumbewirtschaftungszone", art: "richt", bild: "images/schilder/z314-1.svg" },
    { id: "z314-2", nr: "Z 314.2", name: "Ende einer Parkraumbewirtschaftungszone", art: "richt", bild: "images/schilder/z314-2.svg" },
    { id: "z314-10", nr: "Z 314-10", name: "Parken, Anfang (Aufstellung rechts) oder Ende (Aufstellung links)", art: "richt", bild: "images/schilder/z314-10.svg" },
    { id: "z314-20", nr: "Z 314-20", name: "Parken, Ende (Aufstellung rechts) oder Anfang (Aufstellung links)", art: "richt", bild: "images/schilder/z314-20.svg" },
    { id: "z314-30", nr: "Z 314-30", name: "Parken Mitte (Aufstellung rechts)", art: "richt", bild: "images/schilder/z314-30.svg" },
    { id: "z314-31", nr: "Z 314-31", name: "Parken Mitte (Aufstellung links)", art: "richt", bild: "images/schilder/z314-31.svg" },
    { id: "z314-50", nr: "Z 314-50", name: "Parkhaus, Parkgarage", art: "richt", bild: "images/schilder/z314-50.svg" },
    { id: "z315-50", nr: "Z 315-50", name: "Parken auf Gehwegen – halb in Fahrtrichtung links", art: "richt", bild: "images/schilder/z315-50.svg" },
    { id: "z315-51", nr: "Z 315-51", name: "Parken auf Gehwegen – halb in Fahrtrichtung links, Anfang", art: "richt", bild: "images/schilder/z315-51.svg" },
    { id: "z315-52", nr: "Z 315-52", name: "Parken auf Gehwegen – halb in Fahrtrichtung links, Ende", art: "richt", bild: "images/schilder/z315-52.svg" },
    { id: "z315-53", nr: "Z 315-53", name: "Parken auf Gehwegen – halb in Fahrtrichtung links, Mitte", art: "richt", bild: "images/schilder/z315-53.svg" },
    { id: "z315-55", nr: "Z 315-55", name: "Parken auf Gehwegen – halb in Fahrtrichtung rechts", art: "richt", bild: "images/schilder/z315-55.svg" },
    { id: "z315-56", nr: "Z 315-56", name: "Parken auf Gehwegen – halb in Fahrtrichtung rechts, Anfang", art: "richt", bild: "images/schilder/z315-56.svg" },
    { id: "z315-57", nr: "Z 315-57", name: "Parken auf Gehwegen – halb in Fahrtrichtung rechts, Ende", art: "richt", bild: "images/schilder/z315-57.svg" },
    { id: "z315-58", nr: "Z 315-58", name: "Parken auf Gehwegen – halb in Fahrtrichtung rechts, Mitte", art: "richt", bild: "images/schilder/z315-58.svg" },
    { id: "z315-60", nr: "Z 315-60", name: "Parken auf Gehwegen – ganz in Fahrtrichtung links", art: "richt", bild: "images/schilder/z315-60.svg" },
    { id: "z315-61", nr: "Z 315-61", name: "Parken auf Gehwegen – ganz in Fahrtrichtung links, Anfang", art: "richt", bild: "images/schilder/z315-61.svg" },
    { id: "z315-62", nr: "Z 315-62", name: "Parken auf Gehwegen – ganz in Fahrtrichtung links, Ende", art: "richt", bild: "images/schilder/z315-62.svg" },
    { id: "z315-63", nr: "Z 315-63", name: "Parken auf Gehwegen – ganz in Fahrtrichtung links, Mitte", art: "richt", bild: "images/schilder/z315-63.svg" },
    { id: "z315-65", nr: "Z 315-65", name: "Parken auf Gehwegen – ganz in Fahrtrichtung rechts", art: "richt", bild: "images/schilder/z315-65.svg" },
    { id: "z315-66", nr: "Z 315-66", name: "Parken auf Gehwegen – ganz in Fahrtrichtung rechts Anfang", art: "richt", bild: "images/schilder/z315-66.svg" },
    { id: "z315-67", nr: "Z 315-67", name: "Parken auf Gehwegen – ganz in Fahrtrichtung rechts, Ende", art: "richt", bild: "images/schilder/z315-67.svg" },
    { id: "z315-68", nr: "Z 315-68", name: "Parken auf Gehwegen – ganz in Fahrtrichtung rechts, Mitte", art: "richt", bild: "images/schilder/z315-68.svg" },
    { id: "z315-70", nr: "Z 315-70", name: "Parken auf Gehwegen – halb quer zur Fahrtrichtung links", art: "richt", bild: "images/schilder/z315-70.svg" },
    { id: "z315-71", nr: "Z 315-71", name: "Parken auf Gehwegen – halb quer zur Fahrtrichtung links, Anfang", art: "richt", bild: "images/schilder/z315-71.svg" },
    { id: "z315-72", nr: "Z 315-72", name: "Parken auf Gehwegen – halb quer zur Fahrtrichtung links, Ende", art: "richt", bild: "images/schilder/z315-72.svg" },
    { id: "z315-73", nr: "Z 315-73", name: "Parken auf Gehwegen – halb quer zur Fahrtrichtung links, Mitte", art: "richt", bild: "images/schilder/z315-73.svg" },
    { id: "z315-75", nr: "Z 315-75", name: "Parken auf Gehwegen – halb quer zur Fahrtrichtung rechts", art: "richt", bild: "images/schilder/z315-75.svg" },
    { id: "z315-76", nr: "Z 315-76", name: "Parken auf Gehwegen – halb quer zur Fahrtrichtung rechts, Anfang", art: "richt", bild: "images/schilder/z315-76.svg" },
    { id: "z315-77", nr: "Z 315-77", name: "Parken auf Gehwegen – halb quer zur Fahrtrichtung rechts, Ende", art: "richt", bild: "images/schilder/z315-77.svg" },
    { id: "z315-78", nr: "Z 315-78", name: "Parken auf Gehwegen – halb quer zur Fahrtrichtung rechts, Mitte", art: "richt", bild: "images/schilder/z315-78.svg" },
    { id: "z315-80", nr: "Z 315-80", name: "Parken auf Gehwegen – ganz quer zur Fahrtrichtung links", art: "richt", bild: "images/schilder/z315-80.svg" },
    { id: "z315-81", nr: "Z 315-81", name: "Parken auf Gehwegen – ganz quer zur Fahrtrichtung links, Anfang", art: "richt", bild: "images/schilder/z315-81.svg" },
    { id: "z315-82", nr: "Z 315-82", name: "Parken auf Gehwegen – ganz quer zur Fahrtrichtung links, Ende", art: "richt", bild: "images/schilder/z315-82.svg" },
    { id: "z315-83", nr: "Z 315-83", name: "Parken auf Gehwegen – ganz quer zur Fahrtrichtung links, Mitte", art: "richt", bild: "images/schilder/z315-83.svg" },
    { id: "z315-85", nr: "Z 315-85", name: "Parken auf Gehwegen – ganz quer zur Fahrtrichtung rechts", art: "richt", bild: "images/schilder/z315-85.svg" },
    { id: "z315-86", nr: "Z 315-86", name: "Parken auf Gehwegen – ganz quer zur Fahrtrichtung rechts, Anfang", art: "richt", bild: "images/schilder/z315-86.svg" },
    { id: "z315-87", nr: "Z 315-87", name: "Parken auf Gehwegen – ganz quer zur Fahrtrichtung rechts, Ende", art: "richt", bild: "images/schilder/z315-87.svg" },
    { id: "z315-88", nr: "Z 315-88", name: "Parken auf Gehwegen – ganz quer zur Fahrtrichtung rechts, Mitte", art: "richt", bild: "images/schilder/z315-88.svg" },
    { id: "z316", nr: "Z 316", name: "Parken und Reisen", art: "richt", bild: "images/schilder/z316.svg" },
    { id: "z316-50", nr: "Z 316-50", name: "Parken und Mitfahren", art: "richt", bild: "images/schilder/z316-50.svg" },
    { id: "z317", nr: "Z 317", name: "Wandererparkplatz", art: "richt", bild: "images/schilder/z317.svg" },
    { id: "z318", nr: "Z 318", name: "Parkscheibe", art: "richt", bild: "images/schilder/z318.svg" },
    { id: "z325-1", nr: "Z 325.1", name: "Beginn eines verkehrsberuhigten Bereichs", art: "richt", bild: "images/schilder/z325-1.svg" },
    { id: "z325-2", nr: "Z 325.2", name: "Ende eines verkehrsberuhigten Bereichs", art: "richt", bild: "images/schilder/z325-2.svg" },
    { id: "z327", nr: "Z 327", name: "Tunnel", art: "richt", bild: "images/schilder/z327.svg" },
    { id: "z327-50", nr: "Z 327-50", name: "Tunnel, mit Längenangabe in m", art: "richt", bild: "images/schilder/z327-50.svg" },
    { id: "z327-51", nr: "Z 327-51", name: "Tunnel, mit Längenangabe in km", art: "richt", bild: "images/schilder/z327-51.svg" },
    { id: "z328", nr: "Z 328", name: "Nothalte- und Pannenbucht", art: "richt", bild: "images/schilder/z328.svg" },
    { id: "z330-1", nr: "Z 330.1", name: "Autobahn", art: "richt", bild: "images/schilder/z330-1.svg" },
    { id: "z330-2", nr: "Z 330.2", name: "Ende der Autobahn", art: "richt", bild: "images/schilder/z330-2.svg" },
    { id: "z331-1", nr: "Z 331.1", name: "Kraftfahrstraße", art: "richt", bild: "images/schilder/z331-1.svg" },
    { id: "z331-2", nr: "Z 331.2", name: "Ende der Kraftfahrstraße", art: "richt", bild: "images/schilder/z331-2.svg" },
    { id: "z332", nr: "Z 332", name: "Ausfahrttafel auf der Autobahn", art: "richt", bild: "images/schilder/z332.svg" },
    { id: "z332-1", nr: "Z 332.1", name: "Ausfahrttafel auf anderen Straßen außerhalb der Autobahn", art: "richt", bild: "images/schilder/z332-1.svg" },
    { id: "z332-1-20", nr: "Z 332.1-20", name: "Ausfahrttafel auf anderen Straßen außerhalb der Autobahn, in Weiß mit Zielen…", art: "richt", bild: "images/schilder/z332-1-20.svg" },
    { id: "z333", nr: "Z 333", name: "Ausfahrt von der Autobahn", art: "richt", bild: "images/schilder/z333.svg" },
    { id: "z333-1", nr: "Z 333.1", name: "Ausfahrt von anderen Straßen außerhalb der Autobahn", art: "richt", bild: "images/schilder/z333-1.svg" },
    { id: "z333-1-20", nr: "Z 333.1-20", name: "Ausfahrt von anderen Straßen außerhalb der Autobahn", art: "richt", bild: "images/schilder/z333-1-20.svg" },
    { id: "z340", nr: "Z 340", name: "Leitlinie", art: "richt", bild: "images/schilder/z340.svg" },
    { id: "z341", nr: "Z 341", name: "Wartelinie", art: "richt", bild: "images/schilder/z341.svg" },
    { id: "z342", nr: "Z 342", name: "Haifischzähne; Ausführung nach RMS", art: "richt", bild: "images/schilder/z342.svg" },
    { id: "z350-1-10", nr: "Z 350.1-10", name: "Radschnellweg – Aufstellung rechts", art: "richt", bild: "images/schilder/z350-1-10.svg" },
    { id: "z350-1-20", nr: "Z 350.1-20", name: "Radschnellweg – Aufstellung links", art: "richt", bild: "images/schilder/z350-1-20.svg" },
    { id: "z350-2-10", nr: "Z 350.2-10", name: "Ende des Radschnellwegs – Aufstellung rechts", art: "richt", bild: "images/schilder/z350-2-10.svg" },
    { id: "z350-2-20", nr: "Z 350.2-20", name: "Ende des Radschnellwegs – Aufstellung links", art: "richt", bild: "images/schilder/z350-2-20.svg" },
    { id: "z350-10", nr: "Z 350-10", name: "Fußgängerüberweg, Aufstellung rechts", art: "richt", bild: "images/schilder/z350-10.svg" },
    { id: "z350-20", nr: "Z 350-20", name: "Fußgängerüberweg, Aufstellung links", art: "richt", bild: "images/schilder/z350-20.svg" },
    { id: "z354", nr: "Z 354", name: "Wasserschutzgebiet", art: "richt", bild: "images/schilder/z354.svg" },
    { id: "z356", nr: "Z 356", name: "Verkehrshelfer", art: "richt", bild: "images/schilder/z356.svg" },
    { id: "z357", nr: "Z 357", name: "Sackgasse", art: "richt", bild: "images/schilder/z357.svg" },
    { id: "z357-50", nr: "Z 357-50", name: "Sackgasse; für Radverkehr und Fußgänger durchlässige Sackgasse", art: "richt", bild: "images/schilder/z357-50.svg" },
    { id: "z357-51", nr: "Z 357-51", name: "Sackgasse; für Fußgänger durchlässige Sackgasse", art: "richt", bild: "images/schilder/z357-51.svg" },
    { id: "z357-52", nr: "Z 357-52", name: "für Radverkehr durchlässige Sackgasse", art: "richt", bild: "images/schilder/z357-52.svg" },
    { id: "z358", nr: "Z 358", name: "Erste Hilfe", art: "richt", bild: "images/schilder/z358.svg" },
    { id: "z363", nr: "Z 363", name: "Polizei", art: "richt", bild: "images/schilder/z363.svg" },
    { id: "z365-50", nr: "Z 365-50", name: "Fernsprecher", art: "richt", bild: "images/schilder/z365-50.svg" },
    { id: "z365-51", nr: "Z 365-51", name: "Notrufsäule", art: "richt", bild: "images/schilder/z365-51.svg" },
    { id: "z365-52", nr: "Z 365-52", name: "Tankstelle", art: "richt", bild: "images/schilder/z365-52.svg" },
    { id: "z365-53", nr: "Z 365-53", name: "Tankstelle mit Autogas", art: "richt", bild: "images/schilder/z365-53.svg" },
    { id: "z365-54", nr: "Z 365-54", name: "Tankstelle mit Erdgas", art: "richt", bild: "images/schilder/z365-54.svg" },
    { id: "z365-55", nr: "Z 365-55", name: "Autobahnhotel", art: "richt", bild: "images/schilder/z365-55.svg" },
    { id: "z365-56", nr: "Z 365-56", name: "Autobahngasthaus", art: "richt", bild: "images/schilder/z365-56.svg" },
    { id: "z365-57", nr: "Z 365-57", name: "Autobahnkiosk", art: "richt", bild: "images/schilder/z365-57.svg" },
    { id: "z365-58", nr: "Z 365-58", name: "Toilette", art: "richt", bild: "images/schilder/z365-58.svg" },
    { id: "z365-59", nr: "Z 365-59", name: "Autobahnkapelle", art: "richt", bild: "images/schilder/z365-59.svg" },
    { id: "z365-60", nr: "Z 365-60", name: "Zelt- und Wohnwagenplatz", art: "richt", bild: "images/schilder/z365-60.svg" },
    { id: "z365-61", nr: "Z 365-61", name: "Informationsstelle", art: "richt", bild: "images/schilder/z365-61.svg" },
    { id: "z365-62", nr: "Z 365-62", name: "Pannenhilfe", art: "richt", bild: "images/schilder/z365-62.svg" },
    { id: "z365-63", nr: "Z 365-63", name: "Fußgängerunterführung", art: "richt", bild: "images/schilder/z365-63.svg" },
    { id: "z365-64", nr: "Z 365-64", name: "Fußgängerüberführung", art: "richt", bild: "images/schilder/z365-64.svg" },
    { id: "z365-65", nr: "Z 365-65", name: "Ladestation für Elektrofahrzeuge", art: "richt", bild: "images/schilder/z365-65.svg" },
    { id: "z365-66", nr: "Z 365-66", name: "Wasserstofftankstelle", art: "richt", bild: "images/schilder/z365-66.svg" },
    { id: "z365-67", nr: "Z 365-67", name: "Wohnmobilplatz", art: "richt", bild: "images/schilder/z365-67.svg" },
    { id: "z365-68", nr: "Z 365-68", name: "Wohnmobil- und Wohnwagenplatz", art: "richt", bild: "images/schilder/z365-68.svg" },
    { id: "z365-69", nr: "Z 365-69", name: "Tankstelle mit Flüssigerdgas", art: "richt", bild: "images/schilder/z365-69.svg" },
    { id: "z365-70", nr: "Z 365-70", name: "Tankstelle mit Tankmöglichkeit verschiedener Kraftstoffarten", art: "richt", bild: "images/schilder/z365-70.svg" },
    { id: "z365-71", nr: "Z 365-71", name: "Tankstelle mit Tankmöglichkeit aller Kraftstoffarten", art: "richt", bild: "images/schilder/z365-71.svg" },
    { id: "z385", nr: "Z 385", name: "Ortshinweistafel", art: "richt", bild: "images/schilder/z385.svg" },
    { id: "z386-1", nr: "Z 386.1", name: "Touristischer Hinweis", art: "richt", bild: "images/schilder/z386-1.svg" },
    { id: "z386-1-10", nr: "Z 386.1-10", name: "Touristischer Hinweis als Wegweiser – Wegweiser linksweisend", art: "richt", bild: "images/schilder/z386-1-10.svg" },
    { id: "z386-1-11", nr: "Z 386.1-11", name: "Touristischer Hinweis als Wegweiser – Vorwegweiser linksweisend; veränderte…", art: "richt", bild: "images/schilder/z386-1-11.svg" },
    { id: "z386-1-12", nr: "Z 386.1-12", name: "Touristischer Hinweis als Wegweiser – Pfeilwegweiser linksweisend", art: "richt", bild: "images/schilder/z386-1-12.svg" },
    { id: "z386-1-20", nr: "Z 386.1-20", name: "Touristischer Hinweis als Wegweiser – Wegweiser rechtsweisend; neues Zeichen", art: "richt", bild: "images/schilder/z386-1-20.svg" },
    { id: "z386-1-21", nr: "Z 386.1-21", name: "Touristischer Hinweis als Wegweiser – Vorwegweiser rechtsweisend; veränderte…", art: "richt", bild: "images/schilder/z386-1-21.svg" },
    { id: "z386-1-22", nr: "Z 386.1-22", name: "Touristischer Hinweis als Wegweiser – Pfeilwegweiser rechtsweisend", art: "richt", bild: "images/schilder/z386-1-22.svg" },
    { id: "z386-1-30", nr: "Z 386.1-30", name: "Touristischer Hinweis als Wegweiser – Vor-/ Wegweiser geradeaus", art: "richt", bild: "images/schilder/z386-1-30.svg" },
    { id: "z386-1-50", nr: "Z 386.1-50", name: "Touristischer Hinweis mit Bezugsziel – Variante „in“", art: "richt", bild: "images/schilder/z386-1-50.svg" },
    { id: "z386-1-51", nr: "Z 386.1-51", name: "Touristischer Hinweis mit Bezugsziel – Variante „via“", art: "richt", bild: "images/schilder/z386-1-51.svg" },
    { id: "z386-1-52", nr: "Z 386.1-52", name: "Touristischer Hinweis mit Bezugsziel – Variante „Richtung“", art: "richt", bild: "images/schilder/z386-1-52.svg" },
    { id: "z386-1-53", nr: "Z 386.1-53", name: "Touristischer Hinweis Fluss oder Kanal", art: "richt", bild: "images/schilder/z386-1-53.svg" },
    { id: "z386-2", nr: "Z 386.2", name: "Touristische Route", art: "richt", bild: "images/schilder/z386-2.svg" },
    { id: "z386-2-10", nr: "Z 386.2-10", name: "Touristische Route, Wegweiser linksweisend", art: "richt", bild: "images/schilder/z386-2-10.svg" },
    { id: "z386-2-11", nr: "Z 386.2-11", name: "Touristische Route, Vorwegweiser linksweisend", art: "richt", bild: "images/schilder/z386-2-11.svg" },
    { id: "z386-2-12", nr: "Z 386.2-12", name: "Touristische Route, Pfeilwegweiser linksweisend", art: "richt", bild: "images/schilder/z386-2-12.svg" },
    { id: "z386-2-20", nr: "Z 386.2-20", name: "Touristische Route, Wegweiser rechtsweisend", art: "richt", bild: "images/schilder/z386-2-20.svg" },
    { id: "z386-2-21", nr: "Z 386.2-21", name: "Touristische Route, Vorwegweiser rechtsweisend", art: "richt", bild: "images/schilder/z386-2-21.svg" },
    { id: "z386-2-22", nr: "Z 386.2-22", name: "Touristische Route, Pfeilwegweiser rechtsweisend", art: "richt", bild: "images/schilder/z386-2-22.svg" },
    { id: "z386-2-30", nr: "Z 386.2-30", name: "Touristische Route, Vor-/Wegweiser geradeaus", art: "richt", bild: "images/schilder/z386-2-30.svg" },
    { id: "z386-2-51", nr: "Z 386.2-51", name: "Touristischer Hinweis mit Bezugsziel „via“", art: "richt", bild: "images/schilder/z386-2-51.svg" },
    { id: "z386-2-52", nr: "Z 386.2-52", name: "Touristischer Hinweis mit Bezugsziel „Richtung“", art: "richt", bild: "images/schilder/z386-2-52.svg" },
    { id: "z386-2-53", nr: "Z 386.2-53", name: "Touristische Route als Hinweisschild", art: "richt", bild: "images/schilder/z386-2-53.svg" },
    { id: "z386-3", nr: "Z 386.3", name: "Touristische Unterrichtungstafel", art: "richt", bild: "images/schilder/z386-3.svg" },
    { id: "z386-3-50", nr: "Z 386.3-50", name: "Touristische Unterrichtungstafel, Erinnerungstafel gemäß „Brocken-Erklärung“", art: "richt", bild: "images/schilder/z386-3-50.svg" },
    { id: "z390", nr: "Z 390", name: "Mautpflicht nach dem Bundesfernstraßenmautgesetz", art: "richt", bild: "images/schilder/z390.svg" },
    { id: "z390-2", nr: "Z 390.2", name: "Ende der Mautpflicht nach dem Bundesfernstraßenmautgesetz", art: "richt", bild: "images/schilder/z390-2.svg" },
    { id: "z391", nr: "Z 391", name: "Mautpflichtige Strecke", art: "richt", bild: "images/schilder/z391.svg" },
    { id: "z392", nr: "Z 392", name: "Zollstelle", art: "richt", bild: "images/schilder/z392.svg" },
    { id: "z393", nr: "Z 393", name: "Informationstafel an Grenzübergangsstellen an der Autobahn", art: "richt", bild: "images/schilder/z393.svg" },
    { id: "z394", nr: "Z 394", name: "Laternenring", art: "richt", bild: "images/schilder/z394.svg" },
    { id: "z394-50", nr: "Z 394-50", name: "Laternenring – Schild", art: "richt", bild: "images/schilder/z394-50.svg" },
    { id: "z401", nr: "Z 401", name: "Bundesstraßen", art: "richt", bild: "images/schilder/z401.svg" },
    { id: "z405", nr: "Z 405", name: "Autobahnen", art: "richt", bild: "images/schilder/z405.svg" },
    { id: "z406-50", nr: "Z 406-50", name: "Knotenpunkte der Autobahnen (ein- oder zweistellige Nummer)", art: "richt", bild: "images/schilder/z406-50.svg" },
    { id: "z406-51", nr: "Z 406-51", name: "Knotenpunkte der Autobahnen (drei- oder mehrstellige Nummer)", art: "richt", bild: "images/schilder/z406-51.svg" },
    { id: "z410", nr: "Z 410", name: "Europastraßen", art: "richt", bild: "images/schilder/z410.svg" },
    { id: "z415-10", nr: "Z 415-10", name: "Pfeilwegweiser auf Bundesstraßen – linksweisend", art: "richt", bild: "images/schilder/z415-10.svg" },
    { id: "z415-20", nr: "Z 415-20", name: "Pfeilwegweiser auf Bundesstraßen – rechtsweisend", art: "richt", bild: "images/schilder/z415-20.svg" },
    { id: "z418-10", nr: "Z 418-10", name: "Pfeilwegweiser auf sonstigen Straßen mit größerer Verkehrsbedeutung –…", art: "richt", bild: "images/schilder/z418-10.svg" },
    { id: "z418-20", nr: "Z 418-20", name: "Pfeilwegweiser auf sonstigen Straßen mit größerer Verkehrsbedeutung –…", art: "richt", bild: "images/schilder/z418-20.svg" },
    { id: "z419-10", nr: "Z 419-10", name: "Pfeilwegweiser auf sonstigen Straßen mit geringerer Verkehrsbedeutung –…", art: "richt", bild: "images/schilder/z419-10.svg" },
    { id: "z419-20", nr: "Z 419-20", name: "Pfeilwegweiser auf sonstigen Straßen mit geringerer Verkehrsbedeutung –…", art: "richt", bild: "images/schilder/z419-20.svg" },
    { id: "z421-10", nr: "Z 421-10", name: "Pfeilwegweiser für bestimmte Verkehrsarten, KFZ mit einer zulässigen…", art: "richt", bild: "images/schilder/z421-10.svg" },
    { id: "z421-11", nr: "Z 421-11", name: "Pfeilwegweiser für bestimmte Verkehrsarten, kennzeichnungspflichtige…", art: "richt", bild: "images/schilder/z421-11.svg" },
    { id: "z421-12", nr: "Z 421-12", name: "Pfeilwegweiser für bestimmte Verkehrsarten, Fahrzeuge mit wassergefährdender…", art: "richt", bild: "images/schilder/z421-12.svg" },
    { id: "z421-20", nr: "Z 421-20", name: "Pfeilwegweiser für bestimmte Verkehrsarten, KFZ mit einer zulässigen…", art: "richt", bild: "images/schilder/z421-20.svg" },
    { id: "z421-21", nr: "Z 421-21", name: "Pfeilwegweiser für bestimmte Verkehrsarten, kennzeichnungspflichtige…", art: "richt", bild: "images/schilder/z421-21.svg" },
    { id: "z421-22", nr: "Z 421-22", name: "Pfeilwegweiser für bestimmte Verkehrsarten, Fahrzeuge mit wassergefährdender…", art: "richt", bild: "images/schilder/z421-22.svg" },
    { id: "z422-10", nr: "Z 422-10", name: "KFZ mit einer zulässigen Gesamtmasse über 3,5 t – hier links", art: "richt", bild: "images/schilder/z422-10.svg" },
    { id: "z422-11", nr: "Z 422-11", name: "KFZ mit einer zulässigen Gesamtmasse über 3,5 t – links einordnen", art: "richt", bild: "images/schilder/z422-11.svg" },
    { id: "z422-12", nr: "Z 422-12", name: "Kennzeichnungspflichtige Fahrzeuge mit gefährlichen Gütern – hier links", art: "richt", bild: "images/schilder/z422-12.svg" },
    { id: "z422-13", nr: "Z 422-13", name: "Kennzeichnungspflichtige Fahrzeuge mit gefährlichen Gütern – links einordnen", art: "richt", bild: "images/schilder/z422-13.svg" },
    { id: "z422-14", nr: "Z 422-14", name: "Fahrzeuge mit wassergefährdender Ladung – hier links", art: "richt", bild: "images/schilder/z422-14.svg" },
    { id: "z422-15", nr: "Z 422-15", name: "Fahrzeuge mit wassergefährdender Ladung – links einordnen", art: "richt", bild: "images/schilder/z422-15.svg" },
    { id: "z422-16", nr: "Z 422-16", name: "Radverkehr – hier links", art: "richt", bild: "images/schilder/z422-16.svg" },
    { id: "z422-17", nr: "Z 422-17", name: "Radverkehr – links einordnen", art: "richt", bild: "images/schilder/z422-17.svg" },
    { id: "z422-20", nr: "Z 422-20", name: "KFZ mit einer zulässigen Gesamtmasse über 3,5 t – hier rechts", art: "richt", bild: "images/schilder/z422-20.svg" },
    { id: "z422-21", nr: "Z 422-21", name: "KFZ mit einer zulässigen Gesamtmasse über 3,5 t – rechts einordnen", art: "richt", bild: "images/schilder/z422-21.svg" },
    { id: "z422-22", nr: "Z 422-22", name: "Kennzeichnungspflichtige Fahrzeuge mit gefährlichen Gütern – hier rechts", art: "richt", bild: "images/schilder/z422-22.svg" },
    { id: "z422-23", nr: "Z 422-23", name: "Kennzeichnungspflichtige Fahrzeuge mit gefährlichen Gütern – rechts einordnen", art: "richt", bild: "images/schilder/z422-23.svg" },
    { id: "z422-24", nr: "Z 422-24", name: "Fahrzeuge mit wassergefährdender Ladung – hier rechts", art: "richt", bild: "images/schilder/z422-24.svg" },
    { id: "z422-25", nr: "Z 422-25", name: "Fahrzeuge mit wassergefährdender Ladung – rechts einordnen", art: "richt", bild: "images/schilder/z422-25.svg" },
    { id: "z422-26", nr: "Z 422-26", name: "Radverkehr – hier rechts", art: "richt", bild: "images/schilder/z422-26.svg" },
    { id: "z422-27", nr: "Z 422-27", name: "Radverkehr – rechts einordnen", art: "richt", bild: "images/schilder/z422-27.svg" },
    { id: "z422-30", nr: "Z 422-30", name: "KFZ mit einer zulässigen Gesamtmasse über 3,5 t – geradeaus", art: "richt", bild: "images/schilder/z422-30.svg" },
    { id: "z422-32", nr: "Z 422-32", name: "Kennzeichnungspflichtige Fahrzeuge mit gefährlichen Gütern – geradeaus", art: "richt", bild: "images/schilder/z422-32.svg" },
    { id: "z422-34", nr: "Z 422-34", name: "Fahrzeuge mit wassergefährdender Ladung – geradeaus", art: "richt", bild: "images/schilder/z422-34.svg" },
    { id: "z422-36", nr: "Z 422-36", name: "Radverkehr – geradeaus", art: "richt", bild: "images/schilder/z422-36.svg" },
    { id: "z430-10", nr: "Z 430-10", name: "Wegweiser zur Autobahn – linksweisend", art: "richt", bild: "images/schilder/z430-10.svg" },
    { id: "z430-20", nr: "Z 430-20", name: "Wegweiser zur Autobahn – rechtsweisend", art: "richt", bild: "images/schilder/z430-20.svg" },
    { id: "z432-10", nr: "Z 432-10", name: "Pfeilwegweiser zu Zielen mit erheblicher Verkehrsbedeutung – linksweisend", art: "richt", bild: "images/schilder/z432-10.svg" },
    { id: "z432-20", nr: "Z 432-20", name: "Pfeilwegweiser zu Zielen mit erheblicher Verkehrsbedeutung – rechtsweisend", art: "richt", bild: "images/schilder/z432-20.svg" },
    { id: "z434-50", nr: "Z 434-50", name: "Tabellenwegweiser kompakte Form", art: "richt", bild: "images/schilder/z434-50.svg" },
    { id: "z434-51", nr: "Z 434-51", name: "Tabellenwegweiser teilaufgelöste Form", art: "richt", bild: "images/schilder/z434-51.svg" },
    { id: "z434-52", nr: "Z 434-52", name: "Tabellenwegweiser, aufgelöste Form (nur innerorts) mit Bundesstraßennummer", art: "richt", bild: "images/schilder/z434-52.svg" },
    { id: "z434-53", nr: "Z 434-53", name: "Tabellenwegweiser, aufgelöste Form (nur innerorts) ohne Bundesstraßennummer", art: "richt", bild: "images/schilder/z434-53.svg" },
    { id: "z437", nr: "Z 437", name: "Straßennamensschild", art: "richt", bild: "images/schilder/z437.svg" },
    { id: "z438", nr: "Z 438", name: "Vorwegweiser außerhalb von Autobahnen", art: "richt", bild: "images/schilder/z438.svg" },
    { id: "z439", nr: "Z 439", name: "Gegliederter Vorwegweiser außerhalb von Autobahnen", art: "richt", bild: "images/schilder/z439.svg" },
    { id: "z440", nr: "Z 440", name: "Vorwegweiser zur Autobahn", art: "richt", bild: "images/schilder/z440.svg" },
    { id: "z441", nr: "Z 441", name: "Gegliederter Vorwegweiser zur Autobahn", art: "richt", bild: "images/schilder/z441.svg" },
    { id: "z442-10", nr: "Z 442-10", name: "KFZ mit einer zulässigen Gesamtmasse über 3,5 t – linksweisend", art: "richt", bild: "images/schilder/z442-10.svg" },
    { id: "z442-11", nr: "Z 442-11", name: "Kennzeichnungspflichtige Fahrzeuge mit gefährlichen Gütern – linksweisend", art: "richt", bild: "images/schilder/z442-11.svg" },
    { id: "z442-12", nr: "Z 442-12", name: "Fahrzeuge mit wassergefährdender Ladung – linksweisend", art: "richt", bild: "images/schilder/z442-12.svg" },
    { id: "z442-13", nr: "Z 442-13", name: "Radverkehr – linksweisend", art: "richt", bild: "images/schilder/z442-13.svg" },
    { id: "z442-14", nr: "Z 442-14", name: "Vorwegweiser für Lastkraftwagen, im Kreisverkehr links", art: "richt", bild: "images/schilder/z442-14.svg" },
    { id: "z442-15", nr: "Z 442-15", name: "Vorwegweiser für kennzeichnungspflichtige Kraftfahrzeuge mit gefährlichen…", art: "richt", bild: "images/schilder/z442-15.svg" },
    { id: "z442-16", nr: "Z 442-16", name: "Vorwegweiser für Fahrzeuge mit wassergefährdender Ladung, im Kreisverkehr links", art: "richt", bild: "images/schilder/z442-16.svg" },
    { id: "z442-17", nr: "Z 442-17", name: "Vorwegweiser, für Fahrräder, im Kreisverkehr links", art: "richt", bild: "images/schilder/z442-17.svg" },
    { id: "z442-20", nr: "Z 442-20", name: "KFZ mit einer zulässigen Gesamtmasse über 3,5 t – rechtsweisend", art: "richt", bild: "images/schilder/z442-20.svg" },
    { id: "z442-21", nr: "Z 442-21", name: "Kennzeichnungspflichtige Fahrzeuge mit gefährlichen Gütern – rechtsweisend", art: "richt", bild: "images/schilder/z442-21.svg" },
    { id: "z442-22", nr: "Z 442-22", name: "Fahrzeuge mit wassergefährdender Ladung – rechtsweisend", art: "richt", bild: "images/schilder/z442-22.svg" },
    { id: "z442-23", nr: "Z 442-23", name: "Radverkehr – rechtsweisend", art: "richt", bild: "images/schilder/z442-23.svg" },
    { id: "z442-24", nr: "Z 442-24", name: "Vorwegweiser für Lastkraftwagen, im Kreisverkehr rechts", art: "richt", bild: "images/schilder/z442-24.svg" },
    { id: "z442-25", nr: "Z 442-25", name: "Vorwegweiser für kennzeichnungspflichtige Kraftfahrzeuge mit gefährlichen…", art: "richt", bild: "images/schilder/z442-25.svg" },
    { id: "z442-26", nr: "Z 442-26", name: "Vorwegweiser für Fahrzeuge mit wassergefährdender Ladung, im Kreisverkehr rechts", art: "richt", bild: "images/schilder/z442-26.svg" },
    { id: "z442-27", nr: "Z 442-27", name: "Vorwegweiser, für Fahrräder, im Kreisverkehr rechts", art: "richt", bild: "images/schilder/z442-27.svg" },
    { id: "z442-30", nr: "Z 442-30", name: "Vorwegweiser für Lastkraftwagen, im Kreisverkehr geradeaus", art: "richt", bild: "images/schilder/z442-30.svg" },
    { id: "z442-31", nr: "Z 442-31", name: "Vorwegweiser für kennzeichnungspflichtige Kraftfahrzeuge mit gefährlichen…", art: "richt", bild: "images/schilder/z442-31.svg" },
    { id: "z442-32", nr: "Z 442-32", name: "Vorwegweiser für Fahrzeuge mit wassergefährdender Ladung, im Kreisverkehr…", art: "richt", bild: "images/schilder/z442-32.svg" },
    { id: "z442-33", nr: "Z 442-33", name: "Vorwegweiser, für Fahrräder, im Kreisverkehr geradeaus", art: "richt", bild: "images/schilder/z442-33.svg" },
    { id: "z442-50", nr: "Z 442-50", name: "KFZ mit einer zulässigen Gesamtmasse über 3,5 t – ohne Pfeilsymbol", art: "richt", bild: "images/schilder/z442-50.svg" },
    { id: "z442-51", nr: "Z 442-51", name: "Kennzeichnungspflichtige Fahrzeuge mit gefährlichen Gütern – ohne Pfeilsymbol", art: "richt", bild: "images/schilder/z442-51.svg" },
    { id: "z442-52", nr: "Z 442-52", name: "Fahrzeuge mit wassergefährdender Ladung – ohne Pfeilsymbol", art: "richt", bild: "images/schilder/z442-52.svg" },
    { id: "z442-53", nr: "Z 442-53", name: "Radverkehr – ohne Pfeilsymbol", art: "richt", bild: "images/schilder/z442-53.svg" },
    { id: "z448", nr: "Z 448", name: "Ankündigungstafel", art: "richt", bild: "images/schilder/z448.svg" },
    { id: "z448-1", nr: "Z 448.1", name: "Autohof", art: "richt", bild: "images/schilder/z448-1.svg" },
    { id: "z448-50", nr: "Z 448-50", name: "Ankündigungstafel auf anderen Straßen außerhalb von Autobahnen", art: "richt", bild: "images/schilder/z448-50.svg" },
    { id: "z449", nr: "Z 449", name: "Vorwegweiser auf Autobahnen", art: "richt", bild: "images/schilder/z449.svg" },
    { id: "z449-50", nr: "Z 449-50", name: "Vorwegweiser auf anderen Straßen außerhalb von Autobahnen", art: "richt", bild: "images/schilder/z449-50.svg" },
    { id: "z450-50", nr: "Z 450-50", name: "Ankündigungsbake einstreifig (100 m)", art: "richt", bild: "images/schilder/z450-50.svg" },
    { id: "z450-51", nr: "Z 450-51", name: "Ankündigungsbake zweistreifig (200 m)", art: "richt", bild: "images/schilder/z450-51.svg" },
    { id: "z450-52", nr: "Z 450-52", name: "Ankündigungsbake dreistreifig (300 m)", art: "richt", bild: "images/schilder/z450-52.svg" },
    { id: "z450-53", nr: "Z 450-53", name: "Ankündigungsbake einstreifig (100 m, gelb)", art: "richt", bild: "images/schilder/z450-53.svg" },
    { id: "z450-54", nr: "Z 450-54", name: "Ankündigungsbake zweistreifig (200 m, gelb)", art: "richt", bild: "images/schilder/z450-54.svg" },
    { id: "z450-55", nr: "Z 450-55", name: "Ankündigungsbake dreistreifig (300 m, gelb)", art: "richt", bild: "images/schilder/z450-55.svg" },
    { id: "z453", nr: "Z 453", name: "Entfernungstafel", art: "richt", bild: "images/schilder/z453.svg" },
    { id: "z453-50", nr: "Z 453-50", name: "Entfernungstafel auf autobahnähnlich ausgebauten, zweibahnigen Straßen", art: "richt", bild: "images/schilder/z453-50.svg" },
    { id: "z454-10", nr: "Z 454-10", name: "Umleitungswegweiser, linksweisend", art: "richt", bild: "images/schilder/z454-10.svg" },
    { id: "z455-1-10", nr: "Z 455.1-10", name: "Ankündigung oder Fortsetzung der Umleitung, Vorankündigung links", art: "richt", bild: "images/schilder/z455-1-10.svg" },
    { id: "z455-1-11", nr: "Z 455.1-11", name: "Ankündigung oder Fortsetzung der Umleitung, hier links", art: "richt", bild: "images/schilder/z455-1-11.svg" },
    { id: "z455-1-12", nr: "Z 455.1-12", name: "Ankündigung oder Fortsetzung der Umleitung, links einordnen", art: "richt", bild: "images/schilder/z455-1-12.svg" },
    { id: "z455-1-13", nr: "Z 455.1-13", name: "Ankündigung oder Fortsetzung der Umleitung, im Kreisverkehr links", art: "richt", bild: "images/schilder/z455-1-13.svg" },
    { id: "z455-1-20", nr: "Z 455.1-20", name: "Ankündigung oder Fortsetzung der Umleitung, Vorankündigung rechts", art: "richt", bild: "images/schilder/z455-1-20.svg" },
    { id: "z455-1-21", nr: "Z 455.1-21", name: "Ankündigung oder Fortsetzung der Umleitung, hier rechts", art: "richt", bild: "images/schilder/z455-1-21.svg" },
    { id: "z455-1-22", nr: "Z 455.1-22", name: "Ankündigung oder Fortsetzung der Umleitung, rechts einordnen", art: "richt", bild: "images/schilder/z455-1-22.svg" },
    { id: "z455-1-23", nr: "Z 455.1-23", name: "Ankündigung oder Fortsetzung der Umleitung, im Kreisverkehr rechts", art: "richt", bild: "images/schilder/z455-1-23.svg" },
    { id: "z455-1-30", nr: "Z 455.1-30", name: "Ankündigung oder Fortsetzung der Umleitung, Vorankündigung geradeaus", art: "richt", bild: "images/schilder/z455-1-30.svg" },
    { id: "z455-1-31", nr: "Z 455.1-31", name: "Ankündigung oder Fortsetzung der Umleitung, im Kreisverkehr geradeaus", art: "richt", bild: "images/schilder/z455-1-31.svg" },
    { id: "z455-1-50", nr: "Z 455.1-50", name: "Ankündigung oder Fortsetzung der Umleitung, ohne Pfeilsymbol", art: "richt", bild: "images/schilder/z455-1-50.svg" },
    { id: "z455-2", nr: "Z 455.2", name: "Ende der Umleitung", art: "richt", bild: "images/schilder/z455-2.svg" },
    { id: "z457-2", nr: "Z 457.2", name: "Ende der Umleitung", art: "richt", bild: "images/schilder/z457-2.svg" },
    { id: "z458", nr: "Z 458", name: "Planskizze", art: "richt", bild: "images/schilder/z458.svg" },
    { id: "z460-10", nr: "Z 460-10", name: "Bedarfsumleitung, Vorankündigung links", art: "richt", bild: "images/schilder/z460-10.svg" },
    { id: "z460-11", nr: "Z 460-11", name: "Bedarfsumleitung, hier links", art: "richt", bild: "images/schilder/z460-11.svg" },
    { id: "z460-12", nr: "Z 460-12", name: "Bedarfsumleitung, links einordnen", art: "richt", bild: "images/schilder/z460-12.svg" },
    { id: "z460-13", nr: "Z 460-13", name: "Bedarfsumleitung im Kreisverkehr links", art: "richt", bild: "images/schilder/z460-13.svg" },
    { id: "z460-20", nr: "Z 460-20", name: "Bedarfsumleitung, Vorankündigung rechts", art: "richt", bild: "images/schilder/z460-20.svg" },
    { id: "z460-21", nr: "Z 460-21", name: "Bedarfsumleitung, hier rechts", art: "richt", bild: "images/schilder/z460-21.svg" },
    { id: "z460-22", nr: "Z 460-22", name: "Bedarfsumleitung, rechts einordnen", art: "richt", bild: "images/schilder/z460-22.svg" },
    { id: "z460-23", nr: "Z 460-23", name: "Bedarfsumleitung im Kreisverkehr rechts", art: "richt", bild: "images/schilder/z460-23.svg" },
    { id: "z460-30", nr: "Z 460-30", name: "Bedarfsumleitung, Vorankündigung geradeaus", art: "richt", bild: "images/schilder/z460-30.svg" },
    { id: "z460-31", nr: "Z 460-31", name: "Bedarfsumleitung im Kreisverkehr geradeaus", art: "richt", bild: "images/schilder/z460-31.svg" },
    { id: "z460-50", nr: "Z 460-50", name: "Bedarfsumleitung, ohne Pfeilsysmbol; neues Zeichen", art: "richt", bild: "images/schilder/z460-50.svg" },
    { id: "z466", nr: "Z 466", name: "Weiterführende Bedarfsumleitung", art: "richt", bild: "images/schilder/z466.svg" },
    { id: "z467-1-10", nr: "Z 467.1-10", name: "Umlenkungspfeil (Streckenempfehlung) linksweisend", art: "richt", bild: "images/schilder/z467-1-10.svg" },
    { id: "z467-1-20", nr: "Z 467.1-20", name: "Umlenkungspfeil (Streckenempfehlung) rechtsweisend", art: "richt", bild: "images/schilder/z467-1-20.svg" },
    { id: "z467-1-30", nr: "Z 467.1-30", name: "Umlenkungspfeil (Streckenempfehlung) geradeaus", art: "richt", bild: "images/schilder/z467-1-30.svg" },
    { id: "z467-2", nr: "Z 467.2", name: "Umlenkungspfeil Ende", art: "richt", bild: "images/schilder/z467-2.svg" },
    { id: "z501-10", nr: "Z 501-10", name: "Überleitungstafel – ohne Gegenverkehr – einstreifig nach links", art: "richt", bild: "images/schilder/z501-10.svg" },
    { id: "z501-11", nr: "Z 501-11", name: "Überleitungstafel – ohne Gegenverkehr – zweistreifig nach links", art: "richt", bild: "images/schilder/z501-11.svg" },
    { id: "z501-12", nr: "Z 501-12", name: "Überleitungstafel – ohne Gegenverkehr – dreistreifig nach links", art: "richt", bild: "images/schilder/z501-12.svg" },
    { id: "z501-13", nr: "Z 501-13", name: "Überleitungstafel – ohne Gegenverkehr – zweistreifig nach links, ein…", art: "richt", bild: "images/schilder/z501-13.svg" },
    { id: "z501-14", nr: "Z 501-14", name: "Überleitungstafel – ohne Gegenverkehr – dreistreifig nach links, ein…", art: "richt", bild: "images/schilder/z501-14.svg" },
    { id: "z501-15", nr: "Z 501-15", name: "Überleitungstafel – ohne Gegenverkehr – dreistreifig nach links, davon zwei…", art: "richt", bild: "images/schilder/z501-15.svg" },
    { id: "z501-16", nr: "Z 501-16", name: "Überleitungstafel – ohne Gegenverkehr – einstreifig nach links und…", art: "richt", bild: "images/schilder/z501-16.svg" },
    { id: "z501-17", nr: "Z 501-17", name: "Überleitungstafel – ohne Gegenverkehr – einstreifig nach links und…", art: "richt", bild: "images/schilder/z501-17.svg" },
    { id: "z501-18", nr: "Z 501-18", name: "Überleitungstafel – ohne Gegenverkehr – zweistreifig nach links und…", art: "richt", bild: "images/schilder/z501-18.svg" },
    { id: "z501-19", nr: "Z 501-19", name: "Zeichen 501–19 Überleitungstafel – ohne Gegenverkehr – vierstreifig, davon…", art: "richt", bild: "images/schilder/z501-19.svg" },
    { id: "z501-20", nr: "Z 501-20", name: "Überleitungstafel – ohne Gegenverkehr – einstreifig nach rechts", art: "richt", bild: "images/schilder/z501-20.svg" },
    { id: "z501-21", nr: "Z 501-21", name: "Überleitungstafel – ohne Gegenverkehr – zweistreifig nach rechts", art: "richt", bild: "images/schilder/z501-21.svg" },
    { id: "z501-22", nr: "Z 501-22", name: "Überleitungstafel – ohne Gegenverkehr – dreistreifig nach rechts", art: "richt", bild: "images/schilder/z501-22.svg" },
    { id: "z501-23", nr: "Z 501-23", name: "Überleitungstafel – ohne Gegenverkehr – zweistreifig nach rechts, ein…", art: "richt", bild: "images/schilder/z501-23.svg" },
    { id: "z501-24", nr: "Z 501-24", name: "Überleitungstafel – ohne Gegenverkehr – dreistreifig nach rechts, ein…", art: "richt", bild: "images/schilder/z501-24.svg" },
    { id: "z501-25", nr: "Z 501-25", name: "Überleitungstafel – ohne Gegenverkehr – dreistreifig nach rechts, davon zwei…", art: "richt", bild: "images/schilder/z501-25.svg" },
    { id: "z501-26", nr: "Z 501-26", name: "Überleitungstafel – ohne Gegenverkehr – einstreifig nach rechts und…", art: "richt", bild: "images/schilder/z501-26.svg" },
    { id: "z501-27", nr: "Z 501-27", name: "Überleitungstafel – ohne Gegenverkehr – einstreifig nach rechts und…", art: "richt", bild: "images/schilder/z501-27.svg" },
    { id: "z501-28", nr: "Z 501-28", name: "Überleitungstafel – ohne Gegenverkehr – zweistreifig nach rechts und…", art: "richt", bild: "images/schilder/z501-28.svg" },
    { id: "z501-29", nr: "Z 501-29", name: "Zeichen 501–29 Überleitungstafel – ohne Gegenverkehr – vierstreifig, davon…", art: "richt", bild: "images/schilder/z501-29.svg" },
    { id: "z501-50", nr: "Z 501-50", name: "Zeichen 501–50 Überleitungstafel – ohne Gegenverkehr – vierstreifig, davon…", art: "richt", bild: "images/schilder/z501-50.svg" },
    { id: "z501-51", nr: "Z 501-51", name: "Zeichen 501–51 Überleitungstafel – ohne Gegenverkehr – vierstreifig, davon…", art: "richt", bild: "images/schilder/z501-51.svg" },
    { id: "z501-52", nr: "Z 501-52", name: "Zeichen 501–52 Überleitungstafel – ohne Gegenverkehr – vierstreifig nach…", art: "richt", bild: "images/schilder/z501-52.svg" },
    { id: "z501-53", nr: "Z 501-53", name: "Zeichen 501–53 Überleitungstafel – ohne Gegenverkehr – vierstreifig nach…", art: "richt", bild: "images/schilder/z501-53.svg" },
    { id: "z501-54", nr: "Z 501-54", name: "Zeichen 501–54 Überleitungstafel – ohne Gegenverkehr – vierstreifig nach…", art: "richt", bild: "images/schilder/z501-54.svg" },
    { id: "z501-60", nr: "Z 501-60", name: "Zeichen 501–60 Überleitungstafel – ohne Gegenverkehr – vierstreifig, davon…", art: "richt", bild: "images/schilder/z501-60.svg" },
    { id: "z501-61", nr: "Z 501-61", name: "Zeichen 501–61 Überleitungstafel – ohne Gegenverkehr – vierstreifig, davon…", art: "richt", bild: "images/schilder/z501-61.svg" },
    { id: "z501-62", nr: "Z 501-62", name: "Zeichen 501–62 Überleitungstafel – ohne Gegenverkehr – vierstreifig nach…", art: "richt", bild: "images/schilder/z501-62.svg" },
    { id: "z501-63", nr: "Z 501-63", name: "Zeichen 501–63 Überleitungstafel – ohne Gegenverkehr – vierstreifig nach…", art: "richt", bild: "images/schilder/z501-63.svg" },
    { id: "z501-64", nr: "Z 501-64", name: "Zeichen 501–64 Überleitungstafel – ohne Gegenverkehr – vierstreifig nach…", art: "richt", bild: "images/schilder/z501-64.svg" },
    { id: "z501-70", nr: "Z 501-70", name: "Zeichen 501–70 Überleitungstafel – ohne Gegenverkehr – zweistreifig, davon…", art: "richt", bild: "images/schilder/z501-70.svg" },
    { id: "z501-71", nr: "Z 501-71", name: "Zeichen 501–71 Überleitungstafel – ohne Gegenverkehr – dreistreifig, davon…", art: "richt", bild: "images/schilder/z501-71.svg" },
    { id: "z501-72", nr: "Z 501-72", name: "Zeichen 501–72 Überleitungstafel – ohne Gegenverkehr – dreistreifig, davon…", art: "richt", bild: "images/schilder/z501-72.svg" },
    { id: "z501-73", nr: "Z 501-73", name: "Zeichen 501–73 Überleitungstafel – ohne Gegenverkehr – vierstreifig, davon…", art: "richt", bild: "images/schilder/z501-73.svg" },
    { id: "z501-74", nr: "Z 501-74", name: "Zeichen 501–74 Überleitungstafel – ohne Gegenverkehr – vierstreifig, davon…", art: "richt", bild: "images/schilder/z501-74.svg" },
    { id: "z501-75", nr: "Z 501-75", name: "Zeichen 501–75 Überleitungstafel – ohne Gegenverkehr – vierstreifig, davon…", art: "richt", bild: "images/schilder/z501-75.svg" },
    { id: "z501-80", nr: "Z 501-80", name: "Zeichen 501–80 Überleitungstafel – ohne Gegenverkehr – zweistreifig, davon…", art: "richt", bild: "images/schilder/z501-80.svg" },
    { id: "z501-81", nr: "Z 501-81", name: "Zeichen 501–81 Überleitungstafel – ohne Gegenverkehr – dreistreifig, davon…", art: "richt", bild: "images/schilder/z501-81.svg" },
    { id: "z501-82", nr: "Z 501-82", name: "Zeichen 501–82 Überleitungstafel – ohne Gegenverkehr – dreistreifig, davon…", art: "richt", bild: "images/schilder/z501-82.svg" },
    { id: "z501-83", nr: "Z 501-83", name: "Zeichen 501–83 Überleitungstafel – ohne Gegenverkehr – vierstreifig, davon…", art: "richt", bild: "images/schilder/z501-83.svg" },
    { id: "z501-84", nr: "Z 501-84", name: "Zeichen 501–84 Überleitungstafel – ohne Gegenverkehr – vierstreifig, davon…", art: "richt", bild: "images/schilder/z501-84.svg" },
    { id: "z501-85", nr: "Z 501-85", name: "Zeichen 501–85 Überleitungstafel – ohne Gegenverkehr – vierstreifig, davon…", art: "richt", bild: "images/schilder/z501-85.svg" },
    { id: "z505-11", nr: "Z 505-11", name: "Überleitungstafel – ohne Gegenverkehr und mit integriertem Zeichen 264 –…", art: "richt", bild: "images/schilder/z505-11.svg" },
    { id: "z505-12", nr: "Z 505-12", name: "Überleitungstafel – ohne Gegenverkehr und mit integriertem Zeichen 264 –…", art: "richt", bild: "images/schilder/z505-12.svg" },
    { id: "z505-21", nr: "Z 505-21", name: "Überleitungstafel – ohne Gegenverkehr und mit integriertem Zeichen 264 –…", art: "richt", bild: "images/schilder/z505-21.svg" },
    { id: "z505-22", nr: "Z 505-22", name: "Überleitungstafel – ohne Gegenverkehr und mit integriertem Zeichen 264 –…", art: "richt", bild: "images/schilder/z505-22.svg" },
    { id: "z511-10", nr: "Z 511-10", name: "Verschwenkungstafel – ohne Gegenverkehr – einstreifig nach links", art: "richt", bild: "images/schilder/z511-10.svg" },
    { id: "z511-11", nr: "Z 511-11", name: "Verschwenkungstafel – ohne Gegenverkehr – zweistreifig nach links", art: "richt", bild: "images/schilder/z511-11.svg" },
    { id: "z511-12", nr: "Z 511-12", name: "Verschwenkungstafel – ohne Gegenverkehr – dreistreifig nach links", art: "richt", bild: "images/schilder/z511-12.svg" },
    { id: "z511-13", nr: "Z 511-13", name: "Zeichen 511–13 Verschwenkungstafel – ohne Gegenverkehr – vierstreifig nach links", art: "richt", bild: "images/schilder/z511-13.svg" },
    { id: "z511-20", nr: "Z 511-20", name: "Verschwenkungstafel – ohne Gegenverkehr – einstreifig nach rechts", art: "richt", bild: "images/schilder/z511-20.svg" },
    { id: "z511-21", nr: "Z 511-21", name: "Verschwenkungstafel – ohne Gegenverkehr – zweistreifig nach rechts", art: "richt", bild: "images/schilder/z511-21.svg" },
    { id: "z511-22", nr: "Z 511-22", name: "Verschwenkungstafel – ohne Gegenverkehr – dreistreifig nach rechts", art: "richt", bild: "images/schilder/z511-22.svg" },
    { id: "z511-23", nr: "Z 511-23", name: "Zeichen 511–23 Verschwenkungstafel – ohne Gegenverkehr – vierstreifig nach…", art: "richt", bild: "images/schilder/z511-23.svg" },
    { id: "z511-25", nr: "Z 511-25", name: "Verschwenkungstafel – ohne Gegenverkehr – einstreifige Verschwenkung auf den…", art: "richt", bild: "images/schilder/z511-25.svg" },
    { id: "z511-26", nr: "Z 511-26", name: "Verschwenkungstafel – ohne Gegenverkehr – zweistreifige Verschwenkung,…", art: "richt", bild: "images/schilder/z511-26.svg" },
    { id: "z511-27", nr: "Z 511-27", name: "Zeichen 511–27 Verschwenkungstafel – ohne Gegenverkehr – dreistreifige…", art: "richt", bild: "images/schilder/z511-27.svg" },
    { id: "z511-28", nr: "Z 511-28", name: "Zeichen 511–28 Verschwenkungstafel – ohne Gegenverkehr – vierstreifige…", art: "richt", bild: "images/schilder/z511-28.svg" },
    { id: "z512-10", nr: "Z 512-10", name: "Zeichen 512–10 Verschwenkungstafel – mit Gegenverkehr – Verschwenkung nach…", art: "richt", bild: "images/schilder/z512-10.svg" },
    { id: "z512-11", nr: "Z 512-11", name: "Zeichen 512–11 Verschwenkungstafel – mit Gegenverkehr – Verschwenkung nach…", art: "richt", bild: "images/schilder/z512-11.svg" },
    { id: "z512-12", nr: "Z 512-12", name: "Zeichen 512–12 Verschwenkungstafel – mit Gegenverkehr – Verschwenkung nach…", art: "richt", bild: "images/schilder/z512-12.svg" },
    { id: "z512-20", nr: "Z 512-20", name: "Zeichen 512–20 Verschwenkungstafel – mit Gegenverkehr – Verschwenkung nach…", art: "richt", bild: "images/schilder/z512-20.svg" },
    { id: "z512-21", nr: "Z 512-21", name: "Zeichen 512–21 Verschwenkungstafel – mit Gegenverkehr – Verschwenkung nach…", art: "richt", bild: "images/schilder/z512-21.svg" },
    { id: "z512-22", nr: "Z 512-22", name: "Zeichen 512–22 Verschwenkungstafel – mit Gegenverkehr – Verschwenkung nach…", art: "richt", bild: "images/schilder/z512-22.svg" },
    { id: "z513-10", nr: "Z 513-10", name: "Verschwenkungstafel kurze Verschwenkung – ohne Gegenverkehr – einstreifig…", art: "richt", bild: "images/schilder/z513-10.svg" },
    { id: "z513-11", nr: "Z 513-11", name: "Verschwenkungstafel kurze Verschwenkung – ohne Gegenverkehr – zweistreifig…", art: "richt", bild: "images/schilder/z513-11.svg" },
    { id: "z513-12", nr: "Z 513-12", name: "Zeichen 513–12 Verschwenkungstafel, kurze Verschwenkung – ohne Gegenverkehr…", art: "richt", bild: "images/schilder/z513-12.svg" },
    { id: "z513-13", nr: "Z 513-13", name: "Zeichen 513–13 Verschwenkungstafel, kurze Verschwenkung – ohne Gegenverkehr…", art: "richt", bild: "images/schilder/z513-13.svg" },
    { id: "z513-14", nr: "Z 513-14", name: "Zeichen 513–14 Verschwenkungstafel, kurze Verschwenkung – ohne Gegenverkehr…", art: "richt", bild: "images/schilder/z513-14.svg" },
    { id: "z513-20", nr: "Z 513-20", name: "Verschwenkungstafel; kurze Verschwenkung – ohne Gegenverkehr – einstreifig…", art: "richt", bild: "images/schilder/z513-20.svg" },
    { id: "z513-21", nr: "Z 513-21", name: "Verschwenkungstafel kurze Verschwenkung – ohne Gegenverkehr – zweistreifig…", art: "richt", bild: "images/schilder/z513-21.svg" },
    { id: "z513-22", nr: "Z 513-22", name: "Zeichen 513–22 Verschwenkungstafel, kurze Verschwenkung – ohne Gegenverkehr…", art: "richt", bild: "images/schilder/z513-22.svg" },
    { id: "z513-23", nr: "Z 513-23", name: "Zeichen 513–23 Verschwenkungstafel, kurze Verschwenkung – ohne Gegenverkehr…", art: "richt", bild: "images/schilder/z513-23.svg" },
    { id: "z513-24", nr: "Z 513-24", name: "Zeichen 513–24 Verschwenkungstafel, kurze Verschwenkung – ohne Gegenverkehr…", art: "richt", bild: "images/schilder/z513-24.svg" },
    { id: "z514-10", nr: "Z 514-10", name: "Verschwenkungstafel kurze Verschwenkung – mit Gegenverkehr – einstreifig…", art: "richt", bild: "images/schilder/z514-10.svg" },
    { id: "z514-11", nr: "Z 514-11", name: "Zeichen 514–11 Verschwenkungstafel, kurze Verschwenkung – mit Gegenverkehr –…", art: "richt", bild: "images/schilder/z514-11.svg" },
    { id: "z514-12", nr: "Z 514-12", name: "Zeichen 514–12 Verschwenkungstafel, kurze Verschwenkung – mit Gegenverkehr –…", art: "richt", bild: "images/schilder/z514-12.svg" },
    { id: "z514-13", nr: "Z 514-13", name: "Zeichen 514–13 Verschwenkungstafel, kurze Verschwenkung – mit Gegenverkehr –…", art: "richt", bild: "images/schilder/z514-13.svg" },
    { id: "z514-14", nr: "Z 514-14", name: "Zeichen 514–14 Verschwenkungstafel, kurze Verschwenkung – mit Gegenverkehr –…", art: "richt", bild: "images/schilder/z514-14.svg" },
    { id: "z514-15", nr: "Z 514-15", name: "Zeichen 514–15 Verschwenkungstafel, kurze Verschwenkung – mit Gegenverkehr –…", art: "richt", bild: "images/schilder/z514-15.svg" },
    { id: "z514-16", nr: "Z 514-16", name: "Zeichen 514–16 Verschwenkungstafel, kurze Verschwenkung – mit Gegenverkehr –…", art: "richt", bild: "images/schilder/z514-16.svg" },
    { id: "z514-17", nr: "Z 514-17", name: "Zeichen 514–17 Verschwenkungstafel, kurze Verschwenkung – mit Gegenverkehr –…", art: "richt", bild: "images/schilder/z514-17.svg" },
    { id: "z514-18", nr: "Z 514-18", name: "Zeichen 514–18 Verschwenkungstafel, kurze Verschwenkung – mit Gegenverkehr –…", art: "richt", bild: "images/schilder/z514-18.svg" },
    { id: "z514-20", nr: "Z 514-20", name: "Verschwenkungstafel kurze Verschwenkung – mit Gegenverkehr – einstreifig…", art: "richt", bild: "images/schilder/z514-20.svg" },
    { id: "z514-21", nr: "Z 514-21", name: "Zeichen 514–21 Verschwenkungstafel, kurze Verschwenkung – mit Gegenverkehr –…", art: "richt", bild: "images/schilder/z514-21.svg" },
    { id: "z514-22", nr: "Z 514-22", name: "Zeichen 514–22 Verschwenkungstafel, kurze Verschwenkung – mit Gegenverkehr –…", art: "richt", bild: "images/schilder/z514-22.svg" },
    { id: "z514-23", nr: "Z 514-23", name: "Zeichen 514–23 Verschwenkungstafel, kurze Verschwenkung – mit Gegenverkehr –…", art: "richt", bild: "images/schilder/z514-23.svg" },
    { id: "z514-24", nr: "Z 514-24", name: "Zeichen 514–24 Verschwenkungstafel, kurze Verschwenkung – mit Gegenverkehr –…", art: "richt", bild: "images/schilder/z514-24.svg" },
    { id: "z514-25", nr: "Z 514-25", name: "Zeichen 514–25 Verschwenkungstafel, kurze Verschwenkung – mit Gegenverkehr –…", art: "richt", bild: "images/schilder/z514-25.svg" },
    { id: "z514-26", nr: "Z 514-26", name: "Zeichen 514–26 Verschwenkungstafel, kurze Verschwenkung – mit Gegenverkehr –…", art: "richt", bild: "images/schilder/z514-26.svg" },
    { id: "z514-27", nr: "Z 514-27", name: "Zeichen 514–27 Verschwenkungstafel, kurze Verschwenkung – mit Gegenverkehr –…", art: "richt", bild: "images/schilder/z514-27.svg" },
    { id: "z514-28", nr: "Z 514-28", name: "Zeichen 514–28 Verschwenkungstafel, kurze Verschwenkung – mit Gegenverkehr –…", art: "richt", bild: "images/schilder/z514-28.svg" },
    { id: "z515-11", nr: "Z 515-11", name: "Verschwenkungstafel – ohne Gegenverkehr mit integriertem Zeichen 264 StVO –…", art: "richt", bild: "images/schilder/z515-11.svg" },
    { id: "z515-12", nr: "Z 515-12", name: "Verschwenkungstafel – ohne Gegenverkehr mit integriertem Zeichen 264 StVO –…", art: "richt", bild: "images/schilder/z515-12.svg" },
    { id: "z515-21", nr: "Z 515-21", name: "Verschwenkungstafel – ohne Gegenverkehr mit integriertem Zeichen 264 StVO –…", art: "richt", bild: "images/schilder/z515-21.svg" },
    { id: "z515-22", nr: "Z 515-22", name: "Verschwenkungstafel – ohne Gegenverkehr mit integriertem Zeichen 264 StVO –…", art: "richt", bild: "images/schilder/z515-22.svg" },
    { id: "z521-30", nr: "Z 521-30", name: "Fahrstreifentafel – ohne Gegenverkehr – zweistreifig in Fahrtrichtung", art: "richt", bild: "images/schilder/z521-30.svg" },
    { id: "z521-31", nr: "Z 521-31", name: "Fahrstreifentafel – ohne Gegenverkehr – dreistreifig in Fahrtrichtung", art: "richt", bild: "images/schilder/z521-31.svg" },
    { id: "z521-32", nr: "Z 521-32", name: "Fahrstreifentafel – ohne Gegenverkehr – vierstreifig in Fahrtrichtung", art: "richt", bild: "images/schilder/z521-32.svg" },
    { id: "z521-33", nr: "Z 521-33", name: "Fahrstreifentafel – ohne Gegenverkehr – fünfstreifig in Fahrtrichtung", art: "richt", bild: "images/schilder/z521-33.svg" },
    { id: "z522-30", nr: "Z 522-30", name: "Fahrstreifentafel – mit Gegenverkehr – einstreifig in Fahrtrichtung und…", art: "richt", bild: "images/schilder/z522-30.svg" },
    { id: "z522-31", nr: "Z 522-31", name: "Fahrstreifentafel – mit Gegenverkehr – zweistreifig in Fahrtrichtung und…", art: "richt", bild: "images/schilder/z522-31.svg" },
    { id: "z522-32", nr: "Z 522-32", name: "Fahrstreifentafel – mit Gegenverkehr – einstreifig in Fahrtrichtung und…", art: "richt", bild: "images/schilder/z522-32.svg" },
    { id: "z522-33", nr: "Z 522-33", name: "Fahrstreifentafel – mit Gegenverkehr – zweistreifig in Fahrtrichtung und…", art: "richt", bild: "images/schilder/z522-33.svg" },
    { id: "z522-34", nr: "Z 522-34", name: "Fahrstreifentafel – mit Gegenverkehr – dreistreifig in Fahrtrichtung und…", art: "richt", bild: "images/schilder/z522-34.svg" },
    { id: "z522-35", nr: "Z 522-35", name: "Fahrstreifentafel – mit Gegenverkehr – zweistreifig in Fahrtrichtung und…", art: "richt", bild: "images/schilder/z522-35.svg" },
    { id: "z522-36", nr: "Z 522-36", name: "Fahrstreifentafel – mit Gegenverkehr – dreistreifig in Fahrtrichtung und…", art: "richt", bild: "images/schilder/z522-36.svg" },
    { id: "z522-37", nr: "Z 522-37", name: "Fahrstreifentafel – mit Gegenverkehr – dreistreifig in Fahrtrichtung und…", art: "richt", bild: "images/schilder/z522-37.svg" },
    { id: "z522-38", nr: "Z 522-38", name: "Fahrstreifentafel – mit Gegenverkehr – einstreifig in Fahrtrichtung und…", art: "richt", bild: "images/schilder/z522-38.svg" },
    { id: "z523-30", nr: "Z 523-30", name: "Fahrstreifentafel – ohne Gegenverkehr mit integriertem Zeichen 274 –…", art: "richt", bild: "images/schilder/z523-30.svg" },
    { id: "z523-31", nr: "Z 523-31", name: "Fahrstreifentafel – ohne Gegenverkehr mit integriertem Zeichen 274 –…", art: "richt", bild: "images/schilder/z523-31.svg" },
    { id: "z524-30", nr: "Z 524-30", name: "Fahrstreifentafel – ohne Gegenverkehr mit integriertem Zeichen 253 –…", art: "richt", bild: "images/schilder/z524-30.svg" },
    { id: "z524-31", nr: "Z 524-31", name: "Fahrstreifentafel – ohne Gegenverkehr mit integriertem Zeichen 253 –…", art: "richt", bild: "images/schilder/z524-31.svg" },
    { id: "z524-32", nr: "Z 524-32", name: "Fahrstreifentafel – ohne Gegenverkehr mit integriertem Zeichen 253 –…", art: "richt", bild: "images/schilder/z524-32.svg" },
    { id: "z524-33", nr: "Z 524-33", name: "Fahrstreifentafel – ohne Gegenverkehr mit integriertem Zeichen 253 –…", art: "richt", bild: "images/schilder/z524-33.svg" },
    { id: "z525-31", nr: "Z 525-31", name: "Fahrstreifentafel – ohne Gegenverkehr mit integriertem Zeichen 275 –…", art: "richt", bild: "images/schilder/z525-31.svg" },
    { id: "z526-31", nr: "Z 526-31", name: "Fahrstreifentafel – mit Gegenverkehr und mit integriertem Zeichen 275 –…", art: "richt", bild: "images/schilder/z526-31.svg" },
    { id: "z526-33", nr: "Z 526-33", name: "Fahrstreifentafel – mit Gegenverkehr und mit integriertem Zeichen 275 –…", art: "richt", bild: "images/schilder/z526-33.svg" },
    { id: "z527-30", nr: "Z 527-30", name: "Zeichen 527–30 Fahrstreifentafel – ohne Gegenverkehr mit integriertem…", art: "richt", bild: "images/schilder/z527-30.svg" },
    { id: "z527-31", nr: "Z 527-31", name: "Zeichen 527–31 Fahrstreifentafel – ohne Gegenverkehr mit integriertem…", art: "richt", bild: "images/schilder/z527-31.svg" },
    { id: "z528-30", nr: "Z 528-30", name: "Zeichen 528–30 Fahrstreifentafel – ohne Gegenverkehr mit integriertem…", art: "richt", bild: "images/schilder/z528-30.svg" },
    { id: "z528-31", nr: "Z 528-31", name: "Zeichen 528–31 Fahrstreifentafel – ohne Gegenverkehr mit integriertem…", art: "richt", bild: "images/schilder/z528-31.svg" },
    { id: "z529-30", nr: "Z 529-30", name: "Zeichen 529–30 Fahrstreifentafel – ohne Gegenverkehr mit integriertem…", art: "richt", bild: "images/schilder/z529-30.svg" },
    { id: "z529-31", nr: "Z 529-31", name: "Zeichen 529–31 Fahrstreifentafel – ohne Gegenverkehr mit integriertem…", art: "richt", bild: "images/schilder/z529-31.svg" },
    { id: "z531-10", nr: "Z 531-10", name: "Einengungstafel – ohne Gegenverkehr – Einzug rechts, noch 1 Fahrstreifen", art: "richt", bild: "images/schilder/z531-10.svg" },
    { id: "z531-11", nr: "Z 531-11", name: "Einengungstafel – ohne Gegenverkehr – Einzug rechts, noch 2 Fahrstreifen", art: "richt", bild: "images/schilder/z531-11.svg" },
    { id: "z531-12", nr: "Z 531-12", name: "Einengungstafel – ohne Gegenverkehr – Einzug rechts, noch 3 Fahrstreifen", art: "richt", bild: "images/schilder/z531-12.svg" },
    { id: "z531-13", nr: "Z 531-13", name: "Einengungstafel – ohne Gegenverkehr – Einzug rechts, noch 4 Fahrstreifen", art: "richt", bild: "images/schilder/z531-13.svg" },
    { id: "z531-14", nr: "Z 531-14", name: "Zeichen 531–14 Einengungstafel – ohne Gegenverkehr – Einzug rechts, von 3…", art: "richt", bild: "images/schilder/z531-14.svg" },
    { id: "z531-15", nr: "Z 531-15", name: "Zeichen 531–15 Einengungstafel – ohne Gegenverkehr – Einzug rechts, von 4…", art: "richt", bild: "images/schilder/z531-15.svg" },
    { id: "z531-16", nr: "Z 531-16", name: "Zeichen 531–16 Einengungstafel – ohne Gegenverkehr – Einzug rechts, von 5…", art: "richt", bild: "images/schilder/z531-16.svg" },
    { id: "z531-20", nr: "Z 531-20", name: "Einengungstafel – ohne Gegenverkehr – Einzug links, noch 1 Fahrstreifen", art: "richt", bild: "images/schilder/z531-20.svg" },
    { id: "z531-21", nr: "Z 531-21", name: "Einengungstafel – ohne Gegenverkehr – Einzug links, noch 2 Fahrstreifen", art: "richt", bild: "images/schilder/z531-21.svg" },
    { id: "z531-22", nr: "Z 531-22", name: "Einengungstafel – ohne Gegenverkehr – Einzug links, noch 3 Fahrstreifen", art: "richt", bild: "images/schilder/z531-22.svg" },
    { id: "z531-23", nr: "Z 531-23", name: "Einengungstafel – ohne Gegenverkehr – Einzug links, noch 4 Fahrstreifen", art: "richt", bild: "images/schilder/z531-23.svg" },
    { id: "z531-24", nr: "Z 531-24", name: "Zeichen 531–24 Einengungstafel – ohne Gegenverkehr – Einzug links, von 3 auf…", art: "richt", bild: "images/schilder/z531-24.svg" },
    { id: "z531-25", nr: "Z 531-25", name: "Zeichen 531–25 Einengungstafel – ohne Gegenverkehr – Einzug links, von 4 auf…", art: "richt", bild: "images/schilder/z531-25.svg" },
    { id: "z531-26", nr: "Z 531-26", name: "Zeichen 531–26 Einengungstafel – ohne Gegenverkehr – Einzug links, von 5 auf…", art: "richt", bild: "images/schilder/z531-26.svg" },
    { id: "z532-10", nr: "Z 532-10", name: "Einengungstafel – mit Gegenverkehr – Einzug rechts, noch 1 Fahrstreifen und…", art: "richt", bild: "images/schilder/z532-10.svg" },
    { id: "z532-20", nr: "Z 532-20", name: "Einengungstafel – mit Gegenverkehr – Einzug links, noch 1 Fahrstreifen und 1…", art: "richt", bild: "images/schilder/z532-20.svg" },
    { id: "z532-21", nr: "Z 532-21", name: "Einengungstafel – mit Gegenverkehr – Einzug links, noch 1 Fahrstreifen und 2…", art: "richt", bild: "images/schilder/z532-21.svg" },
    { id: "z533-20", nr: "Z 533-20", name: "Trennungstafel – ohne Gegenverkehr – zweistreifig durchgehend und…", art: "richt", bild: "images/schilder/z533-20.svg" },
    { id: "z533-21", nr: "Z 533-21", name: "Trennungstafel – ohne Gegenverkehr – dreistreifig durchgehend und…", art: "richt", bild: "images/schilder/z533-21.svg" },
    { id: "z533-22", nr: "Z 533-22", name: "Trennungstafel – ohne Gegenverkehr – zweistreifig durchgehend und…", art: "richt", bild: "images/schilder/z533-22.svg" },
    { id: "z533-23", nr: "Z 533-23", name: "Zeichen 533–23 Trennungstafel – ohne Gegenverkehr – dreistreifig durchgehend…", art: "richt", bild: "images/schilder/z533-23.svg" },
    { id: "z533-24", nr: "Z 533-24", name: "Zeichen 533–24 Trennungstafel – ohne Gegenverkehr – vierstreifig durchgehend…", art: "richt", bild: "images/schilder/z533-24.svg" },
    { id: "z533-25", nr: "Z 533-25", name: "Zeichen 533–25 Trennungstafel – ohne Gegenverkehr – vierstreifig durchgehend…", art: "richt", bild: "images/schilder/z533-25.svg" },
    { id: "z533-26", nr: "Z 533-26", name: "Zeichen 533–26 Trennungstafel – ohne Gegenverkehr – vierstreifig durchgehend…", art: "richt", bild: "images/schilder/z533-26.svg" },
    { id: "z533-27", nr: "Z 533-27", name: "Zeichen 533–27 Trennungstafel – ohne Gegenverkehr – fünfstreifig durchgehend…", art: "richt", bild: "images/schilder/z533-27.svg" },
    { id: "z533-28", nr: "Z 533-28", name: "Zeichen 533–28 Trennungstafel – ohne Gegenverkehr – fünfstreifig durchgehend…", art: "richt", bild: "images/schilder/z533-28.svg" },
    { id: "z533-29", nr: "Z 533-29", name: "Zeichen 533–29 Trennungstafel – ohne Gegenverkehr – fünfstreifig durchgehend…", art: "richt", bild: "images/schilder/z533-29.svg" },
    { id: "z533-60", nr: "Z 533-60", name: "Zeichen 533–60 Trennungstafel – ohne Gegenverkehr – zweistreifig durchgehend…", art: "richt", bild: "images/schilder/z533-60.svg" },
    { id: "z533-61", nr: "Z 533-61", name: "Zeichen 533–61 Trennungstafel – ohne Gegenverkehr – dreistreifig durchgehend…", art: "richt", bild: "images/schilder/z533-61.svg" },
    { id: "z533-62", nr: "Z 533-62", name: "Zeichen 533–62 Trennungstafel – ohne Gegenverkehr – vierstreifig durchgehend…", art: "richt", bild: "images/schilder/z533-62.svg" },
    { id: "z533-63", nr: "Z 533-63", name: "Zeichen 533–63 Trennungstafel – ohne Gegenverkehr – fünfstreifig durchgehend…", art: "richt", bild: "images/schilder/z533-63.svg" },
    { id: "z535-11", nr: "Z 535-11", name: "Einengungstafel – ohne Gegenverkehr mit integriertem Zeichen 279 StVO;…", art: "richt", bild: "images/schilder/z535-11.svg" },
    { id: "z535-21", nr: "Z 535-21", name: "Einengungstafel – ohne Gegenverkehr mit integriertem Zeichen 279 StVO;…", art: "richt", bild: "images/schilder/z535-21.svg" },
    { id: "z536-20", nr: "Z 536-20", name: "Einengungstafel – ohne Gegenverkehr mit integriertem Zeichen 279 – Einzug…", art: "richt", bild: "images/schilder/z536-20.svg" },
    { id: "z536-21", nr: "Z 536-21", name: "Einengungstafel – ohne Gegenverkehr mit integriertem Zeichen 279 – Einzug…", art: "richt", bild: "images/schilder/z536-21.svg" },
    { id: "z537-30", nr: "Z 537-30", name: "Fahrstreifentafel – ohne Gegenverkehr mit integriertem Zeichen 278 –…", art: "richt", bild: "images/schilder/z537-30.svg" },
    { id: "z537-31", nr: "Z 537-31", name: "Fahrstreifentafel – ohne Gegenverkehr mit integriertem Zeichen 278 –…", art: "richt", bild: "images/schilder/z537-31.svg" },
    { id: "z538-30", nr: "Z 538-30", name: "Zeichen 538–30 Fahrstreifentafel – ohne Gegenverkehr mit integriertem…", art: "richt", bild: "images/schilder/z538-30.svg" },
    { id: "z538-31", nr: "Z 538-31", name: "Zeichen 538–31 Fahrstreifentafel – ohne Gegenverkehr mit integriertem…", art: "richt", bild: "images/schilder/z538-31.svg" },
    { id: "z541-10", nr: "Z 541-10", name: "Aufweitungstafel – ohne Gegenverkehr – 1-streifig plus Fahrstreifen links", art: "richt", bild: "images/schilder/z541-10.svg" },
    { id: "z541-11", nr: "Z 541-11", name: "Aufweitungstafel – ohne Gegenverkehr – 2-streifig plus Fahrstreifen links", art: "richt", bild: "images/schilder/z541-11.svg" },
    { id: "z541-12", nr: "Z 541-12", name: "Zeichen 541–12 Aufleitungstafel – ohne Gegenverkehr – dreistreifig plus…", art: "richt", bild: "images/schilder/z541-12.svg" },
    { id: "z541-13", nr: "Z 541-13", name: "Zeichen 541–13 Aufleitungstafel – ohne Gegenverkehr – vierstreifig plus…", art: "richt", bild: "images/schilder/z541-13.svg" },
    { id: "z541-20", nr: "Z 541-20", name: "Aufweitungstafel – ohne Gegenverkehr – 1-streifig plus Fahrstreifen rechts", art: "richt", bild: "images/schilder/z541-20.svg" },
    { id: "z541-21", nr: "Z 541-21", name: "Aufweitungstafel – ohne Gegenverkehr – 2-streifig plus Fahrstreifen rechts", art: "richt", bild: "images/schilder/z541-21.svg" },
    { id: "z541-22", nr: "Z 541-22", name: "Zeichen 541–22 Aufleitungstafel – ohne Gegenverkehr – dreistreifig plus…", art: "richt", bild: "images/schilder/z541-22.svg" },
    { id: "z541-23", nr: "Z 541-23", name: "Zeichen 541–23 Aufleitungstafel – ohne Gegenverkehr – vierstreifig plus…", art: "richt", bild: "images/schilder/z541-23.svg" },
    { id: "z542-10", nr: "Z 542-10", name: "Aufweitungstafel – mit Gegenverkehr; 1-streifig plus Fahrstreifen links und…", art: "richt", bild: "images/schilder/z542-10.svg" },
    { id: "z542-11", nr: "Z 542-11", name: "Aufweitungstafel – mit Gegenverkehr; 1-streifig plus Fahrstreifen links und…", art: "richt", bild: "images/schilder/z542-11.svg" },
    { id: "z542-12", nr: "Z 542-12", name: "Zeichen 542–12 Aufleitungstafel – mit Gegenverkehr – zweistreifig plus…", art: "richt", bild: "images/schilder/z542-12.svg" },
    { id: "z542-13", nr: "Z 542-13", name: "Zeichen 542–13 Aufleitungstafel – mit Gegenverkehr – zweistreifig plus…", art: "richt", bild: "images/schilder/z542-13.svg" },
    { id: "z542-14", nr: "Z 542-14", name: "Zeichen 542–14 Aufleitungstafel – mit Gegenverkehr – einstreifig plus…", art: "richt", bild: "images/schilder/z542-14.svg" },
    { id: "z542-15", nr: "Z 542-15", name: "Zeichen 542–15 Aufleitungstafel – mit Gegenverkehr – zweistreifig plus…", art: "richt", bild: "images/schilder/z542-15.svg" },
    { id: "z545-11", nr: "Z 545-11", name: "Aufweitungstafel – ohne Gegenverkehr mit integriertem Zeichen 275 –…", art: "richt", bild: "images/schilder/z545-11.svg" },
    { id: "z546-10", nr: "Z 546-10", name: "Aufweitungstafel – mit Gegenverkehr mit integriertem Zeichen 275 –…", art: "richt", bild: "images/schilder/z546-10.svg" },
    { id: "z546-11", nr: "Z 546-11", name: "Aufweitungstafel – mit Gegenverkehr mit integriertem Zeichen 275 –…", art: "richt", bild: "images/schilder/z546-11.svg" },
    { id: "z550-20", nr: "Z 550-20", name: "Zusammenführungstafel – an durchgehender Strecke – einstreifig plus 1…", art: "richt", bild: "images/schilder/z550-20.svg" },
    { id: "z550-21", nr: "Z 550-21", name: "Zusammenführungstafel – an durchgehender Strecke – zweistreifig plus 1…", art: "richt", bild: "images/schilder/z550-21.svg" },
    { id: "z550-22", nr: "Z 550-22", name: "Zusammenführungstafel – an durchgehender Strecke – dreistreifig plus 1…", art: "richt", bild: "images/schilder/z550-22.svg" },
    { id: "z550-23", nr: "Z 550-23", name: "Zusammenführungstafel – an durchgehender Strecke – zweistreifig plus 2…", art: "richt", bild: "images/schilder/z550-23.svg" },
    { id: "z550-24", nr: "Z 550-24", name: "Zusammenführungstafel – an durchgehender Strecke – dreistreifig plus 2…", art: "richt", bild: "images/schilder/z550-24.svg" },
    { id: "z550-25", nr: "Z 550-25", name: "Zeichen 550–25 Zusammenführungstafel – an durchgehender Strecke –…", art: "richt", bild: "images/schilder/z550-25.svg" },
    { id: "z550-26", nr: "Z 550-26", name: "Zeichen 550–26 Zusammenführungstafel – an durchgehender Strecke –…", art: "richt", bild: "images/schilder/z550-26.svg" },
    { id: "z550-27", nr: "Z 550-27", name: "Zeichen 550–27 Zusammenführungstafel – an durchgehender Strecke –…", art: "richt", bild: "images/schilder/z550-27.svg" },
    { id: "z550-28", nr: "Z 550-28", name: "Zeichen 550–28 Zusammenführungstafel – an durchgehender Strecke –…", art: "richt", bild: "images/schilder/z550-28.svg" },
    { id: "z550-29", nr: "Z 550-29", name: "Zeichen 550–29 Zusammenführungstafel – an durchgehender Strecke –…", art: "richt", bild: "images/schilder/z550-29.svg" },
    { id: "z550-60", nr: "Z 550-60", name: "Zeichen 550–60 Zusammenführungstafel – an durchgehender Strecke –…", art: "richt", bild: "images/schilder/z550-60.svg" },
    { id: "z551-20", nr: "Z 551-20", name: "Zusammenführungstafel – an einmündender Strecke – einstreifig einmündend…", art: "richt", bild: "images/schilder/z551-20.svg" },
    { id: "z551-21", nr: "Z 551-21", name: "Zusammenführungstafel – an einmündender Strecke – einstreifig einmündend…", art: "richt", bild: "images/schilder/z551-21.svg" },
    { id: "z551-22", nr: "Z 551-22", name: "Zusammenführungstafel – an einmündender Strecke – zweistreifig einmündend…", art: "richt", bild: "images/schilder/z551-22.svg" },
    { id: "z551-23", nr: "Z 551-23", name: "Zusammenführungstafel – an einmündender Strecke – zweistreifig einmündend…", art: "richt", bild: "images/schilder/z551-23.svg" },
    { id: "z551-24", nr: "Z 551-24", name: "Zusammenführungstafel – an einmündender Strecke – einstreifig einmündend…", art: "richt", bild: "images/schilder/z551-24.svg" },
    { id: "z551-25", nr: "Z 551-25", name: "Zeichen 551–25 Zusammenführungstafel – an einmündender Strecke – einstreifig…", art: "richt", bild: "images/schilder/z551-25.svg" },
    { id: "z551-26", nr: "Z 551-26", name: "Zeichen 551–26 Zusammenführungstafel – an einmündender Strecke –…", art: "richt", bild: "images/schilder/z551-26.svg" },
    { id: "z551-27", nr: "Z 551-27", name: "Zeichen 551–27 Zusammenführungstafel – an einmündender Strecke –…", art: "richt", bild: "images/schilder/z551-27.svg" },
    { id: "z551-28", nr: "Z 551-28", name: "Zeichen 551–28 Zusammenführungstafel – an einmündender Strecke – einstreifig…", art: "richt", bild: "images/schilder/z551-28.svg" },
    { id: "z551-29", nr: "Z 551-29", name: "Zeichen 551–29 Zusammenführungstafel – an einmündender Strecke –…", art: "richt", bild: "images/schilder/z551-29.svg" },
    { id: "z551-60", nr: "Z 551-60", name: "Zeichen 551–60 Zusammenführungstafel – an einmündender Strecke –…", art: "richt", bild: "images/schilder/z551-60.svg" },
    { id: "z590-10", nr: "Z 590-10", name: "Blockumfahrung rechts, links, links", art: "richt", bild: "images/schilder/z590-10.svg" },
    { id: "z590-11", nr: "Z 590-11", name: "Blockumfahrung rechts, rechts, rechts", art: "richt", bild: "images/schilder/z590-11.svg" },
    { id: "z600", nr: "Z 600-30", name: "Absperrschranke", art: "einrichtung", bild: "images/schilder/z600.svg" },
    { id: "z605", nr: "Z 605-10", name: "Leitbake", art: "einrichtung", bild: "images/schilder/z605.svg" },
    { id: "z600-31", nr: "Z 600-31", name: "Absperrschranke; 100 × 1200 mm; Streifenbreite 10 cm", art: "einrichtung", bild: "images/schilder/z600-31.svg" },
    { id: "z600-32", nr: "Z 600-32", name: "Absperrschranke; 100 × 1600 mm; Streifenbreite 10 cm", art: "einrichtung", bild: "images/schilder/z600-32.svg" },
    { id: "z600-34", nr: "Z 600-34", name: "Absperrschranke; 250 × 1600 mm; Streifenbreite 10 cm", art: "einrichtung", bild: "images/schilder/z600-34.svg" },
    { id: "z600-60", nr: "Z 600-60", name: "Sperrpfosten (Schraffur waagerecht); 2017 eingeführt entspricht Bild A-5…", art: "einrichtung", bild: "images/schilder/z600-60.svg" },
    { id: "z605-11", nr: "Z 605-11", name: "Leitbake – Pfeilbake – Aufstellung rechts 1000 × 250 mm; Streifen 25 cm hoch", art: "einrichtung", bild: "images/schilder/z605-11.svg" },
    { id: "z605-13", nr: "Z 605-13", name: "Leitbake – Warnlichtbake – Aufstellung rechts; 2500 × 500 mm", art: "einrichtung", bild: "images/schilder/z605-13.svg" },
    { id: "z605-14", nr: "Z 605-14", name: "Leitbake – Warnlichtbake mit integriertem Zeichen 222-10 (Aufstellung…", art: "einrichtung", bild: "images/schilder/z605-14.svg" },
    { id: "z605-20", nr: "Z 605-20", name: "Leitbake – Schraffenbake – Aufstellung links; 1000 × 250 mm", art: "einrichtung", bild: "images/schilder/z605-20.svg" },
    { id: "z605-21", nr: "Z 605-21", name: "Leitbake – Pfeilbake – Aufstellung links; 1000 × 250 mm", art: "einrichtung", bild: "images/schilder/z605-21.svg" },
    { id: "z605-23", nr: "Z 605-23", name: "Leitbake – Warnlichtbake – Aufstellung links; 2500 × 500 mm", art: "einrichtung", bild: "images/schilder/z605-23.svg" },
    { id: "z605-24", nr: "Z 605-24", name: "Leitbake – Warnlichtbake mit integriertem Zeichen 222 – Aufstellung links;…", art: "einrichtung", bild: "images/schilder/z605-24.svg" },
    { id: "z610-40", nr: "Z 610-40", name: "(100 cm) Leitkegel", art: "einrichtung", bild: "images/schilder/z610-40.svg" },
    { id: "z615", nr: "Z 615", name: "fahrbare Absperrtafel; 2500 × 1700 mm; Streifen 25 cm hoch", art: "einrichtung", bild: "images/schilder/z615.svg" },
    { id: "z616-30", nr: "Z 616-30", name: "Fahrbare Absperrtafel mit Blinkpfeil (große Ausführung); 3600 × 2200 mm;…", art: "einrichtung", bild: "images/schilder/z616-30.svg" },
    { id: "z616-31", nr: "Z 616-31", name: "Fahrbare Absperrtafel mit Blinkpfeil (kleine Ausführung); 2500 × 1700 mm;…", art: "einrichtung", bild: "images/schilder/z616-31.svg" },
    { id: "z620-40", nr: "Z 620-40", name: "Leitpfosten rechts", art: "einrichtung", bild: "images/schilder/z620-40.svg" },
    { id: "z620-41", nr: "Z 620-41", name: "Leitpfosten links", art: "einrichtung", bild: "images/schilder/z620-41.svg" },
    { id: "z625-10", nr: "Z 625-10", name: "Richtungstafel in Kurven (Aufstellung rechts); 500 × 500 mm", art: "einrichtung", bild: "images/schilder/z625-10.svg" },
    { id: "z625-11", nr: "Z 625-11", name: "Richtungstafel in Kurven (Aufstellung rechts); 500 × 1500 mm", art: "einrichtung", bild: "images/schilder/z625-11.svg" },
    { id: "z625-12", nr: "Z 625-12", name: "Richtungstafel in Kurven (Aufstellung rechts); 500 × 2000 mm", art: "einrichtung", bild: "images/schilder/z625-12.svg" },
    { id: "z625-13", nr: "Z 625-13", name: "Richtungstafel in Kurven (Aufstellung rechts); 500 × 2500 mm", art: "einrichtung", bild: "images/schilder/z625-13.svg" },
    { id: "z625-20", nr: "Z 625-20", name: "Richtungstafel in Kurven (Aufstellung links); 500 × 500 mm", art: "einrichtung", bild: "images/schilder/z625-20.svg" },
    { id: "z625-21", nr: "Z 625-21", name: "Richtungstafel in Kurven (Aufstellung links); 500 × 1500 mm", art: "einrichtung", bild: "images/schilder/z625-21.svg" },
    { id: "z625-22", nr: "Z 625-22", name: "Richtungstafel in Kurven (Aufstellung links); 500 × 2000 mm", art: "einrichtung", bild: "images/schilder/z625-22.svg" },
    { id: "z625-23", nr: "Z 625-23", name: "Richtungstafel in Kurven (Aufstellung links); 500 × 2500 mm", art: "einrichtung", bild: "images/schilder/z625-23.svg" },
    { id: "z626-10", nr: "Z 626-10", name: "Leitplatte (Aufstellung rechts); 750 × 500 mm", art: "einrichtung", bild: "images/schilder/z626-10.svg" },
    { id: "z626-20", nr: "Z 626-20", name: "Leitplatte (Aufstellung links); 750 × 500 mm", art: "einrichtung", bild: "images/schilder/z626-20.svg" },
    { id: "z626-30", nr: "Z 626-30", name: "Leitplatte; 750 × 500 mm", art: "einrichtung", bild: "images/schilder/z626-30.svg" },
    { id: "z626-31", nr: "Z 626-31", name: "Leitplatte; 1200 × 600 mm", art: "einrichtung", bild: "images/schilder/z626-31.svg" },
    { id: "z627-30", nr: "Z 627-30", name: "Leitmal waagerecht", art: "einrichtung", bild: "images/schilder/z627-30.svg" },
    { id: "z627-50", nr: "Z 627-50", name: "Leitmal gebogen", art: "einrichtung", bild: "images/schilder/z627-50.svg" },
    { id: "z628-10", nr: "Z 628-10", name: "Leitschwelle mit Leitbake (Aufstellung rechts)", art: "einrichtung", bild: "images/schilder/z628-10.svg" },
    { id: "z628-11", nr: "Z 628-11", name: "Leitschwelle mit Leitbake (Aufstellung rechts)", art: "einrichtung", bild: "images/schilder/z628-11.svg" },
    { id: "z628-20", nr: "Z 628-20", name: "Leitschwelle mit Leitbake (Aufstellung links)", art: "einrichtung", bild: "images/schilder/z628-20.svg" },
    { id: "z628-21", nr: "Z 628-21", name: "Leitschwelle mit Leitbake (Aufstellung links)", art: "einrichtung", bild: "images/schilder/z628-21.svg" },
    { id: "z629-10", nr: "Z 629-10", name: "Leitbord mit Leitbake (Aufstellung rechts)", art: "einrichtung", bild: "images/schilder/z629-10.svg" },
    { id: "z629-11", nr: "Z 629-11", name: "Leitbord mit Leitbake (Aufstellung rechts)", art: "einrichtung", bild: "images/schilder/z629-11.svg" },
    { id: "z629-20", nr: "Z 629-20", name: "Leitbord mit Leitbake (Aufstellung links)", art: "einrichtung", bild: "images/schilder/z629-20.svg" },
    { id: "z629-21", nr: "Z 629-21", name: "Leitbord mit Leitbake (Aufstellung links)", art: "einrichtung", bild: "images/schilder/z629-21.svg" },
    { id: "z630-10", nr: "Z 630-10", name: "Parkwarntafel, links vorbei; 423 × 423 mm", art: "einrichtung", bild: "images/schilder/z630-10.svg" },
    { id: "z630-20", nr: "Z 630-20", name: "Parkwarntafel, rechts vorbei; 423 × 423 mm", art: "einrichtung", bild: "images/schilder/z630-20.svg" },
    { id: "z720", nr: "Z 720", name: "Grünpfeilschild", art: "einrichtung", bild: "images/schilder/z720.svg" },
    { id: "z721", nr: "Z 721", name: "Grünpfeilschild mit Beschränkung auf den Radverkehr", art: "einrichtung", bild: "images/schilder/z721.svg" },
    { id: "zz1000-10", nr: "ZZ 1000-10", name: "Richtung, linksweisend", art: "zusatz", bild: "images/schilder/zz1000-10.svg" },
    { id: "zz1000-11", nr: "ZZ 1000-11", name: "Vorankündigung, linksweisend", art: "zusatz", bild: "images/schilder/zz1000-11.svg" },
    { id: "zz1000-12", nr: "ZZ 1000-12", name: "Fußgänger Gehweg gegenüber benutzen, linksweisend", art: "zusatz", bild: "images/schilder/zz1000-12.svg" },
    { id: "zz1000-13", nr: "ZZ 1000-13", name: "Umleitungsbeschilderung Dreiviertelkreis; am 29", art: "zusatz", bild: "images/schilder/zz1000-13.svg" },
    { id: "zz1000-20", nr: "ZZ 1000-20", name: "Richtung, rechtsweisend", art: "zusatz", bild: "images/schilder/zz1000-20.svg" },
    { id: "zz1000-21", nr: "ZZ 1000-21", name: "Vorankündigung, rechtsweisend", art: "zusatz", bild: "images/schilder/zz1000-21.svg" },
    { id: "zz1000-22", nr: "ZZ 1000-22", name: "Fußgänger Gehweg gegenüber benutzen, rechtsweisend", art: "zusatz", bild: "images/schilder/zz1000-22.svg" },
    { id: "zz1000-23", nr: "ZZ 1000-23", name: "Umleitungsbeschilderung Viertelkreis; am 29", art: "zusatz", bild: "images/schilder/zz1000-23.svg" },
    { id: "zz1000-30", nr: "ZZ 1000-30", name: "Beide Richtungen, zwei gegengerichtete waagerechte Pfeile", art: "zusatz", bild: "images/schilder/zz1000-30.svg" },
    { id: "zz1000-31", nr: "ZZ 1000-31", name: "Beide Richtungen, zwei gegengerichtete senkrechte Pfeile", art: "zusatz", bild: "images/schilder/zz1000-31.svg" },
    { id: "zz1000-32", nr: "ZZ 1000-32", name: "Radverkehr kreuzt von links und rechts", art: "zusatz", bild: "images/schilder/zz1000-32.svg" },
    { id: "zz1000-34", nr: "ZZ 1000-34", name: "Umleitungsbeschilderung Halbkreis; am 29", art: "zusatz", bild: "images/schilder/zz1000-34.svg" },
    { id: "zz1001-30", nr: "ZZ 1001-30", name: "auf … m", art: "zusatz", bild: "images/schilder/zz1001-30.svg" },
    { id: "zz1001-31", nr: "ZZ 1001-31", name: "auf … km", art: "zusatz", bild: "images/schilder/zz1001-31.svg" },
    { id: "zz1001-32", nr: "ZZ 1001-32", name: "noch … m; am 29", art: "zusatz", bild: "images/schilder/zz1001-32.svg" },
    { id: "zz1001-33", nr: "ZZ 1001-33", name: "noch … km; am 29", art: "zusatz", bild: "images/schilder/zz1001-33.svg" },
    { id: "zz1001-34", nr: "ZZ 1001-34", name: "Zeichen 1001-34", art: "zusatz", bild: "images/schilder/zz1001-34.svg" },
    { id: "zz1001-35", nr: "ZZ 1001-35", name: "Zeichen 1001-35", art: "zusatz", bild: "images/schilder/zz1001-35.svg" },
    { id: "zz1002-10", nr: "ZZ 1002-10", name: "Verlauf der Vorfahrtstraße an Kreuzungen von unten nach links", art: "zusatz", bild: "images/schilder/zz1002-10.svg" },
    { id: "zz1002-11", nr: "ZZ 1002-11", name: "Verlauf der Vorfahrtstraße an Kreuzungen von oben nach links", art: "zusatz", bild: "images/schilder/zz1002-11.svg" },
    { id: "zz1002-12", nr: "ZZ 1002-12", name: "Verlauf der Vorfahrtstraße von unten nach links, Einmündung von oben", art: "zusatz", bild: "images/schilder/zz1002-12.svg" },
    { id: "zz1002-13", nr: "ZZ 1002-13", name: "Verlauf der Vorfahrtstraße von unten nach links, Einmündung von rechts", art: "zusatz", bild: "images/schilder/zz1002-13.svg" },
    { id: "zz1002-14", nr: "ZZ 1002-14", name: "Verlauf der Vorfahrtstraße von oben nach links, Einmündung von unten", art: "zusatz", bild: "images/schilder/zz1002-14.svg" },
    { id: "zz1002-20", nr: "ZZ 1002-20", name: "Verlauf der Vorfahrtstraße an Kreuzungen von unten nach rechts", art: "zusatz", bild: "images/schilder/zz1002-20.svg" },
    { id: "zz1002-21", nr: "ZZ 1002-21", name: "Verlauf der Vorfahrtstraße an Kreuzungen von oben nach rechts", art: "zusatz", bild: "images/schilder/zz1002-21.svg" },
    { id: "zz1002-22", nr: "ZZ 1002-22", name: "Verlauf der Vorfahrtstraße von unten nach rechts, Einmündung von oben", art: "zusatz", bild: "images/schilder/zz1002-22.svg" },
    { id: "zz1002-23", nr: "ZZ 1002-23", name: "Verlauf der Vorfahrtstraße von unten nach rechts, Einmündung von links", art: "zusatz", bild: "images/schilder/zz1002-23.svg" },
    { id: "zz1002-24", nr: "ZZ 1002-24", name: "Verlauf der Vorfahrtstraße von oben nach rechts, Einmündung von unten", art: "zusatz", bild: "images/schilder/zz1002-24.svg" },
    { id: "zz1004-30", nr: "ZZ 1004-30", name: "nach … m", art: "zusatz", bild: "images/schilder/zz1004-30.svg" },
    { id: "zz1004-30-100", nr: "ZZ 1004-30-100", name: "Zeichen 1004-30-100", art: "zusatz", bild: "images/schilder/zz1004-30-100.svg" },
    { id: "zz1004-31", nr: "ZZ 1004-31", name: "in … km; vor 29", art: "zusatz", bild: "images/schilder/zz1004-31.svg" },
    { id: "zz1004-31-2", nr: "ZZ 1004-31-2", name: "Zeichen 1004-31-2", art: "zusatz", bild: "images/schilder/zz1004-31-2.svg" },
    { id: "zz1004-32", nr: "ZZ 1004-32", name: "Stop in 100 m; vor 29", art: "zusatz", bild: "images/schilder/zz1004-32.svg" },
    { id: "zz1005-30", nr: "ZZ 1005-30", name: "Reißverschluss erst in … m", art: "zusatz", bild: "images/schilder/zz1005-30.svg" },
    { id: "zz1006-30", nr: "ZZ 1006-30", name: "Schleudergefahr für Wohnwagengespanne an Gefällestrecken mit starkem…", art: "zusatz", bild: "images/schilder/zz1006-30.svg" },
    { id: "zz1006-31", nr: "ZZ 1006-31", name: "Unfallgefahr; vor 29", art: "zusatz", bild: "images/schilder/zz1006-31.svg" },
    { id: "zz1007-30", nr: "ZZ 1007-30", name: "Ölspur; vor 29", art: "zusatz", bild: "images/schilder/zz1007-30.svg" },
    { id: "zz1007-31", nr: "ZZ 1007-31", name: "Rauch; vor 29", art: "zusatz", bild: "images/schilder/zz1007-31.svg" },
    { id: "zz1007-32", nr: "ZZ 1007-32", name: "Rollsplitt; vor 29", art: "zusatz", bild: "images/schilder/zz1007-32.svg" },
    { id: "zz1007-33", nr: "ZZ 1007-33", name: "Baustellenausfahrt; vor 29", art: "zusatz", bild: "images/schilder/zz1007-33.svg" },
    { id: "zz1007-34", nr: "ZZ 1007-34", name: "Straßenschäden; vor 29", art: "zusatz", bild: "images/schilder/zz1007-34.svg" },
    { id: "zz1007-35", nr: "ZZ 1007-35", name: "Verschmutzte Fahrbahn; vor 29", art: "zusatz", bild: "images/schilder/zz1007-35.svg" },
    { id: "zz1007-36", nr: "ZZ 1007-36", name: "Sprengarbeiten; am 29", art: "zusatz", bild: "images/schilder/zz1007-36.svg" },
    { id: "zz1007-37", nr: "ZZ 1007-37", name: "Ausfahrt; am 29", art: "zusatz", bild: "images/schilder/zz1007-37.svg" },
    { id: "zz1007-38", nr: "ZZ 1007-38", name: "Baustellenverkehr; am 29", art: "zusatz", bild: "images/schilder/zz1007-38.svg" },
    { id: "zz1007-39", nr: "ZZ 1007-39", name: "fehlende Fahrbahnmarkierung; am 29", art: "zusatz", bild: "images/schilder/zz1007-39.svg" },
    { id: "zz1007-50", nr: "ZZ 1007-50", name: "Unfall; am 29", art: "zusatz", bild: "images/schilder/zz1007-50.svg" },
    { id: "zz1007-51", nr: "ZZ 1007-51", name: "Hochwasser; am 29", art: "zusatz", bild: "images/schilder/zz1007-51.svg" },
    { id: "zz1007-52", nr: "ZZ 1007-52", name: "neuer Fahrbahnbelag; am 29", art: "zusatz", bild: "images/schilder/zz1007-52.svg" },
    { id: "zz1007-53", nr: "ZZ 1007-53", name: "Spurrinnen; am 29", art: "zusatz", bild: "images/schilder/zz1007-53.svg" },
    { id: "zz1007-54", nr: "ZZ 1007-54", name: "Linksabbieger; am 29", art: "zusatz", bild: "images/schilder/zz1007-54.svg" },
    { id: "zz1007-55", nr: "ZZ 1007-55", name: "Skiabfahrt kreuzt; am 29", art: "zusatz", bild: "images/schilder/zz1007-55.svg" },
    { id: "zz1007-56", nr: "ZZ 1007-56", name: "Skiwanderweg kreuzt; am 29", art: "zusatz", bild: "images/schilder/zz1007-56.svg" },
    { id: "zz1007-57", nr: "ZZ 1007-57", name: "Kuppe; am 29", art: "zusatz", bild: "images/schilder/zz1007-57.svg" },
    { id: "zz1007-58", nr: "ZZ 1007-58", name: "Polizeikontrolle; am 29", art: "zusatz", bild: "images/schilder/zz1007-58.svg" },
    { id: "zz1007-59", nr: "ZZ 1007-59", name: "Ende Seitenstreifen in 200 m; am 29", art: "zusatz", bild: "images/schilder/zz1007-59.svg" },
    { id: "zz1007-60", nr: "ZZ 1007-60", name: "Seitenstreifen nicht befahrbar; am 29", art: "zusatz", bild: "images/schilder/zz1007-60.svg" },
    { id: "zz1007-61", nr: "ZZ 1007-61", name: "Nebel; am 29", art: "zusatz", bild: "images/schilder/zz1007-61.svg" },
    { id: "zz1007-62", nr: "ZZ 1007-62", name: "Zufahrt; am 29", art: "zusatz", bild: "images/schilder/zz1007-62.svg" },
    { id: "zz1008-30", nr: "ZZ 1008-30", name: "Vorfahrt geändert", art: "zusatz", bild: "images/schilder/zz1008-30.svg" },
    { id: "zz1008-31", nr: "ZZ 1008-31", name: "Verkehrsführung geändert", art: "zusatz", bild: "images/schilder/zz1008-31.svg" },
    { id: "zz1008-32", nr: "ZZ 1008-32", name: "Industriegebiet Schienenfahrzeuge haben Vorrang", art: "zusatz", bild: "images/schilder/zz1008-32.svg" },
    { id: "zz1008-33", nr: "ZZ 1008-33", name: "Hafengebiet Schienenfahrzeuge haben Vorrang", art: "zusatz", bild: "images/schilder/zz1008-33.svg" },
    { id: "zz1008-34", nr: "ZZ 1008-34", name: "keine Wendemöglichkeit; am 29", art: "zusatz", bild: "images/schilder/zz1008-34.svg" },
    { id: "zz1010-10", nr: "ZZ 1010-10", name: "Erlaubt Kindern auch auf der Fahrbahn und dem Seitenstreifen zu spielen…", art: "zusatz", bild: "images/schilder/zz1010-10.svg" },
    { id: "zz1010-11", nr: "ZZ 1010-11", name: "Wintersport erlaubt", art: "zusatz", bild: "images/schilder/zz1010-11.svg" },
    { id: "zz1010-12", nr: "ZZ 1010-12", name: "Kennzeichnung von Parkflächen, auf denen Anhänger auch länger als 14 Tage…", art: "zusatz", bild: "images/schilder/zz1010-12.svg" },
    { id: "zz1010-13", nr: "ZZ 1010-13", name: "Kennzeichnung von Parkflächen, auf denen Wohnwagen auch länger als 14 Tage…", art: "zusatz", bild: "images/schilder/zz1010-13.svg" },
    { id: "zz1010-14", nr: "ZZ 1010-14", name: "Information Rollende Landstraße", art: "zusatz", bild: "images/schilder/zz1010-14.svg" },
    { id: "zz1010-15", nr: "ZZ 1010-15", name: "Information Leistungsumfang (zu Zeichen 448", art: "zusatz", bild: "images/schilder/zz1010-15.svg" },
    { id: "zz1010-50", nr: "ZZ 1010-50", name: "Kraftwagen und sonstige mehrspurige Fahrzeuge; am 29", art: "zusatz", bild: "images/schilder/zz1010-50.svg" },
    { id: "zz1010-51", nr: "ZZ 1010-51", name: "Kraftfahrzeuge mit einer zulässigen Gesamtmasse über 3,5 t, einschließlich…", art: "zusatz", bild: "images/schilder/zz1010-51.svg" },
    { id: "zz1010-52", nr: "ZZ 1010-52", name: "Radverkehr; am 29", art: "zusatz", bild: "images/schilder/zz1010-52.svg" },
    { id: "zz1010-53", nr: "ZZ 1010-53", name: "Fußgänger; am 29", art: "zusatz", bild: "images/schilder/zz1010-53.svg" },
    { id: "zz1010-54", nr: "ZZ 1010-54", name: "Reiter; am 29", art: "zusatz", bild: "images/schilder/zz1010-54.svg" },
    { id: "zz1010-55", nr: "ZZ 1010-55", name: "Viehtrieb; am 29", art: "zusatz", bild: "images/schilder/zz1010-55.svg" },
    { id: "zz1010-56", nr: "ZZ 1010-56", name: "Straßenbahn; vor 29", art: "zusatz", bild: "images/schilder/zz1010-56.svg" },
    { id: "zz1010-57", nr: "ZZ 1010-57", name: "Kraftomnibus; vor 29", art: "zusatz", bild: "images/schilder/zz1010-57.svg" },
    { id: "zz1010-58", nr: "ZZ 1010-58", name: "Personenkraftwagen; vor 29", art: "zusatz", bild: "images/schilder/zz1010-58.svg" },
    { id: "zz1010-59", nr: "ZZ 1010-59", name: "Personenkraftwagen mit Anhänger; vor 29", art: "zusatz", bild: "images/schilder/zz1010-59.svg" },
    { id: "zz1010-60", nr: "ZZ 1010-60", name: "Lastkraftwagen mit Anhänger; vor 29", art: "zusatz", bild: "images/schilder/zz1010-60.svg" },
    { id: "zz1010-61", nr: "ZZ 1010-61", name: "Kraftfahrzeuge und Züge, die nicht schneller als 25 km/h fahren können oder…", art: "zusatz", bild: "images/schilder/zz1010-61.svg" },
    { id: "zz1010-62", nr: "ZZ 1010-62", name: "Krafträder, auch mit Beiwagen, Kleinkrafträder und Mopeds; vor 29", art: "zusatz", bild: "images/schilder/zz1010-62.svg" },
    { id: "zz1010-63", nr: "ZZ 1010-63", name: "Mofas; vor 29", art: "zusatz", bild: "images/schilder/zz1010-63.svg" },
    { id: "zz1010-64", nr: "ZZ 1010-64", name: "Gespannfuhrwerk; am 29", art: "zusatz", bild: "images/schilder/zz1010-64.svg" },
    { id: "zz1010-65", nr: "ZZ 1010-65", name: "E-Bikes; am 29", art: "zusatz", bild: "images/schilder/zz1010-65.svg" },
    { id: "zz1010-66", nr: "ZZ 1010-66", name: "elektrisch betriebene Fahrzeuge (mit E-Kennzeichen)", art: "zusatz", bild: "images/schilder/zz1010-66.svg" },
    { id: "zz1010-67", nr: "ZZ 1010-67", name: "Wohnmobile; vor 29", art: "zusatz", bild: "images/schilder/zz1010-67.svg" },
    { id: "zz1010-68", nr: "ZZ 1010-68", name: "Elektrokleinstfahrzeuge; (am 31", art: "zusatz", bild: "images/schilder/zz1010-68.svg" },
    { id: "zz1010-69", nr: "ZZ 1010-69", name: "Lastenfahrrad; (am 31", art: "zusatz", bild: "images/schilder/zz1010-69.svg" },
    { id: "zz1010-70", nr: "ZZ 1010-70", name: "Carsharing (am 31", art: "zusatz", bild: "images/schilder/zz1010-70.svg" },
    { id: "zz1010-71", nr: "ZZ 1010-71", name: "Mehrfachbesetzte Personenkraftwagen", art: "zusatz", bild: "images/schilder/zz1010-71.svg" },
    { id: "zz1010-72", nr: "ZZ 1010-72", name: "Krafträder, auch mit Beiwagen, Kleinkrafträder und Mofas und Kraftwagen und…", art: "zusatz", bild: "images/schilder/zz1010-72.svg" },
    { id: "zz1012-30", nr: "ZZ 1012-30", name: "Ladezone; seit 1", art: "zusatz", bild: "images/schilder/zz1012-30.svg" },
    { id: "zz1012-31", nr: "ZZ 1012-31", name: "Ende", art: "zusatz", bild: "images/schilder/zz1012-31.svg" },
    { id: "zz1012-32", nr: "ZZ 1012-32", name: "Radfahrer absteigen", art: "zusatz", bild: "images/schilder/zz1012-32.svg" },
    { id: "zz1012-33", nr: "ZZ 1012-33", name: "keine Mofas", art: "zusatz", bild: "images/schilder/zz1012-33.svg" },
    { id: "zz1012-34", nr: "ZZ 1012-34", name: "Grüne Welle bei … km/h", art: "zusatz", bild: "images/schilder/zz1012-34.svg" },
    { id: "zz1012-35", nr: "ZZ 1012-35", name: "bei Rot hier halten", art: "zusatz", bild: "images/schilder/zz1012-35.svg" },
    { id: "zz1012-36", nr: "ZZ 1012-36", name: "Lärmschutz; am 29", art: "zusatz", bild: "images/schilder/zz1012-36.svg" },
    { id: "zz1012-37", nr: "ZZ 1012-37", name: "Zuflussregelung; am 29", art: "zusatz", bild: "images/schilder/zz1012-37.svg" },
    { id: "zz1012-38", nr: "ZZ 1012-38", name: "Nebenstrecke; am 29", art: "zusatz", bild: "images/schilder/zz1012-38.svg" },
    { id: "zz1012-50", nr: "ZZ 1012-50", name: "Schule; am 29", art: "zusatz", bild: "images/schilder/zz1012-50.svg" },
    { id: "zz1012-51", nr: "ZZ 1012-51", name: "Kindergarten; am 29", art: "zusatz", bild: "images/schilder/zz1012-51.svg" },
    { id: "zz1012-52", nr: "ZZ 1012-52", name: "Altenheim; am 29", art: "zusatz", bild: "images/schilder/zz1012-52.svg" },
    { id: "zz1012-53", nr: "ZZ 1012-53", name: "Krankenhaus; am 29", art: "zusatz", bild: "images/schilder/zz1012-53.svg" },
    { id: "zz1012-54", nr: "ZZ 1012-54", name: "Seniorenheim", art: "zusatz", bild: "images/schilder/zz1012-54.svg" },
    { id: "zz1013-50", nr: "ZZ 1013-50", name: "Seitenstreifen befahren", art: "zusatz", bild: "images/schilder/zz1013-50.svg" },
    { id: "zz1013-51", nr: "ZZ 1013-51", name: "Seitenstreifen räumen", art: "zusatz", bild: "images/schilder/zz1013-51.svg" },
    { id: "zz1013-52", nr: "ZZ 1013-52", name: "Ende in … m vor 29", art: "zusatz", bild: "images/schilder/zz1013-52.svg" },
    { id: "zz1014-50", nr: "ZZ 1014-50", name: "Tunnelkategorie gemäß ADR-Übereinkommen (B)", art: "zusatz", bild: "images/schilder/zz1014-50.svg" },
    { id: "zz1014-51", nr: "ZZ 1014-51", name: "Tunnelkategorie gemäß ADR-Übereinkommen (C)", art: "zusatz", bild: "images/schilder/zz1014-51.svg" },
    { id: "zz1014-52", nr: "ZZ 1014-52", name: "Tunnelkategorie gemäß ADR-Übereinkommen (D)", art: "zusatz", bild: "images/schilder/zz1014-52.svg" },
    { id: "zz1014-53", nr: "ZZ 1014-53", name: "Tunnelkategorie gemäß ADR-Übereinkommen (E)", art: "zusatz", bild: "images/schilder/zz1014-53.svg" },
    { id: "zz1020-11", nr: "ZZ 1020-11", name: "Schwerbehinderte mit Parkausweis Nr", art: "zusatz", bild: "images/schilder/zz1020-11.svg" },
    { id: "zz1020-12", nr: "ZZ 1020-12", name: "Radverkehr und Anlieger frei", art: "zusatz", bild: "images/schilder/zz1020-12.svg" },
    { id: "zz1020-13", nr: "ZZ 1020-13", name: "Inline-Skaten und Rollschuhfahren frei", art: "zusatz", bild: "images/schilder/zz1020-13.svg" },
    { id: "zz1020-14", nr: "ZZ 1020-14", name: "Wintersport frei; am 29", art: "zusatz", bild: "images/schilder/zz1020-14.svg" },
    { id: "zz1020-30", nr: "ZZ 1020-30", name: "Anlieger frei", art: "zusatz", bild: "images/schilder/zz1020-30.svg" },
    { id: "zz1020-31", nr: "ZZ 1020-31", name: "Anlieger oder Parken frei", art: "zusatz", bild: "images/schilder/zz1020-31.svg" },
    { id: "zz1020-32", nr: "ZZ 1020-32", name: "Bewohner mit Parkausweis Nr", art: "zusatz", bild: "images/schilder/zz1020-32.svg" },
    { id: "zz1022-10", nr: "ZZ 1022-10", name: "Radverkehr frei", art: "zusatz", bild: "images/schilder/zz1022-10.svg" },
    { id: "zz1022-11", nr: "ZZ 1022-11", name: "Mofas frei", art: "zusatz", bild: "images/schilder/zz1022-11.svg" },
    { id: "zz1022-12", nr: "ZZ 1022-12", name: "Krafträder auch mit Beiwagen, Kleinkrafträder und Mofas frei", art: "zusatz", bild: "images/schilder/zz1022-12.svg" },
    { id: "zz1022-13", nr: "ZZ 1022-13", name: "E-Bikes frei; seit 1", art: "zusatz", bild: "images/schilder/zz1022-13.svg" },
    { id: "zz1022-14", nr: "ZZ 1022-14", name: "Radverkehr und Mofas frei; seit 1", art: "zusatz", bild: "images/schilder/zz1022-14.svg" },
    { id: "zz1022-15", nr: "ZZ 1022-15", name: "E-Bikes und Mofas frei; seit 1", art: "zusatz", bild: "images/schilder/zz1022-15.svg" },
    { id: "zz1022-16", nr: "ZZ 1022-16", name: "Elektrokleinstfahrzeuge frei (06", art: "zusatz", bild: "images/schilder/zz1022-16.svg" },
    { id: "zz1022-17", nr: "ZZ 1022-17", name: "„Fahrrad zum Transport von Gütern oder Personen - Lastenfahrrad“ frei (08", art: "zusatz", bild: "images/schilder/zz1022-17.svg" },
    { id: "zz1024-10", nr: "ZZ 1024-10", name: "Personenkraftwagen frei", art: "zusatz", bild: "images/schilder/zz1024-10.svg" },
    { id: "zz1024-11", nr: "ZZ 1024-11", name: "Pkw mit Anhänger frei", art: "zusatz", bild: "images/schilder/zz1024-11.svg" },
    { id: "zz1024-12", nr: "ZZ 1024-12", name: "Kraftfahrzeuge mit einer zulässigen Gesamtmasse über 3,5 t, einschließlich…", art: "zusatz", bild: "images/schilder/zz1024-12.svg" },
    { id: "zz1024-13", nr: "ZZ 1024-13", name: "Lastkraftwagen mit Anhänger frei", art: "zusatz", bild: "images/schilder/zz1024-13.svg" },
    { id: "zz1024-14", nr: "ZZ 1024-14", name: "Kraftomnibus frei", art: "zusatz", bild: "images/schilder/zz1024-14.svg" },
    { id: "zz1024-15", nr: "ZZ 1024-15", name: "Schienenbahn frei", art: "zusatz", bild: "images/schilder/zz1024-15.svg" },
    { id: "zz1024-16", nr: "ZZ 1024-16", name: "Straßenbahn frei", art: "zusatz", bild: "images/schilder/zz1024-16.svg" },
    { id: "zz1024-17", nr: "ZZ 1024-17", name: "Kraftfahrzeuge und Züge, die nicht schneller als 25 km/h fahren können oder…", art: "zusatz", bild: "images/schilder/zz1024-17.svg" },
    { id: "zz1024-18", nr: "ZZ 1024-18", name: "Gespannfuhrwerke frei; am 29", art: "zusatz", bild: "images/schilder/zz1024-18.svg" },
    { id: "zz1024-19", nr: "ZZ 1024-19", name: "Wohnmobile mit einer zulässigen Gesamtmasse bis 7,5 t ausgenommen; am 29", art: "zusatz", bild: "images/schilder/zz1024-19.svg" },
    { id: "zz1024-20", nr: "ZZ 1024-20", name: "elektrisch betriebene Fahrzeuge frei", art: "zusatz", bild: "images/schilder/zz1024-20.svg" },
    { id: "zz1024-21", nr: "ZZ 1024-21", name: "Carsharingfahrzeuge frei (08", art: "zusatz", bild: "images/schilder/zz1024-21.svg" },
    { id: "zz1024-22", nr: "ZZ 1024-22", name: "Mehrfachbesetzte Personenkraftwagen frei (2020) (08", art: "zusatz", bild: "images/schilder/zz1024-22.svg" },
    { id: "zz1026-30", nr: "ZZ 1026-30", name: "Taxi frei", art: "zusatz", bild: "images/schilder/zz1026-30.svg" },
    { id: "zz1026-31", nr: "ZZ 1026-31", name: "Kraftomnibusse im Gelegenheitsverkehr frei seit 1", art: "zusatz", bild: "images/schilder/zz1026-31.svg" },
    { id: "zz1026-32", nr: "ZZ 1026-32", name: "Linienverkehr frei", art: "zusatz", bild: "images/schilder/zz1026-32.svg" },
    { id: "zz1026-33", nr: "ZZ 1026-33", name: "Einsatzfahrzeuge frei", art: "zusatz", bild: "images/schilder/zz1026-33.svg" },
    { id: "zz1026-34", nr: "ZZ 1026-34", name: "Krankenfahrzeuge frei", art: "zusatz", bild: "images/schilder/zz1026-34.svg" },
    { id: "zz1026-35", nr: "ZZ 1026-35", name: "Lieferverkehr frei", art: "zusatz", bild: "images/schilder/zz1026-35.svg" },
    { id: "zz1026-36", nr: "ZZ 1026-36", name: "Landwirtschaftlicher Verkehr frei", art: "zusatz", bild: "images/schilder/zz1026-36.svg" },
    { id: "zz1026-37", nr: "ZZ 1026-37", name: "Forstwirtschaftlicher Verkehr frei", art: "zusatz", bild: "images/schilder/zz1026-37.svg" },
    { id: "zz1026-38", nr: "ZZ 1026-38", name: "Land- und forstwirtschaftlicher Verkehr frei", art: "zusatz", bild: "images/schilder/zz1026-38.svg" },
    { id: "zz1026-39", nr: "ZZ 1026-39", name: "Betriebs- und Versorgungsdienst frei", art: "zusatz", bild: "images/schilder/zz1026-39.svg" },
    { id: "zz1026-60", nr: "ZZ 1026-60", name: "Elektrofahrzeuge während des Ladevorgangs frei", art: "zusatz", bild: "images/schilder/zz1026-60.svg" },
    { id: "zz1026-61", nr: "ZZ 1026-61", name: "Elektrofahrzeuge frei", art: "zusatz", bild: "images/schilder/zz1026-61.svg" },
    { id: "zz1026-62", nr: "ZZ 1026-62", name: "Gülletransport frei am 29", art: "zusatz", bild: "images/schilder/zz1026-62.svg" },
    { id: "zz1026-63", nr: "ZZ 1026-63", name: "E-Bikes frei am 29", art: "zusatz", bild: "images/schilder/zz1026-63.svg" },
    { id: "zz1028-30", nr: "ZZ 1028-30", name: "Baustellenfahrzeuge frei", art: "zusatz", bild: "images/schilder/zz1028-30.svg" },
    { id: "zz1028-31", nr: "ZZ 1028-31", name: "bis Baustelle frei", art: "zusatz", bild: "images/schilder/zz1028-31.svg" },
    { id: "zz1028-32", nr: "ZZ 1028-32", name: "Anlieger bis Baustelle frei", art: "zusatz", bild: "images/schilder/zz1028-32.svg" },
    { id: "zz1028-33", nr: "ZZ 1028-33", name: "Zufahrt bis … frei", art: "zusatz", bild: "images/schilder/zz1028-33.svg" },
    { id: "zz1028-34", nr: "ZZ 1028-34", name: "Fährbenutzer frei", art: "zusatz", bild: "images/schilder/zz1028-34.svg" },
    { id: "zz1031-50", nr: "ZZ 1031-50", name: "Freistellung vom Verkehrsverbot nach § 40 Abs", art: "zusatz", bild: "images/schilder/zz1031-50.svg" },
    { id: "zz1031-51", nr: "ZZ 1031-51", name: "Freistellung vom Verkehrsverbot nach § 40 Abs", art: "zusatz", bild: "images/schilder/zz1031-51.svg" },
    { id: "zz1031-52", nr: "ZZ 1031-52", name: "Freistellung vom Verkehrsverbot nach § 40 Abs", art: "zusatz", bild: "images/schilder/zz1031-52.svg" },
    { id: "zz1040-10", nr: "ZZ 1040-10", name: "Wintersport erlaubt, zeitlich beschränkt (10 - 16 h)", art: "zusatz", bild: "images/schilder/zz1040-10.svg" },
    { id: "zz1040-30", nr: "ZZ 1040-30", name: "Zeitliche Beschränkung (16 - 18 h)", art: "zusatz", bild: "images/schilder/zz1040-30.svg" },
    { id: "zz1040-31", nr: "ZZ 1040-31", name: "zeitliche Beschränkung (8 - 11 h, 16 - 18 h)", art: "zusatz", bild: "images/schilder/zz1040-31.svg" },
    { id: "zz1040-32", nr: "ZZ 1040-32", name: "Parkscheibe 2 Stunden", art: "zusatz", bild: "images/schilder/zz1040-32.svg" },
    { id: "zz1040-33", nr: "ZZ 1040-33", name: "Parken mit Parkscheibe in gekennzeichneten Flächen 2 Stunden", art: "zusatz", bild: "images/schilder/zz1040-33.svg" },
    { id: "zz1040-34", nr: "ZZ 1040-34", name: "Ab Zeitpunkt; am 29", art: "zusatz", bild: "images/schilder/zz1040-34.svg" },
    { id: "zz1040-35", nr: "ZZ 1040-35", name: "Lärmschutz (mit Zeitangabe); am 29", art: "zusatz", bild: "images/schilder/zz1040-35.svg" },
    { id: "zz1040-36", nr: "ZZ 1040-36", name: "Schulweg in Verbindung mit zeitlicher Begrenzung (zu Zeichen 101 oder 274);…", art: "zusatz", bild: "images/schilder/zz1040-36.svg" },
    { id: "zz1042-30", nr: "ZZ 1042-30", name: "werktags", art: "zusatz", bild: "images/schilder/zz1042-30.svg" },
    { id: "zz1042-31", nr: "ZZ 1042-31", name: "werktags 18–19 h", art: "zusatz", bild: "images/schilder/zz1042-31.svg" },
    { id: "zz1042-32", nr: "ZZ 1042-32", name: "werktags 8", art: "zusatz", bild: "images/schilder/zz1042-32.svg" },
    { id: "zz1042-33", nr: "ZZ 1042-33", name: "Mo–Fr, 16–18 h", art: "zusatz", bild: "images/schilder/zz1042-33.svg" },
    { id: "zz1042-34", nr: "ZZ 1042-34", name: "Di, Do, Fr, 16–18 h", art: "zusatz", bild: "images/schilder/zz1042-34.svg" },
    { id: "zz1042-35", nr: "ZZ 1042-35", name: "6–22 h an Sonn- und Feiertagen", art: "zusatz", bild: "images/schilder/zz1042-35.svg" },
    { id: "zz1042-36", nr: "ZZ 1042-36", name: "Schulbus (tageszeitliche Benutzung); inhaltlich geändertes Zusatzzeichen", art: "zusatz", bild: "images/schilder/zz1042-36.svg" },
    { id: "zz1042-37", nr: "ZZ 1042-37", name: "Parken Sa und So erlaubt", art: "zusatz", bild: "images/schilder/zz1042-37.svg" },
    { id: "zz1042-38", nr: "ZZ 1042-38", name: "werktags außer samstags; am 29", art: "zusatz", bild: "images/schilder/zz1042-38.svg" },
    { id: "zz1042-50", nr: "ZZ 1042-50", name: "Straßenreinigung (mit Zeit- und Datumsangabe); am 29", art: "zusatz", bild: "images/schilder/zz1042-50.svg" },
    { id: "zz1042-51", nr: "ZZ 1042-51", name: "Sa und So; am 29", art: "zusatz", bild: "images/schilder/zz1042-51.svg" },
    { id: "zz1042-52", nr: "ZZ 1042-52", name: "Sa, So und an Feiertagen; am 29", art: "zusatz", bild: "images/schilder/zz1042-52.svg" },
    { id: "zz1042-53", nr: "ZZ 1042-53", name: "Schulweg in Verbindung mit zeitlicher Begrenzung an Werktagen (zu Zeichen…", art: "zusatz", bild: "images/schilder/zz1042-53.svg" },
    { id: "zz1044-10", nr: "ZZ 1044-10", name: "nur Schwerbehinderte mit außergewöhnlicher Gehbehinderung und Blinde", art: "zusatz", bild: "images/schilder/zz1044-10.svg" },
    { id: "zz1044-11", nr: "ZZ 1044-11", name: "nur Schwerbehinderte mit Parkausweis Nr", art: "zusatz", bild: "images/schilder/zz1044-11.svg" },
    { id: "zz1044-12", nr: "ZZ 1044-12", name: "Nur Schwerbehinderte mit außergewöhnlicher Gehbehinderung und Blinde, mit…", art: "zusatz", bild: "images/schilder/zz1044-12.svg" },
    { id: "zz1044-30", nr: "ZZ 1044-30", name: "Bewohner mit Parkausweis Nr", art: "zusatz", bild: "images/schilder/zz1044-30.svg" },
    { id: "zz1048-14", nr: "ZZ 1048-14", name: "Nur Sattelkraftfahrzeuge", art: "zusatz", bild: "images/schilder/zz1048-14.svg" },
    { id: "zz1048-15", nr: "ZZ 1048-15", name: "Nur Sattelkraftfahrzeuge und Lastkraftwagen mit Anhänger", art: "zusatz", bild: "images/schilder/zz1048-15.svg" },
    { id: "zz1048-18", nr: "ZZ 1048-18", name: "Nur Schienenbahn", art: "zusatz", bild: "images/schilder/zz1048-18.svg" },
    { id: "zz1048-20", nr: "ZZ 1048-20", name: "Nur Personenkraftwagen mit Anhänger und Kraftfahrzeuge mit einer zulässigen…", art: "zusatz", bild: "images/schilder/zz1048-20.svg" },
    { id: "zz1049-11", nr: "ZZ 1049-11", name: "Kraftfahrzeuge und Züge, die nicht schneller als 25 km/h fahren können oder…", art: "zusatz", bild: "images/schilder/zz1049-11.svg" },
    { id: "zz1049-12", nr: "ZZ 1049-12", name: "Nur militärische Kettenfahrzeuge", art: "zusatz", bild: "images/schilder/zz1049-12.svg" },
    { id: "zz1049-13", nr: "ZZ 1049-13", name: "Nur Lkw (Zeichen 1010-51), Kraftomnibus (Zeichen 1010-57) und Pkw mit…", art: "zusatz", bild: "images/schilder/zz1049-13.svg" },
    { id: "zz1050-30", nr: "ZZ 1050-30", name: "Taxi", art: "zusatz", bild: "images/schilder/zz1050-30.svg" },
    { id: "zz1050-31", nr: "ZZ 1050-31", name: "… Taxis", art: "zusatz", bild: "images/schilder/zz1050-31.svg" },
    { id: "zz1050-32", nr: "ZZ 1050-32", name: "Elektrofahrzeuge während des Ladevorgangs", art: "zusatz", bild: "images/schilder/zz1050-32.svg" },
    { id: "zz1050-33", nr: "ZZ 1050-33", name: "Elektrofahrzeuge", art: "zusatz", bild: "images/schilder/zz1050-33.svg" },
    { id: "zz1052-30", nr: "ZZ 1052-30", name: "Fahrzeuge mit gefährlichen Gütern", art: "zusatz", bild: "images/schilder/zz1052-30.svg" },
    { id: "zz1052-31", nr: "ZZ 1052-31", name: "Fahrzeuge mit wassergefährdender Ladung", art: "zusatz", bild: "images/schilder/zz1052-31.svg" },
    { id: "zz1053-30", nr: "ZZ 1053-30", name: "Parken in gekennzeichneten Flächen erlaubt", art: "zusatz", bild: "images/schilder/zz1053-30.svg" },
    { id: "zz1053-31", nr: "ZZ 1053-31", name: "mit Parkschein; vor 29", art: "zusatz", bild: "images/schilder/zz1053-31.svg" },
    { id: "zz1053-32", nr: "ZZ 1053-32", name: "gebührenpflichtig; vor 29", art: "zusatz", bild: "images/schilder/zz1053-32.svg" },
    { id: "zz1053-33", nr: "ZZ 1053-33", name: "Massenangabe – 7,5 t zulässige Gesamtmasse einschließlich Anhänger…", art: "zusatz", bild: "images/schilder/zz1053-33.svg" },
    { id: "zz1053-34", nr: "ZZ 1053-34", name: "auf dem Seitenstreifen; vor 29", art: "zusatz", bild: "images/schilder/zz1053-34.svg" },
    { id: "zz1053-35", nr: "ZZ 1053-35", name: "bei Nässe; vor 29", art: "zusatz", bild: "images/schilder/zz1053-35.svg" },
    { id: "zz1053-36", nr: "ZZ 1053-36", name: "Durchgangsverkehr; vor 29", art: "zusatz", bild: "images/schilder/zz1053-36.svg" },
    { id: "zz1053-37", nr: "ZZ 1053-37", name: "Massenangabe – 12 t zulässige Gesamtmasse einschließlich Anhänger…", art: "zusatz", bild: "images/schilder/zz1053-37.svg" },
    { id: "zz1053-38", nr: "ZZ 1053-38", name: "Querparken als Sinnbild; am 29", art: "zusatz", bild: "images/schilder/zz1053-38.svg" },
    { id: "zz1053-39", nr: "ZZ 1053-39", name: "Schrägparken als Sinnbild; am 29", art: "zusatz", bild: "images/schilder/zz1053-39.svg" },
    { id: "zz1053-52", nr: "ZZ 1053-52", name: "nur innerhalb gekennzeichneter Parkflächen; am 29", art: "zusatz", bild: "images/schilder/zz1053-52.svg" },
    { id: "zz1053-53", nr: "ZZ 1053-53", name: "Parken mit Parkschein in gekennzeichneten Flächen; am 29", art: "zusatz", bild: "images/schilder/zz1053-53.svg" },
    { id: "zz1053-54", nr: "ZZ 1053-54", name: "während des Ladevorgangs (15", art: "zusatz", bild: "images/schilder/zz1053-54.svg" },
    { id: "zz1060-31", nr: "ZZ 1060-31", name: "Haltverbot auch auf dem Seitenstreifen - rechts; seit 9", art: "zusatz", bild: "images/schilder/zz1060-31.svg" },
    { id: "zz1060-32", nr: "ZZ 1060-32", name: "Auch Kraftomnibusse und PKW mit Anhängern (im Bereich von LKW-Kontrollen); am 29", art: "zusatz", bild: "images/schilder/zz1060-32.svg" },
    { id: "zz1060-33", nr: "ZZ 1060-33", name: "Massenangabe – 2,8 t; nur in Verbindung mit Zeichen 277", art: "zusatz", bild: "images/schilder/zz1060-33.svg" },
    { id: "zz1060-34", nr: "ZZ 1060-34", name: "Haltverbot auch auf dem Seitenstreifen - links; neu seit 9", art: "zusatz", bild: "images/schilder/zz1060-34.svg" }
  ];

  var TEILE = [
    { id: "gefahr", label: "Gefahrzeichen", art: { gefahr: 1 } },
    { id: "vorschrift", label: "Vorschriftzeichen", art: { vorschrift: 1, quadrat: 1, gebot: 1, verbot: 1, halt: 1 } },
    { id: "richt", label: "Richtzeichen", art: { richt: 1, umleitung: 1 } },
    { id: "einrichtung", label: "Verkehrseinrichtungen", art: { einrichtung: 1 } },
    { id: "zusatz", label: "Zusatzzeichen", art: { zusatz: 1 } }
  ];
  var query = "";
  var localTeil = "";

  function teilOf(entry) {
    var found = TEILE[0].id;
    TEILE.forEach(function (teil) { if (teil.art[entry.art]) found = teil.id; });
    return found;
  }

  function signGroup(value) {
    var gruppe = value || "";
    if (window.AMK_GRUPPEN && typeof window.AMK_GRUPPEN.canon === "function") gruppe = window.AMK_GRUPPEN.canon(gruppe);
    return gruppe === "verkehr";
  }

  function teilNow() {
    var params = new URLSearchParams(location.search);
    var teil = params.get("teil") || "";
    if (signGroup(params.get("gruppe")) && TEILE.some(function (entry) { return entry.id === teil; })) {
      localTeil = teil;
      return teil;
    }
    return localTeil || TEILE[0].id;
  }

  function apply() {
    var teil = teilNow();
    var q = query.toLocaleLowerCase("de");
    document.querySelectorAll("[data-schilder]").forEach(function (form) {
      var stapel = form.hasAttribute("data-stapel");
      form.querySelectorAll(".kauf-cats [data-teil]").forEach(function (button) {
        var on = button.getAttribute("data-teil") === teil;
        button.setAttribute("aria-pressed", on ? "true" : "false");
      });
      form.querySelectorAll("[data-schild]").forEach(function (row) {
        var title = row.querySelector("strong, h3");
        var text = (title ? title.textContent : "").toLocaleLowerCase("de");
        var such = !(q && text.indexOf(q) === -1);
        row.hidden = stapel ? !such : row.getAttribute("data-teil") !== teil || !such;
      });
      if (stapel) {
        form.querySelectorAll(".kauf-abschnitt").forEach(function (section) {
          section.hidden = !section.querySelector("[data-schild]:not([hidden])") && !section.querySelector(".sortiment-hinweis");
        });
      }
    });
  }

  function assetRoot() {
    var nodes = document.getElementsByTagName("script");
    var i;
    for (i = 0; i < nodes.length; i++) {
      var src = nodes[i].getAttribute("src") || "";
      var at = src.indexOf("js/schilder.js");
      if (at >= 0) return src.slice(0, at);
    }
    return "";
  }

  function esc(value) {
    return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  document.querySelectorAll("[data-schilder]").forEach(function (form) {
    var list = form.querySelector("[data-schild-liste]");
    if (!list || !window.AMK_TYPWAHL) return;
    if (!form.querySelector("[data-schild-suche]")) {
      var suche = document.createElement("label");
      suche.className = "field";
      suche.innerHTML = 'Suche <input type="search" data-schild-suche placeholder="Nummer oder Name" autocomplete="off">';
      form.insertBefore(suche, list);
      suche.querySelector("input").addEventListener("input", function (event) {
        query = event.target.value || "";
        apply();
      });
    }
    if (!form.hasAttribute("data-ohne-pills")) {
      var nav = document.createElement("div");
      nav.className = "kauf-cats";
      nav.setAttribute("role", "navigation");
      nav.setAttribute("aria-label", "Unterkategorien");
      nav.innerHTML = TEILE.map(function (teil) {
        return '<button type="button" class="chip" data-teil="' + teil.id + '" aria-pressed="false">' + esc(teil.label) + "</button>";
      }).join("");
      form.insertBefore(nav, list);
      nav.addEventListener("click", function (event) {
        var button = event.target.closest("[data-teil]");
        if (!button) return;
        var id = button.getAttribute("data-teil") || "";
        localTeil = id;
        apply();
        document.dispatchEvent(new CustomEvent("amk-zeichen", { detail: id }));
      });
    }
    var kachel = form.getAttribute("data-vorgang") !== "miete";
    var karten = ZEICHEN.map(function (entry) {
      var bild = '<img src="' + esc(assetRoot() + entry.bild) + '" alt="" width="96" height="96" loading="lazy" decoding="async">';
      return window.AMK_TYPWAHL.card({
        name: "schild",
        value: entry.id,
        title: entry.nr + " " + entry.name,
        media: kachel ? bild : '<span class="pick-bild">' + bild + "</span>",
        panelId: "menge-panel-schild-" + entry.id,
        inputId: "menge-schild-" + entry.id,
        data: { schild: entry.id, teil: teilOf(entry) },
        kachel: kachel,
        href: kachel ? assetRoot() + "produkt/schild-" + entry.id + "/" : ""
      });
    }).join("");
    if (kachel && form.hasAttribute("data-stapel")) {
      list.innerHTML = TEILE.map(function (teil) {
        var teilKarten = ZEICHEN.filter(function (entry) { return teilOf(entry) === teil.id; }).map(function (entry) {
          var bild = '<img src="' + esc(assetRoot() + entry.bild) + '" alt="" width="96" height="96" loading="lazy" decoding="async">';
          return window.AMK_TYPWAHL.card({
            name: "schild",
            value: entry.id,
            title: entry.nr + " " + entry.name,
            media: bild,
            panelId: "menge-panel-schild-" + entry.id,
            inputId: "menge-schild-" + entry.id,
            data: { schild: entry.id, teil: teil.id },
            kachel: true,
            href: assetRoot() + "produkt/schild-" + entry.id + "/"
          });
        }).join("");
        return '<section class="kauf-abschnitt" data-abschnitt="' + teil.id + '" id="kauf-teil-' + teil.id + '"><h2>' + esc(teil.label) + '</h2><div class="tiles">' + teilKarten + '</div></section>';
      }).join("");
    } else {
      list.innerHTML = kachel
        ? '<div class="tiles">' + karten + "</div>"
        : '<fieldset class="pick-set"><legend>Typ</legend><div class="picks">' + karten + "</div></fieldset>";
    }

    liesSchilder(form);

    function writeCart(interactive) {
      if (!window.AMK_WUNSCH || typeof window.AMK_WUNSCH.replace !== "function") return;
      var lines = [];
      var invalid = null;
      ZEICHEN.forEach(function (entry) {
        if (invalid) return;
        var box = form.querySelector('input[name="schild"][value="' + entry.id + '"]');
        if (!box || !box.checked) return;
        var qtyField = form.querySelector("#menge-schild-" + entry.id);
        var qty = parseInt(qtyField && qtyField.value, 10);
        if (!qty || qty < 1 || qty > 9999) {
          invalid = qtyField;
          return;
        }
        var vorgang = form.getAttribute("data-vorgang") === "miete" ? "miete" : "kauf";
        lines.push({
          id: vorgang + ":schild:" + entry.id,
          name: entry.nr + " " + entry.name,
          qty: qty,
          kat: "verkehrssicherung"
        });
      });
      if (invalid) {
        invalid.setAttribute("aria-invalid", "true");
        if (!interactive) return;
        var row = invalid.closest("[data-schild]");
        if (row && row.hidden && window.AMK_SCHILDER_UI && window.AMK_SCHILDER_UI.open) {
          window.AMK_SCHILDER_UI.open(row.getAttribute("data-teil") || "");
        }
        invalid.focus();
        return;
      }
      var vorgang = form.getAttribute("data-vorgang") === "miete" ? "miete" : "kauf";
      var noteField = form.elements.hinweis;
      var note = noteField ? String(noteField.value || "").trim() : "";
      if (!lines.length && !note && interactive && !form.hasAttribute("data-leer-ok")) {
        var first = form.querySelector('[data-schild]:not([hidden]) input[name="schild"]');
        if (first) first.focus();
        return;
      }
      if (note) {
        lines.push({
          id: vorgang + ":schild:hinweis",
          name: "Verkehrsschilder",
          qty: 1,
          kat: "verkehrssicherung",
          sammel: true,
          note: note
        });
      }
      var vorgangNow = form.getAttribute("data-vorgang") === "miete" ? "miete" : "kauf";
      ZEICHEN.forEach(function (entry) {
        var box = form.querySelector('input[name="schild"][value="' + entry.id + '"]');
        if (box && box.checked) return;
        if (window.AMK_WUNSCH.remove) window.AMK_WUNSCH.remove(vorgangNow + ":schild:" + entry.id);
      });
      if (!note && window.AMK_WUNSCH.remove) window.AMK_WUNSCH.remove(vorgangNow + ":schild:hinweis");
      if (!lines.length) return;
      if (interactive) window.AMK_WUNSCH.replace(lines);
      else {
        var kept = window.AMK_WUNSCH.load().filter(function (item) {
          return !lines.some(function (line) { return line.id === item.id; });
        });
        lines.forEach(function (line) { kept.push(line); });
        window.AMK_WUNSCH.save(kept, true);
      }
    }

    function winkel(event) {
      if (form.getAttribute("data-vorgang") === "miete" || !window.AMK_KAUF_STORE) return;
      var card = event.target.closest && event.target.closest(".kauf-produkt");
      if (card) window.AMK_KAUF_STORE.winkel(card, event.target);
    }

    form.addEventListener("change", function (event) {
      winkel(event);
      var box = event.target;
      if (box && box.name === "schild" && !box.checked && window.AMK_WUNSCH && window.AMK_WUNSCH.remove) {
        var vorgang = form.getAttribute("data-vorgang") === "miete" ? "miete" : "kauf";
        window.AMK_WUNSCH.remove(vorgang + ":schild:" + box.value);
      }
      if (form.getAttribute("data-vorgang") !== "miete") writeCart(false);
    });

    form.addEventListener("input", function (event) {
      if (form.getAttribute("data-vorgang") === "miete") return;
      winkel(event);
      var target = event.target;
      if (!target || (target.type !== "number" && target.name !== "hinweis")) return;
      writeCart(false);
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      writeCart(true);
    });

    if (form.getAttribute("data-vorgang") !== "miete") {
      form.querySelectorAll('button[type="submit"]').forEach(function (button) {
        var link = document.createElement("a");
        link.className = "btn";
        link.href = assetRoot() + "anfrage/";
        link.textContent = "Zum Anfragekorb";
        button.replaceWith(link);
      });
    }
  });

  window.AMK_SCHILDER = ZEICHEN;
  window.AMK_SCHILDER_TEILE = TEILE.map(function (teil) { return teil.id; });
  function liesSchilder(form) {
    if (!form || form.getAttribute("data-vorgang") === "miete") return;
    if (!window.AMK_WUNSCH || !window.AMK_WUNSCH.load) return;
    var saved = {};
    window.AMK_WUNSCH.load().forEach(function (item) { saved[item.id] = item; });
    form.querySelectorAll('input[name="schild"]').forEach(function (box) {
      var card = box.closest(".kauf-produkt");
      var field = card ? card.querySelector("[data-menge]") : form.querySelector("#menge-schild-" + box.value);
      var item = saved["kauf:schild:" + box.value];
      var qty = item && item.qty ? item.qty : 0;
      if (qty > 9999) qty = 9999;
      box.checked = qty > 0;
      if (field) field.value = String(qty);
      if (!card && box && window.AMK_TYPWAHL) window.AMK_TYPWAHL.reveal(box, false);
    });
  }

  window.AMK_SCHILDER_UI = {
    sync: apply,
    lies: function () {
      document.querySelectorAll("[data-schilder]").forEach(liesSchilder);
    },
    open: function (id) {
      if (TEILE.some(function (entry) { return entry.id === id; })) localTeil = id;
      apply();
    },
    filter: function (value) {
      query = value || "";
      apply();
    }
  };
  document.querySelectorAll("[data-schild-liste]").forEach(function (list) { list.hidden = true; });
  fetch(assetRoot() + "data/katalog.json")
    .then(function (response) { return response.json(); })
    .then(function (data) {
      var slugs = {};
      (Array.isArray(data) ? data : []).forEach(function (item) {
        if (item && item.slug) slugs[item.slug] = 1;
      });
      document.querySelectorAll("[data-schilder]").forEach(function (form) {
        form.querySelectorAll("[data-schild]").forEach(function (row) {
          var id = row.getAttribute("data-schild") || "";
          if (!slugs["schild-" + id]) row.remove();
        });
        form.querySelectorAll(".kauf-abschnitt").forEach(function (section) {
          if (section.querySelector("[data-schild]")) return;
          var heading = section.querySelector("h2");
          var tiles = section.querySelector(".tiles");
          if (tiles) tiles.innerHTML = '<p class="sortiment-hinweis">Demnächst</p>';
          else section.insertAdjacentHTML("beforeend", '<p class="sortiment-hinweis">Demnächst</p>');
          if (heading) heading.hidden = false;
        });
        var list = form.querySelector("[data-schild-liste]");
        if (list) list.hidden = false;
        if (!form.querySelector("[data-schild]")) {
          if (list && !list.querySelector(".kauf-abschnitt") && !list.querySelector(".sortiment-hinweis")) {
            list.innerHTML = '<p class="sortiment-hinweis">Demnächst</p>';
          }
          var field = form.querySelector(".field");
          if (field) field.hidden = true;
        }
      });
      apply();
    })
    .catch(function () {
      document.querySelectorAll("[data-schilder]").forEach(function (form) {
        var list = form.querySelector("[data-schild-liste]");
        if (!list) return;
        list.hidden = false;
        list.innerHTML = '<p class="sortiment-hinweis">Demnächst</p>';
      });
    });
})();
