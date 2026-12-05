# Blender: Tekshir ilovasi — 3D telefon sahnasi (vertikal 9:16, 8 soniya)
# Ishga tushirish: python tekshir3d.py --dir <ekran rasmlari papkasi> --out kadr.png --frame 120
#                  python tekshir3d.py --dir <papka> --out /mutlaq/yol/frames
import bpy, math, sys, os, random
from mathutils import Vector
A = sys.argv
arg = lambda k, d=None: A[A.index(k) + 1] if k in A else d
OUT, DIR = arg("--out"), arg("--dir", os.path.dirname(os.path.abspath(__file__)))
FRAME = int(arg("--frame")) if "--frame" in A else None
FONT = arg("--font", os.path.join(DIR, "Figtree-800.ttf"))
random.seed(3)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"
sc.cycles.samples = 32; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
sc.render.resolution_percentage = int(arg("--pct", "50"))
sc.render.fps = 30; sc.frame_start, sc.frame_end = 1, 240
sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.35
sc.view_settings.view_transform = "Standard"

def lin(h):
    h = h.lstrip("#"); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
NAVY, GREEN, WHITE, FRAMEC = lin("0A1020"), lin("22C55E"), lin("E8EEFC"), lin("1b2740")

def pmat(name, rgb, rough=0.4, metal=0.0, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*rgb, 1); b.inputs["Emission Strength"].default_value = emit
    return m

def key(o, path, f, val):
    getattr(o, path)[:] = val; o.keyframe_insert(path, frame=f)

def ease(o, mode="BEZIER"):
    ad = o.animation_data
    if not ad or not ad.action: return
    for fc in getattr(ad.action, "fcurves", []):
        for kp in fc.keyframe_points: kp.interpolation = mode

world = bpy.data.worlds.new("w"); sc.world = world; world.use_nodes = True
bg = world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (*NAVY, 1); bg.inputs[1].default_value = 1.0

# Orqa devor: ozgina yashil nur dog'i
bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 4, 0), rotation=(math.radians(90), 0, 0))
wall = bpy.context.object; wm = bpy.data.materials.new("devor"); wm.use_nodes = True
nt = wm.node_tree; nt.nodes.clear()
o = nt.nodes.new("ShaderNodeOutputMaterial"); em = nt.nodes.new("ShaderNodeEmission")
tc = nt.nodes.new("ShaderNodeTexCoord"); gr = nt.nodes.new("ShaderNodeTexGradient"); gr.gradient_type = "SPHERICAL"
mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (0.22, 0.22, 1)
cr = nt.nodes.new("ShaderNodeValToRGB")
cr.color_ramp.elements[0].color = (*NAVY, 1); cr.color_ramp.elements[1].color = (*[x * 0.55 + n * 0.45 for x, n in zip(lin("12324a"), NAVY)], 1)
cr.color_ramp.elements[1].position = 0.55
nt.links.new(tc.outputs["Object"], mp.inputs["Vector"]); nt.links.new(mp.outputs["Vector"], gr.inputs["Vector"])
nt.links.new(gr.outputs["Fac"], cr.inputs["Fac"]); nt.links.new(cr.outputs["Color"], em.inputs["Color"])
nt.links.new(em.outputs["Emission"], o.inputs["Surface"]); wall.data.materials.append(wm)

# Telefon
W, H, D = 0.80, 1.52, 0.085
phone = bpy.data.objects.new("telefon", None); sc.collection.objects.link(phone)
bpy.ops.mesh.primitive_cube_add(size=1); body = bpy.context.object
body.scale = (W, D, H); bpy.ops.object.transform_apply(scale=True)
bv = body.modifiers.new("bevel", "BEVEL"); bv.width = 0.09; bv.segments = 12
bpy.ops.object.shade_smooth(); body.data.materials.append(pmat("korpus", FRAMEC, rough=0.25, metal=0.6))
body.parent = phone
# Ekran: uchta rasm, kalit kadrlar bilan almashinadi
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -D / 2 - 0.002, 0), rotation=(math.radians(90), 0, 0))
scr = bpy.context.object; scr.scale = (0.72, 1.40, 1); scr.parent = phone
sm = bpy.data.materials.new("ekran"); sm.use_nodes = True; nt = sm.node_tree; nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputMaterial")
imgs = [nt.nodes.new("ShaderNodeTexImage") for _ in range(3)]
for n, name in zip(imgs, ["scr-bosh.png", "scr-natija.png", "scr-ball.png"]):
    n.image = bpy.data.images.load(os.path.join(DIR, name)); n.extension = "EXTEND"
m1 = nt.nodes.new("ShaderNodeMixRGB"); m2 = nt.nodes.new("ShaderNodeMixRGB")
nt.links.new(imgs[0].outputs["Color"], m1.inputs[1]); nt.links.new(imgs[1].outputs["Color"], m1.inputs[2])
nt.links.new(m1.outputs["Color"], m2.inputs[1]); nt.links.new(imgs[2].outputs["Color"], m2.inputs[2])
e = nt.nodes.new("ShaderNodeEmission"); e.inputs["Strength"].default_value = 1.0
g = nt.nodes.new("ShaderNodeBsdfPrincipled"); g.inputs["Roughness"].default_value = 0.05
g.inputs["Base Color"].default_value = (0, 0, 0, 1)
ad = nt.nodes.new("ShaderNodeAddShader")
nt.links.new(m2.outputs["Color"], e.inputs["Color"]); nt.links.new(e.outputs[0], ad.inputs[0]); nt.links.new(g.outputs[0], ad.inputs[1])
nt.links.new(ad.outputs[0], out.inputs["Surface"]); scr.data.materials.append(sm)
for node, a, b in ((m1, 100, 110), (m2, 165, 175)):
    fac = node.inputs["Fac"]
    fac.default_value = 0; fac.keyframe_insert("default_value", frame=a)
    fac.default_value = 1; fac.keyframe_insert("default_value", frame=b)

# Telefon harakati: pastdan aylanib chiqadi, keyin sekin tebranadi
key(phone, "location", 1, (0, 0, -2.6)); key(phone, "rotation_euler", 1, (math.radians(25), 0, math.radians(200)))
key(phone, "location", 48, (0, 0, -0.08)); key(phone, "rotation_euler", 48, (0, 0, math.radians(-8)))
key(phone, "rotation_euler", 140, (math.radians(3), 0, math.radians(7)))
key(phone, "location", 240, (0, 0, 0.0)); key(phone, "rotation_euler", 240, (0, 0, math.radians(-6)))

# Yozuvlar
def text(body, z, size, m, maxw, extrude=0.04):
    bpy.ops.object.text_add(location=(0, -0.2, z), rotation=(math.radians(90), 0, 0))
    t = bpy.context.object; t.data.body = body; t.data.font = bpy.data.fonts.load(FONT)
    t.data.size = size; t.data.extrude = extrude; t.data.bevel_depth = extrude * 0.25
    t.data.align_x = "CENTER"; t.data.align_y = "CENTER"; t.data.materials.append(m)
    bpy.context.view_layer.update()
    if t.dimensions.x > maxw: t.data.size *= maxw / t.dimensions.x
    return t
title = text("Tekshir", 1.12, 0.42, pmat("sarlavha", GREEN, rough=0.3, emit=0.12), 1.45, 0.06)
sub = text("Firibgarlardan bepul himoya", -1.07, 0.12, pmat("izoh", WHITE, rough=0.5, emit=0.15), 1.5, 0.004)
for t, a in ((title, 40), (sub, 62)):
    key(t, "scale", 1, (0.001, 0.001, 0.001)); key(t, "scale", a, (0.001, 0.001, 0.001))
    key(t, "scale", a + 14, (1.08, 1.08, 1.08)); key(t, "scale", a + 20, (1, 1, 1))

# Yashil yorug' zarrachalar (orqada, xira)
gm = pmat("zarra", GREEN, emit=3)
for i in range(26):
    p = Vector((random.uniform(-2.4, 2.4), random.uniform(1.5, 3.8), random.uniform(-2.6, 2.4)))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=random.uniform(0.015, 0.05), location=p, segments=12, ring_count=8)
    s = bpy.context.object; s.data.materials.append(gm)
    key(s, "location", 1, tuple(p)); key(s, "location", 240, tuple(p + Vector((0, 0, random.uniform(0.6, 1.4)))))
    ease(s, "LINEAR")

# Yorug'lik
def light(loc, energy, rgb, size):
    bpy.ops.object.light_add(type="AREA", location=loc); l = bpy.context.object
    l.data.energy = energy; l.data.color = rgb; l.data.size = size
    l.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
light((-2.5, -3, 2.5), 160, (0.85, 0.92, 1), 2.5)
light((2.5, -1.5, -1), 90, GREEN, 1.5)
light((0, 2.5, 2), 260, (0.6, 1, 0.8), 3)

# Kamera
bpy.ops.object.camera_add(); cam = bpy.context.object; sc.camera = cam
cam.data.lens = 50; cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 4.0; cam.data.dof.focus_object = phone
tgt = bpy.data.objects.new("tgt", None); sc.collection.objects.link(tgt); tgt.location = (0, 0, 0.02)
c = cam.constraints.new("TRACK_TO"); c.target = tgt; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
key(cam, "location", 1, (0.45, -4.6, 0.2)); key(cam, "location", 240, (-0.3, -4.35, 0.1))

# --- Mac: videokarta (Metal) va to'g'ridan-to'g'ri MP4 ---
def mac_sozlash(sc, args):
    if "--gpu" in args:
        p = bpy.context.preferences.addons["cycles"].preferences
        p.compute_device_type = "METAL"; p.get_devices()
        for d in p.devices: d.use = True
        sc.cycles.device = "GPU"
    if "--pct" in args: sc.render.resolution_percentage = int(args[args.index("--pct") + 1])
    if "--samples" in args: sc.cycles.samples = int(args[args.index("--samples") + 1])
def mp4_chiqar(sc, path):
    im = sc.render.image_settings
    if hasattr(im, "media_type"): im.media_type = "VIDEO"
    im.file_format = "FFMPEG"; f = sc.render.ffmpeg
    f.format = "MPEG4"; f.codec = "H264"; f.constant_rate_factor = "HIGH"
    sc.render.filepath = path; bpy.ops.render.render(animation=True)

mac_sozlash(sc, A)
sc.render.image_settings.file_format = "PNG"
if FRAME:
    sc.frame_set(FRAME); sc.render.filepath = OUT; bpy.ops.render.render(write_still=True)
elif OUT.endswith(".mp4"):
    mp4_chiqar(sc, OUT)
else:
    sc.render.filepath = OUT.rstrip("/") + "/f_"; bpy.ops.render.render(animation=True)
    bpy.ops.file.pack_all(); sc.render.filepath = "//render/"
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.dirname(OUT.rstrip("/")), "tekshir-3d.blend"))
