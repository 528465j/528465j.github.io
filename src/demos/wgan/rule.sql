-- points: one row each, real or made. Made ones carry their training step
-- middles: the centre of each group of real points
with shapes as (
  -- the average point, and how far the points spread
  select source, step, count(*) as points, avg(x) as x, avg(y) as y,
         avg(x * x) - avg(x) * avg(x) as xx,
         avg(y * y) - avg(y) * avg(y) as yy,
         avg(x * y) - avg(x) * avg(y) as xy
  from points
  group by source, step
),
scored as (
  -- the Fréchet distance: averages apart, plus the difference in spread
  select a.step, a.points,
         (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)
         + a.xx + a.yy + b.xx + b.yy
         - 2 * sqrt(a.xx * b.xx + a.yy * b.yy + 2 * a.xy * b.xy
           + 2 * sqrt((a.xx * a.yy - a.xy * a.xy)
                    * (b.xx * b.yy - b.xy * b.xy))) as score
  from shapes as a
  join shapes as b on b.source = 'real'
  where a.source = 'made'
),
held as (
  select p.step, m.group_id, count(*) as points
  from points as p
  join middles as m on (p.x - m.x) * (p.x - m.x)
                     + (p.y - m.y) * (p.y - m.y) <= :close * :close
  where p.source = 'made'
  group by p.step, m.group_id
),
judged as (
  -- a group is filled when it holds a fifth of its fair share
  select s.step, s.score,
         count(case when h.points >= s.points / 5.0 / :groups then 1 end)
           as filled,
         100.0 * coalesce(sum(h.points), 0) / s.points as inside_percent
  from scored as s
  left join held as h on h.step = s.step
  group by s.step, s.score, s.points
),
first as (
  select min(step) as step
  from judged
  where filled = :groups and inside_percent >= :limit
)
select judged.*, judged.step = first.step as stop_here
from judged
cross join first
where judged.step in (:step, first.step)
order by judged.step;
