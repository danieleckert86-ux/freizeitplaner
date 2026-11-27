# Ergänzungen am 15.11.2026

- Veranstaltungen: Kleine Konzerte. Augsburg-City-Kalender, begrenzt auf sieben kleine Augsburger Spielstätten. Kategorie Konzert sowie klar bezeichnete Live-/Song-Slam-/Rap-Abende; keine Clubnächte, Theaterstücke oder großen Hallen. Keine Vollständigkeitsbehauptung. 22 Termine beim aktuellen Abruf.
- Touren: drei Spaziergänge, drei Radrunden, drei Wanderungen. Details aufklappbar; Originalkarte verlinkt. Vorhandene Fotos lokal als WebP. Distanzen ohne Zuweg/Anfahrt; bei der Welterbe-Streckentour Rückfahrt zusätzlich. Stadtwald: mangels offizieller Distanz keine erfundene Kilometerangabe, eine Stunde nur als Planungsrahmen markiert.
- Schwimmen: Bäder & Sauna / Lernen. Acht Lernstufen mit Übungsumfang, Anleitung, Fehlern und Weitergeh-Kriterium. Fortschritt nur in lokalem, versioniertem Browser-Speicher. Schwimmlehrquellen STA, Swim England und Sport Singapore. Ein geprüftes Swim-England-Atemvideo in zwei passenden Lernstufen; Player erst nach Klick. Keine KI-generierten Technikbilder.
- Keine neue Datenbank, Tabellen, Cronjobs oder laufende API-Abonnements. Touren und Lerninhalte statisch, bedarfsgerecht als JavaScript-Modul geladen. Konzerte nutzen vorhandenen 6-Stunden-Cache und werden nur beim Öffnen angefragt. Kein neues Polling. Beim Wechsel von Bädern auf Lernen werden die bisherigen Bäder-Abrufe abgemeldet.

## Quellen und Medien

Die Originalquellen stehen unmittelbar an den Touren bzw. unter den Lernschritten. Tourbilder sind verkleinerte Vorschauen der verlinkten Tour-/Ortsquelle, keine exakten Navigationskarten. Originaldateien: AVV Wertachauen, Regio Augsburg Stadtwald, Komoot-Welterbe und Auensee/Wertach sowie Tourenportal Augsburger Land und Naturpark Ammergauer Alpen. Keine generierten Landschaftsfotos. Medienhinweise stehen jeweils in den aufklappbaren Tourdetails.

Die Reihenfolge und Dosierung der Übungen sind eigene Startvorschläge, kein offizieller Verbandskurs und keine Erfolgsgarantie. Kein Atemanhalten oder Hyperventilieren. Neue Übungen stehtief und im beaufsichtigten Becken. Technikqualität steuert die Progression statt eines festen Wochenplans.

## Verifikation

167 Tests inklusive neuer Konzertparser-Tests bestanden. Produktionsbuild erfolgreich. Browserprüfung und Live-Endpunkte siehe abschließenden Eintrag.

Browser: Desktop und schmale CSS-Ansicht mit 340 px geprüft, ohne horizontales Überlaufen. Lernschritt öffnen/zurück/weiter, Fortschritt nach Neuladen und Entfernen geprüft; YouTube-Player startet erst nach Klick. Drei Tourenarten sowie 2-Stunden-Filter geprüft. Spaziergangbilder im Browser geladen. Live-Konzert-API: HTTP 200, 22 Termine, Quelle ok. Keine Aussage über vollständige Videowiedergabe auf einem echten iPhone.

Zusätzlich: initiale Bereichsauswahl bis zum Lesen des Direktlinks verzögert. So werden Wetterdaten und allgemeine Veranstaltungstipps bei Direktlinks zu anderen Bereichen nicht kurz mitgeladen.
