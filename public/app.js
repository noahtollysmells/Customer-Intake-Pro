const intakeForm = document.getElementById("intakeForm");
const formMessage = document.getElementById("formMessage");
const jobsContainer = document.getElementById("jobsContainer");
const searchInput = document.getElementById("searchInput");

let searchDebounceTimer;

function formatDate(value) {
  const date = new Date(value);
  return date.toLocaleString();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function jobCardTemplate(job) {
  const statusClass = job.status === "completed" ? "completed" : "in-progress";
  const statusBadgeClass = job.status === "completed" ? "good" : "warn";
  const labelledText = job.labelled ? "Yes" : "No";
  const invoiceText = job.invoiceNumber ? escapeHtml(job.invoiceNumber) : "N/A";

  return `
    <article class="job-card">
      <div class="job-head">
        <div class="job-name">${escapeHtml(job.name)}</div>
        <div class="job-date">${formatDate(job.createdAt)}</div>
      </div>

      <p class="meta"><strong>Phone:</strong> ${escapeHtml(job.phone)}</p>
      <p class="meta"><strong>Email:</strong> ${escapeHtml(job.email)}</p>
      <p class="meta"><strong>Dropped Off:</strong> ${escapeHtml(job.droppedOffItem)}</p>
      <p class="meta"><strong>Job:</strong> ${escapeHtml(job.jobDescription)}</p>
      <p class="meta"><strong>Labelled:</strong> ${labelledText}</p>
      <p class="meta"><strong>Invoice:</strong> ${invoiceText}</p>

      <div>
        <span class="badge ${statusBadgeClass}">${escapeHtml(job.status)}</span>
      </div>
      <div class="progress-shell" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${job.status === "completed" ? 100 : 52}">
        <div class="progress-fill ${statusClass}"></div>
      </div>

      <button class="secondary" data-id="${job.id}" data-next-status="${job.status === "completed" ? "in progress" : "completed"}">
        Mark as ${job.status === "completed" ? "In Progress" : "Completed"}
      </button>
    </article>
  `;
}

async function fetchJobs(query = "") {
  const url = query ? `/api/jobs?query=${encodeURIComponent(query)}` : "/api/jobs";
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Failed to load jobs.");
  }

  return response.json();
}

function renderJobs(jobs) {
  if (!jobs.length) {
    jobsContainer.innerHTML = '<div class="empty">No jobs found. Add one above to get started.</div>';
    return;
  }

  jobsContainer.innerHTML = jobs.map((job) => jobCardTemplate(job)).join("");
}

async function refreshJobs() {
  try {
    const jobs = await fetchJobs(searchInput.value.trim());
    renderJobs(jobs);
  } catch (error) {
    jobsContainer.innerHTML = `<div class="empty">${escapeHtml(error.message)}</div>`;
  }
}

intakeForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  formMessage.textContent = "Saving...";

  const formData = new FormData(intakeForm);
  const payload = {
    name: formData.get("name"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    droppedOffItem: formData.get("droppedOffItem"),
    jobDescription: formData.get("jobDescription"),
    labelled: formData.get("labelled") === "on",
    invoiceNumber: formData.get("invoiceNumber")
  };

  try {
    const response = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const body = await response.json();
    if (!response.ok) {
      throw new Error(body.message || "Failed to save job.");
    }

    intakeForm.reset();
    formMessage.textContent = "Saved successfully.";
    await refreshJobs();
  } catch (error) {
    formMessage.textContent = error.message;
  }
});

jobsContainer.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-id]");
  if (!button) {
    return;
  }

  const id = button.getAttribute("data-id");
  const status = button.getAttribute("data-next-status");

  try {
    const response = await fetch(`/api/jobs/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });

    const body = await response.json();
    if (!response.ok) {
      throw new Error(body.message || "Failed to update status.");
    }

    await refreshJobs();
  } catch (error) {
    formMessage.textContent = error.message;
  }
});

searchInput.addEventListener("input", () => {
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => {
    refreshJobs();
  }, 220);
});

refreshJobs();
