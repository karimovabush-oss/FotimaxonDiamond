---
name: Firebase вместо собственного API
description: Решение владельца о бесплатном managed backend и границах настройки.
---

Каталог и админка должны использовать Firebase Authentication email/password + Cloud Firestore на Spark.
Админка остаётся на том же сайте по `/#/admin`, витрина — на существующем Render Static Site.
Отдельный Node API, PostgreSQL, Cloud Functions, Firebase Storage, App Hosting и переход на Blaze не нужны.
Старые предложения о Render API/PostgreSQL больше не соответствуют выбранному направлению.

**Why:** владелец не хочет отдельный сайт, платный API-сервер и самостоятельное управление инфраструктурой.

**How to apply:** один production-источник — Firestore с серверными Security Rules. Демо-товары только в
явно отделённом локальном Preview/test adapter, без автоматической загрузки в реальный проект.
Без конфигурации production должен закрывать управление и показывать недоступность каталога.
Реальный Firebase project, пользователя и admin role владелец настраивает через свою консоль;
не просить пароль в чат, не создавать известного администратора и не включать billing.
Не обещать, что одного создания проекта достаточно: нужны правила, авторизация, роль и публичный Web config.

Для явно Preview-only конфигурации, которую пользователь запрещает включать в Git, использовать
игнорируемый `.env.local`, а не публичные development environment settings Replit.

**Why:** managed environment settings могут записывать публичные значения в отслеживаемый `.replit`;
область development сама по себе не означает хранение вне Git.

**How to apply:** проверять `git check-ignore` и отсутствие значений в отслеживаемых файлах,
не сохранять сами значения в памяти. Не менять shared/production настройки ради Preview.
