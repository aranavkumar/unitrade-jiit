-- ============================================================================
-- Storage bucket for listing images + notification trigger for new messages
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('listing-images', 'listing-images', false)
on conflict (id) do nothing;

-- Anyone verified may view listing images (bucket is public-read for simplicity
-- since listing photos aren't sensitive; write access is still locked down).
create policy "listing_images_verified_read"
  on storage.objects for select
  using (bucket_id = 'listing-images' and public.is_verified_jiit_user());

-- Only the authenticated seller can upload into their own folder, i.e.
-- listing-images/{auth.uid()}/... — enforced by matching the path prefix.
create policy "listing_images_owner_insert"
  on storage.objects for insert
  with check (
    bucket_id = 'listing-images'
    and public.is_verified_jiit_user()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "listing_images_owner_delete"
  on storage.objects for delete
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Notify the other participant whenever a message is sent.
create or replace function public.notify_new_message()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  recipient uuid;
begin
  select case when c.buyer_id = new.sender_id then c.seller_id else c.buyer_id end
    into recipient
    from public.conversations c where c.id = new.conversation_id;

  insert into public.notifications (user_id, type, payload)
    values (recipient, 'new_message', jsonb_build_object('conversation_id', new.conversation_id));
  return new;
end;
$$;

create trigger trg_message_notify
  after insert on public.messages
  for each row execute function public.notify_new_message();
