# Interactive project demos

Open https://tejashr0716.github.io/demos/ for seven browser examples. Each
example links to the original GitHub implementation. The hub uses local state
and sample data. It does not connect to production databases, make payments,
or provide distributed concurrency guarantees.

- Digital Shagun demonstrates RSVP request IDs, conflicting retries and a fee calculation.
- Bidding demonstrates increasing bids and contiguous sequence numbers.
- Catalog uses 600 products and 39 categories exported from the catalog seed.
- CineBox demonstrates five-minute holds and a sequential contention simulation.
- SAP ERP uses 60 synthetic documents exported from the SAP extractor and deduplicates ledger totals.
- Loan uses the original portal HTML, CSS and JavaScript plus an EMI schedule calculator.
- PCA standardizes numeric CSV data and projects it using covariance power iteration.
  The browser sample is smaller than the Python benchmark dataset.

The catalog and SAP JSON snapshots were generated from the catalog seed at
commit 30a3c29 and the SAP extractor at commit a402992. They contain fictional
data only. Hosted application links are provided where available and may have
separate hosting limits.

To run locally from the portfolio root

    python3 -m http.server 8080

Open http://localhost:8080/demos/ . To run the browser logic unit tests

    node --test demos/core.test.mjs
