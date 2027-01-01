# Garg Online

Shop, service booking and admin panel for Garg Online, built with Next.js and MySQL.

## What it does

- **Shop**: categories, search, cart and checkout. Products can be downloads or items sent by courier.
- **Free or paid**: each download product and each CSC Special picture can be free or have a price, with its own uploaded file. Free ones download at once. Paid pictures show as a smaller copy, and the full-size file downloads after payment.
- **Payments**: "Buy now" offers online payment by Cashfree (UPI, card, net banking) or an order on WhatsApp. Cashfree payments are confirmed by themselves and open the downloads at once. Without Cashfree keys, the customer pays with a UPI QR code and enters the UTR number, and you confirm it in the admin panel.
- **Services**: a price list and a booking form with a live booking slip.
- **Tracking**: customers check an order or booking with its number and their mobile number.
- **Free tools**: compress, resize and convert photos, images to PDF, passport photo sheets, and PAN photo and signature sizes. Photos stay on the visitor's device.
- **Admin panel** at `/admin`: products with pictures and files, categories, services, orders, bookings, messages, reviews, home slides, questions, pages and settings.

## Run it on your computer

You need Node.js 20.9 or newer, and MySQL 5.7 or MariaDB 10.3 or newer.

1. Install the packages: `npm install`
2. Copy `.env.example` to `.env` and fill in your MySQL details.
3. Create the tables, sample content and your admin login: `npm run setup`
4. Start the site: `npm run dev`, then open http://localhost:3000

`npm run setup` is safe to run again. It never overwrites content that is already there.

## Before you go live

1. Sign in at `/admin` and open **Settings**. Fill in the WhatsApp number, phone, address and UPI ID, and choose the button colours.
2. Replace the sample products and prices with your own, and upload the file for each download.
3. Read the policy pages under **Pages**. They are drafts for you to check.

## Put it online

The site needs hosting that runs Node.js. Vercel and other hosts that do not keep files on disk also need an upload server (see below).

1. Set the values from `.env.example` on the server. `SITE_URL` must be your live address, and it must be set before the build.
2. Run `npm ci`, `npm run setup`, `npm run build` and `npm run start`.
3. Use HTTPS.
4. Back up the MySQL database and the uploads together. Uploads are in `storage/`, or on the upload server if you use one.

If the site runs behind Nginx or another proxy, allow uploads up to 500 MB (`client_max_body_size 500m;`) or as large as your biggest product file.

### Online payment by Cashfree

1. In the Cashfree dashboard, add your live website address to the allowed websites. The payment page does not open without this.
2. Under **Developers, API keys**, create a key pair. Set it as `CASHFREE_APP_ID` and `CASHFREE_SECRET_KEY` where the website runs, then deploy again. Never put the keys in the code. Test keys switch the site to test mode.
3. After updating from an older version, run `npm run setup` once. It adds the two new columns to the orders table.

The site asks Cashfree for the status and the exact amount before it marks an order paid. Refunds are made in the Cashfree dashboard. **Settings** in the admin panel shows whether online payment is on.

### Keeping uploads on another server

`media-server/` is a small service that keeps product pictures and paid files on an Ubuntu or Debian server that already runs nginx. Copy the folder to that server and run this as root, with a server name that already points there:

```bash
bash install.sh uploads.example.com
```

It adds its own service, nginx site and Let's Encrypt certificate, and leaves other sites alone. It prints `MEDIA_URL` and `MEDIA_KEY`. Set both where the website runs, then deploy again. You can run it again to update; the key and the uploads are kept.

Pictures are public. Product files open only through signed links that last 10 minutes, which the site makes after payment is confirmed. Files uploaded before the switch stay in `storage/`, so upload them again.

### Using a Hostinger database from another server

Open **Databases, Remote MySQL** in hPanel and allow the IP address of the computer or server that connects. Set `DB_SSL=true`. When the site runs on the same Hostinger account as the database, use `DB_HOST=localhost` and `DB_SSL=false`.

## Folders

| Folder | What is in it |
| --- | --- |
| `app/(shop)` | Pages customers see |
| `app/admin` | Admin panel |
| `components` | Shared interface parts |
| `lib` | Database, sign-in, uploads and shared code |
| `media-server` | Optional upload server |
| `database` | Tables and sample content |
| `storage` | Uploaded pictures and private product files (not in Git) |

Never commit `.env`. It holds your database password.
