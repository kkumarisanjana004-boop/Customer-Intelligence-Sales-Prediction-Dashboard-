# Customer Intelligence & Sales Prediction Dashboard

A browser-based dashboard that turns order data into sales forecasts, customer segments, and a list of valuable customers who may be at risk of churning. It includes synthetic demo data and lets you upload your own orders CSV.

The project runs entirely in the browser using HTML, CSS and JavaScript. Charts are built with SVG; there is no backend, external analytics library, or build step. Uploaded data stays on your device. Demo data is synthetic.

## Features

- **Overview:** revenue, orders, customers, average order value, month-on-month growth, revenue trend, and revenue by category and region.
- **Sales forecast:** linear trend with calendar-month seasonality, for 3, 6 or 12 months ahead, with an 80% range.
- **Backtest:** holds out the latest 3 months and reports forecast error (MAPE) when enough history is available.
- **What-if slider:** adjust the forecast from -20% to +30%.
- **Export:** download the forecast as CSV.
- **Customer segmentation (RFM):** Champions, Loyal, Potential, New or promising, At risk and Lost.
- **Churn risk:** highlights high-value customers whose time since last order is long compared with their usual ordering gap.
- **CSV upload:** analyse your own orders locally in the browser.

## Project structure

```text
Customer-Intelligence-Sales-Prediction-Dashboard/
├── index.html
├── style.css
├── data.js
├── analytics.js
├── app.js
├── orders_sample.csv
├── README.md
├── LICENSE
└── download
```

All HTML, CSS and JavaScript files are in the repository root. Keep them together unless you also update the file paths in `index.html`.

## Run locally

1. Download the repository using **Code → Download ZIP**.
2. Extract the ZIP file.
3. Open `index.html` in Chrome or another modern browser.

Alternatively, open a terminal in the project folder and run:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploy on GitHub Pages

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch `main` and folder `/(root)`, then save.
4. GitHub Pages will provide the public website URL after deployment completes.

## Use your own data

Upload a CSV with a header row and these columns:

- `order_date` — date in YYYY-MM-DD format
- `customer_id` — customer identifier
- `amount` — numeric order amount
- `region` — optional
- `category` — optional

At least 30 valid rows are required. The CSV parser expects simple comma-separated values; quoted fields containing commas are not supported. At least 24 months of history are needed for seasonal forecasting, and 27 months for the 3-month backtest.

A sample file named `orders_sample.csv` is included in the repository.

## How the methods work

- **Forecast:** fit a straight line to monthly revenue, then multiply it by each calendar month's average seasonal ratio. The displayed range is approximately ±1.28 standard deviations of historical ratio error.
- **RFM:** customers are scored from 1 to 5 on recency and frequency using percentile cut points; segment rules combine these scores.
- **Churn risk:** a heuristic score compares recency with the customer's average gap between orders. It is not a trained machine-learning model.

## Limitations and future improvements

The forecast does not account for promotions, holidays, or external market conditions. The churn score is a transparent heuristic, not a trained predictive model. Possible next steps include a trained churn classifier, product-level forecasts, cohort retention analysis, and automated tests.

## License

MIT
