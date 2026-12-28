-- three sources, one shape: a row for each question and place
with answers as (
  -- 1. how many adults were in distress
  select 1 as question, place, 'most' as leads,
         people as answer, people * margin / share as margin
  from distress where survey = :survey
  union all
  -- 2. what share, with or without those who had no score
  select 2, place, 'most',
         share * 100 / (100 - :leave_out_blanks * no_score),
         margin * 100 / (100 - :leave_out_blanks * no_score)
  from distress where survey = :survey
  union all
  -- 3. who Medicare reached least: records have no margin
  select 3, place, 'least', reached, 0
  from medicare where period = :survey
  union all
  -- 4. who needed a counsellor and didn't go
  select 4, place, 'most', share, margin
  from went_without where survey = :survey
),
in_order as (
  select *,
         rank() over (
           partition by question
           order by case leads when 'most' then -answer
                    else answer end
         ) as comes
  from answers
),
with_average as (
  select question, place, answer, margin, comes
  from in_order
  union all
  -- 5. the average, to show what it hides
  select 5, place, avg(comes), 0,
         rank() over (order by avg(comes))
  from in_order
  group by place
)
-- too close to call: both margins together cover the gap
select a.place, a.answer, a.margin, a.comes,
       a.place <> b.place
         and (a.answer - b.answer) * (a.answer - b.answer)
           <= a.margin * a.margin + b.margin * b.margin
         as too_close
from with_average a
join with_average b
  on b.question = a.question and b.place = :place
where a.question = :question
order by a.comes, a.place;
