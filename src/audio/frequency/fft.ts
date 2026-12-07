/** In-place radix-2 complex FFT. Internal implementation; arrays must have equal power-of-two length. */
export function fft(real: Float64Array, imag: Float64Array): void {
  const n = real.length;
  if (n !== imag.length || n < 2 || (n & (n - 1)) !== 0) throw new RangeError('FFT length must be a power of two');
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) { j ^= bit; bit >>= 1; }
    j ^= bit;
    if (i < j) {
      const a = real[i]!; real[i] = real[j]!; real[j] = a;
      const b = imag[i]!; imag[i] = imag[j]!; imag[j] = b;
    }
  }
  for (let size = 2; size <= n; size *= 2) {
    const angle = -2 * Math.PI / size;
    const stepReal = Math.cos(angle), stepImag = Math.sin(angle);
    for (let start = 0; start < n; start += size) {
      let wr = 1, wi = 0;
      for (let j = 0; j < size / 2; j++) {
        const a = start + j, b = a + size / 2;
        const tr = wr * real[b]! - wi * imag[b]!;
        const ti = wr * imag[b]! + wi * real[b]!;
        real[b] = real[a]! - tr; imag[b] = imag[a]! - ti;
        real[a] = real[a]! + tr; imag[a] = imag[a]! + ti;
        const next = wr * stepReal - wi * stepImag;
        wi = wr * stepImag + wi * stepReal; wr = next;
      }
    }
  }
}
