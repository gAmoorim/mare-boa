const crypto = require('crypto');

const iguais = (a, b) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

function middlewareSegredoJob(req, res, next) {
  const jobSecret = process.env.JOB_SECRET;
  const cronSecret = process.env.CRON_SECRET;
  const headerJob = req.get('x-job-secret');
  const headerAuth = req.get('authorization');

  const okJob = jobSecret && headerJob && iguais(headerJob, jobSecret);
  const okCron = cronSecret && headerAuth && iguais(headerAuth, `Bearer ${cronSecret}`);

  if (okJob || okCron) return next();
  return res.status(401).json({ erro: 'Não autorizado' });
}

module.exports = { middlewareSegredoJob };