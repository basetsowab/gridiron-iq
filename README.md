# GridironIQ

NFL statistics, player comparison, scouting reports, next-season forecasts and a
hypothetical trade simulator. The site is static files: no server, database or
paid service. See [DEPLOYMENT.md](DEPLOYMENT.md) to publish it on GitHub Pages.

## How it works

    pipelines/build_nfl_snapshot.py   download nflverse data
    pipelines/train_models.py         train forecasts -> ml/performance_forecasting/model.json
    pipelines/export_static.py        data + model -> artifacts/gridiron-iq/public/feeds/
    pipelines/validate.py             stop the build if the output is wrong
    artifacts/gridiron-iq/            React + Vite website

## Run locally (Linux; Node 24, pnpm 10, Python 3.12+)

    pip install -r requirements.txt
    pnpm install
    pnpm --filter @workspace/gridiron-iq run dev      # http://localhost:5173
    python -m pytest -q pipelines/tests

## Forecasts

Ridge regression on the previous two seasons, age and games played, tested on
2019 onward using only earlier seasons for each test. Accuracy against two simple
baselines is shown on the site's Models page. Only players with 6+ games in the
following season are scored.

## Not built

Trade predictions, position fit, draft prospects, injury availability, salary cap
analysis, news, and a free-form question assistant. The trade simulator has no contract
or salary data.

## Data

Statistics from [nflverse](https://github.com/nflverse), CC BY 4.0. Player photos
are linked from the NFL's servers, are not covered by that license, and are not
stored here. NFL Big Data Bowl competition data is non-commercial and is never
committed or published.

## Team logos

Team logos are trademarks of the NFL and its teams. They are not covered by the
data licence. The project owner has confirmed permission to show them. The image
links, listed by nflverse, are in pipelines/team_logos.json; no image files are
stored here. Set a team to null to show its abbreviation badge instead. Anyone
reusing this code needs their own permission.
