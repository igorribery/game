package main

import "math"

// Cenários de terra, pedra e madeira: Raízes, Toca, Porão, Esgoto, Mina, Pântano, Caverna e Pedreira.

// under é a luz de lugar fechado: um sol fraco vindo de cima e da esquerda.
func under(c string, sun, sky float64) (V, V, V) {
	k := hex(c)
	return V{-.5, .62, .62}, k.Mul(sun), k.Lerp(V{.5, .5, .6}, .4).Mul(sky)
}

// stalagmites é o longe das cavernas: pontas e colunas na névoa.
func stalagmites(n, seed int, tall float64, m *Mat, extra func(q Pen, i int)) func(Pen) {
	return func(p Pen) {
		along(n, func(i int, x float64) {
			h := tall * (.3 + .8*hash(i, 1, seed))
			q := p.At(x+60*(hash(i, 2, seed)-.5), -60-120*hash(i, 3, seed), 0)
			q.Crag(50+50*hash(i, 4, seed), h*.5, m)
			q.At(20, 30, 0).Fang(26+22*hash(i, 5, seed), h, m)
			if extra != nil {
				extra(q.At(0, 90, 0), i)
			}
		})
	}
}

func init() {
	// ---------- Raízes ----------
	sun, col, sky := under("#e8c890", .95, .62)
	soil, wood := stoneOf("#6e4e34", "#5d6b30"), rootSkin("#8a6238")
	stageList["rotworms"] = &Stage{Sun: sun, SunCol: col, Sky: sky, Fire: "#ffb050", Haze: "#3a2a22", FarHaze: "#5a4a2c", Fog: .3,
		Floor: Street{Earth: "#7a5636", Earth2: "#a07848", Weed: "#6b7a36", Kind: "cobble", Stones: [3]string{"#8f7452", "#7a6a50", "#a5895c"}, Gap: "#3d2a1c", Worn: "#80593a", Cell: [2]float64{30, 21}, Half: 62},
		Near: func(p Pen) {
			p.cliffs(26, 3, 96, 210, .3, soil)
			p.ceiling(22, 4, 130, soil)
			hole := func(q Pen, r float64) { // túnel de verme
				q.Crag(r*1.7, r*2.7, soil)
				f := q.At(0, r*1.35, r*1.05).Rx(-90)
				f.Cone(r*1.12, r*.96, 14, bark("#5a3c26"))
				f.At(0, 0, 6).Cone(r*.93, r*.93, 9, hollow)
				for i := 0; i < 14; i++ {
					f.Rz(float64(i)*25.7).At(0, r*1.02, 6).Crag(r*.24, r*.24, soil)
				}
			}
			p.each([][2]float64{{330, -340}, {1180, -330}, {1960, -345}, {2620, -335}}, func(q Pen, i int) { hole(q, 50+9*float64(i%2)) })
			for i, x := range []float64{90, 700, 1500, 2280} { // raízes gigantes em arco
				k := 1 - 2*float64(i%2)
				p.Root(V{x - k*150, -400, 370}, V{x + k*120, -280, -10}, 34, k*70, wood)
				p.Root(V{x - k*60, -420, 370}, V{x + k*210, -300, -10}, 22, k*30, wood)
				p.Root(V{x - k*190, -390, 370}, V{x - k*70, -290, -6}, 17, -k*46, wood)
				p.Root(V{x + k*40, -340, 128}, V{x + k*220, -250, -5}, 11, k*26, wood)
			}
			across(19, func(i int, x float64) { // raízes finas penduradas
				p.Root(V{x, -420, 372}, V{x + 60*(hash(i, 1, 7)-.5), -380, 250 - 90*hash(i, 2, 7)}, 6, 24*(hash(i, 3, 7)-.5), wood)
			})
			p.each([][2]float64{{520, -270}, {960, -300}, {1390, -260}, {1770, -290}, {2450, -262}}, func(q Pen, i int) { q.Mushrooms(58+14*float64(i%3), "#ffc64a") })
			p.At(1020, -390, 0).Column(24, 190, fluted("#8a8060"), stoneOf("#8a8060", "#5d6b30"), true)
			p.At(2110, -395, 0).Column(24, 210, fluted("#8a8060"), stoneOf("#8a8060", "#5d6b30"), true)
			p.At(860, -230, 0).Rubble(34, soil)
			p.At(2210, -226, 0).Rubble(30, soil)
			p.each([][2]float64{{210, -214}, {1300, -212}, {1860, -216}, {2740, -214}}, func(q Pen, i int) { q.Torch(82) })
			p.At(1620, -226, 0).Rz(-10).Cart()
			p.weeds(90, 81)
		},
		Far: stalagmites(22, 5, 300, soil, func(q Pen, i int) {
			if i%3 == 0 {
				q.Mushrooms(70, "#ffc64a")
			}
		})}

	// ---------- Toca ----------
	sun, col, sky = under("#a8dcc0", .8, .62)
	resin, chitin := stoneOf("#4c5a3a", "#7a8a3a"), steel("#5a4632", .7)
	comb := honeycomb("#8a6a2c", "#ffb63c")
	stageList["bugs"] = &Stage{Sun: sun, SunCol: col, Sky: sky, Fire: "#ffb050", Haze: "#1d3a34", FarHaze: "#2f6a58", Fog: .3,
		Floor: Street{Earth: "#4e5638", Earth2: "#767848", Weed: "#4f8a3c", Kind: "cobble", Stones: [3]string{"#7c7850", "#666a4c", "#98904e"}, Gap: "#24301f", Worn: "#5a6038", Cell: [2]float64{26, 22}, Half: 66},
		Near: func(p Pen) {
			p.cliffs(24, 13, 100, 220, .28, resin)
			p.ceiling(24, 14, 120, resin)
			p.each([][2]float64{{260, -360}, {980, -365}, {1700, -360}, {2440, -362}}, func(q Pen, i int) { // favo gigante
				h := 210 + 30*float64(i%2)
				q.Crag(100, h, resin)
				for k := -2; k <= 2; k++ {
					q.At(float64(k)*36, 100-6*math.Abs(float64(k)), 0).Crag(26, 30+14*hash(k, i, 2), resin)
				}
				f := q.At(0, 74, 6).Rx(5)
				f.Ball(70, 26, h*.8, comb, Plane{V{0, 0, -1}, 0})
				f.At(0, 40, h*.35).Lit("light", 190, "#ffb63c", .9)
			})
			p.each([][2]float64{{620, -300}, {1340, -290}, {2090, -300}, {2740, -290}}, func(q Pen, i int) {
				q.Eggs(50+8*float64(i%2), []string{"#5cffb0", "#ff7ac0"}[i%2], chitin)
			})
			p.each([][2]float64{{460, -330}, {1520, -330}, {2260, -320}}, func(q Pen, i int) { // arcos de quitina
				for k := 0; k < 4; k++ {
					r := q.At(float64(k)*34-50, 0, 0)
					for _, x := range []float64{-1, 1} {
						r.At(0, x*34, 0).Tube(9, 2, chitin, V{0, x * 6, 0}, V{0, x * 22, 70}, V{6, x * 4, 128}, V{12, -x * 20, 156})
					}
				}
			})
			across(15, func(i int, x float64) { // casulos pendurados
				z := 268 - 60*hash(i, 1, 9)
				q := p.At(x+50*(hash(i, 2, 9)-.5), -390, z)
				q.Rod(V{0, 0, 40}, V{0, 0, 130}, 1.6, 1.6, flat("#cfd8b0"))
				q.Ball(15, 15, 34, comb)
			})
			p.each([][2]float64{{800, -250}, {1160, -240}, {1880, -250}, {2590, -236}, {90, -250}}, func(q Pen, i int) { q.Mushrooms(44, []string{"#4fffd0", "#ff7ac0"}[i%2]) })
			p.each([][2]float64{{370, -212}, {1440, -214}, {2010, -210}}, func(q Pen, i int) { q.Bones(28) })
			p.weeds(80, 91)
		},
		Far: stalagmites(20, 15, 320, resin, func(q Pen, i int) {
			if i%2 == 0 {
				q.Mushrooms(64, []string{"#4fffd0", "#ff7ac0"}[i/2%2])
			}
		})}

	// ---------- Porão ----------
	sun, col, sky = under("#ffd8a8", .95, .56)
	cellar := func(p Pen, wall, trim *Mat, bays int, open func(i int) bool) { // parede de arcos até o teto
		w := stageW / float64(bays)
		across(bays, func(i int, x float64) {
			if open(i) {
				p.At(x, backY+26, 0).Bay(w, 346, 40, w*.56, 232, 1, wall, trim)
			} else {
				p.At(x, backY+26, 0).Box(w, 40, 346, wall)
			}
			q := p.At(x-w/2, backY+52, 0)
			q.Box(46, 30, 20, trim)
			q.Box(34, 22, 330, trim)
			q.At(0, 0, 226).Box(46, 30, 14, trim)
		})
	}
	stageList["rats"] = &Stage{Sun: sun, SunCol: col, Sky: sky, Fire: "#ffa04a", Haze: "#3a2622", FarHaze: "#4a3028", Fog: .22,
		Floor: Street{Earth: "#6a5140", Earth2: "#8a6c50", Kind: "tile", Stones: [3]string{"#94826e", "#80746a", "#a8906c"}, Gap: "#46352a", Worn: "#7a5c42", Cell: [2]float64{79, 58}, Half: 110},
		Near: func(p Pen) {
			cellar(p, brickOld, ruddyBig, 9, func(i int) bool { return i%3 == 1 })
			across(18, func(i int, x float64) { // vigas do teto
				p.At(x, -380, 318).Box(17, 260, 20, timber)
			})
			p.At(stageW/2, -300, 304).Box(stageW, 18, 18, timberL)
			wine := func(q Pen) { // estante de garrafas
				q.Box(150, 40, 8, timber)
				for _, x := range []float64{-74, 0, 74} {
					q.At(x, 0, 0).Box(7, 42, 150, timberL)
				}
				for k := 0; k < 4; k++ {
					q.At(0, 0, 8+float64(k)*37).Box(150, 40, 5, plankL)
					for j := 0; j < 10; j++ {
						if hash(j, k, 3) < .2 {
							continue
						}
						c := []string{"#3f6b46", "#6b2f3a", "#8a6a2c", "#38566b"}[int(hash(j, k, 4)*4)]
						b := q.At(float64(j)*14.4-65, 8, 13+float64(k)*37)
						b.Cone(4.8, 4.8, 13, steel(c, .9))
						b.At(0, 0, 13).Cone(4.4, 1.7, 5, steel(c, .9))
						b.At(0, 0, 18).Cone(1.7, 1.7, 6, wax)
					}
				}
				q.At(0, 0, 150).Box(164, 46, 7, timber)
			}
			tun := func(q Pen, r float64) { // tonel deitado, de frente
				for _, x := range []float64{-1, 1} {
					q.At(x*r*.6, 0, 0).Box(r*.4, r*1.6, r*.36, timber)
				}
				f := q.At(0, -r*.8, r*1.14).Rx(-90)
				f.Cone(r*.88, r, r*.85, plankOld)
				f.At(0, 0, r*.85).Cone(r, r*.88, r*.85, plankOld)
				for _, z := range []float64{.1, .55, 1.1, 1.55} {
					f.At(0, 0, r*z).Cone(r*.98+2, r*.98+2, 5, iron)
				}
				f.At(0, 0, r*1.7).Cone(r*.8, r*.8, 1.5, plank)
				q.At(0, r*.94, r*.62).Box(5, 12, 5, gold)
			}
			tun(p.At(170, -360, 0), 58)
			tun(p.At(300, -370, 0), 52)
			tun(p.At(236, -366, 112), 48)
			wine(p.At(800, -410, 0))
			wine(p.At(970, -410, 0))
			p.At(1440, -400, 0).stair(150, 11, greyBig)
			tun(p.At(1790, -365, 0), 56)
			tun(p.At(1916, -365, 0), 56)
			wine(p.At(2440, -410, 0))
			q := p.At(2660, -330, 0) // mesa com queijo
			for _, x := range []float64{-50, 50} {
				q.At(x, 0, 0).Box(9, 46, 44, timber)
			}
			q.At(0, 0, 44).Box(140, 58, 7, plankL)
			q.At(-30, 4, 51).Cone(20, 20, 13, flat("#e8b84a"))
			q.At(26, 6, 51).Candles(4)
			p.each([][2]float64{{430, -260}, {1090, -262}, {1600, -250}, {2070, -262}, {2300, -270}}, func(q Pen, i int) {
				q.Rz(float64(i) * 23).Crate(38)
				q.At(44, 10, 0).Rz(12).Crate(32)
				q.At(20, 2, 38).Rz(-14).Crate(26)
			})
			p.each([][2]float64{{540, -250}, {578, -236}, {1190, -240}, {1690, -238}, {2160, -240}, {2540, -240}, {60, -246}}, func(q Pen, i int) { q.Barrel(18, 44) })
			p.each([][2]float64{{660, -236}, {694, -226}, {1290, -236}, {2220, -228}, {2790, -238}}, func(q Pen, i int) { q.Sack(34) })
			for _, x := range []float64{60, 640, 1280, 1600, 2240, 2560} {
				p.At(x, backY+66, 168).Sconce()
			}
			for _, x := range []float64{420, 1130, 2060} {
				p.At(x, -330, 268).hangLamp()
			}
			p.edges(26, 41, func(q Pen, i int, k float64) {
				if i%3 == 0 {
					q.Rz(k*360).Box(14+10*k, 9, 6, brickOld)
				} else {
					q.Bones(10 + 8*k)
				}
			})
		},
		Far: arcade(brickOld, ruddyBig, 1)}

	// ---------- Esgoto ----------
	sun, col, sky = under("#dce4c4", .8, .62)
	slimy := cover(blocks("#6c6e62", 28, 14, 1.6, .22), "#6f9a34", 9)
	slimeTrim := cover(blocks("#7c7c6e", 36, 19, 1.8, .2), "#7fae3a", 12)
	sludge, flow := liquid("#3c6a1c", "#a8e83a", .4), falling("#4a7a20", "#b8f04a", .45)
	stageList["sewer"] = &Stage{Sun: sun, SunCol: col, Sky: sky, Fire: "#b8f05a", Tint: "verde", Haze: "#22331f", FarHaze: "#3f5a2c", Fog: .24,
		Floor: Street{Earth: "#54583e", Earth2: "#6c7048", Weed: "#6f9a34", Kind: "cobble", Stones: [3]string{"#7c8074", "#6c706a", "#8c8c70"}, Gap: "#2a3022", Worn: "#5f6a40", Cell: [2]float64{76, 40}, Half: 92, Gloss: .25},
		Near: func(p Pen) {
			cellar(p, slimy, slimeTrim, 8, func(i int) bool { return i%2 == 0 })
			p.At(stageW/2, -372, 1).Box(stageW, 74, 2, sludge) // canal
			for _, y := range []float64{-326, -418} {
				across(48, func(i int, x float64) { p.At(x, y, 0).Box(58, 16, 12+3*hash(i, 1, 2), slimeTrim) })
			}
			pipe := func(q Pen, r, z float64) { // cano que despeja no canal
				f := q.At(0, 0, z).Rx(-90)
				f.Cone(r, r, 46, copper)
				f.At(0, 0, 40).Cone(r*1.18, r*1.18, 12, iron)
				f.At(0, 0, 51).Cone(r*.88, r*.88, 2, hollow)
				q.At(0, 58, z-r*.1).Rx(180).Box(r*1.3, 7, z-r*.1, flow)
				q.At(0, 58, z-r*.1).Rx(-55).Box(r*1.3, 14, 7, flow)
				q.At(0, 90, 30).Lit("light", r*5, "#a8f03a", .8)
			}
			for i, x := range []float64{540, 1260, 1980, 2700} {
				pipe(p.At(x, -452, 0), 40+6*float64(i%2), 150)
				q := p.At(x+118, -444, 0) // registro
				q.Cone(9, 9, 330, copper)
				q.At(0, 14, 120).Hoop(21, 3.4, iron)
				for k := 0; k < 3; k++ {
					q.At(0, 14, 120).Ry(float64(k)*60).At(0, 0, -20).Box(4, 4, 40, iron)
				}
			}
			for _, x := range []float64{180, 900, 1620, 2340} { // grade no arco
				for k := -4; k <= 4; k++ {
					p.At(x+float64(k)*22, backY+18, 0).Box(5, 5, 232, spike)
				}
				p.At(x, backY+20, 120).Box(200, 4, 7, spike)
			}
			p.At(stageW/2, -300, 300).Rz(90).Rx(-90).At(0, 0, -stageW/2).Cone(17, 17, stageW, copper) // cano comprido no teto
			across(16, func(i int, x float64) { p.At(x, -300, 283).Box(12, 40, 36, iron) })
			p.each([][2]float64{{360, -372}, {1440, -372}, {2160, -372}}, func(q Pen, i int) { // pontes de tábua
				for k := 0; k < 9; k++ {
					q.At(float64(k)*13-52, 0, 13).Rz(3*(hash(i, k, 1)-.5)).Box(11.6, 118, 4, plankOld)
				}
			})
			p.each([][2]float64{{120, -232}, {770, -236}, {1130, -240}, {1760, -232}, {2480, -238}}, func(q Pen, i int) {
				q.Barrel(18, 42)
				if i%2 == 0 {
					q.At(34, 12, 0).Barrel(15, 36)
				}
			})
			p.each([][2]float64{{620, -226}, {1540, -224}, {2620, -226}}, func(q Pen, i int) { q.Pool(34, 15, sludge, stoneOf("#5f6a56", "#6f9a34"), "#a8f03a") })
			p.each([][2]float64{{980, -224}, {2040, -222}, {2260, -240}}, func(q Pen, i int) { q.Mushrooms(34, "#c8ff5a") })
			for _, x := range []float64{360, 1080, 1800, 2520} {
				p.At(x, backY+70, 170).Sconce()
			}
			p.edges(40, 51, func(q Pen, i int, k float64) {
				if i%4 == 0 {
					q.Bones(12 + 8*k)
				} else {
					q.Tuft(10 + 8*k)
				}
			})
		},
		Far: arcade(slimy, slimeTrim, 1)}

	// ---------- Mina ----------
	sun, col, sky = under("#f0d0a0", .86, .56)
	ore := stoneOf("#6a5242", "")
	stageList["mine"] = &Stage{Sun: sun, SunCol: col, Sky: sky, Fire: "#ffc05a", Haze: "#33261f", FarHaze: "#5c4632", Fog: .3,
		Floor: Street{Earth: "#6e543e", Earth2: "#94734c", Kind: "bare", Stones: [3]string{"#8a7256", "#756550", "#a08050"}, Gap: "#35251a", Worn: "#7c5a3c", Cell: [2]float64{28, 20}, Half: 60},
		Near: func(p Pen) {
			p.cliffs(25, 23, 130, 260, .26, ore)
			p.ceiling(20, 24, 90, ore)
			across(100, func(i int, x float64) { p.At(x, -92, 0).Rz(4*(hash(i, 1, 3)-.5)).Box(15, 70, 3, plankOld) }) // dormentes
			for _, y := range []float64{-112, -72} {
				p.At(stageW/2, y, 3).Box(stageW, 5, 6, steel("#8a8478", .7))
			}
			frame := func(q Pen, w, h float64) { // escora de madeira com lampião
				for _, x := range []float64{-1, 1} {
					q.Rod(V{x * w / 2 * 1.08, 0, 0}, V{x * w / 2, 0, h}, 13, 11, log)
					q.Rod(V{x * w / 2, 4, h * .72}, V{x * w * .3, 4, h}, 7, 7, timberL)
				}
				q.At(0, 0, h).Box(w+56, 27, 24, beam("#7a5131"))
				q.At(0, 16, h-42).Rx(0).hangLamp()
			}
			p.each([][2]float64{{240, -350}, {960, -350}, {1680, -350}, {2400, -350}}, func(q Pen, i int) { // bocas de túnel
				q.At(0, -130, 0).Crag(170, 300, ore)
				q.At(0, 62, 0).Arch(128, 164, 14, 1, hollow)
				frame(q.At(0, 84, 0), 150, 170)
			})
			for _, x := range []float64{600, 1320, 2040, 2760} {
				frame(p.At(x, -420, 0), 190, 262)
			}
			p.each([][2]float64{{470, -360}, {1190, -340}, {1890, -360}, {2620, -345}}, func(q Pen, i int) { // veio de cristal
				c := []string{"#ffd45a", "#5cc8ff"}[i%2]
				q.Crag(64, 92, ore)
				for k := 0; k < 5; k++ {
					q.At(float64(k)*27-54, 50-6*math.Abs(float64(k-2)), 12+16*hash(k, i, 1)).Ry(float64(k-2)*15).Gem(10+4*hash(k, i, 2), 46+30*hash(k, i, 3), crystal(c, .75))
				}
				q.At(0, 90, 44).Lit("light", 170, c, .85)
			})
			wagon := func(q Pen, c string) { // vagonete
				q.At(0, 0, 18).Taper(74, 44, 92, 58, 40, steel("#6e5a4c", .4))
				q.At(0, 0, 58).Box(98, 62, 6, iron)
				for i := 0; i < 11; i++ {
					q.At(float64(i%5)*18-36, float64(i%3)*15-14, 58).Rz(float64(i)*40).Crag(13, 16+8*hash(i, 1, 1), ore)
					if i%3 == 0 {
						q.At(float64(i%5)*18-36, 12, 64).Ry(float64(i*7-30)).Gem(7, 20, crystal(c, .8))
					}
				}
				for _, x := range []float64{-27, 27} {
					q.At(x, 24, 13).Rx(-90).Cone(13, 13, 6, iron)
					q.At(x, 24, 13).Rx(-90).Cone(4, 4, 8, bright)
				}
			}
			wagon(p.At(780, -92, 8), "#ffd45a")
			wagon(p.At(2200, -92, 8), "#5cc8ff")
			p.each([][2]float64{{90, -270}, {1080, -240}, {1540, -262}, {2310, -230}, {2520, -262}}, func(q Pen, i int) {
				q.Rubble(30, ore)
				t := q.At(46, 16, 0).Ry(-24) // picareta encostada
				t.Cone(2.4, 2.4, 56, timberL)
				t.At(0, 0, 50).Tube(3.4, .8, iron, V{0, 0, 0}, V{16, 0, 3}, V{28, 0, -8})
				t.At(0, 0, 50).Tube(3.4, .8, iron, V{0, 0, 0}, V{-16, 0, 3}, V{-28, 0, -8})
			})
			p.each([][2]float64{{390, -250}, {1410, -250}, {1980, -246}}, func(q Pen, i int) { // barris de pólvora
				q.Barrel(17, 40)
				q.At(36, 8, 0).Barrel(17, 40)
				q.At(0, 18, 20).Rx(-90).Cone(8, 8, 1.6, paint)
			})
			p.At(690, -330, 0).Scaffold(110, 170, 2)
			p.At(2130, -330, 0).Scaffold(110, 170, 2)
			p.edges(70, 61, func(q Pen, i int, k float64) { q.Rz(k*360).Crag(8+13*k, 6+12*k, ore) })
		},
		Far: stalagmites(20, 25, 280, ore, func(q Pen, i int) {
			if i%3 == 1 {
				q.At(0, 0, 0).Crystals(56, []string{"#ffd45a", "#5cc8ff"}[i%2])
				q.At(0, 40, 50).Lit("light", 200, "#ffd45a", .5)
			}
		})}

	// ---------- Pântano ----------
	bog, reed := liquid("#22402c", "#7fa84a", .14), leaves("#3a5a24", "#a8b84a", .5)
	mangrove := bark("#5a4a38")
	stageList["swamp"] = &Stage{Sun: V{-.6, .5, .55}, SunCol: V{1.08, 1.12, .7}, Sky: V{.4, .52, .48}, Fire: "#c8f05a", Tint: "verde", Haze: "#3f5a44", FarHaze: "#5f8060", Fog: .34,
		Floor: Street{Earth: "#4a5230", Earth2: "#6c7040", Weed: "#6f8f34", Kind: "cobble", Stones: [3]string{"#7a7c62", "#666c54", "#8c8864"}, Gap: "#2c3820", Worn: "#5a6236", Cell: [2]float64{58, 34}, Half: 64},
		Near: func(p Pen) {
			tree := func(q Pen, h float64) { // árvore de raízes altas com musgo pendurado
				for i := 0; i < 7; i++ {
					a := float64(i)*51 + 10
					q.Rz(a).Tube(9, 5, mangrove, V{0, 0, h * .34}, V{0, 26, h * .24}, V{0, 52 + 14*hash(i, 1, 3), -4})
				}
				q.At(0, 0, h*.28).Cone(20, 13, h*.5, mangrove)
				for i := 0; i < 6; i++ {
					a := float64(i) * 60
					s, c := math.Sincos(rad(a))
					top := V{c * h * .36, s * h * .2, h * (.9 + .1*hash(i, 2, 4))}
					q.Tube(9, 4, mangrove, V{0, 0, h * .7}, V{c * h * .16, s * h * .1, h * .84}, top)
					q.At(top.X, top.Y, top.Z).Clump(h*.17, 90, leaves("#24421f", "#7f9438", .5), flat("#16291a"))
					for k := 0; k < 4; k++ { // barba de velho
						x := top.X + 30*(hash(i, k, 5)-.5)
						q.At(x, top.Y+8, top.Z-h*.08).Rx(180).Cone(4, .5, h*(.16+.22*hash(i, k, 6)), leaves("#4a6038", "#8fa060", .5))
					}
				}
			}
			hut := func(q Pen) { // palafita
				for _, x := range []float64{-56, 0, 56} {
					for _, y := range []float64{-38, 38} {
						q.At(x, y, 0).Cone(6, 5, 66, log)
					}
				}
				q.At(0, 0, 62).Box(156, 112, 7, plankL)
				q.At(0, -8, 69).Box(112, 74, 62, plankOld)
				q.At(0, -8, 131).Gable(112, 74, 58, 17, cover(straw, "#6f8a3a", 0), timber)
				for _, x := range []float64{-1, 1} {
					q.At(x*54, -8, 131).GableWall(74, 58, 6, plank)
				}
				q.At(-22, 30, 69).Door(28, 48, 1, timberL, hollow)
				q.At(28, 30, 88).SquareWindow(20, 20, timberL, hearth)
				q.At(28, 60, 98).Lit("light", 120, "#ffb04a", .8)
				q.At(-64, 54, 0).Rx(12).Ladder(66)
				q.At(66, 52, 69).FencePost(26)
				q.At(66, 56, 100).hangLamp()
			}
			across(9, func(i int, x float64) { // água do fundo
				p.At(x, -440, 0).Oval(210, 70, 1, 1.6, bog)
			})
			across(14, func(i int, x float64) {
				if i%4 != 1 {
					tree(p.At(x, -455+30*hash(i, 1, 2), 0), 270+60*hash(i, 2, 2))
				}
			})
			hut(p.At(520, -330, 0))
			hut(p.At(1960, -330, 0).Rz(8))
			tree(p.At(120, -310, 0), 330)
			tree(p.At(1240, -300, 0), 350)
			tree(p.At(2480, -310, 0), 330)
			p.At(880, -290, 0).Pool(92, 34, bog, stoneOf("#5a6248", "#6f8f34"), "#9ae04a")
			p.At(1600, -280, 0).Pool(104, 36, bog, stoneOf("#5a6248", "#6f8f34"), "#9ae04a")
			p.At(2740, -270, 0).Pool(74, 28, bog, stoneOf("#5a6248", "#6f8f34"), "#9ae04a")
			p.At(1420, -250, 0).Bonfire()
			p.each([][2]float64{{330, -240}, {740, -232}, {1080, -240}, {1780, -230}, {2300, -240}, {2620, -226}}, func(q Pen, i int) {
				q.Mushrooms(38+8*float64(i%3), []string{"#c86aff", "#b8f05a"}[i%2])
			})
			p.each([][2]float64{{960, -236}, {820, -246}, {1500, -236}, {1690, -240}, {2680, -236}, {2800, -240}, {420, -250}, {2120, -240}}, func(q Pen, i int) { // taboas
				for k := 0; k < 9; k++ {
					r := q.At((hash(i, k, 1)-.5)*44, (hash(i, k, 2)-.5)*18, 0).Ry(18 * (hash(i, k, 3) - .5))
					h := 40 + 34*hash(i, k, 4)
					r.Cone(1.6, .8, h, reed)
					if k%2 == 0 {
						r.At(0, 0, h-4).Cone(3, 3, 13, flat("#6e4428"))
					}
				}
			})
			p.each([][2]float64{{230, -210}, {1160, -212}, {1860, -212}, {2390, -212}}, func(q Pen, i int) { q.Pike(82) })
			p.weeds(150, 71)
		},
		Far: func(p Pen) {
			along(26, func(i int, x float64) {
				q := p.At(x+60*(hash(i, 1, 7)-.5), -120*hash(i, 2, 7), 0)
				h := 220 + 160*hash(i, 3, 7)
				q.Cone(16, 9, h, mangrove)
				for k := 0; k < 5; k++ {
					q.At(70*(hash(i, k, 8)-.5), 0, h*(.8+.3*hash(i, k, 9))).Clump(54, 46, leaves("#24421f", "#7f9438", .5), flat("#16291a"))
				}
			})
		}}

	// ---------- Caverna ----------
	sun, col, sky = under("#c0d0f0", .82, .66)
	cave := stoneOf("#6c7080", "")
	stageList["trolls"] = &Stage{Sun: sun, SunCol: col, Sky: sky, Fire: "#ff9a40", Haze: "#252c44", FarHaze: "#3a4a70", Fog: .3,
		Floor: Street{Earth: "#5c5c68", Earth2: "#7c7880", Kind: "cobble", Stones: [3]string{"#82828e", "#6c7080", "#96908c"}, Gap: "#292b38", Worn: "#66606a", Cell: [2]float64{34, 24}, Half: 72},
		Near: func(p Pen) {
			p.cliffs(23, 33, 110, 250, .3, cave)
			p.ceiling(30, 34, 190, cave)
			for _, x := range []float64{60, 840, 1540, 2320} { // colunas que vão ao teto
				q := p.At(x, -420, 0)
				q.Cone(66, 34, 130, cave)
				q.At(0, 0, 128).Cone(34, 40, 90, cave)
				q.At(0, 0, 216).Cone(40, 82, 160, cave)
			}
			troll := func(q Pen, r, h float64) { // toca de peles e ossos
				q.Tent(r, h)
				for _, x := range []float64{-1, 1} {
					q.At(x*r*.7, r*.7, 0).Tube(9, 4, bone, V{0, 0, 0}, V{x * 26, 6, h * .4}, V{x * 10, 0, h * .8})
				}
			}
			troll(p.At(420, -340, 0), 88, 150)
			troll(p.At(1880, -335, 0), 94, 160)
			p.each([][2]float64{{690, -300}, {1180, -330}, {1700, -262}, {2170, -300}, {2740, -300}}, func(q Pen, i int) {
				q.Crystals(66, "#5cc8f0")
				q.At(0, 50, 50).Lit("light", 180, "#5cc8f0", .85)
			})
			p.At(1010, -262, 0).Bonfire()
			p.At(2480, -268, 0).Bonfire()
			q := p.At(1360, -300, 0) // mesa de pedra com carne e porretes
			for _, x := range []float64{-54, 54} {
				q.At(x, 0, 0).Crag(26, 48, cave)
			}
			q.At(0, 0, 40).Box(170, 74, 14, stoneFlat)
			q.At(-30, 6, 54).Rz(20).Ry(90).Cone(13, 9, 40, skin("#a8543a", .4))
			q.At(16, 6, 62).Rz(20).Ry(90).Cone(4, 4, 20, bone)
			q.At(56, 8, 54).WarSkull(26, true)
			p.At(2620, -400, 0).Ribcage(150, 120, 5)
			p.At(230, -262, 0).DragonSkull(38)
			p.each([][2]float64{{560, -230}, {1470, -226}, {2040, -240}, {2330, -232}}, func(q Pen, i int) { q.Bones(34) })
			p.each([][2]float64{{300, -212}, {880, -216}, {1600, -212}, {2240, -212}, {2820, -216}}, func(q Pen, i int) { q.Torch(84) })
			p.At(1240, -236, 0).Barrel(17, 40)
			p.At(1276, -228, 0).Barrel(15, 36)
			p.edges(60, 101, func(q Pen, i int, k float64) { q.Rz(k*360).Crag(9+14*k, 7+14*k, cave) })
		},
		Far: stalagmites(24, 35, 340, cave, func(q Pen, i int) {
			if i%4 == 0 {
				q.Crystals(60, "#5cc8f0")
			}
		})}

	// ---------- Pedreira ----------
	cliff, cut := stoneOf("#b08a5c", "#8a8a48"), blocks("#c8a878", 46, 30, 1.6, .12)
	stageList["quarry"] = &Stage{Sun: V{-.6, .5, .66}, SunCol: V{1.62, 1.36, .98}, Sky: V{.46, .52, .62}, Fire: "#ffa04a", Haze: "#c09a70", FarHaze: "#c8a888", Fog: .24,
		Floor: Street{Earth: "#a88254", Earth2: "#c8a26a", Weed: "#8a8a42", Kind: "cobble", Stones: [3]string{"#c0a078", "#a89070", "#d4b27c"}, Gap: "#7c5e3e", Worn: "#b08a58", Cell: [2]float64{64, 38}, Half: 68},
		Near: func(p Pen) {
			across(20, func(i int, x float64) { // degraus cortados na rocha
				h := 90 + 80*hash(i, 1, 43)
				p.At(x, backY+10, 0).Box(stageW/20+2, 90, h, cliff)
				if i%5 < 3 {
					p.At(x, backY-10, h).Box(stageW/20+2, 60, 66+30*hash(i, 2, 43), cliff)
				}
				p.At(x+20, backY+66, 0).Box(stageW/20*.8, 50, h*.46, cut)
			})
			crane := func(q Pen, turn float64) { // guindaste de roda
				for _, x := range []float64{-1, 1} {
					q.Rod(V{x * 40, 24, 0}, V{0, 0, 232}, 8, 6, timberL)
					q.Rod(V{x * 40, -24, 0}, V{0, 0, 232}, 8, 6, timberL)
				}
				a := q.At(0, 0, 226).Rz(turn)
				a.Rod(V{-64, 0, -20}, V{150, 0, 40}, 8, 6, log)
				a.Rod(V{146, 0, 38}, V{146, 0, -96}, 1.6, 1.6, rope)
				a.At(146, 0, -140).Rz(20).Box(52, 38, 40, cut)
				a.At(146, 0, -140).Box(6, 44, 46, rope)
				w := q.At(0, 34, 66)
				w.Hoop(40, 4, timberL)
				for k := 0; k < 4; k++ {
					w.Ry(float64(k)*45).At(0, 0, -40).Box(4, 4, 80, timber)
				}
			}
			crane(p.At(360, -330, 0), 12)
			crane(p.At(1580, -340, 0), 0)
			crane(p.At(2460, -330, 0), 8)
			p.At(820, -400, 0).Scaffold(200, 210, 3)
			p.At(2020, -400, 0).Scaffold(180, 190, 3)
			q := p.At(1190, -335, 0).Rz(-8) // barraca de ferramentas
			q.Box(176, 100, 8, cut)
			for _, x := range []float64{-78, 78} {
				q.At(x, 42, 0).Cone(5, 5, 96, timberL)
				q.At(x, -42, 0).Cone(5, 5, 122, timberL)
			}
			q.At(0, 0, 108).Rx(-16).Box(204, 128, 5, cloth("#b5552e", "#e8c888"))
			q.At(-40, 10, 8).Anvil()
			q.At(34, -20, 8).SwordRack(70, 5)
			q.At(74, 30, 8).Barrel(13, 30)
			p.each([][2]float64{{150, -290}, {620, -270}, {1000, -260}, {1390, -270}, {1790, -280}, {2230, -290}, {2700, -290}}, func(q Pen, i int) {
				q.Rz(float64(i*17%30)-15).Stack(50+8*float64(i%3), cut)
			})
			p.each([][2]float64{{710, -226}, {1880, -224}}, func(q Pen, i int) { q.Rz(-6).Cart() })
			p.At(2580, -262, 0).Guardian(170, cut, cliff, false) // estátua sendo talhada
			p.At(2580, -300, 0).Scaffold(130, 120, 2)
			p.each([][2]float64{{520, -218}, {1300, -214}, {2340, -218}, {40, -214}}, func(q Pen, i int) { q.Rubble(28, cliff) })
			p.each([][2]float64{{270, -212}, {1100, -212}, {1690, -212}, {2140, -212}, {2800, -212}}, func(q Pen, i int) { q.Torch(80) })
			p.weeds(80, 111)
		},
		Far: func(p Pen) {
			along(16, func(i int, x float64) {
				h := 120 + 170*hash(i, 1, 44)
				q := p.At(x, -80, 0)
				q.Box(250, 120, h*.6, cliff)
				q.At(40, -30, h*.6).Box(150, 90, h*.4, cliff)
				if i%3 == 0 {
					q.At(-40, 0, h*.6).Rod(V{0, 0, 0}, V{70, 0, 130}, 7, 5, timberL)
					q.At(-40, 0, h*.6).Rod(V{60, 0, 0}, V{70, 0, 130}, 7, 5, timberL)
				}
			})
		}}
}

// weeds espalha mato e pedras nas beiras.
func (p Pen) weeds(n, seed int) {
	p.edges(n, seed, func(q Pen, i int, k float64) {
		if i%5 == 0 {
			q.Boulder(9 + 15*k)
			return
		}
		for j := 0; j < 3; j++ {
			q.At(float64(j)*9, hash(i, j, 82)*26, 0).Tuft(11 + 9*hash(i, j, 83))
		}
	})
}

// hangLamp é um lampião pendurado em uma corrente curta.
func (p Pen) hangLamp() {
	p.Rod(V{0, 0, 12}, V{0, 0, 46}, 1.4, 1.4, iron)
	p.Cone(9, 7, 2.6, iron)
	p.At(0, 0, 2.6).Cone(6.4, 6.4, 12, amber)
	p.At(0, 0, 14).Cone(10, 2, 7, iron)
	p.At(0, 16, 6).Lit("fire", 150, "#ffb050", .9)
}

// stair é uma escada larga que sobe para o fundo, com uma porta no alto.
func (p Pen) stair(w float64, n int, m *Mat) {
	for i := 0; i < n; i++ {
		p.At(0, 90-float64(i)*13, 0).Box(w, 14, float64(i+1)*11, m)
	}
	h := float64(n) * 11
	p.At(0, -62, h).Door(74, 126, 1, ruddyBig, doorWood)
	for _, x := range []float64{-1, 1} {
		p.At(x*(w/2+7), 20, 0).Box(14, 160, h*.6, m)
	}
}

func honeycomb(c, light string) *Mat {
	k, g := hex(c), hex(light)
	return &Mat{Bump: 1, F: func(s *Surf) {
		u, v := math.Atan2(s.P.X, s.P.Y+30)*60/13, s.P.Z/11
		r := math.Floor(v)
		u += .5 * math.Mod(math.Abs(r), 2)
		fu, fv := u-math.Floor(u)-.5, v-r-.5
		d := math.Max(math.Abs(fu)*1.1, math.Abs(fv)*.86+math.Abs(fu)*.5)
		id := hash(int(math.Floor(u)), int(r), 5)
		wall := smooth(.36, .46, d)
		s.Col = k.Mul(.25).Lerp(k.Mul(.8+.5*id), wall)
		s.H = wall * 3
		if id > .5 {
			s.Em = g.Mul((1 - wall) * (.4 + .8*id))
		}
	}}
}

// arcade é o longe dos lugares fechados: uma galeria de arcos na névoa.
func arcade(wall, trim *Mat, point float64) func(Pen) {
	return func(p Pen) {
		along(16, func(i int, x float64) {
			p.At(x, -40, -160).Bay(240, 800, 40, 150, 490, point, wall, trim)
			p.At(x, -330, -160).Box(241, 40, 800, wall)
			p.At(x, -180, -60).Box(241, 260, 50, trim)
			if i%2 == 0 {
				p.At(x+120, 0, 220).Sconce()
			}
		})
	}
}

// rootSkin é casca lisa com veios; usa a posição no mundo para os gomos da raiz não aparecerem.
func rootSkin(c string) *Mat {
	k := hex(c)
	return &Mat{Bump: .6, F: func(s *Surf) {
		n := fbm(s.W.X*.05, s.W.Z*.03+s.W.Y*.04, 4)
		f := noise(s.W.X*.55+s.W.Z*.2, s.W.Z*.07-s.W.X*.05, 5)
		s.Col, s.H = k.Mul(.42+.6*n+.36*f), f*2.4+n*2
	}}
}
