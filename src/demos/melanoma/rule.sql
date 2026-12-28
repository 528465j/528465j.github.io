-- images: one row each, with the truth and the model's score out of 100
-- :miss_cost is how many needless checks are as bad as one missed melanoma
with recursive cutoffs(cutoff) as (
  select 1
  union all
  select cutoff + 1 from cutoffs where cutoff < 100
),
scores as (
  -- add up each score first: 100 rows to compare, not 1,000 images
  select score, sum(melanoma) as yes, sum(1 - melanoma) as rest
  from images
  group by score
),
counted as (
  select cutoff,
         sum(case when score >= cutoff then yes else 0 end) as found,
         sum(case when score < cutoff then yes else 0 end) as missed,
         sum(case when score >= cutoff then rest else 0 end)
           as needless
  from cutoffs
  cross join scores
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
