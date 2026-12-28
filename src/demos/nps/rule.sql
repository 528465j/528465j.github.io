-- surveys: one row per answer, scored from 0 to 10
with counts as (
  select consultant,
         count(*) as surveys,
         sum(case when score >= 9 then 1
                  when score <= 6 then -1
                  else 0 end) as net
  from surveys
  where month = :month
  group by consultant
),
gaps as (
  -- whole numbers: decimals can round up one too far
  select consultant, surveys, net,
         :target * surveys - 100 * net as gap
  from counts
)
select consultant, surveys,
       case when surveys >= :minimum
            then round(100.0 * net / surveys)
       end as score,
       case when surveys < :minimum then null
            when gap <= 0 then 0
            when :target >= 100 then null
            else ceil(1.0 * gap / (100 - :target))
       end as advocates_needed
from gaps
order by consultant;
