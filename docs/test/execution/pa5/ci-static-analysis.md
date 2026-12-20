# PA5 foundation verification

Issue [#63](https://github.com/buikhoa130406/se-project-t04/issues/63) brings up the React workspace, Express REST app, PostgreSQL connection and CI. The initial checks use Node.js 24.

| Check | Command | Evidence |
| --- | --- | --- |
| Static analysis | `npm run lint` | ESLint checks the application and test sources. |
| Frontend build | `npm run build` | Outputs `src/web/dist/`. |
| API foundation tests | `npm run test:unit` | Four checks for PostgreSQL readiness, failed readiness, router mounting and malformed JSON. These checks inject a database adapter. |
| Database smoke | `GET /api/v1/health` | A 200 response records that the API executed `SELECT 1`. A separate run with the agreed fixtures is tracked after #64. |

The CI workflow runs lint, build and unit tests on PRs. Record the run URL for the submitted commit in the PA5 report.
