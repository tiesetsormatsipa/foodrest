# FoodRest Deployment Runbook

Target:

```text
Server: root@88.223.95.252
Domain: foodrest.techtursolutions.com
App path: /var/www/foodrest
Runtime port: 3500
```

Do not store secrets in Git. Keep production values in `/var/www/foodrest/.env.production` or the process manager environment.

## 1. Server Packages

```bash
ssh root@88.223.95.252
apt update
apt install -y git nginx postgresql postgresql-contrib certbot python3-certbot-nginx
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs
npm install -g pm2
```

## 2. Application User And Directories

```bash
adduser --system --group --home /var/www/foodrest foodrest
mkdir -p /var/www/foodrest
mkdir -p /var/www/foodrest/public/uploads
mkdir -p /var/backups/foodrest
chown -R foodrest:foodrest /var/www/foodrest /var/backups/foodrest
```

## 3. Database

```bash
sudo -u postgres psql
CREATE DATABASE foodrest;
CREATE USER foodrest_user WITH PASSWORD 'replace-with-a-strong-password';
GRANT ALL PRIVILEGES ON DATABASE foodrest TO foodrest_user;
\q
```

PostgreSQL 15+ may need schema privileges:

```bash
sudo -u postgres psql -d foodrest
GRANT ALL ON SCHEMA public TO foodrest_user;
\q
```

## 4. App Checkout

```bash
cd /var/www
git clone https://github.com/tiesetsormatsipa/foodrest.git foodrest
cd /var/www/foodrest
npm ci
```

Create `/var/www/foodrest/.env.production`:

```env
NODE_ENV=production
HOST=127.0.0.1
PORT=3500

DATABASE_URL=postgresql://foodrest_user:replace-with-a-strong-password@localhost:5432/foodrest

NEXTAUTH_SECRET=replace-with-openssl-rand-base64-32
NEXTAUTH_URL=https://foodrest.techtursolutions.com
NEXT_PUBLIC_APP_URL=https://foodrest.techtursolutions.com
NEXT_PUBLIC_APP_NAME=FoodRest

UPLOAD_DIR=/var/www/foodrest/public/uploads
NEXT_PUBLIC_UPLOAD_URL=/uploads
MAX_FILE_SIZE_MB=20

PAYMENT_PROVIDER=test
PAYFAST_MERCHANT_ID=
PAYFAST_MERCHANT_KEY=
PAYFAST_PASSPHRASE=
PAYFAST_SANDBOX=true
FOODREST_COMMISSION_RATE=0.15

EMAIL_FROM="FoodRest <notifications@foodrest.co.za>"
POPIA_INFO_OFFICER_EMAIL=privacy@foodrest.co.za
LOG_LEVEL=info
```

Secure it:

```bash
chown foodrest:foodrest /var/www/foodrest/.env.production
chmod 600 /var/www/foodrest/.env.production
```

## 5. Prisma Migrations And Build

```bash
cd /var/www/foodrest
set -a
. ./.env.production
set +a
npm run db:generate
npm run db:migrate:deploy
npm run build
```

Seed only when setting up a staging/demo database:

```bash
npm run db:seed
```

Seeded demo accounts all use `Password123!`. Remove or rotate them before accepting real customers.

## 6. PM2

Create `/var/www/foodrest/ecosystem.config.cjs`:

```js
module.exports = {
  apps: [
    {
      name: 'foodrest',
      cwd: '/var/www/foodrest',
      script: 'npm',
      args: 'run start',
      env_production: {
        NODE_ENV: 'production',
      },
      env_file: '/var/www/foodrest/.env.production',
      max_memory_restart: '700M',
      instances: 1,
      exec_mode: 'fork',
    },
  ],
};
```

Start:

```bash
chown -R foodrest:foodrest /var/www/foodrest
sudo -u foodrest pm2 start /var/www/foodrest/ecosystem.config.cjs --env production
sudo -u foodrest pm2 save
pm2 startup systemd -u foodrest --hp /var/www/foodrest
```

Useful commands:

```bash
sudo -u foodrest pm2 status
sudo -u foodrest pm2 logs foodrest
sudo -u foodrest pm2 restart foodrest
```

## 7. Nginx

Create `/etc/nginx/sites-available/foodrest`:

```nginx
server {
    listen 80;
    server_name foodrest.techtursolutions.com;

    client_max_body_size 25m;

    location /uploads/ {
        alias /var/www/foodrest/public/uploads/;
        access_log off;
        expires 30d;
        add_header Cache-Control "public";
    }

    location / {
        proxy_pass http://127.0.0.1:3500;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable:

```bash
ln -s /etc/nginx/sites-available/foodrest /etc/nginx/sites-enabled/foodrest
nginx -t
systemctl reload nginx
```

## 8. SSL

```bash
certbot --nginx -d foodrest.techtursolutions.com
systemctl status certbot.timer
```

## 9. Backups

Create `/usr/local/bin/backup-foodrest.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail

STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP_DIR="/var/backups/foodrest"

mkdir -p "$BACKUP_DIR"
pg_dump "postgresql://foodrest_user:replace-with-a-strong-password@localhost:5432/foodrest" | gzip > "$BACKUP_DIR/foodrest-db-$STAMP.sql.gz"
tar -czf "$BACKUP_DIR/foodrest-uploads-$STAMP.tar.gz" -C /var/www/foodrest/public uploads

find "$BACKUP_DIR" -type f -mtime +14 -delete
```

Install cron:

```bash
chmod +x /usr/local/bin/backup-foodrest.sh
crontab -e
```

Add:

```cron
15 2 * * * /usr/local/bin/backup-foodrest.sh >> /var/log/foodrest-backup.log 2>&1
```

## 10. Release Checklist

```bash
cd /var/www/foodrest
git pull
npm ci
set -a
. ./.env.production
set +a
npm run db:generate
npm run db:migrate:deploy
npm run build
sudo -u foodrest pm2 restart foodrest
```

Verify:

```bash
curl -I https://foodrest.techtursolutions.com
sudo -u foodrest pm2 logs foodrest --lines 100
```

Before launch:

- Replace `PAYMENT_PROVIDER=test` with a live provider only after webhook testing.
- Configure email, SMS/WhatsApp, and maps.
- Confirm media uploads persist in `/var/www/foodrest/public/uploads`.
- Rotate demo account passwords or remove demo users.
- Confirm POPIA contact email and legal pages.
