// Gera a arte da vila e dos itens do jogo. Uso: go run . predios|vila|itens|varinhas <pasta de saída>
package main

import (
	"image"
	"image/color"
	"image/png"
	"math"
	"os"
	"strconv"
)

func newScene() *Scene {
	return &Scene{Sun: V{-.55, .42, .8}.Norm(), SunCol: V{1.32, 1.2, .98}, Sky: V{.42, .48, .6}}
}

func save(px []Pixel, w, h int, path string) {
	img := image.NewNRGBA(image.Rect(0, 0, w, h))
	for i, p := range px {
		if p.A <= 0 {
			continue
		}
		c := p.Col.Mul(1 / p.A)
		ch := func(x float64) uint8 {
			x = math.Max(0, x)
			x = x / (1 + .18*x*x)
			return uint8(clamp(math.Sqrt(x)*255+.5, 0, 255))
		}
		img.SetNRGBA(i%w, i/w, color.NRGBA{ch(c.X), ch(c.Y), ch(c.Z), uint8(clamp(p.A*255+.5, 0, 255))})
	}
	f, err := os.Create(path)
	if err != nil {
		panic(err)
	}
	defer f.Close()
	if err := png.Encode(f, img); err != nil {
		panic(err)
	}
}

const cameraEl = 42

var builders = []func(Pen, int){Temple, Forge, Training, Alchemy, Depot, Gate}

// turn é o giro de cada prédio na folha das fases, na ordem de builders.
var turn = []float64{-24, -24, -18, -24, -24, -20}

func sheet(out string) {
	const w, h = 360, 315
	all := make([]Pixel, w*3*h*6)
	for r, build := range builders {
		for lv := 1; lv <= 3; lv++ {
			s := newScene()
			build(Pen{s, World.Rz(turn[r])}, lv)
			s.Build()
			// enquadra pelo que o prédio ocupa na tela
			lo, hi := V{1e9, 1e9, 0}, V{-1e9, -1e9, 0}
			se, ce := math.Sincos(rad(cameraEl))
			for _, p := range s.Prims {
				lo = min3(lo, V{p.Lo.X, p.Lo.Y*se - p.Hi.Z*ce, 0})
				hi = max3(hi, V{p.Hi.X, p.Hi.Y*se - p.Lo.Z*ce, 0})
			}
			base := 1.0 + .04*float64(lv)
			scale := math.Min(base, math.Min((w-16)/(hi.X-lo.X), (h-14)/(hi.Y-lo.Y)))
			shot := Shot{W: w, H: h, El: cameraEl, SS: 3, Scale: scale, AO: 26, AOAmt: .75,
				Ox: (lo.X+hi.X)/2 - w/2/scale, Oy: hi.Y - (h-7)/scale}
			px := s.Render(shot)
			Ink(px, w, h, 7, .8)
			for i, p := range px {
				all[(r*h+i/w)*w*3+(lv-1)*w+i%w] = p
			}
		}
	}
	save(all, w*3, h*6, out+"/predios.png")
}

func main() {
	switch os.Args[1] {
	case "predios":
		sheet(os.Args[2])
	case "tita":
		titan(os.Args[2])
	case "itens":
		items(os.Args[2])
	case "prova":
		from, _ := strconv.Atoi(os.Args[3])
		to, _ := strconv.Atoi(os.Args[4])
		first := 0
		if len(os.Args) > 5 {
			first, _ = strconv.Atoi(os.Args[5])
		}
		proof(os.Args[2], from, to, first)
	case "varinhas":
		wands(os.Args[2])
	case "magias":
		spellSheets(os.Args[2])
	case "retratos":
		portraits(os.Args[2:])
	case "luta":
		fightSheets(os.Args[2:])
	case "cenario":
		stages(os.Args[2], os.Args[3:])
	case "vila":
		village(os.Args[2])
	}
}
