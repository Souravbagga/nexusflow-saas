/** A person's name for display, falling back to their email. */
export function displayName(person: { fullName: string; email: string }): string {
  return person.fullName.trim() || person.email;
}
