/**
 * Donations open on the payment company's own site. This app never sees a card,
 * a PayPal password, or a wallet token.
 *
 * Leave a URL as "" to hide that choice. Every URL must start with https://.
 *
 * PayPal — free to create. PayPal keeps a fee on each gift (about 2.9% + a fixed
 * cents amount in the US; check the current rate in your PayPal account).
 * 1. Sign in at https://www.paypal.com/donate/buttons or open https://www.paypal.com/paypalme
 * 2. Create a Donate button, or a paypal.me name.
 * 3. Paste the https link into paypalUrl. A paypal.me link looks like
 *    https://paypal.me/YourName and a button link looks like
 *    https://www.paypal.com/donate/?hosted_button_id=XXXX
 *
 * Cards, Apple Pay, and Google Pay — one Stripe Payment Link covers all three.
 * Stripe is free to open and has no monthly fee. Stripe keeps a fee on each gift
 * (about 2.9% + 30¢ for US cards; wallets use that same card rate).
 * 1. Create an account at https://dashboard.stripe.com/register
 * 2. Turn on Cards, Apple Pay, and Google Pay under Settings → Payment methods.
 * 3. Create a Payment Link. Pick "Customers choose what to pay" for an open donation.
 * 4. Paste the https://buy.stripe.com/... link into cardUrl.
 * The checkout page is hosted by Stripe, so Apple Pay works there without an extra
 * domain file on this site. Google Pay is the wallet in that same checkout
 * (this is not a Google Play app listing).
 *
 * GitHub Sponsors — free to turn on, and GitHub does not take a percentage.
 * https://github.com/sponsors — paste the public sponsors URL into githubUrl.
 */
export const site = {
  name: "Local Invoice",
  shareUrl: "https://chio-llc.github.io/local-invoice/",
  shareText: "Write an invoice or receipt in the browser and download a PDF.",
  paypalUrl: "",
  cardUrl: "",
  githubUrl: "https://github.com/sponsors/chio-llc",
}

export type DonateMethod = {
  id: string
  label: string
  detail: string
  href: string
}

function httpsUrl(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  try {
    const url = new URL(trimmed)
    if (url.protocol !== "https:") return null
    return url.toString()
  } catch {
    return null
  }
}

export function donateMethods(): DonateMethod[] {
  const methods: DonateMethod[] = []
  const paypal = httpsUrl(site.paypalUrl)
  const card = httpsUrl(site.cardUrl)
  const github = httpsUrl(site.githubUrl)
  if (paypal) {
    methods.push({
      id: "paypal",
      label: "PayPal",
      detail: "PayPal balance, bank, or card",
      href: paypal,
    })
  }
  if (card) {
    methods.push({
      id: "card",
      label: "Card, Apple Pay, or Google Pay",
      detail: "Opens a secure checkout. This page never sees the card.",
      href: card,
    })
  }
  if (github) {
    methods.push({
      id: "github",
      label: "GitHub Sponsors",
      detail: "Free to receive. GitHub does not take a cut.",
      href: github,
    })
  }
  return methods
}
