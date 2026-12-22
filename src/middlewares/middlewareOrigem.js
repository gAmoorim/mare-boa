const METODOS_SEGUROS = ['GET', 'HEAD', 'OPTIONS'];

// Defesa contra CSRF: pedidos que alteram dados e vêm de outro site são recusados.
// Clientes que não são navegadores (GitHub Actions, curl) não mandam Origin e passam.
function middlewareOrigem(req, res, next) {
  if (METODOS_SEGUROS.includes(req.method)) return next();

  const permitidas = (process.env.FRONTEND_URL || 'http://localhost:5173').split(',').map((s) => s.trim());
  const origem = req.get('origin');

  if (origem && !permitidas.includes(origem)) {
    return res.status(403).json({ erro: 'Origem não permitida' });
  }
  return next();
}

module.exports = { middlewareOrigem };