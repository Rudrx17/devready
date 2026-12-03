# Run the assessment demo

Use Java 21, PostgreSQL 17, Node compatible with the locked Vite release, and the backend environment settings in `backend/.env.example`. Keep real credentials in `backend/.env`. Always launch Maven from `backend` so Spring can find that file. The first launch applies Flyway migrations and imports the coding bank.

## Run locally

From the repository root, open two PowerShell windows.

```powershell
Set-Location backend
.\mvnw.cmd spring-boot:run
```

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

Open http://localhost:5173, register, and start an aptitude round. Submit six calibration answers, then refresh during the first adaptive question. Its number and deadline should remain the same. Finish early to inspect topic feedback, score history and integrity events. Open Profile to see persisted topic levels. No external service is required for this demo.

## Enable code execution

Use a running Judge0 CE-compatible instance. Put its base URL in `JUDGE0_URL` in the backend environment and restart Spring. The server creates submissions with `POST /submissions` and polls `GET /submissions/{token}?fields=status`. The adapter accepts the optional Judge0 `X-Auth-Token` via `JUDGE0_AUTH_TOKEN`. For RapidAPI set both `JUDGE0_RAPIDAPI_KEY` and `JUDGE0_RAPIDAPI_HOST` in the backend environment. Confirm the Java, Python and C++ IDs against the instance's `/languages` response. A session can start without Judge0, but a run or coding submission needs the service.

Choose Coding, read the displayed input contract, and enter a complete stdin/stdout program. Run samples, then submit. Refresh restores the question and deadline; the editor draft is stored in this tab. An unavailable judge returns HTTP 503 without recording an incorrect submission. Source code is only sent to the configured judge. Hidden tests are retained by the backend.

## Optional integrations

- GitHub requires OAuth app credentials and the exact callback URL in the environment example. It contributes public profile statistics only.
- Codeforces accepts a public handle. The stored rating can seed calibration. Per-topic counts are based on distinct accepted problems among the latest 500 submissions with supported tags.
- LeetCode is disabled by default. Enable only with an authorized, compatible GraphQL endpoint. The adapter requests accepted totals at most once per account in 24 hours.
- Gemini requires an API key and a model that supports JSON responses. It receives weak topics and process observations. Invalid, unavailable or empty responses use template feedback. Scoring is deterministic.
- Users can enter skills manually, or explicitly send a PDF of up to 1 MB to Gemini. They review the suggested skills before saving. DevReady keeps the confirmed list only.

## Verification

```powershell
Set-Location backend
.\mvnw.cmd test
```

The HTTP integration tests use PostgreSQL, create temporary users and exercise both round types. Coding tests use a judge fixture. Separate HTTP adapter tests use loopback providers. For manual verification of code execution, run a submission against your configured Judge0 instance.

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run build
```
