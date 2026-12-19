# DevReady

DevReady is a technical interview practice app with two timed tracks. In a coding round, learners run Java, Python or C++ against public samples, inspect the output and submit for hidden checks. In an aptitude round, they answer multiple-choice questions. The next question's difficulty adapts as answers arrive. After a round, the report shows the difficulty path, topic accuracy and a suggested next action. The practice notebook turns eligible missed aptitude questions into untimed follow-ups.

## Screenshots

The following screens use demo learner data.

**Coding round.** The Python solution for *Sum of array* passes both public samples. Each result shows what the program printed alongside the expected output.

![Coding workspace showing the Python editor and two accepted samples with outputs 10 and -2](docs/screenshots/coding-round.png)

**During an aptitude round**, the learner can see the prompt, choose an answer and check the time remaining.

![Timed aptitude round with a successive-discounts question, four answer choices and a countdown](docs/screenshots/aptitude-round.png)

**Session report.** The topic breakdown and difficulty chart explain the round, and the recommendation links to a specific skill.

![Session report showing four correct answers out of seven and a recommendation to practise percentages](docs/screenshots/session-report.png)

**Practice notebook.** A learner can read the worked solution for a missed question and try a fresh question on the same skill.

![Percentage practice showing a worked discount calculation beside an unanswered follow-up question](docs/screenshots/practice-notebook.png)

**After practising**, the profile shows each topic’s estimated level alongside the number of answers behind it.

![Profile showing level estimates and answer counts for quantitative reasoning, logical reasoning and arrays](docs/screenshots/topic-progress.png)

## What runs where

| Component | Local address | Purpose |
| --- | --- | --- |
| React + Vite (`frontend/`) | `http://localhost:5173` | Browser UI and development proxy for `/api` |
| Spring Boot (`backend/`) | `http://localhost:8080` | Authentication, sessions, scoring, reports and integrations |
| PostgreSQL | `localhost:5432` | Application data. Flyway manages the schema |
| Judge0 CE | `http://127.0.0.1:2358` in the local setup | Runs coding submissions. Aptitude works independently |

## First-time setup on Windows

Install JDK 21, PostgreSQL (17 was used for the local demo), Git, and Node.js with npm. The locked Vite version supports Node 20.19+ within major 20, or Node 22.12+. The backend includes a Maven wrapper. Check the tools in PowerShell with `java -version`, `node -v` and `npm.cmd -v`.

### 1. Get the project

```powershell
git clone https://github.com/Rudrx17/devready.git
Set-Location devready
```

If you already have the checkout, open PowerShell in its root. The commands below use relative paths.

### 2. Create the databases

Connect to the `postgres` database as an administrator using psql or pgAdmin Query Tool. Run each statement separately with autocommit enabled. Replace the password locally. For an existing installation, create only the resources you still need.

```sql
CREATE USER devready WITH PASSWORD 'replace-with-a-local-password';
CREATE DATABASE devready OWNER devready;
CREATE DATABASE devready_test OWNER devready;
```

### 3. Configure the backend

```powershell
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
notepad backend/.env
```

Set `DB_NAME=devready`, `DB_USER=devready` and `DB_PASSWORD` to the role's password. Generate a signing secret locally and paste the resulting value into `JWT_SECRET`:

```powershell
$keyBytes = New-Object byte[] 48
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($keyBytes)
$rng.Dispose()
[Convert]::ToBase64String($keyBytes)
```

Keep secrets in the gitignored `backend/.env`. Set `JUDGE0_URL=http://127.0.0.1:2358` if using the local judge below, or enter your own Judge0 base URL. Restart Spring Boot after editing this file. Optional provider settings are listed in [the environment template](backend/.env.example).

### 4. Install frontend dependencies

```powershell
Set-Location frontend
npm.cmd ci
```

## Daily startup

Start PostgreSQL. For coding rounds, start the configured Judge0 service too. With the WSL setup below, open Ubuntu and run:

```bash
cd ~/devready-judge/judge0-v1.13.1
sudo docker compose up -d
sudo docker compose ps
```

Keep the Ubuntu terminal open during the demo. Open **two PowerShell terminals at the repository root**.

**Terminal 1 — backend**

```powershell
Set-Location backend
.\mvnw.cmd spring-boot:run
```

Wait for `Started BackendApplication`. Starting from `backend` lets Spring load its local `.env`. Flyway applies pending migrations and the application loads its coding question bank.

**Terminal 2 — frontend**

```powershell
Set-Location frontend
npm.cmd run dev
```

Open the local URL printed by Vite (normally [localhost:5173](http://localhost:5173)). Register or sign in. Leave both processes running. To stop them, press Ctrl+C in each terminal.

## Setting up Judge0 for the first time

An existing Judge0 CE-compatible endpoint can be used directly. Check its `/languages` response against the IDs in `backend/.env`. The local image uses Java `62`, Python `71` and C++ `54`. Authentication options include `JUDGE0_AUTH_TOKEN` or the RapidAPI key and host pair. [Judge0 CE deployment instructions](https://github.com/judge0/judge0/releases/tag/v1.13.1)

<details>
<summary>Reproduce the local WSL 2 setup for Judge0 CE 1.13.1</summary>

These steps are for a **fresh, local development installation** in Ubuntu on WSL 2 with systemd and cgroups v2. For an existing working installation, use Daily startup above. This configuration uses per-process resource limits and exposes the judge on loopback. Use a separately administered judge for a public deployment.

In Ubuntu:

```bash
sudo apt update
sudo apt install -y docker.io docker-compose-v2 curl unzip openssl
sudo systemctl enable --now docker
sudo docker compose version
```

Download the pinned release and prepare its private configuration. Run this block once in a fresh directory. Keep the generated database and Redis passwords when reusing the Docker volumes.

```bash
(
  set -e
  mkdir -m 700 ~/devready-judge
  cd ~/devready-judge
  curl -fLO https://github.com/judge0/judge0/releases/download/v1.13.1/judge0-v1.13.1.zip
  unzip -q judge0-v1.13.1.zip
  cd judge0-v1.13.1
  sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 32)/" judge0.conf
  sed -i "s/^REDIS_PASSWORD=.*/REDIS_PASSWORD=$(openssl rand -hex 32)/" judge0.conf
  sed -i 's/"2358:2358"/"127.0.0.1:2358:2358"/' docker-compose.yml
  sed -i -e 's/^ENABLE_PER_PROCESS_AND_THREAD_TIME_LIMIT=.*/ENABLE_PER_PROCESS_AND_THREAD_TIME_LIMIT=true/' \
         -e 's/^ENABLE_PER_PROCESS_AND_THREAD_MEMORY_LIMIT=.*/ENABLE_PER_PROCESS_AND_THREAD_MEMORY_LIMIT=true/' \
         -e 's/^MEMORY_LIMIT=.*/MEMORY_LIMIT=512000/' judge0.conf
)
```

The pinned Java 13 runtime needs bounded JVM reservations under these limits. Prepare the language definition before starting the server, because Judge0 seeds it again on startup:

```bash
cd ~/devready-judge/judge0-v1.13.1
sudo docker pull judge0/judge0:1.13.1
sudo docker run --rm --entrypoint cat judge0/judge0:1.13.1 /api/db/languages/active.rb > devready-languages.rb
flags='-Xms8m -Xmx64m -XX:+UseSerialGC -XX:CompressedClassSpaceSize=16m -XX:MaxMetaspaceSize=64m -XX:ReservedCodeCacheSize=16m -XX:ActiveProcessorCount=1'
compiler_flags=$(printf -- '-J%s ' $flags)
sed -i "s|/usr/local/openjdk13/bin/javac %s Main.java|/usr/local/openjdk13/bin/javac ${compiler_flags}%s Main.java|; s|/usr/local/openjdk13/bin/java Main\"|/usr/local/openjdk13/bin/java $flags Main\"|" devready-languages.rb
chmod 644 devready-languages.rb
cat > docker-compose.override.yml <<'YAML'
services:
  server:
    volumes:
      - ./devready-languages.rb:/api/db/languages/active.rb:ro
YAML
sudo docker compose config --quiet
sudo docker compose up -d db redis
sudo docker compose up -d
```

Wait for the API to start. From Windows PowerShell, verify both connectivity and worker execution:

```powershell
Invoke-RestMethod 'http://127.0.0.1:2358/about'
$sample = @{ language_id=71; source_code='print(42)'; expected_output='42' }
$result = Invoke-RestMethod -Method Post -ContentType 'application/json' `
  -Uri 'http://127.0.0.1:2358/submissions?wait=true&fields=status,stdout,message' `
  -Body ($sample | ConvertTo-Json)
$result | ConvertTo-Json
```

Expect `Accepted` and stdout containing `42`. If Docker times out pulling a layer, rerun the pull in the same installation.

</details>

## Test guide

### Automated checks

Open PowerShell at the repository root. The HTTP integration tests use a real PostgreSQL database and create temporary records. Point this test process at the **test database** from step 2. Judge0 and external feedback are replaced by fixtures in the assessment-flow suite.

```powershell
Set-Location backend
$previousDb = $env:DB_NAME
try {
    $env:DB_NAME = 'devready_test'
    .\mvnw.cmd test
    if ($LASTEXITCODE -ne 0) { throw 'Backend tests failed.' }
} finally {
    $env:DB_NAME = $previousDb
}
```

Expect Maven `BUILD SUCCESS`. Test reports are under `backend/target/surefire-reports/`. For a focused check of Judge0 polling and sample output, use `.\mvnw.cmd "-Dtest=Judge0ClientTest" test` from `backend`.

In a separate terminal at the repository root:

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run build
```

A successful production build creates `frontend/dist/`. Use the following browser checks to exercise the running app.

### Browser acceptance checks

| Flow | Action | Expected result |
| --- | --- | --- |
| Sign-in | Register, sign in, and reload the dashboard | The account stays signed in and the dashboard loads |
| Aptitude | Start a round, answer several questions, refresh and finish | The active question and deadline survive refresh. The report shows the recorded answers and accuracy |
| Notebook | Miss a supported percentages, work rates or queue positions question, finish, then open its practice link | A worked explanation and follow-up are available. A checked attempt appears in notebook history |
| Coding samples | On **Sum of array**, run Python `print("hello")` | Both public cases show Wrong Answer. Actual output is `hello`, with expected outputs `10` and `-2` |
| Hidden grading | On the same question run the solution below, then select **Submit answer** | Both samples pass. Submit grades hidden checks and advances the round or opens the report |
| Analysis | Open a finished report, then Profile | Topic counts and difficulty history reflect the round. Profile shows persisted estimates |

Python solution for the **Sum of array** check:

```python
n = int(input())
numbers = list(map(int, input().split()))
print(sum(numbers))
```

### Troubleshooting

| Symptom | Check |
| --- | --- |
| Browser reports connection refused on port 5173 | Start Vite in a second terminal. Spring Boot serves the API on 8080. Open the URL Vite prints |
| Sign-in fails to reach the API | Verify Spring Boot reached its startup message. An unauthenticated request to `/api/me` via Vite should return HTTP 401 |
| Database authentication or migration error | Check PostgreSQL is listening on 5432, the selected database exists, its owner can create tables, and the backend loaded the intended `.env` |
| “Judge0 unavailable” | From Windows, test the configured URL and run the direct submission above. Confirm that both the server and worker are running and restart Spring after changing `JUDGE0_URL` |
| WSL worker reports a missing `/box/script.py` or Java cannot reserve its heap | Check the two per-process flags and the Java seed override in the WSL instructions, recreate the affected Judge0 containers, and retest a submission |
| Wrong Answer with visible stdout | Compare actual output against each expected value. Extra prompts or debug prints can change the verdict |

## Optional integrations

GitHub OAuth uses the callback in [backend/.env.example](backend/.env.example). Codeforces accepts a public handle. LeetCode sync requires an enabled, authorized GraphQL endpoint. Gemini can suggest résumé skills from a user-selected PDF and write report advice from recorded weak topics. Users can enter skills manually, and built-in report feedback is available when Gemini is unconfigured. See [the assessment demo notes](docs/Assessment-demo.md) for provider details.

## Team

Riya Lahukar, Ankita Utture, Gururaj Shinde, Sahil Valiv and Rudraksh Ghodake. Project guide — Prof. D. A. Jadhav.

## Admin Panel

DevReady includes a dedicated Admin Panel for managing platform activities and monitoring application usage. Admin pages are separated from the regular student interface and protected by role-based access control.

### Admin Features

| Feature | Description |
| --- | --- |
| Admin Login | Dedicated login page for administrators. |
| Admin Dashboard | Central dashboard for platform administration. |
| User Management | View and manage registered user accounts, including activation and deactivation. |
| Question Management | Manage aptitude questions. |
| Coding Problems | Manage coding problems used in coding practice rounds. |
| Feedback Management | Review and manage user feedback. |
| Platform Analytics | View platform activity and analytics, including weekly activity charts. |

### Admin Routes

| Page | Route |
| --- | --- |
| Admin Login | `/admin/login` |
| Admin Dashboard | `/admin/dashboard` |
| User Management | `/admin/users` |
| Question Management | `/admin/questions` |
| Coding Problems | `/admin/coding-problems` |
| Feedback | `/admin/feedback` |
| Analytics | `/admin/analytics` |

### Admin Access and Security

- Administrators must sign in through the dedicated Admin Login page.
- Admin management routes are protected using the frontend `AdminRoute` component.
- Only authenticated users with the `ADMIN` role can access protected admin pages.
- Unauthenticated users are redirected to `/admin/login`.
- Authenticated users without the required admin role are redirected to the student dashboard.

To access the Admin Panel locally, start the backend and frontend as described in the setup instructions, then visit:

`http://localhost:5173/admin/login`

An account with the `ADMIN` role is required to access the management pages.

