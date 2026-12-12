/** Audio APIs decode the default international alphabet in Phase 6.2. */
export function rejectTextProfileOption(options: unknown): void {
  if (options !== null && typeof options === 'object' && Object.hasOwn(options, 'profile')) {
    throw new RangeError(
      'Audio APIs do not support text profiles; use encode() or decode() with the selected profile'
    );
  }
}
