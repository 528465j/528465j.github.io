-- garden: a row of records for each year
-- claims: each line of the draft, the measure that proves it,
--         and the range its words allow
with years as (
  select *,
         lag(volunteers) over (order by year) as last_year,
         max(volunteers) over (
           order by year
           rows between unbounded preceding and 1 preceding
         ) as best_before
  from garden
),
now as (
  select * from years where year = :year
),
figures (measure, figure) as (
  select 'volunteers', volunteers from now
  union all
  select 'percent more than last year',
         100.0 * (volunteers - last_year) / last_year from now
  union all
  select 'volunteers above the best year before',
         volunteers - best_before from now
  union all
  select 'volunteers for each bed', 1.0 * volunteers / beds from now
  union all
  select 'hours each', 1.0 * hours / volunteers from now
  union all
  select 'percent new', 100.0 * new_volunteers / volunteers from now
  union all
  select 'kilograms given away', kilograms from now
)
-- a left join keeps the claims that have no record, so they can be cut
select line, words, figure,
       case
         when figure is null then 'cut'
         when figure >= lowest
              and (below is null or figure < below) then 'stays'
         else 'fixed'
       end as result
from claims
left join figures using (measure)
order by line;
