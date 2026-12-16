"""Bank tower, Query engine, JobHunter factory, Mongo-Bolt station, Lab row.
Blender coords: front faces -Y (three.js +Z). Origin = district base centre."""
exec(open("/Users/aryanmankame/portfolio-website/blender/lowpoly.py").read())
from math import pi, cos, sin, radians

def windows(S, c, w, d, z0, z1, step, inset=0.07, lit=0.3, seed=1, band=0.9, edge=0.6, cx=0.0, cy=0.0):
    """Horizontal window bands on all four faces of a w×d footprint between z0..z1."""
    import random
    rnd = random.Random(seed)
    z = z0 + step * 0.5
    k = 0
    while z < z1 - 0.4:
        for face, (sx, sy, px, py) in enumerate([(w - 2 * edge, 0.14, 0, -d / 2 - inset),
                                                  (w - 2 * edge, 0.14, 0, d / 2 + inset),
                                                  (0.14, d - 2 * edge, -w / 2 - inset, 0),
                                                  (0.14, d - 2 * edge, w / 2 + inset, 0)]):
            m = "GlowWarm" if rnd.random() < lit else "Glass"
            S.append(box(f"win{seed}_{k}_{face}", (sx, sy, band), (cx + px, cy + py, z), m, c))
        z += step
        k += 1

# ═══════════════════════════ BANK TOWER (budget 15k) ═══════════════════════════
clear_coll("Bank"); c = coll("Bank"); S = []
# server hall
S.append(box("hall", (36, 26, 6), (0, 0, 3), "WallDark", c))
S.append(box("hall_roof", (36.6, 26.6, 0.4), (0, 0, 6.1), "Wall", c))
for k in range(9):  # glowing server-rack slits along the front
    S.append(box(f"slit{k}", (2.6, 0.12, 0.35), (-14 + k * 3.5, -13.04, 1.3), "GlowTeal", c))
for k in range(9):
    S.append(box(f"slitb{k}", (2.6, 0.12, 0.35), (-14 + k * 3.5, 13.04, 1.3), "GlowTeal", c))
S.append(box("door", (4, 0.14, 3), (12, -13.05, 1.5), "GlowWarm", c))
# counter display frame on the hall facade (screen painted in three.js)
S.append(box("counter_frame", (8.6, 0.3, 3.4), (-6, -13.12, 3.6), "Metal", c))
plane_uv("Counter_Screen", 8.0, 2.8, (-6, -13.3, 3.6), "Screen", c)
# tower with setbacks
for (w, z0, z1, seed) in [(16, 6.5, 30, 11), (13, 30, 50, 12), (10, 50, 62, 13)]:
    S.append(box(f"tower{w}", (w, w, z1 - z0), (0, 0, (z0 + z1) / 2), "Wall", c))
    S.append(box(f"ledge{w}", (w + 0.6, w + 0.6, 0.5), (0, 0, z1), "GlowTeal" if w == 10 else "WallLight", c))
    windows(S, c, w, w, z0, z1, 2.6, lit=0.35, seed=seed)
    for sx in (-1, 1):
        for sy in (-1, 1):
            S.append(box(f"fin{w}{sx}{sy}", (0.5, 0.5, z1 - z0), (sx * w / 2, sy * w / 2, (z0 + z1) / 2), "WallLight", c))
S.append(box("crown", (7, 7, 2.5), (0, 0, 63.5), "WallLight", c))
S.append(cyl("spire", 0.25, 8, 6, (0, 0, 64.7), "Metal", c, r2=0.05))
S.append(ico("spire_light", 0.35, (0, 0, 72.8), "GlowRed", c))
join(S, "Bank_Static")

# five service blocks on the hall roof (merged into one by scroll in three.js)
for i, x in enumerate((-12, -6, 0, 6, 12)):
    parts = [box(f"sv{i}", (3, 3, 2.6), (x, -9.5, 6.3 + 1.3), "WallLight", c),
             box(f"svc{i}", (3.1, 3.1, 0.35), (x, -9.5, 6.3 + 2.75), "GlowTeal", c),
             box(f"svl{i}", (1.6, 0.1, 0.25), (x, -11.03, 6.3 + 1.6), "GlowTeal", c)]
    o = join(parts, f"Service_{i}")
    set_origin(o, (x, -9.5, 6.3))
merged = join([box("svm", (7, 5, 4), (0, -9.5, 6.3 + 2), "WallLight", c),
               box("svmc", (7.2, 5.2, 0.45), (0, -9.5, 6.3 + 4.2), "GlowTeal", c),
               box("svml", (4.4, 0.1, 0.4), (0, -12.03, 6.3 + 2.4), "GlowTeal", c)], "Service_Merged")
set_origin(merged, (0, -9.5, 6.3))

# short-lived OAuth "key" tokens (orbit + shrink in three.js)
for i in range(3):
    parts = [torus(f"kr{i}", 0.55, 0.14, 10, 4, (0, 0, 0), "GlowViolet", c, rot=(pi / 2, 0, 0)),
             box(f"ks{i}", (1.5, 0.16, 0.22), (1.25, 0, 0), "GlowViolet", c),
             box(f"kt{i}a", (0.18, 0.16, 0.42), (1.55, 0, -0.25), "GlowViolet", c),
             box(f"kt{i}b", (0.18, 0.16, 0.3), (1.85, 0, -0.2), "GlowViolet", c)]
    o = join(parts, f"Key_{i}")
    set_origin(o, (0.7, 0, 0))
    o.location = (0, 0, 0)
print("bank tris", tris(c))

# ═══════════════════════════ QUERY ENGINE (budget 6k) ═══════════════════════════
clear_coll("Query"); c = coll("Query"); S = []
WELLS = [(-13, -5), (0, -12), (12, -3)]   # blender xy  (three: (-13,5) (0,12) (12,3))
for i, (x, y) in enumerate(WELLS):
    S.append(cyl(f"well{i}", 3, 3, 12, (x, y, 0), "Concrete", c))
    S.append(torus(f"rim{i}", 3, 0.28, 12, 4, (x, y, 3.0), "WallLight", c))
    S.append(cyl(f"liquid{i}", 2.7, 0.12, 12, (x, y, 2.75), "GlowTeal", c))
    # sign post (canvas-texture label painted in three.js)
    S.append(box(f"post{i}", (0.18, 0.18, 2.6), (x - 2.2, y - 3.0, 1.3), "Metal", c))
    S.append(box(f"signb{i}", (3.4, 0.12, 1.1), (x - 2.2, y - 3.0, 2.9), "WallDark", c))
    plane_uv(f"Sign_{i}", 3.2, 0.95, (x - 2.2, y - 3.08, 2.9), "Screen", c)
    S.append(tube_path(f"pipe{i}", [(x, y, 3.2), (x, y, 5.0), (x * 0.35, y * 0.35, 6.6), (0, 0, 6.9)], 0.32, 6, "Metal", c))
S.append(cyl("pedestal", 1.6, 6.5, 6, (0, 0, 0), "WallLight", c))
S.append(cyl("pedestal_ring", 1.9, 0.35, 6, (0, 0, 6.3), "GlowTeal", c))
# billboard behind the prism, angled toward the camera
bb = [box("bb_pole1", (0.5, 0.5, 12), (-5, 0, 6), "Metal", c),
      box("bb_pole2", (0.5, 0.5, 12), (5, 0, 6), "Metal", c),
      box("bb_frame", (16.6, 0.5, 8.6), (0, 0.1, 14), "WallDark", c)]
bbo = join(bb, "bb")
set_origin(bbo, (0, 0, 0))
bbo.location = (-2, 18, 0); bbo.rotation_euler = (0, 0, 0.56)
apply_tf(bbo)
S.append(bbo)
scr = plane_uv("Billboard_Screen", 15.6, 7.6, (0, -0.2, 14), "Screen", c)
apply_tf(scr)                                   # bake the local offset first
scr.location = (-2, 18, 0); scr.rotation_euler = (0, 0, 0.56)
apply_tf(scr)
set_origin(scr, (-2 + 0.2 * sin(0.56), 18 - 0.2 * cos(0.56), 14))
join(S, "Query_Static")
prism_o = cyl("Prism", 2.7, 4.6, 3, (0, 0, -2.3), "GlowViolet", c)   # triangular prism, origin at its centre
prism_o.location = (0, 0, 9.6)
set_origin(prism_o, (0, 0, 9.6))
# light fan: prism -> billboard
beams = []
for k, off in enumerate((-4.5, 0, 4.5)):
    a, b = Vector((0, 0, 9.6)), Vector((-2 + off * cos(0.56), 18 + off * sin(0.56) - 0.5, 14))
    d = b - a
    o = cyl(f"beam{k}", 0.12, d.length, 4, a, "GlowTeal", c, r2=0.45)
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    beams.append(o)
join(beams, "Beams")
print("query tris", tris(c))

# ═══════════════════════════ JOBHUNTER FACTORY (budget 12k) ═══════════════════════════
clear_coll("Factory"); c = coll("Factory"); S = []
S.append(box("hall", (26, 14, 9), (0, 6, 4.5), "Wall", c))
for k in range(4):  # sawtooth roof: slanted roof + lit clerestory glass
    x0 = -13 + k * 6.5
    # triangle with its vertical (glazed) face on +X, the side the camera sees
    tooth = prism(f"tooth{k}", [(0, 0), (6.5, 0), (6.5, 3.2)], 14, (x0, 13, 9), "WallLight", c, rot=(pi / 2, 0, 0))
    S.append(tooth)
    S.append(box(f"clere{k}", (0.12, 13.6, 2.6), (x0 + 6.42, 6, 10.4), "GlowWarm", c))
S.append(cyl("chimney", 1.1, 9, 10, (9, 10, 9), "Concrete", c))
S.append(cyl("chimney_band", 1.2, 0.6, 10, (9, 10, 16.5), "GlowViolet", c))
S.append(box("doorway", (5, 0.14, 4), (-10, -1.03, 2), "GlowWarm", c))
for k in range(5):
    S.append(box(f"fwin{k}", (3, 0.14, 1.2), (-2 + k * 3.4, -1.04, 5.6), "GlowWarm" if k % 2 == 0 else "Glass", c))
# conveyor from the doorway to the bins (cards ride on top at z≈1.45, animated in three.js)
S.append(box("conv_frame", (40, 3, 0.7), (4, -8, 0.95), "Metal", c))
S.append(box("conv_belt", (40, 2.6, 0.12), (4, -8, 1.35), "WallDark", c))
for k in range(9):
    for sy in (-9.3, -6.7):
        S.append(box(f"cleg{k}{sy}", (0.25, 0.25, 0.7), (-15 + k * 4.6, sy, 0.35), "Metal", c))
S.append(box("chute", (6, 3, 0.7), (-12, -4.5, 0.95), "Metal", c))
# LLM scanner arch over the belt
S.append(box("arch_l", (0.9, 0.9, 5.4), (2, -10.2, 2.7), "WallDark", c))
S.append(box("arch_r", (0.9, 0.9, 5.4), (2, -5.8, 2.7), "WallDark", c))
S.append(box("arch_top", (1.6, 5.4, 1.1), (2, -8, 5.6), "WallDark", c))
S.append(box("arch_glow", (1.65, 5.45, 0.18), (2, -8, 5.0), "GlowViolet", c))
# ranked bins at the end of the belt
for i, (y, rim) in enumerate([(-4.6, "GlowTeal"), (-8, "GlowWarm"), (-11.4, "Trim")]):
    x = 26.5
    S.append(box(f"bin{i}_b", (3.2, 2.8, 0.2), (x, y, 0.1), "WallDark", c))
    for (sx, sy, px, py) in [(3.2, 0.2, 0, -1.3), (3.2, 0.2, 0, 1.3), (0.2, 2.8, -1.5, 0), (0.2, 2.8, 1.5, 0)]:
        S.append(box(f"bin{i}_{px}{py}", (sx, sy, 1.6), (x + px, y + py, 0.8), "WallLight", c))
    S.append(box(f"bin{i}_rim", (3.3, 2.9, 0.16), (x, y, 1.62), rim, c))
# latency gauge on a post near the camera side
S.append(box("gauge_post", (0.35, 0.35, 4.2), (14, -14.5, 2.1), "Metal", c))
S.append(cyl("gauge_body", 1.8, 0.4, 16, (14, -14.3, 5.4), "WallDark", c, rot=(pi / 2, 0, 0)))
join(S, "Factory_Static")
gf = plane_uv("Gauge_Face", 3.2, 3.2, (14, -14.72, 5.4), "Screen", c)
needle = box("Needle", (0.16, 0.08, 1.4), (0, 0, 0.6), "GlowWhite", c)
apply_tf(needle)
needle.location = (14, -14.8, 5.4)
needle.rotation_euler = (0, radians(-60), 0)
scan = box("ScanBar", (1.0, 4.4, 0.16), (2, -8, 4.2), "GlowViolet", c)
card = box("Card", (1.1, 0.75, 0.06), (0, 0, 0), "GlowWhite", c)
card.location = (0, 0, -20)   # template: hidden under ground, instanced in three.js
print("factory tris", tris(c))

# ═══════════════════════════ MONGO-BOLT STATION (budget 3k) ═══════════════════════════
clear_coll("Mongo"); c = coll("Mongo"); S = []
S.append(cyl("plinth", 8, 0.6, 6, (0, 0, 0), "Concrete", c))
for k in range(3):
    z = 0.6 + k * 3.6
    S.append(cyl(f"disk{k}", 5, 3.2, 20, (0, 0, z), "WallLight", c))
    S.append(cyl(f"seam{k}", 5.12, 0.25, 20, (0, 0, z + 3.2), "GlowTeal", c))
S.append(cyl("cap", 4.4, 0.5, 20, (0, 0, 11.6), "Wall", c))
bolt_pts = [(-0.6, 3.4), (1.2, 3.4), (0.2, 0.6), (1.5, 0.6), (-1.0, -3.6), (-0.1, -0.4), (-1.4, -0.4)]
bolt = prism("Bolt", bolt_pts, 0.6, (0, 0, 0), "GlowViolet", c, rot=(pi / 2, 0, 0))
apply_tf(bolt)
bolt.location = (0, -5.25, 6.4)
set_origin(bolt, (0, -5.25, 6.4))
join(S, "Mongo_Static")
ring = torus("Ring", 8.5, 0.22, 32, 4, (0, 0, 6.2), "GlowTeal", c, rot=(radians(12), 0, 0))
print("mongo tris", tris(c))

# ═══════════════════════════ LAB ROW (budget 4k + 4k) ═══════════════════════════
clear_coll("LabRow"); c = coll("LabRow"); S = []
LX, GX = -11.5, 11.5        # lab / gym centres (labrow origin = midpoint)
# EHM-Cervix lab
S.append(box("lab", (12, 10, 8), (LX, 0, 4), "WallLight", c))
S.append(box("lab_band", (12.2, 10.2, 0.6), (LX, 0, 6.2), "GlowTeal", c))
windows(S, c, 12, 10, 0.4, 5.6, 2.6, lit=0.5, seed=21, cx=LX)
dome = bpy.data.objects.new("dome", bpy.data.meshes.new("dome"))
bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=6, radius=3.2)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.01], context="VERTS")
bm.to_mesh(dome.data); bm.free(); dome.data.materials.append(mat("Trim")); c.objects.link(dome)
for p in dome.data.polygons: p.use_smooth = False
dome.location = (LX - 2.5, 0.5, 8); S.append(dome)
S.append(box("dome_slit", (0.6, 0.1, 2.6), (LX - 2.5, -2.4, 9.4), "GlowWarm", c, rot=(0.6, 0, 0)))
# rooftop microscope landmark
MX, MY, MZ = LX + 3, -0.5, 8
S += [box("ms_base", (2.6, 3.0, 0.5), (MX, MY, MZ + 0.25), "WallDark", c),
      box("ms_arm", (0.9, 0.9, 4.0), (MX, MY + 1.0, MZ + 2.4), "WallDark", c, rot=(-0.25, 0, 0)),
      box("ms_stage", (2.0, 1.6, 0.25), (MX, MY - 0.4, MZ + 2.0), "Metal", c),
      cyl("ms_tube", 0.45, 3.0, 10, (MX, MY + 0.2, MZ + 2.7), "Metal", c, rot=(-0.35, 0, 0)),
      cyl("ms_eye", 0.32, 0.9, 8, (MX, MY + 1.15, MZ + 5.4), "WallDark", c, rot=(-0.35, 0, 0)),
      cyl("ms_lens", 0.3, 0.4, 8, (MX, MY + 0.15, MZ + 2.35), "GlowViolet", c)]
S.append(box("lab_door", (2.4, 0.12, 2.8), (LX, -5.07, 1.4), "GlowWarm", c))
S.append(box("lab_sign_b", (6.6, 0.2, 1.6), (LX, -5.12, 6.95), "WallDark", c))
# FitTrackMe gym
S.append(box("gym", (14, 12, 10), (GX, 0, 5), "Wall", c))
windows(S, c, 14, 12, 0.5, 8.5, 3.0, lit=0.4, seed=31, cx=GX)
S.append(box("gym_entry", (4, 0.14, 3.2), (GX - 3, -6.07, 1.6), "GlowWarm", c))
S.append(box("gym_roof", (14.4, 12.4, 0.4), (GX, 0, 10.2), "WallLight", c))
S += [cyl("db_bar", 0.18, 6, 6, (GX - 3, 2.5, 11.4), "Metal", c, rot=(0, pi / 2, 0)),
      cyl("db_l", 1.0, 0.8, 10, (GX - 3.3, 2.5, 11.4), "GlowViolet", c, rot=(0, pi / 2, 0)),
      cyl("db_r", 1.0, 0.8, 10, (GX + 2.5, 2.5, 11.4), "GlowViolet", c, rot=(0, pi / 2, 0))]
S.append(box("score_frame", (9.0, 0.4, 3.6), (GX, -6.2, 12.2), "Metal", c))
S.append(box("score_post1", (0.3, 0.3, 2.2), (GX - 3.5, -6.2, 10.5), "Metal", c))
S.append(box("score_post2", (0.3, 0.3, 2.2), (GX + 3.5, -6.2, 10.5), "Metal", c))
join(S, "LabRow_Static")
plane_uv("Scoreboard_Screen", 8.4, 3.1, (GX, -6.42, 12.2), "Screen", c)
plane_uv("Lab_Screen", 6.2, 1.3, (LX, -5.24, 6.95), "Screen", c)
print("labrow tris", tris(c))
