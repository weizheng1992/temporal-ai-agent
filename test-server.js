const http = require('http');
http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.url === '/get-conversation-history') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ messages: [{ actor: 'agent', response: { response: 'Hello from mock API!', next: 'continue' } }] }));
  } else {
    res.writeHead(404);
    res.end();
  }
}).listen(8000, () => console.log('Mock API running on 8000'));
