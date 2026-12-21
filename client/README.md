# QuickFix Client

Frontend single-page application for **QuickFix**, built with React 19, Vite, Tailwind CSS, Redux Toolkit, Framer Motion, and Socket.IO Client.

## Responsibilities

- **Customer Experience**: Browse verified home-service workers, book time slots, browse restaurant menus, manage cart & coupons, checkout, and track orders in real time.
- **Worker & Delivery Portals**: Dedicated dashboards for accepting jobs/deliveries, advancing workflow statuses, broadcasting live GPS coordinates, and verifying 4-digit completion OTPs.
- **Admin Operations**: Platform telemetry, registration velocity meters, payment ledger, worker utilization caps, and KYC approval workflows.

## Scripts

```bash
npm run dev      # Start Vite dev server (proxies /api to http://localhost:5000)
npm run build    # Production bundle output to dist/
npm run lint     # Run ESLint across src/
```

See the root [README.md](../README.md) for full architecture, environment variables, and end-to-end setup instructions.
