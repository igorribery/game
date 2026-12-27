package main

import (
	"encoding/json"
	"math"
	"os"
)

// Cenários da luta, vistos de lado. Cada um tem camadas que se repetem na horizontal:
// a de perto (rua e construções) e a de longe (fortaleza na névoa). O céu é pintado em ceu.py.

const (
	stageW, stageH = 2880, 540 // a camada de perto se repete a cada stageW
	farW, farH     = 1920, 300
	farScale       = .5
	stageEl        = 14
	streetY        = 432 // linha do meio da rua, na tela
	backY          = -500
	lean           = .6 // achatamento das pedras do chão, menor que o real para elas aparecerem
)

// ---------- materiais dos orcs ----------

// hide: couro remendado, com costura entre os retalhos.
func hide(c string, size float64) *Mat {
	k, thread := hex(c), hex("#d9bf8c")
	return &Mat{Bump: .8, F: func(s *Surf) {
		u, v := s.P.X, s.P.Y
		if s.Size.Z > 20 || math.Abs(s.N.Z) < .3 {
			u, v = math.Atan2(s.P.Y, s.P.X)*s.Size.X*.7, s.P.Z
		}
		e, id := voronoi(u/size, v/size, 7)
		g, f := fbm(u*.06, v*.06, 12), noise(u*.7, v*.35, 13)
		s.Col = vary(k, id, .24).Mul(.6 + .5*g + .18*f)
		if id > .72 {
			s.Col = s.Col.Times(V{1.12, .86, .72})
		}
		s.H = f + g*3
		if e < .05 {
			s.Col, s.H = s.Col.Mul(.42), s.H-2
		} else if e < .14 && math.Sin((u+v)*.75) > .35 {
			s.Col = thread.Mul(.8)
		}
	}}
}

var (
	hideRoof = hide("#8f5f38", 46)
	hideDark = hide("#6e4630", 40)
	bone     = &Mat{Bump: .6, F: func(s *Surf) {
		n := fbm(s.P.X*.2+7, s.P.Z*.2+s.P.Y*.1, s.Seed%9)
		s.Col, s.H = hex("#e6d9b8").Mul(.66+.5*n), n*2
	}}
	hollow   = flat("#1a100e")
	rope     = beam("#b99a62")
	ruddy    = blocks("#8d7568", 30, 16, 1.7, .22)
	ruddyBig = blocks("#7f6a62", 38, 20, 1.9, .22)
	spike    = steel("#4a4c58", .7)
	// cor da luz das tochas e tinta das chamas (vazia: fogo comum); cada cenário troca as suas
	fireColor, flameTint = "#ff9440", ""
	hearth               = glow("#ff9a3c", .85)
	eyeGlow              = glow("#ff5a24", 1.6)
	paint                = flat("#a8322a")
	mossLeaf             = leaves("#2f4a22", "#86a03e", .5)
	deadLog              = bark("#4d3a34")
)

// ---------- peças ----------

// Horn é um chifre curvo que sai para o lado `side` e sobe.
func (p Pen) Horn(side, l, r float64) {
	at := func(t float64) V { return V{side * l * math.Sin(t*1.5) * .8, l * .1 * t, l * t * t * .85} }
	const n = 6
	for i := 0; i < n; i++ {
		a, b := float64(i)/n, float64(i+1)/n
		p.Rod(at(a), at(b), r*(1-a*.88), r*(1-b*.88), bone)
	}
}

// WarSkull é uma caveira com chifres virada para a frente; s é a altura.
func (p Pen) WarSkull(s float64, horns bool) {
	p.At(0, 0, s*.62).Ball(s*.36, s*.34, s*.36, bone)
	p.At(0, s*.12, s*.12).Taper(s*.34, s*.3, s*.46, s*.36, s*.36, bone)
	for _, x := range []float64{-1, 1} {
		p.At(x*s*.16, s*.29, s*.55).Ball(s*.105, s*.09, s*.12, hollow)
		p.At(x*s*.16, s*.36, s*.54).Ball(s*.035, s*.03, s*.04, eyeGlow)
		p.At(x*s*.13, s*.3, s*.02).Cone(s*.045, s*.02, s*.26, bone)
		if horns {
			p.At(x*s*.28, 0, s*.74).Horn(x, s*.95, s*.13)
		}
	}
	p.At(0, s*.34, s*.36).Ball(s*.05, s*.04, s*.07, hollow)
	for i := -2; i <= 2; i++ {
		p.At(float64(i)*s*.075, s*.3, s*.1).Box(s*.055, s*.04, s*.1, bone)
	}
}

func (p Pen) Torch(h float64) {
	p.Cone(3.6, 2.8, h, timber)
	p.At(0, 0, h*.8).Cone(4.4, 4.4, 3, rope)
	p.At(0, 0, h).Cone(4, 9, 9, iron)
	p.At(0, 0, h+7).Blaze(17)
	p.At(0, 12, h+16).Lit("fire", 190, fireColor, 1.05)
}

// Blaze marca uma chama de altura s; ela é animada por cima do cenário.
func (p Pen) Blaze(s float64) { p.Mark("flame", s, flameTint) }

// Sconce é uma tocha presa na parede.
func (p Pen) Sconce() {
	p.At(0, 6, 0).Rx(16).Cone(2.2, 3, 20, timber)
	p.At(0, 11, 19).Cone(4, 7, 6, iron)
	p.At(0, 11, 23).Blaze(13)
	p.At(0, 24, 30).Lit("fire", 150, fireColor, .95)
}

// WarBanner é o estandarte vermelho com a mão pintada em osso.
func (p Pen) WarBanner(w, h float64) {
	p.At(0, 0, h).Rod(V{-w * .62, 0, 0}, V{w * .62, 0, 0}, 2.6, 2.6, timber)
	for _, x := range []float64{-w * .62, w * .62} {
		p.At(x, 0, h).Ball(4, 4, 4, bone)
	}
	red := cloth("#a32c24", "#5c1714")
	p.At(0, 1, h*.24).Box(w, 1.8, h*.76, red)
	for _, x := range []float64{-w * .33, 0, w * .33} { // barra rasgada
		p.At(x, 1, h*.24).Poly(1.8, cloth("#93271f", "#93271f"), [2]float64{0, -h * (.16 + .1*hash(int(x+90), 1, 2))}, [2]float64{w * .165, 1}, [2]float64{-w * .165, 1})
	}
	q := p.At(0, 2.4, h*.6)
	q.Ball(w*.17, 1.4, w*.17, bone)
	for i := 0; i < 4; i++ {
		q.Ry(float64(i)*24-36).At(0, 0, w*.12).Box(w*.07, 2, w*.26, bone)
	}
	q.Ry(-90).At(0, 0, w*.1).Box(w*.07, 2, w*.2, bone)
}

func (p Pen) Stake(h, r float64) {
	p.Cone(r*1.05, r*.94, h, log)
	p.At(0, 0, h).Cone(r*.94, .5, r*2.4, timberL)
}

// Tent é uma tenda redonda de couro, com paus cruzados no topo e a entrada acesa.
func (p Pen) Tent(r, h float64) {
	p.Ring(r*.96, 13, 12, 16, stoneFlat)
	p.At(0, 0, 6).Spire(r, h, hideRoof, 9)
	for i := 0; i < 6; i++ {
		a := float64(i)*60 + 14
		p.Rz(a).Rod(V{0, r * .1, h * .8}, V{0, -r * .24, h * 1.24}, 3.6, 2.4, timberL)
	}
	p.At(0, 0, h*.86).Cone(r*.2, r*.16, 9, rope)
	face := p.At(0, r*.93, 0).Rx(math.Atan2(r*.98, h) * 180 / math.Pi * .98)
	face.At(0, -4, 0).Poly(9, hearth, [2]float64{-r * .27, 0}, [2]float64{r * .27, 0}, [2]float64{r * .03, h * .52}, [2]float64{-r * .03, h * .52})
	for _, x := range []float64{-1, 1} { // abas abertas
		face.Rod(V{x * r * .33, 0, 0}, V{0, 0, h * .6}, 4, 3.2, timberL)
		face.At(x*r*.36, 1, 0).Ry(x*-11).Box(r*.17, 4, h*.42, hideDark)
	}
	p.At(0, r*.62, h*.62).WarSkull(r*.36, true)
	p.At(0, r*1.2, 26).Lit("light", r*1.7, "#ff9a3c", .7)
}

// Longhouse é o salão comprido, com pele no telhado e presas cruzadas na ponta.
func (p Pen) Longhouse(w, d, h, rise float64) {
	p.Box(w+12, d+12, 12, ruddy)
	p.Box(w, d, h, wood("#7a5333", 13, false))
	for _, y := range []float64{-1, 1} {
		n := int(w / 52)
		for i := 0; i <= n; i++ {
			p.At(float64(i)*w/float64(n)-w/2, y*d/2, 0).Cone(6.4, 5.6, h+3, timberL)
		}
		p.At(0, y*(d/2+1), h-5).Box(w, 7, 8, timber)
	}
	p.At(0, 0, h).Gable(w, d, rise, 20, hideRoof, timber)
	for _, x := range []float64{-1, 1} {
		p.At(x*(w/2-4), 0, h).GableWall(d, rise, 7, plankOld)
		for _, s := range []float64{-1, 1} {
			q := p.At(x*(w/2+20), 0, h)
			q.Rod(V{0, s * d * .62, -rise * .24}, V{0, -s * d * .13, rise * 1.26}, 5.4, 3.4, timberL)
		}
	}
	for i := 0; i < 5; i++ { // cordas que seguram o couro
		x := float64(i)*w/4 - w/2
		for _, y := range []float64{-1, 1} {
			p.Rod(V{x, 0, h + rise + 8}, V{x, y * (d/2 + 21), h - rise*.24 + 5}, 1.8, 1.8, rope)
		}
	}
	front := p.At(w/2, 0, 0).Rz(-90)
	front.At(0, 3, 12).Door(44, 78, 1, timberL, hollow)
	front.At(0, 8, 12).Arch(38, 72, 4, 1, hearth)
	front.At(0, 12, h+6).WarSkull(42, true)
	front.At(-46, 4, 46).Sconce()
	front.At(46, 4, 46).Sconce()
}

// WatchTower: torre de toras com plataforma, telhado de couro e estandarte.
func (p Pen) WatchTower(h float64) {
	const r = 34.0
	for _, x := range []float64{-1, 1} {
		for _, y := range []float64{-1, 1} {
			p.Rod(V{x * r * 1.2, y * r * 1.2, 0}, V{x * r * .84, y * r * .84, h}, 7.4, 6, log)
			p.Rod(V{x * r * .88, y * r * .88, h}, V{x * r * .88, y * r * .88, h + 74}, 5, 4.4, timberL)
		}
	}
	for i := 0; i < 3; i++ { // travas em xis
		z0, z1 := h*(.06+.3*float64(i)), h*(.36+.3*float64(i))
		k0, k1 := r*(1.2-.36*z0/h), r*(1.2-.36*z1/h)
		for _, a := range []float64{0, 90, 180} {
			q := p.Rz(a)
			q.Rod(V{-k0, k0 + 5, z0}, V{k1, k1 + 5, z1}, 3.6, 3.6, timberL)
			q.Rod(V{k0, k0 + 7, z0}, V{-k1, k1 + 7, z1}, 3.6, 3.6, timberL)
			q.At(0, k1+4, z1-4).Box(k1*2+14, 8, 8, timber)
		}
	}
	p.At(0, 0, h).Box(r*2.7, r*2.7, 9, plankL)
	for _, a := range []float64{0, 90, 180, 270} {
		q := p.Rz(a).At(0, r*1.24, h+9)
		for i := 0; i < 7; i++ {
			q.At(float64(i)*13.4-40, 0, 0).Stake(20+6*hash(i, int(a), 4), 6)
		}
		q.At(0, 6, 9).Box(r*2.5, 3, 4, rope)
	}
	p.At(0, 0, h+74).Spire(r*1.75, 62, hideDark, 4)
	p.At(0, 0, h+128).Rod(V{0, 0, 0}, V{0, 0, 44}, 3, 2, timberL)
	p.At(0, 1, h+140).Poly(1.6, cloth("#a32c24", "#a32c24"), [2]float64{0, 0}, [2]float64{46, 12}, [2]float64{0, 26})
	p.At(0, r*1.36, h-70).WarBanner(36, 78)
	p.At(0, 0, h+30).Lit("fire", 130, "#ff9440", .9)
	for i := 0; i < 11; i++ { // escada
		p.At(r*1.36, r*1.0, 10+float64(i)*h/11.5).Box(22, 3, 4, timberL)
	}
	for _, x := range []float64{-10, 10} {
		p.At(r*1.36+x, r*1.0, 0).Box(4, 4, h, timber)
	}
}

// StoneTower: torre redonda de pedra, com espigões, janela acesa e fogo no topo.
func (p Pen) StoneTower(r, h float64) {
	p.Ring(r*1.08, 16, 16, 16, ruddyBig)
	p.Turret(r, h, ruddy)
	for i := 0; i < 9; i++ {
		p.Rz(float64(i)*40+10).At(0, r*1.16, h-2).Rx(-58).Cone(5, .6, 34, bone)
	}
	p.At(0, r*.2, h+16).Cone(12, 20, 13, iron)
	p.At(0, r*.2, h+27).Blaze(38)
	p.At(0, r*1.1, h+42).Lit("fire", 210, "#ff8a38", 1.1)
	p.At(0, r-3, h*.66).Window(17, 34, 1.7, dark, hearth)
	p.At(-r*.5, r*.86-3, h*.4).Rz(30).Window(13, 26, 1.7, dark, hearth)
	p.At(r*.3, r*.97, h*.3).Rz(-14).WarBanner(34, 72)
	p.Vine(r, h*.7)
}

// Vine deixa a hera subir pela torre.
func (p Pen) Vine(r, h float64) {
	p = p.New()
	id := p.S.ID
	for k := 0; k < 4; k++ {
		a := 20 + float64(k)*21 + 90*hash(k, 3, 3)
		for i := 0; i < 46; i++ {
			t := float64(i) / 46
			b := a + 12*math.Sin(t*6+float64(k))
			f := p.Rz(-b+45).At((hash(i, k, 1)-.5)*15*(1.3-t), r+1, h*t*(.6+.4*hash(k, 1, 6)))
			f.Rx(-60).Rz(hash(i, k, 2)*90).Ball(6.4, 4.6, 1.7, mossLeaf)
			p.S.Prims[len(p.S.Prims)-1].ID = id
		}
	}
}

// Gatehouse é o portão da fortaleza: dois pilares de pedra, arco com caveira e a grade erguida.
func (p Pen) Gatehouse() {
	const w, h = 128.0, 176.0
	for _, x := range []float64{-1, 1} {
		q := p.At(x*(w/2+34), 0, 0)
		q.Box(82, 82, 18, ruddyBig)
		q.At(0, 0, 18).Taper(70, 72, 62, 66, h+18, ruddy)
		q.At(0, 0, h+36).Box(78, 78, 12, ruddyBig)
		for _, a := range []float64{0, 90, 180, 270} {
			q.At(0, 0, h+48).Rz(a).At(-22, 32, 0).Box(17, 14, 17, ruddy)
			q.At(0, 0, h+48).Rz(a).At(22, 32, 0).Box(17, 14, 17, ruddy)
		}
		q.At(0, 0, h+48).Cone(9, 16, 12, iron)
		q.At(0, 0, h+58).Blaze(30)
		q.At(0, 34, h+74).Lit("fire", 190, "#ff8a38", 1)
		q.At(0, 36, 76).WarBanner(44, 96)
		for _, s := range []float64{-1, 1} { // presas gigantes
			q.At(s*40, 36, 6).Rz(s*20).Rx(-10).Horn(s*.45, 84, 9)
		}
		q.At(-x*28, 38, 92).Sconce()
	}
	const n = 11 // arco de aduelas
	for i := 0; i < n; i++ {
		a := math.Pi * (float64(i) + .5) / n
		p.At(math.Cos(a)*(w/2+8), 0, h*.5+math.Sin(a)*(w/2+8)).Ry(90-a*180/math.Pi).At(0, 0, -15).Taper(17, 58, 26, 58, 34, ruddyBig)
	}
	for _, x := range []float64{-1, 1} {
		p.At(x*(w/2+4), 0, 0).Box(20, 56, h*.5, ruddyBig)
	}
	p.At(0, 0, h*.5+w/2+18).Box(w+40, 48, 40, ruddy)
	p.At(0, 0, h*.5+w/2+58).Box(w+52, 56, 9, ruddyBig)
	p.At(0, 20, h*.5+w/2+67).Crenels(w+40, 14, 17, ruddy)
	p.At(0, 34, h*.5+w/2-6).WarSkull(72, true)
	for i := 0; i < 7; i++ { // pontas da grade
		x := (float64(i) - 3) * 17
		z := h*.5 + math.Sqrt(math.Max(0, w*w/4-x*x)) - 34
		p.At(x, -6, z).Box(5, 5, 60, spike)
		p.At(x, -6, z).Rx(180).Cone(4.4, .4, 12, spike)
	}
	p.At(0, -6, h*.5+30).Box(w, 4, 5, spike)
}

// OrcForge: telheiro com fornalha, bigorna e armas.
func (p Pen) OrcForge() {
	p.Box(196, 118, 7, ruddyBig)
	for _, x := range []float64{-88, 0, 88} {
		p.At(x, 50, 0).Cone(6.4, 5.4, 104, log)
		p.At(x, -50, 0).Cone(6.4, 5.4, 136, log)
	}
	roof := p.At(0, 0, 122).Rx(-17)
	roof.Box(222, 146, 6, hideRoof)
	for i := 0; i < 6; i++ {
		roof.At(float64(i)*42-105, 0, 6).Rod(V{0, -74, 0}, V{0, 76, 0}, 2.8, 2.8, timberL)
	}
	p.At(0, 54, 98).Box(206, 8, 9, timber)
	p.At(-48, -22, 7).Taper(78, 62, 52, 48, 92, ruddyBig)
	p.At(-48, -22, 99).Taper(46, 42, 34, 32, 84, ruddy)
	p.At(-48, -22, 183).Box(44, 42, 8, ruddyBig)
	p.At(-48, -22, 192).Mark("smoke", 0, "")
	p.At(-48, 5, 14).Arch(42, 46, 14, 1, dark)
	p.At(-48, 9, 15).Arch(32, 38, 12, 1, lava)
	p.At(-48, 34, 34).Lit("light", 150, "#ff7a2a", 1.2)
	p.At(22, 24, 7).Anvil()
	p.At(62, -30, 7).SwordRack(58, 6)
	p.At(80, 34, 7).Barrel(12, 28)
	p.At(-96, 60, 0).Crate(28)
	for i := 0; i < 4; i++ { // machados pendurados
		q := p.At(-64+float64(i)*42, 58, 66)
		q.Rod(V{0, 0, 0}, V{0, 0, 34}, 1.8, 1.8, timberL)
		q.At(0, 0, 4).Poly(2.6, bright, [2]float64{0, 4}, [2]float64{11, -2}, [2]float64{13, 9}, [2]float64{10, 17}, [2]float64{0, 11})
		q.At(0, 0, 4).Poly(2.6, bright, [2]float64{0, 11}, [2]float64{-10, 17}, [2]float64{-13, 9}, [2]float64{-11, -2}, [2]float64{0, 4})
	}
}

// Totem de três caras empilhadas, com asas e chifres.
func (p Pen) Totem(h float64) {
	p.Ring(26, 12, 12, 9, stoneFlat)
	k := h / 3
	for i := 0; i < 3; i++ {
		q := p.At(0, 0, float64(i)*k)
		c := []string{"#8a5a34", "#7a3f30", "#93683a"}[i]
		q.Cone(21, 19, k-3, bark(c))
		q.At(0, 0, k-5).Cone(23, 23, 6, timberL)
		for _, x := range []float64{-1, 1} {
			q.At(x*8.5, 18, k*.6).Ball(4.8, 3.6, 4.4, bone)
			q.At(x*8.5, 21.6, k*.6).Ball(1.9, 2, 2.2, eyeGlow)
			q.At(x*8.5, 18.6, k*.74).Ry(x*-18).Box(14, 6, 4.4, timber)
			q.At(x*7, 20, k*.14).Cone(3, .5, 13, bone)
		}
		q.At(0, 17, k*.13).Box(24, 7, k*.2, hollow)
		q.At(0, 20, k*.38).Taper(7, 8, 4, 4, 11, timberL)
	}
	for _, x := range []float64{-1, 1} {
		p.At(x*17, 0, k*2.72).Horn(x, 50, 6)
		p.At(x*18, 0, k*1.5).Ry(x*62).Taper(14, 5, 30, 4, 54, wood("#8c3a2a", 8, false))
	}
}

// Bonfire: fogueira com caldeirão pendurado.
func (p Pen) Bonfire() {
	p.Ring(32, 13, 11, 11, stoneFlat)
	for i := 0; i < 6; i++ {
		p.Rz(float64(i)*60).Rod(V{0, 26, 3}, V{0, -2, 24}, 4.4, 3.4, deadLog)
	}
	p.At(0, 14, 5).Blaze(30)
	for _, x := range []float64{-1, 1} {
		p.Rod(V{x * 52, 10, 0}, V{x * 42, 0, 92}, 3.6, 3, timberL)
		p.Rod(V{x * 52, -12, 0}, V{x * 42, 0, 92}, 3.6, 3, timberL)
	}
	p.Rod(V{-56, 0, 88}, V{56, 0, 88}, 3, 3, timber)
	p.At(0, 0, 72).Box(1.8, 1.8, 16, iron)
	p.At(0, 0, 28).Cauldron(20, "#9ad63a")
	p.At(0, 34, 26).Lit("fire", 210, "#ff8a38", 1.2)
}

func (p Pen) Pike(h float64) {
	p.Cone(2.8, 2, h, timberL)
	p.At(0, 0, h-9).WarSkull(20, false)
	p.At(0, 0, h-12).Cone(5, 5, 4, rope)
}

// Bones: um montinho de ossos.
func (p Pen) Bones(s float64) {
	for i := 0; i < 7; i++ {
		q := p.At((hash(i, 1, 9)-.5)*s*1.6, (hash(i, 2, 9)-.5)*s, s*.08).Rz(hash(i, 3, 9) * 180)
		q.Rod(V{-s * .3, 0, 0}, V{s * .3, 0, s * .1}, s*.05, s*.05, bone)
		for _, x := range []float64{-1, 1} {
			q.At(x*s*.3, 0, s*.05+x*s*.05).Ball(s*.08, s*.08, s*.07, bone)
		}
	}
	p.At(0, s*.2, 0).Rz(16).WarSkull(s*.5, false)
}

func (p Pen) Cart() {
	p.At(0, 0, 26).Box(92, 46, 5, plankL)
	for _, y := range []float64{-23, 23} {
		p.At(0, y, 30).Box(94, 4, 20, plankOld)
		w := p.At(-14, y*1.24, 22).Rx(90)
		w.At(0, 0, -2.5).Cone(5, 5, 6, iron)
		for i := 0; i < 12; i++ {
			w.Rz(float64(i)*30).At(0, 19, -2).Box(11, 5, 5, timberL)
			if i%2 == 0 {
				w.Rz(float64(i)*30).At(0, 10, -1).Box(3, 18, 3, timberL)
			}
		}
	}
	p.Rod(V{46, 0, 28}, V{92, 0, 6}, 3.4, 2.6, timberL)
	for i := 0; i < 9; i++ {
		p.At(float64(i%4)*20-34+hash(i, 1, 2)*8, float64(i%3)*13-13, 34+float64(i/5)*9).Sack(19 + 5*hash(i, 2, 2))
	}
}

// Bunting: cordão de bandeirinhas entre dois pontos.
func (p Pen) Bunting(a, b V, sag float64) {
	at := func(t float64) V {
		v := a.Lerp(b, t)
		v.Z -= sag * 4 * t * (1 - t)
		return v
	}
	n := int(b.Sub(a).Len() / 17)
	colors := []string{"#b5362a", "#d9b44a", "#4f7d3c", "#c9bfa4"}
	for i := 0; i < n; i++ {
		q, r := at(float64(i)/float64(n)), at(float64(i+1)/float64(n))
		p.Rod(q, r, 1, 1, rope)
		c := colors[i%len(colors)]
		m := q.Lerp(r, .5)
		p.At(m.X, m.Y, m.Z).Poly(1.2, cloth(c, c), [2]float64{-6, 0}, [2]float64{0, -15}, [2]float64{6, 0})
	}
}

func (p Pen) DeadTree(h float64) {
	p.Cone(h*.075, h*.045, h*.5, deadLog)
	var grow func(a V, dir V, l, r float64, n int)
	grow = func(a V, dir V, l, r float64, n int) {
		b := a.Add(dir.Norm().Mul(l))
		p.Rod(a, b, r, r*.62, deadLog)
		if n == 0 {
			return
		}
		for i := 0; i < 3; i++ {
			k := p.S.Grp1() + i
			grow(b, dir.Norm().Add(V{(hash(k, 1, 1) - .5) * 1.9, (hash(k, 2, 1) - .5) * .8, hash(k, 3, 1) * .7}), l*(.6+.2*hash(k, 4, 1)), r*.6, n-1)
		}
	}
	grow(V{0, 0, h * .46}, V{.1, 0, 1}, h*.2, h*.045, 3)
}

// ---------- chão ----------

// cobble devolve a distância à borda e o número da pedra, repetindo a cada n células em x.
func cobble(x, y float64, n int) (edge, id float64) {
	i, j := int(math.Floor(x)), int(math.Floor(y))
	f1, f2 := 9.0, 9.0
	for a := -1; a <= 1; a++ {
		for b := -1; b <= 1; b++ {
			k := ((i+a)%n + n) % n
			cx, cy := float64(i+a)+.2+.6*hash(k, j+b, 61), float64(j+b)+.2+.6*hash(k, j+b, 62)
			if d := math.Hypot(cx-x, cy-y); d < f1 {
				f1, f2, id = d, f1, hash(k, j+b, 63)
			} else if d < f2 {
				f2 = d
			}
		}
	}
	return f2 - f1, id
}

// loop repete um ruído a cada stageW, misturando as pontas.
func loop(x float64, f func(float64) float64) float64 {
	const blend = 260
	x = math.Mod(math.Mod(x, stageW)+stageW, stageW)
	v := f(x)
	if x > stageW-blend {
		k := smooth(0, 1, (x-stageW+blend)/blend)
		v = v*(1-k) + f(x-stageW)*k
	}
	return v
}

var orcStreet = &Mat{Bump: .8, F: func(s *Surf) {
	x, y := s.W.X, s.W.Y*math.Sin(rad(stageEl))/lean
	big := loop(x, func(x float64) float64 { return fbm(x*.012, y*.02, 71) })
	mid := loop(x, func(x float64) float64 { return fbm(x*.05, y*.07, 72) })
	fine := loop(x, func(x float64) float64 { return noise(x*.5, y*.6, 73) })
	s.Col = hex("#8f6240").Lerp(hex("#c0905a"), clamp(big*1.5-.25, 0, 1)).Mul(.66 + .36*mid + .2*fine)
	s.H = fine + mid*4
	if g := smooth(.56, .66, big*.5+mid*.5); g > 0 && math.Abs(y) > 84 { // tufos ralos
		s.Col = s.Col.Lerp(hex("#6b7236").Mul(.6+.6*fine), g*.75)
	}
	half := 74 + 40*(loop(x, func(x float64) float64 { return fbm(x*.017, 3, 74) })-.5)
	e, id := cobble(x/22.5, y/17, stageW*10/225)
	d := math.Abs(y+4) - half + (id-.5)*30
	if d > 0 {
		if d < 16 {
			s.Col = s.Col.Mul(.74 + .26*d/16)
		}
		return
	}
	k := smooth(.02, .24, e)
	c := hex("#a08468").Lerp(hex("#85786f"), smooth(.4, .8, id))
	if id > .9 {
		c = hex("#b8946a")
	}
	worn := loop(x, func(x float64) float64 { return fbm(x*.02, y*.05, 75) }) // manchas de terra em cima das pedras
	stone := vary(c, id, .13).Mul(.6 + .36*mid + .26*fine).Mul(.78 + .42*smooth(.05, .7, e))
	stone = stone.Lerp(hex("#9a6c46").Mul(.7+.4*fine), smooth(.5, .74, worn)*.75)
	s.Col = hex("#5b3d2c").Lerp(stone, k)
	s.H = k*4 + mid*2 + fine*1.2
}}

func streetFloor(o, d V) (float64, Surf, *Mat, bool) {
	at := -o.Z / d.Z
	p := o.Add(d.Mul(at))
	if p.Y < backY {
		return 0, Surf{}, nil, false
	}
	return at, Surf{P: p, N: V{0, 0, 1}, W: p}, orcStreet, true
}

// ---------- composição ----------

func dusk() *Scene {
	return &Scene{Sun: V{-.62, .5, .6}.Norm(), SunCol: V{1.62, 1.12, .74}, Sky: V{.5, .43, .62}}
}

// orcStage monta a rua da fortaleza orc.
func orcStage(out string) {
	marks = nil
	s := dusk()
	s.Ground = streetFloor
	p := Pen{s, World}

	const logs = 128
	for i := 0; i < logs; i++ { // paliçada do fundo
		x := (float64(i) + .5) * stageW / logs
		p.At(x, backY+20+6*hash(i, 1, 5), 0).Stake(84+22*hash(i, 2, 5), 11.6)
		if i%8 == 0 {
			for _, z := range []float64{30, 66} {
				p.At(x+3.5*stageW/logs, backY+34, z).Box(stageW/logs*8, 7, 8, timber)
			}
		}
		if i%16 == 5 {
			p.At(x, backY+36, 0).Pike(126)
		}
	}

	p.At(150, -330, 0).Rz(-14).Tent(92, 176)
	p.At(420, -390, 0).WatchTower(172)
	p.At(720, -330, 0).Gatehouse()
	p.At(1075, -400, 0).StoneTower(52, 262)
	p.At(1210, -420, 0).StoneTower(40, 204)
	p.At(1450, -330, 0).Rz(58).Longhouse(196, 150, 92, 92)
	p.At(1760, -330, 0).Rz(6).OrcForge()
	p.At(2010, -400, 0).WatchTower(186)
	p.At(2250, -345, 0).Rz(120).Longhouse(170, 132, 84, 84)
	p.At(2500, -330, 0).Rz(10).Tent(80, 152)
	p.At(2700, -400, 0).StoneTower(48, 236)

	p.Bunting(V{462, -350, 214}, V{606, -326, 196}, 26)
	p.Bunting(V{838, -326, 196}, V{1026, -372, 226}, 34)
	p.Bunting(V{1254, -390, 190}, V{1420, -300, 176}, 26)
	p.Bunting(V{1866, -330, 130}, V{1970, -366, 178}, 22)
	p.Bunting(V{2054, -366, 178}, V{2200, -330, 164}, 28)

	p.At(300, -226, 0).Totem(142)
	p.At(930, -238, 0).Bonfire()
	p.At(1640, -222, 0).Totem(126)
	p.At(2385, -230, 0).Bonfire()
	p.At(2600, -420, 0).DeadTree(230)
	p.At(1330, -455, 0).DeadTree(210)
	p.At(40, -440, 0).DeadTree(220)
	p.At(1132, -236, 0).Rz(-8).Cart()
	p.At(2130, -222, 0).Rz(12).Cart()

	for _, c := range [][2]float64{{520, -262}, {552, -238}, {1318, -250}, {1905, -250}, {2640, -240}, {2672, -262}} {
		p.At(c[0], c[1], 0).Rz(c[0]).Crate(32)
	}
	p.At(534, -252, 32).Rz(12).Crate(25)
	p.At(2656, -252, 32).Rz(-10).Crate(26)
	for _, c := range [][2]float64{{490, -246}, {1026, -270}, {1292, -236}, {1348, -230}, {1880, -226}, {2316, -262}, {2574, -236}} {
		p.At(c[0], c[1], 0).Barrel(14, 34)
	}
	for _, x := range []float64{244, 596, 852, 1545, 1960, 2450, 2790} {
		p.At(x, -206, 0).Torch(84)
	}
	for _, x := range []float64{396, 1250, 1592, 2060, 2740} {
		p.At(x, -216, 0).Pike(78)
	}
	for _, c := range [][3]float64{{840, 296, 30}, {1700, 318, 34}, {2540, 300, 30}, {1290, -190, 24}, {60, 318, 26}} {
		p.At(c[0], c[1], 0).Bones(c[2])
	}
	for i := 0; i < 90; i++ { // pedras e mato soltos nas beiras
		x, y := 30+hash(i, 1, 80)*(stageW-60), 268+150*hash(i, 2, 80)
		if i%2 == 0 {
			y = -196 - 60*hash(i, 2, 81)
		}
		switch {
		case i%5 == 0:
			p.At(x, y, 0).Boulder(9 + 15*hash(i, 3, 80))
		default:
			for k := 0; k < 3; k++ {
				p.At(x+float64(k)*9, y+hash(i, k, 82)*30, 0).Tuft(11 + 9*hash(i, k, 83))
			}
		}
	}
	for _, x := range []float64{205, 660, 1010, 1500, 1980, 2210, 2780} {
		p.At(x, -286, 0).Bush(24+10*hash(int(x), 1, 1), "")
	}

	s.Build()
	shot := Shot{W: stageW, H: stageH, El: stageEl, SS: 2, Scale: 1, AO: 34, AOAmt: .8, Oy: -streetY}
	px := s.Render(shot)
	Ink(px, stageW, stageH, 9, .82)
	haze := V{.62, .34, .36}
	base := px[(stageH-1)*stageW].Depth
	for i := range px { // o fundo perde contraste
		if q := &px[i]; q.A > 0 {
			k := clamp((q.Depth-base-560)/1100, 0, .3)
			q.Col = q.Col.Lerp(haze.Mul(q.A), k)
		}
	}
	save(px, stageW, stageH, out+"/orcs-perto.png")
	saveMarks(out + "/orcs-luzes.json")
}

// saveMarks grava onde ficam as chamas, as luzes e a fumaça, em pontos da imagem.
func saveMarks(path string) {
	type spot struct {
		Kind    string
		X, Y, R int
		Color   string
	}
	se, ce := math.Sincos(rad(stageEl))
	spots := []spot{}
	for _, m := range marks {
		spots = append(spots, spot{m.Kind, int(m.P.X), int(m.P.Y*se-m.P.Z*ce) + streetY, int(m.R), m.Color})
	}
	text, err := json.Marshal(spots)
	if err != nil {
		panic(err)
	}
	if err := os.WriteFile(path, text, 0o644); err != nil {
		panic(err)
	}
}

// orcFar é a cidadela no horizonte, já com a cor da névoa.
func orcFar(out string) {
	s := dusk()
	p := Pen{s, World}
	tower := func(x, y, r, h float64, roof bool) {
		q := p.At(x, y, 0)
		q.Turret(r, h, ruddyBig)
		if roof {
			q.At(0, 0, h+15).Spire(r*1.2, r*2.7, hideDark, 8)
			q.At(0, 0, h+15+r*2.5).Rod(V{}, V{0, 0, 40}, 2.4, 1.4, timber)
			q.At(0, 0, h+28+r*2.5).Poly(1.6, paint, [2]float64{0, 0}, [2]float64{34, 9}, [2]float64{0, 20})
		} else {
			for i := 0; i < 8; i++ {
				q.Rz(float64(i)*45).At(0, r*1.1, h).Rx(-50).Cone(6, .6, 40, bone)
			}
		}
		for i := 0; i < 3; i++ {
			q.At((hash(int(x), i, 1)-.5)*r, r-2, h*(.3+.22*float64(i))).Window(11, 22, 1.7, dark, hearth)
		}
	}
	wall := func(x, y, l, h float64) {
		p.At(x, y, 0).Box(l, 34, h, ruddyBig)
		p.At(x, y+14, h).Crenels(l, 9, 16, ruddy)
	}
	// castelo principal
	const c = 2050.0
	wall(c, -80, 520, 130)
	wall(c, -190, 330, 215)
	tower(c-240, -60, 40, 195, true)
	tower(c+240, -60, 40, 180, true)
	tower(c-120, -170, 34, 270, true)
	tower(c+120, -170, 38, 300, false)
	tower(c, -260, 52, 330, true)
	p.At(c, -58, 0).Arch(96, 112, 12, 1, hollow)
	p.At(c, -56, 118).WarSkull(80, true)
	// postos menores
	wall(760, -120, 420, 96)
	tower(550, -110, 32, 158, false)
	tower(970, -110, 36, 200, true)
	tower(3350, -130, 38, 236, true)
	tower(3460, -110, 30, 160, false)
	for i := 0; i < 15; i++ {
		x := 90 + float64(i)*250 + 90*hash(i, 4, 4)
		if math.Abs(x-c) < 300 {
			continue
		}
		q := p.At(x, 10, 0)
		h := 100 + 40*hash(i, 2, 1)
		q.Spire(54+14*hash(i, 1, 1), h, hideRoof, 8)
		q.At(0, 0, h*.94).Rod(V{-8, 0, 0}, V{10, 0, 40}, 3, 2, timberL)
	}
	const pines = 62
	for i := 0; i < pines; i++ {
		x := (float64(i) + .5) * farW / farScale / pines
		p.At(x+20*(hash(i, 1, 3)-.5), 60+60*hash(i, 2, 3), -50).Pine(70 + 56*hash(i, 3, 3)*hash(i, 6, 3))
	}
	s.Build()
	px := s.Render(Shot{W: farW, H: farH, El: 5, SS: 3, Scale: farScale, AO: 34, AOAmt: .7, Oy: -(farH - 26) / farScale})
	Ink(px, farW, farH, 14, .5)
	haze := V{.47, .2, .33}
	for i := range px {
		if q := &px[i]; q.A > 0 {
			k := .4 + .4*smooth(farH*.45, farH, float64(i/farW))
			q.Col = q.Col.Lerp(haze.Mul(q.A), k)
		}
	}
	save(px, farW, farH, out+"/orcs-longe.png")
}
