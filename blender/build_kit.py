"""Modular city kit v2: 8 filler buildings + street props + vehicles + Copilot drone.
Buildings use the 'Facade' / 'FacadeGlass' materials with metre-scale UVs; three.js paints
procedural window textures on them (lit offices vary per instance). Beveled edges throughout.
Origins at base centre. Everything sits at the origin (instancing ignores node transforms)."""
exec(open("/Users/aryanmankame/portfolio-website/blender/lowpoly.py").read())
from math import pi, cos, sin

clear_coll("Kit"); c = coll("Kit")

def finish(name, parts):
    o = join(parts, name)
    set_origin(o, (0, 0, 0))
    o.location = (0, 0, 0)
    return o

def parapet(w, d, z, t=0.35, h=0.7, m="Trim"):
    return [box("pp1", (w, t, h), (0, -d / 2 + t / 2, z + h / 2), m, c),
            box("pp2", (w, t, h), (0, d / 2 - t / 2, z + h / 2), m, c),
            box("pp3", (t, d - 2 * t, h), (-w / 2 + t / 2, 0, z + h / 2), m, c),
            box("pp4", (t, d - 2 * t, h), (w / 2 - t / 2, 0, z + h / 2), m, c)]

def ac(x, y, z, s=1.0):
    return [box("ac", (1.6 * s, 1.2 * s, 0.9 * s), (x, y, z + 0.45 * s), "Metal", c),
            cyl("acf", 0.42 * s, 0.05, 6, (x, y, z + 0.9 * s), "WallDark", c)]

# A — corner shop with awning + neon strip (7×7×6)
P = [fbox("a", (7, 7, 6), (0, 0, 3), c)] + parapet(7, 7, 6, h=0.5)
P += [bbox("a_aw", (6.4, 1.5, 0.12), (0, -4.05, 3.3), "Trim", c, rot=(0.28, 0, 0), bev=0.03),
      box("a_neon", (4.2, 0.08, 0.28), (0, -3.56, 4.1), "GlowViolet", c)] + ac(1.4, 1.2, 6) + ac(-1.6, 0.8, 6, 0.8)
finish("Bldg_A", P)

# B — mid-rise with water tank (6.5×6.5×15)
P = [fbox("b", (6.5, 6.5, 15), (0, 0, 7.5), c)] + parapet(6.5, 6.5, 15)
P += [cyl("b_tank", 1.1, 1.8, 8, (1.2, 1.2, 16.4), "Wood", c), cyl("b_cap", 1.15, 0.35, 8, (1.2, 1.2, 18.2), "Roof", c, r2=0.2)]
for dx, dy in ((0.7, 0.7), (-0.7, 0.7), (0.7, -0.7), (-0.7, -0.7)):
    P.append(box("b_leg", (0.12, 0.12, 1.4), (1.2 + dx, 1.2 + dy, 15.7), "Metal", c))
P.append(box("b_door", (1.6, 1.4, 2.2), (-1.6, -1.4, 16.1), "Trim", c))
finish("Bldg_B", P)

# C — office slab with vertical fins (12×8×21)
P = [fbox("c", (12, 8, 21), (0, 0, 10.5), c)] + parapet(12, 8, 21)
for k in range(6):
    x = -5 + k * 2
    P.append(box(f"c_fn{k}", (0.28, 0.7, 20.6), (x, -4.2, 10.3), "Trim", c))
    P.append(box(f"c_fs{k}", (0.28, 0.7, 20.6), (x, 4.2, 10.3), "Trim", c))
P += [fbox("c_pen", (4.5, 3.4, 2.6), (-2.4, 1.0, 22.3), c, bev=0.08)] + ac(3, -1.5, 21) + ac(4.4, 1.6, 21)
finish("Bldg_C", P)

# D — setback tower with crown + spire (9×9×30 + 6.5×6.5×8)
P = [fbox("d1", (9, 9, 30), (0, 0, 15), c), bbox("d_l", (9.6, 9.6, 0.5), (0, 0, 30.2), "Trim", c, bev=0.08),
     fbox("d2", (6.5, 6.5, 8), (0, 0, 34.4), c), bbox("d_tl", (7.0, 7.0, 0.5), (0, 0, 38.6), "Trim", c, bev=0.08),
     cyl("d_sp", 0.16, 5.5, 6, (0, 0, 38.8), "Metal", c, r2=0.04), ico("d_bc", 0.22, (0, 0, 44.4), "GlowRed", c)]
for sx in (-1, 1):
    for sy in (-1, 1):
        P.append(bbox(f"d_f{sx}{sy}", (0.5, 0.5, 30), (sx * 4.5, sy * 4.5, 15), "Trim", c, bev=0.06))
finish("Bldg_D", P)

# E — sawtooth warehouse with corrugated walls (12×10×7)
P = [bbox("e", (12, 10, 6.5), (0, 0, 3.25), "Concrete", c, bev=0.1)]
for k in range(11):
    x = -5.5 + k * 1.1
    P.append(box(f"e_c{k}", (0.16, 10.12, 6.2), (x, 0, 3.1), "WallDark", c))
for k in range(3):
    x0 = -6 + k * 4
    P.append(prism(f"e_t{k}", [(0, 0), (4, 0), (4, 1.9)], 10, (x0, 5, 6.5), "Roof", c, rot=(pi / 2, 0, 0)))
    P.append(box(f"e_g{k}", (0.1, 9.4, 1.5), (x0 + 3.93, 0, 7.3), "GlowWarm", c))
P += [bbox("e_dock1", (3.2, 0.3, 3.4), (-3, -5.1, 1.7), "Metal", c, bev=0.04), bbox("e_dock2", (3.2, 0.3, 3.4), (1.4, -5.1, 1.7), "Metal", c, bev=0.04),
      box("e_lamp", (8, 0.1, 0.12), (-0.8, -5.2, 3.9), "GlowWarm", c)]
finish("Bldg_E", P)

# F — stacked block with a roof garden (12×12×9 + 8×8×9)
P = [fbox("f1", (12, 12, 9), (0, 0, 4.5), c), fbox("f2", (8, 8, 9), (1.5, 1.5, 13.5), c)] + parapet(8, 8, 18)
P += [box("f_grass", (4.6, 11, 0.3), (-3.6, 0, 9.15), "Foliage", c), box("f_grass2", (11, 3.4, 0.3), (0, -4.2, 9.15), "Foliage", c)]
for k, (x, y) in enumerate(((-4.4, -3), (-3.2, 2.2), (-4.6, 4.4), (2.8, -4.6))):
    P.append(ico(f"f_bush{k}", 0.8, (x, y, 9.9), "Foliage", c, sub=0, scale=(1, 1, 0.8)))
finish("Bldg_F", P)

# G — chamfered glass tower with LED crown (10×10×42)
P = [oct_prism("g", 10, 10, 2.4, 40, (0, 0, 0), "FacadeGlass", c)]
facade_uv(P[0], "FacadeGlass", "Roof", "Trim")
P += [oct_prism("g_crown", 10.5, 10.5, 2.5, 1.0, (0, 0, 40), "Trim", c), oct_prism("g_led", 10.6, 10.6, 2.55, 0.25, (0, 0, 39.2), "GlowTeal", c),
      oct_prism("g_top", 7, 7, 1.6, 2.4, (0, 0, 41), "Trim", c), cyl("g_mast", 0.2, 6, 6, (0, 0, 43.4), "Metal", c, r2=0.05),
      ico("g_bc", 0.24, (0, 0, 49.6), "GlowRed", c)]
finish("Bldg_G", P)

# H — residential bar with balconies (10×7×16)
P = [fbox("h", (10, 7, 16), (0, 0, 8), c)] + parapet(10, 7, 16, h=0.9)
for k in range(4):
    z = 3.5 + k * 3.5
    for sy in (-1, 1):
        P.append(box(f"h_b{k}{sy}", (8.6, 1.0, 0.14), (0, sy * 4.0, z), "Trim", c))
        P.append(box(f"h_r{k}{sy}", (8.6, 0.05, 0.9), (0, sy * 4.48, z + 0.52), "Glass", c))
P += ac(2.6, 1.2, 16) + [bbox("h_st", (2.2, 2.4, 2.4), (-3, -1, 17.2), "Trim", c, bev=0.05)]
finish("Bldg_H", P)

# ── street light (arm points +X; three.js rotates per placement)
finish("StreetLight", [cyl("sl_pole", 0.09, 6.2, 5, (0, 0, 0), "Metal", c, r2=0.06),
                       box("sl_arm", (1.5, 0.08, 0.08), (0.72, 0, 6.1), "Metal", c),
                       box("sl_head", (0.62, 0.26, 0.14), (1.42, 0, 6.02), "WallDark", c),
                       box("sl_lamp", (0.5, 0.2, 0.03), (1.42, 0, 5.94), "GlowWarm", c)])

# ── tree (faceted, two crowns)
finish("Tree", [cyl("t_trunk", 0.17, 1.9, 5, (0, 0, 0), "Bark", c, r2=0.12),
                ico("t_c1", 1.35, (0, 0, 2.7), "Foliage", c, sub=0, scale=(1, 1, 1.2)),
                ico("t_c2", 0.9, (0.4, 0.3, 3.7), "Foliage", c, sub=0)])

# ── car (faces +X; paint tinted per instance)
prof = [(-2.05, 0.32), (2.05, 0.32), (2.1, 0.72), (1.1, 0.86), (0.45, 1.36), (-1.1, 1.38), (-1.85, 0.92), (-2.1, 0.8)]
P = [prism("car_body", prof, 1.72, (0, 0.86, 0), "CarPaint", c, rot=(pi / 2, 0, 0)),
     box("car_gl", (1.3, 1.6, 0.36), (-0.3, 0, 1.12), "Glass", c),
     box("car_hl1", (0.05, 0.3, 0.12), (2.1, -0.55, 0.62), "GlowWhite", c), box("car_hl2", (0.05, 0.3, 0.12), (2.1, 0.55, 0.62), "GlowWhite", c),
     box("car_tl1", (0.05, 0.32, 0.12), (-2.11, -0.58, 0.7), "GlowRed", c), box("car_tl2", (0.05, 0.32, 0.12), (-2.11, 0.58, 0.7), "GlowRed", c)]
for x in (-1.3, 1.3):
    for y in (-0.82, 0.82):
        P.append(cyl(f"car_w{x}{y}", 0.34, 0.24, 6, (x, y, 0.34), "Rubber", c, rot=(pi / 2, 0, 0), base=False))
finish("Car", P)

# ── delivery van (faces +X)
V = []
vprof = [(-2.2, 0.45), (2.2, 0.45), (2.2, 1.25), (1.55, 2.0), (-2.2, 2.0)]
V.append(prism("van_body", vprof, 1.9, (0, 0.95, 0), "WallLight", c, rot=(pi / 2, 0, 0)))
V += [box("van_stripe_l", (4.2, 0.04, 0.22), (-0.1, -0.97, 1.15), "GlowTeal", c),
      box("van_stripe_r", (4.2, 0.04, 0.22), (-0.1, 0.97, 1.15), "GlowTeal", c),
      box("van_ws", (0.05, 1.6, 0.6), (1.9, 0, 1.6), "Glass", c, rot=(0, -0.83, 0)),
      box("van_wl", (0.6, 0.04, 0.5), (1.25, -0.97, 1.6), "Glass", c),
      box("van_wr", (0.6, 0.04, 0.5), (1.25, 0.97, 1.6), "Glass", c),
      box("van_hl1", (0.05, 0.3, 0.15), (2.22, -0.65, 0.95), "GlowWhite", c),
      box("van_hl2", (0.05, 0.3, 0.15), (2.22, 0.65, 0.95), "GlowWhite", c),
      box("van_tl1", (0.05, 0.2, 0.3), (-2.22, -0.75, 1.1), "GlowRed", c),
      box("van_tl2", (0.05, 0.2, 0.3), (-2.22, 0.75, 1.1), "GlowRed", c)]
for x in (-1.35, 1.35):
    for y in (-0.85, 0.85):
        V.append(cyl(f"wh{x}{y}", 0.4, 0.26, 8, (x, y, 0.4), "Rubber", c, rot=(pi / 2, 0, 0), base=False))
finish("Van", V)

# ── Copilot drone (front = -Y == three.js +Z)
D = [ico("dr_body", 0.38, (0, 0, 0), "WallLight", c, sub=2, scale=(1.15, 1.0, 0.62)),
     ico("dr_eye", 0.13, (0, -0.36, 0.02), "GlowTeal", c, sub=1),
     cyl("dr_band", 0.44, 0.06, 16, (0, 0, -0.1), "GlowViolet", c, r2=0.44)]
for k in range(4):
    a = pi / 4 + k * pi / 2
    D.append(bbox(f"dr_arm{k}", (0.62, 0.07, 0.05), (0.42 * cos(a), 0.42 * sin(a), 0.05), "WallDark", c, rot=(0, 0, a), bev=0.015))
    D.append(cyl(f"dr_mot{k}", 0.07, 0.1, 8, (0.72 * cos(a), 0.72 * sin(a), 0.03), "WallDark", c))
for sx in (-0.22, 0.22):
    D.append(box(f"dr_skid{sx}", (0.04, 0.6, 0.04), (sx, 0, -0.34), "WallDark", c))
    D.append(box(f"dr_leg{sx}", (0.04, 0.04, 0.2), (sx, 0, -0.24), "WallDark", c))
body = finish("Drone_Body", D)
root = bpy.data.objects.new("Drone", None)
c.objects.link(root)
body.parent = root
for k in range(4):
    a = pi / 4 + k * pi / 2
    r = cyl(f"Rotor_{k}", 0.3, 0.015, 12, (0, 0, 0), "GlowWhite", c)
    r.location = (0.72 * cos(a), 0.72 * sin(a), 0.14)
    r.parent = root

for nm in ("Bldg_A", "Bldg_B", "Bldg_C", "Bldg_D", "Bldg_E", "Bldg_F", "Bldg_G", "Bldg_H", "StreetLight", "Tree", "Car", "Van"):
    print(nm, tris([bpy.data.objects[nm]]))
print("kit total", tris(c))
