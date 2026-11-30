---
name: Порядок публикации Fotimaxon
description: Зафиксированная пользователем схема разработки, GitHub и production-развёртывания сайта.
---

- Replit используется для разработки и тестирования; GitHub `karimovabush-oss/FotimaxonDiamond`, ветка `main`, — основной репозиторий; Render — production-хостинг с существующим Auto Deploy.
- Не создавать новый репозиторий GitHub, новый Render-сервис или production-сайт на Replit.
- Не отправлять изменения в GitHub без отдельного разрешения пользователя и не использовать кнопку Publish в Replit для рабочего сайта. После разрешения выполнить Commit + Push только в `main`, затем позволить существующему Render Auto Deploy развернуть изменения.
- Не оставлять в `package-lock.json` ссылки на `package-firewall.replit.internal`: Render не может разрешить внутренний Replit-хост; использовать публичные URL либо lock-файл без registry-resolved URL с сохранением версий и integrity.
- Для админки выбран Firebase Spark вместо Render API/PostgreSQL (см. firebase-architecture.md). Не создавать платные ресурсы и не менять Static Site, DNS и домен; будущая настройка Web config и публикация требуют отдельного разрешения.

**Why:** пользователь задал эту схему и границу одобрения, чтобы production обновлялся только через существующий Render. Одна сборка Render также завершилась с `ENOTFOUND`, потому что lock-файл ссылался на внутренний Replit package firewall.

**How to apply:** разрабатывать и проверять в Replit Preview, перед отправкой в Render проверять URL пакетов в lock-файле, тестировать чистый `npm install` и `npm run build`, не публиковать или отправлять изменения до отдельного разрешения.
