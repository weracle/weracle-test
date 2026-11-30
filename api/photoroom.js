const https = require('https');

const PHOTOROOM_KEY = process.env.PHOTOROOM_API_KEY || 'sk_pr_default_78544789e722d555e5cb6ed55c5baf192107a090';

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization, x-api-key'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const proxyReq = https.request({
      hostname: 'image-api.photoroom.com',
      path: '/v2/edit',
      method: 'POST',
      headers: {
        'x-api-key': PHOTOROOM_KEY,
        'Content-Type': req.headers['content-type'],
        'Content-Length': req.headers['content-length']
      }
    }, (proxyRes) => {
      res.writeHead(proxyRes.statusCode, proxyRes.headers);
      proxyRes.pipe(res);
    });

    proxyReq.on('error', (err) => {
      console.error('Photoroom Proxy Error:', err);
      res.status(500).json({ error: err.message });
    });

    req.pipe(proxyReq);
  } catch (err) {
    console.error('Serverless Handler Error:', err);
    res.status(500).json({ error: err.message });
  }
};
