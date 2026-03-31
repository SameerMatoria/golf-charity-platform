-- Golf Charity Platform — Database Schema
-- Run this in the Supabase SQL editor to set up your database

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================
-- PROFILES
-- ============================================
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text not null default '',
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  subscription_status text not null default 'inactive' check (subscription_status in ('active', 'inactive', 'cancelled', 'past_due')),
  subscription_plan text check (subscription_plan in ('monthly', 'yearly')),
  subscription_end_date timestamptz,
  stripe_customer_id text,
  stripe_subscription_id text,
  selected_charity_id uuid,
  charity_percentage integer not null default 10 check (charity_percentage >= 10 and charity_percentage <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', '')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================
-- GOLF SCORES
-- ============================================
create table public.golf_scores (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  score integer not null check (score >= 1 and score <= 45),
  played_at date not null,
  created_at timestamptz not null default now()
);

create index idx_scores_user on public.golf_scores(user_id, played_at desc);

-- ============================================
-- CHARITIES
-- ============================================
create table public.charities (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text unique not null,
  description text not null default '',
  short_description text not null default '',
  image_url text not null default '',
  logo_url text,
  website_url text,
  category text not null default 'general',
  featured boolean not null default false,
  total_raised numeric(12, 2) not null default 0,
  supporter_count integer not null default 0,
  created_at timestamptz not null default now()
);

-- Foreign key from profiles to charities
alter table public.profiles
  add constraint fk_selected_charity
  foreign key (selected_charity_id) references public.charities(id)
  on delete set null;

-- ============================================
-- CHARITY EVENTS
-- ============================================
create table public.charity_events (
  id uuid primary key default uuid_generate_v4(),
  charity_id uuid references public.charities(id) on delete cascade not null,
  title text not null,
  description text not null default '',
  event_date timestamptz not null,
  location text not null default ''
);

-- ============================================
-- DRAWS
-- ============================================
create table public.draws (
  id uuid primary key default uuid_generate_v4(),
  month integer not null check (month >= 1 and month <= 12),
  year integer not null,
  draw_type text not null default 'random' check (draw_type in ('random', 'algorithmic')),
  status text not null default 'pending' check (status in ('pending', 'simulated', 'published')),
  winning_numbers integer[] not null default '{}',
  prize_pool_total numeric(12, 2) not null default 0,
  five_match_pool numeric(12, 2) not null default 0,
  four_match_pool numeric(12, 2) not null default 0,
  three_match_pool numeric(12, 2) not null default 0,
  jackpot_rollover numeric(12, 2) not null default 0,
  executed_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique(month, year)
);

-- ============================================
-- DRAW ENTRIES (snapshot of user scores at draw time)
-- ============================================
create table public.draw_entries (
  id uuid primary key default uuid_generate_v4(),
  draw_id uuid references public.draws(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  scores integer[] not null,
  match_count integer not null default 0,
  prize_amount numeric(12, 2) not null default 0,
  created_at timestamptz not null default now(),
  unique(draw_id, user_id)
);

-- ============================================
-- WINNERS
-- ============================================
create table public.winners (
  id uuid primary key default uuid_generate_v4(),
  draw_id uuid references public.draws(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  match_type integer not null check (match_type in (3, 4, 5)),
  prize_amount numeric(12, 2) not null default 0,
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'submitted', 'approved', 'rejected')),
  proof_image_url text,
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'paid')),
  created_at timestamptz not null default now(),
  unique(draw_id, user_id)
);

-- ============================================
-- CHARITY CONTRIBUTIONS (ledger)
-- ============================================
create table public.charity_contributions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  charity_id uuid references public.charities(id) on delete cascade not null,
  amount numeric(12, 2) not null,
  source text not null default 'subscription' check (source in ('subscription', 'donation')),
  created_at timestamptz not null default now()
);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

alter table public.profiles enable row level security;
alter table public.golf_scores enable row level security;
alter table public.charities enable row level security;
alter table public.charity_events enable row level security;
alter table public.draws enable row level security;
alter table public.draw_entries enable row level security;
alter table public.winners enable row level security;
alter table public.charity_contributions enable row level security;

-- Profiles: users see own, admins see all
create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);
create policy "Admins can view all profiles"
  on public.profiles for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );
create policy "Admins can update all profiles"
  on public.profiles for update using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Golf scores: users manage own
create policy "Users can view own scores"
  on public.golf_scores for select using (auth.uid() = user_id);
create policy "Users can insert own scores"
  on public.golf_scores for insert with check (auth.uid() = user_id);
create policy "Users can delete own scores"
  on public.golf_scores for delete using (auth.uid() = user_id);
create policy "Admins can manage all scores"
  on public.golf_scores for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Charities: public read, admin write
create policy "Anyone can view charities"
  on public.charities for select using (true);
create policy "Admins can manage charities"
  on public.charities for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Charity events: public read
create policy "Anyone can view charity events"
  on public.charity_events for select using (true);
create policy "Admins can manage charity events"
  on public.charity_events for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Draws: public read published, admin all
create policy "Anyone can view published draws"
  on public.draws for select using (status = 'published');
create policy "Admins can manage draws"
  on public.draws for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Draw entries: user sees own
create policy "Users can view own entries"
  on public.draw_entries for select using (auth.uid() = user_id);
create policy "Admins can manage entries"
  on public.draw_entries for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Winners: user sees own
create policy "Users can view own wins"
  on public.winners for select using (auth.uid() = user_id);
create policy "Users can update own wins"
  on public.winners for update using (auth.uid() = user_id);
create policy "Admins can manage winners"
  on public.winners for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Contributions: user sees own
create policy "Users can view own contributions"
  on public.charity_contributions for select using (auth.uid() = user_id);
create policy "Admins can manage contributions"
  on public.charity_contributions for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- ============================================
-- SEED DATA: Sample charities
-- ============================================
insert into public.charities (name, slug, description, short_description, image_url, category, featured) values
  ('Golf for Good Foundation', 'golf-for-good', 'Bringing golf to underserved communities worldwide, providing equipment, coaching, and scholarships to young people who otherwise wouldn''t have access to the sport.', 'Making golf accessible to underserved communities.', '/charities/golf-for-good.jpg', 'youth', true),
  ('Green Fairways Initiative', 'green-fairways', 'Dedicated to environmental conservation on and around golf courses. We work with clubs to implement sustainable practices, protect wildlife habitats, and reduce water usage.', 'Environmental conservation through golf courses.', '/charities/green-fairways.jpg', 'environment', true),
  ('Veterans on the Green', 'veterans-green', 'Using the therapeutic power of golf to support military veterans dealing with PTSD and physical rehabilitation. Our programmes pair veterans with professional golfers for mentorship.', 'Supporting veterans through golf therapy programmes.', '/charities/veterans-green.jpg', 'veterans', true),
  ('Junior Links Academy', 'junior-links', 'A youth development charity that uses golf as a vehicle for teaching life skills, discipline, and sportsmanship to children aged 8-16 from disadvantaged backgrounds.', 'Youth development through golf education.', '/charities/junior-links.jpg', 'youth', false),
  ('Fairway Hearts', 'fairway-hearts', 'Organising charity golf events to raise funds for heart disease research. Every event brings together golfers and medical professionals to raise awareness and funding.', 'Raising funds for heart disease research through golf.', '/charities/fairway-hearts.jpg', 'health', false),
  ('The Caddie Foundation', 'caddie-foundation', 'Providing financial assistance, education grants, and career development support to caddies and golf course workers around the world.', 'Supporting golf workers and caddies globally.', '/charities/caddie-foundation.jpg', 'workers', false);
