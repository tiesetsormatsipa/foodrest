# Foodrest

Foodrest is a production-oriented marketplace for South African fast-food restaurants and local food businesses: kota and sphatlo shops, takeaways, braai spots, street-food vendors, home kitchens, caterers, and small restaurants that need online ordering without enterprise overhead.

The platform combines public restaurant discovery, menu browsing, carts, orders, bulk quotation requests, vendor onboarding, restaurant dashboards, admin approval workflows, role-based access, notifications, media uploads, delivery/pickup support, and payment-provider abstractions.

## Architecture

Foodrest uses a single Next.js 14 App Router application with a custom Node server for Socket.io. This keeps deployment simple on Windows 10 development machines and Ubuntu VPS hosting without Docker.

| Layer | Choice | Why |
| --- | --- | --- |
| Web app | Next.js 14 App Router | SSR/ISR-ready public pages, API routes, metadata, route protection |
| Runtime | Custom `server.ts` on port `3500` | Avoids common 3000/3001/4000 conflicts and hosts Socket.io on the same server |
| Database | PostgreSQL + Prisma | Relational data, migrations, typed queries, maintainable production schema |
| Auth | NextAuth credentials, phone OTP, optional Google | Role-aware sessions for customers, vendors, drivers, and admins |
| UI | Tailwind CSS + lucide-react | Fast, responsive, accessible, consistent product interface |
| State | Zustand | Lightweight cart, UI, toast, and location state |
| Realtime | Socket.io | Order, delivery, driver, admin, and restaurant dashboard updates |
| Payments | Provider abstraction | Test payments now; PayFast/Yoco/Ozow-style providers can be swapped later |

## Core Data Model

The Prisma schema covers the production objects the platform needs:

- Users, sessions, roles, password reset tokens, phone OTP tickets, legal acceptance records
- Restaurants, categories, hours, delivery zones, media, verification records, staff memberships
- Menu categories, menu items, variants, add-ons, allergens, media, availability flags
- Orders, order items, delivery records, driver assignments, order statuses
- Quotations, quotation packages, quotation items, revision/acceptance/payment statuses
- Payments, provider references, checkout URLs, provider payloads, commission amounts, restaurant payout amounts, refunds
- Restaurant balances, payout tracking, and settlement reports
- Reviews, saved restaurants, promotions, notifications, admin action audit logs
- POPIA data subject requests

Restaurants only appear publicly when their status is `ACTIVE`. Vendor onboarding creates reviewable restaurant profiles, and admin tools can approve, reject, suspend, reactivate, verify, and feature businesses.

## Quote And Payment Flow

Customers can send quotation requests for scheduled or bulk orders with event date, head count, service type, delivery/pickup details, item quantities, and notes. Vendors receive the request, then accept, decline, or revise pricing and terms. Customers approve the quotation before payment.

Payment records are provider-neutral. Direct orders and accepted quotations can create checkout intents through `src/lib/payment.ts`; local test flows can complete without a real gateway, while future live providers only need to implement the provider interface and webhook verification.

Quotation statuses include `DRAFT`, `PENDING`, `VIEWED`, `ACCEPTED`, `REVISED`, `DECLINED`, `EXPIRED`, `PAYMENT_PENDING`, `PAID`, `SCHEDULED`, `FULFILLED`, and `CANCELED`.

Order statuses include `PENDING`, `CONFIRMED`, `PREPARING`, `READY`, `DRIVER_ASSIGNED`, `PICKED_UP`, `NEAR_DESTINATION`, `DELIVERED`, `OUT_FOR_DELIVERY`, `COMPLETED`, `CANCELED`, `REJECTED`, and `REFUNDED`.

## Main Routes

| Route | Purpose |
| --- | --- |
| `/` | Public marketplace homepage with search, categories, location prompt, featured/open/top-rated restaurants |
| `/restaurants` | Searchable and filterable restaurant discovery |
| `/restaurants/[slug]` | Restaurant storefront with cover media, menu, add-ons, reviews, delivery zones, order and quote CTAs |
| `/checkout` | Cart checkout with delivery/pickup and scheduled-order fields |
| `/orders`, `/orders/[id]` | Customer order history and status detail |
| `/quotations`, `/quotations/request`, `/quotations/[id]` | Customer quotation workflow |
| `/vendor/onboarding` | Restaurant application and setup wizard |
| `/vendor/dashboard` | Vendor metrics, order queue, quotation inbox, profile completion |
| `/vendor/menu` | Menu, item, media, variant, add-on, and availability management |
| `/vendor/orders`, `/vendor/quotations`, `/vendor/settings`, `/vendor/staff` | Restaurant operations |
| `/admin/dashboard` | Platform overview |
| `/admin/restaurants` | Restaurant approvals, rejection, suspension, featuring, verification flow |
| `/admin/users`, `/admin/orders`, `/admin/categories`, `/admin/promotions`, `/admin/data-requests` | Admin operations |
| `/auth`, `/login`, `/register`, `/forgot-password`, `/reset-password` | Account access |
| `/legal/*`, `/faq` | POPIA, terms, refund, cookie, vendor, driver, and support pages |

## Seed Users

After `npm run db:seed`:

| Role | Email | Password |
| --- | --- | --- |
| Customer | `thabo@example.com` | `Password123!` |
| Vendor | `vendor@example.com` | `Password123!` |
| Driver | `driver@example.com` | `Password123!` |
| Admin | `admin@foodrest.co.za` | `Password123!` |
| Super Admin | `superadmin@foodrest.co.za` | `Password123!` |

The seed data includes South African categories, one active restaurant, menu items, a delivery order, quotation request, quotation package, driver profile, payout balance, delivery zones, and admin action logs. It is safe to rerun.

## Local Development On Windows 10

Prerequisites:

- Node.js 18+
- PostgreSQL 14+
- PowerShell

Install dependencies:

```powershell
npm install
```

Create the local environment:

```powershell
Copy-Item .env.example .env.local
```

Set at minimum:

```env
DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/foodrest
NEXTAUTH_SECRET=replace-with-a-strong-secret
NEXTAUTH_URL=http://localhost:3500
NEXT_PUBLIC_APP_URL=http://localhost:3500
HOST=localhost
PORT=3500
```

Create and prepare the database:

```sql
CREATE DATABASE foodrest;
```

```powershell
npm run db:generate
npm run db:migrate
npm run db:seed
```

Run the app:

```powershell
npm run dev
```

Open [http://localhost:3500](http://localhost:3500).

Useful checks:

```powershell
npx tsc --noEmit
npm run build
npm run db:studio
```

## Ubuntu VPS Deployment Without Docker

See [docs/deployment.md](docs/deployment.md) for the current PM2, Nginx, SSL, backup, media-storage, migration, and release runbook.

Example target: `foodrest.techtursolutions.com`.

Install runtime packages:

```bash
sudo apt update
sudo apt install -y nodejs npm postgresql nginx
sudo npm install -g npm@latest
```

Create database and user:

```bash
sudo -u postgres psql
CREATE DATABASE foodrest;
CREATE USER foodrest_user WITH PASSWORD 'replace-this-password';
GRANT ALL PRIVILEGES ON DATABASE foodrest TO foodrest_user;
\q
```

Deploy the app:

```bash
cd /var/www
git clone <your-repo-url> foodrest
cd foodrest
npm ci
cp .env.example .env.production
```

Set production environment values in `.env.production`:

```env
NODE_ENV=production
HOST=127.0.0.1
PORT=3500
DATABASE_URL=postgresql://foodrest_user:replace-this-password@localhost:5432/foodrest
NEXTAUTH_SECRET=replace-with-a-strong-secret
NEXTAUTH_URL=https://foodrest.techtursolutions.com
NEXT_PUBLIC_APP_URL=https://foodrest.techtursolutions.com
UPLOAD_DIR=./public/uploads
PAYMENT_PROVIDER=test
FOODREST_COMMISSION_RATE=0.15
```

Prepare and build:

```bash
set -a
. ./.env.production
set +a
npm run db:generate
npm run db:migrate:deploy
npm run build
```

Create a systemd service at `/etc/systemd/system/foodrest.service`:

```ini
[Unit]
Description=Foodrest Next.js marketplace
After=network.target

[Service]
Type=simple
WorkingDirectory=/var/www/foodrest
EnvironmentFile=/var/www/foodrest/.env.production
ExecStart=/usr/bin/npm run start
Restart=always
RestartSec=5
User=www-data
Group=www-data

[Install]
WantedBy=multi-user.target
```

Start it:

```bash
sudo chown -R www-data:www-data /var/www/foodrest
sudo systemctl daemon-reload
sudo systemctl enable --now foodrest
sudo systemctl status foodrest
```

Nginx reverse proxy:

```nginx
server {
    server_name foodrest.techtursolutions.com;

    client_max_body_size 20m;

    location / {
        proxy_pass http://127.0.0.1:3500;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable TLS:

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d foodrest.techtursolutions.com
```

## Required Integrations

See [docs/required-integrations.md](docs/required-integrations.md) for maps, payments, messaging, email, storage, and push-notification setup.

## Environment Notes

No paid third-party integration is required for local demos.

- Without Google Maps, address capture falls back to manual fields.
- Without Google OAuth, the Google button is hidden.
- Without WhatsApp/SMS/voice credentials, OTP codes are logged for development.
- Without Resend or BulkSMS, notifications log instead of sending.
- Keep `PAYMENT_PROVIDER=test` until live payment credentials, webhook URLs, and reconciliation are tested.

Production secrets must live in environment files or hosting settings, never in source code.

## Production Checklist

Before accepting real orders:

- Use a real PostgreSQL instance with backups.
- Set strong `NEXTAUTH_SECRET`, database password, and admin password.
- Configure `NEXTAUTH_URL` and `NEXT_PUBLIC_APP_URL` to the HTTPS domain.
- Run migrations with `npm run db:migrate:deploy`.
- Seed only non-sensitive demo data or remove seed accounts after setup.
- Configure uploads storage, max file size, and Nginx `client_max_body_size`.
- Configure email/SMS provider keys for customer/vendor notifications.
- Configure and test the live payment provider and webhook verification.
- Review POPIA contact details and legal page versions.
- Create an admin account and approve only verified restaurants.
- Run `npx tsc --noEmit` and `npm run build`.

## Project Structure

```text
prisma/
  schema.prisma       Database schema and enums
  seed.ts             Production demo accounts and repeatable South African marketplace sample data
src/app/
  api/                REST-style API routes for auth, restaurants, orders, quotes, admin, vendor, uploads
  restaurants/        Public discovery and restaurant storefronts
  vendor/             Restaurant owner dashboard and operations
  admin/              Platform administration
  orders/             Customer order history and tracking
  quotations/         Quote request and approval flows
  legal/              POPIA, terms, refund, cookies, vendor, driver documents
src/components/
  home/               Marketplace homepage sections, location prompt, filters
  layout/             Navbar, footer, dashboards, shared Foodrest logo
  restaurant/         Browse and restaurant detail experiences
  cart/               Cart drawer
  ui/                 Shared UI primitives, skeletons, modals, empty states
src/lib/
  auth.ts             NextAuth configuration and role helpers
  payment.ts          Provider-neutral payment abstraction and platform-held payment flow
  notifications.ts    In-app, email, SMS notification architecture
  restaurant-access.ts Vendor/staff permission helpers
  geocoding.ts        Address geocoding and fallback
server.ts             Custom Next.js + Socket.io server
```

## Current Verification

`npx tsc --noEmit` passes.

Run `npm run build` after environment values and database connectivity are available in the target environment.

## License

Proprietary software for Foodrest / Techtursolutions.
