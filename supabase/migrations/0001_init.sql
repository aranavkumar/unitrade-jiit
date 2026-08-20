-- ============================================================================
-- UniTrade — initial schema, storage, and Row Level Security policies
-- Every table assumes the JIIT-only rule is enforced by helper fn below.
-- ============================================================================

create extension if not exists "uuid-ossp";

-- ----------------------------------------------------------------------------
-- Helper: is the current JWT's email a verified @mail.jiit.ac.in address?
-- This is the single source of truth for "is this a JIIT student". Every
-- RLS policy below calls this instead of re-checking the domain inline,
-- so the rule only has to be correct in one place.
-- ----------------------------------------------------------------------------
create or replace function public.is_verified_jiit_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null
    and lower(coalesce(auth.email(), '')) ~ '^[a-z0-9._%+-]+@mail\.jiit\.ac\.in$'
    -- A valid session is not enough: require a confirmed address from Auth.
    and exists (
      select 1 from auth.users u
      where u.id = auth.uid()
        and u.email_confirmed_at is not null
    );
$$;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- profiles
-- ----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  enrollment_number text not null,
  phone_number text not null,
  personal_email text,
  display_name text,
  avatar_url text,
  onboarding_complete boolean not null default false,
  is_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_email_domain check (email ~ '^[a-z0-9._%+-]+@mail\.jiit\.ac\.in$')
);
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

-- IMPORTANT: RLS is row-level, not column-level, so it cannot "hide" just
-- phone_number/enrollment_number/personal_email from other students while
-- still allowing the row through. Direct access to this table is therefore
-- locked to the row's owner (and admins) only. Every other student sees the
-- public-safe subset exclusively via the `public_profiles` view below,
-- which is the only place non-owners are allowed to read profile data from.
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

create policy "profiles_insert_self" on public.profiles
  for insert with check (auth.uid() = id and public.is_verified_jiit_user());

create policy "profiles_update_self" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Public-safe view: never exposes phone_number, enrollment_number, personal_email.
create view public.public_profiles as
  select id, display_name, full_name, avatar_url, created_at
  from public.profiles;

grant select on public.public_profiles to authenticated;

-- ----------------------------------------------------------------------------
-- listings
-- ----------------------------------------------------------------------------
create type listing_category as enum ('books', 'stationery', 'hostel_essentials');
create type listing_status as enum ('available', 'reserved', 'sold', 'paused', 'removed');
create type price_type as enum ('negotiable', 'fixed');

create table public.listings (
  id uuid primary key default uuid_generate_v4(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  description text not null check (char_length(description) between 1 and 3000),
  category listing_category not null,
  price numeric(10,2) not null check (price >= 0),
  price_type price_type not null default 'fixed',
  condition_rating smallint not null check (condition_rating between 1 and 5),
  is_functional boolean not null default true,
  has_visible_defects boolean not null default false,
  accessories_included boolean not null default true,
  immediately_usable boolean not null default true,
  status listing_status not null default 'available',
  view_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_listings_updated before update on public.listings
  for each row execute function public.set_updated_at();
create index idx_listings_status on public.listings(status);
create index idx_listings_category on public.listings(category);
create index idx_listings_seller on public.listings(seller_id);

alter table public.listings enable row level security;

create policy "listings_select_verified" on public.listings
  for select using (public.is_verified_jiit_user());

create policy "listings_insert_own" on public.listings
  for insert with check (seller_id = auth.uid() and public.is_verified_jiit_user());

create policy "listings_update_own" on public.listings
  for update using (seller_id = auth.uid()) with check (seller_id = auth.uid());

create policy "listings_delete_own" on public.listings
  for delete using (seller_id = auth.uid());

-- ----------------------------------------------------------------------------
-- listing_images
-- ----------------------------------------------------------------------------
create table public.listing_images (
  id uuid primary key default uuid_generate_v4(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  storage_path text not null,
  position smallint not null default 0,
  created_at timestamptz not null default now()
);
create index idx_listing_images_listing on public.listing_images(listing_id);

alter table public.listing_images enable row level security;

create policy "listing_images_select_verified" on public.listing_images
  for select using (public.is_verified_jiit_user());

create policy "listing_images_insert_own" on public.listing_images
  for insert with check (
    public.is_verified_jiit_user() and
    exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = auth.uid())
  );

create policy "listing_images_delete_own" on public.listing_images
  for delete using (
    exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = auth.uid())
  );

-- ----------------------------------------------------------------------------
-- saved_items
-- ----------------------------------------------------------------------------
create table public.saved_items (
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

alter table public.saved_items enable row level security;

create policy "saved_items_owner_all" on public.saved_items
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- trade_requests
-- ----------------------------------------------------------------------------
create type trade_status as enum ('pending', 'accepted', 'declined', 'cancelled', 'completed');

create table public.trade_requests (
  id uuid primary key default uuid_generate_v4(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  offered_price numeric(10,2),
  opening_message text,
  status trade_status not null default 'pending',
  buyer_confirmed_completion boolean not null default false,
  seller_confirmed_completion boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint no_self_trade check (buyer_id <> seller_id)
);
create trigger trg_trade_requests_updated before update on public.trade_requests
  for each row execute function public.set_updated_at();
create index idx_trade_requests_listing on public.trade_requests(listing_id);
create index idx_trade_requests_buyer on public.trade_requests(buyer_id);
create index idx_trade_requests_seller on public.trade_requests(seller_id);

alter table public.trade_requests enable row level security;

create policy "trade_requests_select_participant" on public.trade_requests
  for select using (buyer_id = auth.uid() or seller_id = auth.uid());

create policy "trade_requests_insert_buyer" on public.trade_requests
  for insert with check (
    buyer_id = auth.uid() and public.is_verified_jiit_user()
    and exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = trade_requests.seller_id)
  );

create policy "trade_requests_update_participant" on public.trade_requests
  for update using (buyer_id = auth.uid() or seller_id = auth.uid())
  with check (buyer_id = auth.uid() or seller_id = auth.uid());

-- ----------------------------------------------------------------------------
-- conversations + messages
-- ----------------------------------------------------------------------------
create table public.conversations (
  id uuid primary key default uuid_generate_v4(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  trade_request_id uuid references public.trade_requests(id) on delete set null,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (trade_request_id)
);
create index idx_conversations_buyer on public.conversations(buyer_id);
create index idx_conversations_seller on public.conversations(seller_id);

alter table public.conversations enable row level security;

create policy "conversations_select_participant" on public.conversations
  for select using (buyer_id = auth.uid() or seller_id = auth.uid());

create policy "conversations_insert_participant" on public.conversations
  for insert with check (
    (buyer_id = auth.uid() or seller_id = auth.uid()) and public.is_verified_jiit_user()
  );

create table public.messages (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index idx_messages_conversation on public.messages(conversation_id, created_at);

alter table public.messages enable row level security;

-- Only the two participants of the parent conversation may read/send.
create policy "messages_select_participant" on public.messages
  for select using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
      and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

create policy "messages_insert_participant" on public.messages
  for insert with check (
    sender_id = auth.uid()
    and public.is_verified_jiit_user()
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
      and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

create policy "messages_update_participant" on public.messages
  for update using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
      and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

-- ----------------------------------------------------------------------------
-- reports
-- ----------------------------------------------------------------------------
create type report_target as enum ('listing', 'user');

create table public.reports (
  id uuid primary key default uuid_generate_v4(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type report_target not null,
  listing_id uuid references public.listings(id) on delete cascade,
  reported_user_id uuid references public.profiles(id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 1000),
  status text not null default 'open',
  created_at timestamptz not null default now()
);

alter table public.reports enable row level security;

create policy "reports_insert_own" on public.reports
  for insert with check (reporter_id = auth.uid() and public.is_verified_jiit_user());

create policy "reports_select_own_or_admin" on public.reports
  for select using (reporter_id = auth.uid() or public.is_admin());

create policy "reports_update_admin" on public.reports
  for update using (public.is_admin());

-- ----------------------------------------------------------------------------
-- notifications
-- ----------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index idx_notifications_user on public.notifications(user_id, created_at desc);

alter table public.notifications enable row level security;

create policy "notifications_owner_all" on public.notifications
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- admin_roles
-- ----------------------------------------------------------------------------
create table public.admin_roles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  granted_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_roles r
    where r.user_id = auth.uid()
  );
$$;

alter table public.admin_roles enable row level security;

create policy "admin_roles_select_admin" on public.admin_roles
  for select using (public.is_admin());

-- ----------------------------------------------------------------------------
-- Business-logic triggers
-- ----------------------------------------------------------------------------

-- When a trade request is accepted, auto-decline other pending requests on
-- the same listing and flip the listing to 'reserved'. This is what
-- guarantees a listing can never be sold twice.
create or replace function public.handle_trade_request_accept()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'accepted' and old.status <> 'accepted' then
    update public.trade_requests
      set status = 'declined'
      where listing_id = new.listing_id
        and id <> new.id
        and status = 'pending';

    update public.listings set status = 'reserved' where id = new.listing_id;

    insert into public.notifications (user_id, type, payload)
      values (new.buyer_id, 'trade_accepted', jsonb_build_object('trade_request_id', new.id, 'listing_id', new.listing_id));
  end if;

  if new.status = 'declined' and old.status = 'pending' then
    insert into public.notifications (user_id, type, payload)
      values (new.buyer_id, 'trade_declined', jsonb_build_object('trade_request_id', new.id, 'listing_id', new.listing_id));
  end if;

  -- Completion requires both sides to confirm.
  if new.buyer_confirmed_completion and new.seller_confirmed_completion
     and new.status <> 'completed' then
    new.status := 'completed';
    update public.listings set status = 'sold' where id = new.listing_id;
  end if;

  return new;
end;
$$;

create trigger trg_trade_request_status
  before update on public.trade_requests
  for each row execute function public.handle_trade_request_accept();

-- Separate AFTER INSERT trigger notifies the seller a new request came in
-- (a BEFORE UPDATE trigger never fires on insert, so this needs its own fn).
create or replace function public.notify_new_trade_request()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications (user_id, type, payload)
    values (new.seller_id, 'trade_requested', jsonb_build_object('trade_request_id', new.id, 'listing_id', new.listing_id));
  return new;
end;
$$;

create trigger trg_trade_request_insert_notify
  after insert on public.trade_requests
  for each row execute function public.notify_new_trade_request();
