// সাইটের base path (GitHub Pages-এ রিপোজিটরির নাম) সহ লিংক তৈরি করে
const BASE = import.meta.env.BASE_URL.replace(/\/+$/, '');
export function u(path = '/'): string {
  const p = path.startsWith('/') ? path : '/' + path;
  return BASE + p;
}
