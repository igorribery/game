package main

import "math"

// titan grava a armadura e o martelo do Titã, cada peça em um PNG do tamanho do recorte do ciclope (471 x 498).
// fantoche/giants.py veste as peças no corpo antes de animar. As medidas são em pontos daquele recorte.
func titan(out string) {
	const w, h = 471, 498
	bronze, dark := steel("#c08a3e", .9), steel("#7a5426", .8)
	slabs, runeLight := blocks("#8c8a88", 26, 20, 2, .18), glow("#ffb03c", 1.3)
	parts := map[string]func(Pen){
		"elmo": func(p Pen) {
			q := p.At(262, 0, -152).Rz(24) // olha para a esquerda de quem vê
			q.At(0, -6, 70).Ball(53, 55, 62, bronze)
			q.At(0, -6, 26).Taper(92, 84, 104, 98, 46, bronze)
			q.At(0, 44, 66).Box(104, 14, 13, dark)           // testeira
			q.At(0, 46, 12).Box(15, 14, 66, dark)            // nariz
			q.At(0, 38, 46).Box(82, 14, 21, hollow)          // fenda dos olhos
			q.At(0, 40, 2).Taper(34, 14, 46, 14, 44, hollow) // abertura da boca
			for _, s := range []float64{-1, 1} {
				q.At(s*21, 46, 51).Box(22, 6, 9, runeLight)
				q.At(s*37, 34, -2).Taper(26, 22, 44, 26, 52, bronze) // faces do elmo
				q.At(s*37, 47, 8).Box(7, 4, 34, dark)
				q.At(s*50, 2, 58).Rz(-s*90).Rx(-90).Cone(17, 14, 9, dark)
				q.At(s*52, 0, 62).Tube(13, 2.5, ivory, V{s * 2, 0, 0}, V{s * 26, 4, 4}, V{s * 38, 8, 28}, V{s * 32, 12, 54}) // chifres
			}
			for i := 0; i < 7; i++ { // crista de placas, da testa até a nuca
				a := .25 + .32*float64(i)
				q.At(0, -6+54*math.Cos(a), 70+59*math.Sin(a)).Rx(90*(1-a/1.57)*-1).Taper(13, 17, 8, 10, 15, dark)
			}
		},
		"peito": func(p Pen) {
			q := p.At(283, 0, -262).Rz(14)
			q.At(0, -4, 66).Ball(94, 50, 70, stoneOf("#8f8d8c", "")) // peito de pedra
			for _, s := range []float64{-1, 1} {                     // correias de bronze até os ombros
				q.Rod(V{s * 12, 46, 88}, V{s * 74, 26, 132}, 11, 11, bronze)
				q.Rod(V{s * 12, 46, 60}, V{s * 70, 28, 14}, 11, 11, bronze)
			}
			q.At(0, 42, 74).Rx(-90).Cone(40, 36, 9, dark)
			q.At(0, 52, 74).Rx(-90).Cone(30, 26, 5, bronze)
			q.At(0, 58, 74).Rx(-90).Cone(17, 14, 5, runeLight)
			for i := 0; i < 8; i++ {
				q.At(0, 54, 74).Ry(float64(i)*45).At(0, 0, 30).Box(7, 6, 13, bronze)
			}
			q.At(0, 6, -4).Taper(158, 80, 154, 76, 20, bronze)
			for i := -2; i <= 2; i++ {
				q.At(float64(i)*30, 46, 2).Ball(5, 5, 5, dark)
			}
		},
		"ombro": func(p Pen) { // ombro do braço solto
			q := p.At(384, 0, -150).Rz(-14)
			for i := 0; i < 3; i++ {
				q.At(4*float64(i), 0, -24*float64(i)+4).Ball(50-5*float64(i), 44, 38, []*Mat{bronze, dark, bronze}[i], Plane{V{0, 0, -1}, 4})
			}
			for i := -1; i <= 1; i++ {
				q.At(float64(i)*22, 12, 38-5*math.Abs(float64(i))).Ry(float64(i)*24).Cone(8, .6, 28, ivory)
			}
			q.At(4, 42, 14).Ball(8, 6, 8, runeLight)
		},
		"ombreira": func(p Pen) { // ombro do braço da arma
			q := p.At(190, 0, -146).Rz(20)
			q.At(0, 0, -14).Ball(35, 34, 28, dark, Plane{V{0, 0, -1}, 4})
			q.At(0, 0, 4).Ball(40, 38, 36, bronze, Plane{V{0, 0, -1}, 4})
			for i := -1; i <= 1; i++ {
				q.At(float64(i)*18, 8, 36-4*math.Abs(float64(i))).Ry(float64(i)*26).Cone(7, .6, 24, ivory)
			}
		},
		"bracelete": func(p Pen) {
			q := p.At(166, 0, -292).Ry(16)
			q.Cone(30, 35, 46, bronze)
			q.At(0, 0, -2).Cone(33, 33, 8, dark)
			q.At(0, 0, 42).Cone(39, 39, 9, dark)
			q.At(0, 33, 24).Ball(8, 5, 8, runeLight)
		},
		"punho": func(p Pen) {
			q := p.At(411, 0, -304).Ry(-4)
			q.Cone(31, 36, 54, bronze)
			q.At(0, 0, -2).Cone(34, 34, 8, dark)
			q.At(0, 0, 50).Cone(40, 40, 9, dark)
			q.At(0, 34, 28).Ball(8, 5, 8, runeLight)
		},
		"greva": func(p Pen) {
			q := p.At(224, 0, -440)
			q.Taper(56, 44, 66, 52, 62, bronze)
			q.At(-4, 24, 4).Taper(12, 8, 18, 10, 56, dark)
			q.At(-4, 14, 66).Ball(31, 26, 24, dark)
			q.At(-6, 34, 68).Ball(9, 7, 9, runeLight)
		},
		"martelo": func(p Pen) { // cabeça embaixo, à esquerda, como a clava do ciclope
			q := p.At(156, 0, -318).Ry(-130)
			q.At(0, 0, -30).Cone(9, 9, 132, timberL)
			for i := 0; i < 4; i++ {
				q.At(0, 0, -26+9*float64(i)).Cone(11, 11, 5, dark)
			}
			q.At(0, 0, -36).Ball(13, 13, 11, bronze)
			q.At(0, 0, 88).Box(130, 66, 70, slabs)
			for _, s := range []float64{-1, 1} {
				q.At(s*56, 0, 84).Box(16, 74, 78, bronze)
				q.At(s*56, 38, 98).Ball(5, 4, 5, dark)
				q.At(s*56, 38, 146).Ball(5, 4, 5, dark)
			}
			q.At(0, 34, 104).Box(30, 5, 38, dark)
			q.At(0, 37, 111).Box(18, 4, 24, runeLight)
			q.At(0, 0, 78).Cone(18, 24, 14, bronze)
		},
	}
	for name, draw := range parts {
		s := &Scene{Sun: V{-.45, .72, .72}.Norm(), SunCol: V{1.32, 1.24, 1.06}, Sky: V{.46, .5, .6}}
		draw(Pen{s, World})
		s.Build()
		px := s.Render(Shot{W: w, H: h, El: 6, SS: 3, Scale: 1, AO: 26, AOAmt: .7})
		Ink(px, w, h, 7, .8)
		save(px, w, h, out+"/titan-"+name+".png")
	}
}
