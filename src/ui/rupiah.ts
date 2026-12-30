const angka = new Intl.NumberFormat('id-ID')

export const rupiah = (n: number) => `${n < 0 ? '-' : ''}Rp${angka.format(Math.abs(n))}`
