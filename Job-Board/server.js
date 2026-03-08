const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = process.env.PORT || 3000;
const STATIC_DIR = __dirname;

const jobs = [
  {
    id: 1,
    title: 'Frontend Developer',
    company: 'BlueNova Labs',
    location: 'Bengaluru',
    type: 'Full-time',
    salary: '8-12 LPA',
    postedAt: '2026-03-01',
    description: 'Build responsive interfaces and collaborate with backend teams.'
  },
  {
    id: 2,
    title: 'Node.js Backend Engineer',
    company: 'ScaleBit',
    location: 'Remote',
    type: 'Full-time',
    salary: '10-16 LPA',
    postedAt: '2026-03-03',
    description: 'Design APIs, secure auth flows, and optimize server performance.'
  },
  {
    id: 3,
    title: 'UI/UX Designer',
    company: 'PixelForge Studio',
    location: 'Delhi',
    type: 'Contract',
    salary: '5-8 LPA',
    postedAt: '2026-03-05',
    description: 'Create design systems and improve user journeys with research.'
  }
];

const applications = [];
const notifications = [
  { id: 1, message: 'Welcome! Your account setup is complete.' }
];

const users = [
  { id: 1, role: 'employer', email: 'employer@example.com', password: '123456' },
  { id: 2, role: 'candidate', email: 'candidate@example.com', password: '123456' }
];

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

function getCommonHeaders(extra = {}) {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    ...extra
  };
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, getCommonHeaders({ 'Content-Type': 'application/json; charset=utf-8' }));
  res.end(JSON.stringify(data));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 1e6) {
        req.destroy();
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (err) {
        reject(new Error('Invalid JSON'));
      }
    });
  });
}

function serveStaticFile(reqPath, res) {
  const targetPath = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
  const safePath = path.normalize(targetPath).replace(/^(\.\.(\/|\\|$))+/, '');
  const fullPath = path.join(STATIC_DIR, safePath);

  if (!fullPath.startsWith(STATIC_DIR)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      if (reqPath === '/') {
        sendJson(res, 500, { error: 'index.html not found' });
      } else {
        sendJson(res, 404, { error: 'Not found' });
      }
      return;
    }

    const ext = path.extname(fullPath);
    res.writeHead(200, getCommonHeaders({ 'Content-Type': contentTypes[ext] || 'application/octet-stream' }));
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, getCommonHeaders());
    return res.end();
  }

  if (req.method === 'GET' && parsedUrl.pathname === '/api/jobs') {
    const q = (parsedUrl.searchParams.get('q') || '').toLowerCase().trim();
    const filtered = q
      ? jobs.filter(job =>
          [job.title, job.company, job.location, job.type, job.description].some(field =>
            String(field).toLowerCase().includes(q)
          )
        )
      : jobs;
    return sendJson(res, 200, filtered);
  }

  if (req.method === 'GET' && parsedUrl.pathname.startsWith('/api/jobs/')) {
    const id = Number(parsedUrl.pathname.split('/').pop());
    const job = jobs.find(item => item.id === id);
    if (!job) return sendJson(res, 404, { error: 'Job not found' });
    return sendJson(res, 200, job);
  }

  if (req.method === 'POST' && parsedUrl.pathname === '/api/jobs') {
    try {
      const body = await parseBody(req);
      const required = ['title', 'company', 'location', 'type', 'salary', 'description'];
      const missing = required.find(key => !body[key]);
      if (missing) return sendJson(res, 400, { error: `Missing field: ${missing}` });

      const newJob = {
        id: jobs.length ? jobs[jobs.length - 1].id + 1 : 1,
        title: body.title,
        company: body.company,
        location: body.location,
        type: body.type,
        salary: body.salary,
        description: body.description,
        postedAt: new Date().toISOString().slice(0, 10)
      };

      jobs.unshift(newJob);
      notifications.unshift({ id: Date.now(), message: `New job posted: ${newJob.title}` });
      return sendJson(res, 201, newJob);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (req.method === 'POST' && parsedUrl.pathname === '/api/applications') {
    try {
      const body = await parseBody(req);
      const required = ['name', 'email', 'jobId'];
      const missing = required.find(key => !body[key]);
      if (missing) return sendJson(res, 400, { error: `Missing field: ${missing}` });

      const job = jobs.find(item => item.id === Number(body.jobId));
      if (!job) return sendJson(res, 404, { error: 'Job not found' });

      const newApplication = {
        id: applications.length + 1,
        name: body.name,
        email: body.email,
        jobId: Number(body.jobId),
        resumeFileName: body.resumeFileName || 'not_uploaded.pdf',
        status: 'Submitted',
        submittedAt: new Date().toISOString()
      };

      applications.unshift(newApplication);
      notifications.unshift({ id: Date.now(), message: `Application submitted for ${job.title}` });
      return sendJson(res, 201, newApplication);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (req.method === 'GET' && parsedUrl.pathname === '/api/applications') {
    return sendJson(res, 200, applications);
  }

  if (req.method === 'POST' && parsedUrl.pathname === '/api/login') {
    try {
      const body = await parseBody(req);
      const user = users.find(u => u.email === body.email && u.password === body.password);
      if (!user) return sendJson(res, 401, { error: 'Invalid credentials' });
      return sendJson(res, 200, {
        message: 'Login successful',
        user: { id: user.id, role: user.role, email: user.email }
      });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (req.method === 'GET' && parsedUrl.pathname === '/api/notifications') {
    return sendJson(res, 200, notifications.slice(0, 15));
  }

  if (req.method === 'GET' && parsedUrl.pathname === '/api/health') {
    return sendJson(res, 200, { status: 'ok', date: new Date().toISOString() });
  }

  serveStaticFile(parsedUrl.pathname, res);
});

server.listen(PORT, () => {
  console.log(`Simple Job Board running at http://localhost:${PORT}`);
});
