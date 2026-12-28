# Intake

Static comparison of Singapore undergraduate indicative grade profiles. Serve locally with `python3 -m http.server 8080 -d dist`. No runtime dependencies.

## Data
Run `python3 scrape.py` with curl available to refresh the three public SGSchoolKaki tables ([NUS](https://sgschoolkaki.com/nus-igp-historical), [NTU](https://sgschoolkaki.com/ntu-igp-historical), [SMU](https://sgschoolkaki.com/smu-igp-historical)). Run `python3 scrape.py --offline` to regenerate normalized data from the committed [raw cells](dist/data/raw.csv). [CSV](dist/data/igp.csv) and [JSON](dist/data/igp.json) carry source links per observation. The snapshot has 936 course/year cells (2014–25), 758 with at least one metric. Empty values mean unavailable. Only original factual fields and calculated metrics are included.

Grades and GPA represent 10th percentile offers. Year is academic starting year. Intake is the number of places. Programme labels and historical groupings follow the third-party archive, which can contain transcription errors. Removed trailing NEW and asterisks for display. Coverage excludes other institutions and some discontinued programmes. Check [NUS](https://www.nus.edu.sg/oam/admissions/indicative-grade-profile), [NTU](https://www.ntu.edu.sg/admissions/undergraduate/important-links/indicative-grade-profile), [SMU](https://admissions.smu.edu.sg/admissions-requirements/indicative-grade-profile) directly before use.

The 90-point estimate uses 3 H2 + 1 H1 + GP and PW at C. The 70-point comparison uses 3 H2 and GP at C, so AAA/A maps to 85 and 67.5 respectively. The raw archive RP70 values reflect a different calculation. Neither estimate includes discretionary or optional subject adjustments. See scrape.py for the conversion and validation.

## GitHub Pages

[Open the live app](https://io614.github.io/intake/). The Pages workflow checks the project and deploys only the contents of `dist/` when `main` changes. To deploy again without changes, run **Publish GitHub Pages** in Actions.
