# Kajak Lernen · Stand 15.11.2026

35 statische Lektionen in drei Themenbereichen; redaktionelle Übungsniveaus WW I–IV. Freestyle separat gekennzeichnet. Übersicht mit Suche, Niveaufilter und lokalem Geübt-Status.

## Aktueller Aufbau
Pro Detailseite: ein Erklärvideo, eigene kurze Schrittfolge, häufige Fehler. Keine Phasenbilder, Kapitel, Zeitmarken, Grafiksimulationen, verwandten Techniken oder Übungs-Kästen. Bedingungen und Sicherheit sind in die Schrittfolge integriert.

32 Lektionen haben ein YouTube-Lehrvideo. Eine bietet einen Link zur bebilderten Originalanleitung (PDF), eine einen Link zur Textanleitung. Kehrwasserlinien unter Zeitdruck: fehlende passende Quelle klar auf Karte und Detailseite markiert; keine vermeintlich abgesicherte Anleitung angezeigt. Manche Grundlagenvideos werden für verschiedene Körpertechnik-Themen wiederverwendet; dies ist kenntlich gemacht. Richtungsboof nutzt das Boofvideo mit entsprechender Begleitseite. Kein Anspruch auf eine vollständig eigenständige WW-IV-Ausbildung.

## Quellen und Rechte
Medienzuordnung in lib/kayak-lesson-media.ts, redaktioneller Katalog in lib/kayak-learning.ts. Primärquellen: Michele Ramazza, Canoe Kayak Canada, NRS/Ken Whiting, Eric Jackson/Apex, AQ Outdoors, Cardiff International White Water, Matthew Brook, Paddle Australia und BCU/Pesda Press. Seitliches Ziehen, drehender Bugziehschlag und Wriggen erhalten unterschiedliche Videos. Druckschlag: Text von Tom Watson. Originalmedien verbleiben beim Urheber, keine kopierten Buchbilder. Bebilderte Fallbacks öffnen das Original-PDF beim Herausgeber; keine Übernahme geschützter Illustrationen.

Videotitel und Einbettungs-IDs anhand der Herausgeberseiten/Originalkanäle zugeordnet. In der Testumgebung war Video-Decodierung bereits eingeschränkt; eine vollständige Sichtung/Wiedergabeprüfung aller Filme konnte nicht erfolgen. Externe Anbieter können Einbettung, Verfügbarkeit und Inhalte ändern. Direktlink bleibt neben dem Player erreichbar.

## Technik und Kosten
KayakHub lädt den Lernbereich dynamisch; Live-Pegel und Webcam mounten beim direkten Lernaufruf nicht. Keine neue API-Route, Datenbankabfrage, KI-Anbindung, Abhängigkeit oder geplante Aufgabe. Videos und Vorschaubilder werden vor Klick nicht abgerufen. Nur das aktuell geöffnete Video wird als youtube-nocookie-Iframe geladen, ohne Autoplay. Wechseln/Schließen entfernt den Player. Medienkatalog und Texte sind gebündelte statische Daten. Geübt-Markierungen ausschließlich im versionierten localStorage, mit Sitzungsfallback.

Direktlink: /?bereich=kayak&kajak=lernen. Bestehende Live-Funktionen und sonstige Kategorien unberührt. Alte Grafik-Hilfsdateien bleiben für bestehende Tests vorhanden, sind im Lernbereich nicht mehr eingebunden.


## Kompakte Übersicht und Videovorschau
Großen Hero- und allgemeinen Sicherheitsblock entfernt. Sicherheitsbedingungen stehen weiter bei den konkreten Schrittfolgen. Detailseiten beginnen unmittelbar mit einem kontrastreichen, mobil vollbreiten Zur-Übersicht-Button; beim Öffnen wird der Artikelanfang statt der Überschrift angesprungen. Übersicht mit kleinem Titel und Geübt-Zähler. Videokarten zeigen die echte YouTube-Vorschau via lazy-loading IMG (keine API, kein Image-Optimizer). Bilder erzeugen direkte CDN-Abrufe bei YouTube, keine Datenbanklast. Bei fehlendem Video oder fehlgeschlagenem Bild bleibt der Quellenstatus sichtbar. Keine erfundenen Technikbilder.


## Kanuschule Versam integriert
15 Themen mit deutschsprachigem Versam-Video: Bogenschlag, Ankanten, Sitzhaltung, Balance, Boof, Strömung, Kehrwasser ein/aus, Vorwärtsfähre, Strömungsgrenzen, Surfen, Wellenzüge, Walzenerkennung, Linienwahl und diagonale Wellen/Jet-Ferry. Die Sprachangabe folgt den Mediendaten. Jet-Ferry-Schrittfolge angepasst; Walzenvideo klar als Erkennung eingeordnet. Vollständigere englische Quellen bleiben insbesondere für Vorwärtsschlag, Körperrotation, spezifische Schläge und Freestyle erhalten. Die konkrete WW-IV-Kehrwasserfolge bleibt als Quellenlücke markiert.
Kanalübersicht, ausgewählte Beschreibungen und Jet-Ferry-Transkript geprüft; keine vollständige visuelle Abnahme aller Filme. Keine neuen Laufzeit-APIs oder Datenbankabfragen.
