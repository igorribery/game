package main

import "math"

var (
	grassGreen = [2]V{hex("#4a7a30"), hex("#9cbf52")}
	grassTone  = grassGreen // cada cenário da luta pode trocar
	oakLeaf    = leaves("#1c4524", "#6f9a3c", .45)
	oakCore    = flat("#17351c")
	pineLeaf   = leaves("#123a2c", "#3f7d4c", .4)
	pineCore   = flat("#0f2a22")
	goldLeaf   = leaves("#8a4a16", "#e8a83a", .5)
	goldCore   = flat("#5a3012")
	bushLeaf   = leaves("#24562a", "#86b444", .5)
	grassLeaf  = &Mat{Leaf: true, Through: 1.2, NoLine: true, F: func(s *Surf) {
		s.Col = grassTone[0].Lerp(grassTone[1], clamp(hash(s.Seed, 1, 1)*.6+s.P.Z*.03, 0, 1))
	}}
)

// Clump cobre uma bola escura com folhas voltadas para fora.
func (p Pen) Clump(r float64, n int, leaf, core *Mat) {
	p = p.New()
	id := p.S.ID
	p.Ball(r*.86, r*.86, r*.78, core)
	p.S.Prims[len(p.S.Prims)-1].ID = id
	for i := 0; i < n; i++ {
		z := 1 - 1.7*(float64(i)+.5)/float64(n)
		a := float64(i)*2.39996 + hash(i, p.S.Grp1(), 1)
		q := math.Sqrt(math.Max(0, 1-z*z))
		d := V{q * math.Cos(a), q * math.Sin(a), z * .9}
		k := r * (.86 + .2*hash(i, 5, p.S.Grp1()))
		f := p.At(d.X*k, d.Y*k, d.Z*k).Rz(a * 180 / math.Pi).Ry(math.Acos(clamp(z, -1, 1))*180/math.Pi*.8 + hash(i, 7, 3)*30)
		l := r*.1 + 1.9
		f.Ball(l*1.15, l*.8, l*.34, leaf)
		p.S.Prims[len(p.S.Prims)-1].ID = id
	}
}
func (s *Scene) Grp1() int { return (len(s.Prims) + s.Skip) % 9973 }

func (p Pen) Oak(size float64, leaf, core *Mat) {
	h := size * .62
	p.Cone(size*.15, size*.09, h, barkMat)
	for i := 0; i < 5; i++ {
		a := float64(i)*72 + 20
		p.Rz(a).Rod(V{0, size * .05, size * .12}, V{0, size * .26, 0}, size*.055, size*.02, barkMat)
		p.Rz(a+30).Rod(V{0, 0, h * .7}, V{0, size * .36, h * 1.15}, size*.05, size*.03, barkMat)
	}
	turn := hash(p.S.Grp1(), 1, 2) * 360
	p = p.Rz(turn)
	for i := 0; i < 6; i++ {
		s, c := math.Sincos(rad(float64(i) * 60))
		p.At(c*size*.36, s*size*.36, h*1.12+size*.07*hash(i, 3, p.S.Grp1())).Clump(size*.29, 150, leaf, core)
	}
	for i := 0; i < 3; i++ {
		s, c := math.Sincos(rad(float64(i)*120 + 30))
		p.At(c*size*.2, s*size*.2, h*1.5).Clump(size*.27, 130, leaf, core)
	}
	p.At(0, 0, h*1.82).Clump(size*.22, 100, leaf, core)
}
func (p Pen) Pine(size float64) {
	p.Cone(size*.07, size*.05, size*.3, barkMat)
	const tiers = 8
	turn := hash(p.S.Grp1(), 4, 2) * 360
	for t := 0; t < tiers; t++ {
		k := float64(t) / (tiers - 1)
		z, r := size*(.2+1.05*k), size*(.4*(1-k)+.06)
		q := p.At(0, 0, z).Rz(turn + float64(t)*17).New()
		id := p.S.ID
		q.Cone(r*.72, r*.12, size*.26, pineCore)
		n := int(9 + 9*(1-k))
		for i := 0; i < n; i++ {
			f := q.Rz(360/float64(n)*float64(i)).At(0, r*.62, size*.05).Rx(-34 - 12*hash(i, t, 5))
			f.Ball(r*2.5/float64(n)+1.4, r*.46, size*.028, pineLeaf)
		}
		for j := len(p.S.Prims) - n - 1; j < len(p.S.Prims); j++ {
			p.S.Prims[j].ID = id
		}
	}
	p.At(0, 0, size*1.28).Cone(size*.05, .3, size*.16, pineLeaf)
}
func (p Pen) Bush(r float64, flower string) {
	p.At(-r*.4, 0, r*.5).Clump(r*.62, 70, bushLeaf, oakCore)
	p.At(r*.42, r*.1, r*.46).Clump(r*.56, 64, bushLeaf, oakCore)
	p.At(0, -r*.1, r*.72).Clump(r*.55, 64, bushLeaf, oakCore)
	if flower == "" {
		return
	}
	m := &Mat{Leaf: true, F: flat(flower).F}
	for i := 0; i < 16; i++ {
		a := float64(i) * 2.4
		q := math.Sqrt(hash(i, 2, 8))
		p.At(math.Cos(a)*r*.9*q, math.Sin(a)*r*.45*q+r*.3, r*(1.25-.75*q)).Ball(2.4, 2.4, 2.1, m)
	}
}
func (p Pen) Tuft(s float64) {
	for i := 0; i < 4; i++ {
		a := hash(i, p.S.Grp1(), 1) * 360
		p.Rz(a).At(0, s*.1, 0).Rx(-14-22*hash(i, 3, 1)).Cone(s*.13, .1, s*(.7+.6*hash(i, 9, p.S.Grp1())), grassLeaf)
	}
}
func (p Pen) Flower(c string) {
	p.Cone(.6, .5, 7, grassLeaf)
	p.At(0, 0, 8).Ball(2.5, 2.5, 1.6, &Mat{Leaf: true, NoLine: true, F: flat(c).F})
	p.At(0, 0, 9).Ball(1, 1, 1, &Mat{Leaf: true, NoLine: true, F: flat("#f2c144").F})
}
func (p Pen) Rock(r float64) {
	p.At(0, 0, r*.2).Field(V{r * 1.2, r * 1.2, r}, stoneFlat, func(q V) float64 {
		n := fbm(q.X/r*1.6+9, q.Y/r*1.6+q.Z/r, 17) * r * .5
		k := V{q.X / r, q.Y / (r * .8), q.Z / (r * .66)}.Len()
		return ((k-1)*r*.66 + n) * .6
	})
}

// Boulder é a mesma pedra feita de planos, barata para espalhar.
func (p Pen) Boulder(r float64) {
	pl := []Plane{{V{0, 0, -1}, 0}, {V{0, 0, 1}, r * .8}}
	seed := p.S.Grp1()
	for i := 0; i < 9; i++ {
		a := float64(i) * .7
		n := V{math.Cos(a), math.Sin(a), .15 + .9*hash(i, 1, seed)}.Norm()
		pl = append(pl, Plane{n, r * (.72 + .28*hash(i, 2, seed))})
	}
	p.New().convex(stoneFlat, V{-r * 1.4, -r * 1.4, 0}, V{r * 1.4, r * 1.4, r}, V{r, r, r}, pl)
}
func (p Pen) Lamp() {
	p.Box(15, 15, 7, grey)
	p.At(0, 0, 7).Cone(5, 3, 12, iron)
	p.At(0, 0, 19).Cone(2.6, 2.3, 68, iron)
	p.At(0, 0, 60).Cone(4, 4, 3, iron)
	p.At(0, 0, 87).Taper(7, 7, 13, 13, 4, iron)
	p.At(0, 0, 91).Taper(10, 10, 13, 13, 16, amber)
	for _, a := range []float64{45, 135, 225, 315} {
		p.At(0, 0, 91).Rz(a).Rod(V{0, 7, 0}, V{0, 9, 16}, .9, .9, iron)
	}
	p.At(0, 0, 107).Taper(18, 18, 3, 3, 9, iron)
	p.At(0, 0, 116).Ball(2.4, 2.4, 3, gold)
	p.At(0, 0, 98).Lit("night", 130, "#ffc05a", .3)
}
func (p Pen) Bench() {
	for _, x := range []float64{-24, 24} {
		p.At(x, 0, 0).Box(5, 20, 16, grey)
	}
	for _, y := range []float64{-6, 1, 8} {
		p.At(0, y, 16).Box(62, 6, 3.4, timberL)
	}
	for _, z := range []float64{24, 32} {
		p.At(0, -11, z).Rx(8).Box(62, 3, 6, timberL)
	}
	for _, x := range []float64{-22, 22} {
		p.At(x, -10, 16).Rx(8).Box(4, 4, 22, iron)
	}
}

var (
	waterJet = &Mat{Ghost: true, NoLine: true, F: func(s *Surf) { s.Col, s.Em = hex("#bfeaff").Mul(.7), hex("#8fdcff").Mul(.45) }}
	pool     = &Mat{Bump: .3, F: func(s *Surf) {
		r := math.Hypot(s.P.X, s.P.Y)
		n := fbm(s.P.X*.12, s.P.Y*.12, 8)
		s.Col = hex("#2f8fc4").Mul(.8 + .5*n)
		s.H = math.Sin(r*.55)*1.2 + n
		if w := math.Sin(r*.5 + n*5); w > .8 {
			s.Col = hex("#a8e4f8")
		}
		s.Gloss = .5
	}}
)

func (p Pen) Fountain() {
	p.Ring(82, 26, 6, 26, pale)
	p.Ring(70, 13, 26, 22, greyBig)
	p.At(0, 0, 26).Ring(70, 17, 5, 22, pale)
	p.At(0, 0, 0).Cone(66, 66, 17, pool)
	p.Cone(20, 13, 34, grey)
	p.At(0, 0, 34).Cone(13, 38, 11, pale)
	p.At(0, 0, 45).Ring(36, 6, 4, 18, pale)
	p.At(0, 0, 45).Cone(34, 34, 1.6, pool)
	p.At(0, 0, 44).Cone(9, 7, 26, grey)
	p.At(0, 0, 70).Cone(7, 20, 7, pale)
	p.At(0, 0, 77).Cone(18, 18, 1, pool)
	p.At(0, 0, 76).Cone(4, 3, 14, gold)
	for i := 0; i < 10; i++ { // jatos em arco
		q := p.Rz(float64(i) * 36)
		for k := 0; k < 9; k++ {
			a, b := float64(k)/9, float64(k+1)/9
			at := func(t float64) V { return V{0, 38 + 20*t, 47 + 12*t - 42*t*t} }
			q.Rod(at(a), at(b), 1.7, 1.7, waterJet)
		}
	}
	for i := 0; i < 7; i++ {
		q := p.Rz(float64(i)*51 + 12)
		for k := 0; k < 7; k++ {
			a, b := float64(k)/7, float64(k+1)/7
			at := func(t float64) V { return V{0, 4 + 24*t, 88 + 22*t - 62*t*t} }
			q.Rod(at(a), at(b), 1.5, 1.5, waterJet)
		}
	}
	p.At(0, 0, 60).Lit("light", 90, "#8fe9ff", .25)
}
