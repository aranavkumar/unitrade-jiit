-- ============================================================================
-- Demo seed data for local development.
-- Run with: supabase db reset   (applies migrations, then this file)
-- Creates a few fake JIIT auth users + profiles + listings so the
-- marketplace isn't empty on first run. Safe to delete before going live —
-- see README "Removing seed data".
-- ============================================================================

-- Seed auth.users directly (only works against a local Supabase instance;
-- Supabase's own auth schema is not writable like this on hosted projects
-- without the service role, which the CLI's db reset runs as).
insert into auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_user_meta_data, created_at, updated_at, aud, role)
values
  ('11111111-1111-1111-1111-111111111111','00000000-0000-0000-0000-000000000000','21103001@mail.jiit.ac.in', crypt('password123', gen_salt('bf')), now(), '{"email_verified": true}', now(), now(), 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222','00000000-0000-0000-0000-000000000000','21103045@mail.jiit.ac.in', crypt('password123', gen_salt('bf')), now(), '{"email_verified": true}', now(), now(), 'authenticated', 'authenticated'),
  ('33333333-3333-3333-3333-333333333333','00000000-0000-0000-0000-000000000000','21104012@mail.jiit.ac.in', crypt('password123', gen_salt('bf')), now(), '{"email_verified": true}', now(), now(), 'authenticated', 'authenticated')
on conflict (id) do nothing;

insert into public.profiles (id, email, full_name, enrollment_number, phone_number, display_name, onboarding_complete)
values
  ('11111111-1111-1111-1111-111111111111','21103001@mail.jiit.ac.in','Aarav Sharma','21103001','9810000001','Aarav S.', true),
  ('22222222-2222-2222-2222-222222222222','21103045@mail.jiit.ac.in','Diya Mehta','21103045','9810000002','Diya M.', true),
  ('33333333-3333-3333-3333-333333333333','21104012@mail.jiit.ac.in','Kabir Singh','21104012','9810000003','Kabir S.', true)
on conflict (id) do nothing;

insert into public.listings (id, seller_id, title, description, category, price, price_type, condition_rating, is_functional, has_visible_defects, accessories_included, immediately_usable, status)
values
  ('a1111111-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','Data Structures & Algorithms (Narasimha Karumanchi)','Used for one semester, all pages intact, minor highlighting in chapters 3-5. Great for DSA course.','books', 320, 'negotiable', 4, true, false, true, true, 'available'),
  ('a1111111-0000-0000-0000-000000000002','11111111-1111-1111-1111-111111111111','Casio FX-991ES Plus Scientific Calculator','Barely used, works perfectly, comes with original cover.','stationery', 550, 'fixed', 5, true, false, true, true, 'available'),
  ('a1111111-0000-0000-0000-000000000003','22222222-2222-2222-2222-222222222222','Study Table Desk Lamp (LED, adjustable)','Warm and cool white modes, USB powered. Great for hostel desk.','hostel_essentials', 450, 'negotiable', 4, true, false, true, true, 'available'),
  ('a1111111-0000-0000-0000-000000000004','22222222-2222-2222-2222-222222222222','Engineering Physics Lab Coat (Size M)','Worn for one lab cycle, washed and clean.','hostel_essentials', 150, 'fixed', 4, true, false, true, true, 'available'),
  ('a1111111-0000-0000-0000-000000000005','33333333-3333-3333-3333-333333333333','Extension Board (6 socket, 4m wire)','Works fine, slightly worn casing, surge protector included.','hostel_essentials', 250, 'negotiable', 3, true, true, true, true, 'available'),
  ('a1111111-0000-0000-0000-000000000006','33333333-3333-3333-3333-333333333333','Introduction to Algorithms (CLRS) 3rd Edition','Heavy-use textbook, some notes in margins, cover slightly worn.','books', 700, 'negotiable', 3, true, true, true, true, 'available'),
  ('a1111111-0000-0000-0000-000000000007','11111111-1111-1111-1111-111111111111','Steel Bucket + Mug Set (Hostel Essential)','Barely used, moving out, no dents.','hostel_essentials', 120, 'fixed', 5, true, false, true, true, 'available'),
  ('a1111111-0000-0000-0000-000000000008','22222222-2222-2222-2222-222222222222','A4 Ruled Notebooks (Pack of 6, unused)','Sealed pack, bought extra by mistake.','stationery', 180, 'fixed', 5, true, false, true, true, 'available'),
  ('a1111111-0000-0000-0000-000000000009','33333333-3333-3333-3333-333333333333','Cycle Rear Carrier + Basket','Fits most hostel cycles, easy to install, minor rust spots.','hostel_essentials', 200, 'negotiable', 3, true, true, true, true, 'available'),
  ('a1111111-0000-0000-0000-000000000010','11111111-1111-1111-1111-111111111111','Clothes Hangers (Set of 10)','Plastic hangers, good condition.','hostel_essentials', 90, 'fixed', 4, true, false, true, true, 'available')
on conflict (id) do nothing;
