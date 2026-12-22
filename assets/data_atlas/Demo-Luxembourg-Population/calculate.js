import {localResult} from './local.js';

// Called after each change of year, canton, place or measure.
export async function calculate(run, peers, code, year, k, region, low) {
 // 1. Build SQL previews for the active filters.
 const {rankSQL,trendSQL,leadersSQL} =
   buildQueries(code,year,k,region,low);

 // 2. The map passes db.query from query.js
 // only after you load the engine.
 const [ranked,trend,winners] = run
   ? await Promise.all([
       run(rankSQL),
       run(trendSQL),
       run(leadersSQL)
     ])
   : localResult(peers,code,year,k,low);

 // 3. JavaScript draws both sets of results.
 return {ranked,trend,winners,
         rankSQL,trendSQL,leadersSQL};
}

function buildQueries(code,year,k,region,low) {
 // Only validated options from the extract enter the query.
 const group=region?" WHERE canton = '"+region.replaceAll("'","''")+"'":'';
 const filter=code?" WHERE code = '"+code+"'":group;
 const rankSQL=`-- 1. Keep all years for each municipality.
WITH years AS (
  SELECT code, municipality, canton, yr, residents AS pop,
         -- 2. Match each row to its previous year.
         lag(residents) OVER (
           PARTITION BY code ORDER BY yr
         ) AS prior_pop
  FROM observations${group}
)
-- 3. Calculate the change and its percentage.
SELECT code, municipality, canton, pop, prior_pop,
       pop - prior_pop AS gain,
       100.0 * (pop - prior_pop) / prior_pop AS rate
FROM years
-- Filter only after finding the previous year.
WHERE yr = ${year}
-- 4. Rank peers using the selected measure.
ORDER BY ${k} ${low?'ASC':'DESC'}, municipality`;
 const trendSQL=`-- 1. Keep the chosen place, canton or country.
SELECT yr, sum(residents)::INTEGER AS pop
FROM observations${filter}
-- 2. Sum residents for each reference date.
GROUP BY yr
-- 3. Put the earliest year first for the chart.
ORDER BY yr`;
 // This comparison deliberately includes every canton.
 const leadersSQL=`-- 1. Pair the same place across two dates.
WITH changes AS (
  SELECT a.canton, a.municipality, a.code,
         a.residents AS pop,
         a.residents - b.residents AS gain,
         100.0 * (a.residents - b.residents)
           / b.residents AS rate
  FROM observations a
  JOIN observations b
    ON a.code = b.code AND b.yr = a.yr - 1
  WHERE a.yr = ${year}
)
-- 2. Start a fresh ranking in each canton.
SELECT canton, municipality, code, ${k} AS score
FROM changes
QUALIFY row_number() OVER (
  PARTITION BY canton
  ORDER BY ${k} DESC, municipality, code
) = 1
-- 3. Return only the 12 winners.
ORDER BY canton`;
 return {rankSQL,trendSQL,leadersSQL};
}
