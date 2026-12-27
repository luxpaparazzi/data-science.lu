-- Preserve all years. Forecasts exist only for validation and test years.
SELECT f.code, f.yr, f.residents, f.area,
       f.residents / f.area AS density,
       b."declineProbability", b."previous", b."average", b."linear", b."tree",
       b."ridge", b."forest", b."knn"
FROM municipal_facts AS f
LEFT JOIN backtest AS b
  ON f.code = b.code AND f.yr = b.year
