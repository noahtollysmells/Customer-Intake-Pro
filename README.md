# Customer Intake Pro

A simple local website for capturing and tracking customer intake jobs.

## Features

- Add customer name, phone, email, drop-off item, and job description
- Mark whether item is labelled
- Optional invoice number field
- Status tracking for each job (`in progress` and `completed`)
- Search records by any term (name, phone, email, item, description, status, invoice, and more)
- Responsive layout for desktop, tablet, and phone
- Local JSON data storage in `data/jobs.json`

## Run locally

1. Install dependencies:

```bash
npm install
```

2. Start the app:

```bash
npm start
```

3. Open:

```text
http://localhost:3000
```

## Run on Synology NAS

- Place this folder on your Synology drive.
- Install Node.js on the NAS (or run in a container with Node).
- From the project folder on the NAS, run:

```bash
npm install
npm start
```

- Open from another device on your network:

```text
http://YOUR-NAS-IP:3000
```

If needed, open port `3000` in your NAS firewall settings.
