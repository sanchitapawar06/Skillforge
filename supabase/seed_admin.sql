-- ============================================================================
-- SECURE FIRST-ADMIN PROMOTION SCRIPT
-- Run this ONLY in the Supabase SQL Editor (service-role context) AFTER
-- registering your owner account normally through the application.
-- Never create public administrator registration forms.
-- ============================================================================

-- Replace the placeholder email below with the registered owner email address:
update public.user_roles
set role = 'admin', updated_at = now()
where user_id = (
  select id from auth.users where lower(email) = lower('REPLACE_WITH_OWNER_EMAIL@example.com')
);

-- Verify the assignment:
select p.email, r.role, r.updated_at
from public.user_roles r
join public.profiles p on p.id = r.user_id
where r.role = 'admin';
