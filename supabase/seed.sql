-- Seed data for the Sarah Johnson / Luna Belle demonstration portal.
-- In hosted Supabase, create the auth user first, then run this seed with matching user id.

insert into auth.users (id, email, encrypted_password, email_confirmed_at, created_at, updated_at)
values ('11111111-1111-1111-1111-111111111111','sarah.johnson@email.com', crypt('PuppyPortal2025!', gen_salt('bf')), now(), now(), now())
on conflict (id) do nothing;

insert into profiles (id, role, first_name, last_name, email, phone, avatar_url, zoho_contact_id, status)
values ('11111111-1111-1111-1111-111111111111','portal_family','Sarah','Johnson','sarah.johnson@email.com','(540) 555-1234','profile-photos/sarah-johnson.jpg','zoho-contact-sarah-johnson','active')
on conflict (id) do update set first_name = excluded.first_name, updated_at = now();

insert into portal_families (id, display_name, primary_profile_id, zoho_account_id, family_status, preferred_contact_method)
values ('22222222-2222-2222-2222-222222222222','Sarah Johnson Family','11111111-1111-1111-1111-111111111111','zoho-account-johnson','active','Email')
on conflict (id) do nothing;

insert into family_members (family_id, profile_id, member_role, is_primary)
values ('22222222-2222-2222-2222-222222222222','11111111-1111-1111-1111-111111111111','Portal Family',true)
on conflict (family_id, profile_id) do nothing;

insert into family_household_details (family_id, household_size, children_in_home, other_pets, fenced_yard, own_or_rent, work_schedule, experience_with_chihuahuas, adoption_preferences)
values ('22222222-2222-2222-2222-222222222222',3,'Yes (2)','One Dog (Golden Retriever)','Yes','Own','Hybrid','First-time owner','Small Breed • Family Companion')
on conflict (family_id) do update set updated_at = now();

insert into litters (id, litter_name, dam_name, sire_name, birth_date, expected_go_home_start, expected_go_home_end)
values ('33333333-3333-3333-3333-333333333333','Spring Tiny Hearts','Daisy Pearl','Teddy Bear','2025-04-10','2025-06-12','2025-06-18')
on conflict (id) do nothing;

insert into puppies (id, litter_id, name, sex, color, coat_type, birth_date, current_stage, health_status, microchip_status, primary_photo_url, status, estimated_adult_size, favorite_activity, feeding_summary, sleep_summary)
values ('44444444-4444-4444-4444-444444444444','33333333-3333-3333-3333-333333333333','Luna Belle','Female','Fawn & White','Long Coat','2025-04-10','growing_thriving','Excellent','Registered','puppy-media/luna-belle/profile.jpg','reserved','Toy (4-6 lbs)','Tug & Cuddle Time','3 Small Meals Daily','18 - 20 hrs / day')
on conflict (id) do nothing;

insert into puppy_assignments (puppy_id, family_id, reservation_status, assigned_at, go_home_window_start, go_home_window_end, contract_total)
values ('44444444-4444-4444-4444-444444444444','22222222-2222-2222-2222-222222222222','reserved','2025-03-22','2025-06-12','2025-06-18',1800.00)
on conflict (puppy_id, family_id) do nothing;

insert into applications (id, family_id, zoho_deal_id, submitted_at, status, stage, puppy_preference_summary, next_step, family_visible_note)
values ('55555555-5555-5555-5555-555555555555','22222222-2222-2222-2222-222222222222','zoho-deal-luna-belle','2025-05-16 10:00:00-04','under_review','References','Long Coat • Female • Chocolates & Creams','References Check','Thank you! We are carefully reviewing your application and appreciate the thought and care you put into it.')
on conflict (id) do nothing;

insert into application_sections (application_id, section_key, title, answers, completion_status, sort_order)
values
('55555555-5555-5555-5555-555555555555','applicant','Applicant Details','{"full_name":"Sarah Johnson","email":"sarah.johnson@email.com","phone":"(540) 555-1212"}','complete',1),
('55555555-5555-5555-5555-555555555555','lifestyle','Lifestyle & Home','{"own_or_rent":"Own","fenced_yard":"Yes","children":"Yes (1)","pets":"1 Small Dog"}','complete',2),
('55555555-5555-5555-5555-555555555555','preferences','Puppy Preferences','{"gender":"Female","coat":"Long Coat","color":"Chocolates & Creams"}','complete',3)
on conflict (application_id, section_key) do nothing;

insert into application_references (application_id, reference_type, name, organization, status)
values
('55555555-5555-5555-5555-555555555555','personal','Emily Davis',null,'submitted'),
('55555555-5555-5555-5555-555555555555','veterinarian','Blue Ridge Vet Clinic','Blue Ridge Vet Clinic','submitted'),
('55555555-5555-5555-5555-555555555555','employer','Roanoke Health System','Roanoke Health System','pending');

insert into puppy_milestones (puppy_id, family_id, milestone_type, title, scheduled_for, completed_at, status, sort_order)
values
('44444444-4444-4444-4444-444444444444','22222222-2222-2222-2222-222222222222','reservation','Reservation Confirmed','2025-03-22','2025-03-22 09:00:00-04','complete',1),
('44444444-4444-4444-4444-444444444444','22222222-2222-2222-2222-222222222222','birth','Born','2025-04-10','2025-04-10 09:00:00-04','complete',2),
('44444444-4444-4444-4444-444444444444','22222222-2222-2222-2222-222222222222','vet','First Vet Check','2025-05-22','2025-05-22 10:00:00-04','complete',3),
('44444444-4444-4444-4444-444444444444','22222222-2222-2222-2222-222222222222','go_home','Go Home Day','2025-06-12',null,'upcoming',4);

insert into health_records (puppy_id, record_type, title, record_date, provider, summary, status)
values ('44444444-4444-4444-4444-444444444444','wellness','First Vet Visit','2025-05-22','Abingdon Animal Clinic','Healthy, bright, and thriving.','completed');

insert into vaccinations (puppy_id, vaccine_name, dose_number, administered_on, next_due_on, provider, status)
values ('44444444-4444-4444-4444-444444444444','DHPP Vaccination','1','2025-05-24','2025-06-14','Abingdon Animal Clinic','completed');

insert into weight_logs (puppy_id, measured_on, age_weeks, weight_lbs, notes)
values
('44444444-4444-4444-4444-444444444444','2025-05-24',12,2.20,'Excellent gain'),
('44444444-4444-4444-4444-444444444444','2025-05-17',11,2.00,'On track'),
('44444444-4444-4444-4444-444444444444','2025-05-10',10,1.70,'Healthy'),
('44444444-4444-4444-4444-444444444444','2025-05-03',9,1.40,'Healthy');

insert into temperament_traits (puppy_id, trait_key, label, score, description, observed_on)
values
('44444444-4444-4444-4444-444444444444','confidence','Confidence',5,'Bold & self-assured','2025-05-24'),
('44444444-4444-4444-4444-444444444444','affection','Affection',5,'Loves cuddles & attention','2025-05-24'),
('44444444-4444-4444-4444-444444444444','curiosity','Curiosity',5,'Explores with bright eyes','2025-05-24');

insert into pupdates (id, puppy_id, family_id, update_type, title, body, breeder_note, stage_label, published_at, is_published)
values
('66666666-6666-6666-6666-666666666661','44444444-4444-4444-4444-444444444444','22222222-2222-2222-2222-222222222222','playtime','Playtime Fun!','Luna Belle loves her morning zoomies.','We are working on name recall and gentle play.','Growing & Thriving','2025-05-24 09:15:00-04',true),
('66666666-6666-6666-6666-666666666662','44444444-4444-4444-4444-444444444444','22222222-2222-2222-2222-222222222222','nap','Sweet Dreams','After playtime, it is nap time.','Naps support healthy brain development.','Growing & Thriving','2025-05-23 14:40:00-04',true),
('66666666-6666-6666-6666-666666666663','44444444-4444-4444-4444-444444444444','22222222-2222-2222-2222-222222222222','health','Vet Check & Weight Update','Great vet check today.','Wonderful exam and perfect weight gain.','Growing & Thriving','2025-05-20 10:30:00-04',true);

insert into pupdate_media (pupdate_id, storage_path, media_type, caption, sort_order)
select id, 'puppy-media/luna-belle/' || lower(replace(title,' ','-')) || '.jpg', 'image/jpeg', title, 1 from pupdates where family_id = '22222222-2222-2222-2222-222222222222';

insert into documents (id, family_id, puppy_id, application_id, document_type, title, status, source_system, zoho_sign_request_id, zoho_workdrive_file_id)
values
('77777777-7777-7777-7777-777777777771','22222222-2222-2222-2222-222222222222','44444444-4444-4444-4444-444444444444','55555555-5555-5555-5555-555555555555','agreement','Puppy Sales Agreement','signed','zoho_sign','sign-sales-agreement','workdrive-sales-agreement'),
('77777777-7777-7777-7777-777777777772','22222222-2222-2222-2222-222222222222','44444444-4444-4444-4444-444444444444','55555555-5555-5555-5555-555555555555','guarantee','Health Guarantee','signed','zoho_sign','sign-health-guarantee','workdrive-health-guarantee'),
('77777777-7777-7777-7777-777777777773','22222222-2222-2222-2222-222222222222','44444444-4444-4444-4444-444444444444',null,'bill_of_sale','Bill of Sale','ready_to_sign','zoho_sign','sign-bill-of-sale','workdrive-bill-of-sale');

insert into document_versions (document_id, version_number, storage_path, file_name, mime_type, file_size, checksum)
select id, 1, 'documents/' || id || '.pdf', title || '.pdf', 'application/pdf', 240000, encode(digest(id::text, 'sha256'), 'hex') from documents;

insert into document_signatures (document_id, signer_profile_id, signer_name, signer_email, signer_order, status, signed_at)
select id, '11111111-1111-1111-1111-111111111111','Sarah Johnson','sarah.johnson@email.com',1,status, case when status = 'signed' then '2025-04-28 10:00:00-04'::timestamptz else null end from documents;

insert into document_requests (family_id, document_id, request_type, title, status, due_at)
select family_id, id, case when status = 'ready_to_sign' then 'signature' else 'review' end, title, status, '2025-06-01 12:00:00-04' from documents;

insert into payment_plans (id, family_id, puppy_id, zoho_customer_id, total_amount, amount_paid, remaining_balance, status, start_date)
values ('88888888-8888-8888-8888-888888888888','22222222-2222-2222-2222-222222222222','44444444-4444-4444-4444-444444444444','zoho-customer-sarah',1800,1200,600,'on_track','2025-04-28');

insert into payment_installments (id, payment_plan_id, installment_label, due_date, amount, status, zoho_invoice_id, paid_at)
values
('99999999-9999-9999-9999-999999999991','88888888-8888-8888-8888-888888888888','Deposit / Initial Payment','2025-04-28',600,'paid','zoho-invoice-deposit','2025-04-28 09:18:00-04'),
('99999999-9999-9999-9999-999999999992','88888888-8888-8888-8888-888888888888','Installment 1','2025-05-15',600,'paid','zoho-invoice-installment-1','2025-05-15 10:32:00-04'),
('99999999-9999-9999-9999-999999999993','88888888-8888-8888-8888-888888888888','Installment 2','2025-06-01',600,'due_soon','zoho-invoice-installment-2',null);

insert into payments (payment_plan_id, installment_id, amount, status, paid_at, processor, zoho_payment_id, external_event_id)
select payment_plan_id, id, amount, 'paid', paid_at, 'stripe', 'zoho-payment-' || installment_label, 'evt-' || id from payment_installments where status = 'paid';

insert into payment_methods (family_id, processor_customer_id, brand, last4, exp_month, exp_year, is_default, status)
values ('22222222-2222-2222-2222-222222222222','cus_sarah_demo','Visa','4242',6,2028,true,'active');

insert into conversations (id, family_id, subject, status, topic, related_puppy_id, last_message_at)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','22222222-2222-2222-2222-222222222222','Luna Belle''s Health Certificate','open','Health Records','44444444-4444-4444-4444-444444444444','2025-05-28 09:35:00-04');

insert into conversation_participants (conversation_id, profile_id, participant_role)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','11111111-1111-1111-1111-111111111111','puppy_parent')
on conflict (conversation_id, profile_id) do nothing;

insert into messages (conversation_id, sender_profile_id, body, sent_at)
values
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','11111111-1111-1111-1111-111111111111','Wonderful news! Thank you so much. Everything looks perfect.','2025-05-28 09:32:00-04');

insert into notifications (family_id, profile_id, channel, notification_type, title, body, action_url, status)
values
('22222222-2222-2222-2222-222222222222','11111111-1111-1111-1111-111111111111','in_app','pupdate','New pupdate from Luna Belle','Playtime in the sun is ready to view.','/portal/pupdates','unread'),
('22222222-2222-2222-2222-222222222222','11111111-1111-1111-1111-111111111111','in_app','message','New message','Health certificate details are ready.','/portal/messages','unread');

insert into notification_preferences (profile_id) values ('11111111-1111-1111-1111-111111111111')
on conflict (profile_id) do nothing;

insert into transportation_profiles (id, family_id, puppy_id, delivery_option, address, city, state, postal_code, contact_phone, status, notes)
values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','22222222-2222-2222-2222-222222222222','44444444-4444-4444-4444-444444444444','Personal Delivery','123 Puppy Lane','Abingdon','VA','24210','(540) 555-1234','confirmed','Delivery timing will be confirmed closer to go-home week.');

insert into delivery_windows (transportation_profile_id, window_start, window_end, status, confirmed_at, partner_name, route_notes)
values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','2025-06-12 09:00:00-04','2025-06-18 17:00:00-04','confirmed','2025-05-12 14:30:00-04','Happy Tails Transport','Southwest Virginia area midpoint meeting.');

insert into transportation_contacts (family_id, name, company, role, phone, email)
values ('22222222-2222-2222-2222-222222222222','Happy Tails Transport','Happy Tails Transport','Transportation Partner','(865) 555-8877','hello@happytailstransport.com');

insert into resource_categories (id, name, slug, sort_order, icon_key)
values
('cccccccc-cccc-cccc-cccc-ccccccccccc1','Getting Started','getting-started',1,'book'),
('cccccccc-cccc-cccc-cccc-ccccccccccc2','Feeding','feeding',2,'bowl'),
('cccccccc-cccc-cccc-cccc-ccccccccccc3','Health','health',3,'shield'),
('cccccccc-cccc-cccc-cccc-ccccccccccc4','Training','training',4,'home');

insert into resources (category_id, title, slug, summary, body, stage, is_featured, visibility, reading_minutes, published_at)
values
('cccccccc-cccc-cccc-cccc-ccccccccccc1','Puppy Care Guide','puppy-care-guide','Everything you need to know before Luna Belle comes home.','Care guide body placeholder.','growing_thriving',true,'assigned_family',8,now()),
('cccccccc-cccc-cccc-cccc-ccccccccccc2','Feeding Schedule','feeding-schedule','Meal timing, food transition, and appetite expectations.','Feeding guide body placeholder.','growing_thriving',true,'assigned_family',4,now()),
('cccccccc-cccc-cccc-cccc-ccccccccccc4','Crate & Sleep Tips','crate-sleep-tips','Comfortable sleep routines for tiny companions.','Training guide body placeholder.','growing_thriving',false,'family',5,now());

insert into contact_cards (family_id, contact_type, name, role, email, phone, sort_order)
values
('22222222-2222-2222-2222-222222222222','breeder','Southwest Virginia Chihuahua','Breeder','info@swvchihuahua.com','(276) 555-0198',1),
('22222222-2222-2222-2222-222222222222','transport','Happy Tails Transport','Transportation Partner','hello@happytailstransport.com','(865) 555-8877',2),
('22222222-2222-2222-2222-222222222222','vet','Abingdon Animal Clinic','Veterinary Records','records@abingdonvet.com','(276) 628-1234',3);

insert into go_home_checklist_items (family_id, puppy_id, title, category, status, required, sort_order)
values
('22222222-2222-2222-2222-222222222222','44444444-4444-4444-4444-444444444444','Health & Vet Requirements','medical','completed',true,1),
('22222222-2222-2222-2222-222222222222','44444444-4444-4444-4444-444444444444','Final Wellness Check','medical','in_progress',true,2),
('22222222-2222-2222-2222-222222222222','44444444-4444-4444-4444-444444444444','Go-Home Orientation','family','remaining',true,3);
