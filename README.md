# Customer Intelligence & Sales Prediction Dashboard

A dashboard website that turns order data into three things: a sales forecast, customer segments, and a list of valuable customers who may be about to leave. It comes with demo data, and you can upload your own orders CSV.

It runs entirely in the browser with plain HTML, CSS and JavaScript. Charts are hand-built SVG, so there are no libraries, no backend and no build step. Your uploaded data never leaves your device. The demo data is synthetic.

## Features
- **Overview:** revenue, orders, customers, average order value, month-on-month growth, revenue trend, and revenue by category and region
- **Sales forecast:** linear trend × seasonal index per calendar month, 3, 6 or 12 months ahead, with an 80% range
- **Backtest:** the last 3 months are held out and predicted to report the forecast error (MAPE)
- **What-if slider:** scale the forecast from -20% to +30% to test scenarios
- **Export:** download the forecast as CSV
- **Customer segmentation (RFM):** Champions, Loyal, Potential, New or promising, At risk and Lost
- **Churn risk:** ranks high-value customers whose gap since their last order is longer than their own usual rhythm
- **CSV upload:** analyse your own orders in the browser

## Project structure
```
customer-sales-dashboard/
├── index.html
├── css/style.css
├── js/
│   ├── data.js        # seeded demo data generator
│   ├── analytics.js   # forecasting, RFM, churn risk
│   └── app.js         # charts, tables, UI, CSV upload/export
├── sample-data/orders_sample.csv   # try the upload with this file
├── LICENSE
└── README.md
```

## Run locally
Open `index.html` in a browser, or run `python -m http.server 8000` in the folder and visit http://localhost:8000.

## Deploy on GitHub Pages
1. Push the folder to a GitHub repository (keep `index.html` at the root).
2. Go to **Settings → Pages**.
3. Choose **Deploy from a branch**, select `main` and `/ (root)`, and save.
4. The site goes live at `https://<your-username>.github.io/<repo-name>/`.

## Your own data
Upload a CSV with a header row and these columns: `order_date` (YYYY-MM-DD), `customer_id`, `amount`, and optionally `region` and `category`. Values with commas inside quotes are not supported. At least 24 months of data is needed for seasonality, and 27 for the backtest.

## How the methods work
- **Forecast:** fit a straight line to monthly revenue, then multiply by each calendar month's average ratio to that line. The range is ±1.28 standard deviations of the historical ratio error.
- **RFM:** customers are scored 1 to 5 on recency and frequency using percentile cut points, and segment rules combine the scores.
- **Churn risk:** `recency / (recency + 1.5 × usual gap between orders)`, from 0 to 1.

## Limitations and roadmap
The forecast is a statistical baseline with no external factors such as promotions or holidays, and the risk score is a heuristic, not a trained model. Next steps: a trained churn model, Holt-Winters or Prophet forecasting through a backend, product-level forecasts, and cohort retention charts.

## License
MIT
