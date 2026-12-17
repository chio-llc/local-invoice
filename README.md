# Local Invoice

Write an invoice or a receipt in the browser and download a PDF. Business details, the logo, and the line items stay in this browser. The PDF is built on the device. Nothing is uploaded.

## Link to share

https://chio-llc.github.io/local-invoice/

Send that URL. People open it on a phone or a computer and use it. The **Donate** button is in the header and again next to **Download PDF**.

## Deploy to GitHub Pages for free

GitHub's free plan serves Pages sites from **public** repositories. This project publishes the built site on a `gh-pages` branch.

1. Push this project to a public GitHub repository.
2. Build with the repository name as the base path. For this repo the name is `local-invoice`:

   ```bash
   npm install
   BASE_PATH=/local-invoice/ npm run build
   ```

   If your repository name is different, change that path to `/your-repository-name/`.

3. From the `dist` folder, publish that build to the `gh-pages` branch:

   ```bash
   cd dist
   git init -b gh-pages
   git add -A
   git commit -m "Publish site"
   git remote add origin https://github.com/OWNER/REPO.git
   git push -u origin gh-pages --force
   ```

   Replace `OWNER/REPO` with your repository. `--force` replaces the previous Pages build.

4. Open **Settings → Pages**.
5. Under **Build and deployment**, choose **Deploy from a branch**.
6. Set the branch to **gh-pages** and the folder to **/ (root)**, then save.
7. Wait until the Pages deployment at the top of that settings page turns green.
8. Share `https://<username>.github.io/<repository>/`.

For this repository that link is https://chio-llc.github.io/local-invoice/.

## Donations

The **Donate** button reads `src/config.ts`. Card numbers, Apple Pay, and Google Pay are handled on PayPal’s or Stripe’s site. This app only stores the link.

Until `paypalUrl` and `cardUrl` are filled in, the button opens GitHub Sponsors. After you paste a second https link, the button opens a menu with each choice. The same notes are in the comment at the top of `src/config.ts`.

### PayPal (free to create)

PayPal charges a fee on each gift and no monthly fee. Check the current rate in your PayPal account.

1. Open [PayPal Donate buttons](https://www.paypal.com/donate/buttons) or [PayPal.Me](https://www.paypal.com/paypalme).
2. Create a Donate button, or claim a `paypal.me` name.
3. Copy the `https://` link.
4. Paste it into `paypalUrl` in `src/config.ts`.
5. Push to `main` and publish the Pages build again.

### Card, Apple Pay, and Google Pay (Stripe Payment Link)

One Stripe link covers credit and debit cards, Apple Pay, and Google Pay. Stripe is free to open, has no monthly fee, and charges a fee on each successful gift (about 2.9% + 30¢ for US cards). Apple Pay and Google Pay use that same card rate. Google Pay is the phone wallet, not a Google Play app.

1. Create an account at [Stripe](https://dashboard.stripe.com/register).
2. In **Settings → Payment methods**, turn on Cards, Apple Pay, and Google Pay.
3. Create a **Payment Link**. Choose **Customers choose what to pay** so people can pick the amount.
4. Copy the `https://buy.stripe.com/...` link into `cardUrl`.
5. Push to `main` and publish the Pages build again.

Stripe hosts the checkout, so Apple Pay works on that page without a domain file in this repository.

### GitHub Sponsors

`githubUrl` can stay as a free extra. GitHub does not take a percentage. Turn it on at [GitHub Sponsors](https://github.com/sponsors) if the account does not have it yet. Set the string to `""` to hide it.

## Run it locally

```bash
npm install
npm test
npm run dev
```

The dev server uses `/` as the base path. The Pages build sets the base path to the repository name.
