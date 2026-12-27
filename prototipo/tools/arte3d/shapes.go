package main

import "math"

// Pen monta formas em um sistema de eixos. As caixas ficam apoiadas em z=0 e centradas em x e y.
type Pen struct {
	S *Scene
	F Frame
}

func (p Pen) At(x, y, z float64) Pen { p.F = p.F.At(x, y, z); return p }
func (p Pen) Rz(d float64) Pen       { p.F = p.F.Rz(d); return p }
func (p Pen) Rx(d float64) Pen       { p.F = p.F.Rx(d); return p }
func (p Pen) Ry(d float64) Pen       { p.F = p.F.Ry(d); return p }

// New separa o contorno do que vem a seguir.
func (p Pen) New() Pen { p.S.ID++; return p }

func (p Pen) convex(m *Mat, lo, hi, size V, pl []Plane) {
	p.S.add(Prim{F: p.F, S: size, Kind: Convex, Clip: pl, M: m}, lo, hi)
}
func (p Pen) Box(w, d, h float64, m *Mat) {
	p.New().convex(m, V{-w / 2, -d / 2, 0}, V{w / 2, d / 2, h}, V{w, d, h}, []Plane{
		{V{1, 0, 0}, w / 2}, {V{-1, 0, 0}, w / 2}, {V{0, 1, 0}, d / 2}, {V{0, -1, 0}, d / 2}, {V{0, 0, 1}, h}, {V{0, 0, -1}, 0}})
}

// Taper é uma caixa que afina (ou abre) até w2 × d2 no topo.
func (p Pen) Taper(w, d, w2, d2, h float64, m *Mat) {
	a, b := V{h, 0, (w - w2) / 2}.Norm(), V{0, h, (d - d2) / 2}.Norm()
	W, D := math.Max(w, w2)/2, math.Max(d, d2)/2
	p.New().convex(m, V{-W, -D, 0}, V{W, D, h}, V{w, d, h}, []Plane{
		{a, a.X * w / 2}, {V{-a.X, 0, a.Z}, a.X * w / 2}, {b, b.Y * d / 2}, {V{0, -b.Y, b.Z}, b.Y * d / 2}, {V{0, 0, 1}, h}, {V{0, 0, -1}, 0}})
}

// Poly é um polígono convexo no plano XZ (anti-horário), com espessura d em y.
func (p Pen) Poly(d float64, m *Mat, pts ...[2]float64) {
	pl := []Plane{{V{0, 1, 0}, d / 2}, {V{0, -1, 0}, d / 2}}
	lo, hi := V{1e9, -d / 2, 1e9}, V{-1e9, d / 2, -1e9}
	for i, a := range pts {
		b := pts[(i+1)%len(pts)]
		n := V{b[1] - a[1], 0, a[0] - b[0]}.Norm()
		pl = append(pl, Plane{n, n.X*a[0] + n.Z*a[1]})
		lo, hi = min3(lo, V{a[0], lo.Y, a[1]}), max3(hi, V{a[0], hi.Y, a[1]})
	}
	p.New().convex(m, lo, hi, hi.Sub(lo), pl)
}

// Arch é um vão com topo redondo (point=1) ou gótico (point>1).
func (p Pen) Arch(w, h, d, point float64, m *Mat) {
	pts := [][2]float64{{-w / 2, 0}, {w / 2, 0}}
	base := h - w/2*point
	for i := 0; i <= 8; i++ {
		a := math.Pi * float64(i) / 8
		x := math.Cos(a) * w / 2
		z := math.Sin(a)
		if point > 1 {
			z = math.Pow(1-math.Abs(x)/(w/2), .62)
		}
		pts = append(pts, [2]float64{x, base + z*w/2*point})
	}
	p.Poly(d, m, pts...)
}
func (p Pen) Ball(rx, ry, rz float64, m *Mat, clip ...Plane) {
	p.New().S.add(Prim{F: p.F, S: V{rx, ry, rz}, Kind: Ball, Clip: clip, M: m}, V{-rx, -ry, -rz}, V{rx, ry, rz})
}
func (p Pen) Cone(r0, r1, h float64, m *Mat, clip ...Plane) { p.Oval(r0, r0, r1/r0, h, m, clip...) }
func (p Pen) Oval(rx, ry, top, h float64, m *Mat, clip ...Plane) {
	k := math.Max(1, top)
	p.New().S.add(Prim{F: p.F, S: V{rx, ry, h}, R1: top, Kind: Cone, Clip: clip, M: m}, V{-rx * k, -ry * k, 0}, V{rx * k, ry * k, h})
}

// Rod liga dois pontos.
func (p Pen) Rod(a, b V, r0, r1 float64, m *Mat) {
	f, l := p.F.Along(a, b)
	Pen{p.S, f}.Cone(r0, r1, l, m)
}

// Ring é um anel de n blocos.
func (p Pen) Ring(r, width, h float64, n int, m *Mat) {
	for i := 0; i < n; i++ {
		a := 360 / float64(n) * float64(i)
		l := 2 * (r + width/2) * math.Tan(math.Pi/float64(n))
		p.Rz(a).At(0, r, 0).Box(l*.985, width, h, m)
	}
}

// Field é uma forma dada pela distância até a superfície, dentro de uma caixa de meio-tamanho s.
func (p Pen) Field(s V, m *Mat, d func(V) float64) {
	p.New().S.add(Prim{F: p.F, S: s, Kind: Field, Dist: d, M: m}, s.Mul(-1), s)
}

// Gable é um telhado de duas águas com a cumeeira em x. w é o comprimento, d a largura que cobre.
func (p Pen) Gable(w, d, rise, over float64, m, ridge *Mat) {
	run := d/2 + over
	fall := rise * over / (d / 2)
	l := math.Hypot(run, rise+fall)
	tilt := math.Atan2(rise+fall, run) * 180 / math.Pi
	for _, side := range []float64{0, 180} {
		p.Rz(side).At(0, 0, rise).Rx(-tilt).At(0, l/2, 0).Box(w+over*2, l, 5, m)
	}
	p.At(0, 0, rise+1).Box(w+over*2+3, 8, 6, ridge)
}

// GableWall fecha a ponta do telhado, virada para x.
func (p Pen) GableWall(d, rise, thick float64, m *Mat) {
	p.Rz(90).Poly(thick, m, [2]float64{-d / 2, 0}, [2]float64{d / 2, 0}, [2]float64{0, rise})
}

// Crenels põe ameias ao longo de x.
func (p Pen) Crenels(l, d, size float64, m *Mat) {
	n := int(l / (size * 1.9))
	for i := 0; i < n; i++ {
		p.At((float64(i)+.5)*l/float64(n)-l/2, 0, 0).Box(size, d, size*.95, m)
	}
}
func (p Pen) CrenelRing(r, d, size float64, n int, m *Mat) {
	for i := 0; i < n; i++ {
		p.Rz(360/float64(n)*float64(i)).At(0, r, 0).Box(size, d, size, m)
	}
}
