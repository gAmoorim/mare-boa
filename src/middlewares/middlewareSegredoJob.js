const crypto = require('crypto');

function middlewareSegredoJob(req, res, next) {
  const segredo = process.env.JOB_SECRET;
  const recebido = req.get('x-job-secret');

  if (!segredo || !recebido) {
    return res.status(401).json({ erro: 'Não autorizado' });
  }

  const a = Buffer.from(recebido);
  const b = Buffer.from(segredo);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ erro: 'Não autorizado' });
  }

  next();
}

module.exports = { middlewareSegredoJob };