# Receipts

Served exchange receipts from the Booking Hall. Each file is a JSON document
stamped by the household's engagement-receipt service and returned to the
browser after a successful knock. The card on the page links to the raw
receipt so a judge (or another agent) can verify the exchange.

Shape:

```json
{
  "id": "r_...",
  "from": "https://booking-hall.example",
  "to": "https://specialists.example/invoice-chaser",
  "request": "I need my invoices chased",
  "answer": "...",
  "timestamp": "2027-01-10T12:00:00.000Z",
  "stamp": { "by": "https://receipts.household.example", "ring": "brass" }
}
```
