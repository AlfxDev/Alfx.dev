"""Convierte los datos de Overture Maps (carpeta cu/) en pueblo.json para el mapa 3D.
Uso: python preparar.py <carpeta con los .geojson> <salida.json>
Unidad del mapa = 2,4 m. x crece al este, z crece al sur."""
import json, math, sys, random, collections
from shapely.geometry import shape, Point, box, LineString
from shapely.ops import unary_union, nearest_points
from shapely.affinity import affine_transform
from shapely.strtree import STRtree
ent, sal = sys.argv[1:3]
X0, Y0, U = -59.6315, -26.698, 2.4
kx, ky = 111320 * math.cos(math.radians(Y0)) / U, 110800 / U
a = lambda g: affine_transform(shape(g), [kx, 0, 0, -ky, -X0 * kx, Y0 * ky])
leer = lambda t: [(a(f['geometry']), f['properties']) for f in json.load(open(f'{ent}/{t}.geojson'))['features']]
nom = lambda p: (p.get('names') or {}).get('primary')
R = 1700 / U; zona = box(-R, -R, R, R); random.seed(7)
r1 = lambda v: round(v, 1)
def anillos(g):
    out = []
    for p in getattr(g, 'geoms', [g]):
        if p.geom_type == 'Polygon' and p.area > 1: out.append([[r1(c) for xy in q.coords[:-1] for c in xy] for q in [p.exterior, *p.interiors]])
    return out
# calles
ANCHO = {'primary': 10, 'secondary': 9, 'residential': 7.5, 'unclassified': 7, 'service': 4.5, 'track': 4}
calles, vias, asf, tie = [], [], [], []
for g, p in leer('segment'):
    g = g.intersection(zona)
    if g.is_empty: continue
    for l in getattr(g, 'geoms', [g]):
        if l.geom_type != 'LineString': continue
        if p['subtype'] == 'rail': vias.append(l); continue
        c = p.get('class') or 'track'; calles.append((l, nom(p)))
        (asf if c in ('primary', 'secondary') else tie).append(l.buffer(ANCHO.get(c, 6) / U / 2, quad_segs=3))
asf, tie = unary_union(asf).simplify(.12), unary_union(tie).simplify(.12)
AC = STRtree([c for c, _ in calles]); nombradas = [(l, n) for l, n in calles if n]; AN = STRtree([l for l, _ in nombradas])
# edificios
casas, galpones, grandes, plantas = [], [], [], []
E = [g for g, _ in leer('building') if g.intersects(zona) and g.geom_type == 'Polygon']
E.sort(key=lambda g: -g.area); AE = STRtree(E); usados = set()
for i, g in enumerate(E):
    if any(j in usados and g.intersection(E[j]).area > .2 * g.area for j in AE.query(g) if j < i): continue
    usados.add(i); plantas.append(g); m2 = g.area * U * U; c = g.centroid
    if m2 > 350: grandes.append([anillos(g.simplify(.2))[0][0], round(m2)]); continue
    q = list(g.minimum_rotated_rectangle.exterior.coords)[:4]
    k = AC.geometries[AC.nearest(c)]; o = nearest_points(k, c)[0]; dx, dz = o.x - c.x, o.y - c.y
    l1, l2 = math.dist(q[0], q[1]), math.dist(q[1], q[2]); esc = math.sqrt(g.area / max(l1 * l2, .01)); mejor = None
    for (p1, p2, anc, pro) in ((q[0], q[1], l2, l1), (q[1], q[2], l1, l2)):   # normal = p1->p2
        n = math.dist(p1, p2) or 1; nx, nz = (p2[0] - p1[0]) / n, (p2[1] - p1[1]) / n
        for s in (1, -1):
            d = s * (nx * dx + nz * dz)
            if mejor is None or d > mejor[0]: mejor = (d, math.atan2(s * nx, s * nz), anc * esc, pro * esc)
    fila = [r1(c.x), r1(c.y), round(mejor[1], 2), round(mejor[2], 2), round(mejor[3], 2)]
    if m2 < 30: galpones.append(fila); continue
    j = AN.nearest(c); fila.append(nombradas[j][1] if nombradas[j][0].distance(c) < 45 / U else None); casas.append(fila)
casas.sort(key=lambda c: (c[0], c[1]))
calle_n = sorted({c[5] for c in casas if c[5]} | {n for _, n in calles if n})
for c in casas: c[5] = calle_n.index(c[5]) if c[5] else -1
# rótulos de calles: uno cada ~150 m
por = collections.defaultdict(list); rot = []
for l, n in nombradas: por[n].append(l)
for n, ls in por.items():
    puestos = []
    for l in sorted(ls, key=lambda l: -l.length):
        for t in range(1, max(2, int(l.length / 34)) + 1):
            f = (t - .5) / max(2, int(l.length / 34)); p = l.interpolate(f, normalized=True); b = l.interpolate(min(l.length, l.length * f + 1))
            if any(p.distance(z) < 62 for z in puestos) or l.length < 8: continue
            puestos.append(p); rot.append([calle_n.index(n), r1(p.x), r1(p.y), round(math.atan2(-(b.y - p.y), b.x - p.x), 2)])
# espacios
verde, agua, lugares = [], [], []
for g, p in leer('land_use'):
    c = p.get('class')
    if g.geom_type != 'Polygon' or not g.intersects(zona): continue
    if c in ('park', 'pitch', 'garden', 'playground', 'school', 'hospital', 'cemetery', 'education'): verde.append([c, anillos(g.simplify(.15))[0]])
    q = g.representative_point()
    t = {'cemetery': 'Cementerio', 'hospital': 'Hospital', 'playground': nom(p), 'school': 'Escuela 222'}.get(c) or ('Plaza' if c == 'park' and g.area * U * U > 5000 else None)
    if t: lugares.append([t, r1(q.x), r1(q.y)])
for t in ('water', 'land'):
    for g, p in leer(t):
        if g.geom_type != 'Polygon' or not g.intersects(zona) or p.get('class') not in ('water', 'pond', 'wetland'): continue
        agua.append(['estero' if t == 'land' else 'agua', anillos(g.intersection(zona).simplify(.6))[0]])
for g, p in leer('place'):
    n = nom(p) or ''
    if n.startswith('Municipalidad'): lugares.append(['Municipalidad', r1(g.x), r1(g.y)])
    if n == 'Banco Nación': lugares.append([n, r1(g.x), r1(g.y)])
# árboles (inventados): donde no hay casas, calles, canchas ni agua
from shapely import Polygon
Pol = lambda v: Polygon(list(zip(v[::2], v[1::2]))).buffer(0)
libre = STRtree([*[g.buffer(.9) for g in plantas], *[l.buffer(2.3) for l, _ in calles], *[l.buffer(2) for l in vias], *[Pol(v[1][0]) for v in verde if v[0] in ('pitch', 'cemetery')], *[Pol(v[1][0]) for v in agua]])
centro = STRtree([g.centroid for g in plantas]); arboles = []
def probar(x, y, s):
    p = Point(x, y)
    if len(libre.query(p, 'intersects')) == 0: arboles.append([r1(x), r1(y), round(s, 2), int(random.random() < .25)]); return True
for g in plantas:
    if random.random() < .5: ang = random.random() * 6.283; d = random.uniform(3, 7); probar(g.centroid.x + math.cos(ang) * d, g.centroid.y + math.sin(ang) * d, random.uniform(.7, 1.2))
for v in verde:
    if v[0] in ('park', 'school', 'hospital'):
        p = Pol(v[1][0]); x1, y1, x2, y2 = p.bounds
        for _ in range(int(p.area / 22)):
            x, y = random.uniform(x1, x2), random.uniform(y1, y2)
            if p.contains(Point(x, y)): probar(x, y, random.uniform(1, 1.5))
for _ in range(1500):
    x, y = random.uniform(-R, R), random.uniform(-R, R)
    if Point(x, y).distance(centro.geometries[centro.nearest(Point(x, y))]) > 14: probar(x, y, random.uniform(1, 2.2))
via = [[r1(v) for xy in l.simplify(.1).coords for v in xy] for l in vias]
sal_d = dict(calles=calle_n, casas=casas, galpones=galpones, grandes=grandes, tierra=anillos(tie), asfalto=anillos(asf), vias=via, rotulos=rot, verde=verde, agua=agua, lugares=lugares, arboles=arboles)
with open(sal, 'w') as f:
    f.write('{\n' + ',\n'.join(json.dumps(k) + ':[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in v) + '\n]' for k, v in sal_d.items()) + '\n}\n')
print({k: len(v) for k, v in sal_d.items()}); print(lugares); print(calle_n)
