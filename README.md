# The Replicator 3D Print Order Portal

## Sign-in flow
- Everyone starts at `/` and enters an email.
- Admin email: `kaushikbathija10@gmail.com` -> asks for password.
- Admin password: `Kaushik@710` -> opens `/admin.html`.
- Other emails -> server generates a random 6-digit OTP and emails it -> successful verification opens `/order.html`.

## Authentication
Customer sign-in and OTP have been removed. Customers can place orders directly from the welcome page. The admin dashboard uses `ADMIN_PASSWORD` for administrator access.


## Features
Design uploads, customer contact details, order statuses, private admin dashboard, downloadable files, and no billing/payment system.

## Admin upgrades
- Separate Active orders and Completed orders tabs.
- Admin can enter/edit a price on each order. Price is internal order data only; no checkout or payment processing was added.


### Admin design downloads
The admin dashboard now sends the admin authentication header when downloading customer design files, so protected `.stl`/design downloads work from the browser.
