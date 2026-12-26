# Amahkel Cuisine: ordering site

*…love at first bite*

An ordering website for Amahkel Cuisine, a Nigerian food business in Leicester. It's built with **Next.js 16 (App Router)**, **PostgreSQL** (`postgres`) and **Tailwind CSS 4**.

- **Customers** don't need an account. They browse or search the menu and event trays, with eight dishes per page by default, pick a single portion or a 2L / 3L / 4L tray, add extras and check out with their name, UK mobile, email and UK address. They also pick a delivery or pick-up date at least 48 hours ahead.
- **The admin** gets a **WhatsApp message** for every new order, through the Meta WhatsApp Cloud API or Twilio. There's also a wa.me link that works without either.
- **The password-protected admin area** at `/admin` handles orders and order status, menu items, sizes and prices, optional photos, extras and categories. Menu dishes without photos appear as text-first listings.
- **Vercel Web Analytics** records public page views when enabled in the Vercel project. Admin and private order pages are excluded, and query strings are removed from events. The existing admin visitor dashboard remains separate.

---

## Quick start

Requirements: **Node.js 20.9+** (22 LTS recommended).

```bash
npm install
cp .env.example .env.local      # then edit .env.local (at least ADMIN_PASSWORD + ADMIN_SESSION_SECRET)
npm run dev                     # http://localhost:3000
```

Set `DATABASE_URL` to a Postgres connection string (a free Neon, Supabase or Vercel Postgres database works). The tables are created automatically on first run. They're seeded with the full menu from the price lists: 51 dishes, single-portion and tray prices, and the 5 extras.

Production:

```bash
npm run build
npm start                       # serves on port 3000 (use -p to change)
```

To wipe all data and re-seed the menu, stop the server and run `npm run db:reset`. It deletes everything in the database `.env.local` points to: orders, menu, photos, settings (including the saved admin password and bank details), audit log and visitor statistics. It shows the database and asks you to type its user and host first. Back up anything you need beforehand.

Generate a session secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Environment variables

| Variable | Required | What it does |
|---|---|---|
| `ADMIN_PASSWORD` | **yes** | Password for `/admin`. The admin area stays locked until it's set. |
| `ADMIN_SESSION_SECRET` | **yes** | Random string, 16 characters or more (64 hex recommended). Signs the admin session cookie. |
| `NEXT_PUBLIC_SITE_URL` | recommended | Public URL: `https://amahkelcuisine.com` in production. Used for social previews and links. |
| `DATABASE_URL` | **yes** | Postgres connection string. Uploaded dish photos are stored in the same database. |
| `ADMIN_WHATSAPP_NUMBER` | no | Number that receives WhatsApp API order alerts. No committed default. |
| `PUBLIC_WHATSAPP_NUMBER` | no | Public business contact used for customer WhatsApp links when no number is saved in Admin → Settings. |
| `WHATSAPP_PROVIDER` | no | `meta`, `twilio` or `none` (default). |
| `WHATSAPP_CLOUD_TOKEN` | for `meta` | Permanent access token (System User token) from Meta Business. |
| `WHATSAPP_PHONE_NUMBER_ID` | for `meta` | The *Phone number ID* of your WhatsApp Business sender (not the number itself). |
| `WHATSAPP_API_VERSION` | no | Graph API version. Default `v21.0`. |
| `WHATSAPP_TEMPLATE_NAME` | recommended for `meta` | Approved template name (see below). |
| `WHATSAPP_TEMPLATE_LANG` | no | Template language code. Default `en_GB`. |
| `TWILIO_ACCOUNT_SID` | for `twilio` | Twilio Account SID. |
| `TWILIO_AUTH_TOKEN` | for `twilio` | Twilio Auth Token. |
| `TWILIO_WHATSAPP_FROM` | for `twilio` | Your Twilio WhatsApp sender, e.g. `+14155238886` (sandbox). |
| `TWILIO_CONTENT_SID` | recommended for `twilio` | Approved Content Template SID (`HX…`). |
| `BANK_ACCOUNT_NAME`, `BANK_SORT_CODE`, `BANK_ACCOUNT_NUMBER` | no | Shown on the order confirmation page. If any is blank, customers are told payment details will come on WhatsApp. |

---

## WhatsApp order notifications

When an order is placed, `lib/whatsapp.ts` sends the admin a message with the reference, customer details, address, date and time, items, extras, total and notes. It also includes a link to the order in the admin area.

The result (sent / failed / disabled) and any error are saved on the order. The admin order page shows them, with **Resend via API** and **Open in WhatsApp (wa.me)** buttons. A failed send never blocks the customer's order.

### Why use a template

WhatsApp only delivers *free-form* business messages to someone who has messaged the business number in the last 24 hours. For reliable alerts, create a **utility template** with four body variables:

```
New order {{1}} from {{2}}
Total: {{3}}
{{4}}
```

The variables are: `{{1}}` order reference, `{{2}}` customer name, `{{3}}` total, and `{{4}}` a one-line order summary (items, extras, date, address, phone, notes).

- **Meta Cloud API:** create the template in WhatsApp Manager, then set `WHATSAPP_TEMPLATE_NAME` (and `WHATSAPP_TEMPLATE_LANG`). Without a template, a plain text message is sent.
- **Twilio:** create a Content Template with the same 4 variables, then set `TWILIO_CONTENT_SID`. Without it, a plain `Body` is sent. That's fine in the Twilio sandbox once the admin phone has joined it.

Note: the sending number must be a WhatsApp Business API number (Meta or Twilio). Set the API recipient with `ADMIN_WHATSAPP_NUMBER` or in Admin → Settings.

### The wa.me fallback (works with no setup)

- After checkout, the customer sees a **"Send my order on WhatsApp"** button when a public contact is configured.
- In admin, **Open in WhatsApp (wa.me)** opens the full order message, and **Message customer** opens a chat with the customer.

---

## How ordering works

1. The customer adds dishes to the cart. Each dish can have several sizes, e.g. *Single portion*, *2L tray*, *3L tray*, *4L tray*. The cart is kept in the browser and re-priced from the live menu on every page.
2. At checkout, the server validates everything again:
   - **UK mobile**: `07…`, `+44 7…` or `0044 7…`, stored as `+447…`
   - **UK postcode**: full official format, stored as e.g. `LE1 6FB`. Postcodes starting with `LE` are tagged as *Leicester*; anything else is *UK-wide*.
   - **Date and time slot**: the slot must start at least 48 hours from now (London time)
   - The customer must confirm they understand that **payment must be confirmed before the order is placed**
   - Prices always come from the database, never from the browser.
3. The order is saved as **Awaiting payment** and the admin gets a WhatsApp alert. The customer gets a private order page; the single-use checkout token is exchanged for a 30-day HttpOnly cookie and removed from the visible URL.
4. The admin confirms payment and moves the order along: **Awaiting payment → Payment confirmed → Preparing → Ready → Out for delivery → Completed**, or **Cancelled**. Every change goes into the order's history, and the customer's order page shows the current status.

If checkout cannot confirm a submission, retry with the same details in the same browser tab. The submission key prevents another order from being created if the first request succeeded. If details need changing, or the confirmation page cannot be opened, contact the business before submitting a new order. Admins should check **Orders** before asking a customer to retry. Notification or audit failures are logged separately and do not undo a saved order; check pending or failed notifications in admin.

Extras (pomo, smoked fish, dried fish, smoked turkey, smoked chicken) start **without a price** because the flyer doesn't list one. They show as "price confirmed on WhatsApp", and the order is flagged so the admin agrees the cost before taking payment. Set prices in **Admin → Extras** to have them added to the total automatically.

Delivery charges aren't calculated. Customers are told any delivery charge is confirmed on WhatsApp.

### Order gift

In **Admin → Settings → Order gift**, create, edit, activate or delete saved offers. Search for a menu item and size and set a minimum spend. Only one offer can be active at a time; activating another deactivates the previous offer. One gift is automatically added free to each qualifying order. The threshold uses the food and priced-extras subtotal before delivery; extras whose prices are confirmed later do not count. The active offer appears on the homepage, in the cart and at checkout, and the gift is recorded on the order and in WhatsApp summaries. If the selected dish or size is hidden or deleted, the offer is paused until an available gift is selected. Changing or deleting an offer does not alter existing orders.

---

## Admin area (`/admin`)

| Page | What you can do |
|---|---|
| Dashboard | Orders awaiting payment, in progress and new today, confirmed sales over the last 30 days, upcoming deliveries and latest orders. Refreshes every 30 s. |
| Orders | Filter by status, search by reference, name, phone, email or postcode. Open an order to update its status (one-click "next step" or any status with a note), add internal notes, message the customer, resend the WhatsApp alert, or delete it. |
| Menu & prices | Edit any price inline and save them all at once. Hide or show and feature or unfeature dishes. Add or edit dishes: name, description, category, position, photo upload, and any number of sizes, each with a price and an on-sale switch. |
| Extras | Add, rename, price and hide extras. |
| Categories | Rename, describe and reorder menu sections. Add new ones. |

Security: the session cookie is HMAC-signed, httpOnly and SameSite=Lax, and lasts 12 hours. Admin routes are protected by `proxy.ts`, and every page and server action checks again. Login is limited to 8 attempts per 15 minutes per IP. Checkout is limited to 10 placed orders and 60 submissions per hour per IP, with a honeypot field against bots.

---

## Project structure

```
app/
  (site)/            public pages: home, menu, cart, checkout, order/[ref], events
  admin/             login, (panel)/ dashboard, orders, menu, extras, categories, actions.ts
  api/orders         POST: validate + create order + WhatsApp alert
  api/uploads/[file] serves uploaded dish photos
components/          UI (cart, checkout form, dish cards, admin widgets)
lib/
  db.ts              Postgres connection, schema, auto-seed
  seed-data.ts       menu from the price lists (edit before first run to change the seed)
  queries.ts         menu + order queries, createOrder
  validation.ts      zod checkout schema, UK postcode/mobile validation
  whatsapp.ts        Meta Cloud API / Twilio sender + message builders
  auth.ts, session.ts admin auth
proxy.ts             protects /admin/*
public/images/       logo and food photos from the flyer
```

---

## Deploying

Data and photos live in Postgres, so the site runs on serverless hosts such as Vercel as well as on a VPS. For a pooled host like Neon, use the pooled connection string.

Add both `amahkelcuisine.com` and `manage.amahkelcuisine.com` to the same deployment in your hosting provider and configure the DNS records and HTTPS certificates it requires. The admin dashboard is at `https://manage.amahkelcuisine.com/`; its other pages retain their `/admin/...` paths. Old `/admin` links on the main domain redirect to the management domain. Local and preview deployments continue to use `/admin`. Set `NEXT_PUBLIC_SITE_URL=https://amahkelcuisine.com` in the production environment and redeploy after changing it. Admin sessions are host-specific, so sign in again on the management domain.

1. `npm ci && npm run build`
2. Set the environment variables, including `DATABASE_URL`.
3. `npm start` behind HTTPS (the admin cookie is `secure` in production).
4. Back up the Postgres database regularly. It holds everything, including orders, settings and dish photos. Turn on your database host's automatic backups if your plan has them, or run `pg_dump "$DATABASE_URL" --format=custom --file=amahkel-backup.dump` on a schedule and keep the file somewhere private, as it contains customer details. Test a restore into an empty database with `pg_restore --no-owner --dbname="$TEST_DATABASE_URL" amahkel-backup.dump`.

---

## Customising

- **Dish photos:** dishes without a photo show a branded green tile. Upload real photos in Admin → Menu → Edit.
- **Business notes:** text for the 48-hour notice, payment, delivery, extras and events is in `components/InfoNotes.tsx` and `lib/site.ts`.
- **Colours and fonts:** `app/globals.css` (`--color-brand-*`, `--color-sun-*`) and `app/layout.tsx`.
