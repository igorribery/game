package main

import "math"

// Cenários do nível 200: Cofre dos Titãs, Mar de Tempestade, Raiz Congelada e Palácio do Sol.

func init() {
	// ---------- Cofre dos Titãs ----------
	sun, col, sky := under("#ffd8a0", 1, .56)
	bronze, bronzeTrim := blocks("#7c5c40", 60, 34, 2.2, .16), steel("#b8803c", .8)
	patina := cover(blocks("#8a6a48", 66, 30, 2.2, .14), "#4f8a78", 12)
	stageList["titanVault"] = &Stage{Sun: sun, SunCol: col, Sky: sky, Fire: "#ffb040", Haze: "#38281e", FarHaze: "#6a4a2c", Fog: .2,
		Floor: Street{Earth: "#5c4a3a", Earth2: "#74604a", Kind: "tile", Stones: [3]string{"#a07c50", "#86663f", "#5c8a7c"}, Gap: "#3a2a1c", Worn: "#7a5c3c", Cell: [2]float64{120, 88}, Half: 108, Gloss: .3},
		Near: func(p Pen) {
			hall(p, 6, func(i int) bool { return false }, bronze, patina, 1)
			d := p.At(1440, backY+66, 150) // porta redonda do cofre
			d.Rx(-90).Cone(172, 166, 16, patina)
			d.At(0, 16, 0).Rx(-90).Cone(148, 144, 12, bronzeTrim)
			d.At(0, 30, 0).Hoop(150, 10, gold)
			for i := 0; i < 16; i++ {
				d.Ry(float64(i)*22.5).At(0, 32, 128).Ball(9, 8, 9, gold)
			}
			for i := 0; i < 8; i++ {
				d.Ry(float64(i)*45+22).At(0, 30, 58).Box(17, 14, 74, iron)
			}
			d.At(0, 40, 0).Hoop(52, 9, copper)
			for i := 0; i < 5; i++ {
				d.Ry(float64(i)*72).At(0, 42, 0).Box(10, 10, 78, copper)
				d.Ry(float64(i)*72).At(0, 42, 80).Ball(9, 9, 9, gold)
			}
			d.At(0, 48, 0).Ball(20, 14, 20, crystal("#ffb03c", .9))
			d.At(0, 130, 0).Lit("light", 420, "#ffb850", 1.2)
			titan := func(q Pen) { // titã de pedra que segura o teto
				q.Box(170, 110, 34, patina)
				for _, s := range []float64{-1, 1} {
					q.At(s*34, 0, 34).Taper(50, 54, 40, 44, 104, bronze)
					q.At(s*34, 8, 80).Box(48, 52, 10, bronzeTrim)
				}
				q.At(0, 0, 132).Box(118, 60, 22, bronzeTrim)
				q.At(0, 0, 150).Taper(96, 56, 142, 66, 84, bronze)
				q.At(0, 32, 196).Rx(-90).Cone(17, 15, 8, glow("#ffb03c", .9))
				for _, s := range []float64{-1, 1} {
					q.At(s*82, 0, 224).Ball(31, 31, 27, patina)
					q.Rod(V{s * 88, 4, 228}, V{s * 112, 14, 288}, 22, 19, bronze)
					q.Rod(V{s * 112, 14, 288}, V{s * 74, 14, 344}, 19, 17, bronze)
				}
				h := q.At(0, 14, 244)
				h.Box(54, 50, 56, bronze)
				h.At(0, 26, 32).Box(58, 8, 10, bronzeTrim)
				for _, s := range []float64{-1, 1} {
					h.At(s*13, 26, 22).Box(13, 4, 7, glow("#ffd25a", 1.2))
				}
				h.At(0, 26, 2).Taper(30, 10, 40, 12, 16, patina)
				h.At(0, 0, 56).Box(66, 58, 10, bronzeTrim)
				q.At(0, 90, 220).Lit("light", 200, "#ffc060", .7)
			}
			titan(p.At(960, -390, 0))
			titan(p.At(1920, -390, 0))
			for i, x := range []float64{250, 640, 2240, 2640} {
				p.At(x, -340, 0).Hoard(120 + 26*float64(i%2))
			}
			p.At(440, -400, 0).Pennant(70, 210, "#5a2c1c", "#e2ac45", gold)
			p.At(2440, -400, 0).Pennant(70, 210, "#5a2c1c", "#e2ac45", gold)
			for _, x := range []float64{60, 1190, 1690, 2820} { // engrenagens do mecanismo
				g := p.At(x, -424, 220)
				g.Gear(66, 12, bronzeTrim)
				g.At(66, 10, -70).Gear(40, 9, copper)
			}
			for _, x := range []float64{800, 1300, 1580, 2080} {
				p.At(x, -300, 0).Chain(352, 120+60*hash(int(x), 1, 1), 14)
			}
			p.each([][2]float64{{130, -240}, {520, -236}, {1160, -240}, {1720, -240}, {2360, -236}, {2760, -240}}, func(q Pen, i int) {
				if i%2 == 0 {
					q.OpenChest(60)
				} else {
					q.Urn(70, patina, gold)
				}
			})
			p.each([][2]float64{{380, -220}, {800, -220}, {1290, -224}, {1590, -224}, {2080, -220}, {2520, -220}}, func(q Pen, i int) { q.Brazier(70, copper) })
			p.edges(70, 341, func(q Pen, i int, k float64) {
				if i%2 == 0 {
					q.Oval(13+13*k, 8+7*k, .1, 5+5*k, coinGold)
				} else {
					q.Rz(k*360).Box(22+14*k, 18, 9+9*k, bronze)
				}
			})
		},
		Far: func(p Pen) {
			along(9, func(i int, x float64) {
				p.At(x, -100, -20).Box(110, 80, 340, bronze)
				p.At(x+105, -120, 130).Gear(80, 12, bronzeTrim)
			})
		}}

	// ---------- Mar de Tempestade ----------
	wet, foam := stoneOf("#4c5c70", "#5c7a74"), flat("#e4f4fa")
	sea := &Mat{Bump: .6, F: func(s *Surf) {
		n := fbm(s.W.X*.02, s.W.Z*.03, 7)
		k := smooth(.5, .68, n+.3*s.N.Z)
		s.Col, s.Gloss, s.H = hex("#123c5c").Lerp(hex("#3a8cac"), clamp(n*.9+.25*s.N.Z, 0, 1)).Lerp(hex("#dff4fa"), k*.55), .7, n*4
	}}
	wave := func(q Pen, s, lean float64) { // onda que quebra, com espuma na crista
		q.At(0, 0, -20).Ball(s*1.3, 44, s*.62, sea)
		for k := 0; k < 4; k++ { // cristas em ponta, cada uma mais baixa
			c := q.At(-lean*s*(.05+.34*float64(k)), 4-6*float64(k), s*(.2-.07*float64(k))).Ry(lean * (20 + 7*float64(k)))
			h := s * (.86 - .17*float64(k))
			c.Cone(s*(.36-.05*float64(k)), 2, h, sea)
			for i := 0; i < 6; i++ {
				t := float64(i) / 6
				c.At(lean*(3+s*.3*t*t), 6+10*t, h*(1-.62*t)).Ball(4+9*t*(1.2-t), 6, 4+6*t*(1.2-t), foam)
			}
		}
	}
	deck := Street{Earth: "#33505f", Earth2: "#456878", Kind: "plank", Stones: [3]string{"#8a6c50", "#745a44", "#9c7c5a"}, Gap: "#2c2420", Worn: "#5a5048", Cell: [2]float64{150, 19}, Half: 84, Gloss: .35}
	stageList["stormSea"] = &Stage{Sun: V{-.55, .55, .62}, SunCol: V{.92, 1.06, 1.32}, Sky: V{.4, .48, .66}, Fire: "#9ae0ff", Tint: "azul", Haze: "#2c4460", FarHaze: "#46607e", Fog: .3, Floor: deck,
		Near: func(p Pen) {
			for i := 0; i < 15; i++ { // mar bravo atrás do cais
				wave(p.At(96+192*float64(i), backY+30+20*float64(i%2), 0), 110+70*hash(i, 1, 233), 1-2*float64(i%2))
			}
			p.At(stageW/2, -300, -8).Box(stageW, 26, 12, timber)
			across(20, func(i int, x float64) { // estacas do cais
				p.At(x, -296, -20).Cone(9, 8, 70, timberL)
				p.At(x, -296, 36).Cone(10, 10, 5, rope)
				if i%5 != 2 {
					p.At(x, -296, 44).Tube(2.6, 2.6, rope, V{0, 0, 0}, V{48, 0, -16}, V{96, 0, -16}, V{stageW / 20, 0, 0})
				}
			})
			l := p.At(1440, -420, 0) // farol na pedra
			l.Crag(150, 84, wet)
			white, red := blocks("#d0d4d8", 26, 14, 1.4, .1), blocks("#a83c3c", 26, 14, 1.4, .1)
			for i := 0; i < 5; i++ {
				r := 52 - 5*float64(i)
				l.At(0, 0, 60+38*float64(i)).Cone(r, r-5, 38, []*Mat{white, red}[i%2])
			}
			l.At(0, 0, 250).Cone(40, 42, 8, iron)
			l.At(0, 0, 258).Cone(24, 24, 34, crystal("#ffe9a0", 1))
			for i := 0; i < 8; i++ {
				l.Rz(float64(i)*45).At(0, 26, 258).Box(4, 4, 34, iron)
			}
			l.At(0, 0, 292).Cone(34, 3, 26, red)
			l.At(0, 44, 100).Door(28, 46, 1, white, doorWood)
			l.At(0, 60, 276).Lit("light", 420, "#ffe9a0", 1.5)
			ship := func(q Pen, k float64) { // veleiro que afunda
				for i := 0; i < 12; i++ {
					t := float64(i)/11*2 - 1
					w := 50 * math.Sqrt(1.08-t*t)
					q.At(t*150*k, 0, 14*t*t).Ball(17*k, w*k*.8, 46*k, plankOld)
				}
				q.At(0, 0, 40*k).Box(270*k, 50*k, 8, plankL)
				for _, x := range []float64{-70, 40} {
					q.At(x*k, 0, 40*k).Cone(7*k, 4*k, 210*k, timber)
					q.At(x*k, 4, 80*k).Taper(110*k, 4, 84*k, 4, 90*k, cloth("#c8c4b4", "#8a3c3c"))
					q.At(x*k, 4, 174*k).Box(110*k, 6, 5, timber)
				}
				q.At(150*k, 0, 60*k).Ry(58).Cone(6*k, 3*k, 90*k, timber)
				q.At(-120*k, 26*k, 66*k).Lit("light", 120, "#ffc060", .8)
			}
			ship(p.At(500, -410, 10).Ry(-13), 1)
			ship(p.At(2330, -420, 0).Ry(16), 1.08)
			kraken := func(q Pen, h, bend float64) { // tentáculo que sai do mar
				q.Tube(27, 4, krakenSkin, V{0, 0, -20}, V{bend * .5, 0, h * .4}, V{bend, 10, h * .8}, V{bend * .3, 16, h}, V{-bend * .2, 20, h * .78})
				for i := 0; i < 9; i++ {
					t := float64(i) / 9
					q.At(bend*(.1+.85*t), 24-12*t, h*(.05+.78*t)).Ball(8-5*t, 5, 8-5*t, flat("#f0b6c8"))
				}
			}
			for i, x := range []float64{860, 1080, 1810, 2030, 2760} {
				kraken(p.At(x, -350, 0), 170+70*hash(i, 1, 234), 60*(1-2*float64(i%2)))
			}
			p.each([][2]float64{{170, -330}, {1230, -330}, {1660, -330}, {2620, -330}}, func(q Pen, i int) {
				q.Rz(float64(i)*60).Crag(56, 70+20*float64(i%2), wet)
				for k := 0; k < 7; k++ {
					q.At(float64(k)*18-54, 40, 0).Ball(12, 9, 9, foam)
				}
			})
			p.each([][2]float64{{330, -238}, {720, -236}, {1160, -238}, {1560, -236}, {1950, -238}, {2480, -236}}, func(q Pen, i int) {
				if i%2 == 0 {
					q.Barrel(19, 44)
					q.At(40, 4, 0).Crate(36)
				} else {
					q.Hoop(20, 6, rope)
					q.At(40, 0, 0).Barrel(17, 40)
				}
			})
			p.each([][2]float64{{90, -220}, {580, -220}, {1010, -220}, {1400, -220}, {1800, -220}, {2220, -220}, {2700, -220}}, func(q Pen, i int) { q.Torch(84) })
			p.edges(50, 351, func(q Pen, i int, k float64) {
				if i%2 == 1 {
					q.Rz(k*360).Crag(10+13*k, 8+12*k, wet)
				} else {
					q.Ball(12+10*k, 7+5*k, 4, foam)
				}
			})
		},
		Far: func(p Pen) {
			along(12, func(i int, x float64) {
				wave(p.At(x, -80, -10), 130+90*hash(i, 1, 235), 1-2*float64(i%2))
				if i%4 == 1 {
					p.At(x+70, -160, -20).Crag(70, 180, wet)
				}
			})
		}}

	// ---------- Raiz Congelada ----------
	const snow = "#eaf4fb"
	ice, deepIce := iceOf("#3f86b8", "#c0e8f8"), iceOf("#2c5c98", "#8cc4ec")
	raw := rootSkin("#6a5a68")
	bark2 := &Mat{Bump: raw.Bump, F: func(s *Surf) { // neve só onde a raiz olha para cima
		up := s.N.Z
		raw.F(s)
		if k := smooth(.42, .62, up+.22*(fbm(s.W.X*.03, s.W.Y*.03+s.W.Z*.02, 5)-.5)); k > 0 {
			s.Col, s.H = s.Col.Lerp(hex(snow), k), s.H+5*k
		}
	}}
	stageList["frozenRoot"] = &Stage{Sun: V{-.55, .52, .65}, SunCol: V{1, 1.14, 1.36}, Sky: V{.42, .52, .74}, Fire: "#8af0ff", Tint: "azul", Grass: [2]string{"#7aa8c8", "#e8f6fc"}, Haze: "#4a76a4", FarHaze: "#6c9cc8", Fog: .32,
		Floor: Street{Earth: "#9cbcd4", Earth2: "#dcecf6", Kind: "cobble", Stones: [3]string{"#8cb8d8", "#74a0c8", "#b0d4e8"}, Gap: "#4a78a0", Worn: "#d8ecf8", Cell: [2]float64{40, 26}, Half: 66, Gloss: .45},
		Near: func(p Pen) {
			p.cliffs(16, 243, 90, 210, .4, deepIce)
			t := p.At(1440, -430, 0) // o pé da árvore do mundo
			t.Taper(330, 150, 210, 120, 200, bark2)
			t.At(0, 0, 196).Taper(210, 120, 260, 130, 170, bark2)
			for i, c := range [][3]float64{{-150, -430, 40}, {-120, -270, 70}, {-60, -110, 90}, {60, 120, 90}, {120, 290, 70}, {150, 450, 40}} {
				t.Root(V{c[0], 40, 150 - 10*float64(i%2)}, V{c[1], c[2] + 40, -10}, 38, 26*(1-2*float64(i/3)), bark2)
			}
			t.At(0, 78, 70).Arch(96, 118, 12, 1.4, hollow) // coração de gelo dentro do tronco
			t.At(0, 84, 80).Gem(32, 92, crystal("#8af0ff", 1))
			t.At(0, 130, 120).Lit("light", 400, "#8af0ff", 1.4)
			for i := 0; i < 9; i++ {
				a := (float64(i) - 4) * .34
				t.At(math.Sin(a)*56, 86, 128+math.Cos(a)*66).Ry(a*50).Gem(6, 22, ice)
			}
			arch := func(q Pen, w, h, r float64) { // raiz que passa por cima da rua
				q.Tube(r, r*.6, bark2, V{-w, 0, -10}, V{-w * .7, 0, h * .7}, V{0, 0, h}, V{w * .7, 0, h * .66}, V{w, 10, -10})
				for i := 0; i < 11; i++ {
					u := float64(i)/5 - 1
					q.At(u*w*.72, 4, h*(1-.34*u*u)-r*.7).Rx(180).Cone(7, .5, 34+40*hash(i, int(w), 4), ice)
				}
			}
			arch(p.At(560, -380, 0), 220, 220, 30)
			arch(p.At(2320, -380, 0), 230, 236, 32)
			for i, x := range []float64{130, 880, 1980, 2740} {
				p.At(x, -360, 0).Rz(float64(i)*70).Crag(80, 190, ice)
				p.At(x+66, -330, 0).Gem(20, 110, ice)
			}
			bloom := func(q Pen, s float64, c string) { // flor congelada
				q.Rod(V{}, V{4, 0, s * 1.5}, s*.09, s*.07, bark2)
				q.At(4, 0, s*1.5).Blossom(s, crystal(c, .45), crystal("#ffffff", .9))
				q.At(0, 20, s).Lit("light", s*4, c, .5)
			}
			for i, c := range [][2]float64{{300, -250}, {440, -260}, {700, -250}, {1100, -250}, {1240, -240}, {1660, -244}, {1800, -250}, {2180, -256}, {2460, -250}, {2620, -254}} {
				bloom(p.At(c[0], c[1], 0), 22+6*hash(i, 1, 6), []string{"#8ad8ff", "#c0a8ff", "#a8ffe8"}[i%3])
			}
			p.each([][2]float64{{560, -270}, {2320, -270}}, func(q Pen, i int) { q.Pool(130, 34, liquid("#2f7cb0", "#c8f0ff", .2), stoneOf(snow, ""), "#8ae0ff") })
			for i, x := range []float64{40, 760, 1040, 1860, 2100, 2860} {
				p.At(x, -420, 0).SnowPine(140 + 40*hash(i, 2, 244))
			}
			p.each([][2]float64{{200, -224}, {980, -224}, {1360, -222}, {1540, -222}, {2060, -224}, {2540, -224}}, func(q Pen, i int) { q.Crystals(42, "#8fe0ff") })
			p.each([][2]float64{{380, -212}, {840, -212}, {1920, -212}, {2700, -212}}, func(q Pen, i int) { q.Torch(84) })
			p.snowdrifts(90, 361)
		},
		Far: func(p Pen) {
			along(9, func(i int, x float64) {
				d := 1 - 2*float64(i%2)
				p.At(x, -120, -20).Tube(38, 20, bark2, V{-110 * d, 0, 0}, V{-60 * d, 0, 170}, V{40 * d, 0, 250}, V{130 * d, 0, 180}, V{170 * d, 0, 0})
				p.At(x+60, -60, -20).Crag(90, 110+90*hash(i, 1, 245), ice)
			})
		}}

	// ---------- Palácio do Sol ----------
	sunWall, sunTrim := blocks("#f0dcb4", 42, 20, 1.3, .08), blocks("#fff0cc", 48, 18, 1.2, .06)
	red := cloth("#c03a34", "#ffd25a")
	disc := func(q Pen, r float64) { // disco do sol com raios
		for i := 0; i < 16; i++ {
			l := r * (.62 - .24*float64(i%2))
			q.Ry(float64(i)*22.5).At(0, 0, r*.9).Taper(r*.26, 6, 1, 3, l, gold)
		}
		q.Rx(-90).Cone(r, r*.95, 10, gold)
		q.At(0, 10, 0).Rx(-90).Cone(r*.8, r*.76, 4, glow("#ffd860", .95))
		q.At(0, 15, 0).Rx(-90).Cone(r*.42, r*.36, 4, glow("#fff4c0", 1.1))
	}
	stageList["sunPalace"] = &Stage{Sun: V{-.55, .5, .66}, SunCol: V{1.56, 1.36, 1.02}, Sky: V{.56, .56, .62}, Fire: "#ffb040", Haze: "#e0b888", FarHaze: "#f0d0a0", Fog: .2,
		Floor: Street{Earth: "#d8bc88", Earth2: "#e8d0a0", Weed: "#8aa84a", Kind: "tile", Stones: [3]string{"#fae8c4", "#e8c890", "#f0a860"}, Gap: "#b08c5c", Worn: "#e0c490", Cell: [2]float64{100, 74}, Half: 96, Gloss: .35},
		Near: func(p Pen) {
			across(8, func(i int, x float64) { // galeria de arcos
				if i == 3 || i == 4 {
					return
				}
				q := p.At(x, backY+30, 0)
				q.Bay(stageW/8.0, 190, 44, 210, 150, 1, sunWall, sunTrim)
				q.At(0, 6, 190).Crenels(stageW/8.0, 16, 24, sunTrim)
				q.At(0, 30, 174).Box(stageW/8.0, 14, 9, gold)
				c := p.At(x-stageW/16.0, backY+70, 0)
				c.Column(20, 200, fluted("#fff0d0"), gold, false)
				c.At(0, 0, 200).Ball(17, 17, 17, gold)
			})
			c := p.At(stageW/2, -420, 0) // corpo central com a cúpula
			c.Box(560, 120, 150, sunWall)
			c.At(0, 0, 150).Box(590, 140, 14, gold)
			for i := -3; i <= 3; i++ {
				if i != 0 {
					c.At(float64(i)*82, 72, 0).Column(15, 150, fluted("#fff4dc"), sunTrim, false)
					c.At(float64(i)*82, 61, 50).Window(34, 66, 1, gold, crystal("#ffd890", .4))
				}
			}
			c.At(0, 56, 0).GrandDoor(76, 112, sunWall, gold, doorWood)
			c.At(0, 0, 164).Cone(104, 100, 34, sunTrim)
			c.At(0, 0, 196).Ball(104, 88, 86, steel("#e8a838", .9), Plane{V{0, 0, -1}, 0})
			disc(c.At(0, 84, 236), 56)
			c.At(0, 170, 230).Lit("light", 460, "#ffd870", 1.2)
			c.At(0, 110, 0).Steps(230, 4, sunTrim)
			for _, s := range []float64{-1, 1} { // torres
				q := c.At(s*330, 10, 0)
				q.Cone(54, 48, 210, sunWall)
				q.At(0, 0, 210).Cone(58, 58, 12, gold)
				q.At(0, 0, 222).Ball(50, 50, 58, steel("#e8a838", .9), Plane{V{0, 0, -1}, 0})
				q.At(0, 0, 276).Cone(5, .6, 34, gold)
				q.At(0, 52, 130).Window(24, 48, 1, gold, crystal("#ffd890", .5))
				q.At(0, 58, 24).Pennant(40, 104, "#c03a34", "#ffd25a", gold)
			}
			fountain := func(q Pen) {
				q.Pool(84, 32, liquid("#3aa0c8", "#d8f8ff", .15), sunTrim, "")
				q.Cone(16, 11, 62, sunTrim)
				q.At(0, 0, 60).Cone(10, 40, 12, gold)
				q.At(0, 0, 72).Cone(8, 6, 22, sunTrim)
				disc(q.At(0, 0, 112), 17)
				for _, s := range []float64{-1, 1} {
					q.Tube(3.4, 2.4, falling("#7ad0e8", "#f0ffff", .3), V{s * 34, 14, 70}, V{s * 52, 18, 56}, V{s * 58, 20, 4})
				}
			}
			fountain(p.At(560, -300, 0))
			fountain(p.At(2320, -300, 0))
			for _, x := range []float64{1040, 1840} { // guardas de ouro na escadaria
				p.At(x, -290, 0).Box(104, 70, 30, sunTrim)
				p.At(x, -290, 30).Guardian(158, steel("#e8b048", .9), copper, true)
			}
			for i, x := range []float64{200, 860, 2020, 2680} { // laranjeiras em vasos
				q := p.At(x, -300, 0)
				q.Cone(20, 30, 32, sunTrim)
				q.At(0, 0, 32).Cone(6, 5, 46, timberL)
				for k := 0; k < 9; k++ {
					a := float64(k) * 2.4
					q.At(math.Cos(a)*22, math.Sin(a)*16, 100+18*hash(k, i, 3)).Clump(20, 8, bushLeaf, oakCore)
					q.At(math.Cos(a)*30, 22+6*math.Sin(a), 92+34*hash(k, i, 4)).Ball(5, 5, 5, flat("#ff9a2c"))
				}
			}
			p.each([][2]float64{{380, -236}, {740, -236}, {1240, -232}, {1640, -232}, {2140, -236}, {2500, -236}}, func(q Pen, i int) { q.Brazier(72, gold) })
			for _, x := range []float64{40, 960, 1920} {
				p.At(x, -232, 0).Rod(V{0, 0, 0}, V{0, 0, 150}, 4, 3.4, gold)
				p.At(x+24, -232, 74).Box(44, 2, 68, red)
			}
			p.each([][2]float64{{300, -214}, {660, -214}, {1130, -214}, {1750, -214}, {2230, -214}, {2590, -214}}, func(q Pen, i int) {
				for k := 0; k < 5; k++ {
					q.At(float64(k)*13-26, 6*hash(k, i, 2), 0).Flower([]string{"#ffd23c", "#ff7a3a", "#fff0d0"}[(k+i)%3])
				}
			})
			p.weeds(50, 371)
		},
		Far: func(p Pen) {
			along(11, func(i int, x float64) {
				h := 90 + 120*hash(i, 1, 255)
				q := p.At(x, -120, -20)
				q.Cone(48, 44, h, sunWall)
				q.At(0, 0, h).Ball(46, 46, 48, steel("#e8a838", .7), Plane{V{0, 0, -1}, 0})
				q.At(0, 0, h+46).Cone(5, .6, 30, gold)
				p.At(x+80, -100, -20).Box(110, 60, h*.6, sunWall)
			})
		}}
}
