# GolfGives — Golf Charity Subscription Platform

A subscription-driven web app combining golf performance tracking, charity fundraising, and a monthly draw-based reward engine.

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Animations**: Framer Motion
- **Auth & Database**: Supabase (PostgreSQL + Auth)
- **Payments**: Stripe (subscriptions + checkout)
- **Deployment**: Vercel

## Getting Started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project
- A [Stripe](https://stripe.com) account

### Setup

1. Clone the repo and install dependencies:

```bash
cd golf-charity-platform
npm install
```

2. Copy the env file and fill in your credentials:

```bash
cp .env.example .env.local
```

3. Set up the database by running the SQL in `supabase/schema.sql` in your Supabase SQL editor.

4. Create Stripe products:
   - Monthly plan (e.g. 9.99/month)
   - Yearly plan (e.g. 89.99/year)
   - Copy the price IDs into your `.env.local`

5. Start the dev server:

```bash
npm run dev
```

Visit `http://localhost:3000`

### Stripe Webhook (local dev)

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

## Project Structure

```
src/
  app/
    auth/          - Login, signup, callback
    dashboard/     - User dashboard (scores, draws, charity, settings)
    admin/         - Admin panel (users, draws, charities, winners, analytics)
    charities/     - Public charity directory
    api/           - API routes (scores, draws, stripe, charities, winners)
  components/
    ui/            - Reusable components (Button, Card, Input, Modal, etc.)
    layout/        - Navbar, Footer, Sidebars
    home/          - Landing page sections
  lib/             - Supabase clients, Stripe, draw engine, utilities
  hooks/           - Custom React hooks
  types/           - TypeScript type definitions
```

## Key Features

- **Subscription system** with monthly/yearly plans via Stripe Checkout
- **Score management** with rolling 5-score Stableford entry (1-45 range)
- **Monthly draws** supporting random or algorithmic modes, with 5/4/3 number matching
- **Prize pools** auto-calculated from subscriber count (40%/35%/25% split)
- **Jackpot rollover** when 5-match goes unclaimed
- **Charity integration** where users pick a charity and set contribution % (min 10%)
- **Winner verification** with proof upload, admin review, and payment tracking
- **Admin dashboard** with full user, draw, charity, and analytics management

## Deployment

Deploy to Vercel:

```bash
npm i -g vercel
vercel
```

Set all environment variables in your Vercel project settings.

## Database Schema

See `supabase/schema.sql` for the complete schema including:
- Profiles, golf scores, charities, charity events
- Draws, draw entries, winners
- Charity contributions ledger
- Row Level Security policies
