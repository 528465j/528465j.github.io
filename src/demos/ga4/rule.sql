-- page_days: one row per page per day
with pages as (
  select page,
         sum(sessions) as sessions,
         sum(engaged) as engaged,
         sum(clicks) as clicks
  from page_days
  where day between :date_from and :date_to
  group by page
  having sum(sessions) > 0
),
site as (
  -- every threshold comes from the dates chosen
  select case when 0.001 * sum(sessions) > 10
              then 0.001 * sum(sessions) else 10
         end as floor_sessions,
         1.0 * sum(engaged) / sum(sessions) as engagement_bar,
         1.0 * sum(clicks) / sum(sessions) as clicks_bar
  from pages
),
rated as (
  select p.page, p.sessions,
         1.0 * p.engaged / p.sessions as engagement_rate,
         1.0 * p.clicks / p.sessions as clicks_rate,
         row_number() over (order by p.sessions) as place,
         count(*) over () as n
  from pages p cross join site s
  where p.sessions >= s.floor_sessions
),
reach as (
  -- the median: the middle page, or halfway
  -- between the middle two
  select avg(1.0 * sessions) as median_sessions
  from rated
  where place between n / 2.0 and n / 2.0 + 1
)
select r.page, r.sessions, r.engagement_rate,
       case
         when r.engagement_rate >= s.engagement_bar
          and r.sessions >= m.median_sessions then 'keep'
         when r.engagement_rate >= s.engagement_bar then 'promote'
         when r.sessions >= m.median_sessions then 'fix'
         else 'review'
       end as page_group,
       case when r.clicks_rate >= s.clicks_bar
            then 'yes' else 'no' end as well_clicked
from rated r cross join site s cross join reach m
order by r.sessions desc;
