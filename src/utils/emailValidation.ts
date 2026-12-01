export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/;

export function validateEmail(rawValue: string): string | null {
  const trimmed = rawValue.trim();

  if (!trimmed) {
    return 'Please enter your email address.';
  }

  if (trimmed.length < 5) {
    return 'Please enter a valid email address (for example, name@example.com).';
  }

  if (trimmed.length > 254) {
    return 'Email address is too long (maximum 254 characters).';
  }

  if (/\s/.test(trimmed)) {
    return 'Email addresses cannot contain spaces.';
  }

  const parts = trimmed.split('@');
  if (parts.length !== 2) {
    return 'Please enter a valid email address (for example, name@example.com).';
  }

  const [localPart, domainPart] = parts;
  if (
    !localPart ||
    !domainPart ||
    localPart.startsWith('.') ||
    localPart.endsWith('.') ||
    localPart.includes('..') ||
    domainPart.includes('..') ||
    !EMAIL_REGEX.test(trimmed)
  ) {
    return 'Please enter a valid email address (for example, name@example.com).';
  }

  const tld = domainPart.split('.').pop() ?? '';
  if (tld.length < 2) {
    return 'Please enter a valid email domain (for example, name@example.com).';
  }

  return null;
}

export function normalizeEmail(rawValue: string): string {
  return rawValue.trim().toLowerCase();
}
