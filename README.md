# PureEarth — Nature at Doorstep

Tier-1 on-demand home gardening & plant decor marketplace (**Customer**, **Gardener Partner**, and **Admin/Owner** portals in one mobile-first app + Node.js/Express Razorpay backend + Capacitor 8 Android APK targeting **Android 8.0 / API 26 → Android 16 / API 36**).

- **Managed by:** Satyam Yadav
- **Official Email:** `pureearthhandle@gmail.com`
- **Instagram:** `@pureearthhandle`

## Features Built
- **Customer Portal:** Tier-1 city selector, category filters, hero & 2-column botanical cards, service detail sheet, 3-step booking checkout (Space size + Date/Time + Coupon + Doorstep Address + Payment), live order timeline, assigned gardener call button, and ratings.
- **Payment Gateway:**
  - **Razorpay Online** (`checkout.razorpay.com/v1/checkout.js` + server-side `/api/payments/create-order` & HMAC-SHA256 `/api/payments/verify`). Transparent Test/Sandbox checkout modal works until live Razorpay keys are configured.
  - **Direct UPI Deep Link** (`upi://pay?...`) using Admin-configurable UPI ID.
  - **Pay After Visit (COD)** toggleable from Admin Settings.
- **Gardener Partner Portal:** Registration form (name, phone, city, areas/pincodes, experience, specialties, expected daily rate, last 4 digits of ID only), Online/Offline toggle, earnings progress ring, assigned jobs with **full customer address**, Google Maps directions, call link, status buttons (`On the Way` → `In Progress` → `Completed`), and transparent payout split.
- **Admin / Owner Command Center:** PIN-protected (default first-run PIN `1234` — change immediately inside **Settings → Security**), revenue/commission KPIs, global default commission slider, full **Services & Pricing CRUD**, **Coupons**, **Bookings & Gardener Assignment**, **Gardener Approve/Suspend & Payout Settle**, Tier-1 Cities manager, Brand & Razorpay/UPI/COD settings, Free Server Sync, and JSON Backup Export/Import.

## Local Development
```powershell
npm install
npm run dev
```

## Backend API (`server/`) — Razorpay + Live Sync
```powershell
cd server
npm install
copy .env.example .env   # Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET
npm start
```
Deploy free on **Render** using `render.yaml` (`rootDir: server`). Then paste the live backend URL into **Admin → Settings → Live Free Server Sync**.

## Free Online Hosting (Frontend PWA)
- **Vercel:** Connect repo (`vercel.json` preconfigured).
- **Firebase Hosting:** Run `firebase login`, `firebase init hosting` (select `dist`), `npm run build`, `firebase deploy`.

## Android APK (Android 8 – 16 / API 26 – 36)
Configured with Capacitor 8 (`minSdkVersion 26`, `targetSdkVersion 36`, `compileSdkVersion 36`, edge-to-edge safe areas).
```powershell
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleRelease
```
