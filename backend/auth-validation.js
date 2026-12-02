export function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function validateRegistration({ name, email, password }) {
  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 120) {
    return "O nome deve ter entre 2 e 120 caracteres.";
  }

  if (
    typeof email !== "string" ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return "Informe um endereço de e-mail válido.";
  }

  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return "A senha deve ter pelo menos 8 caracteres e no máximo 72 bytes.";
  }

  return null;
}

export function validateLogin({ email, password }) {
  if (
    typeof email !== "string" ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return "Informe um endereço de e-mail válido.";
  }

  if (
    typeof password !== "string" ||
    password.length === 0 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return "Informe uma senha válida de até 72 bytes.";
  }

  return null;
}
