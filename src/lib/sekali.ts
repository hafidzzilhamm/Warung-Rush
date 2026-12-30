/** Bikin sekali, lalu dipakai terus. Buat model yang datang dan pergi supaya memorinya tidak menumpuk. */
export function sekali<T>(buat: () => T) {
  let hasil: T | undefined
  return () => (hasil ??= buat())
}

/** Sama, tapi satu hasil untuk tiap kunci. Kuncinya harus dari daftar yang terbatas. */
export function sekaliPer<T>(buat: (kunci: string) => T) {
  const hasil = new Map<string, T>()
  return (kunci: string) => {
    let h = hasil.get(kunci)
    if (h === undefined) hasil.set(kunci, (h = buat(kunci)))
    return h
  }
}
