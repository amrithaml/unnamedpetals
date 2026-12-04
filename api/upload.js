// Issues short-lived upload tokens so the admin can send photos and videos straight to Blob.
const { handleUpload } = require('@vercel/blob/client');
const { checkPasscode } = require('./_content');

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'POST') { res.statusCode = 405; return res.end('{}'); }
  try {
    let body = req.body; if (typeof body === 'string') body = JSON.parse(body);
    const out = await handleUpload({
      body, request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        if (!checkPasscode(clientPayload)) throw new Error('Not allowed');
        return {
          allowedContentTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'],
          maximumSizeInBytes: 200 * 1024 * 1024,
          addRandomSuffix: true
        };
      }
    });
    res.end(JSON.stringify(out));
  } catch (e) { res.statusCode = 400; res.end(JSON.stringify({ error: e.message || 'Upload failed' })); }
};
