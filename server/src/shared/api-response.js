/**
 * @param {unknown} data
 * @param {Record<string, unknown>} [meta]
 */
export function successResponse(data, meta = {}) {
  return { success: true, data, meta };
}
