// SQL produces the report rows. The display selects and formats those rows.
function buildQueries(code, year, k, region, low) {
  if (!['gain', 'rate', 'pop'].includes(k) ||
      !Number.isInteger(year) || year < 2012 || year > 2026 ||
      (code && !/^\d{4}$/.test(code))) throw Error('Invalid report selection');

  // A local history should still rank the place against its whole canton.
  const group = region ? " WHERE canton = '" + region.replaceAll("'", "''") + "'" : '';
  const scope = code ? " WHERE code = '" + code + "'" : group;
  const filter = scope ? ' FILTER (' + scope.trim() + ')' : '';
  const direction = low ? 'ASC' : 'DESC';

  const rankSQL = `-- Pair the January counts before filtering to one year.
WITH years AS (
  SELECT code, municipality, canton, yr, residents AS pop,
         lag(residents) OVER (
           PARTITION BY code ORDER BY yr
         ) AS prior_pop
  FROM observations${group}
)
SELECT code, municipality, canton, pop, prior_pop,
       pop - prior_pop AS gain,
       100.0 * (pop - prior_pop) / prior_pop AS rate
FROM years
WHERE yr = ${year}
ORDER BY ${k} ${direction}, code`;

  const trendSQL = `-- Sum first, then compare this scope with the previous January.
WITH totals AS (
  SELECT yr, sum(residents)${filter}::INTEGER AS pop,
         sum(residents)::INTEGER AS national
  FROM observations
  GROUP BY yr
), years AS (
  SELECT *, lag(pop) OVER (ORDER BY yr) AS prior_pop,
         lag(national) OVER (ORDER BY yr) AS prior_national
  FROM totals
)
SELECT yr, pop, prior_pop, pop - prior_pop AS gain,
       100.0 * (pop - prior_pop) / prior_pop AS rate,
       100.0 * pop / national AS share,
       100.0 * (national - prior_national) / prior_national AS national_rate
FROM years
ORDER BY yr`;

  const leadersSQL = `-- Find one winner per canton, regardless of the local filters.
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
SELECT canton, municipality, code, ${k} AS score
FROM changes
QUALIFY row_number() OVER (
  PARTITION BY canton
  ORDER BY ${k} DESC, municipality, code
) = 1
ORDER BY canton`;

  const totalsSQL = `-- Summarise every year for the whole comparison group.
WITH changes AS (
  SELECT yr, residents - lag(residents) OVER (
           PARTITION BY code ORDER BY yr
         ) AS gain
  FROM observations${group}
)
SELECT yr,
       count(*) FILTER (WHERE gain > 0)::INTEGER AS gained,
       count(*) FILTER (WHERE gain < 0)::INTEGER AS declined,
       count(*) FILTER (WHERE gain = 0)::INTEGER AS unchanged,
       sum(greatest(gain, 0))::INTEGER AS added,
       sum(greatest(-gain, 0))::INTEGER AS lost,
       sum(gain)::INTEGER AS net
FROM changes
WHERE gain IS NOT NULL
GROUP BY yr ORDER BY yr`;
  return { rankSQL, trendSQL, leadersSQL, totalsSQL };
}
