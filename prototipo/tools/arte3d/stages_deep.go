package main

import "math"

// Cenários do nível 120: Cidade Soterrada, Cratera Viva, Templo da Hidra e Catedral de Vidro.

// sunken é uma casa de pedra meio enterrada e torta.
func (p Pen) sunken(w, h, tilt float64, wall, trim, roof *Mat, lit bool) {
	pane := hollow
	if lit {
		pane = hearth
	}
	q := p.Ry(tilt).At(0, 0, -34)
	q.Box(w, 96, h, wall)
	q.At(0, 0, h).Box(w+14, 108, 10, trim)
	q.At(0, 0, h+10).Gable(w, 96, h*.42, 12, roof, trim)
	for i := -1; i <= 1; i++ {
		q.At(float64(i)*w*.3, 48, h*.56).Window(w*.13, h*.24, 1, trim, pane)
	}
	q.At(w*.16, 48, 30).Door(w*.17, h*.4, 1, trim, plankOld)
	if lit {
		q.At(0, 80, h*.6).Lit("light", w*.9, "#ffb050", .8)
	}
	p.At(-w*.5, 60, 0).Rubble(34, wall)
	p.At(w*.5, 56, 0).Rubble(28, wall)
}

func init() {
	// ---------- Cidade Soterrada ----------
	sun, col, sky := under("#f0c890", .92, .6)
	clay, wall, wallTrim := stoneOf("#75563a", "#5c4a30"), blocks("#a88a64", 34, 18, 1.7, .2), blocks("#c4a678", 40, 16, 1.6, .16)
	tealRoof := spireTile("#3f7a78", 120)
	stageList["buriedCity"] = &Stage{Sun: sun, SunCol: col, Sky: sky, Fire: "#ffb050", Haze: "#4a3626", FarHaze: "#7a5c3a", Fog: .28,
		Floor: Street{Earth: "#7c6042", Earth2: "#9c7c54", Kind: "tile", Stones: [3]string{"#b09470", "#98805e", "#5c8c84"}, Gap: "#4c3826", Worn: "#8a6a48", Cell: [2]float64{84, 60}, Half: 74},
		Near: func(p Pen) {
			p.cliffs(20, 203, 110, 240, .3, clay)
			p.ceiling(20, 204, 120, clay)
			for i, c := range [][3]float64{{240, 210, -7}, {760, 180, 9}, {1960, 220, 6}, {2500, 190, -10}} {
				p.At(c[0], -390, 0).sunken(c[1], 130+20*float64(i%2), c[2], wall, wallTrim, tealRoof, i != 1)
			}
			t := p.At(1420, -400, 0).Ry(-8) // torre do relógio, inclinada
			t.At(0, 0, -20).Taper(170, 120, 140, 104, 190, wall)
			t.At(0, 0, 168).Box(166, 126, 14, wallTrim)
			t.At(0, 0, 182).Box(124, 96, 96, wall)
			t.At(0, 0, 278).Box(146, 116, 10, wallTrim)
			t.At(0, 0, 288).Spire(78, 100, tealRoof, 4)
			f := t.At(0, 50, 230)
			f.Rx(-90).Cone(40, 40, 5, wallTrim)
			f.At(0, 6, 0).Rx(-90).Cone(34, 34, 2, glow("#ffe0a0", .75))
			for i := 0; i < 12; i++ {
				f.Ry(float64(i)*30).At(0, 9, 26).Box(3, 2, 6, iron)
			}
			f.At(0, 10, 0).Ry(-50).Box(4, 2, 20, iron)
			f.At(0, 10, 0).Ry(76).Box(3, 2, 28, iron)
			f.At(0, 50, 0).Lit("light", 220, "#ffd890", 1)
			t.At(0, 60, 0).Bay(170, 130, 24, 84, 108, 1, wall, wallTrim)
			p.At(1420, -300, 0).Rubble(60, clay)
			for i, x := range []float64{510, 1080, 1720, 2240, 2760} { // colunas da avenida
				p.At(x, -330, 0).Ry(6*float64(i%3-1)).Column(19, 210, fluted("#c0a47c"), wallTrim, i%2 == 0)
			}
			for i, x := range []float64{100, 960, 1620, 2120, 2660} { // terra que entrou pelo teto
				p.At(x, -430, 0).Cone(90, 12, 120+40*float64(i%2), clay)
				p.At(x, -340, 0).Root(V{0, 0, 340}, V{30, 40, 60}, 11, 40, rootSkin("#7a5a3a"))
			}
			g := p.At(1110, -290, 0).Ry(24) // cabeça de estátua caída
			g.At(0, 0, 40).Ball(46, 42, 54, wallTrim)
			g.At(0, 40, 34).Box(12, 14, 26, wallTrim)
			for _, x := range []float64{-18, 18} {
				g.At(x, 36, 52).Ball(9, 8, 6, hollow)
			}
			g.At(0, 38, 14).Box(24, 8, 5, hollow)
			g.At(0, 0, 80).Ring(44, 10, 14, 12, gold)
			p.each([][2]float64{{380, -224}, {900, -224}, {1560, -224}, {2060, -226}, {2620, -224}}, func(q Pen, i int) { q.lampPost() })
			p.each([][2]float64{{640, -246}, {1290, -240}, {1840, -246}, {2380, -240}}, func(q Pen, i int) {
				q.Urn(56, wall, gold)
				q.At(44, 6, 0).Ry(78).Urn(44, wallTrim, copper)
			})
			p.edges(80, 301, func(q Pen, i int, k float64) {
				if i%3 == 0 {
					q.Rz(k*360).Box(26+14*k, 18, 10+8*k, wall)
				} else {
					q.Rz(k*360).Crag(9+13*k, 7+12*k, clay)
				}
			})
		},
		Far: func(p Pen) {
			along(15, func(i int, x float64) {
				h := 120 + 170*hash(i, 1, 205)
				q := p.At(x, -100, -20).Ry(16 * (hash(i, 2, 205) - .5))
				q.Box(90+40*hash(i, 3, 205), 80, h, wall)
				q.At(0, 0, h).Spire(64, 70, tealRoof, 4)
				q.At(0, 42, h*.6).Window(18, 34, 1, wallTrim, hearth)
				p.At(x+90, -60, -20).Crag(80, 70+90*hash(i, 4, 205), clay)
			})
		}}

	// ---------- Cratera Viva ----------
	sun, col, sky = under("#ffb088", .9, .5)
	char, ember := stoneOf("#4a3a40", "#6a3428"), cracked("#54383a", "#ff6a1c", 46, .9)
	magma, magmaFall := liquid("#d8380c", "#ffd040", .95), falling("#e04a10", "#ffdc50", .95)
	stageList["livingCrater"] = &Stage{Sun: sun, SunCol: col, Sky: sky, Fire: "#ff7a28", Haze: "#4c1c18", FarHaze: "#a03c1c", Fog: .3,
		Floor: Street{Earth: "#453338", Earth2: "#5e4244", Kind: "bare", Stones: [3]string{"#5a464a", "#4a3a40", "#6a4a48"}, Gap: "#2a1c20", Worn: "#4e3a3c", Cell: [2]float64{34, 22}, Half: 62, Cracks: "#ff5a18"},
		Near: func(p Pen) {
			p.cliffs(17, 213, 120, 260, .34, char)
			for i := 0; i < 15; i++ { // costelas de rocha fecham a cratera por cima
				x := 96 + 192*float64(i)
				d := 60 * (1 - 2*float64(i%2))
				p.At(x, -440, 0).Tube(24, 3, char, V{0, 0, -10}, V{-d, 10, 110}, V{-d * .8, 40, 220}, V{d * .7, 80, 290 + 30*hash(i, 1, 214)})
			}
			h := p.At(1440, -360, 0) // o coração da montanha
			h.At(0, -10, 0).Crag(170, 90, char)
			beat := &Mat{Bump: .8, F: func(s *Surf) {
				n := fbm(s.P.X*.03, s.P.Z*.03+s.P.Y*.02, 6)
				v := smooth(.05, .012, math.Abs(n-.5))
				s.Col, s.H = hex("#8a1c1c").Mul(.5+.8*n), n*5
				s.Em, s.Gloss = hex("#ff4a18").Mul(.2+.9*v), .6
			}}
			h.At(-30, 0, 176).Ry(-16).Ball(50, 46, 60, beat)
			h.At(34, 0, 178).Ry(20).Ball(54, 48, 62, beat)
			for k := 0; k < 6; k++ { // a ponta do coração, inclinada
				r := 78 - 11.5*float64(k)
				h.At(2+3.4*float64(k), 0, 150-17*float64(k)).Ball(r, 48-5*float64(k), r*.62, beat)
			}
			vein := &Mat{Bump: .6, F: func(s *Surf) { s.Col, s.H = hex("#5a1820").Mul(.8+.5*fbm(s.P.X*.05, s.P.Z*.05, 3)), 0 }}
			for i, c := range [][4]float64{{-20, -30, -190, 120}, {10, 20, -60, 200}, {34, 60, 80, 190}, {60, 90, 210, 110}} { // artérias presas na rocha
				h.At(c[0], -6, 214).Tube(19-2*float64(i%2), 9, vein, V{0, 0, 0}, V{c[1] - c[0], 0, 44}, V{c[2]*.6 - c[0], -20, c[3] * .8}, V{c[2]*1.5 - c[0], -70, c[3]})
			}
			h.At(0, 90, 140).Lit("light", 420, "#ff5a28", 1.5)
			for _, x := range []float64{-1, 1} {
				h.At(x*120, 40, 0).Tube(13, 5, beat, V{0, 0, 0}, V{x * 40, 20, 60}, V{x * 90, 30, 30}, V{x * 170, 60, -6})
			}
			for i, x := range []float64{420, 2460} {
				p.At(x, -400, 0).Cascade(58+10*float64(i), 250, magmaFall, magma, char, "#ff7a2a")
			}
			maw := func(q Pen, r float64) { // boca de pedra com dentes
				q.At(0, 0, 0).Oval(r, r*.5, 1, 3, magma)
				for i := 0; i < 16; i++ {
					s, c := math.Sincos(float64(i) * math.Pi / 8)
					q.At(c*r*1.05, s*r*.52, 0).Ry(-c*20).Rx(s*20).Fang(15, r*(.62-.2*s), char)
				}
				q.At(0, 10, 30).Lit("fire", r*2.8, "#ff7a2a", 1.2)
				q.At(0, 0, 10).Mark("smoke", 0, "")
			}
			maw(p.At(860, -300, 0), 84)
			maw(p.At(2030, -300, 0), 92)
			for i, x := range []float64{150, 640, 1130, 1760, 2260, 2730} {
				q := p.At(x, -340, 0).Rz(float64(i) * 50)
				q.Crag(62, 130+40*hash(i, 1, 215), ember)
				q.At(50, 20, 0).Crag(34, 70, ember)
			}
			p.each([][2]float64{{290, -240}, {1240, -236}, {1650, -236}, {2620, -240}}, func(q Pen, i int) { q.Crystals(48, "#ff7a3a") })
			p.each([][2]float64{{540, -226}, {1010, -224}, {1890, -224}, {2360, -226}}, func(q Pen, i int) { q.Pool(56, 19, magma, char, "#ff7a2a") })
			p.each([][2]float64{{720, -214}, {1480, -214}, {2160, -214}, {2820, -214}}, func(q Pen, i int) { q.Bones(34) })
			p.edges(80, 311, func(q Pen, i int, k float64) {
				if i%4 == 0 {
					q.Fang(8+5*k, 18+24*k, char)
				} else {
					q.Rz(k*360).Crag(9+14*k, 7+13*k, ember)
				}
			})
		},
		Far: stalagmites(20, 216, 320, char, func(q Pen, i int) {
			if i%3 == 0 {
				q.Box(30, 8, 220, magmaFall)
			}
		})}

	// ---------- Templo da Hidra ----------
	jade, jadeTrim := cover(blocks("#5c8c74", 36, 18, 1.8, .2), "#4f8a3c", 9), cover(blocks("#80b090", 44, 18, 1.7, .16), "#5c9a44", 7)
	swampW, swampF := liquid("#0f6a52", "#9cf0b0", .35), falling("#2c9a78", "#d0ffe0", .35)
	hide := scaled("#1c5a48", "#5cc088", 17, 14)
	head := func(q Pen, r float64) { // cabeça de cobra olhando para +x
		q.At(0, 0, 0).Ball(r*1.5, r*1.1, r*.95, hide)
		q.At(r*1.5, 0, -r*.1).Ry(94).Taper(r*1.5, r*1.1, r*.9, r*.7, r*1.6, hide)
		q.At(r*1.2, 0, -r*.75).Ry(108).Taper(r*1.2, r*.5, r*.7, r*.3, r*1.7, hide)
		for i := 0; i < 4; i++ {
			q.At(r*(1.7+.38*float64(i)), r*.66, -r*.28).Rx(180).Cone(r*.12, .4, r*.6, ivory)
		}
		q.At(r*.75, r*.86, r*.4).Ball(r*.3, r*.24, r*.24, glow("#ffd23c", 1.2))
		for i := 0; i < 4; i++ {
			q.At(-r*(.1+.45*float64(i)), 0, r*.7-r*.16*float64(i)).Ry(-40-14*float64(i)).Cone(r*.24, .5, r*1.1, jadeTrim)
		}
	}
	stageList["hydraTemple"] = &Stage{Sun: V{-.55, .52, .65}, SunCol: V{1.02, 1.28, .98}, Sky: V{.36, .54, .5}, Fire: "#7affb0", Tint: "verde", Grass: [2]string{"#1f5a3c", "#8ac85a"}, Haze: "#2c6654", FarHaze: "#4c8a74", Fog: .34,
		Floor: Street{Earth: "#56704e", Earth2: "#6e8a5c", Weed: "#4a8a3c", Kind: "tile", Stones: [3]string{"#8cb498", "#74a084", "#a4c49c"}, Gap: "#2c5040", Worn: "#5c8058", Cell: [2]float64{90, 66}, Half: 76, Gloss: .25},
		Near: func(p Pen) {
			across(8, func(i int, x float64) { // muralha do templo, quebrada
				if i%4 != 1 {
					p.At(x, backY+30, 0).Bay(330, 230+40*hash(i, 1, 223), 46, 170, 190, 1.2, jade, jadeTrim)
				} else {
					p.At(x, backY+30, 0).Box(330, 46, 90, jade)
				}
			})
			b := p.At(1440, -350, 0) // a estátua da hidra, em cima de uma fonte
			b.At(0, 80, 0).Pool(230, 56, swampW, jadeTrim, "#6affb0")
			b.Box(260, 110, 26, jadeTrim)
			b.At(0, 0, 26).Ball(112, 56, 62, hide, Plane{V{0, 0, -1}, 0})
			for i, c := range [][3]float64{{-150, 190, -1}, {-76, 262, -1}, {14, 292, 1}, {92, 250, 1}, {168, 180, 1}} {
				q := b.At(float64(i-2)*34, 6-6*math.Abs(float64(i-2)), 70)
				x, z := c[0]-float64(i-2)*34, c[1]-70
				q.Tube(27, 17, hide, V{0, 0, 0}, V{x*.2 - c[2]*46, 4, z * .4}, V{x*.9 - c[2]*38, 8, z * .78}, V{x, 14, z})
				n := q.At(x, 16, z)
				if c[2] < 0 {
					n = n.Flip()
				}
				head(n, 19)
			}
			b.At(0, 110, 160).Lit("light", 360, "#7affb8", .9)
			coil := func(q Pen, h float64) { // coluna com serpente enrolada
				q.Column(24, h, fluted("#8cbca0"), jadeTrim, false)
				var pts []V
				for i := 0; i <= 14; i++ {
					s, c := math.Sincos(float64(i) * .82)
					pts = append(pts, V{c * 33, s * 33, 18 + (h-70)*float64(i)/14})
				}
				q.Tube(12, 9, hide, pts...)
				e := pts[len(pts)-1]
				head(q.At(e.X, 30, e.Z+8), 12)
			}
			for i, x := range []float64{470, 1010, 1870, 2410} {
				coil(p.At(x, -330, 0), 230+14*float64(i%2))
			}
			for _, x := range []float64{740, 2140} {
				p.At(x, -420, 0).Cascade(64, 230, swampF, swampW, jade, "#6affb0")
			}
			for _, x := range []float64{190, 2690} {
				q := p.At(x, -350, 0)
				q.Oak(150, mossLeaf, oakCore)
				q.Root(V{0, 20, 20}, V{90, 70, -6}, 15, 20, rootSkin("#5c5a3c"))
				q.Root(V{0, 20, 20}, V{-90, 60, -6}, 15, -20, rootSkin("#5c5a3c"))
			}
			p.each([][2]float64{{330, -270}, {1200, -240}, {1690, -240}, {2560, -270}}, func(q Pen, i int) { q.Eggs(44, "#8aff9a", deadLog) })
			p.each([][2]float64{{610, -220}, {1130, -216}, {1760, -216}, {2280, -220}, {60, -220}}, func(q Pen, i int) { q.Brazier(58, jadeTrim) })
			for i, x := range []float64{560, 910, 1300, 1580, 1980, 2320} {
				p.At(x, -440, 0).Vine(20, 190+40*float64(i%2))
			}
			p.weeds(110, 321)
		},
		Far: func(p Pen) {
			along(13, func(i int, x float64) {
				if i%2 == 0 { // pirâmides em degraus
					for k := 0; k < 5; k++ {
						p.At(x, -140, float64(k)*40-10).Box(210-38*float64(k), 110-16*float64(k), 40, jade)
					}
					p.At(x, -140, 190).Box(44, 40, 34, jadeTrim)
				} else {
					p.At(x, -60, -20).Oak(130+50*hash(i, 1, 224), mossLeaf, oakCore)
				}
			})
		}}

	// ---------- Catedral de Vidro ----------
	ivoryWall, ivoryTrim := blocks("#b8b8cc", 40, 20, 1.4, .1), blocks("#dcdcec", 46, 18, 1.3, .08)
	stained := func(seed int) *Mat { // vitral grande, aceso
		cs := []string{"#e0405c", "#3a7cf0", "#f4c03c", "#36b872", "#9c5cf0", "#4cc4e0"}
		return &Mat{Bump: .5, F: func(s *Surf) {
			e, id := voronoi(s.P.X*.06+float64(seed), (s.P.Z+s.P.Y)*.045, 31+seed)
			if e < .05 {
				s.Col = hex("#2a2c40")
				return
			}
			c := hex(cs[int(id*17+float64(seed))%6])
			s.Col, s.Em, s.Gloss = c.Mul(.3), c.Mul(.7+.35*smooth(.05, .4, e)), .8
		}}
	}
	stageList["glassCathedral"] = &Stage{Sun: V{-.5, .6, .62}, SunCol: V{1.12, 1.08, 1.28}, Sky: V{.5, .48, .68}, Fire: "#ffd890", Haze: "#4c4a78", FarHaze: "#6c68a0", Fog: .16,
		Floor: Street{Earth: "#8a88a4", Earth2: "#a4a2bc", Kind: "tile", Stones: [3]string{"#c8c8dc", "#9894bc", "#e0dcec"}, Gap: "#5c5880", Worn: "#a8a4c0", Cell: [2]float64{104, 77}, Half: 104, Gloss: .5},
		Near: func(p Pen) {
			w := stageW / 8.0
			across(8, func(i int, x float64) {
				q := p.At(x, backY+26, 0)
				q.Box(w+1, 40, 346, ivoryWall)
				if i != 3 && i != 4 { // três lancetas de vidro por vão
					for k := -1; k <= 1; k++ {
						h := 226 - 40*math.Abs(float64(k))
						q.At(float64(k)*88, 22, 56).GothicWindow(66, h, ivoryTrim, stained(i*3+k+2))
						q.At(float64(k)*88, 90, 120).Lit("light", 130, []string{"#7ab0ff", "#ffd070", "#ff8aa0"}[k+1], .7)
					}
				}
				if i == 4 {
					return // o meio é da rosácea
				}
				c := p.At(x-w/2, backY+66, 0) // feixe de colunas
				c.Box(70, 56, 26, ivoryTrim)
				for _, d := range [][2]float64{{-15, 0}, {15, 0}, {0, 14}} {
					c.At(d[0], d[1], 26).Cone(12, 12, 230, ivoryTrim)
				}
				c.At(0, 0, 256).Box(72, 56, 13, gold)
				for _, s := range []float64{-1, 1} {
					c.At(0, 0, 268).Tube(9, 6, ivoryTrim, V{0, 0, 0}, V{s * 26, 0, 44}, V{s * 84, 0, 70}, V{s * w / 2, 0, 82})
				}
			})
			r := p.At(stageW/2, backY+56, 196) // rosácea
			r.Rx(-90).Cone(140, 140, 6, ivoryTrim)
			r.At(0, 6, 0).Rx(-90).Cone(126, 126, 3, stained(5))
			r.At(0, 12, 0).Hoop(128, 9, gold)
			r.At(0, 12, 0).Hoop(62, 5, gold)
			for i := 0; i < 12; i++ {
				r.Ry(float64(i)*30).At(0, 12, 30).Box(5, 6, 98, ivoryTrim)
			}
			r.At(0, 12, 0).Rx(-90).Cone(24, 22, 6, crystal("#fff0b0", .9))
			r.At(0, 120, 0).Lit("light", 460, "#ffe0a8", 1.2)
			a := p.At(stageW/2, -370, 0) // altar com anjo de cristal
			a.At(0, 52, 0).Steps(260, 3, ivoryTrim)
			a.Box(250, 90, 22, ivoryTrim)
			a.At(0, 0, 22).Box(150, 56, 40, ivoryWall)
			a.At(0, 0, 62).Box(166, 66, 8, gold)
			ice := crystal("#bcd8ff", .4)
			a.At(0, 0, 70).Taper(40, 30, 22, 18, 62, ice)
			a.At(0, 0, 144).Ball(13, 13, 15, ice)
			a.At(0, 0, 166).Hoop(16, 2.6, amber)
			a.At(0, -8, 112).Both(func(q Pen) {
				for k := 0; k < 6; k++ {
					q.At(8, -float64(k), 0).Ry(30+float64(k)*17).At(0, 0, 44).Ball(9, 3, 50-4*float64(k), ice)
				}
			})
			for _, x := range []float64{-94, 94} {
				a.At(x, 24, 22).Candles(7)
			}
			for i := 0; i < 6; i++ { // lustres
				q := p.At([]float64{360, 900, 1140, 1740, 1980, 2520}[i], -330, 236)
				q.Chain(116, 26, 9)
				q.Ring(44, 6, 7, 16, gold)
				q.At(0, 0, 24).Hoop(4, 2, gold)
				for k := 0; k < 8; k++ {
					q.Rz(float64(k)*45).At(0, 42, 6).Cone(2.6, 2.4, 10, wax)
					q.Rz(float64(k)*45).At(0, 42, -14).Gem(4, 14, crystal(jewelGlass[k%5], .5))
				}
				q.At(-30, 20, 15).Blaze(8)
				q.At(30, 20, 15).Blaze(8)
				q.At(0, 42, 15).Blaze(8)
				q.At(0, 30, 10).Lit("fire", 170, "#ffd890", .9)
			}
			for i, x := range []float64{180, 720, 2160, 2700} { // santos de vidro
				q := p.At(x, -340, 0)
				q.Box(80, 60, 34, ivoryTrim)
				q.At(0, 0, 34).Guardian(150, crystal([]string{"#7ab0ff", "#ffb0c0", "#b8f0c8", "#d8b8ff"}[i], .22), gold, i%2 == 0)
			}
			pew := func(q Pen) { // banco
				q.At(0, 0, 14).Box(120, 26, 6, plank)
				q.At(0, -12, 14).Box(120, 5, 34, plank)
				for _, x := range []float64{-58, 58} {
					q.At(x, -2, 0).Box(8, 32, 46, doorWood)
				}
			}
			p.each([][2]float64{{360, -236}, {560, -236}, {900, -236}, {1110, -240}, {1770, -240}, {1980, -236}, {2320, -236}, {2520, -236}}, func(q Pen, i int) { pew(q) })
			p.each([][2]float64{{80, -230}, {730, -226}, {1250, -230}, {1630, -230}, {2150, -226}, {2800, -230}}, func(q Pen, i int) { q.Crystals(44, jewelGlass[i%5]) })
			p.edges(54, 331, func(q Pen, i int, k float64) { // cacos no chão
				q.Rz(k*360).Ry(50).Gem(4+4*k, 9+9*k, crystal(jewelGlass[i%5], .5))
			})
		},
		Far: func(p Pen) {
			along(14, func(i int, x float64) {
				p.At(x, -100, -20).Box(60, 60, 330, ivoryWall)
				p.At(x+68, -120, 40).GothicWindow(66, 220, ivoryTrim, stained(i))
			})
		}}
}
