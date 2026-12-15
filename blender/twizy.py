import bpy, bmesh, math, sys
from mathutils import Vector
from shapely.geometry import Polygon

OUT = sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# three-space (x, y up, z forward) -> blender (x, -z, y)
def V(x, y, z): return Vector((x, -z, y))
def T(v):  # blender -> three
    return (v.x, v.z, -v.y)

# ---------------- materials ----------------
MATS = {}
def mat(name, col, metal=0.0, rough=0.5, emit=None, emit_s=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = emit_s
    MATS[name] = m
    return m

mat('gloss', (.02, .02, .025), .5, .12)
mat('matte', (.07, .075, .085), .05, .8)
mat('white', (.95, .96, .94), .1, .25)
mat('dark', (.03, .035, .04), 0, .7)
mat('seat', (.05, .05, .055), 0, .55)
mat('carbon', (.06, .06, .06), .3, .3)
mat('led', (1, 1, 1), 0, .2, (.9, .94, 1), 1.0)
mat('amber', (1, .6, .1), 0, .3, (1, .45, 0), 1.0)
mat('tire', (.05, .055, .06), 0, .9)
mat('hubcap', (.85, .86, .88), .5, .35)
mat('hexhole', (.35, .37, .4), .2, .5)
mat('silver', (.8, .83, .86), .8, .25)
mat('diamond', (.15, .4, .9), .9, .2)
mat('glass', (.5, .62, .7), .2, .05)
mat('tint', (.02, .03, .04), .4, .08)
mat('sticker', (1, .7, .1), 0, .4)
mat('ze', (.2, .2, .22), 0, .6)
mat('mirrorglass', (.5, .7, .95), .9, .1)

# ---------------- mesh helpers ----------------
def new_obj(name, bm, material, smooth=True, ang=38):
    me = bpy.data.meshes.new(name)
    if smooth:
        for e in bm.edges:
            if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(ang):
                e.smooth = False
        for f in bm.faces: f.smooth = True
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    sc.collection.objects.link(ob)
    if material: ob.data.materials.append(MATS[material])
    return ob

def prism(pts, x0, x1):
    """polygon in (z,y) plane, extruded along x"""
    bm = bmesh.new()
    a = [bm.verts.new(V(x0, y, z)) for z, y in pts]
    b = [bm.verts.new(V(x1, y, z)) for z, y in pts]
    n = len(pts)
    bm.faces.new(a[::-1]); bm.faces.new(b)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([a[i], a[j], b[j], b[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm

def bevel_bm(bm, r, seg=3, ang=30):
    es = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(ang)]
    bmesh.ops.bevel(bm, geom=es, offset=r, segments=seg, profile=.5, affect='EDGES')

def cube_bm(cx, cy, cz, sx, sy, sz, r=0, seg=3, rx=0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    if rx:
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=__import__('mathutils').Matrix.Rotation(rx, 3, 'X'))
    bmesh.ops.translate(bm, vec=(0, 0, 0), verts=bm.verts)
    # blender size mapping: three (x,y,z) -> blender (x, z, y)
    for v in bm.verts:
        v.co = Vector((v.co.x, v.co.y, v.co.z))
    return bm

def rbox(name, cx, cy, cz, sx, sy, sz, r, material, rx=0, seg=3, ry=0, rz=0):
    """rounded box in three-space; sizes sx(x) sy(y) sz(z); rx rotation (three x axis, + = nose down? matches three)"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * sx, -v.co.z * 0 + v.co.y * sz, v.co.z * sy))  # blender (x, y=z_three, z=y_three)
    if r > 0:
        bevel_bm(bm, r, seg)
    ob = new_obj(name, bm, material)
    ob.location = V(cx, cy, cz)
    ob.rotation_euler = (rx, ry, rz)
    return ob

def grid(name, rows, material, closed_v=False, solid=0, smooth=True, two=False):
    bm = bmesh.new()
    vs = [[bm.verts.new(V(*p)) for p in row] for row in rows]
    nr = len(rows); nc = len(rows[0])
    for i in range(nr - (0 if closed_v else 1)):
        i2 = (i + 1) % nr
        for j in range(nc - 1):
            try: bm.faces.new([vs[i][j], vs[i][j + 1], vs[i2][j + 1], vs[i2][j]])
            except ValueError: pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = new_obj(name, bm, material, smooth)
    if solid:
        m = ob.modifiers.new('s', 'SOLIDIFY'); m.thickness = solid; m.offset = 0
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.modifier_apply(modifier='s')
    return ob

def planar_uv(ob, fn):
    me = ob.data
    if not me.uv_layers: me.uv_layers.new(name='UV')
    uv = me.uv_layers.active.data
    for poly in me.polygons:
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uv[li].uv = fn(*T(co))

def boolean(a, b, op='DIFFERENCE'):
    bpy.context.view_layer.objects.active = a
    m = a.modifiers.new('b', 'BOOLEAN'); m.operation = op; m.object = b; m.solver = 'EXACT'
    bpy.ops.object.modifier_apply(modifier='b')
    bpy.data.objects.remove(b, do_unlink=True)

def smooth_obj(ob, ang=35):
    bm = bmesh.new(); bm.from_mesh(ob.data)
    for e in bm.edges:
        if len(e.link_faces) == 2: e.smooth = e.calc_face_angle(0) < math.radians(ang)
    for f in bm.faces: f.smooth = True
    bm.to_mesh(ob.data); bm.free()

def rounded(pts, r_out=0.0, r_in=0.0):
    p = Polygon(pts)
    if r_in: p = p.buffer(-r_in, join_style=1, resolution=8).buffer(r_in, join_style=1, resolution=8)
    if r_out: p = p.buffer(r_out, join_style=1, resolution=8).buffer(-r_out, join_style=1, resolution=8)
    return p

def coords(poly):
    c = list(poly.exterior.coords)[:-1]
    return [(float(a), float(b)) for a, b in c]

def parent(child, par):
    child.parent = par
    child.matrix_parent_inverse = par.matrix_world.inverted()


# ---------- loft: horizontal slices (rounded, bowed rectangles) joined into one smooth skin ----------
from shapely.geometry import LineString, box as sbox
NL = 72
def slice_poly(w, zb, zf, r, bow):
    d = (zf - zb) / 2
    r = max(.004, min(r, d * .98, w * .98))
    p = sbox(-w + r, zb + r, w - r, zf - r).buffer(r, join_style=1, resolution=16) if (w > r and d > r) else sbox(-w, zb, w, zf).buffer(0)
    if bow:
        from shapely.affinity import affine_transform
        from shapely.geometry import Polygon as P2
        cz = (zb + zf) / 2
        p = P2([(x, z - bow * (x / w) ** 2 * max(0, (z - cz) / d)) for x, z in p.exterior.coords])
    return p
def ring_pts(p, n=NL):
    c = p.centroid; cx, cz = c.x, c.y; out = []
    for k in range(n):
        a = 2 * math.pi * k / n
        far = LineString([(cx, cz), (cx + 5 * math.sin(a), cz + 5 * math.cos(a))])
        q = p.exterior.intersection(far)
        if q.geom_type != 'Point':
            q = min(getattr(q, 'geoms', [q]), key=lambda g: g.distance(LineString([(cx, cz), (cx, cz)])) * -1)
        out.append((q.x, q.y))
    return out
def loft(name, slices, material, cap_top=True, cap_bot=True):
    """slices: list of (y, w, zb, zf, r, bow)"""
    bm = bmesh.new(); rings = []
    for y, w, zb, zf, r, bow in slices:
        rings.append([bm.verts.new(V(x, y, z)) for x, z in ring_pts(slice_poly(w, zb, zf, r, bow))])
    for i in range(len(rings) - 1):
        for k in range(NL):
            a, b = rings[i], rings[i + 1]
            bm.faces.new([a[k], a[(k + 1) % NL], b[(k + 1) % NL], b[k]])
    if cap_bot: bm.faces.new(rings[0][::-1])
    if cap_top: bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = new_obj(name, bm, material, ang=70)
    return ob
def front_z(slicefn, x, y):
    p = slice_poly(*slicefn(y))
    q = p.intersection(LineString([(x, -5), (x, 5)]))
    return max(c[1] for c in q.coords)
def surf(slicefn, x, y, off=0.0):
    """point on the front surface at (x, y) plus its normal, three-space"""
    e = .004
    z = front_z(slicefn, x, y)
    dzx = (front_z(slicefn, x + e, y) - front_z(slicefn, x - e, y)) / (2 * e)
    dzy = (front_z(slicefn, x, y + e) - front_z(slicefn, x, y - e)) / (2 * e)
    n = Vector((-dzx, -dzy, 1)).normalized()
    return Vector((x, y, z)) + n * off, n
def orient(ob, n3, base=(0, 0, 1)):
    """aim the object's local axis `base` (blender) along three-space normal n3"""
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = Vector(base).rotation_difference(V(*n3))

# =========================================================
# FLOOR / BODY (matte black)
# =========================================================
rbox('Floor', 0, .39, -.3, 1.14, .22, 1.7, .05, 'matte')
# front bumper block
def bump_slice(y):
    t = (y - .18) / (.66 - .18)
    zf = 1.165 - .05 * (abs(2 * t - 1) ** 3)        # top and bottom roll back
    w = .50 - .025 * (abs(2 * t - 1) ** 3)
    return (w, .40, zf, .20, .07)
BYS = [.18 + (.66 - .18) * (k / 14) for k in range(15)]
loft('Bumper', [(y,) + bump_slice(y) for y in BYS], 'matte')
# bumper top "ridge" behind Z.E. hatch
ze = rbox('ZE_plate', 0, .672, 1.02, .34, .018, .21, .012, 'ze', rx=-.10)
planar_uv(ze, lambda x, y, z: ((x + .17) / .34, (z - .915) / .21))
# rear lower bodywork
rbox('RearLower', 0, .43, -.92, .94, .36, .5, .15, 'matte', seg=6)
# rear wall (above)
rbox('RearWall', 0, .98, -1.12, 1.06, 1.0, .09, .044, 'matte', seg=4)

# tail lights + plate
mat('tail', (.6, 0, 0), 0, .3, (1, .05, .02), 1.2)
mat('plate', (.9, .9, .85), 0, .5)
for s_ in (-1, 1):
    rbox('TailLight', s_ * .41, .80, -1.172, .12, .26, .02, .008, 'tail')
rbox('Plate', 0, .60, -1.176, .30, .10, .012, .004, 'plate')
# =========================================================
# MASK (glossy nose)
# =========================================================
def mask_slice(y):
    if y <= .70:
        zf = 1.0 - .045 * ((.70 - y) / .10) ** 2
    else:
        t = min(1, (y - .70) / .30)
        zf = .50 + .50 * math.sqrt(max(0, 1 - t ** 1.6))
    zf = max(zf, .53)
    w = .50 - .03 * max(0, (y - .70) / .30) ** 2
    return (w, .46, zf, .17, .10)
MYS = [.60 + .40 * (k / 24) for k in range(25)]
loft('Mask', [(y,) + mask_slice(y) for y in MYS], 'gloss')

# diamond
def diamond():
    bm = bmesh.new()
    w, h, d = .053, .075, .014
    top = bm.verts.new(V(0, h, d)); bot = bm.verts.new(V(0, -h, d))
    l = bm.verts.new(V(-w, 0, d)); r = bm.verts.new(V(w, 0, d))
    fr = bm.verts.new(V(0, 0, d * 2.0))
    bk = [bm.verts.new(V(*p)) for p in [(0, h, 0), (-w, 0, 0), (0, -h, 0), (w, 0, 0)]]
    # front pyramid
    for a, b in [(top, l), (l, bot), (bot, r), (r, top)]:
        bm.faces.new([a, b, fr]) if False else None
    ring = [top, l, bot, r]
    for i in range(4):
        bm.faces.new([ring[i], ring[(i + 1) % 4], fr])
    bm.faces.new([bk[3], bk[2], bk[1], bk[0]])
    for i in range(4):
        bm.faces.new([ring[(i + 1) % 4], ring[i], bk[i], bk[(i + 1) % 4]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm
dia = new_obj('Diamond', diamond(), 'diamond', smooth=False)
pD, nD = surf(mask_slice, 0, .80, .002); dia.location = V(*pD); orient(dia, nD, base=(0, -1, 0))

# headlights
for s, nm in ((-1, 'L'), (1, 'R')):
    pH, nH = surf(mask_slice, s * .315, .775, .004)
    bpy.ops.mesh.primitive_torus_add(major_radius=.088, minor_radius=.014, major_segments=36, minor_segments=10, location=V(*pH))
    t = bpy.context.active_object; t.name = 'HeadRing' + nm; t.data.materials.append(MATS['silver']); smooth_obj(t); orient(t, nH)
    bpy.ops.mesh.primitive_cylinder_add(radius=.09, depth=.04, vertices=36, location=V(*(pH - nH * .01)))
    h = bpy.context.active_object; h.name = 'HeadHousing' + nm; h.data.materials.append(MATS['dark']); orient(h, nH)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.08, segments=24, ring_count=10, location=V(*pH))
    l = bpy.context.active_object; l.name = 'HeadLens' + nm; l.data.materials.append(MATS['led']); orient(l, nH)
    l.scale = (1, 1, .30)
    # indicators on the bumper corners
    pI, nI = surf(bump_slice, s * .43, .53, -.012)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.04, segments=16, ring_count=8, location=V(*pI))
    a = bpy.context.active_object; a.name = 'Indicator' + nm; a.data.materials.append(MATS['amber']); a.scale = (.8, .8, .8)

# sticker
# simpler explicit sticker with proper UVs
def make_sticker():
    dz, dy = -.4, .14
    L = math.hypot(dz, dy); tz, ty = dz / L, dy / L
    nz, ny = ty * -1, tz
    if ny < 0: nz, ny = -nz, -ny
    zc = .72; t = (zc - .90) / dz; cyy = .86 + t * dy
    off = .012
    cx, w, h = -.14, .32, .085
    bm = bmesh.new()
    pts = []
    for dv, vv in ((-.5, 0), (.5, 1)):
        for du, uu in ((-.5, 0), (.5, 1)):
            p = Vector((cx + du * w, cyy + ny * off + (-ty if False else ty) * dv * h * -1 * -1, zc + nz * off + tz * dv * h))
            # tangent pointing toward windshield is (-dz?) -> use direction from front to back
            pts.append((p, (uu, vv)))
    # explicit recompute: direction toward windshield (back/up)
    c, nrm = surf(mask_slice, cx, .935, off)
    d = nrm.cross(Vector((1, 0, 0))).normalized()
    if d.y < 0: d = -d
    vs = []
    for dv, vv in ((-.5, 0), (.5, 1)):
        for du, uu in ((-.5, 0), (.5, 1)):
            p = c + Vector((du * w, 0, 0)) + d * (dv * h)
            vs.append(bm.verts.new(V(p.x, p.y, p.z)))
    f = bm.faces.new([vs[0], vs[1], vs[3], vs[2]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = new_obj('Sticker', bm, 'sticker', smooth=False)
    uvl = ob.data.uv_layers.new(name='UV')
    # map verts by index order: vs order = (-,-),(+,-),(-,+),(+,+) -> uv
    order = [(0, 1), (1, 1), (0, 0), (1, 0)]
    vmap = {i: order[i] for i in range(4)}
    for poly in ob.data.polygons:
        for li in poly.loop_indices:
            vi = ob.data.loops[li].vertex_index
            uvl.data[li].uv = vmap[vi]
    return ob
make_sticker()

# =========================================================
# WHEELS
# =========================================================
R_TIRE = .27
def revolve_rows(profile, nseg=44, a0=0, a1=2 * math.pi, cx=0, cy=0, cz=0, closed=True):
    """profile: list of (x, r). rotates around the three-space x axis at (cy,cz)."""
    rows = []
    n = nseg if closed else nseg + 1
    for k in range(n):
        a = a0 + (a1 - a0) * k / nseg
        row = []
        for x, r in profile:
            row.append((cx + x, cy + r * math.sin(a), cz + r * math.cos(a)))
        rows.append(row)
    return rows

def wheel(s, z, name):
    cx, cy, cz = s * .60, R_TIRE, z
    # tire profile (x relative, r), built outward toward +s
    pr = [(-.065, .20), (-.065, .235), (-.052, .262), (-.03, .27), (.03, .27), (.052, .262), (.065, .235), (.065, .20)]
    pr = [(s * x, r) for x, r in pr]
    t = grid(name + '_Tire', revolve_rows(pr, 48, cx=cx, cy=cy, cz=cz), 'tire', closed_v=True)
    # hubcap: dished disc facing outward
    hp = [(0, 0), (.008, .06), (.018, .13), (.024, .19), (.020, .205), (.0, .205)]
    hp = [(s * (x + .052), r) for x, r in hp]
    h = grid(name + '_Hub', revolve_rows(hp, 40, cx=cx, cy=cy, cz=cz), 'hubcap', closed_v=True)
    h.rotation_euler = (0, 0, 0)
    # hexagons (6 around + center)
    for k in range(7):
        if k == 6: hc = (0, 0); hr = .036
        else:
            a = k * math.pi / 3; hc = (.09 * math.cos(a), .09 * math.sin(a)); hr = .050
        bm = bmesh.new()
        ring_o = []
        for i in range(6):
            a = i * math.pi / 3 + math.pi / 6
            ring_o.append((hc[0] + hr * math.cos(a), hc[1] + hr * math.sin(a)))
        xs = s * (.052 + .0245)
        vs = [bm.verts.new(V(cx + xs, cy + hy, cz + hx)) for hx, hy in ring_o]
        bm.faces.new(vs if s > 0 else vs[::-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        hexo = new_obj(f'{name}_Hex{k}', bm, 'hexhole', smooth=False)
    # center cap / logo diamond
    return t

wheel(1, .80, 'WFR'); wheel(-1, .80, 'WFL'); wheel(1, -.886, 'WRR'); wheel(-1, -.886, 'WRL')

# fenders (arches)
def fender(s, z, name, a_from, a_to, r=.305, width=.22, thick=.016):
    cx = s * .60
    prof = [(s * (-width / 2 + 0.0), r), (s * (width / 2), r)]
    # lip: flare outward
    prof = [(s * (-width / 2 + .005), r), (s * (-width / 2 + .03), r + .006), (s * (width / 2 - .03), r + .006), (s * (width / 2), r - .004)]
    rows = revolve_rows(prof, 28, a0=a_from, a1=a_to, cx=cx, cy=R_TIRE, cz=z, closed=False)
    ob = grid(name, rows, 'matte', solid=thick)
    return ob
# angle a: 0 = straight up(y,z): y = r sin a? we used y=r*sin(a), z=r*cos(a) -> a=0 forward, a=pi/2 up
d2r = math.radians
fender(1, .80, 'FendFR', d2r(-30), d2r(205)); fender(-1, .80, 'FendFL', d2r(-30), d2r(205))
fender(1, -.886, 'FendRR', d2r(-45), d2r(215), width=.22); fender(-1, -.886, 'FendRL', d2r(-45), d2r(215), width=.22)
# front fender stays toward bumper
for s in (-1, 1):
    rbox('FendStay' + str(s), s * .515, .60, .80, .08, .06, .30, .02, 'matte')
    rbox('RFendStay' + str(s), s * .515, .60, -.886, .08, .06, .30, .02, 'matte')

# =========================================================
# C-FRAME (white) + doors
# =========================================================
outer_raw = [(.58, .52), (-.95, .52), (-1.09, .62), (-1.09, 1.38), (-1.0, 1.50), (.10, 1.50), (.48, 1.08), (.67, .86), (.67, .64)]
outer = rounded(outer_raw, r_out=.10, r_in=.18)
inner = outer.buffer(-.105, join_style=1, resolution=8)
# push the inner hole forward/down edge: keep as is
for s in (-1, 1):
    a = prism(coords(outer), s * .525, s * .595)
    bevel_bm(a, .018, 3)
    A = new_obj('Frame' + ('R' if s > 0 else 'L'), a, 'white', ang=40)
    b = new_obj('hole', prism(coords(inner), s * .50, s * .62), None, smooth=False)
    boolean(A, b)
    smooth_obj(A, 40)

# rubber/black underside of sill
# roof (carbon, curved)
rows = []
nu = 16
for zz in [.12, -.2, -.5, -.8, -1.09]:
    row = []
    for i in range(nu + 1):
        x = -.58 + 1.16 * i / nu
        y = 1.462 + .034 * (1 - (x / .58) ** 2)
        row.append((x, y, zz))
    rows.append(row)
roof = grid('Roof', rows, 'carbon', solid=.028)
planar_uv(roof, lambda x, y, z: ((x + .58) / 1.16, (z + 1.09) / 1.21))
# roof edge trim front
# windshield
rows = []
for v in range(7):
    t = v / 6
    z = .50 + (.14 - .50) * t; y = 1.0 + (1.46 - 1.0) * t
    row = []
    for i in range(17):
        x = -.525 + 1.05 * i / 16
        bulge = .035 * (1 - (x / .525) ** 2)
        row.append((x, y + bulge * .35, z + bulge))
    rows.append(row)
grid('Windshield', rows, 'glass', smooth=True)
# wipers
for x, rz in ((-.22, .10), (.14, .10)):
    zc = .50 - .36 * .10; yc = 1.0 + .46 * .10
    nzv, nyv = .787, .617
    rbox('Wiper', x, yc + nyv * .014, zc + nzv * .014, .40, .012, .02, .004, 'dark', rx=.905, rz=rz)
# doors
door_in = inner.buffer(-.004, join_style=1, resolution=8)
for s, nm in ((-1, 'L'), (1, 'R')):
    hinge = V(s * .575, 1.37, .12)
    emp = bpy.data.objects.new('Door' + nm, None)
    sc.collection.objects.link(emp); emp.location = hinge
    bpy.context.view_layer.update()
    # glass panel
    g = new_obj('DoorGlass' + nm, prism(coords(door_in), s * .585, s * .597), 'tint', smooth=False)
    # carbon rim
    rim = new_obj('DoorRim' + nm, prism(coords(door_in), s * .578, s * .604), 'carbon', smooth=False)
    cut = new_obj('c', prism(coords(door_in.buffer(-.045, join_style=1, resolution=8)), s * .56, s * .62), None, smooth=False)
    boolean(rim, cut)
    planar_uv(rim, lambda x, y, z: ((z + 1) / 2.0, (y - .6) / .9))
    # lower glossy strip
    ls = new_obj('DoorLow' + nm, prism([(-.90, .66), (.45, .66), (.45, .84), (-.90, .84)], s * .582, s * .600), 'gloss', smooth=False)
    # mirror
    arm = rbox('MirrorArm' + nm, s * .625, 1.00, .50, .09, .035, .05, .01, 'dark')
    head = rbox('MirrorHead' + nm, s * .665, 1.015, .55, .05, .105, .17, .018, 'gloss', seg=3)
    mg = rbox('MirrorGlass' + nm, s * .638, 1.015, .55, .004, .085, .14, 0, 'mirrorglass')
    for ob in (g, rim, ls, arm, head, mg): parent(ob, emp)

# =========================================================
# INTERIOR
# =========================================================
def seat(zc, w, bh):
    c = rbox('SeatCushion', 0, .56, zc, w, .14, .52, .05, 'seat', seg=3)
    planar_uv(c, lambda x, y, z: (x * 2, z * 2))
    b = rbox('SeatBack', 0, .56 + bh / 2 + .04, zc - .27, w, bh, .11, .05, 'seat', seg=3, rx=-.12)
    planar_uv(b, lambda x, y, z: (x * 2, y * 2))
    for s in (-1, 1):
        bl = rbox('SeatBolster', s * (w / 2 - .02), .56 + bh / 2 + .02, zc - .24, .07, bh * .85, .12, .03, 'seat', rx=-.12)
        planar_uv(bl, lambda x, y, z: (x * 2, y * 2))
    return c
seat(-.18, .5, .62)
seat(-.78, .44, .54)
hr = rbox('Headrest', 0, 1.24, -.50, .26, .15, .09, .04, 'seat', rx=-.12)
planar_uv(hr, lambda x, y, z: (x * 2, y * 2))

# dashboard
rbox('Dash', 0, .79, .36, .98, .30, .40, .06, 'dark', seg=3)
bpy.ops.mesh.primitive_cylinder_add(radius=.03, depth=.32, vertices=12, location=V(0, .79, .13), rotation=(1.15, 0, 0))
c = bpy.context.active_object; c.name = 'Column'; c.data.materials.append(MATS['dark'])
bpy.ops.mesh.primitive_torus_add(major_radius=.135, minor_radius=.02, major_segments=32, minor_segments=10,
                                 location=V(0, .84, .04), rotation=(math.pi / 2 + .5, 0, 0))
w = bpy.context.active_object; w.name = 'SteeringWheel'; w.data.materials.append(MATS['dark']); smooth_obj(w)
bpy.ops.mesh.primitive_cylinder_add(radius=.045, depth=.035, vertices=16, location=V(0, .84, .04), rotation=(math.pi / 2 + .5, 0, 0))
w2 = bpy.context.active_object; w2.name = 'SteeringHub'; w2.data.materials.append(MATS['dark'])

# =========================================================
# EXPORT
# =========================================================
for ob in bpy.data.objects:
    if ob.type == 'MESH':
        ob.select_set(False)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_cameras=False,
                          export_lights=False, export_yup=True, export_materials='EXPORT',
                          export_image_format='NONE')
print('EXPORTED', OUT, len(bpy.data.objects))
