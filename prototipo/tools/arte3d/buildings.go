package main

import "math"

// Mark é um ponto que o jogo anima por cima do desenho: fogo, luz da noite ou fumaça.
type Mark struct {
	Kind  string
	P     V
	R     float64
	Color string
}

var marks []Mark

func (p Pen) Mark(kind string, r float64, color string) {
	marks = append(marks, Mark{kind, p.F.O, r, color})
}

// Lit põe uma luz de verdade na cena e avisa o jogo.
func (p Pen) Lit(kind string, r float64, color string, power float64) {
	p.S.Lights = append(p.S.Lights, Lamp{p.F.O, r, hex(color).Mul(power)})
	p.Mark(kind, r*.8, color)
}

// ---------- partes ----------

// Window: caixilho de pedra ou madeira com vidro aceso.
func (p Pen) Window(w, h, point float64, frame, pane *Mat) {
	p.Arch(w+7, h+6, 5, point, frame)
	p.At(0, 1.6, 3).Arch(w, h, 5, point, pane)
	p.At(0, 3, -2).Box(w+11, 6, 4, frame)
}
func (p Pen) SquareWindow(w, h float64, frame, pane *Mat) {
	p.Box(w+7, 5, h+7, frame)
	p.At(0, 1.6, 3.5).Box(w, 5, h, pane)
	p.At(0, 3, 3.5).Box(2, 4, h, frame)
	p.At(0, 3, 3.5+h/2-1).Box(w, 4, 2, frame)
	p.At(0, 3, -2).Box(w+11, 7, 4, frame)
}
func (p Pen) Door(w, h, point float64, frame, wood *Mat) {
	p.Arch(w+12, h+7, 7, point, frame)
	p.At(0, 2, 0).Arch(w, h, 7, point, wood)
	for _, z := range []float64{h * .22, h * .62} {
		p.At(0, 5.6, z).Box(w*.86, 1.4, 3.4, iron)
	}
	p.At(w*.3, 6.4, h*.42).Ball(2.4, 2, 2.4, gold)
}
func (p Pen) Steps(w float64, n int, m *Mat) {
	for i := 0; i < n; i++ {
		d := float64(n-i) * 9
		p.At(0, d/2, float64(i)*5).Box(w+float64(n-i)*7, d, 5, m)
	}
}
func (p Pen) Chimney(w, h float64, m, cap *Mat) {
	p.Taper(w*1.12, w*1.12, w, w, h, m)
	p.At(0, 0, h).Box(w*1.35, w*1.35, 6, cap)
	p.At(0, 0, h+6).Box(w*1.05, w*1.05, 5, cap)
	p.At(0, 0, h+11).Box(w*.7, w*.7, .8, black)
	p.At(0, 0, h+14).Mark("smoke", 0, "")
}
func (p Pen) Barrel(r, h float64) {
	p.Cone(r*.86, r, h/2, plankOld)
	p.At(0, 0, h/2).Cone(r, r*.86, h/2, plankOld)
	for _, z := range []float64{.12, .8} {
		p.At(0, 0, h*z).Cone(r*.95+1, r*.95+1, 3, iron)
	}
	p.At(0, 0, h).Cone(r*.76, r*.76, .8, timber)
}
func (p Pen) Crate(s float64) {
	p.At(0, 0, 1).Box(s-3, s-3, s-2, plankL)
	for _, a := range []float64{0, 90, 180, 270} {
		q := p.Rz(a).At(0, s/2-1, 0)
		for _, x := range []float64{-1, 1} {
			q.At(x*(s/2-2), 0, 0).Box(5, 4, s, timberL)
		}
		q.Box(s, 4, 5, timberL)
		q.At(0, 0, s-5).Box(s, 4, 5, timberL)
		q.At(0, -.8, s/2).Ry(45).At(0, 0, -s*.55).Box(4.5, 3, s*1.1, timberL)
	}
}
func (p Pen) Sack(s float64) {
	m := &Mat{Bump: .5, F: func(sf *Surf) {
		n := fbm(sf.P.X*.5, sf.P.Z*.5, 3)
		sf.Col, sf.H = hex("#b3905c").Mul(.7+.5*n), n
	}}
	p.At(0, 0, s*.5).Ball(s*.55, s*.5, s*.55, m)
	p.At(0, 0, s*.95).Cone(s*.16, s*.3, s*.22, m)
}

// Lantern pende da parede, virada para y.
func (p Pen) Lantern() {
	p.At(0, 4, 10).Box(2.4, 10, 2.4, iron)
	p.At(0, 8, -4).Box(7, 7, 11, amber)
	p.At(0, 8, 7).Taper(10, 10, 2, 2, 5, iron)
	p.At(0, 8, -6).Box(9, 9, 2, iron)
	p.At(0, 12, 2).Lit("night", 70, "#ffc05a", .35)
}
func (p Pen) Banner(w, h float64, c, trim string, sign *Mat) {
	p.At(0, 0, h-1).Box(w+8, 3, 3, timber)
	p.At(0, 2, h*.24).Box(w, 1.6, h*.76, cloth(c, trim))
	p.At(0, 2, 0).Poly(1.6, cloth(c, c), [2]float64{-w / 2, h * .24}, [2]float64{0, 0}, [2]float64{w / 2, h * .24})
	p.At(0, 3, h*.55).Rx(90).At(0, 0, -1).Cone(w*.22, w*.2, 1.6, sign)
}
func (p Pen) Flag(h float64, c string) {
	p.Cone(1.8, 1.4, h, timberL)
	p.At(0, 0, h).Ball(3, 3, 3, gold)
	p.At(0, 0, h-20).Poly(1.4, cloth(c, c), [2]float64{0, 0}, [2]float64{30, 7}, [2]float64{0, 17})
}
func (p Pen) Fire(s float64) {
	for i := 0; i < 7; i++ {
		a := float64(i) * 2.4
		r := s * .34 * hash(i, 1, 4)
		q := p.At(math.Cos(a)*r, math.Sin(a)*r, 0)
		q.Cone(s*.26, .4, s*(.65+.6*hash(i, 2, 4)), flame)
		q.At(0, s*.12, 0).Cone(s*.15, .3, s*(.4+.35*hash(i, 3, 4)), flameTop)
	}
}
func (p Pen) Spire(r, h float64, tile *Mat, n int) {
	pl := []Plane{}
	for i := 0; i < n; i++ {
		s, c := math.Sincos(2 * math.Pi * (float64(i) + .5) / float64(n))
		v := V{c * h, s * h, r}.Norm()
		pl = append(pl, Plane{v, v.Z * h})
	}
	pl = append(pl, Plane{V{0, 0, -1}, 0})
	p.New().convex(tile, V{-r * 1.1, -r * 1.1, 0}, V{r * 1.1, r * 1.1, h}, V{r, r, h}, pl)
}

// spireTile é a telha de um telhado em ponta: fiadas pela altura.
func spireTile(c string, h float64) *Mat {
	k := hex(c)
	return &Mat{Bump: .9, F: func(s *Surf) {
		a := math.Atan2(s.P.Y, s.P.X)
		v := s.P.Z / h
		r := math.Floor(v)
		fv := 1 - (v - r)
		n := 26.0
		u := a/(2*math.Pi)*n + math.Mod(r, 2)*.5
		fu := u - math.Floor(u)
		id := hash(int(math.Floor(u)), int(r), 6)
		e := smooth(0, .14, math.Min(fu, 1-fu))
		s.Col = vary(k, id, .24).Mul((.5 + .62*fv) * (.55 + .45*e))
		s.H = fv*2.6 + e
	}}
}
func (p Pen) Cross(s float64) {
	p.Box(s*.2, s*.2, s, gold)
	p.At(0, 0, s*.58).Box(s*.66, s*.2, s*.18, gold)
}
func (p Pen) Anvil() {
	p.Cone(12, 11, 13, barkMat)
	p.At(0, 0, 13).Taper(15, 10, 9, 7, 5, iron)
	p.At(0, 0, 18).Box(26, 10, 7, iron)
	p.At(13, 0, 21.5).Ry(90).Cone(4.4, 1, 12, iron)
}
func (p Pen) SwordRack(w float64, n int) {
	for _, x := range []float64{-w / 2, w / 2} {
		p.At(x, 0, 0).Box(4, 5, 42, timber)
	}
	p.At(0, 0, 34).Box(w, 4, 4, timber)
	p.At(0, 0, 10).Box(w, 4, 4, timber)
	for i := 0; i < n; i++ {
		q := p.At((float64(i)+.5)*w/float64(n)-w/2, 4, 4).Rx(6)
		q.Poly(1.6, bright, [2]float64{-2.4, 5}, [2]float64{0, 0}, [2]float64{2.4, 5}, [2]float64{2.4, 34}, [2]float64{-2.4, 34})
		q.At(0, 0, 34).Box(11, 3, 2.6, gold)
		q.At(0, 0, 36).Box(2.6, 2.6, 9, timber)
	}
}
func (p Pen) Target(r float64) {
	for _, x := range []float64{-1, 1} {
		p.Rod(V{x * r * .7, 4, 0}, V{x * r * .2, -4, r * 2.1}, 2.4, 2, timberL)
	}
	p.Rod(V{0, -r * .9, 0}, V{0, -3, r * 1.9}, 2.2, 2, timberL)
	red, white := hex("#c43a2e"), hex("#ece2c8")
	m := &Mat{F: func(s *Surf) {
		k := math.Hypot(s.P.X, s.P.Y) / r
		s.Col = white
		if int(k*5)%2 == 0 {
			s.Col = red
		}
		if k > .93 {
			s.Col = hex("#7a4d28")
		}
		s.Col = s.Col.Mul(.85 + .25*noise(s.P.X*.8, s.P.Y*.8, 4))
	}}
	q := p.At(0, 2, r*1.45).Rx(-78)
	q.Cone(r, r, 6, m)
	q.At(r*.2, r*.1, 6).Rx(8).Cone(1, 1, 15, timberL)
	q.At(r*.2, r*.1, 19).Rx(8).Box(5, 1, 6, flat("#d8d0bc"))
}
func (p Pen) Dummy() {
	hay := thatch("#c79c50")
	p.Cone(3.4, 3, 34, timber)
	p.Box(24, 5, 4, timber)
	p.Box(5, 24, 4, timber)
	p.At(0, 0, 24).Cone(11, 14, 32, hay)
	p.At(0, 0, 56).Ball(14, 11, 6, hay)
	p.At(-26, 0, 50).Ry(90).Cone(5, 5, 52, hay)
	for _, x := range []float64{-27, 26} {
		p.At(x, 0, 50).Ball(5, 5, 6, timberL)
	}
	p.At(0, 0, 70).Ball(9.5, 9, 11, hay)
	p.At(0, 0, 30).Cone(12.4, 12.8, 4, timber)
	p.At(0, 0, 62).Cone(6.4, 6.4, 3, timber)
}
func (p Pen) FencePost(h float64) {
	p.Cone(4.2, 3.8, h, log)
	p.At(0, 0, h).Cone(3.8, .4, 7, timberL)
}

// Rail liga postes com duas travessas.
func (p Pen) Rail(pts ...V) {
	for i, a := range pts {
		p.At(a.X, a.Y, 0).FencePost(34)
		if i+1 < len(pts) {
			b := pts[i+1]
			for _, z := range []float64{13, 26} {
				p.Rod(V{a.X, a.Y, z}, V{b.X, b.Y, z + 1}, 2.6, 2.6, timberL)
			}
		}
	}
}
func (p Pen) Potion(r float64, c string) {
	p.At(0, 0, r).Ball(r, r, r, crystal(c, .75))
	p.At(0, 0, r*1.7).Cone(r*.36, r*.32, r*.8, flat("#cfe6ea"))
	p.At(0, 0, r*2.45).Cone(r*.42, r*.38, r*.4, timberL)
}
func (p Pen) Gem(r, h float64, m *Mat) {
	pl := []Plane{}
	for i := 0; i < 6; i++ {
		s, c := math.Sincos(math.Pi * (float64(i) + .5) / 3)
		up := V{c * h * .55, s * h * .55, r}.Norm()
		pl = append(pl, Plane{V{c, s, 0}, r * .87}, Plane{up, up.Z * h})
	}
	pl = append(pl, Plane{V{0, 0, -1}, 0})
	p.New().convex(m, V{-r, -r, 0}, V{r, r, h}, V{r, r, h}, pl)
}
func (p Pen) Crystals(s float64, c string) {
	m := crystal(c, .7)
	p.Gem(s*.36, s*1.5, m)
	p.At(s*.4, s*.1, 0).Ry(20).Gem(s*.24, s, m)
	p.At(-s*.4, s*.15, 0).Ry(-22).Gem(s*.26, s*.95, m)
	p.At(0, s*.4, 0).Rx(-18).Gem(s*.2, s*.7, m)
}
func (p Pen) Cauldron(r float64, c string) {
	for i := 0; i < 3; i++ {
		p.Rz(float64(i)*120+30).At(0, r*.6, 0).Cone(2.6, 2, r*.5, iron)
	}
	p.At(0, 0, r*1.05).Ball(r, r, r*.86, iron, Plane{V{0, 0, 1}, r * .42})
	p.At(0, 0, r*1.36).Ring(r*.9, 3.4, 4, 14, iron)
	p.At(0, 0, r*1.44).Cone(r*.86, r*.86, 1.5, crystal(c, 1))
	for i := 0; i < 5; i++ {
		p.Rz(float64(i)*77).At(0, r*.45, r*1.5).Ball(r*.13, r*.13, r*.13, crystal(c, 1.3))
	}
	p.At(0, 0, r*2).Lit("light", 60, c, .5)
}

// Turret é uma torre redonda com ameias.
func (p Pen) Turret(r, h float64, m *Mat) {
	p.Cone(r*1.12, r, h*.14, m)
	p.At(0, 0, h*.14).Cone(r, r, h*.86, turretStone(m, r))
	p.At(0, 0, h-3).Cone(r*1.02, r*1.18, 9, m)
	p.At(0, 0, h+6).Cone(r*1.18, r*1.18, 9, turretStone(m, r))
	p.At(0, 0, h+15).Cone(r*.95, r*.95, .6, plankL)
	p.At(0, 0, h+15).CrenelRing(r*1.06, r*.24, r*.36, 11, m)
}

// turretStone enrola as pedras em volta do cilindro.
func turretStone(m *Mat, r float64) *Mat {
	return &Mat{Bump: m.Bump, F: func(s *Surf) {
		if math.Abs(s.N.Z) > .7 {
			m.F(s)
			return
		}
		q := *s
		q.P = V{math.Atan2(s.P.Y, s.P.X) * r, 0, s.P.Z}
		q.N = V{0, 1, 0}
		m.F(&q)
		s.Col, s.H = q.Col, q.H
	}}
}
func (p Pen) HalfTimber(w, h float64, bays int) {
	for i := 0; i <= bays; i++ {
		p.At(float64(i)*w/float64(bays)-w/2, 0, 0).Box(6.5, 4, h, timber)
	}
	p.At(0, 0, h-6).Box(w, 4.6, 6.5, timber)
	p.Box(w, 4.6, 6, timber)
}

// ---------- prédios: a frente é +y e o chão é z=0 ----------

func Temple(p Pen, lv int) {
	if lv == 1 {
		p.Box(112, 104, 8, pale)
		p = p.At(0, 0, 8)
		p.Box(92, 82, 66, cream)
		p.At(0, 41, 0).HalfTimber(92, 66, 2)
		q := p.At(0, 0, 66).Rz(90)
		q.Gable(82, 92, 44, 10, woodTile, timber)
		p.At(0, 0, 66).Rz(90).At(40, 0, 0).GableWall(92, 44, 4, cream)
		p.At(0, 42, 0).Door(28, 48, 1, timber, doorWood)
		p.At(0, 43, 74).Window(12, 16, 1, timber, holyGlass)
		p.At(0, 48, 114).Cross(26)
		p.At(0, 52, -8).Steps(40, 2, pale)
		for _, x := range []float64{-34, 34} {
			p.At(x, 44, 26).Lantern()
		}
		return
	}
	if lv == 2 {
		p.Box(140, 160, 10, pale)
		p = p.At(0, 0, 10)
		p.Box(108, 136, 86, pale)
		p.At(0, 0, 86).Rz(90).Gable(136, 108, 66, 9, blueTile, gold)
		p.At(0, 66, 86).Rz(90).GableWall(108, 66, 6, pale)
		for _, x := range []float64{-54, 54} {
			for _, y := range []float64{-58, 0, 60} {
				p.At(x, y, 0).Taper(17, 17, 11, 13, 82, grey)
			}
			p.At(x, 66, 0).Box(17, 17, 96, grey)
			p.At(x, 66, 96).Spire(13, 34, spireTile("#3f6b9c", 9), 4)
		}
		p.At(0, 71, 0).Door(36, 62, 1.7, grey, doorWood)
		p.At(0, 71, 88).Rx(90).At(0, 0, -4).Cone(17, 17, 6, gold)
		p.At(0, 73, 88).Rx(-90).At(0, 0, 0).Cone(13.5, 13.5, 4, holyGlass)
		for _, x := range []float64{-36, 36} {
			p.At(x, 69, 26).Window(12, 38, 1.7, grey, holyGlass)
		}
		p.At(0, 72, 156).Cross(34)
		p.At(0, 80, -10).Steps(54, 2, pale)
		p.At(0, 92, 40).Lit("night", 95, "#ffd27a", .3)
		return
	}
	// grande templo: nave, transepto e duas torres
	for i := 0; i < 3; i++ {
		f := float64(3-i) * 9
		p.At(0, 2, float64(i)*6).Box(236+f, 214+f, 6, pale)
	}
	p = p.At(0, 0, 18)
	p.At(0, -14, 0).Box(118, 190, 118, pale)
	p.At(0, -14, 118).Rz(90).Gable(190, 118, 78, 8, blueTile, gold)
	p.At(0, -30, 0).Box(226, 70, 96, pale)
	p.At(0, -30, 96).Gable(226, 70, 50, 6, blueTile, gold)
	for _, x := range []float64{-1, 1} {
		p.At(x*112, -30, 96).Rz(90-x*90).At(-1, 0, 0).GableWall(70, 50, 5, pale)
		p.At(x*86, 6, 24).Window(17, 46, 1.7, grey, holyGlass)
		p.At(x*86, 0, 0).At(-x*20, 6, 0).Taper(11, 16, 9, 6, 88, grey)
		p.At(x*106, 6, 0).Taper(13, 16, 10, 7, 100, grey)
		p.At(x*106, 5, 100).Spire(8, 26, spireTile("#31558a", 8), 4)
		// torre da frente
		t := p.At(x*66, 74, 0)
		t.Box(50, 50, 172, pale)
		for _, z := range []float64{58, 116, 168} {
			t.At(0, 0, z).Box(56, 56, 6, grey)
		}
		for _, a := range []float64{-1, 1} {
			t.At(a*24, 24, 0).Box(10, 10, 178, grey)
			t.At(a*24, -24, 0).Box(10, 10, 178, grey)
			t.At(a*24, 24, 178).Spire(8, 26, spireTile("#31558a", 7), 4)
			t.At(a*24, -24, 178).Spire(8, 26, spireTile("#31558a", 7), 4)
		}
		t.At(0, 25, 10).Window(16, 38, 1.7, grey, holyGlass)
		t.At(0, 25, 70).Window(16, 36, 1.7, grey, holyGlass)
		t.At(0, 25, 126).Window(20, 34, 1.7, grey, amber)
		t.At(x*25, 0, 126).Rz(-x*90).Window(20, 34, 1.7, grey, amber)
		t.At(0, 0, 174).Spire(29, 92, spireTile("#3f6b9c", 10), 8)
		t.At(0, 0, 262).Cross(28)
	}
	// fachada
	f := p.At(0, 82, 0)
	f.Box(84, 20, 126, pale)
	f.At(0, 8, 126).Rz(90).GableWall(84, 56, 6, pale)
	for _, x := range []float64{-1, 1} {
		f.At(0, 12, 182).Ry(x*53).At(0, 0, -72).Box(5, 9, 72, gold)
	}
	f.At(0, 11, 0).Arch(58, 84, 8, 1.7, grey)
	f.At(0, 14, 0).Arch(46, 76, 8, 1.7, gold)
	f.At(0, 16, 0).Arch(39, 71, 8, 1.7, amber)
	for _, x := range []float64{-1, 1} { // portas abertas
		f.At(x*22, 25, 0).Rz(x*62).Box(20, 3.4, 52, doorWood)
	}
	rose := f.At(0, 11, 114).Rx(-90)
	rose.Cone(27, 27, 5, grey)
	rose.Cone(23, 23, 7, holyGlass)
	for i := 0; i < 6; i++ {
		rose.Rz(float64(i)*30).At(0, 0, 6).Box(46, 2.2, 2.4, gold)
	}
	rose.Cone(6, 6, 10, gold)
	f.At(0, 8, 184).Cross(36)
	p.At(0, 96, -18).Steps(70, 3, pale)
	p.At(0, 122, 34).Lit("night", 130, "#ffd27a", .55)
	for _, x := range []float64{-1, 1} {
		p.At(x*66, 110, 30).Mark("night", 46, "#ffd27a")
		p.At(x*86, 12, 46).Mark("night", 46, "#ffd27a")
	}
}

func Forge(p Pen, lv int) {
	yard := func(p Pen) {
		p.At(-34, 74, 0).Anvil()
		p.At(26, 80, 0).Barrel(13, 27)
	}
	if lv == 1 {
		for _, x := range []float64{-62, 62} {
			for _, y := range []float64{-36, 36} {
				p.At(x, y, 0).Box(8, 8, 66, timber)
			}
		}
		p.At(0, -36, 0).Box(118, 6, 52, plankOld)
		p.At(0, 0, 66).Gable(132, 80, 26, 10, woodTile, timber)
		p.At(20, -6, 0).Ring(17, 9, 20, 9, grey)
		p.At(20, -6, 12).Fire(24)
		p.At(20, 14, 26).Lit("light", 90, "#ff7a1f", 1)
		p.At(-28, 8, 0).Anvil()
		p.At(-46, -18, 0).Crate(24)
		return
	}
	// forno de pedra com chaminé de tijolo
	furnace := func(p Pen, w, h float64) {
		p.Taper(w, 74, w*.88, 62, h, grey)
		p.At(0, 0, h).Taper(w*.8, 56, w*.46, 34, 40, brick)
		p.At(0, 0, h+40).Chimney(w*.42, 74, brick, grey)
		p.At(0, 33, 0).Arch(w*.62, h*.8, 12, 1, dark)
		p.At(0, 36, 12).Arch(w*.46, h*.62, 9, 1, lava)
		p.At(0, 40, 6).Box(w*.74, 14, 7, grey)
		p.At(0, 42, 13).Fire(20)
		p.At(0, 62, 34).Lit("light", 120, "#ff7a1f", 1.5)
	}
	if lv == 2 {
		p.Box(196, 124, 5, grey)
		p = p.At(0, 0, 5)
		furnace(p.At(52, -10, 0), 80, 62)
		// oficina coberta
		q := p.At(-44, -8, 0)
		for _, x := range []float64{-48, 48} {
			q.At(x, 38, 0).Box(9, 9, 74, timber)
			q.At(x*.82, 38, 60).Ry(math.Copysign(42, x)).Box(5, 5, 20, timber)
		}
		q.At(0, -38, 0).Box(104, 8, 74, grey)
		q.At(-48, 0, 0).Box(8, 80, 74, grey)
		q.At(0, 38, 72).Box(110, 9, 8, timber)
		q.At(0, 0, 78).Gable(106, 84, 40, 11, redTile, timber)
		for _, x := range []float64{-51, 51} {
			q.At(x, 0, 78).GableWall(84, 38, 4, plank)
		}
		q.At(6, -28, 0).SwordRack(66, 5)
		q.At(-22, 6, 0).Box(40, 20, 24, timberL)
		q.At(-26, 6, 24).Box(16, 5, 3, bright)
		q.At(18, 14, 0).Anvil()
		p.At(18, 64, 0).Box(44, 20, 16, timberL)
		p.At(18, 64, 13).Box(38, 14, 4, crystal("#3f9fdc", .25))
		yard(p.At(-40, 0, 0))
		p.At(78, 54, 0).Crate(24)
		return
	}
	p.Box(236, 140, 6, grey)
	p = p.At(0, 0, 6)
	p.At(-44, -14, 0).Box(118, 90, 82, greyBig)
	p.At(-44, -14, 82).Gable(118, 90, 46, 9, redTile, timber)
	for _, x := range []float64{-102, 14} {
		p.At(x, -14, 82).GableWall(90, 44, 5, brick)
	}
	furnace(p.At(62, -8, 0), 98, 80)
	p.At(-70, -34, 90).Chimney(24, 72, brick, grey)
	p.At(-44, 32, 0).Arch(64, 62, 8, 1, dark)
	p.At(-44, 35, 0).Arch(52, 54, 6, 1, black)
	p.At(-52, 38, 0).Anvil()
	p.At(-84, 34, 30).SquareWindow(16, 18, timber, warmGlass)
	p.At(-6, 34, 30).SquareWindow(12, 18, timber, warmGlass)
	// roda d'água
	w := p.At(-114, 0, 44).Rz(90).Rx(-90)
	for i := 0; i < 12; i++ {
		a := w.Rz(float64(i) * 30)
		a.At(0, 22, 0).Box(4, 44, 5, timber)
		a.At(0, 43, -9).Box(24, 5, 22, plankL)
	}
	w.At(0, 0, -6).Cone(7, 7, 18, iron)
	p.At(-120, 0, 1).Box(28, 130, 3, crystal("#3f9fdc", .22))
	// ferro derretido
	p.At(14, 56, 0).Taper(30, 26, 38, 32, 20, iron)
	p.At(14, 56, 18).Box(32, 26, 3, lava)
	p.At(14, 62, 28).Lit("light", 70, "#ff8a2b", .9)
	yard(p.At(-20, 0, 0))
	p.At(92, 58, 0).SwordRack(48, 4)
}

func Training(p Pen, lv int) {
	if lv == 1 {
		r := 78.0
		for i := 0; i < 22; i++ {
			a := 200 + float64(i)*140/21
			s, c := math.Sincos(rad(a))
			p.At(c*r*1.25, s*r, 0).Palisade(44 + 9*hash(i, 1, 2))
		}
		p.At(-44, -20, 0).Dummy()
		p.At(4, -44, 0).Dummy()
		p.At(50, -26, 0).Target(19)
		p.Rail(V{-90, 30, 0}, V{-60, 58, 0}, V{-22, 66, 0})
		p.Rail(V{22, 66, 0}, V{60, 58, 0}, V{90, 30, 0})
		return
	}
	if lv == 2 {
		// galpão estreito no fundo e pátio aberto na frente
		p.At(0, -84, 0).Box(226, 12, 70, cream)
		p.At(0, -78, 0).HalfTimber(226, 70, 5)
		for _, x := range []float64{-108, -36, 36, 108} {
			p.At(x, -46, 0).Box(8, 8, 56, timber)
		}
		p.At(0, -46, 54).Box(232, 8, 7, timber)
		p.At(0, -66, 64).Gable(226, 50, 24, 7, woodTile, timber)
		p.At(-72, -64, 0).SwordRack(52, 5)
		p.At(74, -64, 0).SwordRack(52, 5)
		p.At(0, -62, 0).Crate(24)
		p.At(-66, 0, 0).Dummy()
		p.At(-8, -14, 0).Dummy()
		p.At(56, -8, 0).Target(21)
		p.At(100, 18, 0).Rz(-24).Target(19)
		p.Rail(V{-122, -40, 0}, V{-126, 0, 0}, V{-122, 40, 0}, V{-98, 74, 0}, V{-58, 88, 0})
		p.Rail(V{124, -40, 0}, V{134, 0, 0}, V{128, 40, 0}, V{100, 74, 0}, V{60, 88, 0})
		return
	}
	p.At(0, -70, 0).Box(230, 24, 92, greyBig)
	p.At(0, -64, 92).Crenels(214, 9, 12, grey)
	for _, x := range []float64{-1, 1} {
		p.At(x*110, 0, 0).Box(22, 140, 62, greyBig)
		p.At(x*114, 0, 62).Rz(90).Crenels(130, 8, 11, grey)
		p.At(x*110, -70, 0).Turret(30, 112, grey)
		p.At(x*110, 72, 0).Turret(27, 78, grey)
		p.At(x*72, 76, 0).Box(62, 20, 58, greyBig)
		p.At(x*72, 82, 58).Crenels(62, 8, 11, grey)
		p.At(x*72, 87, 8).Banner(18, 44, "#2e5cb8", "#e5b84b", gold)
		p.At(x*110, -70, 128).Flag(46, "#b23a30")
	}
	p.At(0, 76, 58).Box(90, 20, 14, greyBig)
	p.At(0, 82, 72).Crenels(90, 8, 11, grey)
	p.At(0, 87, 0).Door(46, 52, 1, dark, doorWood)
	p.At(-44, -36, 0).Dummy()
	p.At(4, -40, 0).Dummy()
	p.At(56, -34, 0).Target(20)
}
func (p Pen) Palisade(h float64) {
	p.Cone(6.6, 6, h, log)
	p.At(0, 0, h).Cone(6, .5, 13, timberL)
}

func Alchemy(p Pen, lv int) {
	clutter := func(p Pen) {
		p.At(0, 0, 0).Cauldron(17, "#7cf08a")
		p.At(34, -8, 0).Barrel(11, 24)
	}
	if lv == 1 {
		p.Box(104, 84, 60, plank)
		p.At(0, 42, 0).HalfTimber(104, 60, 3)
		p.At(0, 0, 60).Gable(104, 84, 42, 10, woodTile, timber)
		for _, x := range []float64{-50, 50} {
			p.At(x, 0, 60).GableWall(84, 40, 5, plank)
		}
		p.At(-18, 43, 0).Door(26, 46, 1, timber, doorWood)
		p.At(28, 43, 20).SquareWindow(20, 18, timber, pinkGlass)
		p.At(60, 46, 0).Crate(22)
		p.At(60, 46, 22).Potion(7, "#c07aff")
		for i, c := range []string{"#4f8a3c", "#6a9a48", "#8a5aa8"} {
			p.At(-44+float64(i)*7, 50, 44).Ball(4, 3, 9, flat(c))
		}
		p.At(-62, 42, 0).Barrel(11, 24)
		return
	}
	if lv == 2 {
		p.Box(134, 104, 14, grey)
		p.At(0, 0, 14).Box(126, 96, 56, cream)
		p.At(0, 48, 14).HalfTimber(126, 56, 4)
		p.At(0, 0, 70).Gable(126, 96, 58, 11, violet, timber)
		for _, x := range []float64{-61, 61} {
			p.At(x, 0, 70).GableWall(96, 56, 5, cream)
		}
		p.At(-30, 26, 70).Rz(90).Gable(56, 50, 34, 6, violet, timber)
		p.At(-30, 52, 70).Rz(90).GableWall(50, 32, 5, cream)
		p.At(-30, 55, 74).Window(12, 16, 1, timber, pinkGlass)
		p.At(-30, 53, 0).Door(30, 56, 1, grey, wood("#6b3f96", 8, false))
		p.At(28, 50, 28).SquareWindow(32, 22, timber, pinkGlass)
		p.At(36, -16, 88).Chimney(20, 52, grey, dark)
		p.At(28, 62, 0).Box(48, 18, 22, timberL)
		p.At(14, 62, 22).Potion(6, "#ff6ab8")
		p.At(28, 64, 22).Potion(7, "#5cf0d0")
		p.At(42, 62, 22).Potion(6, "#ffd45a")
		clutter(p.At(76, 58, 0))
		p.At(-2, 56, 36).Lantern()
		return
	}
	// torre mágica
	p.Cone(92, 86, 10, grey)
	p = p.At(0, 0, 10)
	st := turretStone(pale, 52)
	p.Cone(58, 52, 70, st)
	p.At(0, 0, 70).Cone(58, 58, 7, timber)
	p.At(0, 0, 77).Cone(50, 46, 66, turretStone(pale, 48))
	p.At(0, 0, 143).Cone(48, 62, 12, timber)
	p.At(0, 0, 155).Spire(68, 128, spireTile("#7449a0", 11), 10)
	p.At(0, 0, 278).Ball(5, 5, 5, gold)
	p.At(0, 0, 288).Gem(9, 26, crystal("#e07aff", 1.2))
	p.At(0, 0, 300).Lit("light", 80, "#c07aff", .8)
	for _, x := range []float64{-1, 1} { // torreões
		q := p.At(x*58, -4, 84)
		q.At(0, 0, -20).Cone(5, 20, 20, timber)
		q.Cone(20, 20, 46, turretStone(pale, 20))
		q.At(0, 0, 46).Spire(27, 58, spireTile("#7449a0", 9), 8)
		q.At(0, 0, 103).Ball(3.4, 3.4, 3.4, gold)
		q.At(0, 20, 14).Window(9, 20, 1.6, grey, pinkGlass)
	}
	p.At(0, 53, 0).Door(32, 54, 1.6, grey, wood("#6b3f96", 8, false))
	for _, a := range []float64{-34, 0, 34} {
		p.Rz(a).At(0, 48, 92).Window(15, 34, 1.6, grey, pinkGlass)
	}
	for _, a := range []float64{-48, 48} {
		p.Rz(a).At(0, 54, 24).Window(13, 26, 1.6, grey, pinkGlass)
	}
	p.At(0, 62, 105).Mark("night", 70, "#d58aff")
	p.At(0, 66, 40).Mark("night", 60, "#d58aff")
	p.At(-74, 46, -10).Crystals(30, "#b05cff")
	p.At(-74, 50, 20).Lit("light", 66, "#b05cff", .7)
	p.At(80, 14, -10).Crystals(20, "#5ce0ff")
	clutter(p.At(62, 60, -10))
}

func Depot(p Pen, lv int) {
	if lv == 1 {
		p.Box(100, 78, 56, plankOld)
		p.At(0, 0, 56).Gable(100, 78, 28, 9, woodTile, timber)
		for _, x := range []float64{-48, 48} {
			p.At(x, 0, 56).GableWall(78, 26, 5, plankOld)
		}
		p.At(-8, 40, 0).Door(34, 46, .3, timber, doorWood)
		p.At(58, 44, 0).Crate(26)
		p.At(-64, 38, 0).Barrel(13, 28)
		p.At(-62, 62, 0).Chest()
		return
	}
	if lv == 2 {
		p.Box(150, 106, 16, grey)
		p.At(0, 0, 16).Box(142, 98, 60, cream)
		p.At(0, 49, 16).HalfTimber(142, 60, 5)
		p.At(0, 0, 76).Gable(142, 98, 54, 11, deepBlue, timber)
		for _, x := range []float64{-69, 69} {
			p.At(x, 0, 76).GableWall(98, 52, 5, cream)
		}
		p.At(0, 28, 76).Rz(90).Gable(56, 56, 36, 6, deepBlue, timber)
		p.At(0, 54, 76).Rz(90).GableWall(56, 34, 5, cream)
		p.At(0, 57, 88).Rx(-90).Cone(9, 9, 3, gold)
		p.At(-8, 54, 0).Door(42, 58, 1, grey, doorWood)
		p.At(-46, 51, 34).SquareWindow(20, 20, timber, warmGlass)
		p.At(42, 51, 34).SquareWindow(28, 20, timber, warmGlass)
		p.At(28, 58, 36).Lantern()
		p.At(48, 66, 0).Crate(26)
		p.At(76, 62, 0).Crate(28)
		p.At(74, 62, 28).Rz(20).Crate(20)
		p.At(-54, 66, 0).Barrel(13, 28)
		p.At(-78, 58, 0).Barrel(14, 30)
		p.At(-66, 84, 0).Sack(18)
		return
	}
	for i := 0; i < 2; i++ {
		p.At(0, 0, float64(i)*7).Box(198-float64(i)*14, 158-float64(i)*14, 7, pale)
	}
	p = p.At(0, 0, 14)
	p.Box(168, 126, 96, greyBig)
	p.At(0, 0, 92).Box(176, 134, 8, grey)
	p.At(0, 0, 100).Gable(150, 108, 38, 0, deepBlue, grey)
	for _, x := range []float64{-1, 1} {
		for _, y := range []float64{-1, 1} {
			p.At(x*82, y*62, 0).Box(28, 28, 112, grey)
			p.At(x*82, y*62, 112).Box(32, 32, 6, pale)
			p.At(x*82, y*62, 118).CrenelRing(12, 7, 9, 4, grey)
		}
		p.At(x*46, 65, 34).Window(20, 34, 1, pale, warmGlass)
		p.At(x*30, 66, 0).Cone(8, 7, 84, turretStone(pale, 8))
		p.At(x*30, 66, 84).Box(20, 20, 7, pale)
	}
	p.At(0, 66, 91).Rz(90).GableWall(86, 34, 14, pale)
	p.At(0, 74, 102).Rx(-90).Cone(13, 13, 4, gold)
	p.At(0, 66, 0).Arch(46, 70, 6, 1, dark)
	p.At(0, 68, 0).Arch(38, 64, 6, 1, black)
	for i := -3; i <= 3; i++ {
		x := float64(i) * 5.4
		p.At(x, 72, 0).Box(2.2, 2.2, 44+math.Sqrt(361-x*x), iron)
	}
	for _, z := range []float64{14, 32} {
		p.At(0, 72, z).Box(37, 2.4, 2.6, iron)
	}
	p.At(0, 78, -14).Steps(64, 2, pale)
	p.At(-18, 74, 40).Lantern()
	p.At(18, 74, 40).Lantern()
	p.At(112, 74, -14).Crate(26)
	p.At(-112, 70, -14).Barrel(14, 30)
}
func (p Pen) Chest() {
	p.Box(30, 20, 14, plankL)
	p.At(-15, 0, 14).Ry(90).Oval(8, 10, 1, 30, plankL)
	for _, x := range []float64{-12, 12} {
		p.At(x, 0, 0).Box(3, 21.4, 15, gold)
	}
	p.At(0, 10.4, 9).Box(6, 2, 8, gold)
}

func Gate(p Pen, lv int) {
	if lv == 1 {
		for i := 0; i < 15; i++ {
			x := -105 + float64(i)*15
			if math.Abs(x) > 34 {
				p.At(x, 0, 0).Palisade(52 + 8*hash(i, 4, 4))
			}
		}
		for _, x := range []float64{-1, 1} {
			p.At(x*32, 0, 0).Cone(8, 7, 84, log)
			p.At(x*17, 12, 0).Rz(x*40).Box(28, 4, 48, plank)
		}
		p.At(0, 0, 80).Box(84, 9, 9, timber)
		return
	}
	r, h := 34.0, 108.0
	if lv == 3 {
		r, h = 42, 138
	}
	for _, x := range []float64{-1, 1} {
		t := p.At(x*(r+36), 0, 0)
		t.Turret(r, h, grey)
		t.At(0, r+1, h*.52).Window(8, 24, 1, dark, black)
		if lv == 3 {
			t.At(0, r+3, h*.2).Banner(22, 58, "#2e5cb8", "#e5b84b", gold)
			t.At(0, 0, h+16).Cone(9, 14, 13, iron)
			t.At(0, 0, h+27).Fire(28)
			t.At(0, 20, h+40).Lit("light", 90, "#ff8a2b", .9)
		} else {
			t.At(0, 0, h+16).Flag(52, "#2e5cb8")
			t.At(0, r+3, h*.14).Lantern()
		}
	}
	p.Box(76, 40, h*.82, greyBig)
	p.At(0, 0, h*.82).Box(80, 46, 7, grey)
	p.At(0, 18, h*.82+7).Crenels(76, 9, 12, grey)
	p.At(0, -18, h*.82+7).Crenels(76, 9, 12, grey)
	p.At(0, 20, 0).Arch(62, h*.66, 6, 1, dark)
	p.At(0, 22, 0).Arch(52, h*.6, 6, 1, black)
	for i := -4; i <= 4; i++ {
		x := float64(i) * 5.8
		p.At(x, 26, 12).Box(2.6, 2.6, h*.6-38+math.Sqrt(math.Max(0, 676-x*x)), iron)
		p.At(x, 26, 4).Rx(180).At(0, 0, -8).Cone(1.6, .2, 8, iron)
	}
	for z := 20.0; z < h*.55; z += 14 {
		p.At(0, 26, z).Box(math.Min(52, 52-(z-h*.6+26)*.6), 2.4, 2.8, iron)
	}
	if lv == 3 {
		p.At(0, 23, h*.64).Rx(-90).Cone(10, 10, 3, gold)
	}
}
