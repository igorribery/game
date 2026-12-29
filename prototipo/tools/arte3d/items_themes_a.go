package main

import "math"

// Guerreiro, sacerdote e mago: o que cada tema põe em cada peça.

// ---------- da Hidra ----------
var hydraSkin = scaled("#12463c", "#4fc48a", 3.4, 3)

var hydraTheme = &theme{
	cloth: hydraSkin, lining: scaled("#5a4a1c", "#e2c86a", 5, 2.6), hide: scaled("#0f3a34", "#2f8a68", 3, 2.6), wood: bark("#2c5a4a"), feather: plate(hex("#3fae7c"), .3),
	two: P3{"#1c7a5a", "#b8ff6a"}, tone: "#6ab89a", form: 2, forms: map[string]int{"greatHelm": 1, "cuirass": 1, "plateLegs": 1, "medal": 5, "signet": 2, "sabatons": 1},
	adorn: func(p Pen, k *kit, name string) {
		switch name {
		case "sword": // duas cobras sobem pela lâmina e uma é o pomo
			q := p.Ry(45).At(0, 0, -30)
			q.Both(func(r Pen) {
				r.Serpent(2.3, k, hydraSkin, V{1, 2, 13}, V{9, 2, 15}, V{12, 2, 23}, V{7, 2, 30}, V{11, 2, 37})
			})
			q.Tube(2, 1, hydraSkin, V{0, 0, 0}, V{-6, 0, -3}, V{-7, 0, 4}, V{-3, 0, 6})
		case "shield":
			p.Both(func(q Pen) {
				q.Serpent(3.2, k, hydraSkin, V{4, 5, -8}, V{15, 6, -4}, V{13, 7, 8}, V{20, 4, 17}, V{21, 3, 25})
			})
			p.Serpent(3.8, k, hydraSkin, V{0, 7, -16}, V{-6, 8, -4}, V{4, 8, 8}, V{0, 6, 24})
		case "greatHelm":
			q := p.Rz(-14)
			for i, a := range []float64{-46, 0, 46} {
				q.At(0, 1, 6).Ry(a).Serpent(3.4, k, hydraSkin, V{0, 0, 11}, V{3 * float64(i-1), 2, 18}, V{-2 * float64(i-1), 3, 23}, V{4 * float64(i-1), 5, 28})
			}
		case "cuirass":
			p.At(0, 8, 2).Puff(mirror(P2{0, -10}, P2{7, -4}, P2{10, 8}, P2{0, 13}), true, 4, 3, hydraSkin, k.trim, 1.4)
			p.Both(func(q Pen) { q.Serpent(3.4, k, hydraSkin, V{10, -3, 12}, V{19, 0, 21}, V{23, 3, 25}, V{27, 6, 22}) })
			p.At(0, 11.6, 5).Jewel(3.6, k)
		case "plateLegs":
			p.Both(func(q Pen) {
				q.Tube(2.6, .7, hydraSkin, V{15, 4, 12}, V{6, 9, 6}, V{16, 6, -2}, V{5, 8, -12}, V{15, 5, -20}, V{8, 6, -27})
				q.At(15, 4, 12).Serpent(2.8, k, hydraSkin, V{0, 0, 0}, V{6, 1, 3}, V{10, 2, 8})
			})
		case "sabatons":
			pair(p, func(q Pen) {
				q.Serpent(3.6, k, hydraSkin, V{0, 1, -13}, V{8, 1, -11}, V{16, 1, -15}, V{22, 1, -17})
				for i := 0; i < 4; i++ {
					q.At(-7, 0, 14-float64(i)*7).Ry(-60).Spike(2.6, 8, hydraSkin)
				}
			})
		case "signet":
			q := p.At(0, 6, 2)
			for i, a := range []float64{-34, 0, 34} {
				q.At(0, 0, 0).Ry(a).Serpent(2.5, k, hydraSkin, V{0, 0, 0}, V{2 * float64(1-i), 0, 8}, V{0, 1, 14}, V{3 * float64(i-1), 1, 19})
			}
		case "medal":
			q := p.At(0, 6, -10)
			for i := 0; i < 5; i++ {
				q.Ry(float64(i)*72).Serpent(2.1, k, hydraSkin, V{0, 0, 5}, V{3, 0, 10}, V{0, 0, 15})
			}
			q.At(0, 2, 0).Jewel(5, k)
		}
	}}

// ---------- do Titã ----------
var titanStone = cracked("#a09684", "#ffa62e", 7.5, .9)

var titanTheme = &theme{
	cloth: titanStone, lining: riveted("#a8743a", "#5a8a78"), hide: riveted("#8a5a30", "#4f7a6c"), wood: cracked("#6e6558", "", 5, 0), feather: cracked("#c2b8a4", "#ffb84a", 6, .8),
	two: P3{"#8a5a30", "#ffb03c"}, tone: "#b08850", form: 3, forms: map[string]int{"sword": 0, "shield": 3, "greatHelm": 1, "cuirass": 1, "plateLegs": 0, "medal": 2, "signet": 1, "sabatons": 1},
	adorn: func(p Pen, k *kit, name string) {
		switch name {
		case "sword": // lâmina larga de pedra, com gume de metal
			q := p.Ry(45).At(0, 0, -30)
			q.At(0, 1, 15).Box(13, 5, 36, k.cloth)
			q.At(0, 1, 51).Taper(13, 5, 5, 4, 9, k.cloth)
			for _, z := range []float64{18, 32, 46} {
				q.At(0, 1, z).Box(15, 6.6, 3, k.trim)
			}
			q.At(0, 4.4, 27).Jewel(3.2, k)
			q.Both(func(r Pen) { r.At(9, 0, 12).Slab(8, 7, 7, k) })
		case "shield":
			for _, x := range []float64{-14, 14} {
				for _, z := range []float64{-20, 8} {
					p.At(x, 4, z).Slab(11, 7, 12, k)
				}
			}
			p.At(0, 6, 3).Rays(8, 9, 2.6, 7, k.trim)
			p.At(0, -1, 24).Both(func(q Pen) { q.At(8, 0, 0).Box(9, 8, 8, k.cloth) })
		case "greatHelm":
			q := p.Rz(-14)
			for i := -3; i <= 3; i++ { // ameias de pedra
				a := float64(i) * 27
				q.Rz(a).At(0, 14, 9).Box(6, 6, 13-math.Abs(float64(i)), k.cloth)
			}
			q.At(0, 0, 8).Cone(18, 18, 3.4, k.trim)
			q.Both(func(r Pen) { r.At(17, 3, -20).Slab(6, 9, 17, k) })
		case "cuirass":
			p.Both(func(q Pen) {
				q.At(20, 1, 10).Ry(12).Slab(14, 13, 13, k)
				q.At(24, 1, 22).Ry(20).Crag(5, 9, k.cloth)
			})
			p.At(0, 9, 5).Furnace(5.4, k)
			p.At(0, 6, -16).Box(19, 6, 5, k.cloth)
		case "plateLegs":
			p.Both(func(q Pen) {
				q.At(10, 2, 1).Slab(13, 11, 12, k)
				q.At(9.6, 2, -13).Slab(11, 11, 10, k)
				q.At(9.4, 2, -27).Slab(12, 12, 9, k)
				q.At(9.6, 9, -3).Jewel(2.6, k)
			})
		case "sabatons":
			pair(p, func(q Pen) {
				q.At(11, 0, -21).Box(21, 16, 10, k.cloth)
				q.At(12, 0, -13).Box(19, 14, 3, k.trim)
				q.At(1, 0, 13).Slab(17, 15, 10, k)
				q.At(17, 7, -17).Ball(2, 1.4, 2, glow("#ffb03c", 1))
			})
		case "signet": // o anel segura um portal de pedra
			q := p.At(0, 1, 8)
			q.Both(func(r Pen) { r.At(8, 3, 0).Slab(6, 8, 17, k) })
			q.At(0, 3, 16).Box(26, 10, 6, k.cloth)
			q.At(0, 3, 22).Taper(22, 9, 8, 7, 6, k.trim)
			q.At(0, 6, 8).Jewel(5, k)
		case "medal":
			q := p.At(0, 6, -10)
			for i := 0; i < 8; i++ {
				q.Ry(float64(i)*45).At(0, -1, 9).Box(6.4, 5, 6.4, k.cloth)
			}
			q.Hoop(9, 1.4, k.trim)
			q.At(0, 1, 0).Furnace(4.4, k)
		}
	}}

// ---------- de Vitral ----------
var stainedCloth = pane("#c8344a", "#2f6ad0", "#e8b43a", "#2f9a62", "#7a48c8", "#3aa8c8")

var glassTheme = &theme{
	cloth: stainedCloth, lining: woven(hex("#2b3350"), .1), hide: woven(hex("#3a4468"), .1), wood: bark("#4a5068"), feather: crystal("#7ac0ff", .4),
	two: P3{"#2f6ad0", "#ffd86a"}, tone: "#c0c8e0", form: 2, forms: map[string]int{"sandals": 1, "reliquary": 2, "vestment": 1, "scepter": 1},
	adorn: func(p Pen, k *kit, name string) {
		switch name {
		case "scepter":
			q := p.Ry(45).At(0, 0, -34).At(0, 1, 56)
			q.RoseWindow(13, 8, k)
			q.At(0, 0, 12).Pinnacle(3.4, 12, 0, k)
			q.Both(func(r Pen) { r.At(12, 0, 3).Ry(30).Pinnacle(2.8, 10, 1, k) })
		case "mitre":
			p.At(0, 9.4, 4).RoseWindow(9.4, 8, k)
			for i := -1; i <= 1; i++ {
				p.At(float64(i)*15, -3, 6+14*(1-math.Abs(float64(i)))).Pinnacle(3.4, 13, i+2, k)
			}
		case "vestment":
			p.At(0, 8, 3).RoseWindow(7.4, 6, k)
			p.Both(func(q Pen) {
				q.At(15, 1, 17).Ry(14).Pinnacle(4, 13, 1, k)
				q.At(8.6, 6.4, -26).Arch(7, 20, 3, 1.5, k.trim)
				q.At(8.6, 8, -25).Arch(4.6, 17, 3, 1.5, crystal("#5a9cff", .5))
			})
		case "cassock":
			for i, x := range []float64{-13, 0, 13} {
				h := 27.0 - math.Abs(x)*.5
				p.At(x*.9, 7.4-math.Abs(x)*.12, -26).Arch(9.4, h, 4, 1.5, k.trim)
				p.At(x*.9, 9.2-math.Abs(x)*.12, -25).Arch(6.4, h-3, 4, 1.5, crystal(jewelGlass[i+1], .45))
			}
		case "sandals":
			p.Both(func(q Pen) {
				q = q.At(12, 0, 0).Ry(7)
				q.At(0, 9, 15).RoseWindow(6.6, 6, k)
				q.At(0, 9, -10).RoseWindow(4.6, 5, k)
				q.At(7, 0, -20).Ry(40).Pinnacle(2.6, 10, 2, k)
			})
		case "weddingBand":
			q := p.Rx(52)
			for i := 0; i < 16; i++ {
				q.Rz(float64(i)*22.5).At(0, 21, -3).Arch(5, 7, 2, 1.5, crystal(jewelGlass[i%5], .5))
			}
			p.At(0, 11, 15).RoseWindow(9, 8, k)
		case "rosary":
			p.At(0, 4, -17).RoseWindow(10, 8, k)
			for i := 0; i < 9; i++ {
				a := rad(float64(i)*36 + 36)
				p.At(math.Sin(a)*18, 1, 11+math.Cos(a)*16).Gem(3, 5, crystal(jewelGlass[i%5], .5))
			}
		case "reliquary": // catedral em miniatura
			p.Both(func(q Pen) {
				q.At(14, 0, -20).Pinnacle(4.4, 40, 1, k)
				q.At(5, 8, -14).Arch(7, 23, 3, 1.5, crystal("#d8344a", .5))
			})
			p.At(0, 9, 13).RoseWindow(6.6, 6, k)
			p.At(0, 0, 18).Pinnacle(4, 16, 2, k)
		}
	}}

// ---------- da Alvorada ----------
var dawnCloth = sky2("#e8748a", "#ffe6b0", nil)

var dawnTheme = &theme{
	cloth: dawnCloth, lining: sky2("#c8506a", "#ffb45a", nil), hide: sky2("#d88a4a", "#ffd88a", nil), wood: bark("#e8c088"), feather: sky2("#ff9a7a", "#fff2cc", nil),
	two: P3{"#ff8a5a", "#ffd25a"}, tone: "#ffd0a0", form: 3, forms: map[string]int{"scepter": 0, "mitre": 0, "vestment": 3, "cassock": 1, "sandals": 5, "weddingBand": 1, "rosary": 0, "reliquary": 1},
	adorn: func(p Pen, k *kit, name string) {
		switch name {
		case "scepter":
			q := p.Ry(45).At(0, 0, -34).At(0, 2, 52)
			q.Sunrise(9, k)
			q.At(0, 0, -1).Both(func(r Pen) { r.At(4, 0, -4).Ry(64).Wing(15, 3, k.feather) })
		case "mitre":
			p.At(0, 8, -6).Sunrise(9.4, k)
			p.At(0, -7, 6).Rays(18, 21, 1.7, 9, k.trim)
		case "vestment":
			p.At(0, 8, 0).Sunrise(7.4, k)
			p.Both(func(q Pen) {
				for i := 0; i < 5; i++ {
					q.At(3+float64(i)*3, 7, -28).Ry(4+float64(i)*5).Taper(2.4, 1.6, .6, 1, 18-float64(i)*2, k.trim)
				}
				q.At(15, 0, 19).Ry(52).Sunrise(5, k)
			})
		case "cassock":
			for i := -4; i <= 4; i++ { // raios da barra até a cintura
				p.At(0, 7-math.Abs(float64(i))*.5, 14).Ry(180+float64(i)*8.4).Taper(1, 2, 4, 2, 40-math.Abs(float64(i)), []*Mat{k.trim, k.lining}[(i+4)%2])
			}
			p.At(0, 9, 9).Sunrise(7.6, k)
		case "sandals":
			p.Both(func(q Pen) { q.At(12, 0, 0).Ry(7).At(0, 9, 12).Sunrise(6.4, k) })
		case "weddingBand":
			p.At(0, 6, 13).Sunrise(11, k)
			q := p.Rx(52)
			for i := 0; i < 20; i++ {
				q.Rz(float64(i)*18).At(0, 20.4, 0).Ball(1.2, 1.6, 2.6, glow("#ffd86a", .7))
			}
		case "rosary":
			p.At(0, 4, -20).Sunrise(9, k)
			p.At(0, 1, 11).Rays(12, 19, 1.6, 7, k.trim)
		case "reliquary":
			p.At(0, -3, 24).Sunrise(11, k)
			p.Both(func(q Pen) { q.At(9, -3, -4).Ry(8).Wing(22, 4, k.feather) })
			p.At(0, 9, -9).Sunrise(6.6, k)
		}
	}}

// ---------- da Cratera ----------
var basaltItem = cracked("#4a3f44", "#ff6a1c", 7, 1.1)

var craterTheme = &theme{
	cloth: basaltItem, lining: cracked("#7a2a1c", "#ffb03c", 6, .8), hide: cracked("#3a3034", "", 5, 0), wood: cracked("#3c3338", "#ff7a2a", 6, .9), feather: glow("#ff8a2e", .7),
	two: P3{"#e0421a", "#ffb43c"}, tone: "#6a5a5c", form: 2, forms: map[string]int{"fireStaff": 1, "curledShoes": 1, "arcaneRing": 0, "moonAmulet": 0, "flameOrb": 1, "mantle": 1, "witchHat": 1, "balloonPants": 1},
	adorn: func(p Pen, k *kit, name string) {
		switch name {
		case "fireStaff":
			q := p.Ry(45).At(0, 0, -36)
			q.At(0, 1, 42).Rubble(9, basaltItem)
			q.At(0, 0, 44).Volcano(11, 15, basaltItem)
			for i := 0; i < 5; i++ {
				q.At(0, 0, 4+float64(i)*8).Ball(3, 3, 1.8, lava)
			}
		case "witchHat": // o chapéu é um vulcão
			q := p.At(0, 0, -4)
			q.At(14, 0, 24).Ry(20).Volcano(6.6, 8, basaltItem)
			for i := 0; i < 9; i++ {
				a := rad(float64(i)*20 + 10)
				q.At(math.Cos(a)*23, math.Sin(a)*14, -14).Rz(float64(i)*50).Crag(4.4, 5+4*hash(i, 2, 2), basaltItem)
			}
			q.At(-4, 9, -6).Tube(1.6, .6, glow("#ff7a1f", 1), V{8, 0, 22}, V{6, 2, 12}, V{9, 3, 4}, V{6, 3, -6})
		case "mantle":
			p.Both(func(q Pen) {
				q.At(17, 1, 14).Ry(18).Volcano(8, 9, basaltItem)
				q.Tube(1.5, .7, glow("#ff7a1f", 1), V{16, 8, 12}, V{19, 8, 0}, V{16, 8, -10}, V{21, 8, -26})
			})
			p.At(0, 6, -29).Rubble(12, basaltItem)
		case "balloonPants":
			p.Both(func(q Pen) {
				q.At(11.5, 1, -27).Rubble(9, basaltItem)
				q.At(13, 8, -6).Hoop(5, 1.4, basaltItem)
				q.At(13, 8, -6).Ball(4, 2.4, 4, lava)
				q.At(20, 0, 2).Ry(50).Volcano(4.4, 6, basaltItem)
			})
		case "curledShoes":
			pair(p.At(-2, 0, 3), func(q Pen) {
				q.At(-6, 0, -4).Volcano(8.6, 9, basaltItem)
				q.At(12, 6, -14).Rz(30).Crag(5, 7, basaltItem)
				q.At(5, 7, -21).Box(28, 3, 3, lava)
			})
		case "arcaneRing":
			q := p.At(0, 0, 4)
			q.Volcano(13, 15, basaltItem)
			q.Both(func(r Pen) { r.At(11, 0, -9).Crag(5, 8, basaltItem) })
		case "moonAmulet": // meteoro com cauda
			q := p.At(0, 3, -9)
			for i := -1; i <= 1; i++ {
				q.Ry(38+float64(i)*17).Cone(6, .3, 27-6*math.Abs(float64(i)), glow([]string{"#ff4a1f", "#ffc83c", "#ff7a1f"}[i+1], .85))
			}
			q.At(0, 1, -7).Rz(20).Crag(9.6, 15, basaltItem)
			q.At(0, 8, 1).Jewel(3.4, k)
		case "flameOrb":
			q := p.At(0, 0, 2)
			for i := 0; i < 9; i++ { // crosta que se abre
				a := float64(i) * 40
				q.Ry(a).At(0, 1, 12).Rz(a).Crag(6.4, 7, basaltItem)
			}
			q.At(0, -2, 10).Volcano(9, 9, basaltItem)
		}
	}}

// ---------- do Relâmpago ----------
var boltLight = glow("#ffe95a", 1.15)

var boltTheme = &theme{
	cloth: veined("#2a3478", "#ffe95a"), lining: woven(hex("#e8c83a"), .2), hide: woven(hex("#3a3f6a"), .1), wood: veined("#39406e", "#fff0a0"), feather: glow("#ffe46a", .6),
	two: P3{"#3a56e8", "#fff27a"}, tone: "#a8b0e8", form: 3, forms: map[string]int{"fireStaff": 0, "arcaneRing": 3, "moonAmulet": 3, "flameOrb": 0, "mantle": 2, "balloonPants": 3},
	adorn: func(p Pen, k *kit, name string) {
		zap := func(q Pen, a, l, w float64) { q.Ry(a).Bolt(l, w, boltLight) }
		switch name {
		case "fireStaff": // para-raios de três pontas
			q := p.Ry(45).At(0, 0, -36).At(0, 1, 46)
			q.At(0, 0, 6).Ball(6, 6, 6, crystal("#5a7aff", .8))
			q.At(0, 0, 6).Rx(20).Hoop(10, 1.2, k.trim)
			for _, a := range []float64{-58, -20, 20, 58} {
				zap(q.At(0, 0, 8), a, 24-math.Abs(a)*.1, 2.4)
			}
		case "witchHat":
			q := p.At(0, 0, -4)
			zap(q.At(3, 10, -9), 6, 30, 2.8)
			q.Both(func(r Pen) { zap(r.At(19, 4, -13), 28, 21, 2.2) })
			q.At(17, 0, 25).Rays(8, 2, 1.2, 7, boltLight)
		case "mantle":
			p.Both(func(q Pen) {
				zap(q.At(13, 3, 18), 22, 17, 2.2)
				zap(q.At(17, 3, 14), 58, 16, 2)
				zap(q.At(21, 9, -26), -12, 30, 2)
			})
		case "balloonPants":
			p.Both(func(q Pen) {
				zap(q.At(12, 10, -17), 6, 28, 2.4)
				zap(q.At(19, 0, 0), 62, 13, 2)
			})
		case "curledShoes":
			pair(p.At(-2, 0, 3), func(q Pen) {
				zap(q.At(-9, 2, -10), -52, 17, 2.2)
				zap(q.At(-7, 2, -4), -20, 17, 2.2)
				zap(q.At(1, 8, -19), 48, 20, 1.8)
			})
		case "arcaneRing":
			q := p.At(0, 1, 18)
			for i := 0; i < 7; i++ {
				zap(q.Ry(float64(i)*42-126).At(0, 0, 6), 0, 13, 1.8)
			}
			p.At(0, 0, -11).Both(func(r Pen) { zap(r.At(13, 1, -7), 82, 11, 1.8) })
		case "moonAmulet":
			q := p.At(0, 5, 3)
			zap(q, 172, 34, 3.6)
			p.At(0, 1, -9).Both(func(r Pen) { zap(r.At(12, 0, 0), 66, 14, 2) })
		case "flameOrb": // esfera de tesla
			q := p.At(0, 0, 2)
			for i := 0; i < 6; i++ {
				zap(q.At(0, 13, 0), float64(i)*60+14, 15, 1.5)
			}
			q.Hoop(20, 1.5, k.trim)
			for i := 0; i < 5; i++ {
				zap(q.Ry(float64(i)*36-72).At(0, 0, 18), 0, 13, 2)
			}
		}
	}}
