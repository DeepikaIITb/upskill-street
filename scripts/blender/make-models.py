"""
Builds the app's 3D models in Blender and exports them for the web.

    blender -b -P scripts/blender/make-models.py -- public/models

For every model it writes
    <name>.glb          low-poly model, spun live in the browser (three.js)
    <name>-light.webp   512px transparent render, ink outline   (poster / light mode)
    <name>-dark.webp    same render with a cream outline        (dark mode)

Style: chunky toy shapes in the poster palette, with a cartoon outline (an "inverted hull":
a slightly bigger copy of the mesh, faces flipped, only its back shows) so the models match
the app's thick-bordered sticker look. Everything is generated from code, so it is easy to tweak
and re-run. No textures: colours are plain materials, which keeps the files tiny.
"""

import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else "public/models")
ONLY = set(argv[1:])  # optional: build just these models
os.makedirs(OUT, exist_ok=True)

# ---------- palette (same hexes as globals.css) ----------
CORAL = "#E8704F"
CORAL_LIGHT = "#F08A6B"
CORAL_DEEP = "#C2532F"
BAND = "#A7B8CB"
NAVY = "#2F3E4C"
NAVY_SOFT = "#3E5164"
PAPER = "#F3EBDC"
CREAM = "#F1E6D0"
FLAME = "#FFB27A"

OUTLINE_LIGHT = NAVY
OUTLINE_DARK = CREAM
OUTLINE_W = 0.03  # hull thickness, in model units (models are ~2 units tall)


def lin(h):
    """sRGB hex -> linear RGBA (Blender materials are linear)."""
    h = h.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i : i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


# ---------- scene helpers ----------
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.curves, bpy.data.lights, bpy.data.cameras):
        for b in list(coll):
            coll.remove(b)


_mats = {}


def mat(name, hexc, rough=0.55, metal=0.0, emit=0.0):
    key = (name, hexc)
    if key in _mats and _mats[key].name in bpy.data.materials:
        return _mats[key]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = lin(hexc)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if emit:
        p.inputs["Emission Color"].default_value = lin(hexc)
        p.inputs["Emission Strength"].default_value = emit
    m.diffuse_color = lin(hexc)
    _mats[key] = m
    return m


def outline_mat():
    m = bpy.data.materials.get("Outline") or bpy.data.materials.new("Outline")
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = lin(OUTLINE_LIGHT)
    p.inputs["Roughness"].default_value = 1.0
    p.inputs["Specular IOR Level"].default_value = 0.0
    m.use_backface_culling = True  # the whole trick: only the hull's far side shows
    return m


def active():
    return bpy.context.view_layer.objects.active


def smooth(o, angle=40):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    try:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
    except Exception:
        bpy.ops.object.shade_smooth()


def bevel(o, width, seg=2):
    md = o.modifiers.new("bevel", "BEVEL")
    md.width = width
    md.segments = seg
    md.limit_method = "ANGLE"
    md.angle_limit = math.radians(35)
    md.harden_normals = False
    return o


def part(o, material, bev=0.0, seg=2, angle=40, sm=True):
    o.data.materials.clear()
    o.data.materials.append(material)
    if bev:
        bevel(o, bev, seg)
    if sm:
        smooth(o, angle)
    return o


def cube(size, loc=(0, 0, 0), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = active()
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    return o


def cyl(r, depth, loc=(0, 0, 0), rot=(0, 0, 0), verts=32, r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, rotation=rot, vertices=verts)
    else:
        bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=depth, location=loc, rotation=rot, vertices=verts)
    return active()


def sphere(r, loc=(0, 0, 0), scale=(1, 1, 1), seg=32, rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=seg, ring_count=rings)
    o = active()
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    return o


def torus(R, r, loc=(0, 0, 0), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot, major_segments=36, minor_segments=8)
    return active()


def text(body, size, depth, loc=(0, 0, 0), rot=(math.radians(90), 0, 0)):
    """Extruded, centred text converted to a mesh. Default rotation stands it up facing -Y."""
    bpy.ops.object.text_add(location=loc, rotation=rot)
    o = active()
    o.data.body = body
    o.data.size = size
    o.data.extrude = depth
    o.data.bevel_depth = depth * 0.25
    o.data.bevel_resolution = 1
    o.data.align_x = "CENTER"
    o.data.align_y = "CENTER"
    o.data.resolution_u = 3
    bpy.ops.object.convert(target="MESH")
    active()["no_outline"] = True
    return active()


def group(objs):
    """Bake each part's modifiers, then join them into one object (origin at the world origin)."""
    for o in objs:
        apply_all(o)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    return active()


def star(r_out, r_in, depth, loc, rot):
    me = bpy.data.meshes.new("star")
    bm = bmesh.new()
    pts = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        r = r_out if i % 2 == 0 else r_in
        pts.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, 0)))
    f = bm.faces.new(pts)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in [g for g in ext["geom"] if isinstance(g, bmesh.types.BMVert)]:
        v.co.z += depth
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("star", me)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    return o


# ---------- finishing: apply, outline, join, normalise ----------
def apply_all(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    if o.type != "MESH":
        bpy.ops.object.convert(target="MESH")
    for md in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def add_hull(o, width):
    """Inverted-hull outline: copy the mesh, push every vertex out along its normal, flip faces."""
    me = o.data.copy()
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)  # weld seams so the hull has no cracks
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * width
    bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.materials.clear()
    me.materials.append(outline_mat())
    for p in me.polygons:
        p.use_smooth = True
    h = bpy.data.objects.new(o.name + "_hull", me)
    bpy.context.collection.objects.link(h)
    return h


def finish(name):
    objs = [o for o in bpy.context.scene.objects if o.type in ("MESH", "CURVE", "FONT")]
    for o in objs:
        apply_all(o)
    # normalise: centre on the bounding box, biggest side = 2 units
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    centre, k = (lo + hi) / 2, 2.0 / max(hi - lo)
    for o in objs:
        o.data.transform(__import__("mathutils").Matrix.Translation(-centre))
        o.data.transform(__import__("mathutils").Matrix.Scale(k, 4))
        o.data.update()
    hulls = [add_hull(o, OUTLINE_W) for o in objs if not o.get("no_outline")]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs + hulls:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    model = active()
    model.name = name
    model.data.name = name
    return model


# ---------- the models (front faces -Y, up is +Z) ----------
def build_chip():
    """The 'AI chip': the brain behind the course."""
    tilt = (math.radians(62), 0, 0)
    body = part(cube((1.5, 1.5, 0.22)), mat("chip", NAVY_SOFT, 0.5), bev=0.07)
    pin_m = mat("pin", PAPER, 0.35, 0.3)
    for i in range(5):
        t = -0.56 + i * 0.28
        for x, y, sx, sy in ((t, 0.86, 0.12, 0.3), (t, -0.86, 0.12, 0.3), (0.86, t, 0.3, 0.12), (-0.86, t, 0.3, 0.12)):
            part(cube((sx, sy, 0.07), loc=(x, y, -0.02)), pin_m, bev=0.02, seg=2)
    part(cube((0.95, 0.95, 0.14), loc=(0, 0, 0.14)), mat("die", CORAL, 0.45), bev=0.05)
    part(text("AI", 0.62, 0.05, loc=(0, -0.02, 0.21), rot=(0, 0, 0)), mat("ink-paper", PAPER, 0.5), sm=False)
    for o in list(bpy.context.scene.objects):
        o.rotation_euler.rotate(__import__("mathutils").Euler(tilt))
        o.location.rotate(__import__("mathutils").Euler(tilt))
    return body


def build_bubble():
    """A chat bubble with three 'typing' dots: talking to AI."""
    part(cube((2.0, 0.55, 1.35)), mat("bubble", BAND, 0.5), bev=0.4, seg=6)
    tail = cyl(0.34, 0.6, loc=(-0.55, 0, -0.78), rot=(0, math.radians(-155), 0), verts=32, r2=0.0)
    part(tail, mat("bubble", BAND, 0.5))
    for i, x in enumerate((-0.48, 0, 0.48)):
        part(sphere(0.17, loc=(x, -0.3, 0.02 + (0.06 if i == 1 else 0))), mat("dot", CORAL, 0.4))


def build_target():
    """A bullseye with a dart: the daily mission."""
    rings = [(1.0, CORAL), (0.76, PAPER), (0.52, CORAL), (0.28, PAPER), (0.11, CORAL_DEEP)]
    for i, (r, c) in enumerate(rings):
        part(cyl(r, 0.22 + i * 0.03, loc=(0, -i * 0.015, 0), rot=(math.radians(90), 0, 0), verts=40), mat("ring" + c, c, 0.5), bev=0.03, seg=2)
    # dart: built standing up (tip at the origin), then aimed in from the front-right
    shaft = part(cyl(0.045, 1.0, loc=(0, 0, 0.62), verts=16), mat("shaft", NAVY, 0.4))
    tip = part(cyl(0.07, 0.24, loc=(0, 0, 0.12), rot=(math.pi, 0, 0), verts=16, r2=0.0), mat("tip", PAPER, 0.3, 0.5))
    fins = []
    for k in range(3):
        a = math.radians(120 * k)
        fin = cube((0.26, 0.025, 0.34), loc=(math.cos(a) * 0.15, math.sin(a) * 0.15, 1.0), rot=(0, 0, a))
        fins.append(part(fin, mat("fin", BAND, 0.5), bev=0.01, seg=1))
    dart = group([shaft, tip] + fins)
    dart.rotation_euler = Vector((0.75, -0.6, 0.42)).normalized().to_track_quat("Z", "Y").to_euler()
    dart.location = (0, -0.16, 0.0)


def build_coin():
    """The streak coin, a star on both faces."""
    face = (math.radians(90), 0, 0)
    part(cyl(0.95, 0.26, rot=face, verts=40), mat("coin", CORAL, 0.35, 0.15), bev=0.06)
    for y in (-0.135, 0.135):
        part(torus(0.8, 0.045, loc=(0, y, 0), rot=face), mat("rim", CORAL_DEEP, 0.4))
    part(star(0.55, 0.24, 0.07, loc=(0, -0.13, 0), rot=(math.radians(90), 0, 0)), mat("star", PAPER, 0.45), bev=0.015, seg=2, angle=30)
    part(star(0.55, 0.24, 0.07, loc=(0, 0.13, 0), rot=(math.radians(-90), 0, 0)), mat("star", PAPER, 0.45), bev=0.015, seg=2, angle=30)


def build_sign():
    """An 'Upskill St' street sign: the app's name, as a real street."""
    # the post stops under the plates, so it never covers the lettering
    part(cyl(0.07, 1.75, loc=(0, 0, -0.33), verts=24), mat("post", NAVY, 0.45))
    part(cyl(0.32, 0.12, loc=(0, 0, -1.2), verts=32), mat("post", NAVY, 0.45), bev=0.03)
    # lower plate runs left-right of the camera's view, upper plate crosses it
    part(cube((0.07, 1.6, 0.36), loc=(0, 0, 0.72)), mat("plate2", CORAL, 0.5), bev=0.05)
    for x, r in ((0.045, math.pi / 2), (-0.045, -math.pi / 2)):
        part(text("AI AVE", 0.28, 0.014, loc=(x, 0, 0.7), rot=(math.radians(90), 0, r)), mat("ink-paper", PAPER, 0.5), sm=False)
    part(cube((1.9, 0.07, 0.42), loc=(0, 0, 1.11)), mat("plate", BAND, 0.5), bev=0.05)
    for y, r in ((-0.045, 0), (0.045, math.pi)):
        part(text("UPSKILL ST", 0.3, 0.014, loc=(0, y, 1.09), rot=(math.radians(90), 0, r)), mat("plate-ink", NAVY, 0.5), sm=False)
    part(sphere(0.11, loc=(0, 0, 1.42)), mat("cap", CORAL, 0.4))


def build_rocket():
    """A little rocket: levelling up, day by day."""
    part(cyl(0.42, 1.1, loc=(0, 0, 0), verts=32), mat("hull", PAPER, 0.45), bev=0.05)
    nose = cyl(0.42, 0.75, loc=(0, 0, 0.92), verts=32, r2=0.02)
    part(nose, mat("nose", CORAL, 0.4), bev=0.02)
    part(cyl(0.44, 0.1, loc=(0, 0, 0.5), verts=32), mat("stripe", CORAL_DEEP, 0.45), bev=0.02)
    part(torus(0.17, 0.045, loc=(0, -0.42, 0.12), rot=(math.radians(90), 0, 0)), mat("frame", NAVY, 0.4))
    part(sphere(0.15, loc=(0, -0.38, 0.12), scale=(1, 0.5, 1)), mat("glass", BAND, 0.15, 0.1))
    for k in range(3):
        a = math.radians(90 + 120 * k)
        fin = cube((0.06, 0.42, 0.5), loc=(math.cos(a) * 0.5, math.sin(a) * 0.5, -0.5), rot=(0, 0, a - math.pi / 2))
        # sweep the fin back
        fin.rotation_euler.rotate_axis("X", math.radians(0))
        part(fin, mat("fin2", CORAL, 0.45), bev=0.03)
    part(cyl(0.3, 0.22, loc=(0, 0, -0.66), verts=32, r2=0.22), mat("nozzle", NAVY, 0.4), bev=0.02)
    part(cyl(0.2, 0.55, loc=(0, 0, -1.02), rot=(math.pi, 0, 0), verts=24, r2=0.0), mat("flame", FLAME, 0.6, 0, emit=1.6))


MODELS = {
    "chip": build_chip,
    "bubble": build_bubble,
    "target": build_target,
    "coin": build_coin,
    "sign": build_sign,
    "rocket": build_rocket,
}


# ---------- export + render ----------
POSE = {"sign": -42}  # yaw for the still render, so both street names read
def export_glb(path):
    kw = dict(filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_yup=True)
    # Draco squeezes each file ~10x; the browser decodes it with three.js's DRACOLoader (public/draco)
    draco = dict(export_draco_mesh_compression_enable=True, export_draco_position_quantization=14, export_draco_normal_quantization=10)
    for extra in (dict(export_texcoords=False, export_normals=True, **draco), draco, {}):
        try:
            bpy.ops.export_scene.gltf(**kw, **extra)
            return
        except TypeError:
            continue


def setup_render(model):
    scn = bpy.context.scene
    for eng in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
        try:
            scn.render.engine = eng
            break
        except TypeError:
            continue
    scn.render.resolution_x = scn.render.resolution_y = 512
    scn.render.film_transparent = True
    scn.view_settings.view_transform = "Standard"  # keep the palette true (no filmic wash)
    scn.render.image_settings.file_format = "WEBP"
    scn.render.image_settings.color_mode = "RGBA"
    scn.render.image_settings.quality = 88
    try:
        scn.eevee.taa_render_samples = 32
    except Exception:
        pass

    world = bpy.data.worlds.new("w")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = lin("#FFF4E6")
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.9
    scn.world = world

    def light(kind, energy, loc, rot, size=1.0):
        ld = bpy.data.lights.new(kind, kind)
        ld.energy = energy
        if kind == "AREA":
            ld.size = size
        lo = bpy.data.objects.new(kind, ld)
        lo.location = loc
        lo.rotation_euler = rot
        scn.collection.objects.link(lo)

    light("SUN", 3.2, (0, 0, 0), (math.radians(50), math.radians(10), math.radians(-35)))
    light("AREA", 260, (3, -2.5, 1.5), (math.radians(70), 0, math.radians(50)), 3)
    light("AREA", 200, (-2.5, 2.5, 2.5), (math.radians(-60), 0, math.radians(-140)), 3)  # rim

    cd = bpy.data.cameras.new("cam")
    cd.lens = 50
    cam = bpy.data.objects.new("cam", cd)
    scn.collection.objects.link(cam)
    cam.location = (0, -4.6, 0.95)
    cam.rotation_euler = (Vector((0, 0, 0)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scn.camera = cam
    # three-quarter pose for the still
    model.rotation_euler = (0, 0, math.radians(POSE.get(model.name, -28)))


def render(path, outline_hex):
    m = bpy.data.materials["Outline"]
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = lin(outline_hex)
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


for name, build in MODELS.items():
    if ONLY and name not in ONLY:
        continue
    reset()
    _mats.clear()
    build()
    model = finish(name)
    bpy.ops.object.select_all(action="DESELECT")
    model.select_set(True)
    export_glb(os.path.join(OUT, f"{name}.glb"))
    setup_render(model)
    render(os.path.join(OUT, f"{name}-light.webp"), OUTLINE_LIGHT)
    render(os.path.join(OUT, f"{name}-dark.webp"), OUTLINE_DARK)
    print(f"[models] {name}: done")
