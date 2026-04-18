const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const dataDir = path.join(__dirname, "data");
const dataFilePath = path.join(dataDir, "jobs.json");

function ensureDataFile() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  if (!fs.existsSync(dataFilePath)) {
    fs.writeFileSync(dataFilePath, "[]", "utf-8");
  }
}

function readJobs() {
  ensureDataFile();

  try {
    const raw = fs.readFileSync(dataFilePath, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function writeJobs(jobs) {
  fs.writeFileSync(dataFilePath, JSON.stringify(jobs, null, 2), "utf-8");
}

function normalizeString(value) {
  return String(value || "").trim();
}

function jobMatchesQuery(job, query) {
  const haystack = [
    job.name,
    job.phone,
    job.email,
    job.droppedOffItem,
    job.jobDescription,
    job.labelled ? "labelled yes true" : "labelled no false",
    job.invoiceNumber,
    job.status,
    job.id
  ]
    .join(" ")
    .toLowerCase();

  return haystack.includes(query.toLowerCase());
}

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/jobs", (req, res) => {
  const query = normalizeString(req.query.query);
  const jobs = readJobs();

  const filtered = query ? jobs.filter((job) => jobMatchesQuery(job, query)) : jobs;

  filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json(filtered);
});

app.post("/api/jobs", (req, res) => {
  const name = normalizeString(req.body.name);
  const phone = normalizeString(req.body.phone);
  const email = normalizeString(req.body.email);
  const droppedOffItem = normalizeString(req.body.droppedOffItem);
  const jobDescription = normalizeString(req.body.jobDescription);
  const invoiceNumber = normalizeString(req.body.invoiceNumber);
  const labelled = !!req.body.labelled;

  if (!name || !phone || !email || !droppedOffItem || !jobDescription) {
    return res.status(400).json({
      message: "Name, phone, email, dropped-off item, and job description are required."
    });
  }

  const jobs = readJobs();
  const now = new Date().toISOString();
  const newJob = {
    id: crypto.randomUUID(),
    name,
    phone,
    email,
    droppedOffItem,
    jobDescription,
    labelled,
    invoiceNumber,
    status: "in progress",
    createdAt: now,
    updatedAt: now
  };

  jobs.push(newJob);
  writeJobs(jobs);

  res.status(201).json(newJob);
});

app.patch("/api/jobs/:id/status", (req, res) => {
  const nextStatus = normalizeString(req.body.status).toLowerCase();
  if (!["in progress", "completed"].includes(nextStatus)) {
    return res.status(400).json({ message: "Status must be 'in progress' or 'completed'." });
  }

  const jobs = readJobs();
  const jobIndex = jobs.findIndex((job) => job.id === req.params.id);

  if (jobIndex === -1) {
    return res.status(404).json({ message: "Job not found." });
  }

  jobs[jobIndex].status = nextStatus;
  jobs[jobIndex].updatedAt = new Date().toISOString();
  writeJobs(jobs);

  res.json(jobs[jobIndex]);
});

app.listen(PORT, () => {
  console.log(`Customer Intake Pro is running on http://localhost:${PORT}`);
});
