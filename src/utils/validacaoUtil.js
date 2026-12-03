const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizarEmail = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : '');

const emailValido = (email) => EMAIL_REGEX.test(email) && email.length <= 72;

const senhaValida = (senha) =>
    typeof senha === 'string' && senha.length >= 8 && Buffer.byteLength(senha) <= 72;

module.exports = {
    normalizarEmail, 
    emailValido, 
    senhaValida
}