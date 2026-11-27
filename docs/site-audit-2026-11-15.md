# Freizeitblick · Gesamtprüfung am 15.11.2026

## Ergebnis der Live-Abfragen
Alle 19 untersuchten Datenrouten antworteten mit HTTP 200. Die Einzelstatus in den Antworten waren bei der Prüfung erfolgreich: Wetter, Fahrradwetter/Regen, Radar, Pegel/Temperatur und Verlauf, vier Badseiten, Bienenarchiv, Top-News, Netflix, Disney+, RTL+, Veranstaltungstipps, Hofflohmarktquellen, vier Veranstaltungsthemen und Neueröffnungen. Das ist eine Momentaufnahme, keine Verfügbarkeitsgarantie.

Veranstalter: Augsburg City; Kresslesmühle und Grand Slam; EOFT, Ocean, Banff, Bike, Alpen Film Festival und B/O/F/F; DAV und VHS Augsburg. Redaktionstipps: Neue Szene, Hallo Augsburg, Lifeguide plus Termindetails von Augsburg City. Hofflohmärkte: sieben Quellen erfolgreich, derzeit kein zukünftiger Termin. Die Pause eines Veranstalters bedeutet keine Pause aller Augsburger Initiativen. Alpen-Termine im Quellresultat betrafen München und werden entsprechend der Ortsvorgabe nicht gezeigt. B/O/F/F derzeit ohne Augsburger Termin.

## Bildabdeckung
39 Kinotitel mit Plakat, 147 Netflix-Titel und 54 Disney+-Titel mit Poster in den Quellergebnissen. Vier aktuelle Augsburger Filmtouren sowie 55 Slam-/Kabaretttermine mit Bildadresse. 17 Redaktionstipps mit Bildadresse. Fünf Bad-/Saunakarten und vier Bienenbilder vorhanden; geladene Bilder in Browser-Stichproben ohne Fehler. Pegel-Webcam geladen. Lazy-Bilder außerhalb des sichtbaren Bereichs sowie sämtliche Trailer konnten nicht vollständig einzeln geprüft werden.

Lücken: drei VHS-Reisevorträge ohne Veranstalterfoto, zwei ältere Neueröffnungen ohne Foto. Die geprüfte VHS-Originalseite stellt ebenfalls kein Foto bereit. Kajak: 32 Video-Vorschauen; Rückwärtsfähre mit PDF, Druckschlag mit Text, konkrete WW-IV-Kehrwasserfolge weiter ohne passende Lehrquelle. RTL+-Folgen werden bisher als Textkarten ohne Fotos geführt. News bleiben bewusst kompakte Textmeldungen. Keine falschen Symbolfotos als angebliche Originalbilder ergänzt.

## Umgesetzt
- Unnötigen Hintergrundabruf von 985 Veranstaltungseinträgen beim Start jeder Hauptkategorie entfernt. Neueröffnungen werden nur beim Öffnen dieses Bereichs und ausschließlich über den passenden Quellenfilter geladen. Die alte API-Standardantwort bleibt kompatibel.
- Streaming-Trailerinformationen erst nahe dem sichtbaren Bildschirmbereich anfordern; Videowiedergabe bleibt klickgesteuert.
- Hauptbereich in URL festhalten, damit Neuladen, Favoriten und geteilte Links zum richtigen Bereich führen.
- Veranstaltungen öffnen mit aktuellen Redaktionstipps statt einer derzeit leeren Hofflohmarktübersicht. Hauptreihenfolge unverändert; Spezialbereiche bleiben erhalten.
- Lange Filter-/Quellen- und Datumsregeln eingeklappt. Hofflohmarkt-Quellenstatus nicht mehr standardmäßig offen. Redundante News-Einleitung entfernt. Widersprüchliche globale Aussage „Ohne KI-Recherche“ entfernt, da News aus bestehender KI-Aufbereitung stammen.
- Neueröffnungen: sechs aktuelle Orte sofort, ältere Einträge aufklappbar statt langer Anfangsliste.
- Veranstaltungskarten behandeln fehlgeschlagene Bildabrufe und kennzeichnen fehlende Veranstalterfotos.

## Weitere sinnvolle Ergänzungen, noch nicht umgesetzt
Kleine Konzerte und konkrete Spazier-/Rad-/Wandertouren haben keine eigene gezielte Übersicht. Konzerte erscheinen bisher nur teilweise in Redaktionstipps. Vor einer Erweiterung wenige passende lokale Quellen wählen; keine breite ungefilterte Veranstaltungsliste übernehmen.
Streaming arbeitet aktuell mit 14 Tagen, nicht mit dem früher gewünschten 30-Tage-Fenster. Nicht stillschweigend erweitert, da zusätzliche Quellenabfragen entstehen. Fehlende Originalbilder nur ergänzen, wenn tatsächlich passende Quellenbilder vorliegen; besonders RTL+-Folgenfotos wären ein nächster Kandidat.

## Grenzen
Kein Zugriff auf Daniels lokales Safari, keine vollständige Videodekodierung aller Trailer und Kajakvideos. Quellenstatus und Bildadressen können sich ändern. Nicht jede externe Einzelveranstaltungs-, Ticket- oder Nachrichtenadresse wurde erneut geöffnet. Bestehende Sicherheitslogik für Wasser, Behandlung und Sonderöffnungszeiten bleibt erhalten.
