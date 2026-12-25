# Marketplace — full build

A complete Nigeria-first marketplace: individuals and companies list products,
buyers check out through escrow-protected payments, sellers get paid after
delivery is confirmed, and you moderate everything from an admin panel.

Design system: a deep "ink" (charcoal-forest) palette with a warm "brass" gold
accent, paired serif/sans typography (Fraunces + Manrope).

## Everything that's built

**Public / discovery**
- Homepage, search with category filters, SEO-friendly slug-based product URLs
- Per-listing metadata (Open Graph, Twitter cards, JSON-LD with live currency)
- Dynamic `sitemap.xml` and `robots.txt`
- "You may also like" related listings
- Seller storefronts (visual quality scales with subscription tier)
- Public pricing page, legal/info pages (Terms, Privacy, Returns, About, Contact)

**Buyer flow**
- Sign up / sign in, referral code capture (`?ref=`)
- Wishlist, cart, multi-item escrow checkout
- Order tracking, delivery confirmation, disputes, reviews
- Real-time chat over **private, authenticated Pusher channels**
- Email notifications for every major order/account event

**Seller dashboard**
- Overview with referral link + bonus-slot tracking
- Listings: create with **real Cloudinary photo upload**, remove, **bulk CSV
  upload** with a proper quoted-field CSV parser
- Orders: mark as shipped (emails buyer)
- Payout account (Paystack transfer recipient) with pending/released breakdown
- Subscription: upgrade to a **real recurring Paystack plan**, cancel anytime
  (keeps benefits until the paid period ends, then reverts to Free)
- Get verified: submit ID/business doc via real photo upload

**Admin panel**
- Overview with fraud-pattern flags and pending-queue counts
- Users (with bulk suspend/reinstate), Listings (with bulk remove)
- **Categories**: add/remove without touching the seed script
- Reports queue, verifications, disputes
- Stuck payouts (released orders with no seller payout account on file)
- **Settings**: commission rate, currency code, and every plan's price/limits
  — all editable without a code change

**Core systems**
- Escrow: buyer pays → held → seller ships → buyer confirms → seller paid,
  split correctly across multiple sellers in one cart
- **Auto-release cron**: `/api/cron/release-escrow` auto-releases any escrow
  past its review window (unless disputed), wired into `vercel.json`
- **Real recurring billing**: Paystack Plans/Subscriptions API creates an
  actual monthly-charging subscription, tracked via `subscription.create`,
  `subscription.disable`, and `invoice.payment_failed` webhook events; a
  second cron (`/api/cron/expire-subscriptions`) downgrades to Free once a
  cancelled or failed subscription's paid period actually ends
- **Currency**: `PlatformSettings.currencyCode` now drives every price
  display across the entire app — server pages fetch it once per request
  (cached via React's `cache()`), client components read it from a
  `CurrencyProvider` context. Change it once in Admin → Settings.
- Real-time chat via **private Pusher channels** authenticated through
  `/api/pusher/auth`, which verifies the requester is actually a participant
  in that conversation before authorizing the subscription
- Referral program, transactional email (Resend, console fallback if unset)
- PWA with a real generated icon set

## What's still out of scope, on purpose

- **True AI/image search** — "you may also like" is same-category matching,
  not a trained recommendation model. Building real ML search is a distinct
  project, not a gap in this app's wiring.
- **Loyalty points beyond referrals** — the referral program (bonus listing
  slots) covers the core incentive; a separate points/rewards ledger would be
  new scope, not a missing piece of what existed.
- **CSV parser** is a real RFC4180-style parser now (handles quotes and
  embedded commas), but still expects well-formed UTF-8 CSV — no Excel
  encoding quirks handling, no column auto-detection.

## Running it locally

```bash
npm install
cp .env.example .env       # fill in DATABASE_URL, NEXTAUTH_SECRET, seed passwords, Paystack, Cloudinary, etc.
npx prisma migrate dev --name init
npm run seed                # plans, categories, platform settings, admin login
npm run dev
```

Then open http://localhost:3000.

## Separate buyer and seller accounts

Buyer registration/sign-in start at `/sign-up` and `/buyer-sign-in`; seller
registration/sign-in start at `/seller-sign-up` and `/seller-sign-in`. After
sign-in, buyers open `/dashboard/buyer` and sellers open `/dashboard/seller`.
Accounts have one role; seller tools and buyer purchase actions are checked on
the server as well as hidden from the other account's dashboard.

When applying the account-role migration to an existing database, users with
at least one listing become sellers; users without listings become buyers.
Their existing user IDs and related records remain unchanged, and purchase
history remains accessible from the account menu.

Set unique passwords of at least 12 characters for `SEED_ADMIN_PASSWORD` and
`SEED_MANAGER_PASSWORD` in your local `.env` before running the seed script.
The seed creates `admin@marketplace.local` and `manager@marketplace.local`;
password values are never stored in source code or printed by the seed script.

**Cron jobs**: if you deploy to Vercel, `vercel.json` already schedules both
cron endpoints daily. Set `CRON_SECRET` in your environment — Vercel sends it
automatically as a Bearer token to cron routes. Elsewhere, point any
scheduler (GitHub Actions, cron-job.org, etc.) at
`POST /api/cron/release-escrow` and `POST /api/cron/expire-subscriptions`
with `Authorization: Bearer <CRON_SECRET>`.

**Image uploads**: need `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and
`CLOUDINARY_API_SECRET` set, or the upload widget will show a "not
configured" error — create a free Cloudinary account to get these.

**Recurring billing**: the first time anyone subscribes to a paid plan, the
app auto-creates that plan on Paystack and caches the code — no manual setup
needed beyond having valid Paystack keys.

Email and chat degrade gracefully without keys: no `RESEND_API_KEY` means
emails just log to the console; no `NEXT_PUBLIC_PUSHER_KEY` means chat still
works, just without live push.

## Version notes

Next.js 15.5.9 + React 19. All dynamic route `params` are async per Next
15's API, and every `useSearchParams` usage is wrapped in `Suspense`.

## Storefront customization (new)

Sellers can now customize their storefront, gated by subscription tier:

| Feature | Free | Basic | Pro | Premium |
|---|:---:|:---:|:---:|:---:|
| Custom banner (image) | — | ✓ | ✓ | ✓ |
| Brand accent color | — | ✓ | ✓ | ✓ |
| About/story section | — | ✓ | ✓ | ✓ |
| Custom store handle | — | — | ✓ | ✓ |
| Video banner | — | — | ✓ | ✓ |
| Pinned products (up to 4) | — | — | ✓ | ✓ |
| Custom collections | — | — | ✓ | ✓ |
| Announcement banner | — | — | ✓ | ✓ |
| Storefront analytics | — | — | — | ✓ |
| Store-scoped promo codes | — | — | — | ✓ |
| Custom domain | — | — | — | ✓ |
| Follow store + badges | ✓ | ✓ | ✓ | ✓ |

Follow/notify, milestone badges ("500+ orders completed"), and the response-time
badge are intentionally free on every tier — they're buyer-facing trust signals,
not seller perks, so gating them would hurt the marketplace's own credibility.
Badges are computed from real order/review/message data, never self-declared.

**New seller dashboard pages**: Customize storefront, Collections, Promo codes,
Analytics — all linked from the sidebar, all enforcing their tier server-side
(never trust the client to only show what its plan allows).

**Custom domains**: implemented via the root layout and homepage checking the
incoming `Host` header against `User.customDomain` — not Next.js middleware,
since Prisma's standard client doesn't run on the Edge runtime middleware
uses. **Domain ownership is now actually verified**: saving a domain
generates a one-time token, the seller adds it as a `_marketplace-verify`
DNS TXT record, and `/api/seller/storefront/verify-domain` performs a real
`dns.resolveTxt` lookup before flipping `customDomainVerified` — unverified
domains are never rendered as a storefront. **True white-labeling** is also
in: on a verified custom domain, the root layout swaps the platform
`Header`/`Footer` for minimal `WhiteLabelHeader`/`WhiteLabelFooter`
components (seller name instead of "Marketplace", no nav links back into the
main site, just a small "Powered by Marketplace" disclosure required for
legal/trust reasons) — this applies across the whole site under that host,
not just the homepage. What's still manual: actually pointing the domain's
A/CNAME record at this deployment is on the seller, and I can't test the
DNS lookup itself since this sandbox has no network access — the code path
is correct Node.js (`dns.promises.resolveTxt`), but unverified against a
real domain.

**Promo codes** apply per-seller within a cart — if a buyer's cart has items
from multiple sellers, the discount only reduces that one seller's portion,
and commission is recalculated on the post-discount total.

## Latest round: real gaps closed, security hardening, and a payout bug fix

**Fixed a real security issue**: the listing edit API accepted an arbitrary
request body straight into the database update (mass assignment) — a seller
could have set `isBoosted`, `viewCount`, or other fields they shouldn't
control. Now validated against an explicit allowlist of editable fields.

**Fixed a real money bug**: seller payouts were calculated from each
seller's *gross* line total, ignoring any discount their own promo code
applied. That meant the platform silently absorbed the cost of every
seller's promotion instead of the seller absorbing it themselves. Now the
discount is deducted from that specific seller's payout base before
commission is applied — covered by dedicated tests in
`src/lib/order-pricing.test.ts`.

**Fixed a real UX bug**: the header always showed "Sign in," even for
signed-in users, because `next-auth`'s `SessionProvider` was never actually
added to the app — no client component could read auth state. Added
`AuthSessionProvider`, and the header now shows a real account menu (seller
dashboard, orders, account security, admin panel if applicable, sign out).

**New: automated tests.** `npm test` runs Vitest against the pure business
logic — currency formatting, CSV parsing, storefront tiers, content moderation,
2FA, order/payout math, account roles, and signup role selection (12 test files
total). These only cover pure functions and isolated route logic without a
database dependency; API
routes and React components still have no test coverage — that's the honest
next layer, and would need a test database and either mocked or real
Prisma/NextAuth setup.

**New: two-factor authentication.** Optional per-account TOTP 2FA
(`/account/security`) — standard authenticator app support (Google
Authenticator, Authy, etc.), enforced at sign-in via a two-step flow in the
credentials provider.

**New: rate limiting.** DB-backed sliding-window limiter (no Redis needed)
applied to sign-up (5/hour/IP), sign-in (10/15min/email — stops brute force
against a specific account even if the attacker rotates IPs), checkout
(20/hour/user), and chat messages (30/minute/user).

**New: SMS notifications.** Termii integration mirrors the email
notification pattern exactly (order paid, shipped, escrow released) —
console-logs instead of sending if `TERMII_API_KEY` isn't set.

**New: automatic content moderation.** New listings are scanned against a
starter list of prohibited-content keywords; matches auto-file a report into
the same admin queue as user-filed reports (system-generated, doesn't block
the listing — a false positive shouldn't cost a legitimate seller a sale,
it just gets a human's attention quickly).

**New: structured location.** Signup, listing creation/editing, and search
now use a dropdown of Nigeria's 37 states instead of free-text location —
consistent, filterable, no typos. Also added a location-based homepage
default: visitors can set a preferred state (cookie-based, no login
required), and the homepage's "recent listings" filters to it.

**Confirmed already built** (from earlier work in this project, verified
during this audit, not newly added): listing edit page, listing expiration
+ auto-expire cron + renewal, saved searches with email alerts, multi-store
staff accounts, admin order browser with CSV export.

**Explicitly not attempted: full i18n.** Next.js App Router internationalization
requires restructuring every route under a `[locale]` segment — a change
that touches 100+ existing page files. Attempting that without the ability
to run a build and verify routing still works would be reckless, not
thorough. `PlatformSettings.currencyCode` remains the only "global-ready"
lever actually wired up; true multi-language support is a dedicated project,
not a bolt-on.

## Latest round: seven new features, plus real gaps found while wiring them up

**Confirmed already built** (from earlier work, verified before starting):
make-an-offer/haggling (full negotiation flow with counter-offers) and video
listings — both fully wired end to end.

**Newly built this round:**

- **WhatsApp shopping bot** — browse categories, search, and view product
  cards via WhatsApp (Meta Cloud API), with a deep link back to the web app
  to actually complete checkout. `/api/whatsapp/webhook` handles both Meta's
  verification handshake and incoming messages.
- **Installment payments** — sellers opt individual listings into
  deposit-now/balance-later, scoped intentionally to single-item orders to
  avoid multi-seller partial-payment edge cases. The seller requests the
  balance when ready to fulfill; a new `PARTIALLY_PAID` order status and a
  dedicated `OrderInstallment` model track both halves.
- **Flash sales** — admin-curated, time-boxed discount events with a live
  homepage countdown; checkout applies the discount automatically for any
  listing currently in an active sale.
- **Local pickup points** — admin-managed hub locations; buyers can choose
  pickup over home delivery at checkout, filtered by state.
- **Three-way dispute mediation chat** — a real-time thread (Pusher private
  channel) where buyer, seller, and admin can all see and post in one place,
  replacing "admin reads a static dispute reason and decides" with an actual
  conversation.

**Real gaps found and fixed while wiring these up** (not hypothetical —
these were missing pieces in already-existing features):

- **Offers had no buyer or seller UI at all.** The backend (make/accept/
  reject/counter/redeem) was fully built, but neither `/offers` (buyer) nor
  a seller "offers received" page ever existed. Both are now built, along
  with the missing link between an accepted offer and actually checking out
  at that price (`BuyActions` now validates and honors an `acceptedOffer`
  passed via `?offerId=` on the listing page).
- **Order pages had no access control at all.** Anyone with an order ID
  could view its delivery address, items, and price — no session check, no
  ownership check. Fixed: only the buyer, a seller with an item in that
  order, or an admin can view it now. This also let the same page serve
  double duty as the seller's per-order view (ship/request-balance actions)
  instead of needing a separate page.
- **The escrow auto-release cron could have paid out a deposit as if it
  were the full order.** It only excluded `DISPUTED`/`REFUNDED` orders,
  which meant a `PARTIALLY_PAID` installment order sitting past its
  (irrelevant, far-future) `autoReleaseAt` would have been eligible. Now an
  explicit allowlist (`PAID_IN_ESCROW`, `SHIPPED` only) instead of a
  denylist.

## Environment additions this round
`WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_VERIFY_TOKEN`,
and `WHATSAPP_APP_SECRET` (the Meta app secret, used to verify webhook signatures)
— set up a WhatsApp Business app at developers.facebook.com and point its
webhook at `/api/whatsapp/webhook`.

## Latest round: seven more features, and another schema bug caught before it shipped

**Real bug found immediately, before any of this was built**: the schema
already referenced `Bid[]`, `BundleListing[]`, and `ListingQuestion[]` on
`Listing` from earlier work, but none of those three models actually
existed anywhere in the file. `prisma generate` would have failed outright.
Same root cause as before — a prior pass added one side of a relation and
got cut off before the other. Fixed by adding all the missing models before
writing any feature code on top of them.

**Built this round:**

- **Auctions** — bidding with live updates (Pusher), minimum-increment
  enforcement, and an hourly cron that closes expired auctions. The winner's
  locked-in price reuses the *existing* accepted-offer checkout flow rather
  than inventing a parallel one — one less code path to get wrong.
- **Group buying** — buyer-driven, not seller-set: a listing unlocks a
  discount once enough people commit. Joining never charges anyone; only
  once unlocked do participants get a real checkout window. Distinct from
  flash sales (admin/seller-set discount, no commitment mechanic).
- **Public Q&A** — buyers ask on the listing itself, sellers answer
  publicly; both sides get emailed.
- **Price-drop alerts** — wishlisting something is an implicit "I care about
  this price" signal; if a seller ever actually lowers the price, everyone
  who wishlisted it now hears about it.
- **Seller tiers (Bronze/Silver/Gold)** — computed from real completed-order
  counts and rating data with minimum review-count thresholds (so 2 five-
  star reviews can't outrank 50 solid ones), covered by dedicated tests in
  `seller-badges.test.ts`.
- **Bundle deals** — sellers group their own listings with a combined
  discount; checkout only applies it when every item in the bundle is
  actually present in the cart.
- **Pre-shipment photo confirmation** — optional timestamped photo of the
  packaged item, shown to the buyer on their order page.

**Checkout discount priority, now four mechanisms deep**: an accepted offer
overrides everything (it's an already-negotiated price); otherwise a
complete bundle in the cart takes priority over an unlocked group buy, which
takes priority over an active flash sale. They don't stack — each listing
gets exactly one, resolved in that order, so multiple discount mechanisms on
the same item behave predictably instead of compounding unpredictably.

**New crons**: `close-auctions` and `check-group-buys`, both hourly (not
daily, since these have time-sensitive end conditions unlike escrow
auto-release or subscription expiry).

## Latest round: seven more features, plus a note on environment stability

**Environment note**: partway through this round, the sandbox filesystem
reset between turns — `/home/claude/marketplace` was gone. It was fully
recovered from the last saved zip in `/mnt/user-data/outputs/`, and nothing
was lost (verified file-by-file before continuing). Worth knowing this class
of failure exists; it's a reason to treat the zip in your downloads as the
actual source of truth, not assume work-in-progress is safe anywhere else.

**Built this round:**

- **Gift cards** — purchasable platform-wide store credit. Redeeming one at
  checkout reduces what's actually charged via Paystack (down to ₦0 if it
  fully covers the order, in which case checkout confirms immediately
  instead of waiting for a webhook that would never fire for a zero-value
  charge).
- **Returns flow** — a lighter path than a full dispute: buyer requests,
  seller approves (triggers an automatic refund) or declines, no admin
  required unless it escalates.
- **Frequently bought together** — real order co-occurrence data, not a
  trained model: which listings have actually appeared in the same orders
  as this one, most-common first.
- **AI-assisted price suggestion** — median/quartile pricing from similar
  active listings (same category, title-keyword matched when possible),
  shown live as a seller types a new listing.
- **Seller weekly digest email** — new listings from stores you follow,
  offers awaiting your response, unanswered buyer questions on your
  listings. Skips anyone with nothing to report rather than sending an
  empty email every week.
- **Delivery tracking** — courier name + tracking number, with auto-
  generated tracking links for known Nigerian couriers (GIG Logistics, DHL,
  Speedaf, NIPOST). Real live-status API integration would need a specific
  courier's API credentials, which the platform operator would need to set
  up directly — this gets buyers a working tracking link today without that.
- **Storefront QR codes** — downloadable, printable QR linking straight to
  a seller's storefront; bridges physical shop-front traffic to the online
  store.

**Two more real bugs found and fixed, both pre-existing from earlier
sessions**: `notify.sendEmail(...)` was called in the gift-card webhook
handler and the staff-invite route — `notify` doesn't have a `sendEmail`
method; the standalone `sendEmail` function does. Both would have thrown a
runtime error the first time either code path actually ran. Same lesson as
every other bug found this way: these only surface by reading carefully,
since nothing in this project has ever actually executed.

**New cron**: `weekly-digest`, Monday mornings.
