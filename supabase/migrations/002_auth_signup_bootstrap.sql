create or replace function public.handle_new_portal_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  family_id uuid;
  first_name text;
  last_name text;
  phone text;
  display_name text;
begin
  first_name := coalesce(new.raw_user_meta_data ->> 'first_name', split_part(new.email, '@', 1), 'Portal');
  last_name := coalesce(new.raw_user_meta_data ->> 'last_name', 'Family');
  phone := new.raw_user_meta_data ->> 'phone';
  display_name := trim(first_name || ' ' || last_name);

  insert into public.profiles (id, role, first_name, last_name, email, phone, avatar_url, status)
  values (new.id, 'portal_family', first_name, last_name, new.email, phone, 'profile-photos/default-family.jpg', 'active')
  on conflict (id) do update
    set first_name = excluded.first_name,
        last_name = excluded.last_name,
        email = excluded.email,
        phone = excluded.phone,
        updated_at = now();

  insert into public.portal_families (display_name, primary_profile_id, family_status, preferred_contact_method)
  values (display_name || ' Family', new.id, 'applicant', 'Email')
  returning id into family_id;

  insert into public.family_members (family_id, profile_id, member_role, is_primary)
  values (family_id, new.id, 'Portal Family', true)
  on conflict (family_id, profile_id) do nothing;

  insert into public.family_household_details (
    family_id,
    household_size,
    children_in_home,
    other_pets,
    fenced_yard,
    adoption_preferences
  )
  values (
    family_id,
    1,
    'Not specified',
    'Not specified',
    'Not specified',
    'Small Breed • Family Companion'
  )
  on conflict (family_id) do nothing;

  insert into public.notification_preferences (profile_id)
  values (new.id)
  on conflict (profile_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_portal_user();
