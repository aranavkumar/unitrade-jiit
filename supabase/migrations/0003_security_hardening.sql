-- Apply after 0001/0002 to secure existing deployments too.

create or replace function public.is_verified_jiit_user()
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null
    and lower(coalesce(auth.email(), '')) ~ '^[a-z0-9._%+-]+@mail\.jiit\.ac\.in$'
    and exists (select 1 from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null);
$$;

create or replace view public.public_profiles as
  select id, display_name, full_name, avatar_url, created_at
  from public.profiles where public.is_verified_jiit_user();

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_verified_self" on public.profiles for update
  using (auth.uid() = id and public.is_verified_jiit_user())
  with check (auth.uid() = id and public.is_verified_jiit_user() and lower(email) = lower(auth.email()));

drop policy if exists "listings_update_own" on public.listings;
create policy "listings_update_owner_or_admin" on public.listings for update
  using ((seller_id = auth.uid() and public.is_verified_jiit_user()) or public.is_admin())
  with check ((seller_id = auth.uid() and public.is_verified_jiit_user()) or public.is_admin());

drop policy if exists "trade_requests_insert_buyer" on public.trade_requests;
create policy "trade_requests_insert_buyer" on public.trade_requests for insert with check (
  buyer_id = auth.uid() and public.is_verified_jiit_user() and status = 'pending'
  and not buyer_confirmed_completion and not seller_confirmed_completion
  and (offered_price is null or offered_price >= 0)
  and exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = trade_requests.seller_id and l.status = 'available')
);

drop policy if exists "conversations_insert_participant" on public.conversations;
create policy "conversations_insert_for_own_trade_request" on public.conversations for insert with check (
  buyer_id = auth.uid() and public.is_verified_jiit_user() and trade_request_id is not null
  and exists (select 1 from public.trade_requests t where t.id = trade_request_id and t.listing_id = conversations.listing_id and t.buyer_id = conversations.buyer_id and t.seller_id = conversations.seller_id)
);

create or replace function public.validate_trade_request_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.listing_id is distinct from old.listing_id or new.buyer_id is distinct from old.buyer_id
     or new.seller_id is distinct from old.seller_id or new.offered_price is distinct from old.offered_price
     or new.opening_message is distinct from old.opening_message then
    raise exception 'Trade request details cannot be changed';
  end if;
  if new.status is distinct from old.status then
    if old.status <> 'pending' then raise exception 'This trade request is no longer pending'; end if;
    if new.status = 'cancelled' and auth.uid() = old.buyer_id then return new; end if;
    if new.status in ('accepted', 'declined') and auth.uid() = old.seller_id then return new; end if;
    raise exception 'You cannot make this trade status change';
  end if;
  if old.status <> 'accepted' then raise exception 'Completion requires an accepted trade'; end if;
  if auth.uid() = old.buyer_id and new.buyer_confirmed_completion and not old.buyer_confirmed_completion
     and new.seller_confirmed_completion = old.seller_confirmed_completion then return new; end if;
  if auth.uid() = old.seller_id and new.seller_confirmed_completion and not old.seller_confirmed_completion
     and new.buyer_confirmed_completion = old.buyer_confirmed_completion then return new; end if;
  raise exception 'You may only confirm your own side of this trade';
end;
$$;

drop trigger if exists trg_a_validate_trade_request_update on public.trade_requests;
create trigger trg_a_validate_trade_request_update before update on public.trade_requests
  for each row execute function public.validate_trade_request_update();

create unique index if not exists unique_open_trade_request_per_buyer
  on public.trade_requests (listing_id, buyer_id) where status in ('pending', 'accepted');

update storage.buckets set public = false where id = 'listing-images';
drop policy if exists "listing_images_public_read" on storage.objects;
drop policy if exists "listing_images_verified_read" on storage.objects;
create policy "listing_images_verified_read" on storage.objects for select
  using (bucket_id = 'listing-images' and public.is_verified_jiit_user());
