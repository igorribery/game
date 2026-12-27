package main

import "math"

// Peças usadas por mais de um cenário. A frente é +y e o chão é z=0.

// ---------- materiais ----------

// stoneOf é pedra bruta com camadas e trincas; `top` cobre o que olha para cima (musgo, neve, cinza).
func stoneOf(c, top string) *Mat {
	k := hex(c)
	return &Mat{Bump: .9, F: func(s *Surf) {
		u, v := face(s)
		z := float64(s.Seed % 23)
		n, fine := fbm(u*.035+z, v*.045, 17), fbm(u*.2, v*.2+z, 12)
		layer := noise(v*.1+n*5, z, 5)
		s.Col = k.Mul((.42 + .6*n + .3*fine) * (.84 + .32*layer))
		s.H = n*7 + fine*2.4 + layer*2
		if e, _ := voronoi(u*.024+z, v*.018, 9); e < .035 {
			s.Col, s.H = s.Col.Mul(.6), s.H-1.5
		}
		if top != "" && s.N.Z > .5 && n+fine*.4 > .5 {
			s.Col = hex(top).Mul(.62 + .6*fine)
		}
	}}
}

// cover põe neve, musgo ou cinza em cima de outro material, escorrendo um pouco pela borda.
func cover(m *Mat, c string, drip float64) *Mat {
	k, q := hex(c), *m
	q.F = func(s *Surf) {
		m.F(s)
		u, v := face(s)
		n := fbm(u*.09, v*.09, s.Seed%31)
		if s.N.Z > .3 && n > .26 || s.Size.Z > 0 && math.Abs(s.N.Z) < .3 && s.P.Z > s.Size.Z-drip*noise(u*.2, 2, s.Seed%13)*1.6 {
			s.Col, s.Em, s.Gloss, s.H = k.Mul(.82+.26*n), V{}, 0, s.H+2.5
		}
	}
	return &q
}

// fluted é a pedra canelada das colunas.
func fluted(c string) *Mat {
	k := hex(c)
	return &Mat{Bump: .6, F: func(s *Surf) {
		a := math.Atan2(s.P.Y, s.P.X)
		g, n := math.Abs(math.Sin(a*7)), fbm(a*4, s.P.Z*.05, 8)
		s.Col, s.H = k.Mul((.6+.36*g)*(.72+.5*n)), g*2.5+n
		if e, _ := voronoi(a*1.2, s.P.Z*.02, 4); e < .03 {
			s.Col = s.Col.Mul(.55)
		}
	}}
}

// liquid é a superfície de água, lodo ou lava; `power` é o quanto ela acende.
func liquid(dark, light string, power float64) *Mat {
	a, b := hex(dark), hex(light)
	return &Mat{Ghost: true, NoLine: true, F: func(s *Surf) {
		n := fbm(s.W.X*.03, s.W.Y*.05+s.W.Z*.02, 8)
		w := smooth(.62, .7, math.Abs(math.Sin(n*14+s.W.Y*.08)))
		c := a.Lerp(b, clamp(n*1.3-.2, 0, 1)).Lerp(b, w*.6)
		s.Col, s.Em, s.Gloss = c.Mul(1-power*.6), c.Mul(power), .4*(1-power)
	}}
}

// falling é o mesmo líquido em queda.
func falling(dark, light string, power float64) *Mat {
	a, b := hex(dark), hex(light)
	return &Mat{Ghost: true, NoLine: true, F: func(s *Surf) {
		n := noise(s.P.X*.35, s.P.Z*.02, 5)*.6 + noise(s.P.X*.9, s.P.Z*.05, 6)*.4
		c := a.Lerp(b, smooth(.3, .75, n))
		s.Col, s.Em = c.Mul(1-power*.6), c.Mul(power)
	}}
}

// runes é uma pedra com símbolos acesos em colunas.
func runes(c, light string) *Mat {
	k, g := stoneOf(c, ""), hex(light)
	return &Mat{Bump: .9, F: func(s *Surf) {
		k.F(s)
		u, v := face(s)
		i, j := math.Floor(u/11), math.Floor(v/15)
		fu, fv := u/11-i, v/15-j
		if math.Abs(u) > 12 || fv < .2 || fv > .85 || fu < .2 || fu > .8 {
			return
		}
		h := hash(int(i), int(j), 5)
		if math.Abs(fu-.5) < .11 || math.Abs(fv-.3-.4*h) < .08 || h > .6 && math.Abs(fu-fv) < .1 {
			s.Col, s.Em = g.Mul(.4), g.Mul(1.1)
		}
	}}
}

var (
	marble   = blocks("#c9c4b8", 40, 22, 1.4, .1)
	brickOld = blocks("#8a5542", 24, 11, 1.4, .26)
	wax      = flat("#efe2bd")
	ivory    = steel("#ddd2b4", .15)
	coinGold = &Mat{Bump: 1, F: func(s *Surf) {
		u, v := s.P.X+s.P.Y*.4, s.P.Z*1.6+s.P.Y
		e, id := voronoi(u*.16, v*.16, 5)
		s.Col, s.H = hex("#e2a53a").Mul((.5+.75*id)*(.45+.55*smooth(.02, .2, e))), smooth(0, .3, e)*2.5
		if id > .86 {
			s.Col, s.Em = hex("#fff0a8"), hex("#ffe27a").Mul(.35)
		}
	}}
	carpet = &Mat{Bump: .4, F: func(s *Surf) {
		s.Col = hex("#8e2430").Mul(.8 + .4*fbm(s.P.X*.2, s.P.Y*.2, 3))
		if x := math.Abs(s.P.X) - s.Size.X/2; x > -14 && x < -8 {
			s.Col = hex("#d8a640")
		}
	}}
)

// ---------- rochas ----------

// Crag é um penhasco feito de planos: largo embaixo e quebrado no topo.
func (p Pen) Crag(r, h float64, m *Mat) {
	seed := p.S.Grp1()
	pl := []Plane{{V{0, 0, -1}, 0}}
	for i := 0; i < 3; i++ {
		n := V{(hash(i, 4, seed) - .5) * 1.1, .3 * hash(i, 5, seed), 1}.Norm()
		pl = append(pl, Plane{n, h * (.8 + .2*hash(i, 6, seed)) * n.Z})
	}
	for i := 0; i < 10; i++ {
		s, c := math.Sincos(float64(i)*.63 + .4*hash(i, 1, seed))
		n := V{c, s, r / h * (.1 + .75*hash(i, 2, seed))}.Norm()
		pl = append(pl, Plane{n, r * (.76 + .24*hash(i, 3, seed)) * math.Hypot(n.X, n.Y)})
	}
	p.New().convex(m, V{-r * 1.2, -r * 1.2, 0}, V{r * 1.2, r * 1.2, h}, V{r, r, h}, pl)
}

// Fang é uma ponta de pedra em três gomos; de cabeça para baixo vira estalactite.
func (p Pen) Fang(r, h float64, m *Mat) {
	k := p.S.Grp1()
	x, y := (hash(k, 1, 1)-.5)*r*.4, (hash(k, 2, 1)-.5)*r*.4
	p.Cone(r, r*.62, h*.34, m)
	p.At(x*.5, y*.5, h*.3).Cone(r*.68, r*.36, h*.36, m)
	p.At(x, y, h*.62).Cone(r*.4, .4, h*.38, m)
}

// ceiling pendura pontas de pedra no alto da tela.
func (p Pen) ceiling(n, seed int, tall float64, m *Mat) {
	across(n, func(i int, x float64) {
		h := tall * (.25 + .9*hash(i, 1, seed)*hash(i, 2, seed))
		q := p.At(x+60*(hash(i, 3, seed)-.5), -440+70*hash(i, 4, seed), 352).Rx(180)
		q.Fang(18+30*hash(i, 5, seed), h, m)
		if i%2 == 0 {
			q.At(30, 0, 0).Fang(16+12*hash(i, 6, seed), h*.55, m)
		}
	})
}

// cliffs faz a parede do fundo com penhascos; low e high são as alturas, e `gap` deixa ver o longe.
func (p Pen) cliffs(n, seed int, low, high, gap float64, m *Mat) {
	across(n, func(i int, x float64) {
		h := low + (high-low)*hash(i, 1, seed)
		if hash(i, 2, seed) < gap {
			h = low * .5
		}
		r := stageW / float64(n) * (.62 + .3*hash(i, 3, seed))
		p.At(x, backY+30+34*hash(i, 4, seed), 0).Rz(hash(i, 5, seed)*360).Crag(r, h, m)
	})
}

// Rubble: um monte de pedras.
func (p Pen) Rubble(s float64, m *Mat) {
	for i := 0; i < 9; i++ {
		a, d := float64(i)*2.4, s*math.Sqrt(float64(i)/9)
		p.At(math.Cos(a)*d, math.Sin(a)*d*.6, 0).Rz(float64(i)*50).Crag(s*(.24+.2*hash(i, 1, 6)), s*(.3+.5*(1-d/s)), m)
	}
}

// Pool é uma poça com borda de pedras; light vazio: sem brilho.
func (p Pen) Pool(rx, ry float64, m, rim *Mat, light string) {
	p.At(0, 0, 0).Oval(rx, ry, 1, 2, m)
	n := int(rx / 6)
	for i := 0; i < n; i++ {
		s, c := math.Sincos(2 * math.Pi * float64(i) / float64(n))
		p.At(c*rx, s*ry, 0).Rz(float64(i)*70).Crag(11+6*hash(i, 1, 3), 7+8*hash(i, 2, 3), rim)
	}
	if light != "" {
		p.At(0, ry*.4, 26).Lit("light", rx*1.9, light, .8)
	}
}

// Cascade: líquido que cai do penhasco para uma poça.
func (p Pen) Cascade(w, h float64, fall, pool, rockM *Mat, light string) {
	for _, x := range []float64{-1, 1} {
		p.At(x*(w*.5+30), -14, 0).Crag(46, h*1.12, rockM)
		p.At(x*(w*.5+24), 40, 0).Crag(28, h*.5, rockM)
	}
	p.At(0, -34, 0).Crag(w*.8, h*1.2, rockM)
	p.At(0, 52, 0).Box(w, 10, h, fall)
	p.At(0, 10, h-6).Box(w*.96, 90, 6, fall)
	p.At(0, 92, 0).Pool(w*.95, 40, pool, rockM, light)
}

// ---------- paredes e arcos ----------

// arcCurve é a altura do arco em x, para uma abertura w × h; point > 1 é gótico.
func arcCurve(x, w, h, point float64) float64 {
	t := math.Min(1, math.Abs(x)/(w/2))
	base := h - w/2*point
	if point > 1 {
		return base + math.Pow(1-t, .62)*w/2*point
	}
	return base + math.Sqrt(1-t*t)*w/2*point
}

// ArchTrim são as aduelas do arco e os dois pés.
func (p Pen) ArchTrim(w, h, d, thick, point float64, m *Mat) {
	const n = 12
	at := func(i int) (float64, float64) {
		x := -math.Cos(math.Pi*float64(i)/n) * w / 2
		return x, arcCurve(x, w, h, point)
	}
	for i := 0; i < n; i++ {
		x0, z0 := at(i)
		x1, z1 := at(i + 1)
		q := p.At((x0+x1)/2, 0, (z0+z1)/2).Ry(-math.Atan2(z1-z0, x1-x0) * 180 / math.Pi)
		q.Box(math.Hypot(x1-x0, z1-z0)*1.12, d, thick, m)
	}
	for _, x := range []float64{-1, 1} {
		p.At(x*(w/2+thick/2), 0, 0).Box(thick, d, h-w/2*point, m)
		p.At(x*(w/2+thick/2), 0, h-w/2*point-6).Box(thick+8, d+6, 9, m)
	}
}

// Bay é um pedaço de parede de largura w com um arco aberto no meio.
func (p Pen) Bay(w, h, d, ow, oh, point float64, m, trim *Mat) {
	side := (w - ow) / 2
	for _, x := range []float64{-1, 1} {
		p.At(x*(ow+side)/2, 0, 0).Box(side+1, d, h, m)
	}
	p.At(0, 0, oh).Box(ow+2, d, h-oh, m)
	const n = 16
	for i := 0; i < n; i++ {
		x0, x1 := float64(i)/n*ow-ow/2, float64(i+1)/n*ow-ow/2
		z := math.Min(arcCurve(x0, ow, oh, point), arcCurve(x1, ow, oh, point))
		p.At((x0+x1)/2, 0, z).Box(ow/n+.5, d*.96, oh-z+1, m)
	}
	p.ArchTrim(ow, oh, d+10, 20, point, trim)
}

// Column clássica: base, fuste e capitel. Quebrada, termina em diagonal e larga um pedaço no chão.
func (p Pen) Column(r, h float64, shaft, m *Mat, broken bool) {
	p.Box(r*2.9, r*2.9, r*.6, m)
	p.At(0, 0, r*.6).Cone(r*1.3, r*1.12, r*.5, m)
	if broken {
		n := V{.34, .2, .9}.Norm()
		p.At(0, 0, r).Cone(r, r*.92, h*.62, shaft, Plane{n, h * .5 * n.Z})
		p.At(r*2.6, r*1.5, r*.8).Rz(24).Ry(90).Cone(r*.9, r*.9, r*2.2, shaft)
		return
	}
	p.At(0, 0, r).Cone(r, r*.88, h-r*2.2, shaft)
	p.At(0, 0, h-r*1.3).Cone(r*.9, r*1.3, r*.7, m)
	p.At(0, 0, h-r*.6).Box(r*2.8, r*2.8, r*.6, m)
}

// GothicWindow: janela alta com rosácea simples; vidro nil deixa o vão aberto.
func (p Pen) GothicWindow(w, h float64, frame, pane *Mat) {
	if pane != nil {
		p.At(0, -2, 0).Arch(w, h, 3, 1.5, pane)
	}
	p.ArchTrim(w, h, 14, 9, 1.5, frame)
	p.Box(5, 8, h*.94, frame)
	for _, z := range []float64{.3, .58} {
		p.At(0, 0, h*z).Box(w, 6, 4, frame)
	}
	p.At(0, 4, -4).Box(w+30, 18, 6, frame)
}

// GrandDoor: porta dupla com arco, em um corpo de parede.
func (p Pen) GrandDoor(w, h float64, wall, trim, leaf *Mat) {
	p.At(0, -18, 0).Box(w+74, 40, h+52, wall)
	p.At(0, -18, h+52).Box(w+92, 50, 11, trim)
	p.At(0, 4, 0).ArchTrim(w, h, 18, 17, 1.2, trim)
	p.At(0, 2, 0).Arch(w, h, 6, 1.2, leaf)
	p.At(0, 6, 0).Box(3, 3, h*.96, iron)
	for _, z := range []float64{.2, .5} {
		p.At(0, 6, h*z).Box(w*.94, 3, 6, iron)
	}
	for _, x := range []float64{-1, 1} {
		p.At(x*w*.1, 9, h*.36).Hoop(5, 1.6, gold)
	}
}

// ---------- luz ----------

// Candles: um punhado de velas de alturas diferentes.
func (p Pen) Candles(n int) {
	for i := 0; i < n; i++ {
		a := float64(i) * 2.4
		h := 9 + 14*hash(i, n, 5)
		q := p.At(math.Cos(a)*7*math.Sqrt(float64(i)), math.Sin(a)*5*math.Sqrt(float64(i)), 0)
		q.Cone(2.8, 2.5, h, wax)
		q.Cone(4.2, 2.8, 2, wax)
		if i < 3 {
			q.At(0, 0, h-1).Blaze(8)
		}
	}
	p.At(0, 10, 26).Lit("fire", 90, fireColor, .8)
}

// Brazier: bacia de ferro com fogo, em um pé alto.
func (p Pen) Brazier(h float64, m *Mat) {
	p.Cone(13, 6, h*.16, m)
	p.Cone(4, 3.4, h, m)
	p.At(0, 0, h).Cone(8, 18, 12, m)
	p.At(0, 0, h+11).Ring(17, 3, 4, 12, m)
	p.At(0, 0, h+8).Blaze(30)
	p.At(0, 14, h+22).Lit("fire", 200, fireColor, 1.1)
}

// Mushroom que brilha.
func (p Pen) Mushroom(s float64, c string) {
	stem := skin("#d8cdb0", .3)
	cap := &Mat{Bump: .4, F: func(q *Surf) {
		e, id := voronoi(q.P.X/s*3, q.P.Y/s*3, 4)
		k := hex(c)
		q.Col, q.Em = k.Mul(.5), k.Mul(.42)
		if id > .55 && e > .12 {
			q.Col, q.Em = V{1, 1, .9}, k.Lerp(V{1, 1, 1}, .4).Mul(.8)
		}
	}}
	p.Cone(s*.16, s*.1, s*.75, stem)
	p.At(0, 0, s*.68).Ball(s*.46, s*.46, s*.3, cap, Plane{V{0, 0, -1}, s * .02})
	p.At(0, 0, s*.66).Cone(s*.2, s*.42, s*.04, stem)
}

func (p Pen) Mushrooms(s float64, c string) {
	p.Mushroom(s, c)
	p.At(s*.55, s*.2, 0).Ry(9).Mushroom(s*.62, c)
	p.At(-s*.5, s*.3, 0).Ry(-10).Mushroom(s*.48, c)
	p.At(s*.12, s*.5, 0).Mushroom(s*.3, c)
	p.At(0, s*.5, s*.6).Lit("light", s*2.6, c, .75)
}

// ---------- vida e morte ----------

// Root é uma raiz torta de a até b, com um arco no meio.
func (p Pen) Root(a, b V, r, bend float64, m *Mat) {
	k := p.S.Grp1()
	mid := func(t float64) V {
		v := a.Lerp(b, t)
		v.X += bend * math.Sin(t*math.Pi) * (.7 + .6*hash(k, int(t*9), 1))
		v.Z += math.Abs(bend) * .3 * math.Sin(t*math.Pi)
		v.Y += 24 * (hash(k, int(t*9), 2) - .3)
		return v
	}
	p.Tube(r, r*.4, m, a, mid(.25), mid(.5), mid(.75), b)
}

// BigSkull de dragão: focinho comprido, chifres para trás, visto de lado e virado para +x.
func (p Pen) DragonSkull(s float64) {
	p.At(0, 0, s*.42).Ball(s*.42, s*.3, s*.34, bone)
	p.At(s*.62, 0, s*.3).Ry(96).At(0, 0, -s*.4).Taper(s*.36, s*.44, s*.2, s*.26, s*.95, bone)
	p.At(s*.55, 0, s*.02).Ry(88).At(0, 0, -s*.5).Taper(s*.12, s*.36, s*.08, s*.2, s*.95, bone)
	for _, y := range []float64{-1, 1} {
		p.At(s*.12, y*s*.25, s*.48).Ball(s*.11, s*.08, s*.1, hollow)
		p.At(s*1.02, y*s*.13, s*.38).Ball(s*.05, s*.04, s*.03, hollow)
		p.Tube(s*.09, s*.015, bone, V{-s * .2, y * s * .2, s * .62}, V{-s * .55, y * s * .3, s * .82}, V{-s * .9, y * s * .34, s * .78}, V{-s * 1.15, y * s * .3, s * .98})
		for i := 0; i < 7; i++ {
			x := s * (.3 + .12*float64(i))
			p.At(x, y*s*(.17-.008*float64(i)), s*.22).Rx(180).Cone(s*.03, .3, s*.15, ivory)
			p.At(x+s*.05, y*s*.15, s*.07).Cone(s*.026, .3, s*.12, ivory)
		}
	}
}

// Ribcage: costelas gigantes saindo do chão.
func (p Pen) Ribcage(l, h float64, n int) {
	p.Tube(h*.07, h*.05, bone, V{-l / 2, -h * .1, h * .8}, V{0, -h * .1, h}, V{l / 2, -h * .1, h * .72}, V{l * .75, 0, h * .2})
	for i := 0; i < n; i++ {
		x := (float64(i)+.5)*l/float64(n) - l/2
		k := h * (1 - .35*math.Abs(x)/(l/2))
		for _, y := range []float64{-1, 1} {
			p.Tube(h*.045, h*.02, bone, V{x, -h * .1, k * .95}, V{x + 4, y*h*.36 - h*.1, k * .8}, V{x + 8, y*h*.42 - h*.1, k * .36}, V{x + 14, y * h * .24, 0})
		}
	}
}

// Eggs: ovos em um ninho de ossos e galhos.
func (p Pen) Eggs(s float64, c string, nest *Mat) {
	for i := 0; i < 26; i++ {
		a := float64(i) * 13.8
		p.Rz(a).At(0, s*(.95+.12*hash(i, 1, 3)), s*.06*float64(i%4)).Rz(80+20*hash(i, 2, 3)).Rod(V{0, -s * .35, 0}, V{0, s * .35, s * .1}, s*.05, s*.03, nest)
	}
	k := hex(c)
	shell := &Mat{Bump: .5, F: func(q *Surf) {
		e, id := voronoi(math.Atan2(q.P.Y, q.P.X)*1.6, q.P.Z/s*5, 6)
		q.Col = k.Mul(.4 + .4*id)
		if e < .1 {
			q.Em = k.Mul(1.1 * (1 - e/.1))
		}
		q.H = e * 3
	}}
	for i, c := range [][3]float64{{-.42, .1, .42}, {.4, .16, .4}, {0, .42, .36}, {.02, -.3, .5}} {
		p.At(c[0]*s, c[1]*s, c[2]*s*.9).Ry(float64(i*9-14)).Ball(s*c[2]*.66, s*c[2]*.66, s*c[2], shell)
	}
	p.At(0, s*.8, s*.8).Lit("light", s*2.8, c, .7)
}

// Headstone: lápide; kind muda a forma.
func (p Pen) Headstone(s float64, kind int, m *Mat) {
	p.At(0, 2, 0).Box(s*.95, s*.36, s*.12, m)
	switch kind % 3 {
	case 0:
		p.Arch(s*.7, s*1.1, s*.18, 1, m)
		p.At(0, s*.1, s*.62).Box(s*.36, 1.5, s*.07, hollow)
		p.At(0, s*.1, s*.46).Box(s*.28, 1.5, s*.06, hollow)
	case 1:
		p.Box(s*.2, s*.18, s*1.25, m)
		p.At(0, 0, s*.76).Box(s*.72, s*.18, s*.2, m)
		p.At(0, 0, s*.86).Rx(-90).At(0, 0, -s*.09).Ring(s*.24, s*.08, s*.18, 12, m)
	default:
		p.Taper(s*.5, s*.4, s*.3, s*.24, s*1.2, m)
		p.At(0, 0, s*1.2).Taper(s*.34, s*.28, 1, 1, s*.24, m)
	}
	p.At(0, s*.8, 0).Ball(s*.42, s*.72, s*.1, rock("#5b5148"))
}

// Sarcophagus com a tampa de lado; open mostra o vão.
func (p Pen) Sarcophagus(l float64, m, trim *Mat, open bool) {
	p.Box(l*1.1, l*.52, l*.08, trim)
	p.At(0, 0, l*.08).Taper(l*.94, l*.42, l, l*.46, l*.28, m)
	for i := -2; i <= 2; i++ {
		p.At(float64(i)*l*.2, l*.215, l*.13).Arch(l*.12, l*.18, 4, 1, trim)
	}
	if open {
		p.At(0, 0, l*.35).Box(l*.9, l*.38, 1.5, hollow)
		p.At(l*.14, l*.24, l*.36).Rz(9).Rx(-14).Box(l*1.02, l*.44, l*.07, trim)
		return
	}
	p.At(0, 0, l*.36).Taper(l*1.06, l*.5, l*.94, l*.36, l*.09, trim)
	p.At(0, 0, l*.45).Taper(l*.7, l*.2, l*.6, l*.12, l*.05, m)
}

// Guardian: estátua de cavaleiro ou rei, com a espada apoiada no chão.
func (p Pen) Guardian(h float64, m, trim *Mat, crown bool) {
	b := h * .2
	p.Box(h*.46, h*.4, b*.7, m)
	p.At(0, 0, b*.7).Box(h*.38, h*.33, b*.3, m)
	q := p.At(0, 0, b)
	k := h - b
	q.Taper(k*.36, k*.24, k*.25, k*.17, k*.5, m) // manto
	q.At(0, 0, k*.48).Taper(k*.24, k*.17, k*.3, k*.2, k*.28, m)
	for _, x := range []float64{-1, 1} {
		q.At(x*k*.165, 0, k*.72).Ball(k*.075, k*.085, k*.07, trim)
		q.Rod(V{x * k * .17, 0, k * .71}, V{x * k * .15, k * .1, k * .56}, k*.05, k*.04, m)
		q.Rod(V{x * k * .15, k * .1, k * .56}, V{x * k * .02, k * .2, k * .5}, k*.04, k*.036, m)
	}
	q.At(0, 0, k*.76).Cone(k*.055, k*.055, k*.06, m)
	q.At(0, k*.01, k*.9).Ball(k*.09, k*.095, k*.115, m)
	q.At(0, k*.085, k*.9).Box(k*.11, k*.03, k*.02, hollow)
	if crown {
		q.At(0, 0, k*.96).Ring(k*.085, k*.02, k*.05, 10, trim)
		for i := 0; i < 5; i++ {
			q.Rz(float64(i)*72).At(0, k*.085, k*1.0).Cone(k*.018, .3, k*.06, trim)
		}
	}
	sw := q.At(0, k*.21, 0)
	sw.Poly(k*.025, bright, [2]float64{-k * .03, k * .06}, [2]float64{0, 0}, [2]float64{k * .03, k * .06}, [2]float64{k * .03, k * .42}, [2]float64{-k * .03, k * .42})
	sw.At(0, 0, k*.42).Box(k*.2, k*.04, k*.03, trim)
	sw.At(0, 0, k*.45).Cone(k*.02, k*.02, k*.11, timber)
	sw.At(0, 0, k*.57).Ball(k*.028, k*.028, k*.028, trim)
}

// Hanging: corrente que desce do alto até z.
func (p Pen) Chain(top, z, s float64) {
	for i, h := 0, top; h > z; i, h = i+1, h-s*1.5 {
		q := p.At(0, 0, h)
		if i%2 == 1 {
			q = q.Rz(90)
		}
		q.Hoop(s*.62, s*.2, iron)
	}
}

// ---------- riqueza e trabalho ----------

func (p Pen) Hoard(s float64) {
	p.Oval(s, s*.62, .1, s*.5, coinGold)
	p.At(s*.5, s*.2, 0).Oval(s*.55, s*.36, .1, s*.26, coinGold)
	p.At(-s*.55, s*.16, 0).Oval(s*.5, s*.34, .1, s*.3, coinGold)
	for i := 0; i < 7; i++ {
		c := []string{"#ff4a5a", "#4ab8ff", "#5cf08a", "#c86aff"}[i%4]
		p.At((hash(i, 1, 5)-.5)*s*1.6, s*(.2+.3*hash(i, 2, 5)), s*.12).Ry(hash(i, 3, 5)*50-25).Gem(s*.05, s*.1, crystal(c, .6))
	}
	p.At(-s*.2, s*.1, s*.36).Cone(s*.07, s*.1, s*.12, gold)
	p.At(s*.24, s*.14, s*.26).Rz(20).Ry(28).Box(s*.03, s*.02, s*.42, bright)
	p.At(0, s*.5, s*.5).Lit("light", s*1.7, "#ffcf5a", .45)
}

// OpenChest transborda ouro.
func (p Pen) OpenChest(s float64) {
	p.Box(s, s*.62, s*.42, plankL)
	for _, x := range []float64{-.42, 0, .42} {
		p.At(x*s, 0, 0).Box(s*.08, s*.66, s*.44, gold)
	}
	p.At(0, 0, s*.38).Oval(s*.44, s*.27, .2, s*.2, coinGold)
	p.At(0, -s*.34, s*.42).Rx(16).At(-s/2, 0, 0).Ry(90).Oval(s*.12, s*.3, 1, s, plankL)
	p.At(0, s*.34, s*.24).Box(s*.16, s*.05, s*.18, gold)
}

// Stack: blocos de pedra cortada empilhados.
func (p Pen) Stack(s float64, m *Mat) {
	p.At(-s*.62, 0, 0).Rz(4).Box(s*1.15, s*.8, s*.6, m)
	p.At(s*.62, 0, 0).Rz(-5).Box(s*1.1, s*.8, s*.6, m)
	p.At(0, 0, s*.6).Rz(7).Box(s*1.2, s*.78, s*.58, m)
}

// Urn: vaso alto.
func (p Pen) Urn(h float64, m, trim *Mat) {
	p.Cone(h*.14, h*.12, h*.1, trim)
	p.At(0, 0, h*.08).Cone(h*.12, h*.27, h*.45, m)
	p.At(0, 0, h*.53).Cone(h*.27, h*.13, h*.27, m)
	p.At(0, 0, h*.52).Cone(h*.275, h*.275, h*.05, trim)
	p.At(0, 0, h*.8).Cone(h*.13, h*.2, h*.14, trim)
	for _, x := range []float64{-1, 1} {
		p.Tube(h*.028, h*.028, trim, V{x * h * .14, 0, h * .84}, V{x * h * .33, 0, h * .8}, V{x * h * .26, 0, h * .56})
	}
}

// Scaffold: andaime de madeira de n andares.
func (p Pen) Scaffold(w, h float64, n int) {
	for _, x := range []float64{-w / 2, 0, w / 2} {
		for _, y := range []float64{-22, 22} {
			p.At(x, y, 0).Cone(4, 3.6, h+14, timberL)
		}
	}
	for i := 1; i <= n; i++ {
		z := h * float64(i) / float64(n)
		p.At(0, 0, z-5).Box(w+26, 52, 5, plankL)
		z0 := h * float64(i-1) / float64(n)
		p.Rod(V{-w / 2, 25, z0}, V{0, 25, z - 6}, 2.8, 2.8, timberL)
		p.Rod(V{w / 2, 25, z0}, V{0, 25, z - 6}, 2.8, 2.8, timberL)
	}
	p.At(w*.32, 32, 0).Ladder(h)
}

func (p Pen) Ladder(h float64) {
	for _, x := range []float64{-9, 9} {
		p.At(x, 0, 0).Box(3.4, 3.4, h+10, timberL)
	}
	for z := 8.0; z < h; z += 12 {
		p.At(0, 0, z).Box(18, 3, 3, timber)
	}
}

// SnowPine é o pinheiro com neve nos galhos.
func (p Pen) SnowPine(s float64) {
	n := len(p.S.Prims)
	p.Pine(s)
	snow := leaves("#7fa2b8", "#f4fbff", .8)
	for i := n; i < len(p.S.Prims); i++ {
		if q := &p.S.Prims[i]; q.M == pineLeaf && hash(i, 1, 1) > .3 {
			q.M = snow
		}
	}
}

// Obelisk com runas acesas.
func (p Pen) Obelisk(h float64, c, light string) {
	m := runes(c, light)
	p.Box(h*.34, h*.34, h*.08, stoneOf(c, ""))
	p.At(0, 0, h*.08).Taper(h*.24, h*.24, h*.15, h*.15, h*.78, m)
	p.At(0, 0, h*.86).Taper(h*.15, h*.15, 1, 1, h*.14, stoneOf(c, ""))
	p.At(0, h*.3, h*.5).Lit("light", h*.8, light, .7)
}

// Portal: anel de pedra com um redemoinho dentro.
func (p Pen) Portal(r float64, rim *Mat, c, c2 string) {
	a, b := hex(c), hex(c2)
	swirl := &Mat{Ghost: true, NoLine: true, F: func(s *Surf) {
		d := math.Hypot(s.P.X, s.P.Z) / r
		t := math.Atan2(s.P.Z, s.P.X)
		w := .5 + .5*math.Sin(t*3+d*11+2*fbm(s.P.X*.04, s.P.Z*.04, 3))
		s.Em = a.Lerp(b, w).Mul(.45 + .9*w*(1-d*.5))
	}}
	q := p.At(0, 0, r*.92)
	q.Field(V{r, 3, r}, swirl, func(v V) float64 { return math.Max(math.Hypot(v.X, v.Z)-r*.93, math.Abs(v.Y)-2) * .8 })
	for i := 0; i < 16; i++ {
		q.Ry(float64(i)*22.5).At(0, 0, r*.9).Box(r*.37, r*.3, r*.24, rim)
	}
	for i := 0; i < 8; i++ {
		q.Ry(float64(i)*45).At(0, 0, r*1.12).Cone(r*.06, .5, r*.24, rim)
	}
	p.Box(r*1.7, r*.7, r*.14, rim)
	q.At(0, r*.6, 0).Lit("light", r*2.6, c, 1)
}

// tatter é um estandarte gasto com um símbolo.
func (p Pen) Pennant(w, h float64, c, trim string, sign *Mat) {
	p.At(0, 0, h).Rod(V{-w * .62, 0, 0}, V{w * .62, 0, 0}, 2.4, 2.4, timber)
	p.At(0, 1, h*.24).Box(w, 1.8, h*.76, cloth(c, trim))
	for _, x := range []float64{-w * .33, 0, w * .33} {
		p.At(x, 1, h*.24).Poly(1.8, cloth(c, c), [2]float64{0, -h * (.12 + .12*hash(int(x+90), 1, 2))}, [2]float64{w * .165, 1}, [2]float64{-w * .165, 1})
	}
	p.At(0, 2, h*.62).Rx(-90).Cone(w*.2, w*.2, 1.6, sign)
	p.At(0, 3, h*.62).Ry(45).At(0, 0, -w*.16).Box(w*.32, 2, w*.32, sign)
}
