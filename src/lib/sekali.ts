/** Bikin sekali, lalu dipakai terus. Buat model yang datang dan pergi supaya memorinya tidak menumpuk. */
export function sekali<T>(buat: () => T) {
  let hasil: T | undefined
  return () => (hasil ??= buat())
}
