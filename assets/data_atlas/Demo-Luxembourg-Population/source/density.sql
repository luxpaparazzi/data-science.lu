-- Each density uses the population and land area of the same municipality.
SELECT code, yr, residents, area,
       residents / area AS density
FROM municipal_facts
