-- Optional dev seed (run after creating auth users and replacing UUIDs)
-- update these UUIDs with actual auth.users ids
insert into public.profiles (id, role, full_name, phone)
values
  ('00000000-0000-0000-0000-000000000001', 'owner', 'Demo Owner', '+221700000001'),
  ('00000000-0000-0000-0000-000000000002', 'worker', 'Demo Worker', '+221700000002')
on conflict (id) do nothing;

insert into public.properties (owner_id, address, rent_amount, ai_knowledge, house_rules)
values ('00000000-0000-0000-0000-000000000001', 'Avenue Bourguiba 10, Dakar', 250000, 'Elevator available weekdays 8am-6pm.', 'No smoking in common areas.');
