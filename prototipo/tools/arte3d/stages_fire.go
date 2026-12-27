package main

// Cenários de fogo: Ninho de Brasas, Forja Perdida, Ravina Ardente, Covil e Abismo.

func init() {
	magma, magmaFall := liquid("#d8380c", "#ffd040", .95), falling("#e04a10", "#ffdc50", .95)

	// ---------- Ninho de Brasas ----------
	sun, col, sky := under("#ffb890", .88, .54)
	basalt := stoneOf("#5c4644", "#7a4a34")
	stageList["emberNest"] = &Stage{Sun: sun, SunCol: col, Sky: sky, Fire: "#ff8a30", Haze: "#4a2018", FarHaze: "#8a3a20", Fog: .32,
		Floor: Street{Earth: "#54403c", Earth2: "#70504a", Kind: "cobble", Stones: [3]string{"#7c6660", "#685650", "#8e6c5c"}, Gap: "#3a2420", Worn: "#5e4640", Cell: [2]float64{32, 22}, Half: 62, Cracks: "#ff6a1c"},
		Near: func(p Pen) {
			p.cliffs(24, 53, 100, 230, .3, basalt)
			p.ceiling(20, 54, 110, basalt)
			p.At(560, -400, 0).Cascade(46, 220, magmaFall, magma, basalt, "#ff7a2a")
			p.At(2050, -400, 0).Cascade(54, 240, magmaFall, magma, basalt, "#ff7a2a")
			p.each([][2]float64{{260, -310}, {960, -300}, {1440, -320}, {1760, -290}, {2540, -310}}, func(q Pen, i int) {
				q.Crag(80, 24, basalt)
				q.At(0, 6, 16).Eggs(58+10*float64(i%2), "#ff8a2a", deadLog)
			})
			vent := func(q Pen, r, h float64) { // chaminé de brasa
				q.Cone(r, r*.5, h, basalt)
				q.At(0, 0, h).Cone(r*.5, r*.62, 9, basalt)
				q.At(0, 0, h+8).Cone(r*.46, r*.46, 2, lava)
				q.At(0, 0, h+4).Blaze(30)
				q.At(0, 0, h+30).Mark("smoke", 0, "")
				q.At(0, 20, h+20).Lit("fire", 200, "#ff8a30", 1.1)
				for i := 0; i < 5; i++ {
					q.Rz(float64(i)*72+20).Tube(1.6, 3.4, lava, V{0, r * .5, h + 6}, V{r * .16, r * .66, h * .7}, V{-r * .1, r * .84, h * .32}, V{r * .1, r * 1.04, 2})
				}
			}
			vent(p.At(1200, -370, 0), 56, 128)
			vent(p.At(2320, -380, 0), 50, 106)
			vent(p.At(60, -380, 0), 54, 118)
			p.each([][2]float64{{760, -262}, {1610, -250}, {2720, -262}}, func(q Pen, i int) { q.Pool(66, 24, magma, basalt, "#ff7a2a") })
			for i, x := range []float64{420, 1330, 1900, 2430} {
				p.At(x, -400, 0).Rz(float64(i) * 80).DeadTree(200)
			}
			p.each([][2]float64{{380, -222}, {1090, -224}, {2180, -222}}, func(q Pen, i int) { q.Bones(32) })
			p.each([][2]float64{{640, -214}, {1520, -212}, {2620, -212}}, func(q Pen, i int) { q.Torch(82) })
			p.edges(70, 171, func(q Pen, i int, k float64) { q.Rz(k*360).Crag(9+13*k, 7+13*k, basalt) })
		},
		Far: stalagmites(22, 55, 300, basalt, func(q Pen, i int) {
			if i%4 == 0 {
				q.Box(26, 8, 190, magmaFall)
			}
		})}

	// ---------- Forja Perdida ----------
	sun, col, sky = under("#ffc8a0", .86, .54)
	dwarf, dwarfTrim := blocks("#6a5c5a", 42, 24, 1.7, .18), blocks("#8c7260", 46, 18, 1.6, .14)
	stageList["lostForge"] = &Stage{Sun: sun, SunCol: col, Sky: sky, Fire: "#ff9038", Haze: "#3a2420", FarHaze: "#7a4028", Fog: .24,
		Floor: Street{Earth: "#5c4c46", Earth2: "#766058", Kind: "tile", Stones: [3]string{"#837068", "#6e5f5a", "#9a7a5c"}, Gap: "#3c2c28", Worn: "#6a5148", Cell: [2]float64{104, 77}, Half: 100, Gloss: .12},
		Near: func(p Pen) {
			hall(p, 8, func(i int) bool { return i%2 == 1 }, dwarf, dwarfTrim, 1.1)
			furnace := func(q Pen, h float64) { // fornalha em forma de cabeça
				q.Box(210, 110, 22, dwarfTrim)
				q.At(0, -10, 22).Taper(180, 90, 130, 70, h, dwarf)
				q.At(0, -10, 22+h).Taper(100, 60, 74, 48, 330-h, dwarf)
				q.At(0, 34, 26).Arch(98, 86, 26, 1, dwarfTrim)
				q.At(0, 44, 28).Arch(80, 74, 14, 1, lava)
				for k := -3; k <= 3; k++ {
					q.At(float64(k)*12, 54, 26).Box(5, 5, 30, spike)
				}
				for _, s := range []float64{-1, 1} {
					q.At(s*34, 40, h*.82).Rx(-8).Ry(s*12).Box(36, 14, 15, lava)
					q.At(s*34, 44, h*.82+15).Rx(-8).Ry(s*14).Box(50, 18, 9, dwarfTrim)
				}
				q.At(-14, 60, 34).Blaze(38)
				q.At(18, 60, 34).Blaze(30)
				q.At(0, 90, 60).Lit("fire", 330, "#ff7a2a", 1.5)
				q.At(0, 60, h+60).Lit("light", 150, "#ff7a2a", .6)
			}
			furnace(p.At(180, -390, 0), 160)
			furnace(p.At(900, -390, 0), 172)
			furnace(p.At(1620, -390, 0), 160)
			furnace(p.At(2340, -390, 0), 172)
			gear := func(q Pen, r float64) {
				q.Hoop(r*.8, r*.13, copper)
				for i := 0; i < 12; i++ {
					q.Ry(float64(i)*30).At(0, 0, r*.86).Box(r*.2, r*.24, r*.22, copper)
				}
				for i := 0; i < 3; i++ {
					q.Ry(float64(i)*60).At(0, 0, -r*.76).Box(r*.13, r*.14, r*1.52, copper)
				}
				q.Rx(-90).At(0, 0, -r*.14).Cone(r*.2, r*.2, r*.3, iron)
			}
			for _, x := range []float64{540, 1980} { // engrenagens
				gear(p.At(x-44, -424, 230), 62)
				gear(p.At(x+42, -418, 164), 46)
				gear(p.At(x+58, -424, 268), 34)
			}
			for _, x := range []float64{1260, 2700} { // cadinho que despeja metal
				p.At(x, -400, 0).Chain(352, 250, 10)
				q := p.At(x, -400, 178)
				q.Rod(V{-54, 0, 26}, V{0, 0, 78}, 3, 3, iron)
				q.Rod(V{54, 0, 26}, V{0, 0, 78}, 3, 3, iron)
				q.Cone(30, 50, 56, iron)
				q.At(0, 0, 50).Cone(54, 54, 8, dwarfTrim)
				q.At(0, 0, 55).Cone(48, 48, 4, lava)
				q.At(46, 20, -170).Box(15, 9, 222, magmaFall)
				p.At(x+46, -372, 0).Pool(62, 24, magma, dwarfTrim, "#ff8a30")
				q.At(20, 60, 40).Lit("light", 220, "#ff8a30", .9)
			}
			big := func(q Pen, s float64) { // bigorna de gigante com martelo
				q.Taper(120*s, 70*s, 96*s, 56*s, 34*s, dwarfTrim)
				q.At(0, 0, 34*s).Taper(70*s, 40*s, 50*s, 32*s, 18*s, iron)
				q.At(0, 0, 52*s).Box(124*s, 46*s, 30*s, iron)
				q.At(62*s, 0, 68*s).Ry(90).Cone(20*s, 3*s, 50*s, iron)
				q.At(-8*s, 4*s, 82*s).Rz(12).Box(76*s, 9*s, 5*s, lava)
				h := q.At(-84*s, 30*s, 0).Ry(-16)
				h.Cone(5*s, 5*s, 96*s, timberL)
				h.At(0, 0, 90*s).Box(60*s, 34*s, 32*s, steel("#7a7480", .7))
			}
			big(p.At(1080, -270, 0), .9)
			big(p.At(2520, -270, 0), .9)
			p.At(560, -300, 0).SwordRack(120, 9)
			p.At(2010, -300, 0).SwordRack(120, 9)
			p.each([][2]float64{{380, -240}, {720, -236}, {1420, -236}, {1800, -240}, {2180, -236}, {2820, -240}}, func(q Pen, i int) {
				if i%2 == 0 { // lingotes
					for k := 0; k < 6; k++ {
						q.At(float64(k%3)*26-26+13*float64(k/3), 0, float64(k/3)*11).Taper(24, 34, 18, 28, 10, []*Mat{gold, copper}[i/2%2])
					}
				} else {
					q.Barrel(18, 42)
					q.At(38, 8, 0).Crate(34)
				}
			})
			p.each([][2]float64{{460, -214}, {1190, -214}, {1520, -214}, {2090, -214}, {2640, -214}}, func(q Pen, i int) { q.Brazier(58, iron) })
			p.edges(44, 181, func(q Pen, i int, k float64) {
				if i%3 == 0 {
					q.Rz(k*360).Box(20, 8, 5, copper)
				} else {
					q.Rz(k*360).Crag(8+9*k, 6+8*k, dwarf)
				}
			})
		},
		Far: func(p Pen) {
			arcade(dwarf, dwarfTrim, 1.1)(p)
			along(8, func(i int, x float64) { p.At(x+100, -300, 60).Box(34, 10, 500, magmaFall) })
		}}

	// ---------- Ravina Ardente ----------
	redRock := stoneOf("#96503a", "#a86a3e")
	stageList["ravine"] = &Stage{Sun: V{-.62, .5, .6}, SunCol: V{1.56, 1.02, .66}, Sky: V{.54, .4, .46}, Fire: "#ff8a30", Haze: "#8a3a2c", FarHaze: "#b0503a", Fog: .32,
		Floor: Street{Earth: "#8a5038", Earth2: "#b06c42", Kind: "cobble", Stones: [3]string{"#a07058", "#885c4c", "#b88058"}, Gap: "#4a261c", Worn: "#94583c", Cell: [2]float64{34, 22}, Half: 66, Cracks: "#ff6a1c"},
		Near: func(p Pen) {
			p.cliffs(19, 63, 120, 300, .34, redRock)
			p.At(300, -400, 0).Cascade(58, 260, magmaFall, magma, redRock, "#ff7a2a")
			p.At(1560, -410, 0).Cascade(72, 290, magmaFall, magma, redRock, "#ff7a2a")
			p.At(2440, -400, 0).Cascade(48, 230, magmaFall, magma, redRock, "#ff7a2a")
			bridge := func(x0, x1, z float64) { // ponte de corda entre penhascos
				p.At(x0-30, -400, 0).Crag(74, z+30, redRock)
				p.At(x1+30, -400, 0).Crag(74, z+30, redRock)
				const n = 26
				at := func(i int) V {
					t := float64(i) / n
					return V{x0 + (x1-x0)*t, -350, z - 120*t*(1-t)}
				}
				for i := 0; i < n; i++ {
					a, b := at(i), at(i+1)
					p.At(a.X, a.Y, a.Z).Ry(6*(hash(i, 1, 2)-.5)).Box((x1-x0)/n*.8, 44, 4, plankL)
					for _, y := range []float64{-22, 22} {
						p.Rod(V{a.X, a.Y + y, a.Z + 30}, V{b.X, b.Y + y, b.Z + 30}, 1.8, 1.8, rope)
						if i%3 == 0 {
							p.Rod(V{a.X, a.Y + y, a.Z}, V{a.X, a.Y + y, a.Z + 31}, 1.4, 1.4, rope)
						}
					}
				}
			}
			bridge(600, 980, 170)
			bridge(1870, 2230, 190)
			p.At(790, -310, 0).Ribcage(190, 130, 6)
			p.At(1250, -300, 0).DragonSkull(82)
			p.At(2060, -300, 0).Pool(110, 34, magma, redRock, "#ff7a2a")
			p.At(2720, -310, 0).Ribcage(150, 110, 5)
			for i, x := range []float64{110, 1130, 1760, 2620} {
				q := p.At(x, -350, 0).Rz(float64(i) * 60)
				q.DeadTree(210)
				q.At(10, 20, 120).Blaze(30) // árvore em brasa
				q.At(-16, 20, 160).Blaze(17)
				q.At(0, 40, 140).Lit("fire", 190, "#ff8a30", 1)
			}
			p.each([][2]float64{{460, -240}, {1010, -240}, {1400, -236}, {1900, -240}, {2300, -236}}, func(q Pen, i int) { q.Rubble(36, redRock) })
			p.each([][2]float64{{560, -214}, {1340, -212}, {1960, -212}, {2560, -214}}, func(q Pen, i int) { q.Pike(88) })
			p.edges(80, 191, func(q Pen, i int, k float64) { q.Rz(k*360).Crag(9+15*k, 7+15*k, redRock) })
		},
		Far: func(p Pen) {
			along(18, func(i int, x float64) {
				h := 180 + 280*hash(i, 1, 64)
				p.At(x, -90, 0).Crag(130, h, redRock)
				if i%4 == 1 {
					p.At(x+90, 10, 0).Box(30, 10, h*.6, magmaFall)
				}
			})
		}}

	// ---------- Covil ----------
	sun, col, sky = under("#ffc090", .88, .56)
	den := stoneOf("#6c5450", "")
	stageList["dragons"] = &Stage{Sun: sun, SunCol: col, Sky: sky, Fire: "#ff9a40", Haze: "#38201e", FarHaze: "#70402c", Fog: .3,
		Floor: Street{Earth: "#66504a", Earth2: "#86665a", Kind: "cobble", Stones: [3]string{"#8c7468", "#76635c", "#a0805c"}, Gap: "#34231f", Worn: "#704f42", Cell: [2]float64{36, 24}, Half: 74},
		Near: func(p Pen) {
			p.cliffs(22, 73, 120, 270, .28, den)
			p.ceiling(26, 74, 170, den)
			p.At(460, -330, 0).Hoard(150)
			p.At(480, -330, 60).Rz(-12).DragonSkull(78)
			p.At(1320, -350, 0).Ribcage(280, 200, 8)
			p.At(1560, -300, 0).DragonSkull(96)
			p.At(2280, -330, 0).Hoard(170)
			p.At(2200, -270, 0).Hoard(80)
			p.each([][2]float64{{900, -320}, {1880, -310}, {2700, -320}}, func(q Pen, i int) {
				q.Crag(96, 30, den)
				q.At(0, 8, 22).Eggs(68, []string{"#ff5a3a", "#5ab0ff", "#7ae05a"}[i], deadLog)
			})
			for _, x := range []float64{120, 1080, 2060} { // colunas naturais
				q := p.At(x, -430, 0)
				q.Cone(80, 40, 130, den)
				q.At(0, 0, 128).Cone(40, 46, 90, den)
				q.At(0, 0, 216).Cone(46, 96, 160, den)
			}
			fallen := func(q Pen, c string) { // armas de quem tentou
				q.At(-14, 0, 0).Ry(-12).Poly(3, bright, [2]float64{-4, 0}, [2]float64{4, 0}, [2]float64{4, 44}, [2]float64{-4, 44})
				q.At(-14, 0, 0).Ry(-12).At(0, 0, 44).Box(22, 5, 4, gold)
				q.At(-14, 0, 0).Ry(-12).At(0, 0, 48).Cone(2, 2, 14, timber)
				q.At(22, 4, 22).Rx(-72).Cone(24, 22, 5, cloth(c, c))
				q.At(22, 9, 22).Rx(-72).Cone(8, 5, 5, gold)
				q.Bones(24)
			}
			p.each([][2]float64{{720, -240}, {1190, -236}, {1760, -238}, {2480, -236}}, func(q Pen, i int) { fallen(q, []string{"#2e5cb8", "#a82a2a", "#3a7a3c", "#8a5aa8"}[i]) })
			p.each([][2]float64{{260, -240}, {1010, -246}, {2070, -240}, {2590, -250}}, func(q Pen, i int) { q.Rz(float64(i*15) - 20).OpenChest(52) })
			p.At(1680, -240, 0).Pool(60, 22, magma, den, "#ff7a2a")
			p.each([][2]float64{{340, -212}, {830, -212}, {1460, -212}, {1980, -212}, {2800, -212}}, func(q Pen, i int) { q.Torch(86) })
			p.edges(70, 201, func(q Pen, i int, k float64) {
				if i%3 == 0 {
					q.Oval(12+12*k, 7+7*k, .1, 5+5*k, coinGold)
				} else {
					q.Rz(k*360).Crag(9+13*k, 7+12*k, den)
				}
			})
		},
		Far: stalagmites(22, 75, 340, den, func(q Pen, i int) {
			if i%4 == 2 {
				q.Hoard(90)
			}
		})}

	// ---------- Abismo ----------
	sun, col, sky = under("#d0a0f0", .84, .6)
	obsidian := &Mat{Bump: .7, F: func(s *Surf) {
		u, v := face(s)
		n := fbm(u*.05+float64(s.Seed%9), v*.05, 6)
		s.Col, s.Gloss, s.H = hex("#584668").Mul(.4+.9*n), .7, n*6
		if e, _ := voronoi(u*.03, v*.022+float64(s.Seed%7), 9); e < .03 {
			s.Em = hex("#c040ff").Mul(.8 * (1 - e/.03))
		}
	}}
	hellTrim := blocks("#6c5678", 36, 20, 1.7, .2)
	rift, riftFall := liquid("#7a1ad0", "#ff9aff", .9), falling("#8a20e0", "#ffa8ff", .9)
	stageList["abyss"] = &Stage{Sun: sun, SunCol: col, Sky: sky, Fire: "#d070ff", Tint: "roxa", Haze: "#2a123c", FarHaze: "#5c2478", Fog: .3,
		Floor: Street{Earth: "#4a3a56", Earth2: "#63506c", Kind: "cobble", Stones: [3]string{"#7a6886", "#665674", "#8c7690"}, Gap: "#2a1a36", Worn: "#544260", Cell: [2]float64{38, 25}, Half: 70, Cracks: "#c848ff"},
		Near: func(p Pen) {
			p.cliffs(20, 83, 90, 240, .4, obsidian)
			across(34, func(i int, x float64) { // espigões tortos
				h := 90 + 170*hash(i, 1, 84)
				p.At(x, backY+70+40*hash(i, 2, 84), 0).Ry(26*(hash(i, 3, 84)-.5)).Fang(16+14*hash(i, 4, 84), h, obsidian)
			})
			p.each([][2]float64{{330, -350}, {1450, -350}, {2520, -350}}, func(q Pen, i int) { // portal com escada
				q.Box(250, 100, 14, hellTrim)
				q.At(0, 46, 0).Steps(170, 2, hellTrim)
				q.At(0, 0, 14).Portal(92, hellTrim, []string{"#b030ff", "#ff3a5a", "#b030ff"}[i], []string{"#ffb0ff", "#ffc08a", "#ffb0ff"}[i])
				for _, x := range []float64{-1, 1} {
					q.At(x*132, 0, 0).Taper(40, 40, 28, 28, 190, hellTrim)
					q.At(x*132, 0, 190).WarSkull(44, true)
				}
			})
			d := p.At(880, -340, 0) // colosso com chifres
			d.Guardian(280, obsidian, hellTrim, false)
			for _, x := range []float64{-1, 1} {
				d.At(x*14, 0, 262).Horn(x, 84, 13)
				d.At(x*8, 26, 252).Ball(4, 4, 3, eyeGlow)
			}
			p.At(1990, -390, 0).Cascade(56, 250, riftFall, rift, obsidian, "#c848ff")
			for i, x := range []float64{130, 610, 1130, 1740, 2240, 2760} { // correntes do nada
				z := 90 + 90*hash(i, 1, 85)
				p.At(x, -390, 0).Chain(352, z, 12)
				if i%2 == 0 {
					q := p.At(x, -390, z-70)
					for k := 0; k < 8; k++ {
						q.Rz(float64(k)*45).Tube(2.6, 2.6, iron, V{0, 27, 0}, V{0, 31, 40}, V{0, 0, 80})
					}
					q.Cone(30, 30, 5, iron)
					q.At(0, 6, 5).WarSkull(26, true)
				}
			}
			p.each([][2]float64{{610, -262}, {1190, -262}, {1740, -250}, {2250, -262}, {2820, -250}}, func(q Pen, i int) {
				q.Crystals(50+10*float64(i%2), "#c060ff")
				q.At(0, 40, 40).Lit("light", 150, "#c060ff", .8)
			})
			p.each([][2]float64{{80, -270}, {1100, -240}}, func(q Pen, i int) { q.Pool(60, 22, rift, obsidian, "#c848ff") })
			p.each([][2]float64{{500, -214}, {760, -214}, {1010, -214}, {1650, -214}, {2130, -214}, {2680, -214}}, func(q Pen, i int) { q.Brazier(62, spike) })
			p.edges(70, 211, func(q Pen, i int, k float64) {
				if i%4 == 0 {
					q.Bones(16 + 10*k)
				} else {
					q.Rz(k*360).Crag(8+13*k, 8+16*k, obsidian)
				}
			})
		},
		Far: func(p Pen) {
			along(15, func(i int, x float64) {
				h := 150 + 260*hash(i, 1, 86)
				p.At(x, -100, 0).Ry(14*(hash(i, 2, 86)-.5)).Fang(56+40*hash(i, 3, 86), h, obsidian)
				if i%2 == 0 { // ilha flutuante
					q := p.At(x+110, -40, 240+140*hash(i, 4, 86))
					q.Rx(180).Crag(84, 100, obsidian)
					q.Box(120, 80, 14, hellTrim)
					q.At(0, 0, 14).Taper(40, 40, 24, 24, 90, hellTrim)
				}
			})
		}}
}
