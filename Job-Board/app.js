const views = document.querySelectorAll('.view');
const navButtons = document.querySelectorAll('button[data-view]');

const featuredJobs = document.getElementById('featuredJobs');
const jobsList = document.getElementById('jobsList');
const jobDetailCard = document.getElementById('jobDetailCard');
const applicationsList = document.getElementById('applicationsList');
const notificationsList = document.getElementById('notificationsList');

const API_ORIGINS = [...new Set([window.location.origin, 'http://localhost:3000'])];

async function apiFetch(path, options) {
  let lastError;
  for (const origin of API_ORIGINS) {
    const url = `${origin}${path}`;
    try {
      const res = await fetch(url, options);
      if (res.status !== 404) return res;
      lastError = new Error(`Endpoint not found at ${origin}`);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('API server not reachable');
}

function showView(viewId) {
  views.forEach(view => {
    view.classList.toggle('active', view.id === viewId);
  });

  if (viewId === 'candidate') loadApplications();
  if (viewId === 'notifications') loadNotifications();
}

navButtons.forEach(button => {
  button.addEventListener('click', () => showView(button.dataset.view));
});

function setMessage(id, text, ok = true) {
  const el = document.getElementById(id);
  el.textContent = text;
  el.className = `message ${ok ? 'ok' : 'error'}`;
}

function cardHTML(job, showDetails = true) {
  return `
    <div class="card">
      <h3>${job.title}</h3>
      <p><strong>ID:</strong> ${job.id}</p>
      <p><strong>Company:</strong> ${job.company}</p>
      <p><strong>Location:</strong> ${job.location}</p>
      <p><strong>Type:</strong> ${job.type}</p>
      <p><strong>Salary:</strong> ${job.salary}</p>
      <p><strong>Posted:</strong> ${job.postedAt}</p>
      ${showDetails ? `<button onclick="openJobDetail(${job.id})">View Detail</button>` : ''}
    </div>
  `;
}

async function fetchJobs(search = '') {
  const url = search ? `/api/jobs?q=${encodeURIComponent(search)}` : '/api/jobs';
  const res = await apiFetch(url);
  if (!res.ok) throw new Error('Unable to load jobs');
  return res.json();
}

async function loadJobs(search = '') {
  try {
    const jobs = await fetchJobs(search);
    jobsList.innerHTML = jobs.length
      ? jobs.map(job => cardHTML(job, true)).join('')
      : '<p>No jobs found.</p>';

    featuredJobs.innerHTML = jobs.slice(0, 2).map(job => cardHTML(job, true)).join('');
  } catch (err) {
    jobsList.innerHTML = `<p>${err.message}</p>`;
    featuredJobs.innerHTML = '<p>Could not load featured jobs.</p>';
  }
}

window.openJobDetail = async function (jobId) {
  const res = await apiFetch(`/api/jobs/${jobId}`);
  if (!res.ok) {
    jobDetailCard.innerHTML = '<p>Job not found.</p>';
  } else {
    const job = await res.json();
    jobDetailCard.innerHTML = `
      <h3>${job.title}</h3>
      <p><strong>Company:</strong> ${job.company}</p>
      <p><strong>Location:</strong> ${job.location}</p>
      <p><strong>Type:</strong> ${job.type}</p>
      <p><strong>Salary:</strong> ${job.salary}</p>
      <p><strong>Description:</strong> ${job.description}</p>
    `;
  }

  showView('job-detail');
};

document.getElementById('searchBtn').addEventListener('click', () => {
  const q = document.getElementById('searchInput').value.trim();
  loadJobs(q);
});

document.getElementById('postJobForm').addEventListener('submit', async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target).entries());

  const res = await apiFetch('/api/jobs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const payload = await res.json();

  if (!res.ok) {
    setMessage('employerMessage', payload.error || 'Could not post job', false);
    return;
  }

  setMessage('employerMessage', 'Job posted successfully.');
  e.target.reset();
  loadJobs();
});

document.getElementById('applyForm').addEventListener('submit', async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target).entries());

  const res = await apiFetch('/api/applications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const payload = await res.json();

  if (!res.ok) {
    setMessage('candidateMessage', payload.error || 'Application failed', false);
    return;
  }

  setMessage('candidateMessage', 'Application submitted successfully.');
  e.target.reset();
  loadApplications();
});

document.getElementById('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target).entries());

  const res = await apiFetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const payload = await res.json();

  if (!res.ok) {
    setMessage('loginMessage', payload.error || 'Login failed', false);
    return;
  }

  setMessage('loginMessage', `Logged in as ${payload.user.role}.`);
  e.target.reset();
});

async function loadApplications() {
  const res = await apiFetch('/api/applications');
  const data = await res.json();
  applicationsList.innerHTML = data.length
    ? data
        .map(
          item => `
      <div class="card">
        <h4>Application #${item.id}</h4>
        <p><strong>Name:</strong> ${item.name}</p>
        <p><strong>Email:</strong> ${item.email}</p>
        <p><strong>Job ID:</strong> ${item.jobId}</p>
        <p><strong>Resume:</strong> ${item.resumeFileName}</p>
        <p><strong>Status:</strong> ${item.status}</p>
      </div>
    `
        )
        .join('')
    : '<p>No applications yet.</p>';
}

async function loadNotifications() {
  const res = await apiFetch('/api/notifications');
  const data = await res.json();
  notificationsList.innerHTML = data.length
    ? data.map(n => `<div class="card"><p>${n.message}</p></div>`).join('')
    : '<p>No notifications.</p>';
}

loadJobs();
