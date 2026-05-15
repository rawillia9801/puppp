create extension if not exists pgcrypto;

create type user_role as enum ('portal_family','breeder_admin','transport_partner','veterinary_admin');
create type family_status as enum ('prospect','applicant','approved','reserved','active','completed','archived');
create type application_status as enum ('draft','submitted','under_review','references','approved','declined','complete');
create type document_status as enum ('draft','prepared','shared','viewed','ready_to_sign','signed','filed','pending_upload','uploaded','in_review','rejected','archived');
create type payment_status as enum ('pending','due_soon','paid','failed','overdue','waived','cancelled');
create type payment_plan_status as enum ('active','on_track','overdue','completed','cancelled');
create type message_status as enum ('open','closed','archived');
create type notification_status as enum ('unread','read','sent','failed');
create type puppy_stage as enum ('reserved','born','eyes_opened','first_vet_check','first_vaccination','socialization','growing_thriving','go_home_ready','gone_home');
create type pupdate_type as enum ('photo','milestone','health','note','outdoor','nap','playtime');
create type delivery_status as enum ('planned','pending_confirmation','confirmed','completed','changed','cancelled');
create type resource_visibility as enum ('public','family','assigned_family','admin_only');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null default 'portal_family',
  first_name text,
  last_name text,
  email text unique,
  phone text,
  avatar_url text,
  zoho_contact_id text unique,
  status text default 'active',
  last_login_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table portal_families (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  primary_profile_id uuid references profiles(id),
  zoho_account_id text unique,
  family_status family_status default 'prospect',
  preferred_contact_method text,
  household_notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  created_by uuid references profiles(id),
  updated_by uuid references profiles(id)
);

create table family_members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references portal_families(id) on delete cascade,
  profile_id uuid references profiles(id) on delete cascade,
  member_role text,
  is_primary boolean default false,
  invite_status text default 'accepted',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(family_id, profile_id)
);

create table applications (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references portal_families(id) on delete cascade,
  zoho_deal_id text unique,
  submitted_at timestamptz,
  status application_status default 'draft',
  stage text,
  puppy_preference_summary text,
  next_step text,
  breeder_notes_private text,
  family_visible_note text,
  editable_until timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  created_by uuid references profiles(id),
  updated_by uuid references profiles(id)
);

create table application_sections (
  id uuid primary key default gen_random_uuid(),
  application_id uuid references applications(id) on delete cascade,
  section_key text not null,
  title text not null,
  answers jsonb default '{}',
  completion_status text,
  locked_at timestamptz,
  sort_order int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(application_id, section_key)
);

create table application_references (
  id uuid primary key default gen_random_uuid(),
  application_id uuid references applications(id) on delete cascade,
  reference_type text,
  name text,
  email text,
  phone text,
  relationship text,
  organization text,
  status text default 'pending',
  checked_at timestamptz,
  notes_private text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table litters (
  id uuid primary key default gen_random_uuid(),
  litter_name text,
  dam_name text,
  sire_name text,
  birth_date date,
  expected_go_home_start date,
  expected_go_home_end date,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table puppies (
  id uuid primary key default gen_random_uuid(),
  litter_id uuid references litters(id),
  name text not null,
  sex text,
  color text,
  coat_type text,
  birth_date date,
  current_stage puppy_stage,
  health_status text,
  microchip_number text,
  microchip_status text,
  primary_photo_url text,
  status text,
  estimated_adult_size text,
  favorite_activity text,
  feeding_summary text,
  sleep_summary text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table puppy_assignments (
  id uuid primary key default gen_random_uuid(),
  puppy_id uuid references puppies(id) on delete cascade,
  family_id uuid references portal_families(id) on delete cascade,
  reservation_status text,
  assigned_at timestamptz,
  go_home_window_start date,
  go_home_window_end date,
  contract_total numeric(10,2),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(puppy_id, family_id)
);

create table puppy_milestones (
  id uuid primary key default gen_random_uuid(),
  puppy_id uuid references puppies(id) on delete cascade,
  family_id uuid references portal_families(id) on delete cascade,
  milestone_type text,
  title text,
  description text,
  scheduled_for date,
  completed_at timestamptz,
  status text,
  sort_order int,
  visible_to_family boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table documents (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references portal_families(id) on delete cascade,
  puppy_id uuid references puppies(id),
  application_id uuid references applications(id),
  document_type text,
  title text,
  status document_status,
  source_system text,
  zoho_sign_request_id text unique,
  zoho_workdrive_file_id text unique,
  current_version_id uuid,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  created_by uuid references profiles(id),
  updated_by uuid references profiles(id)
);

create table health_records (
  id uuid primary key default gen_random_uuid(),
  puppy_id uuid references puppies(id) on delete cascade,
  record_type text,
  title text,
  record_date date,
  provider text,
  summary text,
  document_id uuid references documents(id),
  status text,
  visible_to_family boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table vaccinations (
  id uuid primary key default gen_random_uuid(),
  puppy_id uuid references puppies(id) on delete cascade,
  vaccine_name text,
  dose_number text,
  administered_on date,
  next_due_on date,
  provider text,
  document_id uuid references documents(id),
  status text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table weight_logs (
  id uuid primary key default gen_random_uuid(),
  puppy_id uuid references puppies(id) on delete cascade,
  measured_on date,
  age_weeks int,
  weight_lbs numeric(6,2),
  notes text,
  recorded_by uuid references profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table temperament_traits (
  id uuid primary key default gen_random_uuid(),
  puppy_id uuid references puppies(id) on delete cascade,
  trait_key text,
  label text,
  score int,
  description text,
  observed_on date,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table pupdates (
  id uuid primary key default gen_random_uuid(),
  puppy_id uuid references puppies(id) on delete cascade,
  family_id uuid references portal_families(id) on delete cascade,
  update_type pupdate_type,
  title text,
  body text,
  breeder_note text,
  stage_label text,
  published_at timestamptz,
  is_published boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  created_by uuid references profiles(id),
  updated_by uuid references profiles(id)
);

create table pupdate_media (
  id uuid primary key default gen_random_uuid(),
  pupdate_id uuid references pupdates(id) on delete cascade,
  storage_path text,
  media_type text,
  caption text,
  sort_order int,
  downloadable boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table pupdate_reactions (
  id uuid primary key default gen_random_uuid(),
  pupdate_id uuid references pupdates(id) on delete cascade,
  profile_id uuid references profiles(id) on delete cascade,
  reaction_type text default 'heart',
  created_at timestamptz default now(),
  unique(pupdate_id, profile_id, reaction_type)
);

create table pupdate_comments (
  id uuid primary key default gen_random_uuid(),
  pupdate_id uuid references pupdates(id) on delete cascade,
  profile_id uuid references profiles(id),
  body text,
  visibility text default 'family_and_admin',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  deleted_at timestamptz
);

create table document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references documents(id) on delete cascade,
  version_number int,
  storage_path text,
  file_name text,
  mime_type text,
  file_size bigint,
  checksum text,
  uploaded_by uuid references profiles(id),
  uploaded_at timestamptz default now(),
  created_at timestamptz default now(),
  unique(document_id, version_number)
);

create table document_signatures (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references documents(id) on delete cascade,
  signer_profile_id uuid references profiles(id),
  signer_name text,
  signer_email text,
  signer_order int,
  status document_status,
  signed_at timestamptz,
  zoho_sign_action_id text unique,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table document_requests (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references portal_families(id) on delete cascade,
  document_id uuid references documents(id) on delete cascade,
  request_type text,
  title text,
  status document_status,
  due_at timestamptz,
  completed_at timestamptz,
  assigned_to_profile_id uuid references profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table application_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid references applications(id) on delete cascade,
  document_id uuid references documents(id),
  request_type text,
  status document_status,
  due_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table document_activity (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references documents(id) on delete cascade,
  actor_profile_id uuid references profiles(id),
  event_type text,
  event_summary text,
  source_system text,
  created_at timestamptz default now()
);

create table payment_plans (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references portal_families(id) on delete cascade,
  puppy_id uuid references puppies(id),
  zoho_customer_id text,
  total_amount numeric(10,2),
  amount_paid numeric(10,2),
  remaining_balance numeric(10,2),
  status payment_plan_status,
  start_date date,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table payment_installments (
  id uuid primary key default gen_random_uuid(),
  payment_plan_id uuid references payment_plans(id) on delete cascade,
  installment_label text,
  due_date date,
  amount numeric(10,2),
  status payment_status,
  zoho_invoice_id text unique,
  paid_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  payment_plan_id uuid references payment_plans(id) on delete cascade,
  installment_id uuid references payment_installments(id),
  amount numeric(10,2),
  currency text default 'USD',
  status payment_status,
  paid_at timestamptz,
  processor text,
  zoho_payment_id text unique,
  external_event_id text unique,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table payment_methods (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references portal_families(id) on delete cascade,
  processor_customer_id text,
  brand text,
  last4 text,
  exp_month int,
  exp_year int,
  is_default boolean default false,
  status text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table receipts (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid references payments(id) on delete cascade,
  document_id uuid references documents(id),
  receipt_number text,
  issued_at timestamptz,
  zoho_receipt_id text unique,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table invoices (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references portal_families(id) on delete cascade,
  payment_plan_id uuid references payment_plans(id),
  zoho_invoice_id text unique,
  invoice_number text,
  amount numeric(10,2),
  balance_due numeric(10,2),
  status text,
  due_date date,
  issued_at date,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table conversations (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references portal_families(id) on delete cascade,
  subject text,
  status message_status default 'open',
  topic text,
  related_puppy_id uuid references puppies(id),
  related_document_id uuid references documents(id),
  zoho_ticket_id text,
  last_message_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table conversation_participants (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references conversations(id) on delete cascade,
  profile_id uuid references profiles(id) on delete cascade,
  participant_role text,
  last_read_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(conversation_id, profile_id)
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references conversations(id) on delete cascade,
  sender_profile_id uuid references profiles(id),
  body text,
  message_type text default 'text',
  sent_at timestamptz default now(),
  edited_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table message_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid references messages(id) on delete cascade,
  document_id uuid references documents(id),
  storage_path text,
  file_name text,
  mime_type text,
  file_size bigint,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table message_reads (
  id uuid primary key default gen_random_uuid(),
  message_id uuid references messages(id) on delete cascade,
  profile_id uuid references profiles(id) on delete cascade,
  read_at timestamptz,
  created_at timestamptz default now(),
  unique(message_id, profile_id)
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references portal_families(id) on delete cascade,
  profile_id uuid references profiles(id) on delete cascade,
  channel text,
  notification_type text,
  title text,
  body text,
  action_url text,
  status notification_status,
  read_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table notification_preferences (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references profiles(id) on delete cascade,
  email_updates boolean default true,
  text_alerts boolean default true,
  breeder_messages boolean default true,
  payment_reminders boolean default true,
  document_notifications boolean default true,
  transportation_updates boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(profile_id)
);

create table family_household_details (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references portal_families(id) on delete cascade,
  household_size int,
  children_in_home text,
  other_pets text,
  fenced_yard text,
  own_or_rent text,
  work_schedule text,
  experience_with_chihuahuas text,
  adoption_preferences text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(family_id)
);

create table profile_photos (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references profiles(id) on delete cascade,
  storage_path text,
  file_name text,
  mime_type text,
  file_size bigint,
  is_current boolean default false,
  created_at timestamptz default now()
);

create table transportation_profiles (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references portal_families(id) on delete cascade,
  puppy_id uuid references puppies(id),
  delivery_option text,
  address text,
  city text,
  state text,
  postal_code text,
  contact_phone text,
  status delivery_status,
  notes text,
  locked_after timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table delivery_windows (
  id uuid primary key default gen_random_uuid(),
  transportation_profile_id uuid references transportation_profiles(id) on delete cascade,
  window_start timestamptz,
  window_end timestamptz,
  status delivery_status,
  confirmed_at timestamptz,
  partner_name text,
  route_notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table transportation_contacts (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references portal_families(id) on delete cascade,
  name text,
  company text,
  role text,
  phone text,
  email text,
  visible_to_family boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table go_home_checklist_items (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references portal_families(id) on delete cascade,
  puppy_id uuid references puppies(id),
  title text,
  description text,
  category text,
  status text,
  required boolean default false,
  completed_at timestamptz,
  sort_order int,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table resource_categories (
  id uuid primary key default gen_random_uuid(),
  name text,
  slug text unique,
  sort_order int,
  icon_key text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table resources (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references resource_categories(id),
  title text,
  slug text unique,
  summary text,
  body text,
  stage puppy_stage,
  is_featured boolean default false,
  visibility resource_visibility,
  reading_minutes int,
  published_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table resource_files (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid references resources(id) on delete cascade,
  storage_path text,
  file_name text,
  mime_type text,
  downloadable boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table resource_tags (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid references resources(id) on delete cascade,
  tag text,
  created_at timestamptz default now()
);

create table user_resource_progress (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references profiles(id) on delete cascade,
  resource_id uuid references resources(id) on delete cascade,
  status text,
  completed_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(profile_id, resource_id)
);

create table contact_cards (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references portal_families(id) on delete cascade,
  contact_type text,
  name text,
  role text,
  email text,
  phone text,
  visible_to_family boolean default true,
  sort_order int,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_profile_id uuid references profiles(id),
  family_id uuid references portal_families(id),
  entity_table text,
  entity_id uuid,
  action text,
  old_data jsonb,
  new_data jsonb,
  source_ip inet,
  user_agent text,
  created_at timestamptz default now()
);

create table integration_events (
  id uuid primary key default gen_random_uuid(),
  source_system text,
  external_event_id text unique,
  event_type text,
  payload jsonb,
  status text,
  processed_at timestamptz,
  error_message text,
  created_at timestamptz default now()
);

create table zoho_sync_jobs (
  id uuid primary key default gen_random_uuid(),
  job_type text,
  source_system text,
  target_system text,
  entity_table text,
  entity_id uuid,
  status text,
  attempts int default 0,
  next_retry_at timestamptz,
  last_error text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table support_tickets (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references portal_families(id) on delete cascade,
  conversation_id uuid references conversations(id) on delete cascade,
  zoho_ticket_id text unique,
  subject text,
  status text,
  priority text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index on family_members(profile_id);
create index on puppy_assignments(family_id);
create index on puppy_assignments(puppy_id);
create index on documents(family_id);
create index on pupdates(family_id, published_at desc);
create index on notifications(profile_id, status);
create index on messages(conversation_id, sent_at);
create index on integration_events(source_system, external_event_id);
create index on zoho_sync_jobs(status, next_retry_at);

create or replace function is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from profiles
    where id = auth.uid()
    and role in ('breeder_admin','veterinary_admin')
  );
$$;

create or replace function is_family_member(target_family_id uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from family_members
    where family_id = target_family_id
    and profile_id = auth.uid()
  );
$$;

create or replace function can_view_puppy(target_puppy_id uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select is_admin() or exists (
    select 1 from puppy_assignments pa
    join family_members fm on fm.family_id = pa.family_id
    where pa.puppy_id = target_puppy_id
    and fm.profile_id = auth.uid()
  );
$$;

create or replace function is_conversation_participant(target_conversation_id uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from conversation_participants
    where conversation_id = target_conversation_id
    and profile_id = auth.uid()
  );
$$;

create or replace function touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare r record;
begin
  for r in select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('alter table %I enable row level security', r.tablename);
  end loop;
end $$;

create policy "profiles self read" on profiles for select using (id = auth.uid() or is_admin());
create policy "profiles self update" on profiles for update using (id = auth.uid() or is_admin()) with check (id = auth.uid() or is_admin());
create policy "admins manage profiles" on profiles for all using (is_admin()) with check (is_admin());

create policy "family members read family" on portal_families for select using (is_family_member(id) or is_admin());
create policy "admins manage families" on portal_families for all using (is_admin()) with check (is_admin());
create policy "members read memberships" on family_members for select using (is_family_member(family_id) or is_admin());
create policy "admins manage memberships" on family_members for all using (is_admin()) with check (is_admin());

create policy "applications family scope" on applications for select using (is_family_member(family_id) or is_admin());
create policy "applications limited family update" on applications for update using (is_family_member(family_id) and status in ('draft','submitted','under_review') or is_admin()) with check (is_family_member(family_id) or is_admin());

create policy "puppies assigned read" on puppies for select using (can_view_puppy(id) or is_admin());
create policy "admins manage puppies" on puppies for all using (is_admin()) with check (is_admin());
create policy "litter admin" on litters for all using (is_admin()) with check (is_admin());

create policy "documents family read" on documents for select using (is_family_member(family_id) or is_admin());
create policy "documents admin manage" on documents for all using (is_admin()) with check (is_admin());

create policy "conversations participants read" on conversations for select using (is_family_member(family_id) or is_admin());
create policy "messages participant read" on messages for select using (is_conversation_participant(conversation_id) or is_admin());
create policy "messages participant insert" on messages for insert with check (is_conversation_participant(conversation_id) or is_admin());

create policy "audit admin only" on audit_log for all using (is_admin()) with check (is_admin());
create policy "integration admin only" on integration_events for all using (is_admin()) with check (is_admin());
create policy "zoho sync admin only" on zoho_sync_jobs for all using (is_admin()) with check (is_admin());

do $$
declare t text;
begin
  foreach t in array array[
    'application_sections','application_references','application_documents','puppy_assignments','puppy_milestones',
    'health_records','vaccinations','weight_logs','temperament_traits','pupdates','pupdate_media','pupdate_reactions',
    'pupdate_comments','document_versions','document_signatures','document_requests','document_activity',
    'payment_plans','payment_installments','payments','payment_methods','receipts','invoices','conversation_participants',
    'message_attachments','message_reads','notifications','notification_preferences','family_household_details',
    'profile_photos','transportation_profiles','delivery_windows','transportation_contacts','go_home_checklist_items',
    'resource_categories','resources','resource_files','resource_tags','user_resource_progress','contact_cards','support_tickets'
  ] loop
    execute format('create policy %I on %I for all using (is_admin()) with check (is_admin())', t || '_admin_manage', t);
  end loop;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('profile-photos','profile-photos',false,5242880,array['image/png','image/jpeg','image/webp']),
  ('puppy-media','puppy-media',false,52428800,array['image/png','image/jpeg','image/webp','video/mp4']),
  ('documents','documents',false,10485760,array['application/pdf','image/png','image/jpeg']),
  ('message-attachments','message-attachments',false,10485760,array['application/pdf','image/png','image/jpeg']),
  ('resource-files','resource-files',false,10485760,array['application/pdf','image/png','image/jpeg'])
on conflict (id) do nothing;
