package main

import "math"

// Materiais procedurais: a cor e o relevo de cada ponto saem da posição dele na forma.

// face devolve as duas coordenadas do ponto na face que ele ocupa.
func face(s *Surf) (u, v float64) {
	a, b, c := math.Abs(s.N.X), math.Abs(s.N.Y), math.Abs(s.N.Z)
	switch {
	case c >= a && c >= b:
		return s.P.X, s.P.Y
	case b >= a:
		return s.P.X, s.P.Z
	}
	return s.P.Y, s.P.Z
}
func vary(c V, h, amount float64) V { return c.Mul(1 + (h-.5)*2*amount) }

func flat(c string) *Mat { k := hex(c); return &Mat{F: func(s *Surf) { s.Col = k }} }

// blocks: pedras ou tijolos em fiadas, com rejunte fundo.
func blocks(c string, w, h, gap, amount float64) *Mat {
	k, mortar := hex(c), hex(c).Mul(.34)
	return &Mat{Bump: .9, F: func(s *Surf) {
		u, v := face(s)
		r := math.Floor(v / h)
		off := hash(int(r), 3, 1) * w
		col := math.Floor((u + off) / w)
		fu, fv := (u+off)/w-col, v/h-r
		d := math.Min(math.Min(fu, 1-fu)*w, math.Min(fv, 1-fv)*h)
		id := hash(int(col), int(r), s.Seed%7)
		e := smooth(gap*.3, gap*1.4, d+noise(u*.35, v*.35, 4)*.8-.4)
		grain := fbm(u*.22, v*.22, 11)
		tone := vary(k, id, amount).Mul(.82 + .36*grain)
		tone = tone.Mul(1 + .16*smooth(.55, 1, fv) - .14*smooth(.6, 1, 1-fv))
		if id > .86 {
			tone = tone.Times(V{1.05, .96, .8})
		}
		s.Col, s.H = mortar.Lerp(tone, e), e*1.6+grain*1.1
	}}
}

func plaster(c string) *Mat {
	k := hex(c)
	return &Mat{Bump: .5, F: func(s *Surf) {
		u, v := face(s)
		g := fbm(u*.07, v*.07, 21)
		f := fbm(u*.4, v*.4, 22)
		s.Col = k.Mul(.72 + .4*g + .14*f)
		if patch := fbm(u*.045+9, v*.06, 31); patch > .66 { // reboco caído mostra a pedra
			b, id := voronoi(u*.09, v*.13, 5)
			s.Col = hex("#8b7f6c").Mul((.55 + .6*id) * (.4 + .6*smooth(.02, .16, b)))
		}
		s.H = f
	}}
}

// wood: tábuas de largura w. `along` diz se a tábua corre em u.
func wood(c string, w float64, along bool) *Mat {
	k := hex(c)
	return &Mat{Bump: .8, F: func(s *Surf) {
		u, v := face(s)
		if along {
			u, v = v, u
		}
		b := math.Floor(u / w)
		f := u/w - b
		id := hash(int(b), s.Seed%13, 2)
		grain := noise(u*.9, v*.05+id*50, 5)*.6 + noise(u*2.2, v*.12+id*30, 6)*.4
		knot := smooth(.8, .95, noise(u*.16+id*9, v*.035+id*20, 8))
		e := smooth(.02, .11, math.Min(f, 1-f))
		s.Col = vary(k, id, .22).Mul((.62 + .62*grain) * (.3 + .7*e) * (1 - .4*knot))
		s.H = e*1.5 + grain*.7
	}}
}

// beam: viga com veio no lado comprido.
func beam(c string) *Mat {
	k := hex(c)
	return &Mat{Bump: .7, F: func(s *Surf) {
		p, l := s.P, s.Size
		g, a := p.X+p.Y*1.3, p.Z
		if l.X > l.Y && l.X > l.Z {
			g, a = p.Y+p.Z*1.3, p.X
		} else if l.Y > l.Z {
			g, a = p.X+p.Z*1.3, p.Y
		}
		n := noise(g*.7, a*.06+float64(s.Seed%17), 5)*.6 + noise(g*1.7, a*.13, 6)*.4
		s.Col, s.H = vary(k, hash(s.Seed, 1, 1), .12).Mul(.6+.7*n), n*1.4
	}}
}

// shingles: telhas em fiadas ao longo da queda (y da peça).
func shingles(c string, w, h float64, round bool) *Mat {
	k := hex(c)
	return &Mat{Bump: 1.1, F: func(s *Surf) {
		u, v := s.P.X, s.P.Y
		if math.Abs(s.N.Z) < .6 {
			s.Col = k.Mul(.45)
			return
		}
		r := math.Floor(v / h)
		fv := v/h - r
		off := math.Mod(r, 2)*w*.5 + hash(int(r), 1, 4)*3
		c := math.Floor((u + off) / w)
		fu := (u+off)/w - c
		id := hash(int(c), int(r), 9)
		side := smooth(.0, .1, math.Min(fu, 1-fu))
		edge := 1.0
		if round {
			q := math.Hypot((fu-.5)*1.1, math.Max(0, fv-.45)*.95)
			edge = 1 - smooth(.46, .56, q)
		}
		g := fbm(u*.3, v*.3, 13)
		body := vary(k, id, .26).Mul(.72 + .3*g)
		body = body.Mul((.62 + .5*smooth(0, .8, fv)) * (.45 + .55*side) * (1 + .22*smooth(.78, .97, fv)))
		s.Col = k.Mul(.22).Lerp(body, edge)
		s.H = fv*3*edge + side + g*.6
	}}
}

func thatch(c string) *Mat {
	k := hex(c)
	return &Mat{Bump: 1, F: func(s *Surf) {
		u, v := s.P.X, s.P.Y
		n := noise(u*.8, v*.06, 3)*.6 + noise(u*1.9, v*.12, 4)*.4
		row := math.Mod(v+noise(u*.12, 1, 7)*8+400, 26) / 26
		s.Col = k.Mul((.45 + .85*n) * (.68 + .4*row))
		s.H = n*2 + row*2
	}}
}

// steel: metal que reflete um céu de estúdio.
func steel(c string, gloss float64) *Mat {
	k := hex(c)
	return &Mat{Bump: .25, F: func(s *Surf) {
		u, v := face(s)
		g := fbm(u*.3, v*.3, 41)
		r := .45 + .55*smooth(-.5, .9, s.N.Z*.7-s.N.X*.5+s.N.Y*.2)
		s.Col, s.Gloss, s.H = k.Mul(r*(.86+.24*g)), gloss, g
	}}
}
func glow(c string, power float64) *Mat {
	k := hex(c)
	return &Mat{Ghost: true, F: func(s *Surf) { s.Col, s.Em = k.Mul(.3), k.Mul(power) }}
}

// glass: vitral aceso com chumbo em losango.
func glass(c, d string, cell, power float64) *Mat {
	a, b := hex(c), hex(d)
	return &Mat{NoLine: false, F: func(s *Surf) {
		u, v := face(s)
		p, q := (u+v*.62)/cell, (u-v*.62)/cell
		i, j := math.Floor(p), math.Floor(q)
		e := math.Min(math.Min(p-i, 1-p+i), math.Min(q-j, 1-q+j))
		k := a.Lerp(b, hash(int(i), int(j), 5))
		m := smooth(.05, .16, e)
		s.Col, s.Em = k.Mul(.35*m+.02), k.Mul(power*m)
	}}
}
func crystal(c string, power float64) *Mat {
	k := hex(c)
	return &Mat{F: func(s *Surf) {
		f := .35 + .65*math.Abs(s.N.X*.8+s.N.Z*.45)
		s.Col, s.Em, s.Gloss = k.Mul(.7), k.Mul(power*f), .9
	}}
}
func cloth(c, trim string) *Mat {
	k, t := hex(c), hex(trim)
	return &Mat{Bump: .4, F: func(s *Surf) {
		fold := math.Sin(s.P.X*.45) * .5
		s.Col, s.H = k.Mul(.95+.25*fold), fold*1.5
		if s.Size.Z > 0 && (math.Abs(s.P.X) > s.Size.X/2-2.2 || math.Abs(s.P.Z-s.Size.Z/2) > s.Size.Z/2-2.6) {
			s.Col = t
		}
	}}
}
func leaves(dark, light string, spread float64) *Mat {
	a, b := hex(dark), hex(light)
	return &Mat{Leaf: true, Through: .9, F: func(s *Surf) {
		h := hash(s.Seed, 2, 3)
		s.Col = a.Lerp(b, clamp(h*spread+.25+.35*s.N.Z, 0, 1))
	}}
}
func bark(c string) *Mat {
	k := hex(c)
	return &Mat{Bump: .9, F: func(s *Surf) {
		a := math.Atan2(s.P.Y, s.P.X) * 5
		n := noise(a, s.P.Z*.06, 4)*.6 + noise(a*2.3, s.P.Z*.14, 5)*.4
		s.Col, s.H = k.Mul(.45+.95*n), n*2.4
	}}
}
func rock(c string) *Mat {
	k := hex(c)
	return &Mat{Bump: .9, F: func(s *Surf) {
		n := fbm(s.P.X*.16+s.P.Z*.1, s.P.Y*.16+s.P.Z*.12, s.Seed)
		s.Col, s.H = k.Mul(.6+.75*n), n*4
		if s.N.Z > .55 && n > .52 {
			s.Col = hex("#5f7a3a").Mul(.6 + .5*n)
		}
	}}
}

var (
	grey      = blocks("#a09d96", 25, 13, 1.5, .2)
	greyBig   = blocks("#96958f", 34, 18, 1.8, .2)
	pale      = blocks("#c9c0ac", 24, 13, 1.3, .13)
	dark      = blocks("#6d6c72", 22, 12, 1.5, .22)
	brick     = blocks("#a9573c", 13, 6.5, 1.1, .26)
	cream     = plaster("#d9c8a2")
	plank     = wood("#8a5c34", 11, false)
	plankL    = wood("#96683c", 11, true)
	plankOld  = wood("#7b6246", 10, false)
	doorWood  = wood("#74451f", 9, false)
	timber    = beam("#5d3a20")
	timberL   = beam("#916338")
	log       = bark("#7a5131")
	iron      = steel("#5d636f", .5)
	bright    = steel("#c2ccd8", 1.1)
	gold      = steel("#e2ac45", 1)
	copper    = steel("#c0713a", .8)
	blueTile  = shingles("#3f6b9c", 13, 12, false)
	deepBlue  = shingles("#31558a", 13, 12, false)
	redTile   = shingles("#a84a30", 13, 12, true)
	violet    = shingles("#7449a0", 12, 12, true)
	woodTile  = shingles("#8d6238", 12, 15, false)
	straw     = thatch("#cfa24a")
	black     = flat("#15120f")
	stoneFlat = rock("#93918a")
	barkMat   = bark("#6b472c")
	warmGlass = glass("#ffd36a", "#ff9c3a", 7, .95)
	holyGlass = glass("#ffe08a", "#6ab8ff", 7, .9)
	pinkGlass = glass("#ffb0e8", "#a45cff", 7, .95)
	amber     = glow("#ffb84a", 1.25)
	flame     = glow("#ff7a1f", 1.5)
	flameTop  = glow("#ffe07a", 1.7)
	lava      = &Mat{Ghost: true, F: func(s *Surf) {
		n := fbm(s.P.X*.16, (s.P.Y+s.P.Z)*.16, 3)
		s.Em = hex("#ff5a14").Lerp(hex("#ffe27a"), smooth(.35, .7, n)).Mul(1.35)
	}}
)
