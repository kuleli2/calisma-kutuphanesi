"""4D Yapım Simülasyon Motoru – Blender (Cycles) gerçekçi render betiği.
Kullanım:  blender -b -P render_4d.py -- sahne.glb cikti.png [--ornek 256] [--genislik 3840] [--yukseklik 2160] [--gpu]
GLB, motorun "Sahneyi GLB olarak indir" düğmesiyle alınır. İçindeki _4D_META düğümünden kamera, güneş yönü ve tarih okunur.
Malzemeler iyileştirilir: cam (iletim), metal, su; gökyüzü fiziksel (Nishita) modelle güneş yönünden kurulur."""
import sys, math, argparse
import bpy, bmesh
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument('glb'); ap.add_argument('out')
ap.add_argument('--ornek', type=int, default=192); ap.add_argument('--genislik', type=int, default=3840); ap.add_argument('--yukseklik', type=int, default=2160)
ap.add_argument('--gok', type=float, default=0.14); ap.add_argument('--gpu', action='store_true'); ap.add_argument('--hizli', action='store_true')
A = ap.parse_args(argv)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=A.glb)
sc = bpy.context.scene

# --- üst üste gelen yüzeyler (yol kesişimi, kolon–döşeme) Cycles'ta siyah çıkar: her yüzey normali yönünde 0–3 mm kaydırılır
rg = np.random.default_rng(1)
for o in sc.objects:
    if o.type != 'MESH': continue
    me = o.data; n = len(me.vertices)
    if not n: continue
    co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co)
    no = np.empty(n * 3, np.float32); me.vertex_normals.foreach_get('vector', no)
    kay = np.repeat(rg.random(n // 4 + 1, np.float32) * 0.003, 4)[:n]
    me.vertices.foreach_set('co', (co.reshape(-1, 3) + no.reshape(-1, 3) * kay[:, None]).ravel()); me.update()

# --- meta: three.js (y yukarı) → Blender (z yukarı): (x, y, z) → (x, -z, y)
conv = lambda a: Vector((a[0], -a[2], a[1]))
meta = next((o for o in sc.objects if o.name.startswith('_4D_META')), None)
M = {k: meta[k] for k in meta.keys()} if meta else {}
def gm(k, d):
    v = M.get(k, d)
    try: return list(v)
    except TypeError: return v

# --- kesit: motordaki kesit düzleminin önünde kalan kısım kesilir (çevre hariç)
kes = gm('kesit', None)
if kes:
    kn = conv(kes[:3])
    for o in sc.objects:
        if o.type != 'MESH' or 'CEVRE_' in o.name: continue
        bm = bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-5, plane_co=kn * -kes[3], plane_no=kn, clear_inner=True)
        bm.to_mesh(o.data); bm.free()

# --- kamera
cp, ct = conv(gm('cam_p', [-60, 50, -60])), conv(gm('cam_t', [40, 10, 40]))
cam_d = bpy.data.cameras.new('Kamera'); cam = bpy.data.objects.new('Kamera', cam_d); sc.collection.objects.link(cam)
cam.location = cp; cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = (ct - cp).to_track_quat('-Z', 'Y')
asp = A.genislik / A.yukseklik; vfov = math.radians(float(gm('fov', 40)))
cam_d.sensor_fit = 'VERTICAL'; cam_d.angle_y = vfov; cam_d.clip_start = 0.1; cam_d.clip_end = 5000
sc.camera = cam

# --- güneş ve gökyüzü
sd = conv(gm('sun_dir', [-0.5, 0.6, -0.5])).normalized(); el = math.asin(max(-1, min(1, sd.z))); az = math.atan2(sd.x, sd.y)
night = bool(M.get('night', False))
sun_d = bpy.data.lights.new('Gunes', 'SUN'); sun_d.energy = 0.2 if night else 4.2; sun_d.angle = math.radians(0.55)
sun = bpy.data.objects.new('Gunes', sun_d); sc.collection.objects.link(sun); sun.rotation_mode = 'QUATERNION'; sun.rotation_quaternion = (-sd).to_track_quat('-Z', 'Y')
w = bpy.data.worlds.new('Dunya'); sc.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear()
sky = nt.nodes.new('ShaderNodeTexSky'); bg = nt.nodes.new('ShaderNodeBackground'); out = nt.nodes.new('ShaderNodeOutputWorld')
turler = [i.identifier for i in sky.bl_rna.properties['sky_type'].enum_items]   # Blender 5: MULTIPLE_SCATTERING, öncesi: NISHITA
tur = next((t for t in ('MULTIPLE_SCATTERING', 'NISHITA') if t in turler), None)
if tur:
    sky.sky_type = tur; sky.sun_elevation = max(el, -0.05); sky.sun_rotation = az; sky.altitude = 50; sky.air_density = 1.2
    sky.sun_disc = False   # güneş ayrı ışık olarak var, iki kez sayılmasın
    for k in ('aerosol_density', 'dust_density'):
        if hasattr(sky, k): setattr(sky, k, 1.5)
else:
    sky.sky_type = 'HOSEK_WILKIE'; sky.sun_direction = sd
bg.inputs['Strength'].default_value = 0.02 if night else A.gok
nt.links.new(sky.outputs['Color'], bg.inputs['Color']); nt.links.new(bg.outputs['Background'], out.inputs['Surface'])

# --- malzeme iyileştirmeleri (cam iletimi, metal, su)
for m in bpy.data.materials:
    if not m.use_nodes: continue
    p = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not p: continue
    alpha = p.inputs['Alpha'].default_value if 'Alpha' in p.inputs else 1
    met = p.inputs['Metallic'].default_value; rough = p.inputs['Roughness'].default_value
    if alpha < 0.95 and rough < 0.2:   # cam
        for k in ('Transmission Weight', 'Transmission'):
            if k in p.inputs: p.inputs[k].default_value = 1.0
        p.inputs['Alpha'].default_value = 1.0; p.inputs['Roughness'].default_value = 0.02; p.inputs['IOR'].default_value = 1.52
        p.inputs['Metallic'].default_value = 0.0
        try: m.blend_method = 'OPAQUE'
        except Exception: pass
    if 'Specular IOR Level' in p.inputs and met < 0.1: p.inputs['Specular IOR Level'].default_value = 0.45

# --- render ayarları
sc.render.engine = 'CYCLES'; cy = sc.cycles
cy.samples = 48 if A.hizli else A.ornek; cy.use_denoising = True; cy.use_adaptive_sampling = True; cy.max_bounces = 8; cy.transparent_max_bounces = 48
try: cy.denoiser = 'OPENIMAGEDENOISE'
except Exception: pass
if A.gpu:
    try:
        pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; cy.device = 'GPU'
    except Exception: pass
sc.render.resolution_x, sc.render.resolution_y = A.genislik, A.yukseklik; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX' if 'AgX' in [i.identifier for i in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Filmic'
try: sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception: pass
sc.view_settings.exposure = 0.8 if night else 0.15
sc.render.image_settings.file_format = 'PNG' if A.out.lower().endswith('.png') else 'JPEG'
sc.render.filepath = A.out
print(f"[4D] {M.get('proje', '')} – {M.get('tarih', '')}: {len(sc.objects)} nesne, {cy.samples} örnek, {A.genislik}×{A.yukseklik}")
bpy.ops.render.render(write_still=True)
print('[4D] yazıldı:', A.out)
