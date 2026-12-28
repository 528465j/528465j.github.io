-- plans: dollars a month. features: what each plan has.
-- offers: one row each, with the parts it doesn't use at 0
with fit as (
  -- the cheapest plan that has what they want
  select p.plan, p.monthly
  from plans p
  join features f on f.plan = p.plan
  where f.feature = :wanted
  order by p.monthly
  limit 1
),
savings as (
  -- min(a, b) is least(a, b) in most other databases
  select o.offer, f.plan, f.monthly,
         o.fee_off
         + min(:stay, coalesce(o.months_on, :stay))
           * (f.monthly * o.percent_off / 100.0
              + o.dollars_off)
         + f.monthly * (min(:stay, o.covers) - o.prepaid)
           as saved
  from offers o
  cross join fit f
  where o.ends >= :today
)
select offer, plan, monthly, saved,
       rank() over (order by saved desc) as place
from savings
order by place;
