-- tickets: sold each day, for each kind of ticket, with its price
-- snacks: what the counter took each day
with weeks (week, monday) as (
  values ('now', :this_week), ('was', :other_week)
),
sold as (
  select week, kind, sum(sold) as sold, max(price) as price,
         count(distinct day) as days
  from weeks
  join tickets on day between monday and date(monday, '+6 days')
  group by week, kind
),
counter as (
  select sum(dollars) filter (where week = 'now') as now,
         sum(dollars) filter (where week = 'was') as was
  from weeks
  join snacks on day between monday and date(monday, '+6 days')
),
pairs as (
  select now.sold as sold_now, was.sold as sold_was,
         now.price - was.price as rise,
         -- pick one order and keep it: visitors or prices first
         iif(:prices_first, now.price, was.price) as worth,
         iif(:prices_first, was.sold, now.sold) as repriced,
         1.0 * sum(now.sold) over () / sum(was.sold) over () as grew,
         min(now.days, was.days) as days
  from sold as now
  join sold as was using (kind)
  where now.week = 'now' and was.week = 'was'
)
select (max(grew) - 1) * (sum(sold_was * worth) + counter.was) as visitors,
       sum((sold_now - grew * sold_was) * worth) as tickets,
       sum(repriced * rise) as prices,
       counter.now - max(grew) * counter.was as snacks,
       min(days) as days_loaded  -- under 7, and the report waits
from pairs, counter;
