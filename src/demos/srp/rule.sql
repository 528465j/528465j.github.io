-- pixels: one row for each pixel of each scan
-- mixes: the pixels each kept number adds (1) or takes away (-1)
with shrunk as (
  select scan_id, kept_id, sum(sign * value) as total
  from mixes
  join pixels using (pixel)
  where kept_id <= :kept
  group by scan_id, kept_id
),
gaps_before as (
  select a.scan_id as one, b.scan_id as two,
         sum((a.value - b.value) * (a.value - b.value)) as gap
  from pixels a
  join pixels b on b.pixel = a.pixel and b.scan_id > a.scan_id
  group by one, two
),
gaps_after as (
  select a.scan_id as one, b.scan_id as two,
         sum((a.total - b.total) * (a.total - b.total)) as gap
  from shrunk a
  join shrunk b on b.kept_id = a.kept_id and b.scan_id > a.scan_id
  group by one, two
),
moved as (
  -- a mix uses one pixel in :every, so scale the total back up
  select 100 * abs(sqrt(1.0 * :every / :kept * after.gap
                        / before.gap) - 1) as percent
  from gaps_before as before
  join gaps_after as after using (one, two)
),
ranked as (
  select percent,
         row_number() over (order by percent) as place,
         count(*) over () as pairs
  from moved
)
select count(*) as pairs,
       sum(percent <= :limit) as within_limit,
       max(case when place <= 0.9 * pairs then percent end)
         as nine_in_ten_within,
       max(percent) as furthest
from ranked;
