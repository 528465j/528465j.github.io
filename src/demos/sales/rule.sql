-- sales: one row per store, product and day of the month
-- targets: one row per store and product
with so_far as (
  select store, product, sum(units) as sold
  from sales
  where day <= :today
  group by store, product
),
rates as (
  select s.store, s.product, s.sold, t.target,
         1.0 * s.sold / :today as run_rate,
         -- on the last day there is no rate left to ask for
         case when s.sold >= t.target then 0
              else 1.0 * (t.target - s.sold)
                   / nullif(:month_days - :today, 0)
         end as required_rate,
         100.0 * s.sold * :month_days
           / (:today * t.target) as on_pace_for
  from so_far s
  left join targets t
    on t.store = s.store and t.product = s.product
),
cohort as (
  -- the same product in every store
  select *,
         sum(case when on_pace_for < 100 then 1 else 0 end)
           over (partition by product) as stores_behind
  from rates
)
select product, sold, target, run_rate, required_rate,
       on_pace_for, stores_behind
from cohort
where store = :store
  and :today >= :full_week
order by on_pace_for;
