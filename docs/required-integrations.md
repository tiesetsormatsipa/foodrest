# Required Integrations

FoodRest can run locally with test payments and logged notifications, but production needs the services below configured deliberately. Do not commit live secrets.

## Maps

### Google Maps Platform

Purpose: address autocomplete, restaurant maps, delivery distance estimates, future driver tracking.

Setup:
1. Create a Google Cloud project.
2. Enable Maps JavaScript API, Places API, Geocoding API, and Distance Matrix API.
3. Create browser and server API keys.
4. Restrict browser keys to `foodrest.techtursolutions.com`.
5. Restrict server keys by IP where possible.

Environment variables:

```env
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=
GOOGLE_MAPS_SERVER_API_KEY=
```

Cost considerations: Google gives monthly credits, but Places autocomplete and routing can become expensive at scale. Add quotas and alerts before launch.

### Mapbox

Purpose: alternative maps/routing provider and future live driver map rendering.

Setup:
1. Create a Mapbox account.
2. Generate a public token for browser maps.
3. Generate a secret token for server-side route/distance calls.

Environment variables:

```env
NEXT_PUBLIC_MAPBOX_TOKEN=
MAPBOX_SECRET_TOKEN=
```

Cost considerations: pricing is usage-based. Mapbox can be cheaper for high-volume map rendering, but routing/geocoding costs still need monitoring.

## Payments

FoodRest receives customer payments first, calculates commission, then settles restaurant payouts. Cash, payment on delivery, and payment on collection should stay disabled.

### PayFast

Purpose: South African card/EFT checkout and hosted payment flow.

Setup:
1. Create a PayFast merchant account.
2. Configure return, cancel, and notify URLs.
3. Test sandbox ITN webhooks end to end.
4. Switch to live credentials only after reconciliation is verified.

Environment variables:

```env
PAYFAST_MERCHANT_ID=
PAYFAST_MERCHANT_KEY=
PAYFAST_PASSPHRASE=
PAYFAST_SANDBOX=false
PAYMENT_PROVIDER=payfast
FOODREST_COMMISSION_RATE=0.15
```

Cost considerations: PayFast charges per successful payment. Budget for refund handling and settlement reconciliation work.

### Peach Payments

Purpose: enterprise-grade South African card processing.

Setup:
1. Apply for a merchant account.
2. Request test credentials.
3. Implement checkout session creation and webhook signature verification in `src/lib/payment.ts`.

Environment variables:

```env
PEACH_ENTITY_ID=
PEACH_ACCESS_TOKEN=
PEACH_WEBHOOK_SECRET=
PAYMENT_PROVIDER=peach
```

Cost considerations: rates vary by merchant agreement. Better suited once FoodRest has volume.

### Ozow

Purpose: instant EFT, useful for customers who prefer bank-to-bank payments.

Setup:
1. Register an Ozow merchant profile.
2. Configure site code and private key.
3. Implement request signing and webhook validation.

Environment variables:

```env
OZOW_SITE_CODE=
OZOW_PRIVATE_KEY=
OZOW_API_KEY=
PAYMENT_PROVIDER=ozow
```

Cost considerations: transaction fees apply; useful in South Africa for customers without cards.

### Stripe

Purpose: international card payments and future multi-currency support.

Setup:
1. Create a Stripe account.
2. Configure payment intents and webhook endpoint.
3. Verify webhook signatures.

Environment variables:

```env
STRIPE_SECRET_KEY=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=
PAYMENT_PROVIDER=stripe
```

Cost considerations: international pricing and payout terms may differ from local providers.

## Messaging

### Twilio

Purpose: SMS, voice OTP, order notifications, and driver/customer calls.

Setup:
1. Create a Twilio project.
2. Buy or verify a South African-capable sender number.
3. Configure messaging service and delivery status callbacks.

Environment variables:

```env
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=
```

Cost considerations: SMS and calls are billed per message/minute. OTP retries need rate limits.

### WhatsApp Business

Purpose: WhatsApp OTP and high-trust order/quotation updates.

Setup:
1. Create a Meta Business account.
2. Register a WhatsApp Business phone number.
3. Create approved message templates.
4. Store phone number ID and access token securely.

Environment variables:

```env
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_OTP_TEMPLATE_NAME=otp_verification
WHATSAPP_ORDER_TEMPLATE_NAME=order_update
WHATSAPP_QUOTATION_TEMPLATE_NAME=quotation_update
```

Cost considerations: conversation-based billing applies. Template approval can delay launch.

## Email

### Resend

Purpose: transactional email for registration, password reset, order confirmations, quotation updates, and payouts.

Setup:
1. Verify `foodrest.co.za` or `techtursolutions.com`.
2. Add SPF, DKIM, and DMARC records.
3. Create an API key.

Environment variables:

```env
RESEND_API_KEY=
EMAIL_FROM="FoodRest <notifications@foodrest.co.za>"
```

Cost considerations: simple pricing and good developer workflow for early production.

### SendGrid

Purpose: alternative transactional email provider.

Setup:
1. Verify sender domain.
2. Create a restricted API key.
3. Configure bounce/spam webhooks.

Environment variables:

```env
SENDGRID_API_KEY=
EMAIL_FROM="FoodRest <notifications@foodrest.co.za>"
```

Cost considerations: scales well, but deliverability still depends on domain reputation.

### AWS SES

Purpose: low-cost high-volume transactional email.

Setup:
1. Verify sender domain in AWS SES.
2. Move out of sandbox mode.
3. Create IAM credentials with SES-only permissions.

Environment variables:

```env
AWS_SES_REGION=af-south-1
AWS_SES_ACCESS_KEY_ID=
AWS_SES_SECRET_ACCESS_KEY=
EMAIL_FROM="FoodRest <notifications@foodrest.co.za>"
```

Cost considerations: often cheapest at scale, but setup and deliverability management require more care.

## Storage

### VPS Filesystem

Purpose: default production media storage for restaurant logos, cover images, food photos, videos, quotation media, and upload proofs.

Setup:
1. Create `/var/www/foodrest/public/uploads`.
2. Assign ownership to the app user.
3. Configure Nginx upload limits.
4. Back up the directory daily.

Environment variables:

```env
UPLOAD_DIR=/var/www/foodrest/public/uploads
NEXT_PUBLIC_UPLOAD_URL=/uploads
MAX_FILE_SIZE_MB=20
```

Cost considerations: cheapest initially, but backups and disk growth need monitoring.

### AWS S3

Purpose: durable cloud media storage and future CDN-backed assets.

Setup:
1. Create a private bucket.
2. Create IAM credentials scoped to the bucket.
3. Add signed upload/download support behind the existing upload abstraction.

Environment variables:

```env
STORAGE_PROVIDER=s3
AWS_S3_BUCKET=
AWS_S3_REGION=af-south-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
```

Cost considerations: storage is cheap; transfer and CDN egress can grow with video.

### Cloudflare R2

Purpose: S3-compatible media storage with low egress costs.

Setup:
1. Create an R2 bucket.
2. Create API tokens.
3. Configure a public or signed asset domain.

Environment variables:

```env
STORAGE_PROVIDER=r2
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET=
R2_PUBLIC_URL=
```

Cost considerations: attractive for image/video-heavy marketplaces because egress is cheaper.

## Push Notifications

### Firebase Cloud Messaging

Purpose: mobile/web push notifications for order status, driver assignment, quotation updates, and vendor alerts.

Setup:
1. Create a Firebase project.
2. Add a web app and service worker.
3. Store the service account JSON outside source control.
4. Add user notification preferences and token storage.

Environment variables:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
FIREBASE_SERVICE_ACCOUNT_JSON=
```

Cost considerations: FCM itself is free, but implementation needs consent handling, preference management, and device-token cleanup.
