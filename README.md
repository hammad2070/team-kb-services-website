# Team KB Services Website Source

This is a responsive static website starter for `teamkbservices.com`, rebuilt from the public content on the current Wix site.

## Files

- `index.html` - page content and layout
- `styles.css` - responsive design
- `script.js` - mobile menu and quote form mailto behavior
- `assets/images/` - local image folder; replace these files later with your own photos
- `api/quote.js` - serverless form handler for owner notification, customer acknowledgment emails, and Google Sheets logging
- `api/google-reviews.js` - serverless Google Places handler for live Google rating/reviews
- `package.json` - project scripts
- `.env.example` - environment variable template for Vercel

## Run Locally

Open `index.html` directly in a browser, or run a static local server:

```bash
python3 -m http.server 8080
```

Then visit:

```text
http://localhost:8080
```

The static server previews the site, but it does not run `/api/quote`. If you submit the form this way, the site falls back to opening an email draft.

For the full form/email flow, deploy to Vercel or run with Vercel CLI:

```bash
npm install -g vercel
vercel dev
```

## Deploy To Vercel With GitHub

1. Create a new empty GitHub repository.
2. Push this project to that repository.
3. Go to `https://vercel.com/new`.
4. Import the GitHub repository.
5. Keep the default project settings and deploy.
6. Add the environment variables from `.env.example` in Vercel Project Settings.
7. Redeploy after adding environment variables.

Vercel will give you a free test URL ending in `.vercel.app`.

## Updating The Site

1. Replace the images in `assets/images/` with your real work photos.
2. Replace the Google Reviews placeholder with either:
   - a Google Business Profile link,
   - a paid/free review widget embed, or
   - a small backend using the Google Places API.
3. If you want the contact form to send without opening email, connect it to Formspree, Netlify Forms, Wix Forms, or a custom backend.

## Replacing Pictures

The website now uses local files instead of remote Wix image links.

Keep the same filenames and replace the files inside `assets/images/`:

```text
favicon.jpg
hero-window-cleaning.jpg
service-window-cleaning.jpg
gutter-cleaning.jpg
pressure-washing.png
team-service.png
```

Recommended image sizes:

- `hero-window-cleaning.jpg`: around 1800 x 1100
- Service and work photos: around 900 x 600
- `favicon.jpg`: square, at least 64 x 64

If you keep the filenames the same, you do not need to edit the code.

## Using The Same Domain

Yes, you can use the same domain for a new website. The domain is separate from the website files. To update the live website, you either:

1. Keep Wix and rebuild/upload inside Wix.
2. Move the domain to another host, such as Netlify, Vercel, GoDaddy hosting, Hostinger, or another web host.
3. Update DNS records at the domain registrar so `teamkbservices.com` points to the new host.

Typical DNS records:

- `A` record for the root domain, like `teamkbservices.com`
- `CNAME` record for `www.teamkbservices.com`

Before changing DNS, confirm where the domain is registered and where the current Wix site is connected.

## Form Submissions, Email, And Google Sheets

The form sends data to `api/quote.js`.

When configured:

- You receive the full request by email at `OWNER_EMAIL`.
- The customer receives an automatic acknowledgment email.
- A new row is appended to Google Sheets.

The customer acknowledgment email starts with:

```text
Thanks for contacting Team KB Services
Thanks for contacting us regarding [selected service].
```

To activate this on Vercel, add these environment variables:

```text
RESEND_API_KEY=your_resend_api_key
OWNER_EMAIL=hammad20700@gmail.com
FROM_EMAIL=Team KB Services <quotes@teamkbservices.com>
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n
GOOGLE_SHEET_ID=your_google_sheet_id
GOOGLE_SHEET_NAME=Leads
```

You can get a Resend API key from `https://resend.com`. For best delivery, verify `teamkbservices.com` in Resend before using `quotes@teamkbservices.com`.

During early testing with `onboarding@resend.dev`, Resend may block customer acknowledgment emails to other addresses. The website still accepts the form as long as the owner notification email succeeds. After the real domain is verified in Resend, customer acknowledgments can go to any customer email.

To set up Google Sheets:

1. Create a Google Cloud project.
2. Enable the Google Sheets API.
3. Create a Service Account and generate a JSON key.
4. Create a Google Sheet with a tab named `Leads`.
5. Share the Sheet with the service account email as an Editor.
6. Put the service account email, private key, sheet ID, and sheet tab name into the Vercel environment variables.

Recommended Sheet header row:

```text
Timestamp | Name | Phone | Email | Address | Service | Message | Source
```

A ready-made workbook template is included at `outputs/team-kb-leads-template.xlsx`. Upload/import that file into Google Sheets, then share the Sheet with your Google service account email as an Editor.

Where the data goes:

- You get each submission in your email inbox.
- The customer gets the acknowledgment email.
- A copy is saved in Google Sheets.
- The current version does not use a database. If you want an admin dashboard later, connect the form to Airtable, Supabase, or a CRM.

## Google Reviews

The website now loads live Google rating/reviews through `api/google-reviews.js`.

Add these Vercel environment variables:

```text
GOOGLE_MAPS_API_KEY=your_google_maps_api_key
GOOGLE_PLACE_ID=your_google_business_place_id
```

The Google Places API usually returns the business rating, total review count, Google Maps URL, and up to 5 reviews. If those variables are missing, the website keeps the placeholder review cards.

Important: make sure the `GOOGLE_PLACE_ID` is for the exact Team KB Services Google Business Profile. Do not use another business with a similar name.

Ask your boss for:

- The exact Google Business Profile / Google Maps listing for Team KB Services.
- The Google Place ID for that listing.
- A Google Maps Platform API key with Places API enabled.

If they do not know the Place ID, send them the Google Maps listing link and we can use Google's Place ID Finder to identify it.
