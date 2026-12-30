/** Sudah waktunya menggambar lagi? `t` dan `lalu` dalam milidetik, dari requestAnimationFrame. */
export const waktunyaGambar = (t: number, lalu: number, batas: number) =>
  // Dikasih longgar sedikit karena waktu dari browser goyang. Di 144 Hz jatuhnya rata tiap tiga kali layar menyala, jadi 48.
  t - lalu >= 1000 / (batas * 1.1) - 1
