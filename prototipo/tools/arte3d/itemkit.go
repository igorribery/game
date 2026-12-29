package main

import "math"

// Peças de equipamento: chapas "infladas" a partir de uma silhueta, mais enfeites em 3D.
// O desenho fica no plano xz, de frente para +y, em um quadro de 64 × 64 com o centro em zero.

type P2 = [2]float64

// shape é a distância até a borda de uma silhueta, guardada em grade.
type shape struct{ d [129][129]float64 }

func (s *shape) at(x, z float64) float64 {
	u, v := clamp((x+36)/72*128, 0, 127.99), clamp((z+36)/72*128, 0, 127.99)
	i, j := int(u), int(v)
	a, b := u-float64(i), v-float64(j)
	return (s.d[j][i]*(1-a)+s.d[j][i+1]*a)*(1-b) + (s.d[j+1][i]*(1-a)+s.d[j+1][i+1]*a)*b
}

func curve(pts []P2) []P2 {
	n, out := len(pts), []P2{}
	for i := range pts {
		a, b, c, d := pts[(i+n-1)%n], pts[i], pts[(i+1)%n], pts[(i+2)%n]
		for k := 0; k < 6; k++ {
			t := float64(k) / 6
			var q P2
			for j := 0; j < 2; j++ {
				q[j] = .5 * (2*b[j] + (c[j]-a[j])*t + (2*a[j]-5*b[j]+4*c[j]-d[j])*t*t + (3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)
			}
			out = append(out, q)
		}
	}
	return out
}

func outline(pts []P2) *shape {
	s := &shape{}
	for j := 0; j <= 128; j++ {
		for i := 0; i <= 128; i++ {
			x, z := float64(i)/128*72-36, float64(j)/128*72-36
			best, in := 1e9, false
			for k, a := range pts {
				b := pts[(k+1)%len(pts)]
				dx, dz := b[0]-a[0], b[1]-a[1]
				t := clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz+1e-9), 0, 1)
				best = math.Min(best, math.Hypot(x-a[0]-dx*t, z-a[1]-dz*t))
				if (a[1] > z) != (b[1] > z) && x < (b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0] {
					in = !in
				}
			}
			if in {
				best = -best
			}
			s.d[j][i] = best
		}
	}
	return s
}

// mirror fecha uma silhueta simétrica a partir do lado direito, de baixo para cima.
func mirror(right ...P2) []P2 {
	out := append([]P2{}, right...)
	for i := len(right) - 1; i >= 0; i-- {
		if right[i][0] > .01 {
			out = append(out, P2{-right[i][0], right[i][1]})
		}
	}
	return out
}

// Puff infla a silhueta: `round` é a largura da borda arredondada e `fat` a grossura.
// Com `trim`, uma faixa dessa largura acompanha a borda.
func (p Pen) Puff(pts []P2, soft bool, round, fat float64, m, edge *Mat, trim float64) {
	if soft {
		pts = curve(pts)
	}
	s := outline(pts)
	mat := &Mat{Bump: m.Bump, F: func(sf *Surf) {
		if edge != nil && s.at(sf.P.X, sf.P.Z) > -trim {
			edge.F(sf)
			return
		}
		m.F(sf)
	}}
	p.Field(V{35, fat + 1, 35}, mat, func(q V) float64 {
		d := s.at(q.X, q.Z)
		if d > 0 {
			return math.Max(d*.9, .01)
		}
		k := math.Min(1, -d/round)
		h := fat * math.Sqrt(1-(1-k)*(1-k))
		return math.Max(d, (math.Abs(q.Y)-h)*.42)
	})
}

// Tube é um fio grosso que passa pelos pontos.
func (p Pen) Tube(r0, r1 float64, m *Mat, pts ...V) {
	p = p.New()
	id, n := p.S.ID, len(pts)
	get := func(i int) V { return pts[max(0, min(n-1, i))] }
	var line []V
	for i := 0; i+1 < n; i++ {
		a, b, c, d := get(i-1), get(i), get(i+1), get(i+2)
		for k := 0; k < 6; k++ {
			t := float64(k) / 6
			q := b.Mul(2).Add(c.Sub(a).Mul(t)).Add(a.Mul(2).Sub(b.Mul(5)).Add(c.Mul(4)).Sub(d).Mul(t * t)).Add(b.Mul(3).Sub(a).Sub(c.Mul(3)).Add(d).Mul(t * t * t))
			line = append(line, q.Mul(.5))
		}
	}
	line = append(line, pts[n-1])
	for i := 0; i+1 < len(line); i++ {
		u, v := float64(i)/float64(len(line)-1), float64(i+1)/float64(len(line)-1)
		p.Rod(line[i], line[i+1], r0+(r1-r0)*u, r0+(r1-r0)*v, m)
		p.At(line[i].X, line[i].Y, line[i].Z).Ball(r0+(r1-r0)*u, r0+(r1-r0)*u, r0+(r1-r0)*u, m)
	}
	for i := range p.S.Prims {
		if p.S.Prims[i].ID > id {
			p.S.Prims[i].ID = id
		}
	}
}

// Hoop é um aro no plano xz.
func (p Pen) Hoop(r, thick float64, m *Mat) {
	p.Field(V{r + thick + 1, thick + 1, r + thick + 1}, m, func(q V) float64 {
		return math.Hypot(math.Hypot(q.X, q.Z)-r, q.Y) - thick
	})
}

// Jewel é uma pedra lapidada com engaste.
func (p Pen) Jewel(r float64, k *kit) {
	p.Rx(-90).Cone(r*1.35, r*1.2, 1.4, k.trim)
	q := p.Rx(-90).At(0, 0, 1)
	pl := []Plane{{V{0, 0, 1}, r * .62}, {V{0, 0, -1}, 0}}
	for i := 0; i < 6; i++ {
		s, c := math.Sincos(math.Pi * (float64(i) + .5) / 3)
		pl = append(pl, Plane{V{c * .72, s * .72, .69}, r * .8})
	}
	q.New().convex(k.gem, V{-r * 1.3, -r * 1.3, 0}, V{r * 1.3, r * 1.3, r}, V{r, r, r}, pl)
}

// Wing abre penas para +x.
func (p Pen) Wing(size float64, n int, m *Mat) {
	for i := n - 1; i >= 0; i-- {
		a := 80 - float64(i)*58/float64(max(1, n-1))
		l := size * (1 - .13*float64(i))
		p.At(0, float64(n-i)*.5, 0).Ry(a).At(0, 0, l*.5).Ball(size*.125, 1.3, l*.52, m)
	}
}
func (p Pen) Flip() Pen { p.F.A = p.F.A.Mul(-1); return p }

// Both desenha nos dois lados.
func (p Pen) Both(f func(Pen))           { f(p); f(p.Flip()) }
func (p Pen) Spike(r, h float64, m *Mat) { p.Cone(r, .15, h, m) }
func (p Pen) Leaf(l float64, m *Mat)     { p.At(0, 0, l*.5).Ball(l*.28, l*.13, l*.55, m) }

// Skull olha para +y.
func (p Pen) Skull(r float64, k *kit) {
	bone := steel("#ddd2b4", .15)
	p.At(0, 0, r*.2).Ball(r, r*.9, r*.92, bone)
	p.At(0, r*.25, -r*.62).Box(r*1.05, r*.9, r*.55, bone)
	for _, x := range []float64{-1, 1} {
		p.At(x*r*.42, r*.62, r*.06).Ball(r*.3, r*.35, r*.32, black)
		p.At(x*r*.42, r*.86, r*.06).Ball(r*.14, r*.14, r*.14, k.gem)
	}
	p.At(0, r*.84, -r*.24).Ball(r*.1, r*.1, r*.16, black)
	for i := -1; i <= 1; i++ {
		p.At(float64(i)*r*.3, r*.72, -r*.62).Box(r*.07, .5, r*.4, black)
	}
}

// ---------- cores ----------

// kit são os materiais de uma peça. O nível do item (t) dá a forma, o pano, o couro e a madeira.
// A raridade dá o metal, os enfeites, a pedra e o brilho.
type kit struct {
	t                                                 int // forma da peça
	lv                                                int // nível do item; do 7 em diante quem manda na cor e nos enfeites é o tema
	two                                               *P3 // as duas cores do tema: folhas, fogo, vidro
	metal, dark, trim, cloth, lining, hide, wood, gem *Mat
	feather                                           *Mat
	glow                                              string
}

var classCloth = map[string][2]string{
	"warrior":  {"#2e5cb8", "#a5a9b0"},
	"priest":   {"#e6dfcc", "#b98f3a"},
	"mage":     {"#7d2438", "#2b2733"},
	"druid":    {"#3f7f47", "#6b4a2c"},
	"warlock":  {"#4c2f66", "#1d1726"},
	"archer":   {"#4f7a3a", "#734a2c"},
	"arbalist": {"#34506e", "#5a3f2c"},
}

// apprentice é o pano do nível 10, de outra cor para não parecer o do nível 25.
var apprentice = map[string]string{
	"warrior": "#7a8a4a", "priest": "#8fb0cc", "mage": "#35598c", "druid": "#6f9a3a", "warlock": "#34525e", "archer": "#9a8440", "arbalist": "#66784a",
}

var tierGlow = [7]string{"#b9b2a4", "#57e07c", "#5a9cff", "#ffb02e", "#ff3d58", "#fff0a8", "#7fe9ff"}
var tierMetal = [7]string{"#8d8a84", "#a9b2b4", "#aebfd6", "#d9a441", "#6a4650", "#f2e6c4", "#b9dcf5"}
var tierTrim = [7]string{"#7a5a3a", "#b8b0a0", "#d5dce6", "#8c3f22", "#d8a23c", "#e9b23c", "#9f7df0"}

func tint(a, b string, k float64) V { return hex(a).Lerp(hex(b), k) }

// woven é pano com dobras que caem.
func woven(c V, shine float64) *Mat {
	return &Mat{Bump: .55, F: func(s *Surf) {
		x, z := s.P.X, s.P.Z
		f := math.Sin(x*.62+math.Sin(z*.11)*1.3)*.5 + math.Sin(x*.27-z*.05)*.5
		n := noise(x*1.7, z*1.7, 4)
		s.Col, s.H, s.Gloss = c.Mul(.86+.24*f+.12*n), f*1.5, shine
	}}
}
func leather(c V) *Mat {
	return &Mat{Bump: .4, F: func(s *Surf) {
		n := fbm(s.P.X*.35+3, s.P.Z*.35, 12)
		s.Col, s.H, s.Gloss = c.Mul(.6+.75*n), n*1.4, .18
	}}
}
func plate(c V, gloss float64) *Mat {
	return &Mat{Bump: .2, F: func(s *Surf) {
		n := fbm(s.P.X*.4, s.P.Z*.4, 41)
		r := .5 + .5*smooth(-.7, .8, s.N.Z*.75-s.N.X*.5+s.N.Y*.15)
		s.Col, s.Gloss, s.H = c.Mul(r*(.82+.34*n)), gloss, n
	}}
}

func newKit(cls, name string, t, tier int) *kit {
	if t >= 7 {
		return themes[cls][t-7].kit(name, t, tier)
	}
	c := classCloth[cls]
	fade := [7]float64{.5, .16, 0, .08, .42, .34, .62}[t]
	to := [7]string{"#7d6e5a", "#7d8a6a", "#5a9cff", "#e0952e", "#4a1420", "#fff4d8", "#8fc6f5"}[t]
	if t == 1 {
		c[0] = apprentice[cls]
	}
	k := &kit{t: t, lv: t, glow: tierGlow[tier]}
	k.cloth = woven(tint(c[0], to, fade), .05*float64(t))
	k.lining = woven(tint(c[1], to, fade*.6), 0)
	k.hide = leather(tint("#7a4d2a", to, fade*.5))
	k.wood = bark([7]string{"#7a5838", "#a8743a", "#4e3628", "#8a4a22", "#6e3440", "#e2d3a8", "#a8b8e8"}[t])
	k.metal = plate(hex(tierMetal[tier]), .35+.13*float64(tier))
	k.dark = plate(hex(tierMetal[tier]).Mul(.36), .4)
	k.trim = plate(hex(tierTrim[tier]), .3+.12*float64(tier))
	k.gem = crystal(tierGlow[tier], [7]float64{.12, .3, .45, .6, .75, .8, .9}[tier])
	k.feather = plate([7]V{hex("#a89a80"), hex("#8fc49a"), hex("#9cc0ff"), hex("#ffc860"), hex("#c02a40"), hex("#fff8e4"), hex("#bff0ff")}[tier], .2)
	return k
}
