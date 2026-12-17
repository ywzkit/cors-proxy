# cors-proxy

Sebuah **CORS proxy** sederhana yang dijalankan di [Cloudflare Workers](https://workers.cloudflare.com/). Worker ini menerima request dari browser, meneruskan-nya ke URL tujuan, lalu menambahkan header CORS pada respons sehingga aplikasi frontend bisa memanggil API lintas domain tanpa dibatasi kebijakan _same-origin_ browser.

## Cara kerja

- Request dikirim dengan parameter query `?url=<destination>`.
- Mendukung method `GET`, `POST`, `PUT`, dan `DELETE` (body ikut diteruskan untuk `POST`/`PUT`).
- Menjawab preflight request `OPTIONS` dengan header CORS.
- Header `Origin`/`Host` dari client dihapus sebelum diteruskan agar cloudflare/target API tidak menolak request proxy.
- Tidak membutuhkan binding apapun (KV, Durable Object, dll) — cukup satu file worker.

## Persyaratan

- Node.js (versi LTS disarankan) dan npm
- Akun [Cloudflare](https://dash.cloudflare.com/)

## Instalasi

```bash
npm install
```

## Menjalankan secara lokal

```bash
npm run devserver
```

Atau langsung `npx wrangler dev`. Secara default server development berjalan di `http://localhost:8787`.

Contoh penggunaan lokal:

```
http://localhost:8787/?url=https://jsonplaceholder.typicode.com/todos/1
```

## Deploy ke Cloudflare Workers

### Opsi 1 — Via Wrangler CLI

1. **Login ke Cloudflare** (autentikasi interaktif di browser):

   ```bash
   npx wrangler login
   ```

   Alternatifnya, set API Token sebagai environment variable:

   ```bash
   # PowerShell
   $env:CLOUDFLARE_API_TOKEN = "token-anda"
   # Bash / macOS / Linux
   export CLOUDFLARE_API_TOKEN="token-anda"
   ```

2. **Deploy worker**:

   ```bash
   npm run deploy
   ```

   Atau langsung `npx wrangler deploy`. Setelah selesai, worker akan tersedia di URL seperti `https://cors-proxy.<subdomain>.workers.dev`.

3. **Verifikasi**:

   ```
   https://cors-proxy.<subdomain>.workers.dev/?url=https://jsonplaceholder.typicode.com/todos/1
   ```

### Opsi 2 — Deploy otomatis via GitHub Actions (CI/CD)

Agar worker otomatis ter-deploy setiap ada push ke branch `main`, tambahkan workflow berikut:

`.github/workflows/ci.yml`

```yaml
name: Deploy

on:
  push:
    branches:
      - main

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "lts/*"
          cache: npm
      - name: Install dependencies
        run: npm install
      - name: Run linter
        run: npx prettier --check .

  deploy:
    runs-on: ubuntu-latest
    needs: build
    steps:
      - uses: actions/checkout@v4
      - name: Publish
        uses: cloudflare/wrangler-action@v4
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
```

Langkah tambahan di dashboard GitHub:

1. Buka **Settings → Secrets and variables → Actions** pada repository.
2. Buat _repository secret_ bernama `CLOUDFLARE_API_TOKEN` berisi API token dari akun Cloudflare (dengan permission _Edit Cloudflare Workers_).
3. Setiap push ke `main` akan menjalankan workflow di atas dan worker langsung di-deploy.

## Konfigurasi

Semua konfigurasi ada di file `wrangler.toml`:

- `name` — nama worker (`cors-proxy`).
- `main` — entry point worker (`src/worker.js`).
- `compatibility_date` — tanggal kompatibilitas runtime Workers.

Jika ingin deploy ke environment berbeda, bisa menambahkan blok `[env.<nama>]` pada `wrangler.toml`, misalnya `[env.production]`, lalu deploy dengan `npx wrangler deploy --env production`.
