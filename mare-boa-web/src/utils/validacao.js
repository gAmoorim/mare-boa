const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const emailOk = (v) => EMAIL.test(v.trim()) && v.trim().length <= 150;
// A API limita a senha a 72 bytes (limite do bcrypt)
export const senhaOk = (v) => v.length >= 8 && new TextEncoder().encode(v).length <= 72;
export const MSG_SENHA = 'A senha deve ter de 8 a 72 caracteres';