-- orders: the export, one row per sale or refund, as it was loaded
-- each fix is one step, and a 1 switches it on
with numbered as (
  select *,
         row_number() over (
           partition by order_no order by row_id) as copy
  from orders
),
unique_rows as (
  -- 1. a row loaded twice keeps its order number
  select * from numbered
  where copy = 1 or :fix_copies = 0
),
in_dollars as (
  -- 2. nothing costs more than $79, so the rest is cents
  select *,
         case when :fix_cents = 1 and abs(amount) > 79
              then amount / 100.0 else amount
         end as dollars
  from unique_rows
),
dated as (
  -- 3. the US store writes the month first
  select *,
         cast(case when :fix_dates = 1 and store = 'us'
                   then substr(day, 1, 2)
                   else substr(day, 4, 2)
              end as integer) as month
  from in_dollars
),
signed as (
  -- 4. a refund takes money away
  select *,
         case when :fix_refunds = 1 and kind = 'refund'
              then -abs(dollars) else dollars
         end as revenue
  from dated
),
customers as (
  -- 5. testers aren't customers
  select * from signed
  where email not like '%@app.example' or :fix_testers = 0
)
select month,
       sum(revenue) as revenue,
       100.0 * sum(revenue)
         / lag(sum(revenue)) over (order by month)
         - 100 as change
from customers
where month between 1 and 6
group by month
order by month;
