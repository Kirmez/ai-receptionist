-- =====================================================================
-- AI Receptionist — Demo seed data
-- Migration 0003 (optional; safe to skip in production)
--
-- Creates the demo business referenced by constants/demoBusiness.ts so
-- the app runs immediately after setup. Idempotent.
-- =====================================================================

insert into public.businesses (id, name, location, phone, email, website,
  opening_hours, timezone, default_language, workday_start, workday_end,
  slot_interval_minutes, open_weekdays)
values (
  'c44ffb47-88f5-4e4b-9e72-b744032c27ca',
  'Beauty Clinic Madrid',
  'Madrid, Spain',
  '+34 600 000 000',
  'hello@beautyclinic.example',
  'https://beautyclinic.example',
  'Monday to Friday, 10:00 to 20:00',
  'Europe/Madrid',
  'es',
  '10:00', '20:00', 30, '{1,2,3,4,5}'
)
on conflict (id) do nothing;

-- Working hours: open Mon-Fri, closed weekends
insert into public.business_working_hours (business_id, weekday, is_open, start_time, end_time)
values
  ('c44ffb47-88f5-4e4b-9e72-b744032c27ca', 0, false, '10:00', '20:00'),
  ('c44ffb47-88f5-4e4b-9e72-b744032c27ca', 1, true,  '10:00', '20:00'),
  ('c44ffb47-88f5-4e4b-9e72-b744032c27ca', 2, true,  '10:00', '20:00'),
  ('c44ffb47-88f5-4e4b-9e72-b744032c27ca', 3, true,  '10:00', '20:00'),
  ('c44ffb47-88f5-4e4b-9e72-b744032c27ca', 4, true,  '10:00', '20:00'),
  ('c44ffb47-88f5-4e4b-9e72-b744032c27ca', 5, true,  '10:00', '20:00'),
  ('c44ffb47-88f5-4e4b-9e72-b744032c27ca', 6, false, '10:00', '20:00')
on conflict (business_id, weekday) do nothing;

-- Sample FAQs
insert into public.business_faqs (business_id, question, answer)
values
  ('c44ffb47-88f5-4e4b-9e72-b744032c27ca',
   'How much does a Botox session cost?',
   'Botox starts from 199 EUR depending on the treated areas. A consultation is required for an exact quote.'),
  ('c44ffb47-88f5-4e4b-9e72-b744032c27ca',
   'Do you offer a first consultation?',
   'Yes, the first consultation is free and takes about 20 minutes.')
on conflict do nothing;
