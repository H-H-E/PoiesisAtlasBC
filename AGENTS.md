# Working in Poiesis Atlas BC

- Run commands at the repository root. Use Node 24, pnpm 11.25.0 and Python 3.11+.
- Keep model calls and source processing outside the public app. Never commit secrets or student information.
- Edit data/fractions.json and the compiler together when changing the pilot schema. Do not edit generated.json directly.
- Pair generator changes with independent solution tests. Preserve seeded output or document version changes.
- Distinguish official BC curriculum wording, editorial mappings and proposed instructional ideas. Include evidence for research claims.
- Run pnpm check before submitting. Check the teacher view, mobile layout and printable sheet when changing UI.
