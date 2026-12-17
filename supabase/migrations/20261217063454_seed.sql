-- Demo data: one manager, 20 people, reviews for Jun-Nov 2026.
-- December is left open so there's something to review in the demo.
-- Starter PINs here get replaced by real passwords in the auth_passwords migration.

insert into public.employees (name, role, department, username, pin_hash, created_at) values
  ('Asha Menon', 'manager', 'Admin', 'asha', public.hash_pin('9999'), '2026-01-05');

insert into public.employees (name, department, username, pin_hash, created_at)
select name, department, username, public.hash_pin('1234'), joined::timestamptz
from (values
  ('Rahul Sharma',     'Warehouse', 'rahul',     '2025-03-10'),
  ('Imran Khan',       'Warehouse', 'imran',     '2024-11-02'),
  ('Sunil Yadav',      'Warehouse', 'sunil',     '2025-07-21'),
  ('Kavita Joshi',     'Warehouse', 'kavita',    '2024-06-15'),
  ('Priya Nair',       'Logistics', 'priya',     '2025-01-08'),
  ('Arjun Reddy',      'Logistics', 'arjun',     '2024-09-30'),
  ('Deepak Verma',     'Logistics', 'deepak',    '2025-04-14'),
  ('Farhan Sheikh',    'Logistics', 'farhan',    '2025-10-01'),
  ('Ananya Iyer',      'Sales',     'ananya',    '2024-02-19'),
  ('Rohan Mehta',      'Sales',     'rohan',     '2025-06-02'),
  ('Sneha Kulkarni',   'Sales',     'sneha',     '2024-12-09'),
  ('Karan Malhotra',   'Sales',     'karan',     '2025-02-24'),
  ('Meera Pillai',     'Quality',   'meera',     '2024-08-12'),
  ('Vikas Gupta',      'Quality',   'vikas',     '2025-05-05'),
  ('Pooja Desai',      'Quality',   'pooja',     '2024-10-21'),
  ('Nikhil Bose',      'Quality',   'nikhil',    '2025-08-18'),
  ('Neha Kapoor',      'Admin',     'neha',      '2026-09-28'),
  ('Lakshmi Rao',      'Admin',     'lakshmi',   '2024-04-01'),
  ('Siddharth Jain',   'Admin',     'siddharth', '2025-09-15'),
  ('Divya Shetty',     'Admin',     'divya',     '2025-01-27')
) as t(name, department, username, joined);

update public.employees
   set flag_type = 'new_joiner', flag_note = 'Joined end of September',
       flagged_at = '2026-10-01', flagged_by = (select id from public.employees where username = 'asha')
 where username = 'neha';


-- Most people get a steady base score with the odd +/-1 month. A few have
-- hand-written histories so there are real trends to pick up on.
with months as (
  select m::date as month, row_number() over (order by m) as idx
  from generate_series('2026-06-01'::date, '2026-11-01'::date, interval '1 month') m
),
people as (
  select id, username, 3 + ((hashtext(username) & 2147483647) % 2) as base
  from public.employees
  where role = 'employee'
),
grid as (
  select p.id, p.username, p.base, m.month, m.idx
  from people p cross join months m
  where p.username <> 'neha' or m.month >= '2026-10-01'
),
drift as (
  select g.*,
    case (hashtext(g.username || g.idx || 'q') & 2147483647) % 5 when 0 then -1 when 4 then 1 else 0 end as dq,
    case (hashtext(g.username || g.idx || 'a') & 2147483647) % 5 when 0 then -1 when 4 then 1 else 0 end as da,
    case (hashtext(g.username || g.idx || 't') & 2147483647) % 5 when 0 then -1 when 4 then 1 else 0 end as dt
  from grid g
),
scored as (
  select d.id, d.username, d.month, d.idx,
    case d.username
      when 'rahul'  then (array[4,4,4,4,4,4])[d.idx]
      when 'priya'  then (array[4,4,4,4,5,5])[d.idx]
      when 'ananya' then (array[5,5,4,5,5,5])[d.idx]
      when 'deepak' then (array[3,3,3,2,3,2])[d.idx]
      when 'neha'   then (array[0,0,0,0,3,4])[d.idx]
      else greatest(1, least(5, d.base + d.dq))
    end as output_quality,
    case d.username
      when 'rahul'  then (array[5,5,4,3,2,2])[d.idx]
      when 'priya'  then (array[4,4,4,5,4,5])[d.idx]
      when 'ananya' then (array[5,5,5,5,5,5])[d.idx]
      when 'deepak' then (array[4,4,3,4,4,3])[d.idx]
      when 'neha'   then (array[0,0,0,0,4,4])[d.idx]
      else greatest(1, least(5, d.base + d.da))
    end as attendance,
    case d.username
      when 'rahul'  then (array[4,4,3,3,3,3])[d.idx]
      when 'priya'  then (array[2,2,3,3,4,5])[d.idx]
      when 'ananya' then (array[4,5,5,5,5,5])[d.idx]
      when 'deepak' then (array[3,3,3,3,3,3])[d.idx]
      when 'neha'   then (array[0,0,0,0,3,4])[d.idx]
      else greatest(1, least(5, d.base + d.dt))
    end as teamwork
  from drift d
)
insert into public.reviews (employee_id, manager_id, month, output_quality, attendance, teamwork, comment, created_at, updated_at)
select
  s.id,
  (select id from public.employees where username = 'asha'),
  s.month,
  s.output_quality, s.attendance, s.teamwork,
  case s.username
    when 'rahul' then (array[
      'Solid month. Dispatch prep was on time and the cold room checks were thorough.',
      'Consistent on the loading bay, good attendance, and he helped train the two new pickers.',
      'Output still good. Came in late a few times in the second half of the month.',
      'Missed three morning shifts this month. Work quality is fine when he is in.',
      'Attendance is becoming a real problem - five late starts and two unplanned leaves. Need to talk about it.',
      'Attendance still low. Quality is holding up but the team keeps covering his shifts.'])[s.idx]
    when 'priya' then (array[
      'Gets her own routes done well but rarely loops the rest of the team in.',
      'Good route planning. Still works in a silo - missed the handover with the night team twice.',
      'Started joining the daily stand-up properly. Handovers are cleaner.',
      'Helped Arjun with the Pune reroute without being asked. Nice to see.',
      'Ran the handover checklist for the whole shift this month. The team relies on her now.',
      'Great month. Pulled together the cross-team fix for the reefer truck delays and kept everyone in the loop.'])[s.idx]
    when 'ananya' then (array[
      'Closed the two pharma accounts ahead of target. Clients keep asking for her.',
      'Another strong month. Her proposal for the frozen foods client was the best we sent this quarter.',
      'Hit target again and started mentoring Rohan on renewal calls.',
      'Excellent. Handled the Hyderabad escalation calmly and kept the account.',
      'Top of the sales board for the third month running.',
      'Consistently excellent. Ready for a bigger territory next year.'])[s.idx]
    when 'deepak' then (array[
      'Average month. Route sheets were sometimes handed in late.',
      'Agreed to get route sheets in by 10am - managed it about half the time.',
      'Still struggling with the daily paperwork deadline. Driving and deliveries are fine.',
      'Route sheet goal missed again, and two delivery notes had errors.',
      'Bit better on timing but the documentation mistakes continue.',
      'Paperwork is still the main issue. We need a simpler plan for this.'])[s.idx]
    when 'neha' then (array['', '', '', '',
      'First month done. Picking up the admin systems quickly and asks good questions.',
      'Settling in well. Handled the vendor invoices on her own this month.'])[s.idx]
    else
      case
        when (s.output_quality + s.attendance + s.teamwork) >= 13 then (array[
          'Really strong month across the board. Keep it up.',
          'Reliable, high quality work and great with the rest of the team.',
          'Excellent month - one of the people others go to for help.',
          'Very good output and always on time. No concerns.'])[1 + (hashtext(s.username || s.idx) & 2147483647) % 4]
        when (s.output_quality + s.attendance + s.teamwork) >= 10 then (array[
          'Good steady month. Work is accurate and handovers are clean.',
          'Did what was needed and did it well. Would like to see a bit more initiative.',
          'Solid month. Worked well with the shift and no issues on attendance.',
          'Consistent work. Could speak up more in the team huddles.'])[1 + (hashtext(s.username || s.idx) & 2147483647) % 4]
        else (array[
          'Mixed month. Some tasks slipped and needed follow-up.',
          'Below the usual standard this month - let''s check in on what got in the way.',
          'A few errors and some late starts. Talked it through, expecting better next month.'])[1 + (hashtext(s.username || s.idx) & 2147483647) % 3]
      end
  end,
  s.month + interval '27 days',
  s.month + interval '27 days'
from scored s;


-- Goals: set in one month's review, checked in the next.
insert into public.goals (employee_id, set_in_review_id, target_month, text, measure, status, created_at)
select e.id, r.id, g.target_month::date, g.text, g.measure, g.status, r.created_at
from (values
  ('deepak', '2026-07-01', '2026-08-01', 'Hand in route sheets by 10am every day',            'No late route sheets in August',            'missed'),
  ('deepak', '2026-08-01', '2026-09-01', 'Hand in route sheets by 10am every day',            'At most 2 late sheets in September',        'missed'),
  ('deepak', '2026-09-01', '2026-10-01', 'Double-check delivery notes before handing them in', 'Zero delivery note errors in October',      'missed'),
  ('deepak', '2026-10-01', '2026-11-01', 'Use the new route sheet template',                   'Template used for every trip in November',  'partly'),
  ('deepak', '2026-11-01', '2026-12-01', 'Get route sheets checked by Arjun before submitting','Checked sheet for every trip in December',   'open'),
  ('rahul',  '2026-10-01', '2026-11-01', 'No unplanned leave',                                 'Zero unplanned leave days in November',     'missed'),
  ('rahul',  '2026-11-01', '2026-12-01', 'Be on time for every morning shift',                 'No late starts in December',                'open'),
  ('priya',  '2026-08-01', '2026-09-01', 'Join the daily stand-up',                            'Present at every stand-up in September',    'met'),
  ('priya',  '2026-10-01', '2026-11-01', 'Lead the shift handover checklist',                  'Checklist done for every shift change',     'met'),
  ('priya',  '2026-11-01', '2026-12-01', 'Write up the handover process for the night team',   'One-page guide shared by month end',        'open'),
  ('ananya', '2026-08-01', '2026-09-01', 'Mentor Rohan on renewal calls',                      'Sit in on 4 of his calls',                  'met'),
  ('ananya', '2026-11-01', '2026-12-01', 'Draft a plan for the Bangalore territory',           'Plan reviewed with Asha by Dec 20',         'open'),
  ('rohan',  '2026-10-01', '2026-11-01', 'Close renewals on his own',                          '2 renewals closed without help',            'partly'),
  ('rohan',  '2026-11-01', '2026-12-01', 'Run renewal calls solo',                             '3 accounts handled end to end',             'open'),
  ('neha',   '2026-10-01', '2026-11-01', 'Learn the invoicing workflow end to end',            'Process one full vendor cycle alone',       'met'),
  ('neha',   '2026-11-01', '2026-12-01', 'Take over vendor follow-ups',                        'All open vendor queries answered in 2 days','open'),
  ('imran',  '2026-11-01', '2026-12-01', 'Cut picking errors in the cold room',                'Zero picking errors in December',           'open')
) as g(username, review_month, target_month, text, measure, status)
join public.employees e on e.username = g.username
join public.reviews r on r.employee_id = e.id and r.month = g.review_month::date;
