# Laundry Desk — Interactive Prototype (HTML / CSS / JS)

G360-styled laundry operations prototype based on `Laundry-Desk-Functional-Specification.md`.

## Run

Because the app uses ES modules, open it through a local static server (not `file://`).

```bash
# Option A — Python
python -m http.server 5173

# Option B — Node
npx --yes serve -p 5173
```

Then open: http://localhost:5173

## Demo logins

| Role | Login | PIN |
|------|-------|-----|
| Admin | `admin` | `111111` |
| Manager | `manager` | `222222` |
| Delivery | `driver` | `333333` |
| Customer | `+971501234567` | `444444` |

## Stack

- Plain HTML + CSS + vanilla JavaScript (ES modules)
- No React / build step
- State persisted in `localStorage`
- Visual language matches the G360 shell (navy sidebar, green accents, green table headers)
