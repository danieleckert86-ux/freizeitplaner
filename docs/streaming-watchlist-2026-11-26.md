# Gemerkte Serien und Streaming-Verfügbarkeit

Neun persönliche Serienempfehlungen werden einmalig in die vorhandene Merkliste übernommen. Bereits gemerkte Serien werden über ihre stabile JustWatch-ID erkannt. Die vorhandenen Einträge bleiben erhalten. Entfernte Empfehlungen werden nach einem Neuladen nicht erneut importiert.

Jede Streamingkarte prüft unabhängig vom ursprünglichen Anbieter Netflix, MagentaTV/MagentaTV+ und Disney+ für Deutschland. Abo-Angebote haben Vorrang vor Kauf-/Leihangeboten. Zugekaufte Channels (z. B. Apple TV oder WOW) gelten nicht als Bestandteil des MagentaTV-Abos. Die Anzeige verlinkt direkt zum passenden Anbieter und nennt den Zeitpunkt der erfolgreichen Prüfung.

Die Prüfung erfolgt serverseitig anhand des JustWatch-Titels, auch für Serien außerhalb des Neuheitenfensters. Erfolgreiche Ergebnisse werden vier Stunden zwischengespeichert. Bei Quellenfehlern bleibt ein älterer Stand als solcher gekennzeichnet erhalten; ohne erfolgreichen Abruf wird „Unbekannt“ angezeigt. Fehler werden nie als fehlende Verfügbarkeit gewertet. Beim erneuten Öffnen, Fensterfokus und über „Aktualisieren“ wird der aktuelle Cache-Stand geladen.

Trailer verwenden weiterhin die bestehende TMDB-Recherche mit eindeutiger IMDb-ID und Produktionsjahr; ohne abrufbaren Trailer bleibt die YouTube-Suche zugänglich. Die bestehende Speicherung der Merkliste im Browser bleibt erhalten.

Validiert: TypeScript, Produktions-Build, Tests für Abo-/Kauf-Zuordnung, sichere Links, Import ohne Duplikate und Persistenz; reale JustWatch-Abfragen anhand von Titelpfad und Titel-ID.
