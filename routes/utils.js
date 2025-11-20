// Utilities
function validateCode(code) {
  return /^[A-Za-z0-9]{6,8}$/.test(code);
}

function genCode(len = 6) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

module.exports = {
    validateCode,
    genCode
};