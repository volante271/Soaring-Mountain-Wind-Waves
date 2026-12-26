/** Komplexní 2D FFT (radix-2) na místě. inverse = true dělí N². */
export class FFT2 {
    private cos: Float64Array;
    private sin: Float64Array;
    private rev: Uint32Array;
    private br: Float64Array;
    private bi: Float64Array;

    constructor(readonly n: number) {
        if (n < 2 || n & (n - 1)) {
            throw new Error('Velikost FFT musí být mocnina 2');
        }
        this.cos = new Float64Array(n / 2);
        this.sin = new Float64Array(n / 2);
        for (let i = 0; i < n / 2; i++) {
            this.cos[i] = Math.cos((2 * Math.PI * i) / n);
            this.sin[i] = Math.sin((2 * Math.PI * i) / n);
        }
        this.rev = new Uint32Array(n);
        const bits = Math.log2(n);
        for (let i = 0; i < n; i++) {
            let r = 0;
            for (let b = 0; b < bits; b++) {
                r |= ((i >> b) & 1) << (bits - 1 - b);
            }
            this.rev[i] = r;
        }
        this.br = new Float64Array(n);
        this.bi = new Float64Array(n);
    }

    private line(sign: number) {
        const { n, br, bi, cos, sin } = this;
        for (let size = 2; size <= n; size <<= 1) {
            const half = size >> 1;
            const step = n / size;
            for (let s = 0; s < n; s += size) {
                for (let j = 0, t = 0; j < half; j++, t += step) {
                    const wr = cos[t];
                    const wi = sign * sin[t];
                    const a = s + j;
                    const b = a + half;
                    const xr = br[b] * wr - bi[b] * wi;
                    const xi = br[b] * wi + bi[b] * wr;
                    br[b] = br[a] - xr;
                    bi[b] = bi[a] - xi;
                    br[a] += xr;
                    bi[a] += xi;
                }
            }
        }
    }

    transform(re: Float64Array, im: Float64Array, inverse = false) {
        const { n, rev, br, bi } = this;
        const sign = inverse ? 1 : -1;
        const scale = inverse ? 1 / n : 1;
        for (let pass = 0; pass < 2; pass++) {
            const stride = pass === 0 ? 1 : n;
            const next = pass === 0 ? n : 1;
            for (let r = 0; r < n; r++) {
                const o = r * next;
                for (let i = 0; i < n; i++) {
                    br[rev[i]] = re[o + i * stride];
                    bi[rev[i]] = im[o + i * stride];
                }
                this.line(sign);
                for (let i = 0; i < n; i++) {
                    re[o + i * stride] = br[i] * scale;
                    im[o + i * stride] = bi[i] * scale;
                }
            }
        }
    }
}
