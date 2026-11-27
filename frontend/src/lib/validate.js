// Client-side validation mirrors the server rules (express-validator) so users get instant feedback.
const EMAIL = /^\S+@\S+\.\S+$/

export const rules = {
  firstname: (v) => (v.trim().length >= 2 && v.trim().length <= 40 ? '' : 'Enter your first name (2-40 characters)'),
  lastname: (v) => (v.trim().length <= 40 ? '' : 'Last name is too long'),
  email: (v) => (EMAIL.test(v.trim()) ? '' : 'Enter a valid email address'),
  phone: (v) => (!v.trim() || /^[0-9+()\-\s]{7,20}$/.test(v.trim()) ? '' : 'Enter a valid phone number'),
  password: (v) => {
    if (v.length < 8) return 'Use at least 8 characters'
    if (v.length > 72) return 'Password is too long (max 72)'
    if (!/[A-Za-z]/.test(v)) return 'Add at least one letter'
    if (!/\d/.test(v)) return 'Add at least one number'
    return ''
  },
  color: (v) => (v.trim().length >= 3 && v.trim().length <= 30 ? '' : 'Enter the vehicle colour'),
  plate: (v) => (v.trim().length >= 3 && v.trim().length <= 20 ? '' : 'Enter a valid number plate'),
}

/** Run a map of field -> rule over `values`, returning only the fields that failed. */
export function validate(values, fields) {
  const errors = {}
  fields.forEach((f) => {
    const msg = rules[f] ? rules[f](values[f] ?? '') : ''
    if (msg) errors[f] = msg
  })
  return errors
}
