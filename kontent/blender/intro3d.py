# AHdigital 3D intro (vertikal 9:16, 3 soniya, ostida ah-digital.uz)
import bpy, math, sys, random, os
from mathutils import Vector
OUT = sys.argv[sys.argv.index("--out") + 1]
FRAME = int(sys.argv[sys.argv.index("--frame") + 1]) if "--frame" in sys.argv else None
FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "Figtree-800.ttf")
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"
sc.cycles.samples = 32; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
sc.render.resolution_percentage = 50
sc.render.fps = 30; sc.frame_start, sc.frame_end = 1, 90
sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.4
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"

def mat(name, rgb, rough=0.35, metal=0.0, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*rgb, 1); b.inputs["Emission Strength"].default_value = emit
    return m
def srgb(h):
    h = h.lstrip("#"); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

ORANGE, CREAM, DARK, OLIVE = srgb("e08a52"), srgb("f5ead8"), srgb("201e1d"), srgb("56633f")
world = bpy.data.worlds.new("w"); sc.world = world; world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (*DARK, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.3

def key(obj, path, frame, val, interp="BEZIER"):
    setattr(obj, path, val) if not isinstance(val, tuple) else None
    if isinstance(val, tuple): getattr(obj, path)[:] = val
    obj.keyframe_insert(path, frame=frame)

# Pol (ko'zgu kabi qorong'i yuza)
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -1.2))
bpy.context.object.data.materials.append(mat("pol", tuple(x*0.6 for x in DARK), rough=0.55))

# 3D yozuv: "AH" to'q sariq, "digital" krem
def text(body, x, m, size=1.0):
    bpy.ops.object.text_add(location=(x, 0, 0), rotation=(math.radians(90), 0, 0))
    t = bpy.context.object; t.data.body = body; t.data.font = bpy.data.fonts.load(FONT)
    t.data.size = size; t.data.extrude = 0.18; t.data.bevel_depth = 0.025; t.data.bevel_resolution = 3
    t.data.align_x = "LEFT"; t.data.align_y = "CENTER"; t.data.materials.append(m); return t
grp = bpy.data.objects.new("logo", None); sc.collection.objects.link(grp)
ah = text("AH", 0, mat("ah", ORANGE, rough=0.3, metal=0.2))
dg = text("digital", 0, mat("dg", CREAM, rough=0.45))
bpy.context.view_layer.update()
wa, wd = ah.dimensions.x, dg.dimensions.x; gap = 0.04
x0 = -(wa + gap + wd) / 2
ah.location.x = x0; dg.location.x = x0 + wa + gap
ah.parent = grp; dg.parent = grp
# chiqish: aylanib, pastdan ko'tariladi
key(grp, "rotation_euler", 1, (0, 0, math.radians(-75)))
key(grp, "location", 1, (0, 0, -2.6))
key(grp, "rotation_euler", 34, (0, 0, math.radians(6)))
key(grp, "location", 34, (0, 0, 0.35))
key(grp, "rotation_euler", 90, (0, 0, math.radians(-2)))
key(grp, "location", 90, (0, 0, 0.45))

# Sayt manzili logotip ostida
bpy.ops.object.text_add(location=(0, -0.1, -0.78), rotation=(math.radians(90), 0, 0))
url = bpy.context.object; url.data.body = "ah-digital.uz"; url.data.font = bpy.data.fonts.load(FONT)
url.data.size = 0.36; url.data.extrude = 0.01; url.data.align_x = "CENTER"; url.data.align_y = "CENTER"
url.data.materials.append(mat("url", CREAM, rough=0.5, emit=0.25)); url.parent = grp
key(url, "scale", 1, (0.001, 0.001, 0.001)); key(url, "scale", 40, (0.001, 0.001, 0.001))
key(url, "scale", 52, (1.08, 1.08, 1.08)); key(url, "scale", 58, (1, 1, 1))

# Suzib yuruvchi shakllar
for i in range(26):
    kind = random.choice(["cube", "sphere", "torus"])
    loc = Vector((random.uniform(-4, 4), random.uniform(-1.5, 6), random.uniform(-1, 5)))
    if loc.y < 2 and -1.3 < loc.z < 2.0: loc.z += random.choice([-1, 1]) * 2.4
    s = random.uniform(0.08, 0.28)
    if kind == "cube": bpy.ops.mesh.primitive_cube_add(size=s * 2, location=loc)
    elif kind == "sphere": bpy.ops.mesh.primitive_uv_sphere_add(radius=s, location=loc); bpy.ops.object.shade_smooth()
    else: bpy.ops.mesh.primitive_torus_add(major_radius=s, minor_radius=s * 0.35, location=loc); bpy.ops.object.shade_smooth()
    o = bpy.context.object
    o.data.materials.append(mat(f"s{i}", random.choice([ORANGE, CREAM, OLIVE]), rough=0.4, emit=0.0))
    r0 = Vector((random.random() * 6, random.random() * 6, random.random() * 6))
    key(o, "rotation_euler", 1, tuple(r0)); key(o, "location", 1, tuple(loc - Vector((0, 0, 0.6))))
    key(o, "rotation_euler", 90, tuple(r0 + Vector((2, 1.5, 1)))); key(o, "location", 90, tuple(loc + Vector((0, 0, 0.6))))
    for fc in o.animation_data.action.fcurves if hasattr(o.animation_data.action, "fcurves") else []:
        for kp in fc.keyframe_points: kp.interpolation = "LINEAR"

# Yorug'lik
def light(kind, loc, energy, rgb, size=3):
    bpy.ops.object.light_add(type=kind, location=loc); l = bpy.context.object
    l.data.energy = energy; l.data.color = rgb
    if kind == "AREA": l.data.size = size
    l.rotation_euler = (Vector((0, 0, 0.3)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return l
light("AREA", (-4, -5, 5), 900, (1, 0.85, 0.7), 5)
light("AREA", (5, -2, 2), 500, (1, 0.6, 0.35), 3)
rim = light("AREA", (0, 6, 6), 700, (1, 0.75, 0.5), 4)

# Kamera: sekin yaqinlashadi, chuqurlik xiraligi bilan
bpy.ops.object.camera_add(); cam = bpy.context.object; sc.camera = cam
cam.data.lens = 35; cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 2.2
cam.data.dof.focus_object = grp
tgt = bpy.data.objects.new("tgt", None); sc.collection.objects.link(tgt); tgt.location = (0, 0, 0.9)
c = cam.constraints.new("TRACK_TO"); c.target = tgt; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
key(cam, "location", 1, (0.8, -12.5, 2.2)); key(cam, "location", 90, (-0.4, -10.3, 1.4))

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

mac_sozlash(sc, sys.argv)
sc.render.image_settings.file_format = "PNG"
if FRAME:
    sc.frame_set(FRAME); sc.render.filepath = OUT; bpy.ops.render.render(write_still=True)
elif OUT.endswith(".mp4"):
    mp4_chiqar(sc, OUT)
else:
    sc.render.filepath = OUT + "/f_"; bpy.ops.render.render(animation=True)
if not FRAME:
    bpy.ops.file.pack_all(); sc.render.filepath = "//render/"
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.dirname(os.path.abspath(OUT.rstrip("/"))), "ahdigital-intro.blend"))
