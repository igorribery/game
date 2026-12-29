package main

import "math"

// Calças: cada classe tem o seu corte, e cada nível muda a forma.

var ice = crystal("#9fe8ff", .6)

// star é uma estrela de cinco pontas, de frente.
func (p Pen) Star(s float64, m *Mat) {
	for i := 0; i < 5; i++ {
		p.Ry(float64(i)*72).Cone(s*.42, .1, s, m)
	}
	p.Ball(s*.4, s*.36, s*.4, m)
}

// Rays abre n pontas em volta do centro.
func (p Pen) Rays(n int, from, r, l float64, m *Mat) {
	for i := 0; i < n; i++ {
		p.Ry(float64(i)*360/float64(n)).At(0, 0, from).Spike(r, l, m)
	}
}

// Blossom tem cinco pétalas e o miolo.
func (p Pen) Blossom(s float64, petal, heart *Mat) {
	for i := 0; i < 5; i++ {
		p.Ry(float64(i)*72).At(0, 0, s*.55).Ball(s*.36, s*.2, s*.5, petal)
	}
	p.At(0, s*.16, 0).Ball(s*.3, s*.26, s*.3, heart)
}

// foliage dá a cor das folhas do druida em cada nível.
func foliage(k *kit) *Mat {
	if k.two != nil {
		return &Mat{F: leaves(k.two[0], k.two[1], .6).F}
	}
	c := [7]P3{{"#5a5230", "#c8b468"}, {"#4a8a2a", "#c8e46a"}, {"#174a3a", "#4fa880"}, {"#8a4416", "#f0b03c"}, {"#4a1220", "#d04048"}, {"#6f9a3a", "#fff4c4"}, {"#3a66c8", "#a8f4ff"}}[k.t]
	return &Mat{F: leaves(c[0], c[1], .6).F}
}

type P3 = [2]string

func plateLegs(p Pen, k *kit) {
	under := k.hide
	if k.t >= 2 {
		under = k.dark
	}
	p.Both(func(q Pen) {
		q.Puff([]P2{{1, 15}, {14, 16}, {16, 2}, {14, -8}, {13, -27}, {5, -27}, {4, -8}, {1, 3}}, true, 6, 5, under, nil, 0)
		w := at(k, 0, .4, 1, 1, 1.6, 1.4, 1.6)
		q.At(0, 2, 0).Puff([]P2{{3, 13}, {15 + w, 14}, {17 + w, 3}, {14, -5}, {5, -5}, {3, 4}}, true, 5, 5, k.metal, k.trim, at(k, .1, .8, 1.4, 1.6))
		if k.t >= 1 {
			shin := []P2{{5, -11}, {9.5, -8}, {14.5, -11}, {14, -20}, {12.5, -29}, {6, -29}, {4.6, -20}}
			q.At(0, 2, 0).Puff(shin, true, 4, 5.4, k.metal, k.trim, at(k, 0, .8, 1.2, 1.4))
		}
		q.At(9.6, 5, -8).Ball(at(k, 4.4, 5.4, 6, 6.4), 4.6, 5, k.metal)
		for i := 0; i < int(at(k, 0, 1, 2, 3)); i++ { // lâminas do quadril
			q.At(13+float64(i)*1.2, 1.6, 15-float64(i)*4.4).Ry(8).Ball(8, 7.4, 4, k.metal)
		}
		switch k.t {
		case 2:
			q.At(9.6, 9.4, -8).Jewel(2.4, k)
		case 3:
			q.At(9.6, 9, -8).Rays(8, 2, 1.6, 6, k.trim)
			q.At(9.6, 9.6, -8).Jewel(3, k)
		case 4:
			q.At(10, 9, -8).Rx(-62).Spike(2.8, 12, k.trim)
			q.At(18, 2, 13).Ry(52).Spike(3, 13, k.trim)
			q.At(18, 2, 5).Ry(76).Spike(2.6, 11, k.trim)
			q.At(13, 3, -18).Ry(96).Spike(2, 8, k.trim)
		case 5:
			q.At(13, 1, -9).Ry(6).Wing(16, 4, k.feather)
			q.At(9.6, 9.4, -8).Jewel(2.8, k)
		case 6:
			for i := 0; i < 3; i++ {
				q.At(17, 1, 14-float64(i)*7).Ry(38+float64(i)*24).Gem(2.8, 13-float64(i)*2, ice)
			}
			q.At(9.6, 8, -11).Gem(3, 9, ice)
		}
	})
	p.At(0, 0, 13).Oval(15, 7.6, 1, 5, k.hide)
	p.At(0, 8, 13).Box(8, 2.4, 5.4, k.trim)
	if k.t >= 2 && k.t != 4 { // tira de pano no meio
		p.At(0, 5, 2).Puff(mirror(P2{0, -14}, P2{4, -10}, P2{4.6, 11}, P2{0, 11}), false, 2, 3.4, k.cloth, k.trim, 1.1)
	}
	if k.t >= 3 {
		p.At(0, 9.6, 15.6).Jewel(at(k, 0, 0, 0, 2.6, 3, 3, 3.4), k)
	}
}

func cassock(p Pen, k *kit) {
	if k.t >= 5 {
		p.At(0, -5, 8).Both(func(q Pen) { q.At(9, 0, 0).Ry(18).Wing(21, 4, k.feather) })
	}
	hem := at(k, 17, 19, 20, 21, 20, 22, 23)
	skirt := mirror(P2{0, -27}, P2{hem, -25}, P2{hem - 4, -8}, P2{12, 8}, P2{10, 18}, P2{0, 18})
	if k.t == 4 { // barra em pontas
		skirt = []P2{{0, -20}, {5, -30}, {9, -20}, {15, -29}, {18, -19}, {23, -26}, {16, -4}, {11, 18}, {-11, 18}, {-16, -4}, {-23, -26}, {-18, -19}, {-15, -29}, {-9, -20}, {-5, -30}}
	}
	p.Puff(skirt, k.t != 4, 8, 7, k.cloth, k.trim, at(k, .1, 1.2, 1.6, 2, 1.4, 2, 2))
	p.Both(func(q Pen) { // pregas e sobressaia
		for i := 0; i < int(at(k, 1, 2, 2, 2)); i++ {
			q.At(7+float64(i)*5, 6.4-float64(i)*1.6, -23).Ry(-5-float64(i)*4).Cone(1.5, .5, 34, k.lining)
		}
		if k.t >= 2 {
			q.At(0, 3, 0).Puff([]P2{{4, 14}, {11, 14}, {19, -9}, {15, -12}, {9, -7}}, true, 4, 6, k.cloth, k.trim, 1.4)
		}
	})
	p.At(0, 7.4, -26).Taper(9, 2.4, 6, 2.4, 41, k.trim) // faixa do meio
	p.At(0, 8.4, -24.6).Taper(6, 2, 3.6, 2, 38, k.lining)
	z := at(k, -12, -12, -10, -8, -9, -8, -8)
	if k.t == 3 || k.t == 6 {
		m := k.trim
		if k.t == 6 {
			m = ice
		}
		p.At(0, 9, z+1).Rays(10, 5, 1.5, 7, m)
	}
	if k.t >= 1 {
		p.At(0, 10, z-6).Box(3, 2, 15, k.metal)
		p.At(0, 10, z+2).Box(11, 2, 3, k.metal)
		p.At(0, 11, z+3.4).Jewel(at(k, 0, 1.4, 2, 2.8, 2.8, 3, 3.4), k)
	}
	p.At(0, 0, 14).Oval(11.4, 8, 1, 5, k.trim)
	p.Both(func(q Pen) { // cordão com pontas
		if k.t < 2 {
			q.Tube(1.1, 1.1, k.hide, V{1, 9, 15}, V{4, 10, 8}, V{5, 9.6, 0})
		}
	})
	p.At(0, 9, 16.4).Ball(2.6, 2, 2.6, k.metal)
}

func balloonPants(p Pen, k *kit) {
	fat := at(k, 0, 1, 2, 3, 2, 3, 3)
	p.Both(func(q Pen) {
		q.Puff([]P2{{0, 14}, {12, 15}, {21 + fat, 2}, {22 + fat, -10}, {15, -20}, {8, -19}, {3, -8}, {0, 3}}, true, 10, 9.6, k.cloth, nil, 0)
		for i := 0; i < int(at(k, 1, 2, 3, 3)); i++ { // gomos de outra cor
			x := 7 + float64(i)*5.4
			q.Tube(1.3, 1, k.lining, V{x * .7, 7, 12}, V{x + 1, 9.6, -3}, V{x*.7 + 3.4, 7, -18})
		}
		q.At(11.5, 0, -25).Oval(6.4, 5.6, 1.1, 5, k.trim)
		q.At(11.5, 5.6, -22.6).Ball(1.8, 1.4, 1.8, k.gem)
		switch k.t {
		case 2:
			q.At(15, 9.6, -4).Star(4.6, k.gem)
		case 3:
			q.At(14, 9.4, -4).Star(5, k.trim)
			q.At(19, 7, 5).Star(3, k.trim)
		case 4: // chamas subindo dos tornozelos
			for i := 0; i < 4; i++ {
				q.At(7+float64(i)*3.4, 5, -21).Ry(-14+float64(i)*14).Cone(2.2, .2, 11+4*hash(i, 3, 1), glow("#ff5a2b", .8))
			}
		case 5:
			q.At(16, 0, -20).Ry(4).Wing(16, 4, k.feather)
		case 6:
			q.At(15, 9.6, -3).Hoop(5.4, .9, k.trim)
			q.At(15, 9.8, -3).Ball(3, 2.4, 3, ice)
			q.At(20.4, 9, -5).Ball(1.4, 1.4, 1.4, k.gem)
			q.At(8, 9, 7).Star(3, k.gem)
		}
	})
	p.At(0, 0, 12).Oval(13, 8.4, 1, 6, k.lining) // faixa enrolada e a ponta solta
	p.At(0, .4, 14).Oval(13.4, 8.6, 1, 1.6, k.trim)
	p.At(-5, 8.4, 3).Ry(8).Puff(mirror(P2{0, -9}, P2{3.4, -8}, P2{2.4, 9}, P2{0, 9}), false, 2, 2.2, k.lining, k.trim, .9)
	if k.t == 0 {
		p.At(0, 9, 14.6).Ball(2.6, 2, 2.6, k.trim)
		return
	}
	p.At(0, 9, 14.6).Star(at(k, 0, 4.4, 5, 6, 6, 6, 6.6), k.trim)
	p.At(0, 11, 14.6).Jewel(1.8, k)
}

func leafPants(p Pen, k *kit) {
	leafy := foliage(k)
	p.Both(func(q Pen) {
		q.At(11, 0, -28).Oval(5.4, 5.4, 1.2, 42, k.wood)
		rows := int(at(k, 4, 5, 5, 6))
		for r := 0; r < rows; r++ {
			z := -12 + float64(r)*25/float64(rows)
			w := 3.4 + math.Max(0, float64(r-1))*.8
			for i := 0; i < 4; i++ {
				u := (float64(i) - 1.5) / 1.5
				q.At(11+u*w, 4+3*(1-u*u)+float64(r)*.4, z+3*hash(i, r, 4)).Ry(180-u*24).Rx(6).Leaf(at(k, 15, 12, 13, 12), leafy)
			}
		}
		q.At(11, 0, -28).Oval(6.4, 6.4, 1, 3, k.hide)
		switch k.t {
		case 2: // cipó em volta da perna
			q.Tube(1.2, .8, k.wood, V{16, 6, -4}, V{8, 10, -9}, V{3, 7, -14}, V{10, 9, -21}, V{15, 5, -25})
		case 3:
			for i := 0; i < 3; i++ {
				q.At(6+float64(i)*3.6, 10, -20+4*hash(i, 1, 1)).Ball(1.9, 1.7, 1.9, flat("#d8434a"))
			}
		case 4:
			for i := 0; i < 4; i++ {
				q.At(15, 3, 9-float64(i)*8).Ry(58+float64(i)*8).Spike(2, 10, k.wood)
			}
		case 5:
			q.At(14, 9, 6).Blossom(5, flat("#ffd9e6"), k.trim)
			q.At(8, 10, -14).Blossom(4, flat("#fffbe8"), k.trim)
		case 6:
			for i := 0; i < 3; i++ {
				q.At(16, 3, 9-float64(i)*10).Ry(40+float64(i)*22).Gem(2.2, 11, ice)
			}
		}
	})
	p.At(0, 0, 13).Oval(15.4, 8, 1, 2.6, k.hide) // corda trançada
	p.At(0, 0, 15.6).Oval(15, 7.8, 1, 2.4, k.lining)
	p.Tube(1.2, .9, k.hide, V{1, 8.6, 14}, V{3, 10.4, 7}, V{1, 10, 0})
	p.Tube(1.2, .9, k.hide, V{-1, 8.6, 14}, V{-4, 10.4, 8}, V{-4, 10, 2})
	p.At(0, 9.4, 15).Jewel(at(k, 1.8, 2, 2.6, 3, 3, 3.2, 3.6), k)
}

func ragPants(p Pen, k *kit) {
	bone := steel("#d6caa8", .15)
	p.Puff([]P2{{0, 16}, {14, 17}, {17, 1}, {15, -13}, {19, -27}, {13, -21}, {10, -30}, {7, -21}, {3, -26}, {3, -8}, {0, 2}}, false, 6, 6.4, k.cloth, nil, 0)
	p.Puff([]P2{{0, 16}, {0, 2}, {-3, -8}, {-4, -20}, {-7, -14}, {-10, -23}, {-13, -15}, {-18, -21}, {-16, -4}, {-17, 3}, {-14, 17}}, false, 6, 6.4, k.cloth, nil, 0)
	p.At(-10, 0, -28).Oval(3.6, 3.6, 1.2, 14, bone) // canela de osso à mostra
	p.At(-10, 0, -28).Ball(5, 4.4, 3, bone)
	p.At(3, 6, 1).Puff([]P2{{-3, 10}, {5, 11}, {6, -6}, {3, -2}, {1, -14}, {-1, -5}, {-4, -9}}, false, 3, 3, k.lining, k.trim, .8) // trapo do cinto
	p.At(0, 0, 12.6).Oval(15, 7.8, 1, 4.6, k.hide)
	if k.t == 0 {
		p.At(9, 7, -4).Box(6, 2, 7, k.lining)
		p.At(0, 8.6, 15).Ball(3, 2, 3, bone)
		return
	}
	p.At(0, 9, 14.6).Skull(at(k, 0, 4.4, 5.4, 5.6, 5.8, 5.8, 6.2), k)
	p.Both(func(q Pen) {
		if k.t >= 2 {
			q.At(11.6, 7, 14.4).Skull(at(k, 0, 0, 3.4, 3.4, 3.6), k)
		}
		switch k.t {
		case 3: // chifres no quadril
			q.Tube(3.2, .4, k.trim, V{14, 1, 14}, V{21, 1, 14}, V{25, 1, 20}, V{24, 1, 27})
		case 4: // correntes
			for i := 0; i < 7; i++ {
				a := float64(i) / 6 * math.Pi
				q.At(9-math.Cos(a)*6, 8.6, 9-math.Sin(a)*8).Ball(1.4, 1.2, 1.7, k.metal)
			}
			q.At(15, 2, 14).Ry(62).Spike(2.6, 11, k.trim)
			q.At(16, 2, 6).Ry(84).Spike(2.4, 10, k.trim)
		case 5: // costelas pálidas sobre a coxa
			for i := 0; i < 3; i++ {
				z := 7 - float64(i)*5
				q.Tube(1.5, .6, bone, V{17, 2, z + 2}, V{12, 7, z}, V{5, 8, z - 3})
			}
		case 6:
			q.At(12, 6, 3).Ry(170).Gem(2.6, 11, k.gem)
			q.At(16, 1, 14).Ry(50).Gem(2.6, 12, crystal("#b79cff", .6))
		}
	})
}

func hunterBreeches(p Pen, k *kit) {
	p.Both(func(q Pen) {
		w := at(k, 17, 18, 18, 19)
		q.Puff([]P2{{0, 17}, {14, 18}, {w + 1, 4}, {w, -12}, {4, -13}, {2, 2}, {0, 6}}, true, 7, 7, k.cloth, nil, 0)
		q.At(2, 3, 0).Puff([]P2{{8, 16}, {13, 16}, {w - 1, 4}, {w - 2, -9}, {9, -9}}, true, 4, 6.4, k.hide, k.trim, at(k, .1, .7, 1)) // reforço de couro
		q.At((w+4)/2, 0, -15).Oval((w-3)/2, 7.4, 1, 4.6, k.hide)
		n := int(at(k, 4, 5, 6, 6))
		for i := 0; i < n; i++ { // franjas da barra
			u := float64(i)/float64(n-1)*2 - 1
			m := k.hide
			if k.t == 3 || k.t == 5 {
				m = k.feather
			}
			q.At((w+4)/2+u*(w-5)/2, 5*math.Sqrt(1.1-u*u)+1, -14).Ry(180-u*8).Leaf(at(k, 9, 11, 12, 15, 12, 17, 13), m)
		}
		for z := -6.0; z < 12; z += 5 { // cadarço do lado
			q.At(14.5, 7.4, z).Ry(50).At(0, 0, -3).Cone(.7, .7, 6, k.trim)
			q.At(14.5, 7.4, z).Ry(-50).At(0, 0, -3).Cone(.7, .7, 6, k.trim)
		}
		switch k.t {
		case 4:
			for i := 0; i < 3; i++ {
				q.At(17, 2, 12-float64(i)*8).Ry(60+float64(i)*14).Spike(2.2, 11, k.trim)
			}
		case 5:
			q.At(14, 0, 14).Ry(8).Wing(16, 4, k.feather)
		case 6:
			q.At(6, 8.6, 2).Hoop(4, .9, ice)
			q.At(18, 2, 2).Ry(70).Gem(2.4, 12, ice)
		}
	})
	p.At(0, 0, 13).Oval(14.6, 8.4, 1, 4.6, k.lining)
	p.At(0, 8.8, 12.8).Box(6, 2, 5, k.metal)
	if k.t >= 1 { // faca na coxa
		p.At(-10, 1, 1).Oval(9.4, 8, 1, 2.6, k.lining)
		p.At(-11, 9.4, -8).Ry(6).Box(4, 2.4, 11, k.hide)
		p.At(-10, 9.6, 3).Ry(6).Cone(1.4, 1.6, 7, k.wood)
		p.At(-10, 9.6, 3).Ry(6).Box(6, 2.4, 1.6, k.trim)
	}
	if k.t >= 2 {
		p.At(0, 10, 15.2).Jewel(at(k, 0, 0, 1.8, 2.4), k)
	}
}

func dungarees(p Pen, k *kit) {
	if k.t == 5 {
		p.At(0, -6, 12).Both(func(q Pen) { q.At(8, 0, 0).Ry(-6).Wing(23, 4, k.feather) })
	}
	p.Both(func(q Pen) {
		q.Puff([]P2{{0, 4}, {12, 6}, {14, -6}, {13, -28}, {4, -28}, {2.6, -10}, {0, -5}}, true, 5, 6, k.cloth, nil, 0)
		q.At(8.6, 0, -29).Oval(5.6, 6, 1, 4.6, k.lining) // barra dobrada
		q.Tube(1.9, 1.9, k.hide, V{7, 5, 19}, V{9.4, 3, 26}, V{8, -3, 30})
		q.At(7.4, 6.4, 18).Ball(2, 1.4, 2, k.trim)
		pad := k.hide // joelheira
		if k.t >= 1 {
			pad = k.metal
		}
		q.At(8.4, 5.6, -17).Box(8, 3, 9, pad)
		for _, x := range []float64{-2.8, 2.8} {
			q.At(8.4+x, 7.4, -10.6).Ball(.8, .8, .8, k.trim)
			q.At(8.4+x, 7.4, -15.4).Ball(.8, .8, .8, k.trim)
		}
		switch k.t {
		case 4:
			q.At(8.4, 7, -12.6).Rx(-66).Spike(3, 13, k.trim)
			q.At(13, 1, -4).Ry(78).Spike(2.4, 10, k.trim)
			q.At(13, 1, -20).Ry(92).Spike(2.2, 9, k.trim)
		case 6:
			q.At(12, 3, -8).Ry(28).Gem(2.4, 13, ice)
		}
	})
	p.At(0, 2, 0).Puff(mirror(P2{0, 2}, P2{12, 2}, P2{9.6, 21}, P2{0, 20}), true, 4, 5, k.cloth, k.trim, at(k, .1, .8, 1.2))
	p.At(0, 0, 1).Oval(13, 7.4, 1, 4, k.hide)
	switch { // o que vai no peito
	case k.t == 0:
		p.At(0, 6, 9).Box(9, 2, 7, k.lining)
	case k.t == 1:
		p.At(0, 6, 8).Box(10, 2.6, 8, k.hide)
		p.At(0, 6.6, 13).Box(10.6, 2.6, 3, k.trim)
	case k.t == 2: // virotes no bolso
		p.At(0, 6, 7).Box(11, 3, 7, k.hide)
		for i := -1; i <= 1; i++ {
			p.At(float64(i)*3.4, 7, 13).Cone(1, 1, 4, k.wood)
			p.At(float64(i)*3.4, 7, 17).Cone(1.7, .1, 4, k.gem)
		}
	default:
		p.At(0, 7.6, 12).Gear(at(k, 0, 0, 0, 5.6, 5.8, 5.6, 6), 8, k.trim)
		p.At(0, 9, 12).Jewel(2.6, k)
	}
	p.At(-14, 4, -6).Ry(-6).Box(6, 6, 9, k.hide) // bolsa de ferramentas
	p.At(-15, 5, 2).Ry(-14).Cone(1.2, 1.2, 7, k.wood)
	p.At(-16.4, 5, 8).Ry(-14).Box(6, 3, 3, k.metal)
}

// Gear é uma engrenagem de frente, com furo.
func (p Pen) Gear(r float64, teeth int, m *Mat) {
	p.Hoop(r*.78, r*.24, m)
	for i := 0; i < teeth; i++ {
		p.Ry(float64(i)*360/float64(teeth)).At(0, 0, r*.86).Box(r*.32, r*.4, r*.34, m)
	}
}
