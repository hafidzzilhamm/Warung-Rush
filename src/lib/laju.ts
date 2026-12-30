/** Sudah waktunya menggambar lagi? `t` dan `lalu` dalam milidetik, dari requestAnimationFrame. */
export const waktunyaGambar = (t: number, lalu: number, batas: number) =>
  // Boleh lewat 20% dari batas, supaya di 144 Hz jatuhnya rata tiap dua kali layar menyala, bukan selang-seling 2 dan 3.
  t - lalu >= 1000 / (batas * 1.2) - 1
