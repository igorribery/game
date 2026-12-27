package main

import "math"

// V é ponto, direção ou cor.
type V struct{ X, Y, Z float64 }

func (a V) Add(b V) V             { return V{a.X + b.X, a.Y + b.Y, a.Z + b.Z} }
func (a V) Sub(b V) V             { return V{a.X - b.X, a.Y - b.Y, a.Z - b.Z} }
func (a V) Mul(s float64) V       { return V{a.X * s, a.Y * s, a.Z * s} }
func (a V) Times(b V) V           { return V{a.X * b.X, a.Y * b.Y, a.Z * b.Z} }
func (a V) Dot(b V) float64       { return a.X*b.X + a.Y*b.Y + a.Z*b.Z }
func (a V) Len() float64          { return math.Sqrt(a.Dot(a)) }
func (a V) Cross(b V) V           { return V{a.Y*b.Z - a.Z*b.Y, a.Z*b.X - a.X*b.Z, a.X*b.Y - a.Y*b.X} }
func (a V) Lerp(b V, t float64) V { return a.Mul(1 - t).Add(b.Mul(t)) }
func (a V) Norm() V {
	l := a.Len()
	if l == 0 {
		return V{0, 0, 1}
	}
	return a.Mul(1 / l)
}

func clamp(x, lo, hi float64) float64 { return math.Max(lo, math.Min(hi, x)) }
func smooth(a, b, x float64) float64 {
	t := clamp((x-a)/(b-a), 0, 1)
	return t * t * (3 - 2*t)
}
func rad(deg float64) float64 { return deg * math.Pi / 180 }

// hex lê "#rrggbb" e devolve a cor em luz linear (gama 2).
func hex(s string) V {
	n := func(i int) float64 {
		d := func(c byte) float64 {
			switch {
			case c >= 'a':
				return float64(c-'a') + 10
			case c >= 'A':
				return float64(c-'A') + 10
			}
			return float64(c - '0')
		}
		x := (d(s[i])*16 + d(s[i+1])) / 255
		return x * x
	}
	return V{n(1), n(3), n(5)}
}

// Frame é um sistema de eixos no mundo. Tudo é montado a partir dele.
type Frame struct{ O, A, B, C V }

var World = Frame{V{}, V{1, 0, 0}, V{0, 1, 0}, V{0, 0, 1}}

func (f Frame) P(p V) V { return f.O.Add(f.A.Mul(p.X)).Add(f.B.Mul(p.Y)).Add(f.C.Mul(p.Z)) }
func (f Frame) D(p V) V { return f.A.Mul(p.X).Add(f.B.Mul(p.Y)).Add(f.C.Mul(p.Z)) }
func (f Frame) Local(p V) V {
	q := p.Sub(f.O)
	return V{q.Dot(f.A), q.Dot(f.B), q.Dot(f.C)}
}
func (f Frame) LocalD(q V) V { return V{q.Dot(f.A), q.Dot(f.B), q.Dot(f.C)} }
func (f Frame) At(x, y, z float64) Frame {
	f.O = f.P(V{x, y, z})
	return f
}
func (f Frame) Rz(deg float64) Frame {
	s, c := math.Sincos(rad(deg))
	f.A, f.B = f.A.Mul(c).Add(f.B.Mul(s)), f.B.Mul(c).Sub(f.A.Mul(s))
	return f
}
func (f Frame) Rx(deg float64) Frame {
	s, c := math.Sincos(rad(deg))
	f.B, f.C = f.B.Mul(c).Add(f.C.Mul(s)), f.C.Mul(c).Sub(f.B.Mul(s))
	return f
}
func (f Frame) Ry(deg float64) Frame {
	s, c := math.Sincos(rad(deg))
	f.C, f.A = f.C.Mul(c).Add(f.A.Mul(s)), f.A.Mul(c).Sub(f.C.Mul(s))
	return f
}

// Along devolve um sistema em `a` com o eixo Z apontando para `b`.
func (f Frame) Along(a, b V) (Frame, float64) {
	d := b.Sub(a)
	l := d.Len()
	z := d.Norm()
	x := V{0, 1, 0}.Cross(z)
	if x.Len() < 1e-3 {
		x = V{1, 0, 0}
	}
	x = x.Norm()
	return Frame{f.P(a), f.D(x), f.D(z.Cross(x)), f.D(z)}, l
}

// ---------- ruído ----------
func hash(a, b, c int) float64 {
	h := uint32(a)*374761393 + uint32(b)*668265263 + uint32(c)*2147483647
	h = (h ^ (h >> 13)) * 1274126177
	h ^= h >> 16
	h *= 2654435769
	h ^= h >> 15
	return float64(h) / 4294967296
}
func noise(x, y float64, seed int) float64 {
	fx, fy := math.Floor(x), math.Floor(y)
	i, j := int(fx), int(fy)
	u, v := x-fx, y-fy
	u, v = u*u*(3-2*u), v*v*(3-2*v)
	return (hash(i, j, seed)*(1-u)+hash(i+1, j, seed)*u)*(1-v) + (hash(i, j+1, seed)*(1-u)+hash(i+1, j+1, seed)*u)*v
}
func fbm(x, y float64, seed int) float64 {
	return noise(x, y, seed)*.55 + noise(x*2.1, y*2.1, seed+1)*.3 + noise(x*4.3, y*4.3, seed+2)*.15
}

// voronoi devolve a distância à borda da célula e o número dela.
func voronoi(x, y float64, seed int) (edge, id float64) {
	i, j := int(math.Floor(x)), int(math.Floor(y))
	f1, f2 := 9.0, 9.0
	for a := -1; a <= 1; a++ {
		for b := -1; b <= 1; b++ {
			cx := float64(i+a) + .15 + .7*hash(i+a, j+b, seed)
			cy := float64(j+b) + .15 + .7*hash(i+a, j+b, seed+9)
			d := math.Hypot(cx-x, cy-y)
			if d < f1 {
				f1, f2, id = d, f1, hash(i+a, j+b, seed+5)
			} else if d < f2 {
				f2 = d
			}
		}
	}
	return f2 - f1, id
}
