"""Baja de Overture Maps la zona de Colonias Unidas. Uso: python descargar.py <carpeta de salida>
Necesita: pip install pyarrow shapely. Si hay un proxy, lo toma de HTTPS_PROXY."""
import json, os, sys, urllib.parse
import pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs
from shapely import wkb
from shapely.geometry import mapping
VERSION, O, S, E, N = '2026-12-16.0', -59.72, -26.78, -59.54, -26.62
sal = sys.argv[1]; os.makedirs(sal, exist_ok=True); op = {}
if os.environ.get('HTTPS_PROXY'):
    u = urllib.parse.urlparse(os.environ['HTTPS_PROXY']); op['proxy_options'] = dict(scheme=u.scheme or 'http', host=u.hostname, port=u.port)
    if u.username: op['proxy_options'].update(username=urllib.parse.unquote(u.username), password=urllib.parse.unquote(u.password or ''))
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', **op)
b = lambda k: pc.field('bbox', k)
for tema, tipo in [('buildings', 'building'), ('transportation', 'segment'), ('places', 'place'), ('base', 'land_use'), ('base', 'land'), ('base', 'water')]:
    d = ds.dataset(f'overturemaps-us-west-2/release/{VERSION}/theme={tema}/type={tipo}/', filesystem=s3, format='parquet')
    cols = [c for c in ['geometry', 'names', 'class', 'subtype'] if c in d.schema.names]
    filas = d.to_table(filter=(b('xmin') < E) & (b('xmax') > O) & (b('ymin') < N) & (b('ymax') > S), columns=cols, fragment_readahead=48).to_pylist()
    json.dump({'type': 'FeatureCollection', 'features': [{'type': 'Feature', 'geometry': mapping(wkb.loads(f.pop('geometry'))), 'properties': f} for f in filas]}, open(f'{sal}/{tipo}.geojson', 'w'), ensure_ascii=False)
    print(tipo, len(filas))
