// CA-33 on the real stack: a proxy on :4002 to the real API on :4000 that
// answers the preview of an invitation with the 503 problem of the API, and
// passes every other request through. A second `next start`, on :3002, has
// API_URL pointing here.
import http from 'node:http';

const TARGET = { host: 'localhost', port: 4000 };
const PREVIEW = '/api/v1/organizations/invitations/preview';

http
  .createServer((req, res) => {
    if (req.url.split('?')[0] === PREVIEW) {
      console.log(`503 ${req.method} ${req.url}`);
      req.resume();
      res.writeHead(503, { 'content-type': 'application/problem+json' });
      res.end(
        JSON.stringify({
          type: '/problems/service_unavailable',
          title: 'Service Unavailable',
          status: 503,
          detail: 'The service is not ready.',
        }),
      );
      return;
    }
    const upstream = http.request(
      { ...TARGET, method: req.method, path: req.url, headers: req.headers },
      (answer) => {
        res.writeHead(answer.statusCode, answer.headers);
        answer.pipe(res);
      },
    );
    upstream.on('error', () => {
      res.writeHead(502);
      res.end();
    });
    req.pipe(upstream);
  })
  .listen(4002, () => console.log('proxy on :4002'));
