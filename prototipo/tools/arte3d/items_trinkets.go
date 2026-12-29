package main

import "math"

// Anéis, acessórios e orbes.

// Band é uma argola larga em pé sobre z, com `h` de altura para cada lado.
func (p Pen) Band(r, thick, h float64, m *Mat) {
	p.Field(V{r + thick + 1, r + thick + 1, h + 1}, m, func(q V) float64 {
		a, b := math.Abs(math.Hypot(q.X, q.Y)-r)-thick, math.Abs(q.Z)-h
		return math.Hypot(math.Max(a+.8, 0), math.Max(b+.8, 0)) - .8 + math.Min(math.Max(a, b), 0)
	})
}

// ---------- anéis ----------

func signet(p Pen, k *kit) {
	p = p.At(0, 0, -8)
	p.Hoop(15, 4, k.metal)
	p.Both(func(q Pen) { q.At(12, 0, 13).Ry(-38).Taper(9, 9, 6, 8, 12, k.metal) })
	h := p.At(0, 1, 19)
	s := at(k, 9, 10, 11, 12, 12, 12, 13)
	face := mirror(P2{0, -s}, P2{s, -s}, P2{s, s}, P2{0, s}) // mesa quadrada; vira escudo e depois coroa
	if k.t >= 2 {
		face = mirror(P2{0, -s * 1.15}, P2{s * .8, -s * .5}, P2{s, s * .8}, P2{0, s})
	}
	if k.t == 4 {
		h.Both(func(q Pen) {
			q.At(s-2, 0, 4).Ry(50).Spike(3, 11, k.trim)
			q.At(s-3, 0, -4).Ry(82).Spike(2.6, 10, k.trim)
		})
	}
	if k.t == 5 {
		h.Rays(12, s-1, 2.2, 8, k.trim)
	}
	h.Puff(face, false, 3, 6, k.cloth, k.trim, 2.4)
	switch k.t {
	case 0:
		h.At(0, 6, -5).Box(3, 2, 10, k.trim)
	case 1:
		for i := 0; i < 2; i++ { // divisas de soldado
			h.At(0, 6, 1-float64(i)*5).Both(func(q Pen) { q.Ry(58).Box(2.4, 2, 7, k.metal) })
		}
	case 2:
		h.At(0, 6, -8).Box(3, 2, 16, k.metal)
		h.At(0, 6, 1).Box(15, 2, 3, k.metal)
	case 3: // juba do leão
		h.At(0, 6, 1).Rays(10, 3, 2.2, 6, k.trim)
		h.At(0, 7, 1).Ball(4.4, 3, 4.6, k.metal)
		h.Both(func(q Pen) { q.At(1.8, 9.8, 2).Ball(.9, .6, .9, k.gem) })
		h.At(0, 9.6, -.6).Ball(1.6, 1, 1.2, k.dark)
	case 4:
		h.At(0, 6, 1).Skull(6, k)
	case 5:
		h.At(0, 6, 0).Jewel(6, k)
	case 6:
		h.At(0, 6, -1).Jewel(6.4, k)
		for i := -2; i <= 2; i++ { // coroa
			h.At(float64(i)*5.4, 0, s-1).Ry(float64(i)*8).Gem(2.4, 11-math.Abs(float64(i))*1.6, ice)
		}
		h.At(0, 0, s-2).Box(26, 9, 3, k.trim)
	}
}

func weddingBand(p Pen, k *kit) {
	q := p.Rx(52).Ry(at(k, 0, 0, 0, 0))
	w := at(k, 3, 3.6, 4.6, 5.4, 5, 5.2, 5.6)
	if k.t >= 5 {
		p.At(0, -9, 10).Hoop(21, 1.3, glow(k.glow, .9))
	}
	q.Band(19, 2, w, k.metal)
	if k.t >= 1 {
		q.At(0, 0, w).Band(19, 2.6, 1, k.trim)
		q.At(0, 0, -w).Band(19, 2.6, 1, k.trim)
	}
	if k.t == 3 || k.t == 6 { // pedras em toda a volta
		for i := 0; i < 14; i++ {
			q.Rz(float64(i)*360/14).At(0, 20.6, 0).Ball(1.7, 1.4, 1.7, k.gem)
		}
	}
	if k.t == 4 { // coroa de espinhos do mártir
		for i := 0; i < 14; i++ {
			q.Rz(float64(i)*360/14).At(0, 20, w).Rx(-24+48*float64(i%2)).Spike(1.5, 8, k.trim)
		}
	}
	c := q.At(0, 21, 0)
	s := at(k, 0, .7, 1, 1.15, 1.15, 1.2, 1.3)
	if s == 0 {
		return
	}
	m := k.trim
	if k.t == 6 {
		m = ice
	}
	c.At(0, 1, -7*s).Box(3.2*s, 3, 15*s, m)
	c.At(0, 1, 1.4*s).Box(11*s, 3, 3.2*s, m)
	c.At(0, 2.6, 3*s).Jewel(at(k, 0, 1.4, 2, 2.6, 2.8, 3, 3.4), k)
	if k.t == 5 {
		p.At(0, 8, -8).Both(func(r Pen) { r.At(5, 0, 0).Ry(10).Wing(20, 4, k.feather) })
	}
}

func arcaneRing(p Pen, k *kit) {
	p = p.At(0, 0, -11)
	p.Both(func(q Pen) { // aro que se abre em duas voltas
		q.Tube(3, 1.8, k.metal, V{0, 0, -15}, V{11, 0, -11}, V{15, 0, 1}, V{10, 0, 12}, V{4, 0, 17})
		if k.t >= 2 {
			q.Tube(1.6, .6, k.trim, V{13, 2, -7}, V{19, 2, 3}, V{16, 2, 14}, V{21, 2, 19})
		}
	})
	h := p.At(0, 0, 16)
	h.Cone(3.4, 8, 5, k.trim)
	r := at(k, 5, 6, 7, 7.6, 7.6, 8, 8.4)
	stone := []*Mat{crystal("#7a7470", .1), crystal("#5a8cff", .4), k.gem, k.gem, crystal("#ff2b45", .8), crystal("#ffd45a", 1), ice}[k.t]
	if k.two != nil {
		stone = crystal(k.two[1], .7)
	}
	if k.t == 5 {
		h.At(0, -2, 13).Rays(12, 7, 1.8, 9, k.trim)
	}
	if k.t < 3 {
		h.At(0, 0, 3).Gem(r, r*2.2, stone)
	} else {
		h.At(0, 0, 13).Ball(r, r, r, stone)
	}
	n := int(at(k, 3, 4, 4, 5, 6, 4, 5))
	for i := 0; i < n; i++ {
		h.Rz(float64(i)*360/float64(n)+90).Tube(1.7, .4, k.trim, V{5, 0, 2}, V{r + 2, 0, 6}, V{r + 1.4, 0, 13}, V{r * .5, 0, 19})
	}
	switch k.t {
	case 1:
		h.At(0, 8, 5).Ball(1.8, 1.4, 1.8, k.gem)
	case 3, 6:
		h.At(0, 0, 13).Rx(24).Rz(20).Hoop(r+5, 1, k.trim)
		h.At(r+4, 3, 16).Ball(1.8, 1.8, 1.8, k.gem)
		if k.t == 6 {
			h.At(0, 0, 13).Rx(-30).Ry(40).Hoop(r+7, .8, glow("#9fe8ff", .9))
			h.At(-r-6, 4, 9).Star(3.4, k.gem)
		}
	case 4:
		for i := 0; i < 3; i++ { // gotas de sangue
			h.At(-7+float64(i)*7, 6, 2-float64(i%2)*4).Ball(1.8, 1.6, 2.6, stone)
		}
	}
}

func sproutRing(p Pen, k *kit) {
	p = p.At(0, 0, -9)
	leafy := foliage(k)
	turns := at(k, 3, 4, 5, 5)
	for s := 0; s < int(at(k, 2, 2, 3, 3)); s++ { // ramos trançados
		var pts []V
		for i := 0; i <= 32; i++ {
			a := float64(i) / 32 * 2 * math.Pi
			b := a*turns + float64(s)*2*math.Pi/at(k, 2, 2, 3, 3)
			r := 15.5 + 2.4*math.Cos(b)
			pts = append(pts, V{math.Sin(a) * r, 2.4 * math.Sin(b), math.Cos(a) * r})
		}
		m := k.wood
		if s == 1 {
			m = k.hide
		}
		p.Tube(1.9, 1.9, m, pts...)
	}
	h := p.At(0, 1, 17)
	h.Tube(2, 1, k.wood, V{0, 0, 0}, V{-1.4, 0, 6}, V{1, 0, 12}) // broto
	l := at(k, 10, 14, 15, 16)
	h.At(0, 0, 9).Both(func(q Pen) { q.At(0, 0, 0).Ry(54).Rx(-12).Leaf(l, leafy) })
	if k.t >= 2 {
		h.At(0, 0, 4).Both(func(q Pen) { q.Ry(82).Rx(-10).Leaf(l*.8, leafy) })
	}
	switch k.t {
	case 0:
		h.At(1, 0, 12).Ball(2.6, 2.6, 3, k.hide)
	case 1:
		h.At(1, 0, 11).Leaf(11, leafy)
	case 4:
		p.Rays(7, 17, 1.8, 7, k.wood)
		h.At(1, 1, 12).Gem(4, 13, k.gem)
	case 5:
		h.At(0, 3, 12).Blossom(9, flat("#fff6e0"), k.gem)
	default:
		h.At(1, 1, 11).Gem(at(k, 0, 0, 3.6, 4.4, 0, 0, 5), at(k, 0, 0, 12, 13, 0, 0, 17), k.gem)
	}
	if k.t == 3 {
		p.Both(func(q Pen) { q.At(12, 4, 9).Ball(2.2, 2, 2.2, k.gem); q.At(15, 4, 3).Ball(1.7, 1.6, 1.7, k.gem) })
	}
	if k.t == 6 {
		p.Both(func(q Pen) { q.At(15, 1, 6).Ry(66).Gem(2, 9, ice); q.At(14, 1, -7).Ry(118).Gem(2, 8, ice) })
	}
}

func boneRing(p Pen, k *kit) {
	bone := steel("#d6caa8", .15)
	p = p.At(0, 0, -9)
	band := k.dark
	if k.t == 0 || k.t == 5 {
		band = bone
	}
	for i := 0; i < 15; i++ { // vértebras
		a := float64(i)*22 + 26
		v := p.Ry(a).At(0, 0, 16)
		v.Ball(4, 3.8, 2.8, band)
		if k.t >= 1 {
			v.At(0, 0, 2).Spike(1.5, at(k, 0, 3, 4, 4, 8, 6, 5), bone)
		}
	}
	h := p.At(0, 3, 17)
	if k.t == 0 {
		h.At(0, 0, -1).Ry(70).At(0, 0, -9).Cone(2.6, 2.6, 18, bone)
		h.Both(func(q Pen) { q.At(9, 0, 1).Ball(3.6, 3.2, 3, bone); q.At(8, 0, 5).Ball(3, 3, 3, bone) })
		return
	}
	if k.t == 6 { // o olho do abismo
		h.At(0, 0, 4).Ball(11, 9, 10, flat("#1a1030"))
		h.At(0, 5, 4).Ball(6.4, 5, 7, crystal("#7fe9ff", .9))
		h.At(0, 9, 4).Ball(1.4, 2, 5, black)
		h.At(0, 1, 4).Rays(8, 10, 2.4, 8, crystal("#b79cff", .6))
		return
	}
	h.At(0, 1, 3).Skull(at(k, 0, 8.6, 9.4, 9.6, 10, 10), k)
	switch k.t {
	case 2:
		h.At(0, -2, 6).Puff(mirror(P2{0, -8}, P2{12, -9}, P2{12, 4}, P2{0, 15}), true, 5, 5, k.cloth, k.trim, 1.6)
	case 3:
		h.At(0, 0, 10).Both(func(q Pen) { q.Tube(3, .4, k.trim, V{6, 0, 0}, V{14, 0, 1}, V{18, 0, 7}, V{14, 0, 14}) })
	case 4:
		h.At(0, 0, 9).Both(func(q Pen) { // machados do carrasco
			q.Ry(48).At(0, -4, -12).Cone(1.4, 1.4, 34, k.wood)
			q.Ry(48).At(0, -4, 16).Puff([]P2{{0, -5}, {9, -8}, {11, 0}, {9, 8}, {0, 5}}, true, 3, 1.8, k.metal, k.trim, 1)
		})
	case 5:
		h.At(0, -1, 14).Rx(76).Hoop(9, 1.1, glow(k.glow, .9))
		h.At(0, 0, 11).Rays(1, 4, 2.4, 10, bone)
		h.At(0, 0, 11).Both(func(q Pen) { q.At(4, 0, 0).Ry(24).Spike(2.2, 11, bone) })
	}
}

func thumbGuard(p Pen, k *kit) {
	// dedal de couro do arqueiro: cano largo, com a aba que segura a corda
	p = p.Ry(14).At(0, 0, -4)
	p.At(0, 0, -5).Rx(16).Band(13, 2.6, 11, k.hide)
	p.At(0, 0, -5).Rx(16).At(0, 0, 10.4).Band(13, 3.2, 1.6, k.trim)
	p.At(0, 0, -5).Rx(16).At(0, 0, -10.4).Band(13, 3.2, 1.6, k.trim)
	for z := -10.0; z < 2; z += 5 {
		p.At(11, 9, z).Ry(50).At(0, 0, -3).Cone(.8, .8, 6, k.trim)
		p.At(11, 9, z).Ry(-50).At(0, 0, -3).Cone(.8, .8, 6, k.trim)
	}
	l := at(k, 20, 24, 27, 28, 28, 28, 30)
	tip := []P2{{-8, -12}, {8, -12}, {9, 2}, {0, l}, {-9, 2}}
	m := k.hide
	if k.t >= 1 {
		m = k.metal
	}
	p.At(-1, 13, 0).Rx(6).Puff(tip, k.t < 2, 5, 3, m, k.trim, at(k, 1, 1.4, 1.8, 2)) // aba em ponta de flecha
	if k.t >= 2 {
		p.At(-1, 15.6, -9).Box(1.4, 2, at(k, 0, 0, 22, 14, 14, 14, 14), k.dark)
	}
	switch k.t {
	case 0:
		p.At(-1, 16, -4).Box(5, 1.6, 6, k.lining)
	case 3:
		p.At(-6, 12, 4).Ry(-34).Leaf(24, k.feather)
		p.At(5, 12, 4).Ry(34).Leaf(24, k.feather)
	case 4:
		p.Both(func(q Pen) {
			for i := 0; i < 3; i++ {
				q.At(9, 10, 6-float64(i)*8).Ry(48+float64(i)*16).Spike(2.4, 12, k.trim)
			}
		})
	case 5:
		p.Both(func(q Pen) { q.At(8, 9, -4).Ry(2).Wing(20, 4, k.feather) })
	case 6:
		for i := 0; i < 3; i++ {
			z := 8 - float64(i)*10
			p.Tube(1.6, .3, glow("#a8f0ff", .8), V{-12, 12, z}, V{0, 19, z + 5}, V{14, 12, z + 7}, V{24, 4, z + 14})
		}
	}
	if k.t >= 1 {
		p.At(-1, 16.4, 4).Jewel(at(k, 0, 2.4, 3, 3.6, 3.6, 4, 4.4), k)
	}
}

func gearRing(p Pen, k *kit) {
	r := at(k, 19, 20, 20, 20, 20, 18, 20)
	if k.t == 5 {
		p.At(0, -4, 0).Both(func(q Pen) { q.At(12, 0, -4).Ry(4).Wing(20, 4, k.feather) })
	}
	teeth := int(at(k, 8, 10, 10, 12, 9, 10, 12))
	m := k.metal
	if k.t == 6 {
		m = ice
	}
	p.Hoop(r*.74, r*.2, k.metal)
	p.At(0, 2.6, 0).Hoop(r*.74, r*.1, k.trim)
	for i := 0; i < teeth; i++ {
		if k.t == 0 && i == 2 {
			continue // dente quebrado
		}
		q := p.Ry(float64(i)*360/float64(teeth)).At(0, 0, r*.86)
		if k.t == 4 {
			q.Spike(r*.2, r*.5, k.trim)
		} else {
			q.Taper(r*.34, 7, r*.24, 6, r*.32, m)
		}
	}
	for i := 0; i < teeth; i++ { // rebites
		p.Ry((float64(i)+.5)*360/float64(teeth)).At(0, 4, r*.74).Ball(1, 1, 1, k.dark)
	}
	if k.t >= 2 { // segunda engrenagem encaixada na de fora
		g := p.At(r*.78, 5, r*.7)
		g.Gear(at(k, 0, 0, 8, 9, 8.4, 8, 9.4), 8, k.trim)
		g.At(0, 1, 0).Jewel(at(k, 0, 0, 2.8, 3.4), k)
	}
	if k.t == 3 {
		p.At(-r*.74, 5, -r*.7).Gear(7, 8, k.metal)
		p.At(-r*.74, 6, -r*.7).Jewel(2, k)
	}
	if k.t == 1 {
		p.At(0, 4, r*.76).Jewel(3, k)
	}
}

// ---------- acessórios ----------

// necklace pendura contas em arco; `drop` estica para baixo.
func (p Pen) necklace(n int, w, top, drop float64, bead func(q Pen, i int)) {
	for i := 0; i <= n; i++ {
		a := math.Pi * 2 * (float64(i)/float64(n)*.86 + .07) // o vão fica em cima
		x, z := math.Sin(a)*w, math.Cos(a)
		if z > 0 {
			z *= top
		} else {
			z *= drop
			x *= 1 - .35*z*z/(drop*drop)
		}
		bead(p.At(x, 0, z), i)
	}
}

func medal(p Pen, k *kit) {
	stripe := &Mat{F: func(s *Surf) {
		if math.Abs(s.P.X) < 2.2 {
			k.lining.F(s)
			return
		}
		k.cloth.F(s)
	}}
	p.Both(func(q Pen) {
		q.At(7, 0, 17).Ry(-24).Puff(mirror(P2{0, -14}, P2{6, -14}, P2{6, 13}, P2{0, 13}), false, 1.4, 2, stripe, nil, 0)
	}) // fita
	p.At(0, 1, 28).Box(at(k, 24, 26, 28), 5, 4, k.trim)
	h := p.At(0, 3, -10)
	r := at(k, 11, 12, 12, 13, 12, 12, 13)
	switch k.t {
	case 2: // cruz do cavaleiro
		for i := 0; i < 4; i++ {
			h.Ry(float64(i)*90).At(0, 0, 3).Taper(5, 4, 13, 4, 15, k.trim)
		}
	case 4:
		h.Rays(9, r-2, 3, 10, k.trim)
	case 5:
		h.At(0, -2, 2).Both(func(q Pen) { q.At(7, 0, 0).Ry(-4).Wing(23, 5, k.feather) })
	case 6:
		for i := 0; i < 8; i++ {
			h.Ry(float64(i)*45).At(0, -1, r-3).Gem(3, 11-3*float64(i%2), ice)
		}
	}
	h.At(0, 0, r+1).Hoop(3, 1.2, k.metal)
	h.Rx(-90).Cone(r, r*.94, 3, k.metal)
	h.At(0, 3, 0).Hoop(r-1.4, 1.2, k.trim)
	e := h.At(0, 4, 0)
	switch k.t {
	case 0:
		e.At(0, -1, 0).Ry(38).At(0, 0, -6).Box(1.4, 1.4, 12, k.dark) // riscos
		e.At(3, -1, 0).Ry(30).At(0, 0, -4).Box(1, 1.4, 8, k.dark)
	case 1:
		e.Star(9, k.trim)
	case 2:
		e.Jewel(5, k)
	case 3: // leão
		e.Rays(12, 4, 2.4, 6, k.trim)
		e.At(0, 1, 0).Ball(6, 4, 6, k.metal)
		e.Both(func(q Pen) { q.At(2.4, 5, 1.4).Ball(1.1, .8, 1.1, k.gem); q.At(4.4, 2, 5).Ball(1.8, 1.4, 1.8, k.trim) })
		e.At(0, 5, -2).Ball(2, 1.2, 1.5, k.dark)
	case 4: // olho do dragão
		e.Ball(8, 4, 6, k.gem)
		e.At(0, 3.4, 0).Ball(1.4, 1.4, 5, black)
	default:
		e.Star(9, k.metal)
		e.At(0, 3, 0).Jewel(4.4, k)
	}
}

func rosary(p Pen, k *kit) {
	big := []*Mat{k.wood, k.metal, k.trim, k.trim, k.trim, k.metal, ice}[k.t]
	small := []*Mat{k.wood, k.metal, k.metal, k.gem, k.dark, k.gem, k.metal}[k.t]
	p.At(0, 0, 11).necklace(int(at(k, 18, 20, 22, 24, 22, 24, 24)), 18, 17, 15, func(q Pen, i int) {
		if i%4 == 0 {
			q.Ball(3, 3, 3, big)
			return
		}
		q.Ball(2, 2, 2, small)
	})
	for i := 0; i < 2; i++ {
		p.At(0, 1, -6-float64(i)*4).Ball(2.2, 2.2, 2.2, big)
	}
	c := p.At(0, 2, -19)
	m := []*Mat{k.wood, k.metal, k.trim, k.trim, k.trim, k.trim, ice}[k.t]
	if k.t == 3 {
		c.At(0, -1, 2).Rays(12, 3, 1.6, 9, k.trim)
	}
	if k.t == 5 {
		c.At(0, -2, 1).Both(func(q Pen) { q.At(2, 0, 0).Wing(18, 4, k.feather) })
	}
	c.At(0, 0, -12).Box(4, 3, 22, m)
	c.At(0, 0, 0).Box(15, 3, 4, m)
	if k.t == 2 || k.t == 4 { // pontas trabalhadas
		for _, e := range []P2{{8, 2}, {-8, 2}, {0, 10}, {0, -13}} {
			if k.t == 2 {
				c.At(e[0], 0, e[1]).Ball(3, 2, 3, k.metal)
			} else {
				c.At(e[0]*.8, 0, 2+(e[1]-2)*.8).Ry(math.Atan2(e[0], e[1]-2)*180/math.Pi).Spike(3, 9, k.metal)
			}
		}
	}
	if k.t >= 1 {
		c.At(0, 2, 2).Jewel(at(k, 0, 1.8, 2.6, 3.2, 3.2, 3.4, 4), k)
	}
	if k.t == 6 {
		c.At(0, 0, 2).Hoop(9, 1, glow("#bff0ff", .9))
	}
}

func moonAmulet(p Pen, k *kit) {
	p.Both(func(q Pen) { // corrente fina em V
		for i := 0; i < 9; i++ {
			u := float64(i) / 8
			q.At(4+u*17, 0, 8+u*21-3*math.Sin(u*math.Pi)).Ball(1.6, 1.3, 1.9, k.metal)
		}
	})
	h := p.At(0, 1, -9)
	r := at(k, 13, 14, 15, 16, 16, 17, 17)
	var moon []P2 // lua crescente aberta para cima
	for i := 0; i <= 14; i++ {
		a := rad(-140 + float64(i)*20)
		moon = append(moon, P2{math.Sin(a) * r, -math.Cos(a) * r})
	}
	for i := 14; i >= 0; i-- {
		a := rad(-140 + float64(i)*20)
		moon = append(moon, P2{math.Sin(a) * r * .74, -math.Cos(a)*r*.7 + r*.26})
	}
	mat := k.trim
	if k.t == 6 {
		mat = ice
	}
	if k.t == 5 { // eclipse
		h.At(0, -3, 2).Rays(16, r-4, 2, 10, glow("#ffd45a", .8))
	}
	h.Puff(moon, false, 3, 3.6, mat, nil, 0)
	h.At(0, 0, r-1).Hoop(3, 1.1, k.metal)
	c := h.At(0, 1, 3)
	switch k.t {
	case 0:
		c.Gem(4, 9, crystal("#7a7470", .1))
		c.At(-2, 4, 1).Ry(24).Box(1, 2, 8, black)
	case 1:
		c.Jewel(5, k)
	case 2, 6:
		c.Star(at(k, 0, 0, 9, 0, 0, 0, 10), k.gem)
	case 3:
		c.Star(10, k.metal)
		c.At(0, 3, 0).Jewel(4, k)
	case 4:
		c.Ball(6, 5, 6, crystal("#ff2b45", .7))
		for i := 0; i < 3; i++ {
			h.At(-7+float64(i)*7, 0, -r-3+math.Abs(float64(i)-1)*2).Ball(2, 1.8, 3.4, crystal("#ff2b45", .7))
		}
	case 5:
		c.Ball(9, 5, 9, flat("#1c1420"))
		c.Hoop(9.4, 1.4, k.trim)
	}
	if k.t == 6 {
		h.At(0, 0, 2).Rx(20).Ry(20).Hoop(r+4, .9, k.trim)
		h.At(r+2, 3, 8).Ball(2, 2, 2, k.gem)
	}
	if k.t == 3 {
		for _, x := range []float64{-9, 0, 9} {
			h.At(x, 1, -r-2+math.Abs(x)*.3).Ball(1.6, 1.4, 2.6, k.gem)
		}
	}
}

func leafNecklace(p Pen, k *kit) {
	leafy := foliage(k)
	n := int(at(k, 14, 16, 16, 16))
	p.At(0, 0, 6).necklace(n, 21, 22, 14, func(q Pen, i int) {
		if i%2 == 0 || k.t < 1 {
			q.Ball(3.4, 3, 2.9, k.wood)
		} else {
			q.Ball(2.4, 2.2, 2.2, k.trim)
		}
	})
	h := p.At(0, 1, -8)
	count := int(at(k, 0, 3, 5, 5, 5, 5, 5))
	for i := 0; i < count; i++ { // leque de folhas
		u := float64(i) - float64(count-1)/2
		h.At(u*5, 1-math.Abs(u)*.4, math.Abs(u)*2.4).Ry(180-u*22).Leaf(at(k, 0, 19, 18, 18)-math.Abs(u)*2, leafy)
	}
	switch k.t {
	case 0: // sementes penduradas
		for i := -2; i <= 2; i++ {
			u := float64(i)
			h.At(u*6, 1, -3+math.Abs(u)*2.4).Ball(2.6, 2.2, 4.4, []*Mat{k.hide, k.lining}[(i+2)%2])
		}
	case 2: // gotas do riacho
		h.At(0, 4, -2).Ball(4.6, 3.4, 6, crystal("#6ee7f5", .5))
	case 3:
		h.At(0, 3, -3).Gem(5, 11, crystal("#ffa62b", .6))
		h.At(0, 3, -3).Rx(180).Gem(5, 5, crystal("#ffa62b", .6))
	case 4:
		h.At(0, 4, 0).Both(func(q Pen) { q.Tube(2.4, .3, k.wood, V{2, 0, 0}, V{10, 0, 2}, V{14, 0, -5}, V{11, 0, -13}) })
		h.At(0, 4, 0).Jewel(4.4, k)
	case 5:
		h.At(0, 5, -1).Blossom(9, flat("#ffe3ee"), k.gem)
		h.Both(func(q Pen) { q.At(13, 4, 5).Blossom(5, flat("#fffbe8"), k.trim) })
	case 6:
		for i := -1; i <= 1; i++ {
			h.At(float64(i)*6, 5, 0).Ry(180-float64(i)*20).Gem(3, 15-3*math.Abs(float64(i)), ice)
		}
	default:
		h.At(0, 4, 0).Jewel(3.4, k)
	}
}

func toothTalisman(p Pen, k *kit) {
	bone := steel("#d6caa8", .15)
	cord := k.lining
	p.Both(func(q Pen) {
		q.Tube(1.5, 1.7, cord, V{4, -1, 30}, V{17, 0, 22}, V{19, 0, 8}, V{10, 1, -3}, V{0, 2, -6})
	})
	m := bone
	if k.t == 6 {
		m = crystal("#b79cff", .6)
	}
	p.Both(func(q Pen) { // fileira de dentes
		for i := 0; i < int(at(k, 3, 2, 3, 2, 3, 3, 3)); i++ {
			u := float64(i)
			q.At(18-u*4.6, 1.6, 4-u*5).Ry(168-u*4).Spike(2.5, at(k, 10, 9, 10, 10, 12), m)
		}
	})
	h := p.At(0, 4, -10)
	switch k.t {
	case 0:
		h.At(0, -1, 4).Ry(180).Spike(4.4, 22, bone)
		h.At(0, -1, 2).Oval(4.6, 4.4, 1, 3.4, k.hide)
	case 6: // olho preso em garras
		h.Ball(9, 7, 9, flat("#1a1030"))
		h.At(0, 4, 0).Ball(5.4, 4, 6, crystal("#7fe9ff", .9))
		h.At(0, 7.4, 0).Ball(1.2, 1.6, 4.4, black)
		h.At(0, 1, 0).Rays(6, 8, 2.4, 9, k.trim)
	default:
		if k.t == 2 {
			h.At(0, -2, -2).Rx(-90).Cone(15, 14, 2.4, k.dark)
			h.At(0, .4, -2).Hoop(14, 1.3, k.trim)
		}
		if k.t == 4 {
			h.At(0, -2, 0).Both(func(q Pen) { // foices cruzadas
				q.Ry(140).At(0, 0, -14).Cone(1.3, 1.3, 32, k.wood)
				q.Ry(140).At(0, 0, 17).Puff([]P2{{0, 2}, {9, 0}, {15, -8}, {8, -4}, {0, -2}}, true, 2, 1.5, k.metal, nil, 0)
			})
		}
		h.Skull(at(k, 0, 9, 9, 10, 9.6, 10), k)
		if k.t == 1 {
			for i := -1; i <= 1; i++ {
				h.At(float64(i)*5, 0, -11).Ball(1.8, 1.6, 4, k.gem)
			}
		}
		if k.t == 3 {
			h.At(0, 0, 5).Both(func(q Pen) { q.Tube(3.4, .4, k.trim, V{7, 0, 0}, V{16, 0, -2}, V{20, 0, -10}, V{14, 0, -17}) })
		}
		if k.t == 5 {
			h.At(0, -3, -2).Both(func(q Pen) { q.At(6, 0, 0).Ry(24).Wing(18, 4, bone) })
			h.At(0, 0, 12).Rx(76).Hoop(8, 1.1, glow(k.glow, .9))
		}
	}
}

func fangPendant(p Pen, k *kit) {
	bone := steel("#e6dcc0", .3)
	p.Both(func(q Pen) { q.Tube(1.3, 1.5, k.hide, V{16, -1, 30}, V{12, 0, 18}, V{5, 0, 8}, V{0, 1, 4}) }) // cordão em V
	h := p.At(0, 2, 2)
	fang := bone
	if k.t == 6 {
		fang = ice
	}
	n := int(at(k, 0, 1, 2, 3, 0, 0, 2))
	for i := 0; i < n; i++ { // penas de lado
		h.At(-3-float64(i)*2.4, -1-float64(i)*.4, 0).Ry(196+float64(i)*20).Leaf(27-float64(i)*3, []*Mat{k.feather, k.cloth, k.feather}[i])
	}
	if k.t == 5 {
		h.At(0, -2, -2).Both(func(q Pen) { q.At(3, 0, 0).Ry(26).Wing(25, 5, k.feather) })
	}
	switch k.t {
	case 0: // ossinho amarrado
		h.At(0, 0, -20).Cone(2.6, 2.6, 18, bone)
		for _, z := range []float64{-21, -1} {
			h.Both(func(q Pen) { q.At(2.6, 0, z).Ball(3.4, 3, 3.4, bone) })
		}
		return
	case 3: // garra de falcão
		h.Tube(5, .3, fang, V{2, 0, 0}, V{9, 0, -9}, V{8, 0, -20}, V{0, 0, -27})
		h.Tube(4, .3, fang, V{5, 1, 0}, V{15, 1, -6}, V{17, 1, -15}, V{12, 1, -22})
	case 4: // colar de espinhos
		for i := -2; i <= 2; i++ {
			u := float64(i)
			h.At(u*5, 0, math.Abs(u)*3).Ry(180-u*16).Spike(3, 26-math.Abs(u)*5, []*Mat{k.trim, bone}[(i+2)%2])
		}
	default:
		h.Tube(5.4, .3, fang, V{2, 1, 0}, V{6, 1, -9}, V{4, 1, -20}, V{-3, 1, -28})
	}
	h.At(at(k, 0, 2, 2, 3, 0, 1, 2), 1, -3).Oval(at(k, 0, 6, 6.4, 8, 11, 7, 6.6), 6, 1, 5, k.trim)
	h.At(at(k, 0, 2, 2, 3, 0, 1, 2), 7, -.4).Jewel(at(k, 0, 2, 2.8, 3.2, 3.4, 3.6, 4), k)
	if k.t == 6 {
		for i := 0; i < 2; i++ {
			z := -8 - float64(i)*9
			h.Tube(1.5, .3, glow("#a8f0ff", .8), V{-8, 5, z - 3}, V{3, 8, z}, V{14, 5, z + 1}, V{20, 1, z + 8})
		}
	}
}

func pocketWatch(p Pen, k *kit) {
	p.Tube(1.2, 1.2, k.lining, V{2, -1, 14}, V{8, -1, 22}, V{16, -1, 20}, V{20, -1, 28}) // corrente
	for i := 0; i < 7; i++ {
		u := float64(i) / 6
		p.At(3+u*18, 0, 16+u*12+3*math.Sin(u*7)).Ball(2, 1.6, 2, k.metal)
	}
	h := p.At(-2, 0, -9)
	r := at(k, 15, 16, 16, 17, 15.6, 15, 16)
	if k.t == 5 {
		h.At(0, -4, 2).Both(func(q Pen) { q.At(9, 0, 0).Ry(-8).Wing(24, 4, k.feather) })
	}
	if k.t == 4 {
		h.Rays(10, r-1, 2.8, 8, k.trim)
	}
	if k.t == 6 {
		for i := 0; i < 6; i++ {
			h.Ry(float64(i)*60+30).At(0, -1, r-3).Gem(2.8, 11, ice)
		}
	}
	if k.t == 2 { // tampa aberta
		h.At(-13, -3, 8).Ry(-40).Rx(-90).Cone(12, 11, 2, k.metal)
	}
	h.Rx(-90).Cone(r, r*.95, 4, k.metal)
	h.At(0, 4, 0).Hoop(r-1.6, 1.8, k.trim)
	h.At(0, 0, r).Cone(3, 3.4, 4, k.trim)
	h.At(0, 0, r+5).Hoop(3, 1, k.metal)
	f := h.At(0, 4.4, 0)
	face := flat("#efe6cc")
	if k.t >= 4 {
		face = flat("#1d2430")
	}
	f.Rx(-90).Cone(r-3, r-3, .6, face)
	ink := k.dark
	if k.t >= 4 {
		ink = k.gem
	}
	for i := 0; i < 12; i++ {
		s := 1.0
		if i%3 == 0 {
			s = 1.6
		}
		f.Ry(float64(i)*30).At(0, 1, r-6).Box(s, 1, 2.4, ink)
	}
	if k.t == 3 || k.t == 6 { // mecanismo à mostra
		f.At(4, 1, -4).Gear(5, 8, k.trim)
		f.At(-4.4, 1, -3).Gear(3.6, 7, k.metal)
	}
	hour, minute := at(k, 128, 305, 300, 40, 180, 60, 330), at(k, 200, 60, 0, 300, 0, 0, 60)
	f.At(0, 2, 0).Ry(hour).Cone(1.3, .5, r*.45, ink)
	f.At(0, 2.4, 0).Ry(minute).Cone(1, .4, r*.66, ink)
	f.At(0, 2.6, 0).Ball(1.6, 1, 1.6, k.gem)
	if k.t == 0 { // vidro trincado
		f.At(3, 2, 3).Ry(40).Box(.7, 1, 9, k.dark)
		f.At(3, 2, 3).Ry(100).Box(.7, 1, 7, k.dark)
	}
}

// ---------- orbes ----------

func flameOrb(p Pen, k *kit) {
	c := [7]P3{{"#5a4a44", "#a08878"}, {"#a83a1a", "#ff9a4a"}, {"#ff6a1f", "#ffd45a"}, {"#ff8a1f", "#fff0a0"}, {"#d8142a", "#ff8a5a"}, {"#ffb02e", "#fffbd8"}, {"#2b6aff", "#c8f4ff"}}[k.t]
	if k.two != nil {
		c = *k.two
	}
	power := at(k, .05, .3, .45, .55, .6, .8, .8)
	core := &Mat{F: func(s *Surf) {
		n := fbm(s.P.X*.13+s.P.Y*.1, s.P.Z*.13, 8)
		f := smooth(.35, .75, n+.18*s.N.Z)
		s.Col = hex(c[0]).Mul(.55).Lerp(hex(c[1]), f*f)
		s.Em, s.Gloss = hex(c[0]).Lerp(hex(c[1]), f).Mul(power*(.4+.8*f)), 1.4
	}}
	r := at(k, 14, 15, 15, 15, 15, 16, 16)
	o := p.At(0, 0, 2)
	flames := int(at(k, 0, 0, 5, 7, 7, 0, 7))
	for i := 0; i < flames; i++ {
		a := (float64(i) - float64(flames-1)/2) * 23
		o.At(0, -4, 0).Ry(a).At(0, 0, r-4).Cone(5, .2, 15+6*hash(i, 2, k.t)-math.Abs(a)*.07, glow(c[i%2], .75))
	}
	if k.t == 5 {
		o.At(0, -4, 0).Rays(14, r-3, 2.6, 11, k.trim)
	}
	o.Ball(r, r, r, core)
	if k.t == 0 {
		o.At(-3, r-.6, 3).Ry(28).Box(1.2, 2, 12, black)
		o.At(1, r-.6, 0).Ry(-40).Box(1, 2, 8, black)
	}
	n := int(at(k, 3, 3, 4, 4, 5, 3, 4))
	for i := 0; i < n; i++ { // garras do pé
		p.At(0, 0, -17).Rz(float64(i)*360/float64(n)+90).Tube(2.6, .5, k.trim, V{3, 0, 0}, V{r, 0, 3}, V{r + 3, 0, 14}, V{r - 1, 0, at(k, 22, 24, 27, 29, 32, 24, 28)})
	}
	p.At(0, 0, -21).Cone(6, 5, 5, k.metal)
	p.At(0, 0, -26).Cone(at(k, 10, 11, 12), 7, 5, k.trim)
	if k.t >= 3 {
		p.At(0, 8, -22).Jewel(3, k)
	}
	if k.t == 6 {
		o.Rx(20).Ry(24).Hoop(r+6, 1.1, k.trim)
		o.At(r+4, 6, 8).Ball(2.2, 2.2, 2.2, k.gem)
	}
}

func worldSeed(p Pen, k *kit) {
	leafy := foliage(k)
	c := [7]P3{{"#6a4a2a", "#b89060"}, {"#4a7a2a", "#c8e46a"}, {"#1f7a80", "#7af0e0"}, {"#c8641a", "#ffd45a"}, {"#8a1428", "#ff6a5a"}, {"#d8b45a", "#fffbe0"}, {"#3a7ad8", "#c8f8ff"}}[k.t]
	if k.two != nil {
		c = *k.two
	}
	power := at(k, 0, .15, .35, .5, .55, .6, .75)
	husk := &Mat{Bump: .6, F: func(s *Surf) { // casca com gomos
		a := math.Atan2(s.P.Y, s.P.X)
		g := math.Abs(math.Sin(a*4 + s.P.Z*.06))
		f := smooth(.1, .8, g)
		s.Col, s.H, s.Gloss = hex(c[0]).Lerp(hex(c[1]), f*.7+.1*s.N.Z), f*3, .5
		s.Em = hex(c[1]).Mul(power * (1 - f))
	}}
	s := at(k, .88, .94, 1, 1, 1.02, 1.04, 1.06)
	q := p.At(0, 0, -2)
	q.Field(V{18, 18, 24}, husk, func(v V) float64 { // semente: larga embaixo, pontuda em cima
		z := clamp((v.Z/s+17)/37, 0, 1)
		w := 15 * s * math.Pow(math.Sin(math.Pi*math.Pow(z, .72)), .8)
		return math.Max(math.Hypot(v.X, v.Y)-w, math.Abs(v.Z-1.5*s)-18.6*s) * .55
	})
	n := int(at(k, 4, 5, 6, 6, 7, 6, 7))
	for i := 0; i < n; i++ { // raízes que abraçam a semente
		h := at(k, 4, 10, 16, 18, 20, 18, 22) * (.7 + .5*hash(i, 5, 2))
		p.At(0, 0, -22).Rz(float64(i)*360/float64(n)+20).Tube(2.6, .5, k.wood, V{11, 0, -5}, V{7, 0, 0}, V{14.6 * s, 2, 9}, V{15.4 * s, 4, 9 + h*.5}, V{11 * s, 6, 9 + h})
	}
	top := p.At(0, 0, 17*s)
	top.Tube(1.8, .9, k.wood, V{0, 0, -2}, V{-1, 0, 4}, V{1, 0, 9})
	switch k.t {
	case 0:
		p.At(4, 12, 0).Ry(16).Box(1.2, 5, 14, black)
	case 5:
		top.At(0, 2, 8).Blossom(9, flat("#ffe3ee"), k.gem)
	case 6:
		for i := -1; i <= 1; i++ {
			top.At(0, 0, 3).Ry(float64(i)*38).Gem(3, 13, ice)
		}
	default:
		top.At(0, 0, 6).Both(func(r Pen) { r.Ry(56).Leaf(at(k, 0, 12, 13, 14, 12), leafy) })
	}
	if k.t >= 2 {
		p.Both(func(r Pen) { r.At(9, 9, -18).Ry(64).Leaf(14, leafy) })
	}
	if k.t == 4 {
		p.Both(func(r Pen) {
			for i := 0; i < 3; i++ {
				r.At(13, 3, 6-float64(i)*8).Ry(56+float64(i)*18).Spike(2.2, 11, k.wood)
			}
		})
	}
	if k.t >= 2 {
		p.At(0, 15*s, -4).Jewel(at(k, 0, 0, 3, 3.6, 3.6, 4, 4.6), k)
	}
}

func reliquary(p Pen, k *kit) {
	light := [7]string{"#8a7a5a", "#d8e4f0", "#8fc0ff", "#ffc84a", "#ff5a5a", "#fff0b0", "#a8f0ff"}[k.t]
	if k.two != nil {
		light = k.two[1]
	}
	if k.t == 5 {
		p.At(0, -5, 4).Both(func(q Pen) { q.At(9, 0, -2).Wing(24, 5, k.feather) })
	}
	if k.t == 3 || k.t == 6 {
		m := k.trim
		if k.t == 6 {
			m = ice
		}
		p.At(0, -5, 1).Rays(16, 12, 2, at(k, 0, 0, 0, 13, 0, 0, 14), m)
	}
	inner := &Mat{F: func(s *Surf) { // luz guardada no vidro
		f := smooth(16, 0, math.Hypot(s.P.X, s.P.Z))
		s.Col, s.Em, s.Gloss = hex(light).Mul(.5), hex(light).Mul(at(k, .08, .3, .4, .55, .5, .7, .7)*(.35+f)), 1.4
	}}
	p.At(0, 0, -15).Oval(11, 9, 1, 26, inner) // cápsula de vidro
	p.At(0, 0, 11).Ball(11, 9, 9, inner)
	pillars := int(at(k, 2, 2, 4, 4, 4, 4, 4))
	for i := 0; i < pillars; i++ {
		x := 12 - 25*float64(i)/float64(pillars-1)
		if pillars > 2 && (i == 1 || i == 2) {
			x *= .42
		}
		p.At(x+.5, 9*math.Sqrt(math.Max(.05, 1-x*x/160)), -16).Cone(1.7, 1.5, 29, k.trim)
	}
	p.At(0, 0, -20).Oval(14, 11, .94, 5, k.trim)
	p.At(0, 0, -25).Oval(at(k, 12, 14, 16), 12, .8, 5, k.metal)
	p.At(0, 0, 11).Oval(13.6, 10.6, 1, 3.4, k.trim)
	if k.t >= 1 { // cúpula
		p.At(0, 0, 14).Oval(12.6, 10, .3, at(k, 0, 7, 8, 9, 10, 8, 8), k.metal)
	}
	z := at(k, 19, 20, 21, 22, 23, 21, 21)
	p.At(0, 0, z-1).Box(3, 3, 12, k.trim)
	p.At(0, 0, z+4).Box(9, 3, 3, k.trim)
	h := p.At(0, 9, -2) // relíquia no meio
	switch k.t {
	case 0:
		p.At(-3, 9.6, 0).Ry(30).Box(1, 2, 13, black)
		p.At(1, 9.6, 0).Ry(-34).Box(.9, 2, 9, black)
	case 1:
		h.At(0, 0, -5).Box(2.6, 3, 13, k.metal)
		h.At(0, 0, 2).Box(9, 3, 2.6, k.metal)
	case 2:
		h.At(0, 1, 0).Jewel(5, k)
	case 3:
		h.Rays(10, 2, 1.8, 8, k.trim)
		h.At(0, 1, 0).Jewel(4, k)
	case 4: // coroa de espinhos
		h.Hoop(7, 1.5, k.wood)
		h.Rays(9, 7, 1.2, 5, k.wood)
		p.Both(func(q Pen) {
			q.At(13, 0, 12).Ry(34).Spike(2.6, 12, k.trim)
			q.At(14, 0, -18).Ry(72).Spike(2.6, 10, k.trim)
		})
		h.At(0, 1, 0).Ball(3, 2.4, 4, crystal("#ff2b45", .8))
	case 5:
		h.At(0, 1, 0).Jewel(5, k)
		p.At(0, -3, 26).Hoop(9, 1.1, glow(k.glow, .9))
	case 6: // lágrima
		h.At(0, 1, -3).Ball(5.4, 4, 5.4, ice)
		h.At(0, 1, -1).Cone(4.8, .2, 12, ice)
	}
}

func darkSkull(p Pen, k *kit) {
	tone := [7]string{"#8a7c5e", "#d6caa8", "#5a5468", "#c8a878", "#a86a60", "#f4efe0", "#8a8ad8"}[k.t]
	bone := steel(tone, .2)
	eye := []*Mat{black, crystal("#a86ae0", .6), crystal("#b852ff", .9), crystal("#ffb02e", 1), crystal("#ff2b45", 1), crystal("#fff0a8", 1), crystal("#7fe9ff", 1)}[k.t]
	if k.two != nil {
		bone, eye = steel(k.two[0], .2), crystal(k.two[1], 1)
	}
	r := 15.0
	p = p.At(0, 0, 3)
	if k.t == 2 || k.t == 6 { // fogo escuro
		for i := 0; i < 7; i++ {
			a := (float64(i) - 3) * 20
			p.At(0, -5, 0).Ry(a).At(0, 0, 11).Cone(4.6, .2, 15+6*hash(i, 4, k.t), glow([]string{"#7a3ad0", "#4a6cff"}[k.t/6], .75))
		}
	}
	p.At(0, 0, 3).Ball(r, 14, 14, bone)
	p.At(0, 4, -9).Taper(15, 14, 21, 16, 10, bone)
	p.Both(func(q Pen) {
		q.At(9.4, 8, -4).Ball(4.6, 4, 3.4, bone)
		q.At(5.8, 11, .6).Ry(12).Ball(4.8, 4, 4.4, black)
		q.At(5.8, 13.4, .6).Ball(2.4, 2.4, 2.4, eye)
		q.At(5, 11.4, 6).Ry(74).At(0, 0, -5).Cone(1.8, 1.6, 10, bone) // sobrancelha
	})
	p.At(0, 13, -5.6).Ball(1.8, 2, 2.8, black)
	for i := 0; i < 5; i++ { // dentes de cima
		p.At((float64(i)-2)*3, 11.4, -13).Box(2.4, 3, 4.6, bone)
	}
	if k.t >= 1 {
		p.At(0, 3, -21).Taper(12, 12, 16, 14, 6, bone)
		for i := 0; i < 4; i++ {
			p.At((float64(i)-1.5)*3, 9.4, -16.4).Box(2.2, 2.4, 3.6, bone)
		}
	}
	switch k.t {
	case 0:
		for i, a := range []float64{20, -30, 14} {
			p.At(5-float64(i)*1.4, 9.6-float64(i)*1.2, 7+float64(i)*3.6).Ry(a).Box(1.1, 6, 5.4, black)
		}
	case 1: // marca do ocultista e vela
		p.At(0, 13.4, 10).Rx(20).Hoop(3, .8, eye)
		p.At(-3, 0, 15).Cone(3.4, 3, 9, flat("#e6dcc0"))
		p.At(-3, 0, 24).Cone(1.6, .1, 6, glow("#b87aff", 1.1))
	case 3:
		p.Both(func(q Pen) {
			q.Tube(4.4, .5, k.trim, V{10, 0, 11}, V{20, 0, 14}, V{25, 0, 5}, V{20, 4, -5}, V{15, 7, -2})
		})
	case 4: // capuz de carrasco com pregos
		p.At(0, -3, 0).Puff(mirror(P2{0, -24}, P2{17, -24}, P2{19, 0}, P2{13, 17}, P2{0, 24}), true, 8, 12, k.cloth, k.trim, 1.6)
		for i := 0; i < 5; i++ {
			a := float64(i)*32 - 64
			p.At(0, 6, 3).Ry(a).At(0, 0, 13).Spike(2, 9, k.metal)
		}
	case 5:
		p.At(0, -2, 20).Rx(74).Hoop(13, 1.4, glow(k.glow, .9))
		p.At(0, 0, 3).Rays(1, 13, 3, 8, k.trim)
		p.Both(func(q Pen) { q.At(12, -5, -6).Ry(8).Wing(18, 4, bone) })
	case 6:
		p.At(0, 13, 10).Gem(3.4, 9, crystal("#b79cff", .8))
		p.Both(func(q Pen) { q.At(11, 2, 12).Ry(34).Gem(3, 13, crystal("#b79cff", .6)) })
	}
	if k.t >= 2 && k.t < 6 {
		p.At(0, 13.4, 10).Rx(20).Jewel(at(k, 0, 0, 2.4, 3, 3, 3.4), k)
	}
	p.At(0, 0, -21).Cone(6, 5, 8, k.trim)
	p.At(0, 0, -25).Oval(14, 11, .8, 4.4, k.trim)
}
