extends SceneTree
# Cuts one colourful drawing (Sam's Sammy-O's card pack) out of a photo of
# it on paper on a dark carpet. Colourful pixels (the blue and yellow
# pens) are the drawing; the biggest joined-up patch is kept, gaps in the
# colouring are closed, holes inside it (black outlines, white streaks)
# filled, and the rest made see-through.
#   Godot --headless --path tools/image-fix --script res://pack.gd -- \
#       <photo> <out.png> [height]
const STEP := 2
const CLOSE := 3

func colourful(c: Color) -> bool:
	# Sam's pens are strongly coloured; the cream paper (s 0.15-0.3) is not.
	return c.s > 0.4 and c.v > 0.25

func _init() -> void:
	var args := OS.get_cmdline_user_args()
	var img := Image.load_from_file(args[0])
	var out_h := int(args[2]) if args.size() > 2 else 600
	var W := img.get_width(); var H := img.get_height()
	var w := W / STEP; var h := H / STEP
	var m := PackedByteArray(); m.resize(w * h)
	for y in h:
		for x in w:
			m[y * w + x] = 1 if colourful(img.get_pixel(x * STEP, y * STEP)) else 0
	m = spread(spread(m, w, h, CLOSE, 1), w, h, CLOSE, 0)
	# The biggest patch.
	var label := PackedInt32Array(); label.resize(w * h); label.fill(-1)
	var best := -1; var best_n := 0
	var id := 0
	for start in w * h:
		if not m[start] or label[start] >= 0: continue
		var stack := [start]; label[start] = id; var n := 0
		while stack.size() > 0:
			var p: int = stack.pop_back(); n += 1
			var px := p % w
			for q: int in [p - 1, p + 1, p - w, p + w]:
				if q < 0 or q >= w * h or abs(q % w - px) > 1: continue
				if m[q] and label[q] < 0:
					label[q] = id; stack.push_back(q)
		if n > best_n: best_n = n; best = id
		id += 1
	# Outside = reachable from the edge without crossing the patch.
	var outside := PackedByteArray(); outside.resize(w * h)
	var stack := []
	for i in w * h:
		var x := i % w; var y := i / w
		if (x == 0 or y == 0 or x == w - 1 or y == h - 1) and label[i] != best:
			outside[i] = 1; stack.push_back(i)
	while stack.size() > 0:
		var p: int = stack.pop_back()
		var px := p % w
		for q: int in [p - 1, p + 1, p - w, p + w]:
			if q < 0 or q >= w * h or abs(q % w - px) > 1 or outside[q]: continue
			if label[q] != best:
				outside[q] = 1; stack.push_back(q)
	var x0 := w; var y0 := h; var x1 := 0; var y1 := 0
	for i in w * h:
		if not outside[i]:
			x0 = min(x0, i % w); x1 = max(x1, i % w); y0 = min(y0, i / w); y1 = max(y1, i / w)
	var piece := Image.create((x1 - x0 + 1) * STEP, (y1 - y0 + 1) * STEP, false, Image.FORMAT_RGBA8)
	for y in piece.get_height():
		for x in piece.get_width():
			if not outside[(y0 + y / STEP) * w + x0 + x / STEP]:
				piece.set_pixel(x, y, img.get_pixel(x0 * STEP + x, y0 * STEP + y))
	# Bits of grey carpet caught between the zigzags at the ends: dull dark
	# pixels touching the see-through go see-through too.
	var pw := piece.get_width(); var ph := piece.get_height()
	var todo := []
	for y in ph:
		for x in pw:
			if piece.get_pixel(x, y).a == 0.0: todo.push_back(Vector2i(x, y))
	while todo.size() > 0:
		var p: Vector2i = todo.pop_back()
		for d in [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]:
			var q: Vector2i = p + d
			if q.x < 0 or q.y < 0 or q.x >= pw or q.y >= ph: continue
			var c := piece.get_pixel(q.x, q.y)
			if c.a > 0.0 and c.v < 0.45 and c.s < 0.3:
				piece.set_pixel(q.x, q.y, Color(0, 0, 0, 0)); todo.push_back(q)
	piece.resize(piece.get_width() * out_h / piece.get_height(), out_h, Image.INTERPOLATE_LANCZOS)
	piece.save_png(args[1])
	print(args[1], " ", piece.get_width(), "x", piece.get_height())
	quit()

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
