-- guides: the first and last word of each guide, and of last year's
--   if they were left in
-- answers: the words that answer each test question
-- scores: how well each chunk matches each question
with recursive cuts(starts, ends, final) as (
  -- every guide is cut on its own, and each chunk starts before the
  -- last one ends, so they share words
  select first_word, first_word + :length - 1, last_word
  from guides
  union all
  select starts + :length - :shared, ends + :length - :shared, final
  from cuts
  where ends < final
),
chunks as (
  select row_number() over (order by starts) as chunk_id,
         starts, min(ends, final) as ends
  from cuts
),
ranked as (
  select question_id, chunk_id,
         row_number() over (
           partition by question_id
           order by score desc, chunk_id
         ) as place
  from scores
),
handed_over as (
  select question_id, place, starts, ends
  from ranked
  join chunks using (chunk_id)
  where place <= :chunks_sent
),
looked_up as (
  -- for each word of an answer, the best chunk that holds it
  select a.question_id, a.edition, w.word_id, min(h.place) as place
  from answers as a
  join words as w on w.word_id between a.first_word and a.last_word
  left join handed_over as h
    on h.question_id = a.question_id
   and w.word_id between h.starts and h.ends
  group by a.question_id, a.edition, w.word_id
)
select question_id, edition,
       count(*) as answer_words,
       count(place) as words_read,
       min(place) as best_place
from looked_up
group by question_id, edition
order by 1.0 * count(place) / count(*), question_id, edition;
