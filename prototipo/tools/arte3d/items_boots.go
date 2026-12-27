package main

import "math"

// Botas: o par é desenhado de lado, com o bico para +x.

func pair(p Pen, one func(Pen)) {
	one(p.At(-9, -10, 5))
	one(p.At(4, 5, -2))
}

func sabatons(p Pen, k *kit) {
	pair(p, func(q Pen) {
		q.Puff([]P2{{-7, 16}, {7, 16}, {6, 0}, {8, -10}, {18, -15}, {23, -21}, {-8, -21}, {-6, -4}}, true, 6, 6.4, k.dark, nil, 0)
		top := at(k, 17, 19, 22, 23, 23, 23, 24)
		q.At(0, 1, 0).Puff([]P2{{-7, -5}, {6, -5}, {8, 8}, {10, top}, {2, top - 3}, {-8, top - 5}, {-7, 6}}, true, 6, 7, k.metal, k.trim, at(k, .1, 1, 1.4, 1.8))
		for i := 0; i < 4; i++ { // lâminas do peito do pé
			f := float64(i)
			q.At(3+f*4.6, 0, -11-f*2.3).Ry(18).Ball(6, 8.4, 5-f*.4, k.metal)
		}
		q.At(18, 0, -19).Ry(76).Cone(4.6, at(k, 2.6, 1.6, .6, .5, .2), at(k, 5, 7, 9, 9, 13, 9, 9), k.trim)
		q.At(-8, 0, -20).Box(8, 13, 4, k.metal)
		switch {
		case k.t == 0:
			q.At(0, .4, 4).Oval(8, 8, 1, 2.4, k.hide)
		case k.t == 3:
			q.At(1.4, 8, 12).Rays(8, 2, 1.4, 6, k.trim)
		case k.t == 4:
			q.At(-7, 0, 0).Ry(-72).Spike(2.6, 11, k.trim)
			q.At(-7, 0, 10).Ry(-58).Spike(2.6, 11, k.trim)
			q.At(9, 0, 20).Ry(30).Spike(2.4, 9, k.trim)
		case k.t == 5:
			q.At(-6, 1, 7).Flip().Ry(-6).Wing(16, 4, k.feather)
		case k.t == 6:
			q.At(-7, 0, 3).Ry(-48).Gem(2.6, 13, ice)
			q.At(-7, 0, -6).Ry(-74).Gem(2.4, 11, ice)
		}
		if k.t >= 2 {
			q.At(1.4, 8.6, 12).Jewel(at(k, 0, 0, 2.6, 3, 3, 3, 3.6), k)
		}
	})
}

func sandals(p Pen, k *kit) {
	// vistas de cima: assim a sola e as tiras se leem sem o pé dentro
	strap := k.hide
	if k.t >= 3 {
		strap = k.trim
	}
	sole := []P2{{-5, -26}, {4, -26}, {7, -18}, {5, -6}, {9, 8}, {9, 19}, {3, 26}, {-5, 25}, {-9, 17}, {-8, 6}, {-5, -6}, {-7, -18}}
	p.Both(func(q Pen) {
		q = q.At(12, 0, 0).Ry(7)
		if k.t == 5 {
			q.At(4, -2, -19).Ry(12).Wing(17, 4, k.feather)
		}
		if k.t == 6 { // luz sob os passos
			q.At(0, -4, 0).Puff(sole, true, 3, 2, glow("#bff0ff", .9), nil, 0)
			q.At(3, -1, -16).Ry(62).Gem(2.4, 12, ice)
		}
		q.Puff(sole, true, 3, 4, k.wood, k.hide, 2)
		q.At(0, 3.4, 0).Puff([]P2{{-3, -23}, {3, -23}, {4.6, -17}, {2.6, -6}, {6, 8}, {6, 18}, {2, 23}, {-4, 22}, {-6, 16}, {-5, 6}, {-2.6, -6}, {-4.6, -17}}, true, 2, 1.4, k.cloth, nil, 0) // palmilha
		over := func(z, w, lean, r float64) {                                                                                                                                                 // tira que cruza o pé
			q.Tube(r, r, strap, V{-w, 0, z - lean}, V{-w * .6, 6.6, z - lean*.6}, V{0, 9, z}, V{w * .6, 6.6, z + lean*.6}, V{w, 0, z + lean})
		}
		switch {
		case k.t == 0: // corda entre os dedos
			q.Tube(1.7, 1.7, strap, V{-8, 0, -2}, V{-4, 6, 8}, V{0, 6, 17}, V{4, 6, 8}, V{7, 0, -2})
		case k.t == 1:
			over(13, 9.6, 0, 2.4)
			over(-1, 6.6, 0, 2)
		case k.t == 2:
			over(9, 9.4, 7, 2)
			over(9, 9.4, -7, 2)
		default:
			over(16, 9.6, 0, 1.9)
			over(8, 9.4, 0, 1.9)
			over(0, 7, 0, 1.9)
			q.Tube(1.7, 1.7, strap, V{0, 8, 18}, V{0, 9.6, 8}, V{0, 8, -2})
		}
		q.Tube(2, 2, strap, V{-7, 0, -13}, V{-5, 7, -11}, V{0, 9, -10}, V{5, 7, -11}, V{7, 0, -13}) // tornozelo
		q.At(3.6, 9.4, -10.4).Box(4, 1.6, 4.4, k.metal)
		m := q.At(0, 10, at(k, 9, 13, 9, 8))
		switch k.t {
		case 3:
			m.Rays(10, 2, 1.3, 6, k.trim)
		case 4: // cravos do mártir
			for i := 0; i < 3; i++ {
				q.At(8, 1, 17-float64(i)*9).Ry(74).Spike(1.8, 8, k.metal)
				q.At(-8, 1, 17-float64(i)*9).Ry(-74).Spike(1.8, 8, k.metal)
			}
		}
		if k.t >= 1 {
			m.Jewel(at(k, 0, 1.8, 2.4, 2.8, 2.8, 3, 3.4), k)
		}
	})
}

func curledShoes(p Pen, k *kit) {
	pair(p.At(-2, 0, 3), func(q Pen) {
		q.Puff([]P2{{-11, -2}, {0, -4}, {7, -9}, {16, -13}, {23, -20}, {-11, -20}, {-13, -11}}, true, 6, 7.4, k.cloth, nil, 0)
		c := at(k, 3.4, 4.6, 5.4, 6.4, 6, 6.2, 7) // o bico enrola
		q.Tube(4.2, 1, k.cloth, V{17, 0, -17}, V{23, 0, -17}, V{25 + c*.5, 0, -17 + c}, V{23, 0, -17 + c*2}, V{23 - c*.8, 0, -17 + c*1.6}, V{23 - c*.3, 0, -17 + c*1.1})
		q.At(-1, 0, -21).Puff([]P2{{-11, 0}, {-11, 3}, {23, 2}, {23, 0}}, false, 1, 7.8, k.lining, nil, 0)
		q.At(-9, 0, -23).Box(7, 12, 3, k.lining)
		q.At(-6, 0, -4).Ry(-8).Oval(7, 7.4, 1.1, 3.4, k.trim) // gola
		if k.t >= 2 {                                         // gola de pontas viradas
			for i := 0; i < 5; i++ {
				u := float64(i)/2 - 1
				q.At(-6+u*6, 7.4*math.Sqrt(1.05-u*u), -2).Ry(180-u*26).Rx(14).Cone(2.4, .2, 8, k.lining)
			}
		}
		if k.t == 0 {
			q.At(6, 7, -13).Box(5, 2, 5, k.lining)
			return
		}
		b := q.At(5, 7.6, -11)
		switch k.t {
		case 1:
			b.Box(6, 2, 5, k.trim)
		case 2, 3:
			b.At(0, 0, 1).Star(at(k, 0, 0, 5, 6), k.trim)
		case 4:
			b.At(0, 0, 1).Jewel(3, k)
			for i := 0; i < 4; i++ {
				q.At(-14+float64(i)*2.6, 1, -14).Ry(-46+float64(i)*10).Cone(2.4, .2, 13+3*hash(i, 1, 5), glow("#ff5a2b", .8))
			}
		case 5:
			b.At(0, 0, 1).Jewel(3, k)
			q.At(-10, 2, -7).Flip().Ry(8).Wing(17, 4, k.feather)
		case 6:
			b.At(0, 0, 1).Star(6, ice)
			q.At(-6, 0, 6).Rx(66).Hoop(9, 1, k.trim)
			q.At(3, 3, 6).Ball(2, 2, 2, k.gem)
			q.At(-14, 3, 7).Ball(1.6, 1.6, 1.6, ice)
		}
		q.At(23-c*.3, 1, -17+c*1.1).Ball(2.2, 2.2, 2.2, k.gem) // guizo na ponta
	})
}

func rootBoots(p Pen, k *kit) {
	leafy := foliage(k.t)
	pair(p, func(q Pen) {
		q.Puff([]P2{{-7, 14}, {6, 14}, {5, 0}, {8, -8}, {15, -13}, {16, -20}, {-9, -20}, {-6, -4}}, true, 7, 7.4, k.wood, nil, 0)
		for i := 0; i < int(at(k, 3, 3, 4, 4, 5)); i++ { // raízes são os dedos
			y := 7 - float64(i)*4.4
			q.Tube(2.8, .6, k.wood, V{8, y * .7, -14}, V{16, y, -16}, V{21, y * 1.2, -20 + 2*hash(i, 2, 7)}, V{25 - float64(i%2)*3, y * 1.4, -21})
		}
		q.Tube(2.4, .5, k.wood, V{-6, 2, -14}, V{-12, 3, -18}, V{-15, 3, -21})
		n := int(at(k, 6, 7, 8, 8))
		for i := 0; i < n; i++ { // gola de folhas
			u := float64(i)/float64(n-1)*2 - 1
			q.At(-.5+u*7.4, 7.2*math.Sqrt(1.05-u*u), 15).Ry(180-u*32).Rx(10).Leaf(at(k, 10, 9, 12, 12), leafy)
			q.At(-.5+u*6.8, 6*math.Sqrt(1.05-u*u)-2, 13).Ry(u*36).Leaf(at(k, 5, 7, 9, 9), leafy)
		}
		if k.t != 0 {
			q.Tube(1.1, .7, k.hide, V{6, 5, 4}, V{0, 8.6, 1}, V{-6, 6, -4}, V{0, 8.4, -9}, V{8, 7.4, -10})
		}
		switch k.t {
		case 1:
			q.At(7, 7, -9).Ball(5, 2.4, 3.4, leafy)
		case 3:
			for i := 0; i < 3; i++ {
				q.At(-3+float64(i)*3.4, 9.6, 8-float64(i%2)*3).Ball(2, 1.8, 2, flat("#d8434a"))
			}
		case 4:
			for i := 0; i < 4; i++ {
				q.At(-7, 1, 9-float64(i)*6).Ry(-64-float64(i)*6).Spike(2, 9, k.wood)
			}
		case 5:
			q.At(0, 9.4, 8).Blossom(5, flat("#ffd9e6"), k.trim)
			q.At(10, 8, -10).Blossom(3.6, flat("#fffbe8"), k.trim)
		case 6:
			q.At(-6, 2, 4).Ry(-50).Gem(2.4, 12, ice)
			q.At(10, 5, -12).Ry(20).Gem(2.4, 10, ice)
		}
		if k.t == 2 || k.t == 6 {
			q.At(0, 9, 6).Jewel(2.8, k)
		}
	})
}

func clawBoots(p Pen, k *kit) {
	bone := steel("#d6caa8", .15)
	claw := bone
	if k.t >= 3 {
		claw = k.trim
	}
	if k.t == 6 {
		claw = crystal("#b79cff", .6)
	}
	pair(p, func(q Pen) {
		top := at(k, 14, 17, 18, 20)
		q.Puff([]P2{{-8, top + 3}, {-5, top - 4}, {-2, top + 5}, {2, top - 3}, {6, top + 6}, {6, 2}, {8, -9}, {15, -13}, {16, -21}, {-9, -21}, {-6, -5}}, false, 6, 7, k.cloth, nil, 0)
		q.Puff([]P2{{-9, -19}, {17, -19}, {17, -23}, {-9, -23}}, false, 1.4, 7.6, k.lining, nil, 0)
		l := at(k, 7, 9, 11, 12, 13, 13, 14)
		for i := 0; i < 3; i++ { // garras do bico
			y := 6.4 - float64(i)*6
			q.Tube(2.9, .3, claw, V{13, y, -17}, V{15 + l*.5, y * 1.2, -13}, V{15 + l, y * 1.3, -17}, V{14.4 + l, y * 1.3, -22})
		}
		for i := 0; i < 3; i++ { // tiras
			q.At(0, 0, -4+float64(i)*6).Ry(float64(i%2)*24-12).Oval(6.8, 7.2, 1, 2, k.hide)
		}
		switch {
		case k.t == 0:
			return
		case k.t <= 2:
			q.At(0, 8, 7).Skull(at(k, 0, 4, 5), k)
		default:
			q.At(0, 8, 7).Skull(5.2, k)
		}
		switch k.t {
		case 2:
			q.Tube(2.2, .3, bone, V{-6, 0, -14}, V{-11, 0, -13}, V{-14, 0, -8})
		case 3:
			q.At(0, 7, 11).Both(func(r Pen) { r.Tube(2, .3, k.trim, V{3, 0, 0}, V{8, 0, 2}, V{9, 0, 9}) })
		case 4:
			for i := 0; i < 4; i++ {
				q.At(-6, 0, 12-float64(i)*7).Ry(-62-float64(i)*7).Spike(2.4, 11, k.trim)
			}
		case 5: // espinha pálida atrás
			for i := 0; i < 5; i++ {
				q.At(-8, 1, 14-float64(i)*6).Ball(3.2, 3, 2.4, bone)
				q.At(-9, 1, 14-float64(i)*6).Ry(-80).Spike(1.4, 7, bone)
			}
		case 6:
			for i := 0; i < 4; i++ {
				q.At(-8+float64(i)*3, 2, 16).Ry(-24+float64(i)*12).Cone(2.2, .2, 11+4*hash(i, 6, 2), glow("#7a5cff", .8))
			}
		}
	})
}

func hunterBoots(p Pen, k *kit) {
	pair(p, func(q Pen) {
		q.Puff([]P2{{-7, 19}, {7, 19}, {5, 2}, {7, -9}, {15, -12}, {20, -20}, {-9, -20}, {-6, -2}}, true, 7, 6.6, k.hide, nil, 0)
		q.Puff([]P2{{-9, -19}, {20, -19}, {20, -21.6}, {-9, -21.6}}, false, 1, 7, k.lining, nil, 0)
		cuff := k.cloth // cano dobrado
		w := at(k, 8.4, 9.4, 10, 10.4)
		q.At(0, 0, 10).Oval(7.4, 7, w/7.4, 10, cuff)
		q.At(0, 0, 19.4).Oval(w, w*.94, .97, 1.6, k.trim)
		n := int(at(k, 0, 0, 7, 8, 7, 8, 8))
		for i := 0; i < n; i++ { // pele ou penas na dobra
			u := float64(i)/float64(n-1)*2 - 1
			m := leather(hex("#cdb48a"))
			if k.t == 3 || k.t == 5 {
				m = k.feather
			}
			q.At(u*8, 7.4*math.Sqrt(1.05-u*u), 12).Ry(180-u*18).Rx(8).Leaf(at(k, 0, 0, 7, 11, 7, 11, 7), m)
		}
		for z := -8.0; z < 8; z += 5 { // cadarço cruzado
			q.At(1.4-z*.06, 6.8, z).Ry(58).At(0, 0, -4).Cone(.8, .8, 8, k.trim)
			q.At(1.4-z*.06, 6.8, z).Ry(-58).At(0, 0, -4).Cone(.8, .8, 8, k.trim)
		}
		q.At(2, 0, -11).Ry(-24).Oval(7.4, 7.4, 1, 2.4, k.lining)
		if k.t >= 1 {
			q.At(3, 7.6, -10).Ball(2.2, 1.4, 2.2, k.metal)
		}
		switch k.t {
		case 3: // pena de falcão presa na dobra
			q.At(-6, 4, 14).Ry(-26).Leaf(18, k.feather)
			q.At(-7, 3, 12).Ry(-48).Leaf(15, k.feather)
		case 4:
			for i := 0; i < 3; i++ {
				q.At(-6, 1, 8-float64(i)*8).Ry(-56-float64(i)*10).Spike(2.2, 11, k.trim)
			}
			q.At(17, 0, -16).Ry(64).Spike(2.6, 10, k.trim)
		case 5:
			q.At(-7, 2, -6).Flip().Ry(4).Wing(17, 4, k.feather)
		case 6: // rajadas de vento
			for i := 0; i < 3; i++ {
				z := 8 - float64(i)*11
				q.Tube(1.7, .3, glow("#a8f0ff", .8), V{-5, 8, z}, V{-12, 6, z + 2}, V{-19, 3, z - 1}, V{-23, 0, z + 4})
			}
		}
		if k.t >= 2 {
			q.At(0, 9.4, 15.4).Jewel(at(k, 0, 0, 2, 2.6), k)
		}
	})
}

func combatBoots(p Pen, k *kit) {
	pair(p, func(q Pen) {
		q.Puff([]P2{{-9, 13}, {7, 13}, {7, 0}, {10, -7}, {18, -9}, {21, -14}, {21, -20}, {-10, -20}, {-9, -4}}, true, 6, 8, k.hide, nil, 0)
		q.Puff([]P2{{-11, -18}, {22, -18}, {22, -24}, {-11, -24}}, false, 1, 9, k.lining, nil, 0) // sola grossa com cravos
		for i := 0; i < 5; i++ {
			q.At(-8+float64(i)*6.6, 7, -26).Box(4, 5, 3, k.dark)
		}
		if k.t >= 1 { // biqueira de aço
			q.At(15, 0, -18).Ball(8, 9.4, 9.4, k.metal, Plane{V{0, 0, -1}, 0})
			q.At(14, 0, -18).Oval(8.4, 9.4, 1, 2, k.trim)
		}
		q.At(-1, 0, 11).Oval(8.6, 8.4, 1.02, 4, k.cloth)
		for i := 0; i < int(at(k, 2, 2, 3, 3)); i++ { // fivelas
			z := -7 + float64(i)*6.4
			q.At(-1, 0, z).Oval(8.6, 8.6, 1, 2.8, k.lining)
			q.At(0, 8.6, z-.8).Box(5, 2, 4.4, k.trim)
			q.At(0, 9.4, z+.4).Box(2.4, 1.8, 2, k.dark)
		}
		switch k.t {
		case 2: // virote de reserva no cano
			q.At(-6, 8, -2).Ry(-6).Cone(1.2, 1.2, 18, k.wood)
			q.At(-8, 8, 15).Ry(-6).Cone(2, .1, 5, k.gem)
		case 3, 6:
			q.At(-9, 6, 2).Gear(6, 8, k.trim)
			q.At(-9, 7.4, 2).Jewel(2.4, k)
			if k.t == 6 {
				q.At(17, 6, -14).Ry(30).Gem(2.4, 10, ice)
				q.At(-9, 0, 10).Ry(-40).Gem(2.6, 12, ice)
			}
		case 4:
			for i := 0; i < 3; i++ {
				q.At(13+float64(i)*4, 3, -11-float64(i)*2.4).Ry(14+float64(i)*28).Spike(2.2, 9, k.trim)
			}
			q.At(-9, 0, 2).Ry(-70).Spike(2.6, 11, k.trim)
		case 5:
			q.At(-9, 2, 3).Flip().Ry(-4).Wing(17, 4, k.feather)
		}
	})
}
