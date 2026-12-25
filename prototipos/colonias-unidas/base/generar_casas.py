"""Escribe 02-casas.sql: la lista de casas válidas, sacada de pueblo.json.
Ojo: si se regenera pueblo.json con otros datos, cambian los identificadores de las casas."""
import json, os
aqui = os.path.dirname(os.path.abspath(__file__))
ids = [f"{c[0]:g}_{c[1]:g}" for c in json.load(open(f'{aqui}/../pueblo.json'))['casas']]
assert len(ids) == len(set(ids)), 'hay casas con el mismo identificador'
with open(f'{aqui}/02-casas.sql', 'w') as f:
    f.write('-- Casas que se pueden registrar. Generado por generar_casas.py: no editar a mano.\ninsert into velitas.casas (id) values\n')
    f.write(',\n'.join(', '.join(f"('{i}')" for i in ids[k:k + 12]) for k in range(0, len(ids), 12)) + '\non conflict do nothing;\n')
print(len(ids), 'casas')
