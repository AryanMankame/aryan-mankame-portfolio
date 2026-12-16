"""Modular city kit: 6 filler buildings, delivery van, Copilot drone. Budget ~16.5k tris.
Each building: Bldg_X (walls in 'Building' = tinted per instance + details) and two window
meshes Bldg_X_WinA / Bldg_X_WinB that three.js lights independently per instance.
Origins at base centre; objects are spread along X only for review (instancing ignores node transforms)."""
exec(open("/Users/aryanmankame/portfolio-website/blender/lowpoly.py").read())
from math import pi, cos, sin

clear_coll("Kit"); c = coll("Kit")

def bands(A, B, cx, cy, w, d, z0, z1, step=3.0, band=0.9, edge=0.6, faces=(0, 1, 2, 3)):
    k = 0
    z = z0 + step * 0.55
    while z < z1 - 0.5:
        for f in faces:
            sx, sy, px, py = [(w - 2 * edge, 0.14, 0, -d / 2 - 0.07), (w - 2 * edge, 0.14, 0, d / 2 + 0.07),
                              (0.14, d - 2 * edge, -w / 2 - 0.07, 0), (0.14, d - 2 * edge, w / 2 + 0.07, 0)][f]
            (A if (k + f) % 2 == 0 else B).append(box(f"w{k}{f}", (sx, sy, band), (cx + px, cy + py, z), "Glass", c))
        z += step
        k += 1

def building(name, ox, parts_fn):
    body, A, B = [], [], []
    parts_fn(body, A, B)
    for objs, nm in ((body, name), (A, f"{name}_WinA"), (B, f"{name}_WinB")):
        o = join(objs, nm)
        set_origin(o, (0, 0, 0))
        o.location = (ox, 0, 0)

def bA(body, A, B):   # small shop, 6x6x5
    body += [box("a", (6, 6, 5), (0, 0, 2.5), "Building", c), box("a_r", (6.3, 6.3, 0.3), (0, 0, 5.1), "Trim", c),
             box("a_aw", (6.2, 1.2, 0.15), (0, -3.5, 2.9), "Trim", c, rot=(0.25, 0, 0)), box("a_ac", (1.4, 1.2, 0.8), (1.2, 1, 5.6), "Metal", c)]
    A.append(box("a_store", (4.8, 0.14, 1.8), (0, -3.07, 1.2), "Glass", c))
    B.append(box("a_store2", (0.14, 4.8, 1.8), (3.07, 0, 1.2), "Glass", c))
    B.append(box("a_up", (4.8, 0.14, 0.9), (0, -3.07, 3.8), "Glass", c))

def bB(body, A, B):   # mid-rise 6x6x13 + water tank
    body += [box("b", (6, 6, 13), (0, 0, 6.5), "Building", c), box("b_r", (6.4, 6.4, 0.4), (0, 0, 13.2), "Trim", c),
             cyl("b_tank", 1.0, 1.6, 8, (1.2, 1.2, 13.4), "Metal", c), box("b_tl", (0.15, 0.15, 1.0), (1.2, 1.2, 15.0), "Metal", c)]
    bands(A, B, 0, 0, 6, 6, 0.4, 13, step=2.8)

def bC(body, A, B):   # slab 12x8x19
    body += [box("c", (12, 8, 19), (0, 0, 9.5), "Building", c), box("c_r", (12.4, 8.4, 0.4), (0, 0, 19.2), "Trim", c),
             box("c_pen", (4, 3, 2.2), (-2.5, 1, 20.5), "Building", c), box("c_ac1", (1.6, 1.4, 0.9), (3, -1.5, 19.85), "Metal", c),
             box("c_ac2", (1.6, 1.4, 0.9), (4.6, 1.5, 19.85), "Metal", c)]
    for x in (-6.05, 6.05):
        body.append(box(f"c_fin{x}", (0.3, 8.3, 19), (x, 0, 9.5), "Trim", c))
    bands(A, B, 0, 0, 12, 8, 0.5, 19, step=2.9)

def bD(body, A, B):   # tower 9x9x30 + setback 6.5x6.5 to 37 + spire
    body += [box("d", (9, 9, 30), (0, 0, 15), "Building", c), box("d_l", (9.5, 9.5, 0.5), (0, 0, 30.1), "Trim", c),
             box("d_t", (6.5, 6.5, 7), (0, 0, 33.5), "Building", c), box("d_tl", (6.9, 6.9, 0.4), (0, 0, 37.1), "Trim", c),
             cyl("d_sp", 0.15, 5, 5, (0, 0, 37.3), "Metal", c, r2=0.04), ico("d_bc", 0.2, (0, 0, 42.4), "GlowRed", c)]
    for sx in (-1, 1):
        for sy in (-1, 1):
            body.append(box(f"d_f{sx}{sy}", (0.4, 0.4, 30), (sx * 4.5, sy * 4.5, 15), "Trim", c))
    bands(A, B, 0, 0, 9, 9, 0.5, 30, step=2.7)
    bands(A, B, 0, 0, 6.5, 6.5, 30.4, 37, step=2.6)

def bE(body, A, B):   # warehouse 12x10x6.5, sawtooth
    body += [box("e", (12, 10, 6), (0, 0, 3), "Building", c), box("e_dock", (5, 0.3, 3.4), (-2.5, -5.1, 1.7), "Metal", c)]
    for k in range(3):
        x0 = -6 + k * 4
        body.append(prism(f"e_t{k}", [(0, 0), (4, 0), (4, 1.8)], 10, (x0, 5, 6), "Trim", c, rot=(pi / 2, 0, 0)))
        (A if k % 2 == 0 else B).append(box(f"e_g{k}", (0.12, 9.6, 1.4), (x0 + 3.92, 0, 6.8), "Glass", c))
    A.append(box("e_door", (3, 0.14, 2.4), (2.8, -5.07, 1.2), "Glass", c))

def bF(body, A, B):   # stacked 12x12x9 + 8x8x9
    body += [box("f1", (12, 12, 9), (0, 0, 4.5), "Building", c), box("f1r", (12.4, 12.4, 0.35), (0, 0, 9.1), "Trim", c),
             box("f2", (8, 8, 9), (1.5, 1.5, 13.5), "Building", c), box("f2r", (8.4, 8.4, 0.35), (1.5, 1.5, 18.1), "Trim", c),
             box("f_ac", (2, 1.6, 1.0), (-3.5, -3.5, 9.7), "Metal", c)]
    bands(A, B, 0, 0, 12, 12, 0.4, 9, step=2.9)
    bands(A, B, 1.5, 1.5, 8, 8, 9.3, 18, step=2.9)

for i, (nm, fn) in enumerate([("Bldg_A", bA), ("Bldg_B", bB), ("Bldg_C", bC), ("Bldg_D", bD), ("Bldg_E", bE), ("Bldg_F", bF)]):
    building(nm, i * 18, fn)

# ── delivery van (faces +X, i.e. three.js +X)
V = []
prof = [(-2.2, 0.45), (2.2, 0.45), (2.2, 1.25), (1.55, 2.0), (-2.2, 2.0)]
vb = prism("van_body", prof, 1.9, (0, 0.95, 0), "WallLight", c, rot=(pi / 2, 0, 0))
V.append(vb)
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
        V.append(cyl(f"wh{x}{y}", 0.4, 0.26, 8, (x, y, 0.4), "WallDark", c, rot=(pi / 2, 0, 0), base=False))
van = join(V, "Van")
set_origin(van, (0, 0, 0))
van.location = (0, 25, 0)

# ── Copilot drone (front = -Y, i.e. three.js +Z; rotors spin in three.js)
D = [ico("dr_body", 0.38, (0, 0, 0), "WallLight", c, sub=1, scale=(1.15, 1.0, 0.65)),
     ico("dr_eye", 0.13, (0, -0.36, 0.02), "GlowTeal", c, sub=1),
     box("dr_band", (0.86, 0.6, 0.06), (0, 0, -0.08), "GlowViolet", c)]
for k in range(4):
    a = pi / 4 + k * pi / 2
    D.append(box(f"dr_arm{k}", (0.62, 0.07, 0.05), (0.42 * cos(a), 0.42 * sin(a), 0.05), "WallDark", c, rot=(0, 0, a)))
    D.append(cyl(f"dr_mot{k}", 0.07, 0.1, 6, (0.72 * cos(a), 0.72 * sin(a), 0.03), "WallDark", c))
for sx in (-0.22, 0.22):
    D.append(box(f"dr_skid{sx}", (0.04, 0.6, 0.04), (sx, 0, -0.34), "WallDark", c))
    D.append(box(f"dr_leg{sx}", (0.04, 0.04, 0.2), (sx, 0, -0.24), "WallDark", c))
body = join(D, "Drone_Body")
set_origin(body, (0, 0, 0))
root = bpy.data.objects.new("Drone", None)
c.objects.link(root)
body.parent = root
for k in range(4):
    a = pi / 4 + k * pi / 2
    r = cyl(f"Rotor_{k}", 0.3, 0.015, 8, (0, 0, 0), "GlowWhite", c)
    r.location = (0.72 * cos(a), 0.72 * sin(a), 0.14)
    r.parent = root
root.location = (12, 25, 2)

for nm in ("Bldg_A", "Bldg_B", "Bldg_C", "Bldg_D", "Bldg_E", "Bldg_F"):
    print(nm, tris([bpy.data.objects[nm], bpy.data.objects[nm + "_WinA"], bpy.data.objects[nm + "_WinB"]]))
print("van", tris([van]), "drone", tris([o for o in c.all_objects if o.name.startswith(("Drone", "Rotor"))]))
print("kit total", tris(c))
