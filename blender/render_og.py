"""Render the 1200x630 Open Graph still of Systems City (uses the district/kit collections in city.blend)."""
exec(open("/Users/aryanmankame/portfolio-website/blender/lowpoly.py").read())
import random
from math import radians, hypot

def b(x, y, z):  # three.js (x, y, z) -> blender (x, -z, y)
    return (x, -z, y)

clear_coll("OG")
og = coll("OG", solo=False)
for lc in bpy.context.view_layer.layer_collection.children:
    lc.exclude = lc.name not in ("OG", "Hero", "Bank", "Query", "Factory", "Mongo", "LabRow", "Kit")
    lc.hide_viewport = False

def place(coll_name, anchor):
    for o in bpy.data.collections[coll_name].objects:
        if o.parent is not None or o.type != "MESH" or o.name == "Card":
            continue
        d = o.copy()
        d.location = Vector(o.location) + Vector(anchor)
        og.objects.link(d)

ANCH = {"Hero": (0, 0, 113), "Bank": (-70, 0, 6), "Query": (-30, 0, -46), "Factory": (30, 0, -44), "Mongo": (125, 0, -25), "LabRow": (121.5, 0, 86)}
for name, a in ANCH.items():
    place(name, b(*a))

# hide the source collections from the render (keep only OG)
for lc in bpy.context.view_layer.layer_collection.children:
    lc.exclude = lc.name != "OG"

# ── ground + roads
box("og_ground_b", (900, 900, 0.1), (25, -20, -0.05), "Concrete", og)
for x in range(-120, 171, 20):
    box(f"og_rx{x}", (6, 246, 0.04), (x, -20, 0.02), "WallDark", og)
for z in range(-100, 141, 20):
    box(f"og_rz{z}", (296, 6, 0.04), (25, -z, 0.021), "WallDark", og)

# ── kit scatter on the same road grid (simplified exclusions)
rnd = random.Random(7)
VAR = ["A", "B", "C", "D", "E", "F"]
kit = {v: [bpy.data.objects[f"Bldg_{v}"], bpy.data.objects[f"Bldg_{v}_WinA"], bpy.data.objects[f"Bldg_{v}_WinB"]] for v in VAR}
lit = mat("GlowWarm")
TINTS = []
for i, hx in enumerate(["#3b4b74", "#46567f", "#34426b", "#4e5e8b", "#403f70", "#2f3d63"]):
    t = bpy.data.materials.get(f"og_tint{i}") or mat("Building").copy()
    t.name = f"og_tint{i}"
    t.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*hex_rgb(hx), 1)
    TINTS.append(t)
def excluded(x, z):
    near = lambda p, r: hypot(x - p[0], z - p[2]) < r
    if abs(x - 76) < 42 and abs(z - 30) < 31: return True
    if abs(x - 121.5) < 27 and abs(z - 86) < 13: return True
    if abs(x) < 16 and z > 70: return True
    return near((0, 0, 113), 16) or near((-70, 0, 6), 30) or near((-30, 0, -46), 28) or near((30, 0, -44), 33) or near((125, 0, -25), 16)
def put(v, x, z):
    rot = radians(90 * rnd.randrange(4)); s = 0.9 + rnd.random() * 0.15; sy = 0.85 + rnd.random() * 0.35
    for i, src in enumerate(kit[v]):
        d = src.copy()
        if i > 0 and rnd.random() < (0.42 if i == 1 else 0.3):
            d.data = src.data.copy(); d.data.materials[0] = lit
        d.location = b(x, 0, z); d.rotation_euler = (0, 0, rot); d.scale = (s, s, sy)
        og.objects.link(d)
        if i == 0:
            tint = rnd.choice(TINTS)
            for slot in d.material_slots:
                if slot.material and slot.material.name == "Building":
                    slot.link = "OBJECT"; slot.material = tint
for x in range(-120, 170, 20):
    for z in range(-100, 140, 20):
        cx, cz = x + 10, z + 10
        if excluded(cx, cz): continue
        centre = max(0, 1 - hypot(cx - 20, cz - 10) / 150)
        if rnd.random() < 0.45:
            for ox, oz in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
                if rnd.random() < 0.15: continue
                put("B" if rnd.random() < 0.35 + centre * 0.5 else "A", cx + ox * 3.5, cz + oz * 3.5)
        else:
            q = rnd.random()
            put("D" if centre > 0.45 and q < 0.45 else "C" if q < 0.35 else "F" if q < 0.7 else "E", cx, cz)

# ── logistics pad: intersections + one glowing route
box("og_pad", (72, 50, 0.1), b(76, 0.05, 30), "WallDark", og)
dot = cyl("og_dot", 0.42, 0.22, 8, (0, 0, -50), "GlowViolet", og)
for j in range(15):
    for i in range(20):
        d = dot.copy(); d.location = b(76 - 33 + i * 66 / 19 + rnd.uniform(-0.6, 0.6), 0.2, 30 - 22 + j * 44 / 14 + rnd.uniform(-0.6, 0.6)); og.objects.link(d)
route = [(-27, -17), (-27, -8), (-12, -8), (-12, 2), (4, 2), (4, 10), (20, 10), (20, 18), (28, 18)]
for k in range(len(route) - 1):
    (x0, z0), (x1, z1) = route[k], route[k + 1]
    box(f"og_route{k}", (abs(x1 - x0) + 0.5, abs(z1 - z0) + 0.5, 0.2), b(76 + (x0 + x1) / 2, 0.38, 30 + (z0 + z1) / 2), "GlowTeal", og)

# ── packet routes on the main roads
for (x0, z0, x1, z1) in [(0, 100, -60, 100), (-60, 100, -60, 20), (-20, -20, 40, -20), (40, -20, 120, -20), (60, 0, 60, 100), (120, -20, 120, 80)]:
    box(f"og_pk{x0}{z0}", (abs(x1 - x0) + 0.3, abs(z1 - z0) + 0.3, 0.06), b((x0 + x1) / 2 + 1.3, 0.1, (z0 + z1) / 2 + 1.3), "GlowTeal", og)

# ── lights, world, camera
for n in ("og_sun", "og_fill"):
    if bpy.data.objects.get(n): bpy.data.objects.remove(bpy.data.objects[n])
sun = bpy.data.objects.new("og_sun", bpy.data.lights.new("og_sun", "SUN")); og.objects.link(sun)
sun.data.energy = 2.2; sun.data.color = (1.0, 0.72, 0.56); sun.rotation_euler = (radians(62), 0, radians(-35))
fill = bpy.data.objects.new("og_fill", bpy.data.lights.new("og_fill", "SUN")); og.objects.link(fill)
fill.data.energy = 0.6; fill.data.color = (0.55, 0.62, 1.0); fill.rotation_euler = (radians(55), 0, radians(150))
w = bpy.context.scene.world
w.use_nodes = True
bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = (0.010, 0.013, 0.040, 1); bg.inputs[1].default_value = 1.0

cam = bpy.data.objects.get("OGCam") or bpy.data.objects.new("OGCam", bpy.data.cameras.new("OGCam"))
if cam.name not in og.objects: og.objects.link(cam)
cam.data.lens = 30
cam.location = b(-35, 138, 222)
tgt = Vector(b(42, 0, 8))
cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
sc = bpy.context.scene
sc.camera = cam
sc.render.engine = "BLENDER_EEVEE_NEXT"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1200, 630, 100
sc.eevee.taa_render_samples = 64
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.render.image_settings.file_format = "JPEG"
sc.render.image_settings.quality = 88
# compositor bloom
sc.use_nodes = True
nt = sc.node_tree
for n in list(nt.nodes): nt.nodes.remove(n)
bpy.context.view_layer.use_pass_mist = True
w.mist_settings.start = 120; w.mist_settings.depth = 420; w.mist_settings.falloff = "QUADRATIC"
rl = nt.nodes.new("CompositorNodeRLayers"); gl = nt.nodes.new("CompositorNodeGlare"); co = nt.nodes.new("CompositorNodeComposite")
mix = nt.nodes.new("CompositorNodeMixRGB"); mix.blend_type = "MIX"; mix.inputs[2].default_value = (0.016, 0.019, 0.055, 1)
gl.glare_type = "BLOOM" if "BLOOM" in [i.identifier for i in gl.bl_rna.properties["glare_type"].enum_items] else "FOG_GLOW"
gl.threshold = 1.0
try: gl.size = 7
except Exception: pass
nt.links.new(rl.outputs["Image"], mix.inputs[1]); nt.links.new(rl.outputs["Mist"], mix.inputs[0])
nt.links.new(mix.outputs[0], gl.inputs["Image"]); nt.links.new(gl.outputs["Image"], co.inputs["Image"])
sc.render.filepath = "/Users/aryanmankame/portfolio-website/blender/raw/og-city.jpg"
print("objects in OG:", len(og.objects), "glare:", gl.glare_type)
