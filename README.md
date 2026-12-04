# Unnamed Petals by Amritha

Shop for handmade bouquets, ornaments and customised gifts, with an owner admin page. Plain HTML, CSS and JavaScript for the pages, plus a few small serverless functions (in `api/`) for the admin. Built to run on [Vercel](https://vercel.com).

## What's in it

- `index.html`, `app.js`, `styles.css`: the customer shop (listing, product pages, photo carousel, corporate gifting, testimonials, WhatsApp ordering).
- `admin.html`, `admin.js`, `admin.css`: the owner admin at `/admin.html`. Add, edit and delete products, upload photos and videos, manage customer photos. Changes save online and show on every device within seconds.
- `api/`: serverless functions: `content` (read and save the shop content), `auth` (passcode check), `upload` (photo and video upload tokens), `p` (link previews for `/p/<id>`).
- `products.js`: site details (WhatsApp number, banner, story, contact) and the **starter** products, shown until the first save in the admin.
- `store.js`: loads the live content for the shop and the admin.

## Run it (Vercel)

1. Import this repo as a Vercel project. Framework preset: **Other**. No build command.
2. Add a **Blob** store to the project (Storage tab, then Blob). This sets `BLOB_READ_WRITE_TOKEN` for you.
3. Add the environment variable **`ADMIN_PASSCODE`** (Production and Preview): the passcode for `/admin.html`. It is checked on the server and is never in the code.
4. Deploy.

Without the Blob store and `ADMIN_PASSCODE`, the shop still shows the starter products from `products.js`, but the admin can't sign in or save.

## Edit the content

- Site details and the starter products: `products.js`.
- Everything else (products, photos, videos, customer photos): in the admin.

Orders go through WhatsApp links using `SITE.phone` in `products.js` (country code, digits only).
