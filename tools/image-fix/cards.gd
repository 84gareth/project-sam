extends SceneTree
# Cuts Sam's paper cards out of one photo of them lying on a wooden table.
# A pixel is "table" when it is wood-coloured (orange-brown, a bit
# saturated); everything else is card. Each joined-up patch of card is one
# card; table the photo's edge can't reach (brown drawn INSIDE a card) is
# kept. Writes <out>/card-<row>-<col>.png with the table see-through,
# rows top to bottom, columns left to right.
#   Godot --headless --path tools/image-fix --script res://cards.gd -- \
#       <photo> <out folder> <rows>
const MIN_AREA := 4000   # half-size pixels: smaller patches are specks
const OPEN := 5
const FILL := 8
const STEP := 2          # find cards at half size, then cut at full size

func is_table(c: Color, low := false) -> bool:
	var hue := c.h * 360.0
	# Probed: wood h 14-38 s 0.13-0.45; glare on wood h 43-60 s 0.11-0.18
	# v up to 1.0; Sam's paper is white or bluish (h 220ish, s 0.06).
	# Shaded wood at the bottom of the photo is dull pinkish grey:
	# h 348-10, s 0.08-0.12, v 0.5-0.6. Only there (`low`): higher up,
	# shaded card tops look the same and lost their names.
	if low and c.s > 0.06 and c.v < 0.7 and (hue <= 65.0 or hue >= 330.0): return true
	return hue >= 10.0 and hue <= 65.0 and c.s > 0.09

func _init() -> void:
	var args := OS.get_cmdline_user_args()
	var img := Image.load_from_file(args[0])
	var out: String = args[1]
	var rows := int(args[2])
	var W := img.get_width(); var H := img.get_height()
	var w := W / STEP; var h := H / STEP
	var card := PackedByteArray(); card.resize(w * h)
	for y in h:
		for x in w:
			card[y * w + x] = 0 if is_table(img.get_pixel(x * STEP, y * STEP), y > h * 0.9) else 1
	# Shave OPEN px off every patch and grow it back: specks and thin
	# bridges of glare between cards vanish, the cards keep their shape.
	card = spread(spread(card, w, h, OPEN, 0), w, h, OPEN, 1)
	# Then grow and shave back: little bites out of a card's edge fill in.
	card = spread(spread(card, w, h, 3, 1), w, h, 3, 0)
	# Label joined-up patches of card.
	var label := PackedInt32Array(); label.resize(w * h); label.fill(-1)
	var boxes := []
	for start in w * h:
		if not card[start] or label[start] >= 0: continue
		var id := boxes.size()
		var stack := [start]; label[start] = id
		var x0 := w; var y0 := h; var x1 := 0; var y1 := 0; var n := 0
		while stack.size() > 0:
			var p: int = stack.pop_back()
			var px := p % w; var py := p / w
			n += 1
			x0 = min(x0, px); x1 = max(x1, px); y0 = min(y0, py); y1 = max(y1, py)
			for q: int in [p - 1, p + 1, p - w, p + w]:
				if q < 0 or q >= w * h: continue
				if abs(q % w - px) > 1: continue
				if card[q] and label[q] < 0:
					label[q] = id; stack.push_back(q)
		boxes.append({"id": id, "n": n, "x0": x0, "y0": y0, "x1": x1, "y1": y1})
	var cards := boxes.filter(func(b): return b.n >= MIN_AREA)
	print("cards found: ", cards.size())
	for b in cards: print(b)
	if OS.get_environment("CARDS_MASK") != "":
		var m := Image.create(w, h, false, Image.FORMAT_L8)
		for i in w * h: m.set_pixel(i % w, i / w, Color.WHITE if card[i] else Color.BLACK)
		m.save_png(out + "/mask.png")
	# Rows by centre height, then left to right.
	cards.sort_custom(func(a, b): return a.y0 + a.y1 < b.y0 + b.y1)
	var per := cards.size() / rows
	for r in rows:
		var row := cards.slice(r * per, (r + 1) * per)
		row.sort_custom(func(a, b): return a.x0 < b.x0)
		for c in row.size():
			cut(img, label, w, h, row[c], "%s/card-%d-%d.png" % [out, r + 1, c + 1])
	quit()

func cut(img: Image, label: PackedInt32Array, w: int, h: int, b: Dictionary, path: String) -> void:
	# Inside the box, flood from its edge over anything that isn't this
	# card: that is table. The rest (the card and its holes) is kept.
	var pad := FILL + 1
	var bx: int = b.x0 - pad; var by: int = b.y0 - pad
	var bw: int = b.x1 - b.x0 + 1 + 2 * pad; var bh: int = b.y1 - b.y0 + 1 + 2 * pad
	var outside := PackedByteArray(); outside.resize(bw * bh)
	var stack := []
	for i in bw * bh:
		var lx := i % bw; var ly := i / bw
		if lx == 0 or ly == 0 or lx == bw - 1 or ly == bh - 1:
			outside[i] = 1; stack.push_back(i)
	while stack.size() > 0:
		var p: int = stack.pop_back()
		var px := p % bw; var py := p / bw
		for q: int in [p - 1, p + 1, p - bw, p + bw]:
			if q < 0 or q >= bw * bh or outside[q]: continue
			if abs(q % bw - px) > 1: continue
			var gx: int = bx + q % bw; var gy: int = by + q / bw
			var mine: bool = gx >= 0 and gy >= 0 and gx < w and gy < h and label[gy * w + gx] == b.id
			if not mine:
				outside[q] = 1; stack.push_back(q)
	# Fill bites out of this card's edge (a shadow or mark on the paper).
	outside = spread(spread(outside, bw, bh, FILL, 0), bw, bh, FILL, 1)
	var piece := Image.create(bw * STEP, bh * STEP, false, Image.FORMAT_RGBA8)
	for y in bh * STEP:
		for x in bw * STEP:
			var keep := not outside[(y / STEP) * bw + x / STEP]
			var sx := (bx * STEP) + x; var sy := (by * STEP) + y
			if keep and sx >= 0 and sy >= 0 and sx < img.get_width() and sy < img.get_height():
				piece.set_pixel(x, y, img.get_pixel(sx, sy))
	piece = trim_tails(straighten(piece, -tilt(outside, bw, bh)))
	piece.save_png(path)
	print(path, " ", piece.get_width(), "x", piece.get_height())

# Every pixel within r of a `value` pixel becomes `value` (square reach).
func spread(m: PackedByteArray, w: int, h: int, r: int, value: int) -> PackedByteArray:
	var a := m.duplicate()
	for y in h:
		for x in w:
			if m[y * w + x] != value: continue
			for dx in range(-r, r + 1):
				var xx := x + dx
				if xx >= 0 and xx < w: a[y * w + xx] = value
	var b := a.duplicate()
	for y in h:
		for x in w:
			if a[y * w + x] != value: continue
			for dy in range(-r, r + 1):
				var yy := y + dy
				if yy >= 0 and yy < h: b[yy * w + x] = value
	return b

# How far the card leans, from the slope of its left and right edges
# (middle 60% of its height, so rounded or torn corners don't count).
func tilt(outside: PackedByteArray, bw: int, bh: int) -> float:
	var slopes := []
	for side in [0, 1]:
		var ys := []; var xs := []
		for y in range(int(bh * 0.2), int(bh * 0.8)):
			var xr := range(bw) if side == 0 else range(bw - 1, -1, -1)
			for x in xr:
				if not outside[y * bw + x]:
					ys.append(float(y)); xs.append(float(x)); break
		var n := ys.size()
		if n < 10: continue
		var my := 0.0; var mx := 0.0
		for i in n: my += ys[i]; mx += xs[i]
		my /= n; mx /= n
		var top := 0.0; var bot := 0.0
		for i in n: top += (ys[i] - my) * (xs[i] - mx); bot += (ys[i] - my) * (ys[i] - my)
		slopes.append(top / bot)
	if slopes.is_empty(): return 0.0
	var m := 0.0
	for v in slopes: m += v
	return atan(m / slopes.size())

# Turn the picture by -angle round its centre, then trim the see-through.
func straighten(img: Image, angle: float) -> Image:
	var w := img.get_width(); var h := img.get_height()
	var out := Image.create(w, h, false, Image.FORMAT_RGBA8)
	var cx := w / 2.0; var cy := h / 2.0
	var c := cos(angle); var s := sin(angle)
	var x0 := w; var y0 := h; var x1 := -1; var y1 := -1
	for y in h:
		for x in w:
			# Where this straight pixel came from in the leaning picture.
			var sx := int(round(cx + (x - cx) * c - (y - cy) * s))
			var sy := int(round(cy + (x - cx) * s + (y - cy) * c))
			if sx < 0 or sy < 0 or sx >= w or sy >= h: continue
			var col := img.get_pixel(sx, sy)
			if col.a == 0.0: continue
			out.set_pixel(x, y, col)
			x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y)
	if x1 < 0: return img
	return out.get_region(Rect2i(x0, y0, x1 - x0 + 1, y1 - y0 + 1))

# Drop rows at the top and bottom that are much narrower than the card:
# a strip of shiny table stuck to its edge (the bottom row of the photo).
func trim_tails(img: Image) -> Image:
	var w := img.get_width(); var h := img.get_height()
	var widths := []
	for y in h:
		var n := 0
		for x in w:
			if img.get_pixel(x, y).a > 0.0: n += 1
		widths.append(n)
	var sorted := widths.duplicate(); sorted.sort()
	var full: int = sorted[h / 2]
	var y0 := 0; var y1 := h - 1
	while y0 < h and widths[y0] < full * 0.6: y0 += 1
	while y1 > y0 and widths[y1] < full * 0.6: y1 -= 1
	return img.get_region(Rect2i(0, y0, w, y1 - y0 + 1))
