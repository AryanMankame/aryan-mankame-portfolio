"""Hero workstation: top-floor room of a building at the city edge. Budget 8k tris."""
exec(open("/Users/aryanmankame/portfolio-website/blender/lowpoly.py").read())
from math import pi, cos, sin

clear_coll("Hero")
c = coll("Hero")
S = []
F = 20.2          # room floor
DZ = F + 0.75     # desk top

# ── building body: procedural facade (lit offices) + beveled corner piers + floor ledges
S.append(fbox("body", (14, 10, 20), (0, 0, 10), c, bev=0.18))
for x in (-7.05, 7.05):
    for y in (-5.05, 5.05):
        S.append(bbox(f"pier{x}{y}", (0.6, 0.6, 20.2), (x, y, 10.1), "WallLight", c, bev=0.08))
for z in (7.0, 14.0):
    S.append(bbox(f"ledge{z}", (14.5, 10.5, 0.3), (0, 0, z), "Trim", c, bev=0.06))
S.append(bbox("entrance", (4.4, 0.6, 3.2), (0, -5.25, 1.6), "Trim", c, bev=0.06))
S.append(box("entrance_glow", (3.6, 0.1, 2.4), (0, -5.56, 1.3), "GlowWarm", c))

# ── room shell
S.append(box("floor", (14, 10, 0.2), (0, 0, F - 0.1), "WallDark", c))
S.append(box("rug", (3.0, 2.2, 0.02), (0, 3.0, F + 0.01), "Fabric", c))
S.append(box("ceil", (14.6, 10.6, 0.4), (0, 0, F + 4.8), "WallLight", c))
S.append(box("wallL", (0.25, 10, 4.6), (-6.88, 0, F + 2.3), "Wall", c))
S.append(box("wallR", (0.25, 10, 4.6), (6.88, 0, F + 2.3), "Wall", c))
S.append(box("wallB", (14, 0.25, 4.6), (0, -4.88, F + 2.3), "Wall", c))
# floor-to-ceiling window toward the city (+Y here == -Z in three.js)
S.append(box("sill", (14, 0.32, 0.16), (0, 5, F + 0.08), "WallDark", c))
S.append(box("lintel", (14, 0.32, 0.5), (0, 5, F + 4.35), "WallDark", c))
for x in (-6.7, -3.6, 3.6, 6.7):
    S.append(box(f"mull{x}", (0.12, 0.16, 4.1), (x, 5, F + 2.15), "Metal", c))

# ── rooftop
S.append(box("ac1", (2.2, 1.6, 1.1), (-3.5, -2, F + 5.55), "Metal", c))
S.append(box("ac2", (1.6, 1.6, 0.9), (3.8, -1.2, F + 5.45), "Metal", c))
S.append(cyl("antenna", 0.06, 4, 6, (5.6, 3, F + 5.0), "Metal", c))
S.append(ico("beacon", 0.22, (5.6, 3, F + 9.05), "GlowRed", c, sub=1))

# ── desk
S.append(bbox("desktop", (1.8, 0.8, 0.06), (0, 3.4, DZ), "Wood", c, bev=0.012))
for sx in (-0.84, 0.84):
    for sy in (3.06, 3.74):
        S.append(box(f"leg{sx}{sy}", (0.05, 0.05, 0.72), (sx, sy, F + 0.36), "Metal", c))
S.append(bbox("drawer", (0.42, 0.7, 0.5), (0.6, 3.4, F + 0.45), "WallDark", c, bev=0.01))

# ── monitor (Screen is separate: the web app paints a live terminal on it)
S.append(box("mon_base", (0.28, 0.2, 0.02), (0, 3.62, DZ + 0.04), "WallDark", c))
S.append(box("mon_neck", (0.05, 0.04, 0.3), (0, 3.66, DZ + 0.18), "WallDark", c))
S.append(bbox("mon_bezel", (0.96, 0.04, 0.57), (0, 3.63, DZ + 0.47), "WallDark", c, bev=0.008))
screen = plane_uv("Screen", 0.9, 0.506, (0, 3.6085, DZ + 0.47), "Screen", c)

# second (portrait) monitor + ceiling light strips + floor lamp
S.append(bbox("mon2_bezel", (0.36, 0.04, 0.6), (-0.72, 3.66, DZ + 0.5), "WallDark", c, rot=(0, 0, 0.35), bev=0.006))
scr2 = plane_uv("Screen2", 0.32, 0.55, (0, 0, 0), "Screen", c)   # code-editor screen, painted in three.js
scr2.rotation_euler = (0, 0, 0.35)
scr2.location = (-0.72 + 0.022 * __import__("math").sin(0.35), 3.66 - 0.022 * __import__("math").cos(0.35), DZ + 0.5)
S.append(box("mon2_neck", (0.04, 0.04, 0.22), (-0.72, 3.68, DZ + 0.13), "WallDark", c))
for x in (-4.5, 4.5):
    S.append(box(f"ceil_led{x}", (0.12, 7.5, 0.04), (x, 0, F + 4.56), "GlowWhite", c))
S.append(cyl("flamp_pole", 0.025, 1.7, 6, (-3.2, 3.9, F), "Metal", c))
S.append(cyl("flamp_shade", 0.22, 0.3, 10, (-3.2, 3.9, F + 1.65), "Fabric", c, r2=0.16))
S.append(ico("flamp_glow", 0.1, (-3.2, 3.9, F + 1.72), "GlowWarm", c))

# ── desk props
S.append(box("kb", (0.46, 0.15, 0.02), (-0.05, 3.2, DZ + 0.04), "WallDark", c))
S.append(box("kb_keys", (0.42, 0.11, 0.006), (-0.05, 3.2, DZ + 0.053), "Trim", c))
S.append(box("mouse", (0.06, 0.1, 0.025), (0.33, 3.2, DZ + 0.045), "WallDark", c))
S.append(cyl("mug", 0.04, 0.1, 8, (0.6, 3.22, DZ + 0.03), "Trim", c))
S.append(box("notebook", (0.22, 0.3, 0.02), (-0.62, 3.3, DZ + 0.04), "GlowViolet", c, rot=(0, 0, 0.25)))
S.append(cyl("lamp_base", 0.08, 0.02, 8, (0.78, 3.66, DZ + 0.03), "Metal", c))
S.append(box("lamp_arm1", (0.02, 0.02, 0.42), (0.78, 3.62, DZ + 0.24), "Metal", c, rot=(0.2, 0, 0)))
S.append(box("lamp_arm2", (0.02, 0.02, 0.3), (0.78, 3.47, DZ + 0.47), "Metal", c, rot=(-1.0, 0, 0)))
S.append(cyl("lamp_shade", 0.09, 0.12, 8, (0.78, 3.33, DZ + 0.58), "WallDark", c, r2=0.035, rot=(pi, 0, 0)))
S.append(ico("lamp_bulb", 0.035, (0.78, 3.33, DZ + 0.47), "GlowWarm", c))

# ── chair (pushed aside so it never blocks the monitor)
ch = [
    box("seat", (0.5, 0.5, 0.07), (0, 0, 0.48), "Fabric", c),
    box("back", (0.48, 0.06, 0.55), (0, -0.25, 0.86), "Fabric", c, rot=(-0.12, 0, 0)),
    cyl("post", 0.03, 0.42, 6, (0, 0, 0.06), "Metal", c),
]
for k in range(5):
    a = 2 * pi * k / 5
    ch.append(box(f"cl{k}", (0.32, 0.04, 0.03), (0.15 * cos(a), 0.15 * sin(a), 0.06), "Metal", c, rot=(0, 0, a)))
chair = join(ch, "chair")
set_origin(chair, (0, 0, 0))
chair.location = (-2.15, 1.75, F)   # pushed back-left: never between the camera and the desk
chair.rotation_euler = (0, 0, 1.15)
S.append(chair)

# ── small server rack in the corner (backend engineer's home lab)
S.append(bbox("rack", (0.7, 0.9, 1.9), (-5.9, 3.7, F + 0.95), "WallDark", c, bev=0.02))
for row in range(7):
    for col in range(3):
        m = "GlowTeal" if (row + col) % 3 else "GlowViolet"
        S.append(box(f"led{row}{col}", (0.05, 0.02, 0.03), (-6.08 + col * 0.12, 3.24, F + 0.4 + row * 0.22), m, c))
    S.append(box(f"slot{row}", (0.6, 0.02, 0.012), (-5.9, 3.245, F + 0.5 + row * 0.22), "Trim", c))

# ── plant + pendant light + shelf
S.append(cyl("pot", 0.25, 0.45, 8, (5.4, 4.1, F), "Concrete", c, r2=0.2))
S.append(ico("leaves", 0.45, (5.4, 4.1, F + 0.95), "Plant", c, sub=1, scale=(1, 1, 1.35)))
S.append(ico("leaves2", 0.3, (5.2, 3.9, F + 1.5), "Plant", c, sub=1))
S.append(cyl("cord", 0.008, 1.6, 4, (0, 3.2, F + 3.0), "WallDark", c))
S.append(cyl("pendant", 0.22, 0.2, 10, (0, 3.2, F + 2.85), "WallDark", c, r2=0.05))
S.append(ico("pendant_bulb", 0.07, (0, 3.2, F + 2.86), "GlowWarm", c))
for k, z in enumerate((F + 1.5, F + 2.1)):
    S.append(box(f"shelf{k}", (0.3, 1.6, 0.04), (6.6, 1.5, z), "Wood", c))
    for b in range(6):
        S.append(box(f"book{k}{b}", (0.22, 0.06, 0.26 + (b % 3) * 0.04), (6.6, 0.85 + b * 0.09, z + 0.15 + (b % 3) * 0.02),
                     ["Trim", "WallLight", "Wood", "GlowViolet"][b % 4] if b != 3 else "Trim", c))

static = join(S, "Hero_Static")
set_origin(static, (0, 0, 0))
print("tris", tris(c), "objects", [o.name for o in c.all_objects])
