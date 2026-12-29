package main

import (
	"image"
	"math"
	"path/filepath"
	"sync"
)

// Armas de treino, uma por maestria, no feitio da arma da vocação. Quem luta com cajado ou cetro usa um cabo curto com o
// símbolo da maestria na ponta; o Guerreiro, o Arqueiro e o Besteiro usam espada, escudo, arco e besta. O tamanho dá o enfeite.

// wandRows são as linhas da folha, na ordem de WAND_IDS em shared/catalog.ts: a maestria, a vocação dona dela e a cor.
var wandRows = [][3]string{
	{"attack", "warrior", "#7fb4ff"},
	{"resistance", "warrior", "#ff9be0"},
	{"healing", "priest", "#ffe08a"},
	{"blessing", "priest", "#fff3c4"},
	{"fire", "mage", "#ff7a2b"},
	{"lightning", "mage", "#ffe63c"},
	{"ice", "druid", "#8fe4ff"},
	{"earth", "druid", "#6fe06a"},
	{"dark", "warlock", "#b05cff"},
	{"lifesteal", "warlock", "#e8203a"},
	{"bow", "archer", "#5fe0c0"},
	{"holy", "archer", "#ffe58a"},
	{"crossbow", "arbalist", "#ffd23c"},
	{"penetration", "arbalist", "#ff8a4a"},
}

// wandTier é a raridade que empresta o metal a cada tamanho.
var wandTier = [3]int{0, 2, 3}

func wandKit(row [3]string, size int) *kit {
	shape := size * 2
	if arms[row[0]] != nil {
		shape = size + 1
	}
	k := newKit(row[1], "", shape, wandTier[size])
	k.gem = crystal(row[2], [3]float64{.35, .65, .95}[size])
	return k
}

func wand(p Pen, k *kit, skill string, size int) {
	if draw := arms[skill]; draw != nil {
		draw(p, k, float64(size))
		return
	}
	p = p.Ry(38)
	n := float64(size)
	base := -25 - 3*n
	p.At(0, 0, base).Cone(2.6, 2, 12-base, k.wood)
	p.At(0, 0, base+1).Cone(3.3, 3.1, 14, k.hide)
	for i := 0; i < 4; i++ { // tiras do cabo
		p.At(0, 0, base+2.5+float64(i)*3.6).Cone(3.6, 3.6, 1, k.trim)
	}
	p.At(0, 0, base-1).Ball(3.6, 3.6, 3.4, k.trim)
	for i := 0; i <= size; i++ {
		p.At(0, 0, base+18+float64(i)*5).Cone(3.3, 3.3, 1.8, k.metal)
	}
	if size == 2 { // fio de luz enrolado no cabo
		p.Tube(.8, .8, k.gem, V{3, 0, -12}, V{0, 3.4, -8}, V{-3, 0, -4}, V{0, -3.4, 0}, V{3, 0, 4}, V{0, 3.4, 8})
	}
	wandHeads[skill](p.At(0, 0, 12), k, n)
}

var wandHeads = map[string]func(Pen, *kit, float64){
	// cruz dentro de um aro de luz
	"healing": func(p Pen, k *kit, n float64) {
		c := p.At(0, 0, 12)
		c.Hoop(10+n, 1.5+.2*n, k.trim)
		c.At(0, 0, -9).Box(4, 3.4, 19+2*n, k.metal)
		c.At(0, 0, 1).Box(15+n, 3.4, 4, k.metal)
		c.At(0, 2, 2.6).Jewel(3.4+.4*n, k)
		if n == 2 {
			for i := 0; i < 5; i++ {
				c.Ry(float64(i)*36-72).At(0, 0, 13).Spike(1.8, 6, k.gem)
			}
		}
	},
	// chama
	"fire": func(p Pen, k *kit, n float64) {
		p.Cone(3, 6.5, 5, k.trim)
		p.At(0, 0, 3).Puff([]P2{{0, 0}, {8 + n, 5}, {8, 13}, {4, 16}, {4, 24 + 3*n}, {-2, 18}, {-8 - n, 11}, {-7, 3}}, true, 6, 4, k.gem, nil, 0)
		p.At(0, 3, 5).Puff([]P2{{0, 0}, {4, 4}, {1, 12 + n}, {-4, 5}}, true, 3, 2.4, glow("#ffe9a0", .9), nil, 0)
		if n > 0 {
			p.Both(func(q Pen) { q.Tube(1.7, .4, k.trim, V{4, 0, 3}, V{11 + n, 0, 6}, V{11 + n, 0, 14 + 2*n}) })
		}
	},
	// broto torcido com folhas
	"earth": func(p Pen, k *kit, n float64) {
		p.Tube(2.2, 1, k.wood, V{0, 0, -2}, V{5, 0, 4}, V{9, 0, 12}, V{3, 0, 20}, V{-5, 0, 16}, V{-3, 0, 10})
		p.Tube(1.8, .7, k.wood, V{0, 0, 0}, V{-6, 0, 3}, V{-11, 0, 9})
		p.At(1, 2, 12).Ball(4+.6*n, 4, 4+.6*n, k.gem)
		leaf := plate(hex("#5fae45"), .2)
		for i, at := range [][3]float64{{-11, 8, -40}, {9, 12, 60}, {3, 20, 10}, {-6, 17, -60}, {5, 3, 95}} {
			if float64(i) < 3+n {
				p.At(at[0], 1.5, at[1]).Ry(at[2]).Leaf(8+n, leaf)
			}
		}
	},
	// caveira pequena com chifres
	"dark": func(p Pen, k *kit, n float64) {
		p.At(0, 0, -1).Cone(2.4, 5, 5, k.trim)
		p.At(0, 0, 10).Skull(7.4+.5*n, k)
		p.At(0, 0, 13).Both(func(q Pen) { q.Tube(2.1, .4, k.dark, V{5, 0, 0}, V{11 + n, 0, 2}, V{11, 0, 11 + 2*n}) })
		if n > 0 {
			for i := -1.0; i <= 1; i++ {
				p.At(i*4, -1, 16).Ry(i*16).Cone(2.6, .2, 9+2*n, k.gem)
			}
		}
	},
	// estrela com asas e auréola
	"blessing": func(p Pen, k *kit, n float64) {
		c := p.At(0, 0, 11)
		star := make([]P2, 10)
		for i := range star {
			r := []float64{11 + n, 4.6}[i%2]
			star[i] = P2{r * math.Sin(float64(i)*math.Pi/5), r * math.Cos(float64(i)*math.Pi/5)}
		}
		c.At(0, 2, 0).Puff(star, false, 3.5, 3, k.gem, k.trim, 1)
		p.At(0, -1, 4).Both(func(q Pen) { q.Wing(13+2*n, int(2+n), plate(hex("#f4f0e2"), .2)) })
		if n == 2 {
			c.At(0, 0, 1).Hoop(15, 1, k.trim)
		}
	},
	// raio entre duas hastes
	"lightning": func(p Pen, k *kit, n float64) {
		p.Cone(3, 6, 4, k.trim)
		p.At(0, 2, 2).Puff([]P2{{4, 26 + 2*n}, {-7, 11}, {-1, 11}, {-4, 0}, {8, 15}, {2, 15}}, false, 2.5, 3, k.gem, nil, 0)
		p.Both(func(q Pen) { q.Tube(1.9, .5, k.metal, V{4, 0, 2}, V{11 + n, 0, 6}, V{12 + n, 0, 15 + 2*n}) })
	},
	// cristais de gelo
	"ice": func(p Pen, k *kit, n float64) {
		p.Cone(3, 5.5, 4, k.trim)
		p.At(0, 0, 2).Puff([]P2{{4, 0}, {5, 14}, {0, 24 + 3*n}, {-5, 14}, {-4, 0}}, false, 3.5, 3.4, k.gem, nil, 0)
		p.At(0, -1, 3).Both(func(q Pen) {
			q.Ry(32).Puff([]P2{{2.6, 0}, {3.4, 9}, {0, 16 + 2*n}, {-3.4, 9}, {-2.6, 0}}, false, 2.5, 2.6, k.gem, nil, 0)
			if n > 0 {
				q.Ry(66).Puff([]P2{{2, 0}, {2.4, 7}, {0, 11 + 2*n}, {-2.4, 7}, {-2, 0}}, false, 2, 2, k.gem, nil, 0)
			}
		})
	},
	// gota de sangue presa entre garras
	"lifesteal": func(p Pen, k *kit, n float64) {
		p.Cone(2.4, 5, 4, k.trim)
		p.At(0, 0, 3).Puff([]P2{{0, 0}, {6.5 + .6*n, 3}, {6.5 + .6*n, 9}, {0, 22 + 2*n}, {-6.5 - .6*n, 9}, {-6.5 - .6*n, 3}}, true, 5, 4.4, k.gem, nil, 0)
		p.Both(func(q Pen) { q.Tube(2.2, .3, k.dark, V{3, 0, 1}, V{12 + n, 0, 5}, V{12 + n, 0, 14}, V{7, 0, 21 + 2*n}) })
		p.At(-2, 4, 9).Ball(1.6, 1, 2.6, glow("#ffc0c8", .8))
	},
}

// arms são as armas de treino de quem não luta com cajado: a mesma forma da arma de verdade, na cor da maestria.
var arms = map[string]func(Pen, *kit, float64){
	// espada de lâmina azul na frente de um escudo pequeno: sobe o Ataque e a Defesa
	"attack": func(p Pen, k *kit, n float64) {
		c := p.At(-7, -7, 5)
		c.Puff(mirror(P2{0, -20}, P2{10, -12}, P2{16, 0}, P2{16, 14}, P2{6, 13}, P2{0, 16}), true, 7, 4, k.cloth, k.metal, 3)
		s := *k
		s.metal = k.gem
		sword(p, &s)
	},
	// escudo com as gemas dos seis elementos em volta de um cristal: raro, até no menor tamanho
	"resistance": func(p Pen, k *kit, n float64) {
		p.Puff(mirror(P2{0, -29}, P2{14, -18}, P2{22, -1}, P2{23, 15}, P2{21, 24}, P2{8, 21}, P2{0, 26}), true, 10, 6, plate(hex("#4a3a78"), .6), k.trim, 3.4)
		c := p.At(0, 6, 3)
		c.Hoop(13, 1.2, k.trim)
		for i, color := range elementColors {
			c.Ry(float64(i)*60).At(0, 1, 13).Ball(3.6+.4*n, 3, 3.6+.4*n, crystal(color, .8))
		}
		c.At(0, 1, 0).Ball(6+.6*n, 4.5, 6+.6*n, k.gem)
		if n > 0 {
			p.At(0, 0, 25).Both(func(q Pen) { q.Ry(24).Spike(2.4, 8+3*n, k.trim) })
		}
		if n == 2 {
			p.At(0, -3, 8).Both(func(q Pen) { q.At(12, 0, 0).Wing(22, 4, plate(hex("#ffe9b0"), .3)) })
		}
	},
	"bow": func(p Pen, k *kit, n float64) { longbow(p, k) },
	// arco dourado com um sol na empunhadura
	"holy": func(p Pen, k *kit, n float64) {
		k.wood, k.metal, k.cloth = k.gem, k.gem, plate(hex("#fff6d8"), .2)
		longbow(p, k)
		c := p.Ry(45).At(-13, 4, 0)
		c.Ball(5+.5*n, 4, 5+.5*n, k.gem)
		for i := 0; i < 8; i++ {
			c.Ry(float64(i)*45).At(0, 0, 6).Spike(1.9, 5+n, k.trim)
		}
	},
	"crossbow": func(p Pen, k *kit, n float64) { crossbow(p, k) },
	// besta de aço escuro com um virote enorme em brasa
	"penetration": func(p Pen, k *kit, n float64) {
		k.wood, k.metal = k.dark, k.dark
		crossbow(p, k)
		b := p.Ry(45).At(0, 8, 0)
		b.At(0, 0, -12).Cone(2, 2, 34, k.trim)
		b.At(0, 0, 20).Puff([]P2{{0, 17 + 2*n}, {8 + n, 0}, {0, 4}, {-8 - n, 0}}, false, 4, 3, k.gem, k.trim, 1)
		b.At(0, 0, -12).Both(func(q Pen) { q.Ry(24).Leaf(10+n, plate(hex("#c8402c"), .15)) })
	},
}

var elementColors = [6]string{"#ff7a2b", "#8fe4ff", "#ffe63c", "#6fe06a", "#fff3c4", "#b05cff"}

// wandAura é o brilho em volta de cada tamanho. O escudo elemental é raro e brilha sempre.
func wandAura(skill string, size int) int {
	if skill == "resistance" {
		return 4 + size
	}
	return [3]int{0, 0, 5}[size]
}

// wands grava varinhas-maestrias.png: uma linha por maestria e uma coluna por tamanho.
func wands(out string) {
	img := image.NewNRGBA(image.Rect(0, 0, slot*3, slot*len(wandRows)))
	var wg sync.WaitGroup
	for r, row := range wandRows {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for size := 0; size < 3; size++ {
				draw := func(p Pen, k *kit) { wand(p, k, row[0], size) }
				stamp(img, shoot(draw, wandKit(row, size)), size*slot, r*slot, wandAura(row[0], size))
			}
		}()
	}
	wg.Wait()
	savePNG(img, filepath.Join(out, "varinhas-maestrias.png"))
}
