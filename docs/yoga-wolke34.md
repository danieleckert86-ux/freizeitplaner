# Wolke34 Yoga

Native Eversports calendar widget, ID 3fd39e0b-c746-43a1-8791-7017444e63b5, taken from the public embed on https://www.wolke34.de/buchungssystem/ on 2026-11-17. Integration matches https://helpcenter.eversportsmanager.com/de/wie-kann-man-das-neue-widget-integrieren : data-eversports-widget-id plus async module loader https://widget-static.eversports.io/loader.js .

Yoga is a main category after Swimming. Code and external script load only on opening Yoga, then the mounted widget is retained when switching categories to avoid duplicate initialization. No scraping, backend polling, new database, account credential handling or booking performed by Freizeitblick. The visible Eversports profile link is always available if browser blocking or login prevents embedded booking. The provider owns its live schedule, authentication, payment and cancellation flows.
