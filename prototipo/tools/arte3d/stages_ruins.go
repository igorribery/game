package main

import "math"

// Cenários de grandes obras: Labirinto, Arena, Torre da Tempestade, Tesouro Afundado, Santuário Profanado e Trono Partido.

func init() {
	// ---------- Labirinto ----------
	maze, mazeTrim := cover(blocks("#a8a08c", 38, 20, 1.7, .15), "#6f8a44", 8), blocks("#c4baa0", 42, 16, 1.4, .1)
	hedge := func(q Pen, w, h float64) { // cerca viva aparada
		q.Box(w, 44, h, oakCore)
		n := int(w * h / 90)
		id := q.S.ID
		for i := 0; i < n; i++ {
			q.At((hash(i, 1, 5)-.5)*w, 22, h*hash(i, 2, 5)).Rx(-80).Rz(hash(i, 3, 5)*90).Ball(7, 5, 2, bushLeaf)
			q.S.Prims[len(q.S.Prims)-1].ID = id
		}
		for i := 0; i < n/3; i++ {
			q.At((hash(i, 4, 5)-.5)*w, 40*(hash(i, 5, 5)-.5), h).Rz(hash(i, 6, 5)*90).Ball(7, 6, 3, bushLeaf)
			q.S.Prims[len(q.S.Prims)-1].ID = id
		}
	}
	bull := func(q Pen, h float64, m *Mat) { // estátua de minotauro com machado
		q.Guardian(h, m, mazeTrim, false)
		k := h * .8
		q.At(0, h*.1, h*.2+k*.88).Ball(k*.07, k*.1, k*.06, m)
		for _, x := range []float64{-1, 1} {
			q.At(x*k*.06, 0, h*.2+k*.95).Horn(x, k*.24, k*.035)
		}
	}
	stageList["minotaurs"] = &Stage{Sun: V{-.6, .5, .62}, SunCol: V{1.4, 1.26, .94}, Sky: V{.42, .52, .62}, Fire: "#ffb050", Haze: "#7c9488", FarHaze: "#94b0a4", Fog: .26,
		Floor: Street{Earth: "#8a8458", Earth2: "#a8a06c", Weed: "#6c8a3c", Kind: "tile", Stones: [3]string{"#b4aa90", "#9c947e", "#c8bc98"}, Gap: "#68664a", Worn: "#8f9058", Cell: [2]float64{86, 64}, Half: 68},
		Near: func(p Pen) {
			across(12, func(i int, x float64) {
				h := 170 + 50*float64(i%3)
				switch i % 4 {
				case 1: // passagem para outro corredor
					p.At(x, backY+30, 0).Bay(242, h+40, 44, 116, 168, 1, maze, mazeTrim)
				case 3:
					hedge(p.At(x, backY+34, 0), 240, h-20)
				default:
					p.At(x, backY+30, 0).Box(242, 44, h, maze)
					p.At(x, backY+30, h).Box(246, 54, 12, mazeTrim)
					p.meander(x, backY+53, h-34, 230, hex("#b0683a"))
				}
				q := p.At(x-120, backY+44, 0)
				q.Box(46, 60, h+34, mazeTrim)
				q.At(0, 0, h+34).Ball(19, 19, 22, mazeTrim)
			})
			bull(p.At(500, -330, 0), 226, mazeTrim)
			bull(p.At(1930, -330, 0), 236, copper)
			f := p.At(1220, -330, 0)
			f.Fountain()
			f.At(0, 0, 90).Ball(10, 10, 13, gold)
			for _, x := range []float64{180, 830, 1610, 2300, 2680} {
				p.At(x, -340, 0).Column(19, 214, fluted("#cfc6ac"), mazeTrim, x > 2600 || x == 830)
			}
			for _, x := range []float64{330, 1480, 2480} {
				hedge(p.At(x, -290, 0), 130, 62)
			}
			b := p.At(2130, -300, 0) // labris gigante cravado
			b.Ry(9).Cone(5, 5, 170, timberL)
			for _, s := range []float64{-1, 1} {
				b.Ry(9).At(0, 0, 128).Poly(6, bright, [2]float64{s * 4, -10}, [2]float64{s * 52, -34 * s}, [2]float64{s * 62, 0}, [2]float64{s * 52, 34 * s}, [2]float64{s * 4, 10})
			}
			p.each([][2]float64{{680, -250}, {1010, -254}, {1760, -250}, {2380, -254}, {2790, -250}, {90, -250}}, func(q Pen, i int) { q.Urn(72, []*Mat{flat("#b0683a"), mazeTrim}[i%2], []*Mat{hollow, gold}[i%2]) })
			p.each([][2]float64{{600, -214}, {1100, -220}, {1350, -220}, {1840, -214}, {2230, -214}, {2590, -214}, {260, -214}}, func(q Pen, i int) { q.Brazier(58, gold) })
			p.each([][2]float64{{760, -226}, {1660, -226}}, func(q Pen, i int) { q.Rubble(28, maze) })
			p.weeds(110, 251)
		},
		Far: func(p Pen) {
			along(18, func(i int, x float64) {
				h := 110 + 90*hash(i, 1, 126)
				p.At(x, -60-90*float64(i%2), 0).Box(216, 50, h, maze)
				p.At(x, -60-90*float64(i%2), h).Box(220, 58, 12, mazeTrim)
				if i%5 == 2 {
					q := p.At(x, -190, 0) // templo no centro
					q.Box(330, 120, 190, maze)
					for k := -3; k <= 3; k++ {
						q.At(float64(k)*48, 70, 100).Column(11, 120, mazeTrim, mazeTrim, false)
					}
					q.At(0, 40, 220).Box(360, 130, 14, mazeTrim)
					q.At(0, 100, 234).Poly(20, mazeTrim, [2]float64{-180, 0}, [2]float64{180, 0}, [2]float64{0, 66})
				}
			})
		}}

	// ---------- Arena ----------
	sand, sandTrim := blocks("#c49c6c", 40, 22, 1.6, .13), blocks("#dcb884", 44, 16, 1.3, .1)
	stageList["arena"] = &Stage{Sun: V{-.6, .5, .66}, SunCol: V{1.62, 1.36, .96}, Sky: V{.48, .5, .62}, Fire: "#ffa040", Haze: "#c08c60", FarHaze: "#cca078", Fog: .22,
		Floor: Street{Earth: "#c09662", Earth2: "#dcb47a", Kind: "bare", Stones: [3]string{"#c0a078", "#a89070", "#d4b27c"}, Gap: "#6c5034", Worn: "#b08a58", Cell: [2]float64{60, 26}, Half: 60},
		Near: func(p Pen) {
			across(12, func(i int, x float64) { // muro da arena com arquibancada e arcos por cima
				p.At(x, backY+60, 0).Box(241, 40, 108, sand)
				p.At(x, backY+62, 108).Box(243, 52, 10, sandTrim)
				for k := 0; k < 4; k++ {
					p.At(x, backY+20-34*float64(k), 0).Box(241, 40, 122+22*float64(k), sandTrim)
				}
				p.At(x, backY-130, 0).Bay(241, 330, 40, 112, 292, 1, sand, sandTrim)
				p.At(x, backY-126, 326).Box(244, 52, 12, sandTrim)
				p.At(x+120, backY-100, 0).Column(15, 326, fluted("#dcb884"), sandTrim, false)
				if i%2 == 0 {
					p.At(x+120, backY+86, 14).Pennant(48, 92, []string{"#a82a2a", "#c8902a", "#2c5a94"}[i/2%3], "#f0d890", gold)
				}
				// plateia
				for k := 0; k < 26; k++ {
					row := k % 4
					q := p.At(x+(hash(k, i, 1)-.5)*232, backY+22-34*float64(row), 122+22*float64(row))
					c := []string{"#a83a30", "#3a6a9c", "#c8a040", "#6a8a48", "#8a5a9a", "#d8c8a8"}[int(hash(k, i, 2)*6)]
					q.Cone(7, 5, 17, flat(c))
					q.At(0, 1, 21).Ball(5, 5, 5.6, flat([]string{"#d8a880", "#a87850", "#7fa05a"}[k%3]))
				}
			})
			gate := func(q Pen) { // portão das feras
				q.At(0, 0, 0).Box(230, 60, 190, sand)
				q.At(0, 0, 190).Box(250, 72, 14, sandTrim)
				q.At(0, 26, 204).Crenels(240, 14, 22, sandTrim)
				q.At(0, 32, 0).ArchTrim(120, 138, 14, 20, 1, sandTrim)
				q.At(0, 29, 0).Arch(120, 138, 4, 1, hollow)
				for k := -4; k <= 4; k++ {
					x := float64(k) * 13
					q.At(x, 36, 8).Box(5, 5, arcCurve(x, 120, 138, 1)-10, spike)
				}
				for _, z := range []float64{34, 70, 104} {
					q.At(0, 37, z).Box(112, 4, 5, spike)
				}
				q.At(0, 40, 146).WarSkull(52, true)
				for _, x := range []float64{-1, 1} {
					q.At(x*94, 36, 60).Sconce()
				}
			}
			gate(p.At(480, -400, 0))
			gate(p.At(1920, -400, 0))
			royal := p.At(1200, -400, 0) // tribuna
			royal.Box(300, 70, 130, sand)
			royal.At(0, 0, 130).Box(320, 84, 12, sandTrim)
			for _, x := range []float64{-134, -46, 46, 134} {
				royal.At(x, 26, 142).Column(9, 92, fluted("#e4c894"), gold, false)
			}
			royal.At(0, 0, 234).Rx(-7).Box(330, 96, 8, cloth("#a82a2a", "#f0c860"))
			royal.At(0, -10, 142).Box(60, 40, 26, gold)
			royal.At(0, -26, 142).Box(60, 9, 72, cloth("#7a2030", "#f0c860"))
			royal.At(0, 38, 20).Pennant(96, 104, "#a82a2a", "#f0c860", gold)
			for i, x := range []float64{180, 830, 1560, 2300, 2660} {
				p.At(x, -330, 0).Guardian(196, sandTrim, []*Mat{copper, gold}[i%2], false)
			}
			rack := func(q Pen) { q.SwordRack(110, 8); q.At(76, 0, 0).Barrel(15, 36) }
			rack(p.At(680, -262, 0))
			rack(p.At(2470, -262, 0))
			p.each([][2]float64{{1010, -256}, {1400, -256}, {2130, -256}}, func(q Pen, i int) { q.Target(26); q.At(58, 6, 0).Dummy() })
			spikes := func(q Pen) { // estrepe
				for _, a := range []float64{-34, 0, 34} {
					q.At(a, 0, 14).Rx(-32).Rz(a).Cone(5, .6, 66, timberL)
				}
				q.Rod(V{-52, 0, 14}, V{52, 0, 14}, 6, 6, log)
			}
			p.each([][2]float64{{330, -232}, {1720, -232}, {2800, -232}}, func(q Pen, i int) { spikes(q) })
			p.each([][2]float64{{590, -214}, {960, -214}, {1470, -214}, {1810, -214}, {2040, -214}, {2580, -214}, {70, -214}}, func(q Pen, i int) { q.Brazier(64, copper) })
			p.edges(44, 261, func(q Pen, i int, k float64) {
				if i%3 == 0 {
					q.Bones(16 + 12*k)
				} else {
					q.Rz(k*360).Crag(7+9*k, 5+7*k, sand)
				}
			})
		},
		Far: func(p Pen) {
			along(16, func(i int, x float64) {
				p.At(x, -80, -40).Bay(240, 330, 40, 120, 220, 1, sand, sandTrim)
				p.At(x, -80, 290).Bay(240, 170, 40, 90, 130, 1, sand, sandTrim)
				p.At(x, -76, 460).Box(244, 54, 12, sandTrim)
				p.At(x, -120, 470).Flag(70, []string{"#a82a2a", "#c8902a", "#2c5a94"}[i%3])
			})
		}}

	// ---------- Torre da Tempestade ----------
	storm, stormTrim := blocks("#707c94", 38, 20, 1.7, .17), blocks("#8c98ac", 42, 17, 1.6, .13)
	coil := func(q Pen, h float64) { // para-raios com anéis e esfera acesa
		q.Box(70, 70, 16, stormTrim)
		q.At(0, 0, 16).Taper(50, 50, 34, 34, h*.36, storm)
		q.At(0, 0, 16+h*.36).Cone(9, 6, h*.5, copper)
		for i := 0; i < 4; i++ {
			q.At(0, 0, 16+h*(.42+.1*float64(i))).Cone(24-4*float64(i), 24-4*float64(i), 7, copper)
		}
		q.At(0, 0, 16+h*.94).Ball(17, 17, 17, crystal("#7ac8ff", 1.2))
		for i := 0; i < 3; i++ {
			q.Rz(float64(i)*60).At(0, 0, 16+h*.94).Hoop(25, 2, gold)
		}
		q.At(0, 36, 16+h*.94).Lit("light", 230, "#7ac0ff", 1.2)
	}
	stageList["stormTower"] = &Stage{Sun: V{-.55, .52, .62}, SunCol: V{.98, 1.06, 1.34}, Sky: V{.4, .46, .66}, Fire: "#8ac4ff", Tint: "azul", Haze: "#3c4a74", FarHaze: "#50608c", Fog: .3,
		Floor: Street{Earth: "#5c6478", Earth2: "#767e90", Kind: "tile", Stones: [3]string{"#8c98ac", "#78849a", "#a09a88"}, Gap: "#3c4660", Worn: "#667086", Cell: [2]float64{91, 67}, Half: 96, Gloss: .3},
		Near: func(p Pen) {
			across(12, func(i int, x float64) { // parapeito do alto da torre
				p.At(x, backY+30, 0).Box(241, 40, 74, storm)
				p.At(x, backY+34, 74).Box(243, 50, 9, stormTrim)
				p.At(x, backY+44, 83).Crenels(240, 18, 30, storm)
				if i%3 == 1 {
					p.At(x, backY+54, 40).Rx(-90).Cone(13, 12, 5, iron)
				}
			})
			spire := func(q Pen, r, h float64) {
				q.Turret(r, h, storm)
				q.At(0, 0, h+14).Spire(r*1.4, r*2.5, deepBlue, 8)
				q.At(0, 0, h+10+r*2.4).Cone(3, 1, 42, copper)
				q.At(0, 0, h+52+r*2.4).Ball(5, 5, 5, crystal("#7ac8ff", 1.4))
				q.At(0, r-3, h*.62).Window(18, 38, 1.5, stormTrim, glass("#a8dcff", "#5a90ff", 7, 1))
				q.At(-r*.5, r*.86-3, h*.3).Rz(30).Window(14, 28, 1.5, stormTrim, glass("#a8dcff", "#5a90ff", 7, 1))
				q.At(0, r*2, h*.7).Lit("light", 150, "#7ab0ff", .7)
			}
			spire(p.At(260, -400, 0), 58, 176)
			spire(p.At(1130, -400, 0), 50, 150)
			spire(p.At(1880, -400, 0), 62, 184)
			spire(p.At(2640, -400, 0), 50, 156)
			coil(p.At(600, -330, 0), 210)
			coil(p.At(1500, -330, 0), 236)
			coil(p.At(2270, -330, 0), 210)
			o := p.At(860, -320, 0) // astrolábio
			o.Box(110, 80, 14, stormTrim)
			o.At(0, 0, 14).Cone(18, 10, 40, storm)
			for i, r := range []float64{54, 44, 34} {
				o.At(0, 0, 112).Rz(float64(i)*50-30).Ry(float64(i)*34).Hoop(r, 3.4, gold)
			}
			o.At(0, 0, 112).Ball(15, 15, 15, crystal("#ffd45a", 1))
			o.At(0, 40, 112).Lit("light", 150, "#ffd45a", .7)
			c := p.At(2070, -310, 0) // mesa de mapas e livros
			c.Box(150, 60, 50, plank)
			c.At(0, 0, 50).Box(166, 72, 6, timber)
			c.At(-30, 6, 56).Rz(8).Box(60, 40, 2, flat("#e4d4a8"))
			c.At(40, 2, 56).Candles(4)
			for i := 0; i < 5; i++ {
				c.At(66, 0, 56+float64(i)*7).Rz(float64(i*13-20)).Box(30, 22, 7, flat([]string{"#7a2a30", "#2c5a94", "#3a6a44", "#8a6a2c", "#5a3a7a"}[i]))
			}
			for i, x := range []float64{420, 1300, 1690, 2450} {
				p.At(x, -360, 0).Guardian(190, stormTrim, copper, i%2 == 0)
			}
			for _, x := range []float64{740, 1010, 1390, 2140, 2790, 60} {
				p.At(x, -300, 0).Cone(5, 4, 170, iron)
				p.At(x, -298, 60).Pennant(40, 100, "#2c4a8c", "#c8d8f0", gold)
			}
			p.each([][2]float64{{500, -240}, {980, -240}, {1620, -240}, {2370, -240}}, func(q Pen, i int) { q.Crystals(38, "#7ac8ff") })
			p.each([][2]float64{{340, -214}, {1210, -214}, {1780, -214}, {2540, -214}}, func(q Pen, i int) { q.Brazier(62, iron) })
			p.edges(40, 271, func(q Pen, i int, k float64) {
				if i%3 == 0 {
					q.Oval(24+20*k, 8+5*k, 1, .8, liquid("#3c5478", "#a8c8f0", .1))
				} else {
					q.Rz(k*360).Box(18, 12, 6+4*k, storm)
				}
			})
		},
		Far: func(p Pen) {
			along(9, func(i int, x float64) {
				h := 200 + 180*hash(i, 1, 136)
				q := p.At(x+90*(hash(i, 2, 136)-.5), -80, 0)
				q.Turret(44, h, storm)
				q.At(0, 0, h+14).Spire(60, 110, deepBlue, 8)
				q.At(0, 0, h+120).Cone(3, 1, 40, copper)
				for k := 0; k < 3; k++ {
					q.At(0, 42, h*(.3+.2*float64(k))).Window(14, 28, 1.5, stormTrim, glass("#a8dcff", "#5a90ff", 7, 1))
				}
				p.At(x+210, -100, 60).Bay(330, 130, 30, 150, 96, 1, storm, stormTrim) // passarela
			})
		}}

	// ---------- Tesouro Afundado ----------
	drowned, drownedTrim := cover(blocks("#6a9490", 38, 20, 1.7, .17), "#5a8a4c", 10), cover(blocks("#84aca4", 42, 17, 1.6, .13), "#5a8a4c", 8)
	reef := stoneOf("#4c7884", "#4f9a7c")
	coral := func(q Pen, s float64, c string) { // coral ramificado
		m := skin(c, .5)
		var grow func(a V, d V, l, r float64, n int)
		grow = func(a, d V, l, r float64, n int) {
			b := a.Add(d.Norm().Mul(l))
			q.Rod(a, b, r, r*.8, m)
			q.At(b.X, b.Y, b.Z).Ball(r*.95, r*.95, r*.95, m)
			if n == 0 {
				return
			}
			for i := -1; i <= 1; i += 2 {
				k := q.S.Grp1()
				grow(b, d.Norm().Add(V{float64(i) * (.4 + .4*hash(k, 1, 1)), (hash(k, 2, 1) - .5) * .4, .2}), l*.8, r*.78, n-1)
			}
		}
		grow(V{}, V{0, 0, 1}, s*.36, s*.09, 3)
	}
	weed := func(q Pen, h float64) { // alga comprida
		for i := 0; i < 5; i++ {
			x := (hash(i, 1, 6) - .5) * 40
			b := 14 * (hash(i, 2, 6) - .5)
			l := h * (.6 + .5*hash(i, 3, 6))
			q.At(x, 8*(hash(i, 4, 6)-.5), 0).Tube(4, 1, leaves("#2a6a4a", "#7ac85a", .6), V{0, 0, 0}, V{12 + b, 0, l * .33}, V{-10 + b, 0, l * .66}, V{8 + b, 0, l})
		}
	}
	stageList["sunkenHoard"] = &Stage{Sun: V{-.4, .5, .76}, SunCol: V{.78, 1.26, 1.26}, Sky: V{.3, .54, .6}, Fire: "#6affe0", Tint: "verde", Grass: [2]string{"#1f6a58", "#6ac88a"}, Haze: "#1f6478", FarHaze: "#2f8494", Fog: .4,
		Floor: Street{Earth: "#a89c78", Earth2: "#ccc094", Weed: "#4f8a6a", Kind: "cobble", Stones: [3]string{"#90a898", "#7c9490", "#b4b08c"}, Gap: "#4c6a68", Worn: "#b8b088", Cell: [2]float64{34, 22}, Half: 62},
		Near: func(p Pen) {
			p.cliffs(16, 143, 70, 190, .4, reef)
			ship := p.At(560, -350, 0).Rx(-6).Ry(-9) // casco naufragado
			for i := 0; i < 15; i++ {                // cavernas
				t := float64(i)/14*2 - 1
				w, h := 62*math.Sqrt(1.06-t*t), 92+34*t*t
				x := t * 210
				ship.Tube(5, 4, timber, V{x, -w, h}, V{x, -w * .9, h * .4}, V{x, 0, 0}, V{x, w * .9, h * .4}, V{x, w, h})
			}
			for k := 0; k < 6; k++ { // tábuas que sobraram
				for i := 0; i < 14; i++ {
					if hash(i, k, 7) < .22 {
						continue
					}
					at := func(i int) V {
						t := float64(i)/14*2 - 1
						w, h := 64*math.Sqrt(1.06-t*t), 92+34*t*t
						a := .22 + .15*float64(k)
						return V{t * 210, w * math.Sin(a*math.Pi/2) * 1.02, h * math.Pow(a, 1.5)}
					}
					a, b := at(i), at(i+1)
					ship.Rod(a, b, 9, 9, plankOld)
				}
			}
			ship.At(-20, 0, 10).Rod(V{0, 0, 0}, V{-30, 0, 270}, 8, 5, timberL)
			ship.At(-46, 0, 190).Rod(V{-90, 0, 0}, V{90, 0, 14}, 4, 4, timberL)
			ship.At(-40, 2, 100).Rx(0).Box(120, 2, 88, cloth("#8a9a88", "#6a7a6a"))
			p.At(1160, -360, 0).Bay(250, 240, 44, 126, 176, 1, drowned, drownedTrim)
			p.At(1160, -330, 0).OpenChest(66)
			for i, x := range []float64{900, 1420, 1660, 2280, 2560, 80} {
				p.At(x, -350, 0).Ry(5*float64(i%3-1)).Column(21, 230, fluted("#8cb4aa"), drownedTrim, i%2 == 1)
			}
			p.At(1540, -330, 0).Hoard(130)
			p.At(2400, -330, 0).Hoard(150)
			p.At(2420, -330, 40).Guardian(170, drownedTrim, gold, true)
			a := p.At(1960, -320, 0).Ry(-18) // âncora
			a.Box(12, 12, 170, iron)
			a.At(0, 0, 176).Hoop(16, 5, iron)
			a.At(0, 0, 146).Box(90, 12, 11, timber)
			a.Tube(10, 5, iron, V{-70, 0, 60}, V{-50, 0, 16}, V{0, 0, -2}, V{50, 0, 16}, V{70, 0, 60})
			for _, c := range [][3]float64{{300, -290, 0}, {780, -260, 1}, {1040, -270, 2}, {1300, -262, 3}, {1780, -280, 0}, {2120, -262, 1}, {2700, -290, 2}, {2200, -330, 3}} {
				coral(p.At(c[0], c[1], 0), 96, []string{"#ff7a8a", "#ffb04a", "#c87aff", "#ff5a6a"}[int(c[2])])
			}
			across(20, func(i int, x float64) {
				weed(p.At(x+60*(hash(i, 1, 144)-.5), -240-180*hash(i, 2, 144), 0), 90+90*hash(i, 3, 144))
			})
			shell := func(q Pen) { // ostra com pérola
				m := fluted("#e8c8d0")
				q.At(0, 0, 9).Ball(32, 24, 10, m)
				q.At(0, -16, 24).Rx(24).Ball(32, 8, 26, m)
				q.At(0, 6, 22).Ball(9, 9, 9, crystal("#f4f0ff", .6))
				q.At(0, 24, 26).Lit("light", 90, "#c8f0ff", .8)
			}
			p.each([][2]float64{{420, -232}, {1240, -232}, {1860, -232}, {2620, -232}}, func(q Pen, i int) { shell(q) })
			p.each([][2]float64{{220, -236}, {1400, -236}, {2040, -240}, {2800, -236}}, func(q Pen, i int) { q.Rz(float64(i*20) - 30).OpenChest(46) })
			p.each([][2]float64{{640, -214}, {960, -214}, {1700, -214}, {2320, -214}}, func(q Pen, i int) {
				q.Mushrooms(34, "#5cffd8")
			})
			p.edges(80, 281, func(q Pen, i int, k float64) {
				switch i % 4 {
				case 0:
					q.Oval(12+12*k, 7+7*k, .1, 5+5*k, coinGold)
				case 1:
					q.Rz(k*360).Crag(9+12*k, 7+10*k, reef)
				default:
					q.Tuft(14 + 10*k)
				}
			})
		},
		Far: func(p Pen) {
			along(20, func(i int, x float64) {
				if i%3 == 0 {
					p.At(x, -120, -20).Crag(120, 120+160*hash(i, 1, 146), reef)
				} else {
					p.At(x, -60, 0).Column(26, 250+90*hash(i, 2, 146), fluted("#8cb4aa"), drownedTrim, hash(i, 3, 146) > .5)
				}
				p.At(x+80, 0, 0).Clump(40, 40, leaves("#2a6a4a", "#7ac85a", .6), flat("#1a4a3a"))
			})
		}}

	// ---------- Santuário Profanado ----------
	holy, holyTrim := cover(blocks("#b4a4ac", 38, 21, 1.6, .15), "#6a2a4c", 9), blocks("#cdbcbe", 42, 17, 1.4, .1)
	flesh := rootSkin("#8a2a50")
	blood := liquid("#7a1040", "#ff5a9a", .5)
	stageList["shrine"] = &Stage{Sun: V{-.6, .5, .58}, SunCol: V{1.36, .98, 1.02}, Sky: V{.5, .4, .58}, Fire: "#ff6aa8", Tint: "rosa", Grass: [2]string{"#5a2a4c", "#b8688a"}, Haze: "#7a3c5c", FarHaze: "#9a4c70", Fog: .3,
		Floor: Street{Earth: "#6c5058", Earth2: "#8a6870", Weed: "#8a3a5c", Kind: "tile", Stones: [3]string{"#b0a0a8", "#988a94", "#c4b0ac"}, Gap: "#5a3044", Worn: "#7c5a66", Cell: [2]float64{94, 70}, Half: 70},
		Near: func(p Pen) {
			across(9, func(i int, x float64) { // colunata em ruína
				switch i % 3 {
				case 0:
					p.At(x, backY+30, 0).Bay(300, 250+20*hash(i, 1, 154), 44, 160, 200, 1, holy, holyTrim)
				case 1:
					p.At(x, backY+30, 0).Box(300, 44, 80+50*hash(i, 2, 154), holy)
					p.At(x+40, backY+90, 0).Rubble(50, holy)
				default:
					for _, dx := range []float64{-100, 0, 100} {
						p.At(x+dx, backY+30, 0).Column(20, 216, fluted("#c8b8bc"), holyTrim, dx == 100)
					}
					p.At(x-50, backY+30, 216).Box(180, 44, 24, holyTrim)
				}
			})
			altar := p.At(1440, -340, 0) // altar com o coração do mal
			altar.At(0, 52, 0).Steps(250, 4, holyTrim)
			altar.Box(280, 104, 20, holyTrim)
			altar.At(0, 0, 20).Taper(130, 60, 110, 50, 46, holy)
			altar.At(0, 0, 66).Box(140, 66, 9, holyTrim)
			altar.At(0, 0, 80).Gem(34, 150, crystal("#ff3a80", .9))
			altar.At(-30, 4, 76).Ry(-20).Gem(16, 80, crystal("#ff3a80", .8))
			altar.At(30, 4, 76).Ry(20).Gem(16, 80, crystal("#ff3a80", .8))
			altar.At(0, 70, 130).Lit("light", 340, "#ff4a90", 1.3)
			for _, x := range []float64{-112, 112} {
				altar.At(x, 34, 20).Candles(6)
			}
			tendril := func(q Pen, h, bend float64) { // tentáculo que rompe o chão
				q.Tube(21, 2, flesh, V{0, 0, -10}, V{bend * .3, 10, h * .4}, V{bend, 0, h * .78}, V{bend * .5, 10, h}, V{bend * -.1, 16, h * .86})
				for i := 0; i < 6; i++ {
					t := float64(i) / 7
					q.At(bend*(.2+.7*t), 22-10*t, h*(.14+.66*t)).Ball(5-3*t, 4, 5-3*t, crystal("#ff8ab8", .9))
				}
				q.Rubble(34, holy)
			}
			for i, x := range []float64{250, 700, 1130, 1750, 2170, 2600} {
				tendril(p.At(x, -330+30*float64(i%2), 0), 150+60*hash(i, 1, 155), 60*(1-2*float64(i%2)))
			}
			for _, x := range []float64{460, 1960} {
				p.At(x, -330, 0).Obelisk(230, "#6a4a5c", "#ff5a9a")
			}
			s := p.At(930, -340, 0) // anjo sem cabeça
			s.Box(90, 74, 34, holyTrim)
			s.At(0, 0, 34).Taper(62, 44, 40, 28, 96, holy)
			s.At(0, 0, 128).Taper(40, 28, 56, 34, 50, holy)
			s.At(0, 0, 178).Cone(9, 8, 9, flesh)
			for _, w := range []float64{-1, 1} {
				for k := 0; k < 6-2*int((w+1)/2); k++ {
					s.At(w*16, -14, 150).Ry(w*(24+float64(k)*19)).At(0, -float64(k), 44).Ball(9, 4, 54-5*float64(k), holyTrim)
				}
			}
			p.At(2390, -330, 0).Portal(76, holyTrim, "#ff2a70", "#ffb0d0")
			p.each([][2]float64{{590, -262}, {1250, -256}, {1640, -256}, {2780, -262}}, func(q Pen, i int) { q.Pool(66, 23, blood, stoneOf("#8a7078", ""), "#ff4a90") })
			p.each([][2]float64{{350, -240}, {830, -236}, {1860, -240}, {2270, -236}}, func(q Pen, i int) { q.Crystals(40, "#ff5a9a") })
			p.each([][2]float64{{130, -214}, {520, -214}, {1040, -214}, {1560, -220}, {1320, -220}, {2060, -214}, {2510, -214}}, func(q Pen, i int) { q.Brazier(60, spike) })
			p.weeds(90, 291)
		},
		Far: func(p Pen) {
			along(18, func(i int, x float64) {
				if i%4 == 1 {
					p.At(x, -100, 0).Bay(240, 300, 40, 130, 220, 1, holy, holyTrim)
				} else {
					p.At(x, -60, 0).Column(24, 220+100*hash(i, 1, 156), fluted("#c8b8bc"), holyTrim, hash(i, 2, 156) > .45)
				}
				if i%5 == 0 {
					p.At(x+100, 0, 0).Tube(22, 2, flesh, V{0, 0, -10}, V{30, 0, 130}, V{-20, 0, 250}, V{40, 0, 330})
				}
			})
		}}

	// ---------- Trono Partido ----------
	keep, keepTrim := blocks("#7a7480", 40, 22, 1.7, .17), blocks("#968e94", 44, 17, 1.5, .13)
	stageList["brokenThrone"] = &Stage{Sun: V{-.62, .5, .54}, SunCol: V{1.5, 1.04, .82}, Sky: V{.46, .42, .58}, Fire: "#ff9450", Haze: "#6c4a58", FarHaze: "#8a5c68", Fog: .28,
		Floor: Street{Earth: "#5c5258", Earth2: "#766a6c", Kind: "tile", Stones: [3]string{"#948a90", "#7e767e", "#a89a94"}, Gap: "#443a42", Worn: "#7a6268", Cell: [2]float64{101, 75}, Half: 100, Gloss: .15},
		Near: func(p Pen) {
			across(10, func(i int, x float64) { // salão gótico sem teto
				h := 290 - 90*hash(i, 1, 164)
				if i == 3 || i == 8 {
					p.At(x, backY+30, 0).Box(289, 44, 70, keep)
					p.At(x, backY+90, 0).Rubble(70, keep)
					return
				}
				q := p.At(x, backY+30, 0)
				q.Bay(289, h, 44, 128, 206, 1.5, keep, keepTrim)
				if i%2 == 0 {
					q.At(0, 0, 14).GothicWindow(128, 192, keepTrim, nil)
				}
				for k := 0; k < 6; k++ {
					q.At(float64(k)*48-120, 0, h).Box(47, 40, 46*hash(i, k, 165), keep)
				}
				q.At(144, 30, 0).Box(44, 60, h*.92, keepTrim)
				q.At(144, 30, h*.92).Spire(26, 46, keepTrim, 4)
			})
			t := p.At(1440, -340, 0) // o trono rachado ao meio
			t.At(0, 60, 0).Steps(330, 5, keepTrim)
			t.Box(360, 120, 25, keepTrim)
			t.At(0, 6, 25).Box(130, 84, 50, keep)
			t.At(0, 10, 75).Box(112, 70, 9, carpet)
			for _, x := range []float64{-1, 1} {
				t.At(x*66, 6, 25).Box(26, 90, 86, keepTrim)
				t.At(x*66, 44, 111).WarSkull(30, false)
			}
			t.At(-36, -34, 25).Poly(26, keep, [2]float64{-46, 0}, [2]float64{34, 0}, [2]float64{22, 120}, [2]float64{36, 190}, [2]float64{-6, 250}, [2]float64{-46, 226})
			t.At(-36, -18, 25).Poly(6, cloth("#7a2030", "#7a2030"), [2]float64{-32, 60}, [2]float64{26, 60}, [2]float64{16, 122}, [2]float64{26, 180}, [2]float64{-6, 220}, [2]float64{-32, 206})
			t.At(-46, -34, 262).Spike(9, 50, gold)
			t.At(64, -34, 25).Ry(13).Poly(26, keep, [2]float64{-24, 0}, [2]float64{26, 0}, [2]float64{26, 176}, [2]float64{4, 200}, [2]float64{-14, 140}, [2]float64{-30, 96})
			t.At(130, 70, 0).Rz(-20).Crag(40, 46, keep)
			t.At(20, 130, 0).Rz(30).Ring(17, 5, 9, 12, gold) // coroa caída
			p.At(1440, -186, .5).Box(150, 130, 1.4, carpet)
			for i, x := range []float64{420, 960, 1920, 2460} {
				q := p.At(x, -340, 0)
				if i%2 == 0 {
					q.Guardian(226, keepTrim, copper, true)
				} else { // estátua tombada: só as pernas
					q.Box(104, 90, 40, keepTrim)
					q.At(0, 0, 40).Taper(80, 54, 60, 40, 74, keep)
					q.At(92, 46, 26).Rz(24).Ry(80).Guardian(120, keep, copper, true)
				}
			}
			l := p.At(700, -300, 0).Ry(14) // lustre caído
			l.At(0, 0, 30).Rx(-64).At(0, 0, 0).Ring(62, 8, 8, 16, gold)
			for i := 0; i < 8; i++ {
				l.At(0, 0, 30).Rx(-64).Rz(float64(i)*45).At(0, 62, 8).Cone(4, 4, 16, wax)
			}
			l.At(0, 0, 40).Chain(100, 40, 8)
			for i, x := range []float64{200, 1180, 1700, 2220, 2700} {
				p.At(x, -345, 0).Column(24, 270, fluted("#8c848c"), keepTrim, i%2 == 0)
				if i%2 == 1 {
					p.At(x, -316, 110).Pennant(58, 140, "#5a2438", "#c8944a", gold)
				}
			}
			p.each([][2]float64{{90, -250}, {830, -240}, {2050, -250}, {2600, -240}}, func(q Pen, i int) { q.Rubble(44, keep) })
			p.each([][2]float64{{560, -226}, {1120, -226}, {1790, -226}, {2340, -226}}, func(q Pen, i int) { q.Bones(30); q.At(40, 4, 0).Ry(-16).Box(5, 2, 48, bright) })
			p.each([][2]float64{{320, -214}, {1060, -214}, {1270, -220}, {1610, -220}, {2140, -214}, {2800, -214}}, func(q Pen, i int) { q.Brazier(66, iron) })
			p.edges(56, 301, func(q Pen, i int, k float64) {
				if i%3 == 0 {
					q.Rz(k*360).Box(22, 15, 9, keep)
				} else {
					q.Rz(k*360).Crag(8+12*k, 6+11*k, keep)
				}
			})
		},
		Far: func(p Pen) {
			along(8, func(i int, x float64) {
				h := 230 + 170*hash(i, 1, 166)
				q := p.At(x, -90, 0)
				q.Box(96, 90, h, keep)
				if i%3 != 1 {
					q.At(0, 0, h).Spire(62, 130, slateRoof, 4)
				} else {
					q.At(-20, 0, h).Crag(40, 60, keep)
				}
				q.At(0, 46, h*.6).GothicWindow(30, 70, keepTrim, hearth)
				p.At(x+240, -120, 0).Bay(390, 150+60*hash(i, 2, 166), 40, 130, 120, 1.5, keep, keepTrim)
			})
		}}
}

var slateRoof = shingles("#544c62", 13, 12, false)

// meander é a faixa de grega pintada na parede, virada para a frente.
func (p Pen) meander(x, y, z, w float64, c V) {
	m := &Mat{F: func(s *Surf) {
		u, v := math.Mod(s.P.X+4000, 24)/24, s.P.Z/20
		on := v < .16 || v > .84 || u < .16 || (v > .5 && v < .66 && u > .34 && u < .84) || (u > .68 && u < .84 && v > .3 && v < .66) || (v > .3 && v < .44 && u > .34 && u < .84)
		s.Col = hex("#d8ccb0")
		if on {
			s.Col = c
		}
		s.Col = s.Col.Mul(.76 + .4*fbm(s.P.X*.1, s.P.Z*.1, 5))
	}}
	p.At(x, y, z).Box(w, 3, 20, m)
}
