# Rodelbahn-Ampeln und Bahnzustand

Zwölf vorhandene Rodeltouren erhalten eine kompakte Statusanzeige in der Karte und ausführliche Quellenangaben im Steckbrief. Keine neue Unterauswahl. Keine Änderungen an Routen oder Fotos.

## Recherche und Datenquellen

- Firstalm: https://mondscheinrodeln.de/ – vom Betreiber selbst als aktuelle Rodelbedingungen verlinkt. Am Prüftag datiert der Bericht auf 20.03.2026; daher unbekannt statt aktueller Schließbehauptung.
- Wallberg: https://www.wallbergbahn.de/de/pistenstatus.html – exakt die Rodelbahn-Zeile und ihr Aktualisierungsdatum, getrennt von Skiroute und Kabinenbahn.
- Eschach: https://www.schwaerzenlifte.de/schneebericht-eschach – expliziter Rodelstatus; die HTML-Antwort enthält aktuell Platzhalter. Ohne lesbaren Bericht bleibt die Ampel unbekannt, Quelle wird verlinkt.
- Stubental: https://www.tannheimertal.com/de/live/geoeffnete-anlagen – exakte Rodelstrecke „Alpe Stubental – Jungholz“, nicht die gleichnamige Hütte. Laufender Anlagenbericht ohne separates Meldedatum: Abrufdatum ist ausdrücklich als Abruf markiert.
- Eckbauer: öffentliches Intermaps-Lift- und Pistenreport-Modul, Region 601, exakt die Rodelbahn Eckbauer. Icons anhand der veröffentlichten Legende zugeordnet.
- Rodelführer.de: eine gemeinsame Bahnzustandsübersicht für Firstalm, Hirschberghaus, Wallberg, Reiseralm, Milchhäusl, Martinshütte, Eckbauer, Tannenhütte und Hornbahn. Datierte Nutzermeldungen sind Zustandshinweise, keine offizielle Freigabe.
- Hündeleskopf und Hornbahn: Betreiber-Wintersportbericht bzw. Betriebsstatus verlinkt. Deren dynamische Inhalte sind derzeit nicht zuverlässig automatisch lesbar. Keine Ableitung der Bahnöffnung aus Hütten- oder Gondelöffnungszeiten.

## Interpretation

Grün nur bei explizitem Betreiberstatus. Gelb für eingeschränkten Betrieb, aktuelle Nutzermeldungen und widersprüchliche aktuelle Berichte. Rot bei expliziter Betreiberschließung. Grau ohne aktuellen belastbaren Status. Texte ergänzen Farben.

Schnee/Bahnzustand wird nur übernommen, wenn ausdrücklich gemeldet. Keine Berechnung aus Wetter, allgemeinen Schneehöhen oder Werbetexten. Quellen älter als zwei Kalendertage oder mit fehlgeschlagenem Abruf werden nicht für aktuelle Ampel/Schneequalität benutzt; Originaldatum und Bericht bleiben im Steckbrief sichtbar. Undatierte Nutzermeldungen werden ausgeschlossen.

## Betrieb und Prüfung

Ein gemeinsamer API-Aufruf nur im Rodelbereich, CDN-Cache 30 Minuten, Quellencache zwei Stunden, Aktualisierung nach zwei Stunden bei sichtbarem Bereich und auf manuellem Refresh. Bestehender Vercel-Quellencache, keine Neon-/Datenbankabfragen, keine neue bezahlte API, kein Hintergrund-Cron.

190 Tests bestanden, darunter Status-Negationen, Berichtsalter, Zukunftsdaten, Quellenausfälle, Operator-vs.-Nutzermeldungen, widersprüchliche Berichte und quellenspezifische Parser. Reale HTML-Antworten auf die Parser geprüft.
