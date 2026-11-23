/** Only a same-origin path is accepted after authentication. */
export function safeRedirectPath(value: string | null | undefined, fallback = '/admin') {
  return value &&
    /^\/(?!\/)/.test(value) &&
    !/[\\\u0000-\u0020\u007f]/.test(value) &&
    !/%(?:0[0-9a-f]|1[0-9a-f]|20|5c|7f)/i.test(value)
    ? value
    : fallback;
}
