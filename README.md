# ANAS DESIGNING WEAR — Website package

A multi-page vanilla HTML/CSS/JavaScript storefront with a Google Apps Script + Sheets + Drive backend.

## Run locally
1. Extract the ZIP.
2. Open the `anas-designing-wear` folder in VS Code.
3. Install/use the **Live Server** extension.
4. Right-click `index.html` → **Open with Live Server**.

No npm, Node, React, Supabase or Firebase is required.

## Important before real orders
The website currently includes clearly replaceable sample catalogue entries and temporary Unsplash editorial/product photography. The original business logo and actual product images were not included in the brief attachment. Replace the text wordmark with the supplied original logo and replace sample images/descriptions/prices with verified showroom content before publishing.

The frontend intentionally does **not** pretend to save orders when the backend is unconfigured. Checkout reports a configuration error and preserves the cart.

## Google Apps Script setup
1. Create a Google Sheet. Copy its ID from the URL.
2. Create a Google Drive folder for product photos. Copy its folder ID.
3. Open `backend/Code.gs` in a new Apps Script project (script.google.com) and paste the source.
4. In `CFG`, replace `SHEET_ID`, `DRIVE_FOLDER_ID`, `OWNER_EMAIL`, and `ADMIN_EMAIL`.
5. In Apps Script → Project Settings → Script Properties, add:
   - `ADMIN_EMAIL` = showroom admin email
   - `ADMIN_PASSWORD` = a strong unique password (do not use CHANGE_ME)
6. Run `setup()` once from the editor and approve the Google Sheets, Drive and Mail permissions.
7. Deploy → New deployment → Web app. Execute as **Me**. Set access to **Anyone** for public product and checkout requests. Admin actions remain token-checked by the script.
8. Copy the Web App URL ending in `/exec` into `js/config.js` as `apiUrl`.
9. Test from a second browser/device: products, checkout, owner email and admin updates.

### Security and operational notes
- Do not put the admin password, sheet ID or Drive folder ID in public frontend JavaScript.
- `Code.gs` should be owned and deployed by the showroom owner account.
- Admin credentials are checked server-side; the browser only receives a short-lived session token.
- Product prices are read from the central catalogue at order time; browser-submitted prices are ignored.
- Product image upload accepts multiple JPEG/PNG/WebP images up to 4 MB each. Drive image links are made viewable by anyone with the link so public product pages can display them. Confirm this is acceptable for the owner's Drive policy.
- Google Apps Script web apps can have quotas and execution limits. Test image sizes and order traffic before relying on it at scale.
- The sample frontend fallback products are for preview only. When the API URL is configured, the API catalogue is used; if it cannot be reached, the current adapter falls back to demo data for browsing, but checkout remains blocked because submission needs the backend.
- Owner email notification failure is returned separately while the saved order remains stored. Review the email status in the Orders sheet.
- Never publish draft policies as final legal advice. Complete shipping, return, privacy and terms content with the business owner.

## Current implementation scope
- Responsive multi-page storefront, category pages, product details, local cart and wishlist.
- Checkout form with Indian mobile and PIN validation.
- Google Apps Script order creation, server-side product/price lookup, Sheets persistence and MailApp notification.
- Admin login, dashboard, product listing/add/delete/publish controls and order status updates.
- Multiple product image upload to Drive with references stored in Sheets.
- WhatsApp contact and product enquiry links.
- Informational and policy pages with unsupplied details explicitly marked for owner completion.

## Known items to finish before production
- Supply and integrate the original logo and actual product photography.
- Populate real catalogue records and confirm all size/colour options.
- Confirm shipping fees, returns, privacy notice and terms with the business.
- Run full deployment tests including admin session expiry, upload limits, email delivery and mobile devices.
- Configure edit-product workflow and enhance order detail view/export as required.
