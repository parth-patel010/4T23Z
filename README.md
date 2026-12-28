# Garg Online

Shop, service booking and admin panel for Garg Online, built with Next.js and MySQL.

## What it does

- **Shop**: categories, search, cart and checkout. Products can be downloads or items sent by courier.
- **Payments**: the customer pays by UPI with a QR code for the exact amount and enters the UTR number. You confirm the payment in the admin panel, and the download buttons open for that order.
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

1. Sign in at `/admin` and open **Settings**. Fill in the phone, WhatsApp, address and UPI ID.
2. Replace the sample products and prices with your own, and upload the file for each download.
3. Read the policy pages under **Pages**. They are drafts for you to check.

## Put it online

The site needs hosting that runs Node.js and keeps files on disk, such as a VPS or a Node.js hosting plan. Hosts that clear the disk on each deploy will lose uploaded pictures and product files.

1. Set the values from `.env.example` on the server. `SITE_URL` must be your live address, and it must be set before the build.
2. Run `npm ci`, `npm run setup`, `npm run build` and `npm run start`.
3. Use HTTPS.
4. Back up the MySQL database and the `storage/` folder together.

If the site runs behind Nginx or another proxy, allow uploads up to 500 MB (`client_max_body_size 500m;`) or as large as your biggest product file.

### Using a Hostinger database from another server

Open **Databases, Remote MySQL** in hPanel and allow the IP address of the computer or server that connects. Set `DB_SSL=true`. When the site runs on the same Hostinger account as the database, use `DB_HOST=localhost` and `DB_SSL=false`.

## Folders

| Folder | What is in it |
| --- | --- |
| `app/(shop)` | Pages customers see |
| `app/admin` | Admin panel |
| `components` | Shared interface parts |
| `lib` | Database, sign-in, uploads and shared code |
| `database` | Tables and sample content |
| `storage` | Uploaded pictures and private product files (not in Git) |

Never commit `.env`. It holds your database password.
