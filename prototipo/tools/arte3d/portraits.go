package main

import (
	"fmt"
	"strings"
)

// portraits: go run . retratos <pasta> <tamanho> [nomes]. Um quadro parado de cada boneco, em resolução maior.
func portraits(args []string) {
	big := 3
	fmt.Sscan(args[1], &big)
	for _, a := range cast() {
		if len(args) > 2 && !strings.Contains(","+args[2]+",", ","+a.Name+",") {
			continue
		}
		for _, move := range []string{"idle", "blow"} {
			w, h := a.W*big, a.H*big
			save(a.frame(move, map[string]float64{"idle": 0, "blow": .5}[move], float64(big), 3), w, h, fmt.Sprintf("%s/%s-%s-%d.png", args[0], a.Name, move, big))
		}
	}
}
