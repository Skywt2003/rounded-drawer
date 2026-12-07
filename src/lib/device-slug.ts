export function deviceSlug(type: string) {
  return type.toLowerCase().replace(/-+/g, '-').replace(/-$/, '');
}
