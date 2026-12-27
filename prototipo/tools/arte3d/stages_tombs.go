package main

import "math"

// Cenários dos mortos: Cripta Rasa, Ossário, Capela Caída, Catacumbas e Cofre do Rei Morto.

// skullWall é a parede feita de crânios e ossos em fiadas.
func skullWall(c string) *Mat {
	k := hex(c)
	return &Mat{Bump: 1, F: func(s *Surf) {
		u, v := face(s)
		r := math.Floor(v / 19)
		fv := v/19 - r
		if int(r)%4 == 3 { // fiada de ossos compridos, vistos de ponta
			e, id := voronoi(u*.13, v*.13, 4)
			s.Col, s.H = k.Mul((.4+.5*id)*(.4+.6*smooth(.02, .3, e))), smooth(0, .4, e)*3
			return
		}
		u += 9 * math.Mod(math.Abs(r), 2)
		i := math.Floor(u / 18)
		x, y := u/18-i-.5, fv-.5
		id := hash(int(i), int(r), 6)
		head := math.Hypot(x*1.06, (y-.1)*1.12)
		jaw := math.Max(math.Abs(x)*1.8, math.Abs(y+.32)*2.6)
		d := math.Min(head, jaw)
		shape := smooth(.5, .4, d)
		s.Col = k.Mul(.16).Lerp(k.Mul((.68+.44*id)*(1.1-.9*head)), shape)
		s.H = shape * (3 - 5*head)
		if math.Hypot((math.Abs(x)-.19)*1.1, y-.03) < .115 || math.Hypot(x*2, y+.17) < .08 {
			s.Col = hex("#1a1210")
		}
	}}
}

func init() {
	// ---------- Cripta Rasa ----------
	night := func() (V, V, V) { return V{-.55, .5, .66}, V{.82, .92, 1.3}, V{.34, .38, .58} }
	grave, graveBig := blocks("#8a8c98", 28, 15, 1.6, .2), blocks("#7c7e8c", 38, 20, 1.8, .18)
	mossy := cover(grave, "#55704a", 7)
	slate := shingles("#4a5270", 13, 12, false)
	sun, col, sky := night()
	stageList["crypt"] = &Stage{Sun: sun, SunCol: col, Sky: sky, Grass: [2]string{"#2c4a48", "#6a9478"}, Fire: "#7ad8ff", Tint: "azul", Haze: "#3a4468", FarHaze: "#46527c", Fog: .34,
		Floor: Street{Earth: "#4c4a54", Earth2: "#66625e", Weed: "#4f6a4a", Kind: "cobble", Stones: [3]string{"#868896", "#70727e", "#9a968e"}, Gap: "#2c2c38", Worn: "#5a5654", Cell: [2]float64{28, 20}, Half: 60},
		Near: func(p Pen) {
			across(60, func(i int, x float64) { // grade de ferro do cemitério
				if i%10 == 0 {
					q := p.At(x, backY+30, 0)
					q.Box(34, 34, 116, grave)
					q.At(0, 0, 116).Box(44, 44, 9, graveBig)
					q.At(0, 0, 125).Ball(13, 13, 15, grave)
					return
				}
				for k := 0; k < 4; k++ {
					q := p.At(x+float64(k)*12-18, backY+30, 0)
					q.Box(3, 3, 88, spike)
					q.At(0, 0, 88).Cone(3.6, .3, 11, spike)
				}
				for _, z := range []float64{16, 74} {
					p.At(x, backY+30, z).Box(50, 4, 4, spike)
				}
			})
			mausoleum := func(q Pen, s float64) {
				q.Box(170*s, 130*s, 14, graveBig)
				q.At(0, -8, 14).Box(136*s, 100*s, 112*s, grave)
				for _, x := range []float64{-1, 1} {
					q.At(x*62*s, 50*s, 14).Column(9*s, 112*s, fluted("#9a9ca8"), graveBig, false)
					q.At(x*30*s, 50*s, 14).Column(9*s, 112*s, fluted("#9a9ca8"), graveBig, false)
				}
				q.At(0, 0, 14+112*s).Box(162*s, 128*s, 12*s, graveBig)
				q.At(0, 0, 14+124*s).Rz(90).Gable(128*s, 158*s, 46*s, 5, slate, graveBig)
				q.At(0, 58*s, 14+124*s).Rz(-90).GableWall(158*s, 46*s, 8, grave)
				q.At(0, 44*s, 14).Door(38*s, 74*s, 1, graveBig, hollow)
				q.At(0, 64*s, 14+138*s).WarSkull(24*s, false)
				q.At(0, 66*s, 14+172*s).Cross(34 * s)
				q.At(0, 62*s, 0).Steps(70*s, 3, graveBig)
				for _, x := range []float64{-1, 1} {
					q.At(x*92*s, 72*s, 0).Brazier(44, iron)
				}
			}
			mausoleum(p.At(420, -350, 0), 1.12)
			mausoleum(p.At(1850, -350, 0), 1.25)
			p.At(1130, -360, 0).Bay(190, 210, 40, 108, 158, 1.5, mossy, graveBig) // portal em ruína
			p.At(1000, -350, 0).Box(80, 40, 120, mossy)
			p.At(1255, -350, 0).Box(66, 40, 84, mossy)
			p.At(2490, -350, 0).Guardian(214, graveBig, grave, false)
			for i, x := range []float64{180, 760, 1440, 2160, 2720} {
				p.At(x, -400, 0).Rz(float64(i) * 70).DeadTree(250 + 30*hash(i, 1, 8))
			}
			for i := 0; i < 26; i++ { // lápides
				x := 60 + float64(i)*stageW/26 + 30*(hash(i, 1, 21)-.5)
				if math.Abs(x-420) < 130 || math.Abs(x-1850) < 140 || math.Abs(x-1130) < 60 {
					continue
				}
				q := p.At(x, -238-90*hash(i, 2, 21), 0).Ry(10 * (hash(i, 3, 21) - .5))
				q.Headstone(46+16*hash(i, 4, 21), i, []*Mat{mossy, graveBig}[i%2])
			}
			p.each([][2]float64{{640, -260}, {2300, -262}}, func(q Pen, i int) { q.Rz(-8).Sarcophagus(110, grave, graveBig, true) })
			p.each([][2]float64{{250, -212}, {930, -214}, {1560, -212}, {2060, -214}, {2640, -212}}, func(q Pen, i int) { q.lampPost() })
			p.each([][2]float64{{820, -226}, {1340, -224}, {1700, -222}, {2420, -226}}, func(q Pen, i int) { q.Candles(5) })
			p.weeds(120, 121)
		},
		Far: func(p Pen) {
			along(34, func(i int, x float64) {
				q := p.At(x+40*(hash(i, 1, 9)-.5), -80*hash(i, 2, 9), 0)
				if i%3 == 0 {
					q.DeadTree(190 + 80*hash(i, 3, 9))
				} else {
					q.Headstone(60+30*hash(i, 4, 9), i, graveBig)
				}
			})
			p.church(1900, 1, grave, graveBig, slate)
			p.church(180, .6, grave, graveBig, slate)
		}}

	// ---------- Ossário ----------
	sun, col, sky = under("#f0dcb8", .9, .58)
	skulls, bones := skullWall("#d4c4a0"), blocks("#b8a88a", 34, 18, 1.7, .16)
	stageList["ossuary"] = &Stage{Sun: sun, SunCol: col, Sky: sky, Fire: "#ffb868", Haze: "#3c3026", FarHaze: "#5c4a38", Fog: .22,
		Floor: Street{Earth: "#7c6c54", Earth2: "#9c8a6a", Kind: "cobble", Stones: [3]string{"#a89878", "#92866e", "#bcaa82"}, Gap: "#4a3c2e", Worn: "#8a7656", Cell: [2]float64{27, 18}, Half: 78},
		Near: func(p Pen) {
			hall(p, 10, func(i int) bool { return i%2 == 1 }, skulls, bones, 1.5)
			pillar := func(q Pen, h float64) { // coluna de ossos com crânios em volta
				q.Cone(38, 34, 16, bones)
				for i := 0; i < 11; i++ {
					q.Rz(float64(i)*32.7).At(0, 17, 14).Cone(6.5, 5, h-14, ivory)
				}
				for z := 30.0; z < h; z += 52 {
					q.At(0, 0, z).Cone(27, 27, 9, bones)
					for i := 0; i < 5; i++ {
						q.Rz(float64(i)*36-72).At(0, 23, z+7).WarSkull(22, false)
					}
				}
				q.At(0, 0, h).Cone(28, 42, 14, bones)
			}
			for _, x := range []float64{250, 830, 1400, 1980, 2560} {
				pillar(p.At(x, -372, 0), 330)
			}
			p.At(544, -340, 0).Guardian(190, bones, ivory, false)
			p.At(2270, -340, 0).Guardian(190, bones, ivory, true)
			q := p.At(1120, -330, 0) // altar de crânios
			q.Box(190, 90, 16, bones)
			q.At(0, 0, 16).Box(140, 56, 52, skulls)
			q.At(0, 0, 68).Box(164, 70, 10, bones)
			q.At(0, 0, 78).WarSkull(58, true)
			q.At(-60, 8, 78).Candles(5)
			q.At(60, 8, 78).Candles(5)
			p.At(1690, -330, 0).Sarcophagus(150, bones, ivory, true)
			p.At(110, -300, 0).Sarcophagus(130, bones, ivory, false)
			for _, x := range []float64{544, 1690, 2820} { // lustre de ossos
				q := p.At(x, -300, 262)
				q.Rod(V{0, 0, 20}, V{0, 0, 120}, 2, 2, iron)
				for i := 0; i < 8; i++ {
					q.Rz(float64(i)*45).Tube(4, 2.4, ivory, V{0, 0, 18}, V{0, 30, -4}, V{0, 50, 14})
					if i < 5 {
						q.Rz(float64(i)*45-90).At(0, 50, 14).Blaze(13)
					}
				}
				q.WarSkull(26, false)
				q.At(0, 40, 10).Lit("fire", 220, fireColor, 1)
			}
			p.each([][2]float64{{380, -250}, {700, -240}, {960, -236}, {1280, -240}, {1540, -240}, {1850, -240}, {2130, -250}, {2430, -236}, {2720, -246}}, func(q Pen, i int) {
				for k := 0; k < 9; k++ { // pilha de crânios
					q.At(float64(k%4)*19-28+9*float64(k/4), float64(k%2)*7, float64(k/4)*17).Rz(30*(hash(i, k, 1)-.5)).WarSkull(23, false)
				}
			})
			p.each([][2]float64{{470, -218}, {1200, -216}, {1920, -216}, {2620, -218}}, func(q Pen, i int) { q.Candles(6) })
			p.edges(46, 131, func(q Pen, i int, k float64) { q.Rz(40 * (k - .5)).Bones(14 + 14*k) })
		},
		Far: arcade(skulls, bones, 1.5)}

	// ---------- Capela Caída ----------
	pale, trim := cover(blocks("#c4b698", 34, 18, 1.6, .14), "#7f8a48", 6), blocks("#d8caa8", 40, 20, 1.4, .1)
	stained := glass("#ffe08a", "#6ab8ff", 11, .8)
	stageList["chapel"] = &Stage{Sun: V{-.62, .5, .6}, SunCol: V{1.56, 1.26, .84}, Sky: V{.48, .48, .6}, Fire: "#ffd070", Haze: "#b89a78", FarHaze: "#c8ac8a", Fog: .24,
		Floor: Street{Earth: "#7e7850", Earth2: "#a09464", Weed: "#7a8a42", Kind: "tile", Stones: [3]string{"#bcae92", "#a49a86", "#ccba94"}, Gap: "#6a6244", Worn: "#8f8a5a", Cell: [2]float64{96, 71}, Half: 66},
		Near: func(p Pen) {
			// parede da nave, com o topo ruído em degraus
			for i := 0; i < 12; i++ {
				x := (float64(i) + .5) * stageW / 12
				h := 200 + 90*hash(i, 1, 24)
				if i%4 == 3 {
					p.At(x, backY+30, 0).Box(180, 36, 60+40*hash(i, 2, 24), pale)
					p.At(x+20, backY+80, 0).Rubble(46, pale)
					continue
				}
				q := p.At(x, backY+30, 0)
				q.Bay(236, h, 36, 104, 178, 1.5, pale, trim)
				if i%4 != 1 {
					q.At(0, 0, 14).GothicWindow(104, 164, trim, stained)
					q.At(0, 40, 90).Lit("light", 150, "#ffe0a0", .5)
				}
				for k := 0; k < 5; k++ { // pedras que faltam no topo
					q.At(float64(k)*48-96, 0, h).Box(46, 34, 34*hash(i, k, 25), pale)
				}
				q.At(120, 24, 0).Taper(34, 60, 26, 26, h*.86, trim) // contraforte
			}
			for i, x := range []float64{150, 620, 1100, 1810, 2300, 2780} {
				p.At(x, -330, 0).Column(20, 236, fluted("#d0c2a0"), trim, i%2 == 1)
			}
			q := p.At(1440, -330, 0) // altar com o anjo
			q.At(0, 40, 0).Steps(200, 3, trim)
			q.Box(220, 90, 16, trim)
			q.At(0, -6, 16).Box(120, 48, 46, pale)
			q.At(0, -6, 62).Box(142, 60, 9, trim)
			q.At(-44, 4, 71).Candles(5)
			q.At(44, 4, 71).Candles(5)
			a := q.At(0, -40, 60)
			a.Guardian(176, trim, gold, false)
			for _, s := range []float64{-1, 1} { // asas
				for k := 0; k < 7; k++ {
					a.At(s*16, -16, 128).Ry(s*(28+float64(k)*17)).At(0, -float64(k), 46).Ball(9, 4, 56-5*float64(k), trim)
				}
			}
			bench := func(q Pen) {
				q.At(0, 0, 20).Box(120, 26, 5, plankL)
				q.At(0, -13, 20).Rx(8).Box(120, 4, 32, plankL)
				for _, x := range []float64{-58, 0, 58} {
					q.At(x, 0, 0).Box(6, 28, 20, timber)
				}
			}
			p.each([][2]float64{{420, -262}, {860, -250}, {1960, -262}, {2540, -250}}, func(q Pen, i int) { bench(q.Rz(float64(i%3)*6 - 5)) })
			b := p.At(2090, -300, 0) // sino caído
			b.At(0, 0, 30).Rx(-16).Ry(24).Cone(44, 26, 52, copper)
			b.At(0, 0, 30).Rx(-16).Ry(24).At(0, 0, 50).Cone(26, 8, 16, copper)
			b.At(0, 0, 26).Rx(-16).Ry(24).Cone(47, 45, 7, gold)
			for _, x := range []float64{320, 980, 1650, 2420} {
				p.At(x, -290, 0).Bush(30, "#f0e0ff")
			}
			p.each([][2]float64{{720, -222}, {1240, -220}, {1640, -222}, {2200, -222}}, func(q Pen, i int) { q.Rubble(30, pale) })
			p.each([][2]float64{{250, -214}, {1000, -214}, {1290, -260}, {1590, -260}, {1880, -214}, {2660, -214}}, func(q Pen, i int) { q.Brazier(56, iron) })
			p.weeds(110, 141)
		},
		Far: func(p Pen) {
			p.church(1000, 1.15, pale, trim, deepBlue)
			p.church(2900, .7, pale, trim, deepBlue)
			along(46, func(i int, x float64) {
				if hash(i, 1, 1) > .35 {
					p.At(x, 40, -30).Oak(70+40*hash(i, 2, 1), oakLeaf, oakCore)
				}
			})
		}}

	// ---------- Catacumbas ----------
	sun, col, sky = under("#d4c4e4", .9, .64)
	tomb, tombTrim := blocks("#6e6480", 30, 15, 1.7, .2), blocks("#877a96", 38, 20, 1.8, .18)
	stageList["catacombs"] = &Stage{Sun: sun, SunCol: col, Sky: sky, Fire: "#c88aff", Tint: "roxa", Haze: "#241c34", FarHaze: "#4a3a66", Fog: .26,
		Floor: Street{Earth: "#4e465a", Earth2: "#6a6072", Kind: "tile", Stones: [3]string{"#857a94", "#6f667e", "#988ea0"}, Gap: "#332c40", Worn: "#5c5266", Cell: [2]float64{83, 61}, Half: 90},
		Near: func(p Pen) {
			hall(p, 8, func(i int) bool { return i%2 == 0 }, tomb, tombTrim, 1.5)
			for _, i := range []float64{1, 3, 5, 7} { // nichos com caixões
				x := (i + .5) * stageW / 8
				for _, dx := range []float64{-74, 74} {
					for k := 0; k < 3; k++ {
						q := p.At(x+dx, backY+48, 24+float64(k)*76)
						q.At(0, 0, 0).Box(126, 10, 60, tombTrim)
						q.At(0, 3, 6).Box(112, 8, 48, hollow)
						if hash(int(i), k, int(dx+90)) > .4 {
							q.At(0, 10, 6).Box(98, 18, 22, plankOld)
							q.At(0, 10, 28).Taper(102, 22, 80, 10, 9, timberL)
						} else {
							q.At(-26, 8, 6).WarSkull(20, false)
							q.At(12, 9, 9).Ry(90).Cone(2.6, 2.6, 34, ivory)
							q.At(6, 11, 13).Ry(84).Cone(2.6, 2.6, 34, ivory)
						}
					}
				}
			}
			for i, x := range []float64{180, 900, 1620, 2340} { // correntes e gaiolas nos arcos
				p.At(x-40, -420, 0).Chain(350, 160+30*float64(i%2), 9)
				q := p.At(x-40, -420, 80+30*float64(i%2))
				for k := 0; k < 9; k++ {
					q.Rz(float64(k)*40).Tube(2, 2, iron, V{0, 24, 0}, V{0, 27, 40}, V{0, 0, 74})
				}
				q.Cone(26, 26, 4, iron)
				q.At(0, 4, 4).Bones(16)
			}
			p.At(720, -340, 0).Sarcophagus(160, tomb, tombTrim, true)
			p.At(2160, -340, 0).Sarcophagus(160, tomb, tombTrim, false)
			p.At(1440, -330, 0).Portal(72, tombTrim, "#8a3aff", "#e0a0ff")
			p.At(110, -330, 0).Guardian(200, tombTrim, tomb, false)
			p.At(2700, -330, 0).Guardian(200, tombTrim, tomb, false)
			p.each([][2]float64{{430, -262}, {486, -250}, {1130, -258}, {1770, -262}, {1826, -248}, {2520, -258}}, func(q Pen, i int) { q.Urn(66+14*hash(i, 1, 2), []*Mat{copper, tombTrim}[i%2], gold) })
			p.each([][2]float64{{320, -226}, {620, -240}, {860, -238}, {1300, -238}, {1584, -238}, {2010, -240}, {2310, -230}, {2600, -228}}, func(q Pen, i int) { q.Candles(7) })
			for _, x := range []float64{360, 1080, 1800, 2520} {
				p.At(x, backY+72, 176).Sconce()
			}
			p.edges(44, 151, func(q Pen, i int, k float64) {
				if i%2 == 0 {
					q.Bones(14 + 12*k)
				} else {
					q.Rz(k*360).Box(18, 11, 7, tomb)
				}
			})
		},
		Far: arcade(tomb, tombTrim, 1.5)}

	// ---------- Cofre do Rei Morto ----------
	sun, col, sky = under("#ffe0a0", .92, .56)
	onyx, gilt := blocks("#4a4450", 44, 24, 1.5, .16), blocks("#c8963c", 40, 14, 1.2, .1)
	stageList["deadKingVault"] = &Stage{Sun: sun, SunCol: col, Sky: sky, Fire: "#ffc850", Haze: "#2c2430", FarHaze: "#6a5030", Fog: .24,
		Floor: Street{Earth: "#4c4450", Earth2: "#645a60", Kind: "tile", Stones: [3]string{"#6c6270", "#5a5260", "#b08a44"}, Gap: "#c09040", Worn: "#5a5058", Cell: [2]float64{114, 84}, Half: 106, Gloss: .3},
		Near: func(p Pen) {
			hall(p, 8, func(i int) bool { return i%4 == 1 }, onyx, gilt, 1.2)
			for _, x := range []float64{0, 720, 1440, 2160} {
				q := p.At(x, -400, 0)
				q.Column(32, 340, fluted("#5c5464"), gilt, false)
				for _, z := range []float64{90, 200} {
					q.At(0, 0, z).Cone(35, 35, 12, gold)
				}
			}
			for i, x := range []float64{250, 1190, 1690, 2630} {
				p.At(x, -340, 0).Guardian(232, onyx, gold, i%2 == 0)
			}
			d := p.At(900, -446, 0) // porta redonda do cofre
			d.At(0, -10, 0).Box(300, 40, 312, onyx)
			f := d.At(0, 16, 150).Rx(-90)
			f.Cone(132, 132, 12, gilt)
			f.At(0, 0, 12).Cone(116, 112, 12, steel("#7a7480", .8))
			f.At(0, 0, 24).Cone(58, 54, 9, gold)
			for i := 0; i < 12; i++ {
				f.Rz(float64(i)*30).At(0, 124, 12).Cone(7, 6, 8, gold)
				if i%2 == 0 {
					f.Rz(float64(i)*30).At(0, 80, 22).Box(13, 60, 9, gold)
				}
			}
			d.At(0, 52, 118).WarSkull(66, true)
			t := p.At(1940, -340, 0) // sarcófago do rei em um estrado
			t.At(0, 44, 0).Steps(230, 3, gilt)
			t.Box(250, 96, 16, onyx)
			t.At(0, 0, 16).Sarcophagus(190, onyx, gold, true)
			t.At(-40, 26, 84).WarSkull(30, false)
			for i, x := range []float64{430, 1060, 1560, 2340, 2790} {
				p.At(x, backY+54, 96).Pennant(66, 200, []string{"#5a2c74", "#7a2030"}[i%2], "#d8a640", gold)
			}
			p.each([][2]float64{{120, -270}, {560, -290}, {1320, -280}, {2220, -290}, {2480, -262}}, func(q Pen, i int) { q.Hoard(74 + 24*float64(i%3)) })
			p.each([][2]float64{{400, -240}, {760, -250}, {1130, -236}, {1580, -240}, {2110, -232}, {2720, -240}}, func(q Pen, i int) { q.Rz(float64(i*13%30) - 15).OpenChest(50) })
			p.each([][2]float64{{340, -262}, {1000, -258}, {1760, -240}, {2570, -250}}, func(q Pen, i int) { q.Urn(80, gold, onyx) })
			p.each([][2]float64{{200, -216}, {670, -216}, {1260, -218}, {1810, -216}, {2060, -258}, {2400, -216}}, func(q Pen, i int) { q.Brazier(64, gold) })
			p.edges(40, 161, func(q Pen, i int, k float64) { q.Oval(10+14*k, 6+8*k, .1, 5+6*k, coinGold) })
		},
		Far: arcade(onyx, gilt, 1.2)}
}

// hall é a parede de um salão até o teto, com pilares entre os vãos; open diz quais mostram o longe.
func hall(p Pen, bays int, open func(i int) bool, wall, trim *Mat, point float64) {
	w := stageW / float64(bays)
	across(bays, func(i int, x float64) {
		if open(i) {
			p.At(x, backY+26, 0).Bay(w, 346, 40, w*.52, 268, point, wall, trim)
		} else {
			p.At(x, backY+26, 0).Box(w+1, 40, 346, wall)
		}
		q := p.At(x-w/2, backY+54, 0)
		q.Box(52, 36, 24, trim)
		q.Box(38, 26, 340, trim)
		q.At(0, 0, 262).Box(52, 36, 14, trim)
	})
	p.At(stageW/2, backY+50, 0).Box(stageW, 12, 13, trim)
	p.At(stageW/2, backY+52, 300).Box(stageW, 22, 14, trim)
}

// church é uma igreja de torre alta no horizonte.
func (p Pen) church(x, k float64, wall, trim, roof *Mat) {
	q := p.At(x, -200, 0)
	q.Box(330*k, 130*k, 150*k, wall)
	q.At(0, 0, 150*k).Gable(330*k, 130*k, 92*k, 10, roof, trim)
	for i := -2; i <= 2; i++ {
		q.At(float64(i)*62*k, 66*k, 26*k).GothicWindow(28*k, 84*k, trim, hearth)
	}
	t := q.At(-200*k, 20*k, 0)
	t.Box(92*k, 92*k, 270*k, wall)
	t.At(0, 0, 270*k).Box(104*k, 104*k, 12*k, trim)
	t.At(0, 0, 282*k).Spire(56*k, 190*k, roof, 4)
	t.At(0, 48*k, 180*k).GothicWindow(30*k, 64*k, trim, hearth)
	t.At(0, 0, 466*k).Cross(34 * k)
}

// lampPost é um poste de ferro com chama na lanterna.
func (p Pen) lampPost() {
	p.Box(15, 15, 7, grey)
	p.Cone(3.4, 2.4, 92, iron)
	p.Tube(2, 2, iron, V{0, 0, 90}, V{4, 0, 104}, V{18, 0, 104}, V{20, 0, 96})
	p.At(20, 0, 72).Cone(8, 9, 3, iron)
	p.At(20, 0, 92).Cone(11, 2, 8, iron)
	for i := 0; i < 4; i++ {
		p.At(20, 0, 74).Rz(float64(i)*90+45).Rod(V{0, 7.4, 0}, V{0, 8.4, 18}, 1, 1, iron)
	}
	p.At(20, 0, 73).Blaze(13)
	p.At(20, 12, 84).Lit("fire", 170, fireColor, 1)
}
