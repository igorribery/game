package main

import (
	"fmt"
	"math"
	"os"
	"sort"
	"strings"
)

const (
	mapW, mapH = 1632, 996
	cell       = 12 // lado dos quadrados de chão ocupado
)

// group é algo da vila que o boneco contorna: `solid` ocupa todo o desenho; o resto, só o pé, e cobre quem passa atrás.
type group struct {
	name  string
	solid bool
	base  float64
	foot  []box
}
type box struct{ x0, y0, x1, y1 float64 }

type town struct {
	s      *Scene
	groups []group
	doors  map[string]V
	se, ce float64
}

func (t *town) screen(p V) (float64, float64) { return p.X, p.Y*t.se - p.Z*t.ce }

// put começa um grupo novo no ponto (x, y) do mapa.
func (t *town) put(name string, x, y float64, solid bool, footW, footH float64) Pen {
	g := group{name: name, solid: solid, base: y + footH/2}
	if name == "fonte" {
		g.base = y + 58
	}
	if footW > 0 {
		g.foot = append(g.foot, box{x - footW/2, y - footH/2, x + footW/2, y + footH/2})
	}
	t.groups = append(t.groups, g)
	t.s.Grp = int32(len(t.groups))
	return Pen{t.s, World.At(x, y/t.se, 0)}
}

// ---------- chão ----------
type path struct {
	w   float64
	pts []V
}

var paths = []path{}
var dirt = [][4]float64{} // centro, raios, em pontos do mapa
var lake = [][3]float64{{770, 938, 118}, {890, 926, 92}, {662, 952, 84}, {990, 952, 70}}

const plazaX, plazaY, plazaR = 850.0, 622.0, 176.0

func trail(w float64, pts ...[2]float64) {
	p := path{w: w}
	get := func(i int) [2]float64 { return pts[max(0, min(len(pts)-1, i))] }
	for i := 0; i+1 < len(pts); i++ {
		a, b, c, d := get(i-1), get(i), get(i+1), get(i+2)
		for k := 0; k < 8; k++ {
			t := float64(k) / 8
			f := func(j int) float64 {
				return .5 * (2*b[j] + (c[j]-a[j])*t + (2*a[j]-5*b[j]+4*c[j]-d[j])*t*t + (3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)
			}
			p.pts = append(p.pts, V{f(0), f(1) / sinEl, 0})
		}
	}
	l := pts[len(pts)-1]
	p.pts = append(p.pts, V{l[0], l[1] / sinEl, 0})
	paths = append(paths, p)
}

var sinEl = math.Sin(rad(cameraEl))

func pathDist(x, y float64) float64 {
	best := 1e9
	for _, p := range paths {
		for i := 0; i+1 < len(p.pts); i++ {
			a, b := p.pts[i], p.pts[i+1]
			dx, dy := b.X-a.X, b.Y-a.Y
			k := clamp(((x-a.X)*dx+(y-a.Y)*dy)/(dx*dx+dy*dy+1e-9), 0, 1)
			best = math.Min(best, math.Hypot(x-a.X-dx*k, y-a.Y-dy*k)-p.w)
		}
	}
	return best
}
func lakeDist(x, y float64) float64 {
	best := 1e9
	for _, c := range lake {
		best = math.Min(best, math.Hypot(x-c[0], (y-c[1]/sinEl)*1.25)-c[2])
	}
	return best + (fbm(x*.03, y*.03, 77)-.5)*46
}
func dirtAmount(x, y float64) float64 {
	k := 0.0
	for _, d := range dirt {
		r := math.Hypot((x-d[0])/d[2], (y-d[1]/sinEl)/(d[3]/sinEl))
		k = math.Max(k, 1-smooth(.72, 1.05, r+(fbm(x*.05, y*.05, 9)-.5)*.6))
	}
	return k
}

func grassAt(s *Surf, x, y float64) {
	big, mid, fine := fbm(x*.006, y*.006, 1), fbm(x*.04, y*.04, 2), noise(x*.55, y*.3, 3)
	s.Col = hex("#4b6f2e").Lerp(hex("#7d9c42"), clamp(big*.9+mid*.5-.2, 0, 1)).Mul(.74 + .42*fine)
	if mid > .68 {
		s.Col = s.Col.Lerp(hex("#8f8a45"), .35)
	}
	s.H = fine*1.3 + mid*2
}

// ground pinta o chão: grama, terra batida, trilhas de pedra e a praça.
var ground = &Mat{Bump: .7, F: func(s *Surf) {
	x, y := s.W.X, s.W.Y
	grassAt(s, x, y)
	if k := dirtAmount(x, y); k > 0 {
		n, f := fbm(x*.05, y*.05, 14), noise(x*.5, y*.5, 15)
		c := hex("#8c6a43").Mul(.72 + .42*n + .2*f)
		if b, id := voronoi(x*.045, y*.045, 16); id > .8 && b > .32 {
			c = hex("#8f887a").Mul(.7 + .5*f)
		}
		s.Col, s.H = s.Col.Lerp(c, k), s.H*(1-k)+(n*4+f)*k
	}
	px, py := x-plazaX, y-plazaY/sinEl
	r := math.Hypot(px, py)
	d := pathDist(x, y)
	if near := math.Min(d, r-plazaR); near < 26 { // borda gasta em volta do calçamento
		k := 1 - smooth(-4, 26, near+(fbm(x*.08, y*.08, 23)-.5)*30)
		s.Col = s.Col.Lerp(hex("#7d6440").Mul(.7+.5*noise(x*.3, y*.3, 5)), k*.8)
	}
	var edge, id float64
	switch {
	case r < plazaR: // anéis de lajes
		ring := math.Floor(r / 22)
		fr := r/22 - ring
		n := math.Max(6, math.Floor(ring*2*math.Pi*22/34))
		u := (math.Atan2(py, px)/(2*math.Pi) + .5 + hash(int(ring), 1, 1)) * n
		i := math.Floor(u)
		w := 2 * math.Pi * (ring + .5) * 22 / n
		edge = math.Min(math.Min(fr, 1-fr)*22, math.Min(u-i, 1-u+i)*w)
		id = hash(int(i)%int(n), int(ring), 2)
		k := smooth(.5, 2.6, edge)
		c := hex("#a39a86")
		if int(ring) == int(plazaR/22)-1 || int(ring) == 5 {
			c = hex("#6f7480")
		}
		f := fbm(x*.14, y*.14, 6)
		s.Col = hex("#4d4836").Lerp(vary(c, id, .17).Mul(.72+.5*f), k)
		s.H = k*2.4 + f*1.6
	case d < 12:
		edge, id = voronoi(x/27, y/27, 40)
		if d+(id-.5)*20 > 0 {
			return
		}
		k := smooth(.03, .15, edge)
		f := fbm(x*.16, y*.16, 6)
		c := hex("#9a917f").Lerp(hex("#878a90"), smooth(.5, .7, id))
		s.Col = hex("#504a34").Lerp(vary(c, id, .2).Mul(.7+.52*f), k)
		s.H = k*3 + f*1.6 - edge
	}
}}

var water = &Mat{Bump: .5, NoLine: true, F: func(s *Surf) {
	x, y := s.W.X, s.W.Y
	shore := smooth(-46, 4, lakeDist(x, y))
	n := fbm(x*.03, y*.07, 51)
	s.Col = hex("#1d5b84").Lerp(hex("#4aa3b4"), shore).Mul(.8 + .4*n)
	w := noise(x*.045+n*2, y*.17, 52)
	if w > .77 {
		s.Col = s.Col.Lerp(hex("#bfe6ee"), .55)
	}
	s.H, s.Gloss = w*2+n*3, .5
}}
var bank = &Mat{Bump: .8, F: func(s *Surf) {
	n := fbm(s.W.X*.12, s.W.Y*.12+s.W.Z*.2, 61)
	s.Col, s.H = hex("#6d5638").Mul(.55+.8*n), n*3
}}

const waterZ = -13

func (t *town) floor(o, d V) (float64, Surf, *Mat, bool) {
	if d.Z >= 0 {
		return 0, Surf{}, nil, false
	}
	at := -o.Z / d.Z
	p := o.Add(d.Mul(at))
	up := V{0, 0, 1}
	dive := waterZ / d.Z
	if lakeDist(p.X, p.Y) >= 0 {
		return at, Surf{P: p, N: up, W: p}, ground, true
	}
	surface := at
	for i := 1; i <= 13; i++ {
		k := surface + dive*float64(i)/13
		q := o.Add(d.Mul(k))
		if lakeDist(q.X, q.Y) > 0 {
			return k, Surf{P: q, N: V{0, .8, .6}, W: q}, bank, true
		}
		p, at = q, k
	}
	return at, Surf{P: p, N: up, W: p}, water, true
}

// ---------- montagem ----------
func (t *town) building(name string, build func(Pen, int), lv int, x, y, turn, scale float64, door V) {
	p := t.put(name, x, y, true, 0, 0).Rz(turn)
	build(p, lv)
	_ = scale
	t.doors[name] = p.F.P(door)
}

func village(out string) {
	marks = nil
	s := newScene()
	t := &town{s: s, doors: map[string]V{}}
	t.se, t.ce = math.Sincos(rad(cameraEl))
	s.Ground = t.floor

	t.building("gate", Gate, 3, 1010, 168, 0, 1, V{0, 52, 0})
	t.building("temple", Temple, 3, 560, 420, -24, 1, V{0, 142, 0})
	t.building("forge", Forge, 2, 196, 408, -20, 1, V{-26, 104, 0})
	t.building("training", Training, 2, 1370, 400, 14, 1, V{0, 104, 0})
	t.building("alchemy", Alchemy, 3, 1306, 756, 20, 1, V{0, 104, 0})
	t.building("depot", Depot, 2, 306, 772, -24, 1, V{0, 104, 0})

	at := func(n string) [2]float64 { x, y := t.screen(t.doors[n]); return [2]float64{x, y} }
	trail(27, at("gate"), [2]float64{1004, 300}, [2]float64{950, 420}, [2]float64{880, 540})
	trail(24, at("temple"), [2]float64{715, 548}, [2]float64{780, 590})
	trail(21, at("forge"), [2]float64{300, 545}, [2]float64{450, 590}, [2]float64{600, 604}, [2]float64{740, 622})
	trail(21, at("training"), [2]float64{1240, 520}, [2]float64{1120, 560}, [2]float64{960, 610})
	trail(21, at("alchemy"), [2]float64{1190, 838}, [2]float64{1090, 760}, [2]float64{960, 680})
	trail(21, at("depot"), [2]float64{450, 840}, [2]float64{580, 760}, [2]float64{760, 680})
	dirt = append(dirt, [4]float64{1374, 408, 150, 92}, [4]float64{214, 446, 150, 72}, [4]float64{350, 822, 104, 40}, [4]float64{1010, 214, 80, 30})

	// muralha
	for _, r := range [][3]float64{{-20, 906, 3}, {1114, 1660, 2}} {
		mid, l := (r[0]+r[1])/2, r[1]-r[0]
		p := t.put("muro", mid, 158, true, 0, 0)
		p.Box(l, 26, 78, greyBig)
		p.At(0, 15, 0).Box(l, 6, 12, grey)
		p.At(0, 2, 78).Box(l, 32, 6, grey)
		p.At(0, 14, 84).Crenels(l, 8, 15, grey)
		n := int(r[2])
		for i := 0; i < n; i++ {
			x := (float64(i)+.5)*l/float64(n) - l/2
			q := p.At(x, 4, 0)
			q.Turret(29, 100, grey)
			q.At(0, 32, 26).Banner(18, 48, []string{"#2e5cb8", "#a63a30"}[i%2], "#e5b84b", gold)
			q.At(0, 0, 116).Flag(44, "#2e5cb8")
		}
	}
	// praça
	t.put("fonte", plazaX, plazaY, false, 1, 1).Fountain()
	for i, a := range []float64{38, 142, 218, 322} {
		sn, c := math.Sincos(rad(a))
		t.put("poste", plazaX+c*(plazaR+8), plazaY+sn*(plazaR+8)*t.se, false, 14, 8).Lamp()
		_ = i
	}
	for _, a := range []float64{68, 112, 250, 290} {
		sn, c := math.Sincos(rad(a))
		t.put("banco", plazaX+c*(plazaR-22), plazaY+sn*(plazaR-22)*t.se, false, 60, 20).Rz(a + 90).Bench()
	}
	for _, q := range [][2]float64{{960, 262}, {1060, 372}, {404, 556}, {1172, 500}, {512, 838}, {1120, 832}} {
		t.put("poste", q[0], q[1], false, 14, 8).Lamp()
	}
	// árvores de dentro
	for _, q := range [][4]float64{{758, 330, 118, 0}, {1150, 330, 124, 0}, {60, 640, 132, 0}, {470, 700, 104, 2}, {1120, 676, 112, 0}, {1540, 610, 120, 2}, {1490, 860, 126, 0}, {118, 880, 120, 0}} {
		p := t.put("carvalho", q[0], q[1], false, q[2]*.34, q[2]*.18)
		if q[3] == 2 {
			p.Oak(q[2], goldLeaf, goldCore)
		} else {
			p.Oak(q[2], oakLeaf, oakCore)
		}
	}
	for _, q := range [][3]float64{{350, 268, 118}, {402, 300, 100}, {60, 322, 122}, {812, 262, 108}, {1196, 268, 112}, {1560, 330, 124}, {1590, 420, 112}, {1444, 640, 104}, {1190, 640, 96}, {118, 690, 118}, {60, 770, 126}, {1560, 740, 124}} {
		t.put("pinheiro", q[0], q[1], false, q[2]*.2, q[2]*.11).Pine(q[2])
	}
	for _, q := range [][3]float64{{420, 480, 21}, {694, 428, 20}, {716, 456, 17}, {900, 250, 20}, {1120, 250, 20}, {1060, 850, 19}, {560, 612, 0}, {1190, 772, 18}, {1420, 790, 19}, {186, 700, 18}, {466, 800, 17}, {1230, 330, 18}, {1010, 480, 18}, {600, 836, 20}} {
		if q[2] > 0 {
			t.put("moita", q[0], q[1], false, q[2]*1.9, q[2]*.8).Bush(q[2], []string{"#f0e6e0", "#e86a7a", "#f2c144"}[int(q[0])%3])
		}
	}
	for _, q := range [][3]float64{{540, 920, 20}, {568, 932, 13}, {1086, 922, 22}, {1112, 934, 13}, {690, 262, 16}, {1480, 520, 17}, {92, 548, 18}, {240, 640, 14}, {1040, 890, 12}, {470, 930, 12}} {
		t.put("pedra", q[0], q[1], false, q[2]*1.8, q[2]*.8).Boulder(q[2])
	}
	// lenha ao lado da forja
	p := t.put("lenha", 70, 474, false, 74, 26)
	for i := 0; i < 9; i++ {
		row := 0
		k := i
		if i > 6 {
			row, k = 2, i-7
		} else if i > 3 {
			row, k = 1, i-4
		}
		p.At(-24+float64(k)*16+float64(row)*8, 22, 8+float64(row)*13).Rx(90).Cone(8, 8, 44, log)
	}
	// carroça de feno perto do depósito
	p = t.put("carroca", 470, 880, false, 84, 30).Rz(-14)
	p.At(0, 0, 16).Box(70, 36, 5, plankL)
	for _, y := range []float64{-17, 17} {
		p.At(0, y, 21).Box(70, 3, 15, plankL)
	}
	for _, x := range []float64{-20, 20} {
		p.At(x, 21, 15).Rx(-90).Ring(12, 4, 4, 12, timber)
		for k := 0; k < 3; k++ {
			p.At(x, 22, 15).Rx(-90).Rz(float64(k)*60).Box(26, 3, 3, timberL)
		}
	}
	p.At(0, 0, 30).Ball(33, 17, 17, straw)
	p.At(34, 0, 18).Rod(V{0, 0, 0}, V{40, 4, -14}, 2.4, 2, timberL)
	// píer
	p = t.put("pier", 940, 884, false, 0, 0).Rz(-8)
	for i := 0; i < 9; i++ {
		p.At(0, float64(i)*11-20, 5).Rz((hash(i, 1, 1)-.5)*4).Box(54, 9.6, 4, plankL)
	}
	for _, x := range []float64{-26, 26} {
		for _, y := range []float64{-14, 30, 70} {
			p.At(x, y, -16).Cone(4, 4, 36, log)
		}
	}
	// plantas da água
	for i := 0; i < 90; i++ {
		x, y := 570+hash(i, 1, 9)*490, 852+hash(i, 2, 9)*140
		d := lakeDist(x, y/t.se)
		q := t.put("", x, y, false, 0, 0)
		if d < -26 && i%2 == 0 {
			q.At(0, 0, waterZ).Cone(8, 8, 1, leaves("#2f6a34", "#6fa84a", .5))
			if i%6 == 0 {
				q.At(0, 0, waterZ+2).Ball(3.4, 3.4, 3, flat("#f0c8dc"))
			}
		} else if d > -8 && d < 10 {
			for k := 0; k < 5; k++ {
				h := 24 + 18*hash(k, i, 4)
				z := q.At(hash(k, i, 5)*16-8, hash(k, i, 6)*10-5, -10).Rx(hash(k, i, 7)*16 - 8)
				z.Cone(1.4, .4, h, grassLeaf)
				if k%2 == 0 {
					z.At(0, 0, h-4).Cone(2, 2, 9, timber)
				}
			}
		}
	}
	// mata da borda
	n := 0
	for _, z := range [][5]float64{{-10, 20, 1650, 92, 74}, {-14, 240, 34, 1010, 52}, {1604, 240, 1650, 1010, 52}, {0, 1000, 470, 1090, 72}, {1150, 1000, 1640, 1090, 72}} {
		for y := z[1]; y <= z[3]; y += z[4] * .62 {
			for x := z[0] + hash(n, 1, 1)*30; x <= z[2]; x += z[4] * (.8 + .5*hash(n, 2, 1)) {
				n++
				q := t.put("mata", x, y+hash(n, 3, 1)*20-10, true, 0, 0)
				if hash(n, 4, 1) > .36 {
					q.Pine(98 + 40*hash(n, 5, 1))
				} else {
					q.Oak(94+30*hash(n, 6, 1), oakLeaf, oakCore)
				}
			}
		}
	}
	// capim e flores
	s.Grp = 0
	for i := 0; i < 9000; i++ {
		x, y := hash(i, 1, 21)*mapW, (190+hash(i, 2, 21)*806)/t.se
		if fbm(x*.02, y*.02, 71) < .4 || pathDist(x, y) < 10 || math.Hypot(x-plazaX, y-plazaY/t.se) < plazaR+12 || lakeDist(x, y) < 6 || dirtAmount(x, y) > .3 {
			continue
		}
		q := Pen{s, World.At(x, y, 0)}
		if f := hash(i, 3, 21); f > .93 && fbm(x*.03, y*.03, 88) > .5 {
			for k := 0; k < 4; k++ {
				q.At(hash(i, k, 5)*18-9, hash(i, k, 6)*18-9, 0).Flower([]string{"#f4efe6", "#e8d45a", "#d06a9a", "#9a8ae0"}[int(hash(int(x/140), int(y/140), 2)*4)])
			}
		} else {
			q.Tuft(7 + 7*hash(i, 4, 21))
		}
	}
	s.Build()
	fmt.Println("formas:", len(s.Prims))
	px := s.Render(Shot{W: mapW, H: mapH, El: cameraEl, SS: 3, Scale: 1, AO: 30, AOAmt: .8})
	Ink(px, mapW, mapH, 7, .78)
	save(px, mapW, mapH, out+"/mapa.png")
	t.export(px, out)
}

// export grava frente.png, só com o que cobre o boneco, e as posições que o jogo usa.
func (t *town) export(px []Pixel, out string) {
	front := make([]Pixel, len(px))
	seen := make([]box, len(t.groups)+1)
	for i := range seen {
		seen[i] = box{1e9, 1e9, -1, -1}
	}
	const cols, rows = mapW / cell, mapH / cell
	busy := make([]int, cols*rows)
	for i, p := range px {
		if p.Grp == 0 {
			continue
		}
		x, y := i%mapW, i/mapW
		g := t.groups[p.Grp-1]
		b := &seen[p.Grp]
		b.x0, b.y0 = math.Min(b.x0, float64(x)), math.Min(b.y0, float64(y))
		b.x1, b.y1 = math.Max(b.x1, float64(x+1)), math.Max(b.y1, float64(y+1))
		if g.solid {
			if x/cell < cols && y/cell < rows {
				busy[y/cell*cols+x/cell]++
			}
		} else if g.foot != nil {
			front[i] = p
		}
	}
	save(front, mapW, mapH, out+"/frente.png")
	var solids, covers []box
	for y := 0; y < rows; y++ { // junta os quadrados ocupados em faixas
		for x := 0; x < cols; x++ {
			if busy[y*cols+x] < cell*cell/3 {
				continue
			}
			w := x
			for w < cols && busy[y*cols+w] >= cell*cell/3 {
				w++
			}
			b := box{float64(x * cell), float64(y * cell), float64(w * cell), float64(y*cell + cell)}
			if n := len(solids); n > 0 {
				for k := n - 1; k >= 0 && k > n-40; k-- {
					if solids[k].x0 == b.x0 && solids[k].x1 == b.x1 && solids[k].y1 == b.y0 {
						solids[k].y1 = b.y1
						b.x0 = -1
						break
					}
				}
			}
			if b.x0 >= 0 {
				solids = append(solids, b)
			}
			x = w
		}
	}
	for i, g := range t.groups {
		if g.solid || g.foot == nil || seen[i+1].x1 < 0 {
			continue
		}
		if g.name != "fonte" { // a água da fonte é uma oval em village-data.ts
			solids = append(solids, g.foot...)
		}
		b := seen[i+1]
		b.y1 = math.Max(b.y1, g.base)
		covers = append(covers, box{b.x0, b.y0, b.x1, b.y1})
	}
	sort.Slice(covers, func(i, j int) bool { return covers[i].y1 < covers[j].y1 })
	var w strings.Builder
	list := func(name, about string, boxes []box) {
		fmt.Fprintf(&w, "/** %s */\nexport const %s: readonly Box[] = [", about, name)
		for i, b := range boxes {
			if i%8 == 0 {
				w.WriteString("\n ")
			}
			fmt.Fprintf(&w, " [%.0f, %.0f, %.0f, %.0f],", b.x0, b.y0, b.x1, b.y1)
		}
		w.WriteString("\n];\n")
	}
	w.WriteString("// Posições da vila, em pontos de public/assets/novo/vila/mapa.jpg. Gerado por prototipo/tools/arte3d; não editar à mão.\nimport type { Box, Light } from \"./village-data.js\";\n\n")
	w.WriteString("/** Porta de cada prédio e a parte do desenho que pode ser tocada. */\nexport const SPOTS = {\n")
	for i, g := range t.groups[:6] {
		x, y := t.screen(t.doors[g.name])
		b := seen[i+1]
		fmt.Fprintf(&w, "  %s: { door: [%.0f, %.0f], area: [%.0f, %.0f, %.0f, %.0f] },\n", g.name, x, y, b.x0, b.y0, b.x1, b.y1)
	}
	w.WriteString("} as const;\n")
	list("SOLIDS", "Chão ocupado.", solids)
	list("COVERS", "Partes de frente.png que cobrem quem passa por trás, da mais distante para a mais próxima.", covers)
	for _, k := range [][3]string{{"light", "LIGHTS", "Luzes acesas o dia todo: forja, fogo, fonte e cristais."}, {"night", "NIGHT_LIGHTS", "Luzes que acendem à noite."}} {
		fmt.Fprintf(&w, "/** %s */\nexport const %s: readonly Light[] = [", k[2], k[1])
		for _, m := range marks {
			if m.Kind == k[0] {
				x, y := t.screen(m.P)
				fmt.Fprintf(&w, "\n  [%.0f, %.0f, %.0f, %q],", x, y, m.R, m.Color)
			}
		}
		w.WriteString("\n];\n")
	}
	w.WriteString("export const SMOKE = [")
	for _, m := range marks {
		if m.Kind == "smoke" {
			x, y := t.screen(m.P)
			fmt.Fprintf(&w, "[%.0f, %.0f], ", x, y)
		}
	}
	w.WriteString("] as const;\n")
	if err := os.WriteFile(out+"/village-layout.ts", []byte(w.String()), 0o644); err != nil {
		panic(err)
	}
	fmt.Println("ocupados:", len(solids), "coberturas:", len(covers))
}
