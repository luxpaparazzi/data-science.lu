Luxembourg cross-border commuters · 2025
Open https://flowmap.city/ and start a project. Import only locations.csv and flows.csv.
Use id, name, lat and lng for the location mapping and origin, dest and count for flows.
Use a text identifier. Check 72 locations and 71 positive directed connections, total 218,040.
Check that Thionville (FR) → Luxembourg (country) reads 60,460.
This pair follows https://docs.flowmap.city/docs/create-new-project/prepare-data/
It has been checked locally, not uploaded to a hosted account.

Scope and attribution
https://data.public.lu/fr/datasets/commuters-to-luxembourg-2025/
Commuters to Luxembourg 2025. IGSS. Calculations OIE/IBA 2026.
GeoBasis-DE / BKG, IGN France, NGI-Belgium. Harmonisation SIG-GR / GIS-GR 2026.
Published by SIG-GR, CC BY. Source file commuters-lux-2025.geojson.
The residence_areas_2025 table retains all 78 published district/area values.
Map identifiers use the country and source objectid. Each origin is a representative point
inside its polygon. LU_ALL is a centroid of Luxembourg from Atlas v312 municipal boundaries.
It is a country marker only. No workplace municipality can be inferred. No traffic volumes,
trips per day or transport mode are recorded. These are counts of workers at source precision.
The regional file does not establish a national total. Seven published zeros are omitted
from the flow diagram. Aggregated mapped counts FR 119460, BE 49240, DE 49340.

Separate domestic reference table · do not combine years or units
resident_shares_2021.csv transcribes 102 rows from STATEC RP 2021 Table 2
https://statistiques.public.lu/dam-assets/catalogue-publications/rp-2021/rp10-deplacements-domicile-travail/rp-10-02-en.pdf
204093 employed residents reporting a Luxembourg municipality of work. Workplace
shares for the five centres and the remainder are rounded percentages. The same-municipality
share overlaps the other categories. These are not counts of trips between individual towns.
