package main

import (
	"math"
	"runtime"
	"sort"
	"sync"
	"sync/atomic"
)

// Um traçador de raios pequeno: formas simples, sol com sombra, luz do céu com oclusão e contorno de pixel art.

type Kind uint8

const (
	Convex Kind = iota // corte de planos
	Ball
	Cone // também cilindro: raio 1 na base, R1 no topo, altura 1
	Field
)

type Plane struct {
	N V
	D float64
}

type Prim struct {
	F      Frame
	S      V // tamanho
	R1     float64
	Kind   Kind
	Clip   []Plane
	Dist   func(V) float64
	M      *Mat
	Seed   int
	ID     int32 // separa contornos
	Grp    int32
	Lo, Hi V
}

// Surf é o ponto atingido, em coordenadas da forma; o material preenche a cor.
type Surf struct {
	P, N, W, Size V
	Seed          int
	Col, Em       V
	H, Gloss      float64
}
type Mat struct {
	F       func(*Surf)
	Bump    float64
	Leaf    bool // contorno só onde há salto de profundidade
	Ghost   bool // não faz sombra
	NoLine  bool
	Through float64 // quanto de luz atravessa a folha
}

type Scene struct {
	Skip   int // soma à semente das formas seguintes, que vem da ordem delas
	Prims  []Prim
	ID     int32
	Grp    int32
	Lights []Lamp
	Ground func(o, d V) (float64, Surf, *Mat, bool)
	nodes  []node
	order  []int32
	Sun    V
	SunCol V
	Sky    V
}
type Lamp struct {
	P   V
	R   float64
	Col V
}
type node struct {
	lo, hi  V
	left, n int32
	right   int32
}

func min3(a, b V) V { return V{math.Min(a.X, b.X), math.Min(a.Y, b.Y), math.Min(a.Z, b.Z)} }
func max3(a, b V) V { return V{math.Max(a.X, b.X), math.Max(a.Y, b.Y), math.Max(a.Z, b.Z)} }

func (s *Scene) add(p Prim, lo, hi V) {
	p.Lo, p.Hi = V{1e9, 1e9, 1e9}, V{-1e9, -1e9, -1e9}
	for i := 0; i < 8; i++ {
		c := lo
		if i&1 > 0 {
			c.X = hi.X
		}
		if i&2 > 0 {
			c.Y = hi.Y
		}
		if i&4 > 0 {
			c.Z = hi.Z
		}
		w := p.F.P(c)
		p.Lo, p.Hi = min3(p.Lo, w), max3(p.Hi, w)
	}
	p.ID, p.Grp = s.ID, s.Grp
	if p.Seed == 0 {
		p.Seed = len(s.Prims) + s.Skip + 1
	}
	s.Prims = append(s.Prims, p)
}

func (s *Scene) Build() {
	s.order = make([]int32, len(s.Prims))
	for i := range s.order {
		s.order[i] = int32(i)
	}
	s.nodes = s.nodes[:0]
	if len(s.order) > 0 {
		s.split(0, len(s.order))
	}
}
func (s *Scene) split(a, b int) int32 {
	n := node{lo: V{1e9, 1e9, 1e9}, hi: V{-1e9, -1e9, -1e9}}
	clo, chi := n.lo, n.hi
	for _, i := range s.order[a:b] {
		p := &s.Prims[i]
		n.lo, n.hi = min3(n.lo, p.Lo), max3(n.hi, p.Hi)
		c := p.Lo.Add(p.Hi)
		clo, chi = min3(clo, c), max3(chi, c)
	}
	at := int32(len(s.nodes))
	s.nodes = append(s.nodes, n)
	if b-a <= 3 {
		s.nodes[at].left, s.nodes[at].n = int32(a), int32(b-a)
		return at
	}
	e := chi.Sub(clo)
	key := func(i int32) float64 { return s.Prims[i].Lo.X + s.Prims[i].Hi.X }
	if e.Y > e.X && e.Y > e.Z {
		key = func(i int32) float64 { return s.Prims[i].Lo.Y + s.Prims[i].Hi.Y }
	} else if e.Z > e.X {
		key = func(i int32) float64 { return s.Prims[i].Lo.Z + s.Prims[i].Hi.Z }
	}
	part := s.order[a:b]
	sort.Slice(part, func(i, j int) bool { return key(part[i]) < key(part[j]) })
	m := (a + b) / 2
	l := s.split(a, m)
	r := s.split(m, b)
	s.nodes[at].left, s.nodes[at].right = l, r
	return at
}

func slab(lo, hi, o, inv V, tmax float64) bool {
	t0, t1 := 0.0, tmax
	a, b := (lo.X-o.X)*inv.X, (hi.X-o.X)*inv.X
	if a > b {
		a, b = b, a
	}
	if a > t0 {
		t0 = a
	}
	if b < t1 {
		t1 = b
	}
	a, b = (lo.Y-o.Y)*inv.Y, (hi.Y-o.Y)*inv.Y
	if a > b {
		a, b = b, a
	}
	if a > t0 {
		t0 = a
	}
	if b < t1 {
		t1 = b
	}
	a, b = (lo.Z-o.Z)*inv.Z, (hi.Z-o.Z)*inv.Z
	if a > b {
		a, b = b, a
	}
	if a > t0 {
		t0 = a
	}
	if b < t1 {
		t1 = b
	}
	return t0 <= t1
}

// hit devolve a entrada do raio na forma e a normal, em coordenadas da forma.
func (p *Prim) hit(wo, wd V, tmax float64) (float64, V, bool) {
	o, d := p.F.Local(wo), p.F.LocalD(wd)
	t0, t1 := -1e18, 1e18
	var n V
	switch p.Kind {
	case Ball:
		so, sd := V{o.X / p.S.X, o.Y / p.S.Y, o.Z / p.S.Z}, V{d.X / p.S.X, d.Y / p.S.Y, d.Z / p.S.Z}
		a, b, c := sd.Dot(sd), so.Dot(sd), so.Dot(so)-1
		q := b*b - a*c
		if q < 0 {
			return 0, n, false
		}
		q = math.Sqrt(q)
		t0, t1 = (-b-q)/a, (-b+q)/a
		h := so.Add(sd.Mul(t0))
		n = V{h.X / p.S.X, h.Y / p.S.Y, h.Z / p.S.Z}
	case Cone:
		so, sd := V{o.X / p.S.X, o.Y / p.S.Y, o.Z / p.S.Z}, V{d.X / p.S.X, d.Y / p.S.Y, d.Z / p.S.Z}
		k := p.R1 - 1
		ro, rd := 1+k*so.Z, k*sd.Z
		a := sd.X*sd.X + sd.Y*sd.Y - rd*rd
		b := so.X*sd.X + so.Y*sd.Y - ro*rd
		c := so.X*so.X + so.Y*so.Y - ro*ro
		if sd.Z != 0 {
			u, v := -so.Z/sd.Z, (1-so.Z)/sd.Z
			m := V{0, 0, -1}
			if u > v {
				u, v, m = v, u, V{0, 0, 1}
			}
			t0, t1, n = u, v, m
		} else if so.Z < 0 || so.Z > 1 {
			return 0, n, false
		}
		side := func(t float64) V {
			h := so.Add(sd.Mul(t))
			return V{h.X / p.S.X, h.Y / p.S.Y, -k * (1 + k*h.Z) / p.S.Z}
		}
		q := b*b - a*c
		if math.Abs(a) < 1e-12 {
			a = 1e-12
		}
		if q < 0 {
			if a > 0 {
				return 0, n, false
			}
		} else {
			q = math.Sqrt(q)
			u, v := (-b-q)/a, (-b+q)/a
			if a > 0 {
				if u > t0 {
					t0, n = u, side(u)
				}
				t1 = math.Min(t1, v)
			} else { // raio mais íngreme que o lado do cone
				if u > v {
					u, v = v, u
				}
				if rd > 0 {
					if v > t0 {
						t0, n = v, side(v)
					}
				} else {
					t1 = math.Min(t1, u)
				}
			}
		}
	case Field:
		return p.march(o, d, tmax)
	}
	for i := range p.Clip {
		pl := &p.Clip[i]
		dn, dist := d.Dot(pl.N), pl.D-o.Dot(pl.N)
		if dn == 0 {
			if dist < 0 {
				return 0, n, false
			}
			continue
		}
		t := dist / dn
		if dn < 0 {
			if t > t0 {
				t0, n = t, pl.N
			}
		} else if t < t1 {
			t1 = t
		}
		if t0 > t1 {
			return 0, n, false
		}
	}
	if t0 > t1 || t0 < 1e-4 || t0 > tmax {
		return 0, n, false
	}
	return t0, n, true
}

func (p *Prim) march(o, d V, tmax float64) (float64, V, bool) {
	t := 1e-3
	lo, hi := p.S.Mul(-1), p.S
	inv := V{1 / d.X, 1 / d.Y, 1 / d.Z}
	for _, a := range [3][4]float64{{lo.X, hi.X, o.X, inv.X}, {lo.Y, hi.Y, o.Y, inv.Y}, {lo.Z, hi.Z, o.Z, inv.Z}} {
		u, v := (a[0]-a[2])*a[3], (a[1]-a[2])*a[3]
		t = math.Max(t, math.Min(u, v))
		tmax = math.Min(tmax, math.Max(u, v))
	}
	for i := 0; i < 160 && t < tmax; i++ {
		q := o.Add(d.Mul(t))
		r := p.Dist(q)
		if r < 4e-3 {
			const e = 2e-2
			n := V{p.Dist(V{q.X + e, q.Y, q.Z}) - p.Dist(V{q.X - e, q.Y, q.Z}), p.Dist(V{q.X, q.Y + e, q.Z}) - p.Dist(V{q.X, q.Y - e, q.Z}), p.Dist(V{q.X, q.Y, q.Z + e}) - p.Dist(V{q.X, q.Y, q.Z - e})}
			if n.Dot(d) < 0 {
				return t, n, true
			}
		}
		t += math.Max(r*.8, 4e-3)
	}
	return 0, V{}, false
}

func (s *Scene) Closest(o, d V, tmax float64) (int32, float64, V) {
	best, bt, bn := int32(-1), tmax, V{}
	if len(s.nodes) == 0 {
		return best, bt, bn
	}
	inv := V{1 / d.X, 1 / d.Y, 1 / d.Z}
	var stack [64]int32
	sp := 1
	for sp > 0 {
		sp--
		at := stack[sp]
		n := &s.nodes[at]
		if !slab(n.lo, n.hi, o, inv, bt) {
			continue
		}
		if n.n == 0 {
			stack[sp], stack[sp+1] = n.left, n.right
			sp += 2
			continue
		}
		for _, i := range s.order[n.left : n.left+n.n] {
			p := &s.Prims[i]
			if !slab(p.Lo, p.Hi, o, inv, bt) {
				continue
			}
			if t, nn, ok := p.hit(o, d, bt); ok {
				best, bt, bn = i, t, nn
			}
		}
	}
	return best, bt, bn
}

func (s *Scene) Blocked(o, d V, tmax float64) bool {
	if len(s.nodes) == 0 {
		return false
	}
	inv := V{1 / d.X, 1 / d.Y, 1 / d.Z}
	var stack [64]int32
	sp := 1
	for sp > 0 {
		sp--
		n := &s.nodes[stack[sp]]
		if !slab(n.lo, n.hi, o, inv, tmax) {
			continue
		}
		if n.n == 0 {
			stack[sp], stack[sp+1] = n.left, n.right
			sp += 2
			continue
		}
		for _, i := range s.order[n.left : n.left+n.n] {
			p := &s.Prims[i]
			if p.M.Ghost || !slab(p.Lo, p.Hi, o, inv, tmax) {
				continue
			}
			if _, _, ok := p.hit(o, d, tmax); ok {
				return true
			}
		}
	}
	return false
}

// Pixel é o que cada ponto da imagem final guarda.
type Pixel struct {
	Col   V
	A     float64
	Depth float64
	N     V
	ID    int32
	Grp   int32
	Line  bool
	Leaf  bool
}

type Shot struct {
	W, H   int
	El     float64 // altura da câmera, em graus
	SS     int     // amostras por lado
	Scale  float64 // pixels por unidade
	Ox, Oy float64 // canto, em unidades de tela
	AO     float64 // alcance da oclusão
	AOAmt  float64
	Clear  bool // fundo transparente
	Shine  V
}

func bumped(m *Mat, sf *Surf) V {
	n := sf.N
	m.F(sf)
	if m.Bump == 0 {
		return n
	}
	t := V{0, 0, 1}.Cross(n)
	if t.Len() < .1 {
		t = V{1, 0, 0}
	}
	t = t.Norm()
	b := n.Cross(t)
	const e = .6
	h0 := sf.H
	a, c := *sf, *sf
	a.P, c.P = sf.P.Add(t.Mul(e)), sf.P.Add(b.Mul(e))
	a.W, c.W = sf.W.Add(t.Mul(e)), sf.W.Add(b.Mul(e))
	m.F(&a)
	m.F(&c)
	return n.Sub(t.Mul((a.H - h0) / e * m.Bump)).Sub(b.Mul((c.H - h0) / e * m.Bump)).Norm()
}

func (s *Scene) Render(sh Shot) []Pixel {
	out := make([]Pixel, sh.W*sh.H)
	se, ce := math.Sincos(rad(sh.El))
	dir := V{0, -ce, -se}
	var row int64 = -1
	var wg sync.WaitGroup
	for w := 0; w < max(1, runtime.NumCPU()-2); w++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for {
				y := int(atomic.AddInt64(&row, 1))
				if y >= sh.H {
					return
				}
				for x := 0; x < sh.W; x++ {
					px := &out[y*sh.W+x]
					n := float64(sh.SS * sh.SS)
					for k := 0; k < sh.SS*sh.SS; k++ {
						fx := (float64(k%sh.SS) + .5) / float64(sh.SS)
						fy := (float64(k/sh.SS) + .5) / float64(sh.SS)
						u, v := (float64(x)+fx)/sh.Scale+sh.Ox, (float64(y)+fy)/sh.Scale+sh.Oy
						// raio que passa pelo ponto (u, v) da tela
						o := V{u, v * se, -v * ce}.Sub(dir.Mul(4000))
						c, a, dep, nn, id, grp, m := s.shade(o, dir, sh, x*7919+y*104729+k*31)
						px.Col = px.Col.Add(c.Mul(a / n))
						px.A += a / n
						if k == sh.SS*sh.SS/2 {
							px.Depth, px.N, px.ID, px.Grp = dep, nn, id, grp
							if m != nil {
								px.Leaf, px.Line = m.Leaf, !m.NoLine
							}
						}
					}
				}
			}
		}()
	}
	wg.Wait()
	return out
}

func (s *Scene) shade(o, d V, sh Shot, rnd int) (V, float64, float64, V, int32, int32, *Mat) {
	i, t, n := s.Closest(o, d, 1e5)
	var sf Surf
	var m *Mat
	var f = World
	id, grp := int32(0), int32(0)
	if s.Ground != nil {
		if gt, gs, gm, ok := s.Ground(o, d); ok && (i < 0 || gt < t) {
			i, t, sf, m = -2, gt, gs, gm
		}
	}
	if i == -1 {
		return V{}, 0, 1e6, V{}, -1, 0, nil
	}
	w := o.Add(d.Mul(t))
	if i >= 0 {
		p := &s.Prims[i]
		f, m, id, grp = p.F, p.M, p.ID, p.Grp
		sf = Surf{P: f.Local(w), N: n.Norm(), W: w, Size: p.S, Seed: p.Seed}
	}
	geo := f.D(sf.N)
	nw := f.D(bumped(m, &sf))
	if nw.Dot(d) > 0 {
		nw = geo
	}
	at := w.Add(geo.Mul(.25 / math.Max(sh.Scale, .5)))
	nl := nw.Dot(s.Sun)
	light := V{}
	if nl > 0 && (geo.Dot(s.Sun) > 0 || m.Leaf) && !s.Blocked(at, s.Sun, 2500) {
		light = s.SunCol.Mul(nl)
	} else if m.Through > 0 && nl > -1 {
		light = s.SunCol.Mul(m.Through * .3)
	}
	// oclusão: raios curtos em volta da normal
	open := 0.0
	const rays = 5
	t1 := geo.Cross(V{.3, .7, .2}).Norm()
	t2 := geo.Cross(t1)
	for k := 0; k < rays; k++ {
		a := (float64(k) + hash(rnd, k, 3)) / rays * 2 * math.Pi
		r := math.Sqrt(hash(rnd, k, 7)*.9 + .05)
		q := t1.Mul(r * math.Cos(a)).Add(t2.Mul(r * math.Sin(a))).Add(geo.Mul(math.Sqrt(1 - r*r)))
		if !s.Blocked(at, q, sh.AO) {
			open += 1.0 / rays
		}
	}
	ao := 1 - sh.AOAmt*(1-open)
	sky := s.Sky.Mul((.62 + .38*nw.Z) * ao)
	bounce := V{.16, .13, .08}.Mul((.5 - .5*nw.Z) * ao)
	light = light.Add(sky).Add(bounce)
	for _, l := range s.Lights {
		q := l.P.Sub(w)
		r := q.Len()
		if r < l.R {
			k := 1 - r/l.R
			light = light.Add(l.Col.Mul(k * k * (.35 + .65*math.Max(0, nw.Dot(q.Mul(1/r))))))
		}
	}
	c := sf.Col.Times(light).Add(sf.Em)
	if sf.Gloss > 0 {
		h := s.Sun.Sub(d).Norm()
		c = c.Add(s.SunCol.Mul(sf.Gloss * math.Pow(math.Max(0, nw.Dot(h)), 28) * .8))
	}
	return c, 1, t, geo, id, grp, m
}

// Ink escurece as bordas entre formas, no lado da frente, como o contorno de pixel art.
func Ink(px []Pixel, w, h int, jump, strength float64) {
	dark := make([]float64, len(px))
	for y := 0; y < h; y++ {
		for x := 0; x < w; x++ {
			p := &px[y*w+x]
			if p.A == 0 || !p.Line {
				continue
			}
			for _, o := range [4][2]int{{1, 0}, {-1, 0}, {0, 1}, {0, -1}} {
				a, b := x+o[0], y+o[1]
				if a < 0 || b < 0 || a >= w || b >= h {
					continue
				}
				q := &px[b*w+a]
				gap := q.Depth - p.Depth
				k := 0.0
				if gap > jump {
					k = 1
				} else if !p.Leaf && gap > -.5 && q.ID != p.ID {
					k = .75
				} else if !p.Leaf && q.ID == p.ID && q.N.Dot(p.N) < .55 && gap >= 0 {
					k = .4
				}
				if p.Leaf {
					k *= .7
				}
				dark[y*w+x] = math.Max(dark[y*w+x], k)
			}
		}
	}
	ink := hex("#0b0e13")
	for i, k := range dark {
		if k > 0 {
			px[i].Col = px[i].Col.Lerp(ink.Mul(px[i].A), k*strength)
		}
	}
}
