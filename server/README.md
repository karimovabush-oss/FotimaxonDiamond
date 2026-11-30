# Historical Node API — inactive

The current application uses Firebase Authentication + Cloud Firestore directly.
This directory and the old PostgreSQL migration/seed/password utilities are retained
only as historical source. They are not imported by the application, launched by
development/test scripts, exposed by Vite, or included in the production build.
Their direct runtime dependencies and npm entry points have been removed.

Do not run the old API or migration scripts and do not provision PostgreSQL for this site.
There is only one production source of catalog data: Cloud Firestore.
See `docs/catalog-api-setup.md` for the current setup.
