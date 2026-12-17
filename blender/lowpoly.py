"""
Shared helpers for the Systems City assets.
Run inside Blender:  exec(open(".../blender/lowpoly.py").read())

Conventions
- Metres, Z up in Blender. The glTF exporter converts to +Y up:
  three (x, y, z) == blender (x, -y, z->y)   i.e. blender y = -three z.
- "Front" of an asset faces Blender -Y  (== three +Z, toward the default camera side).
- Each district lives in its own collection, modelled around (0,0,0) = district base centre.
- Static parts are joined into one multi-material mesh per district; anything the
  web app animates is a separate, clearly named object with its origin at its pivot.
"""
import bpy, bmesh, math, os
from mathutils import Vector, Matrix, Euler

ROOT = "/Users/aryanmankame/portfolio-website"
RAW = os.path.join(ROOT, "blender", "raw")
os.makedirs(RAW, exist_ok=True)

def _lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(_lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))

# name: (base colour, emission colour, emission strength, roughness, metallic)
PALETTE = {
    "Wall":       ("#2b3858", None, 0, 0.92, 0.0),
    "WallLight":  ("#3c4c78", None, 0, 0.90, 0.0),
    "WallDark":   ("#1a2340", None, 0, 0.92, 0.0),
    "Trim":       ("#55669a", None, 0, 0.80, 0.0),
    "Metal":      ("#6b7896", None, 0, 0.45, 0.6),
    "Glass":      ("#0c1326", None, 0, 0.25, 0.0),
    "Wood":       ("#6b5140", None, 0, 0.80, 0.0),
    "Fabric":     ("#2a3352", None, 0, 1.00, 0.0),
    "Plant":      ("#2f7a62", None, 0, 0.90, 0.0),
    "Concrete":   ("#232c47", None, 0, 1.00, 0.0),
    "Building":   ("#c9d2e6", None, 0, 0.92, 0.0),   # near-white: tinted per instance in three.js
    "GlowWarm":   ("#ffb057", "#ffb057", 3.5, 0.9, 0.0),
    "GlowTeal":   ("#14b8a6", "#14b8a6", 3.5, 0.6, 0.0),
    "GlowViolet": ("#7c3aed", "#8b5cf6", 3.5, 0.6, 0.0),
    "GlowWhite":  ("#e6ebf5", "#e6ebf5", 2.0, 0.6, 0.0),
    "GlowRed":    ("#f43f5e", "#f43f5e", 3.0, 0.6, 0.0),
    "Screen":     ("#03110f", "#14b8a6", 1.0, 0.4, 0.0),
    # v2 — runtime replaces Facade/FacadeGlass with procedural window textures (UVs are in metres)
    "Facade":      ("#d6dbe6", None, 0, 0.85, 0.0),
    "FacadeGlass": ("#9fb0cc", None, 0, 0.30, 0.0),
    "Roof":        ("#262d4a", None, 0, 0.95, 0.0),
    "Foliage":     ("#2c6a55", None, 0, 0.90, 0.0),
    "Bark":        ("#4b3b30", None, 0, 0.95, 0.0),
    "CarPaint":    ("#d0d6e2", None, 0, 0.35, 0.3),   # tinted per instance in three.js
    "Rubber":      ("#141925", None, 0, 0.90, 0.0),
}

def mat(name):
    m = bpy.data.materials.get(name)
    if m:
        return m
    base, em, strength, rough, metal = PALETTE[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*hex_rgb(base), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if em:
        key = "Emission Color" if "Emission Color" in b.inputs else "Emission"
        b.inputs[key].default_value = (*hex_rgb(em), 1)
        b.inputs["Emission Strength"].default_value = strength
    m.diffuse_color = (*hex_rgb(base), 1)
    return m

# ───────────────────────── collections ─────────────────────────
def coll(name, solo=True):
    c = bpy.data.collections.get(name)
    if not c:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
    if solo:
        for lc in bpy.context.view_layer.layer_collection.children:
            lc.exclude = lc.name != name
    return c

def clear_coll(name):
    c = bpy.data.collections.get(name)
    if not c:
        return
    for o in list(c.all_objects):
        me = o.data if o.type == "MESH" else None
        bpy.data.objects.remove(o, do_unlink=True)
        if me and me.users == 0:
            bpy.data.meshes.remove(me)

# ───────────────────────── primitives ─────────────────────────
def _obj(name, bm, c, m):
    for f in bm.faces:
        f.smooth = False
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat(m))
    ob = bpy.data.objects.new(name, me)
    c.objects.link(ob)
    return ob

def box(name, size, loc, m, c, rot=(0, 0, 0)):
    """Axis box centred on loc."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    ob = _obj(name, bm, c, m)
    ob.location = loc
    ob.rotation_euler = rot
    return ob

def cyl(name, r, h, n, loc, m, c, rot=(0, 0, 0), r2=None, base=True):
    """Cylinder/cone. If base=True, loc is the centre of the bottom cap (origin there)."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h)
    if base:
        bmesh.ops.translate(bm, vec=Vector((0, 0, h / 2)), verts=bm.verts)
    ob = _obj(name, bm, c, m)
    ob.location = loc
    ob.rotation_euler = rot
    return ob

def ico(name, r, loc, m, c, sub=1, scale=(1, 1, 1)):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    ob = _obj(name, bm, c, m)
    ob.location = loc
    return ob

def torus(name, R, r, nu, nv, loc, m, c, rot=(0, 0, 0)):
    bm = bmesh.new()
    verts = []
    for i in range(nu):
        a = 2 * math.pi * i / nu
        ring = []
        for j in range(nv):
            b = 2 * math.pi * j / nv
            x = (R + r * math.cos(b)) * math.cos(a)
            y = (R + r * math.cos(b)) * math.sin(a)
            z = r * math.sin(b)
            ring.append(bm.verts.new((x, y, z)))
        verts.append(ring)
    for i in range(nu):
        for j in range(nv):
            bm.faces.new((verts[i][j], verts[(i + 1) % nu][j], verts[(i + 1) % nu][(j + 1) % nv], verts[i][(j + 1) % nv]))
    ob = _obj(name, bm, c, m)
    ob.location = loc
    ob.rotation_euler = rot
    return ob

def prism(name, pts2d, h, loc, m, c, rot=(0, 0, 0)):
    """Extrude a 2D polygon (XY) up by h. Origin at loc (bottom)."""
    bm = bmesh.new()
    bot = [bm.verts.new((x, y, 0)) for x, y in pts2d]
    top = [bm.verts.new((x, y, h)) for x, y in pts2d]
    n = len(pts2d)
    bm.faces.new(list(reversed(bot)))
    bm.faces.new(top)
    for i in range(n):
        bm.faces.new((bot[i], bot[(i + 1) % n], top[(i + 1) % n], top[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = _obj(name, bm, c, m)
    ob.location = loc
    ob.rotation_euler = rot
    return ob

def plane_uv(name, w, h, loc, m, c, facing="-Y"):
    """Quad with 0..1 UVs (for canvas textures). Faces -Y (toward the camera side) by default."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    if facing == "-Y":
        co = [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)]
    elif facing == "+Z":
        co = [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)]
    else:
        raise ValueError(facing)
    vs = [bm.verts.new(p) for p in co]
    f = bm.faces.new(vs)
    for loop, (u, v) in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        loop[uv].uv = (u, v)
    ob = _obj(name, bm, c, m)
    ob.location = loc
    return ob

def tube_path(name, pts, r, n, m, c):
    """Low-poly pipe through 3D points (straight segments joined)."""
    parts = []
    for i in range(len(pts) - 1):
        a, b = Vector(pts[i]), Vector(pts[i + 1])
        d = b - a
        o = cyl(f"{name}_{i}", r, d.length, n, a, m, c)
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
        parts.append(o)
        parts.append(ico(f"{name}_j{i}", r * 1.25, b, m, c, sub=1))
    return join(parts, name)

# ───────────────────────── v2: bevels + facade UVs ─────────────────────────
def bevel(ob, w, seg=1):
    """Chamfer every edge (catches light at a distance; kills the 'blurry box' look)."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=w, offset_type="OFFSET", segments=seg,
                    profile=0.5, affect="EDGES", clamp_overlap=True)
    for f in bm.faces:
        f.smooth = False
    bm.to_mesh(ob.data)
    bm.free()
    return ob

def bbox(name, size, loc, m, c, rot=(0, 0, 0), bev=0.0, seg=1):
    ob = box(name, size, loc, m, c, rot)
    return bevel(ob, bev, seg) if bev > 0 else ob

def facade_uv(ob, facade="Facade", roof="Roof", trim="Trim"):
    """Walls -> facade material with UVs in metres (u along the wall, v = height),
    tops -> roof, chamfers -> trim. Uses world coords so a building's walls line up."""
    bpy.context.view_layer.update()
    me = ob.data
    names = [s.material.name for s in ob.material_slots]
    for nm in (facade, roof, trim):
        if nm not in names:
            me.materials.append(mat(nm))
            names.append(nm)
    bm = bmesh.new()
    bm.from_mesh(me)
    uv = bm.loops.layers.uv.verify()
    mw = ob.matrix_world
    rot = mw.to_3x3()
    for f in bm.faces:
        n = (rot @ f.normal).normalized()
        if n.z > 0.85:
            f.material_index = names.index(roof)
        elif abs(n.z) < 0.35:
            f.material_index = names.index(facade)
        else:
            f.material_index = names.index(trim)
        for l in f.loops:
            p = mw @ l.vert.co
            if abs(n.z) >= 0.85:
                l[uv].uv = (p.x, p.y)
            elif abs(n.x) >= abs(n.y):
                l[uv].uv = (p.y if n.x > 0 else -p.y, p.z)
            else:
                l[uv].uv = (-p.x if n.y > 0 else p.x, p.z)
    bm.to_mesh(me)
    bm.free()
    return ob

def fbox(name, size, loc, c, bev=0.15, facade="Facade", roof="Roof", trim="Trim"):
    """Beveled building volume with facade UVs (loc = centre)."""
    ob = bbox(name, size, loc, facade, c, bev=bev)
    return facade_uv(ob, facade, roof, trim)

def oct_prism(name, w, d, ch, h, loc, m, c):
    """Chamfered-corner footprint (octagon) extruded to h; loc = base centre."""
    hw, hd = w / 2, d / 2
    pts = [(-hw + ch, -hd), (hw - ch, -hd), (hw, -hd + ch), (hw, hd - ch), (hw - ch, hd), (-hw + ch, hd), (-hw, hd - ch), (-hw, -hd + ch)]
    return prism(name, pts, h, loc, m, c)

# ───────────────────────── utilities ─────────────────────────
def join(objs, name):
    objs = [o for o in objs if o]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = name
    ob.data.name = name
    # merge duplicate material slots created by joining
    seen = {}
    for i, s in enumerate(ob.material_slots):
        seen.setdefault(s.material.name, i)
    me = ob.data
    for p in me.polygons:
        p.material_index = seen[ob.material_slots[p.material_index].material.name]
    bpy.ops.object.material_slot_remove_unused()
    return ob

def apply_tf(ob):
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

def set_origin(ob, world_pt):
    """Move the object origin to world_pt without moving geometry."""
    bpy.context.view_layer.update()          # matrix_world is stale after setting .location from Python
    mw = ob.matrix_world.copy()
    local = mw.inverted() @ Vector(world_pt)
    ob.data.transform(Matrix.Translation(-local))
    ob.matrix_world = mw @ Matrix.Translation(local)

def tris(c_or_objs):
    objs = c_or_objs.all_objects if hasattr(c_or_objs, "all_objects") else c_or_objs
    dg = bpy.context.evaluated_depsgraph_get()
    t = 0
    for o in objs:
        if o.type != "MESH":
            continue
        me = o.evaluated_get(dg).to_mesh()
        t += sum(len(p.vertices) - 2 for p in me.polygons)
        o.evaluated_get(dg).to_mesh_clear()
    return t

def export(coll_name, fname):
    c = coll(coll_name, solo=True)
    bpy.ops.object.select_all(action="DESELECT")
    objs = list(c.all_objects)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    path = os.path.join(RAW, fname)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_yup=True,
        export_apply=True, export_extras=True, export_cameras=False, export_lights=False,
        export_animations=False, export_texcoords=True, export_normals=True,
    )
    return path, os.path.getsize(path), tris(c)
