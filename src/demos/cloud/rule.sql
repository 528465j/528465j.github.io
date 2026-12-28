-- ratings: one row per criterion per platform
-- weights: how many times each criterion counts
with totals as (
  select r.platform,
         sum(w.weight * case r.rating
                          when 'best' then 2
                          when 'adequate' then 1
                          else 0
                        end) as points
  from ratings r
  join weights w on w.criterion = r.criterion
  group by r.platform
)
select platform, points,
       rank() over (order by points desc) as place,
       max(points) over () - points as behind
from totals
order by points desc, platform;
