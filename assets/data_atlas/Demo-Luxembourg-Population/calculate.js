// The report loads local.js before this script so localResult also works offline.

// Update the same dashboard whichever engine is active.
async function calculate(run, peers, code, year, k, region, low) {
  const queries = buildQueries(code, year, k, region, low);
  let ranked, trend, winners;

  if (run) {
    // DuckDB reads Parquet. Submit the three reports together.
    const ranking = run(queries.rankSQL);
    const history = run(queries.trendSQL);
    const leaders = run(queries.leadersSQL);
    [ranked, trend, winners] = await Promise.all([ranking, history, leaders]);
  } else {
    // JavaScript reads JSON. The canton leaders require SQL.
    [ranked, trend] = localResult(peers, code, year, k, low);
  }

  // Keep the SQL available for inspection in both modes.
  return Object.assign({ ranked, trend, winners }, queries);
}

function buildQueries(code, year, k, region, low) {
  // Rank neighbours together, even when the trend covers one place.
  let group = '';
  if (region) {
    const canton = region.replaceAll("'", "''");
    group = " WHERE canton = '" + canton + "'";
  }
  let filter = group;
  if (code) filter = " WHERE code = '" + code + "'";

  let direction = 'DESC';
  if (low) direction = 'ASC';
  const rankSQL = `-- 1. Keep all years for each municipality.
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
ORDER BY ${k} ${direction}, code`;
  const trendSQL = `-- 1. Keep the chosen place, canton or country.
SELECT yr, sum(residents)::INTEGER AS pop
FROM observations${filter}
-- 2. Sum residents for each reference date.
GROUP BY yr
-- 3. Put the earliest year first for the chart.
ORDER BY yr`;
  // This comparison deliberately includes every canton.
  const leadersSQL = `-- 1. Pair the same place across two dates.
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
  return { rankSQL, trendSQL, leadersSQL };
}
