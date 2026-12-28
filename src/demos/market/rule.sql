-- sales: when each house sold, when the sale went on record,
--        and its price
with known as (
  select price,
         row_number() over (order by price) as place,
         count(*) over () as sales
  from sales
  where sold_on > date(:as_at, '-' || :days || ' days')
    and sold_on <= :as_at
    and recorded_on <= :known_by  -- only what was on record by then
)
select count(*) as sales,
       -- the middle price, or halfway between the two in the middle
       case when count(*) >= 5 then
         avg(case
               when place in ((sales + 1) / 2, (sales + 2) / 2)
               then price
             end)
       end as middle_price,
       case when count(*) >= 5 then avg(price) end as average_price
from known;
