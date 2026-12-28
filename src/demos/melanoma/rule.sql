-- images: one row each, with the truth and the model's score out of 100
-- :miss_cost is how many needless checks are as bad as one missed melanoma
with recursive cutoffs(cutoff) as (
  select 1
  union all
  select cutoff + 1 from cutoffs where cutoff < 100
),
counted as (
  select cutoff,
         sum(case when melanoma = 1 and score >= cutoff
                  then 1 else 0 end) as found,
         sum(case when melanoma = 1 and score < cutoff
                  then 1 else 0 end) as missed,
         sum(case when melanoma = 0 and score >= cutoff
                  then 1 else 0 end) as needless
  from cutoffs
  cross join images
  group by cutoff
),
costed as (
  select *, missed * :miss_cost + needless as total_cost
  from counted
),
placed as (
  -- in a tie the lower cut-off wins, because it finds more
  select *, row_number() over (order by total_cost, cutoff) as place
  from costed
)
select cutoff, found, missed, needless, total_cost, place
from placed
where cutoff = :cutoff or place = 1
order by place;
