import http from 'node:http';
import { parseSkillSpec, scanSkillSecurity } from '../../core/src/index.js';
import { OFFICIAL_CATALOG } from './catalog.js';

const PORT = process.env.PORT || 3800;

const server = http.createServer((req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  // GET /v1/health
  if (url.pathname === '/v1/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', service: 'SkillHub Registry API', version: '1.0.0' }));
    return;
  }

  // GET /v1/skills
  if (url.pathname === '/v1/skills' && req.method === 'GET') {
    const query = (url.searchParams.get('q') || '').toLowerCase();
    const tag = url.searchParams.get('tag');

    const skills = Object.entries(OFFICIAL_CATALOG)
      .map(([id, content]) => parseSkillSpec(content))
      .filter(spec => {
        const matchesQuery = !query || spec.name.toLowerCase().includes(query) || spec.description.toLowerCase().includes(query);
        const matchesTag = !tag || (spec.tags && spec.tags.includes(tag));
        return matchesQuery && matchesTag;
      });

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ total: skills.length, skills }));
    return;
  }

  // GET /v1/skills/:name
  const skillMatch = url.pathname.match(/^\/v1\/skills\/([a-zA-Z0-9_-]+)$/);
  if (skillMatch && req.method === 'GET') {
    const name = skillMatch[1];
    const rawContent = OFFICIAL_CATALOG[name];

    if (!rawContent) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: `Skill '${name}' not found` }));
      return;
    }

    const spec = parseSkillSpec(rawContent);
    const security = scanSkillSecurity(spec);

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ spec, rawContent, security }));
    return;
  }

  // POST /v1/audit
  if (url.pathname === '/v1/audit' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const { content } = JSON.parse(body);
        const spec = parseSkillSpec(content);
        const security = scanSkillSecurity(spec);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ spec, security }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON payload' }));
      }
    });
    return;
  }

  // 404 Fallback
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Endpoint not found' }));
});

server.listen(PORT, () => {
  console.log(`🚀 SkillHub Registry API listening on http://localhost:${PORT}`);
});
