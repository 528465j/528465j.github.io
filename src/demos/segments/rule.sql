-- customers: one row each. centres: the middle of each group, from the Python
-- a 1 in :scaled puts years and dollars on one scale
with spread as (
  select case when :scaled = 1
              then avg(age * age) - avg(age) * avg(age)
              else 1 end as age_var,
         case when :scaled = 1
              then avg(1.0 * income * income) - avg(income) * avg(income)
              else 1 end as income_var
  from customers
),
distances as (
  select c.customer_id, c.age, c.income, c.spend, g.group_no,
         (c.age - g.age) * (c.age - g.age) / age_var
         + (c.income - g.income) * (c.income - g.income) / income_var
           as distance
  from customers c
  cross join centres g
  cross join spread
),
placed as (
  -- each customer joins the group with the nearest centre
  select *,
         row_number() over (
           partition by customer_id order by distance) as place
  from distances
)
select group_no,
       count(*) as customers,
       avg(age) as average_age,
       avg(income) as average_income,
       avg(spend) as weekly_spend,
       100.0 * sum(spend) / sum(sum(spend)) over () as share_of_spending
from placed
where place = 1
group by group_no
order by group_no;
