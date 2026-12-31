# Tu comuna

Página en https://nadir-observatorio.github.io/contaminantes-mediciones/tu-comuna/

Busca una comuna y muestra lo que dicen de ella los doce mapas de contaminantes, lo que no se ha medido ahí con la distancia al punto más cercano, y a quién acudir.

- `datos.py` lee el `datos.js` de cada mapa y los límites comunales, y guarda `datos.json`.
- `construir.py` arma `index.html` y `datos.js`.
- `hacer.js` trae los textos sobre las autoridades, igual que en los mapas.

```
pip install -r requirements.txt
python datos.py <carpeta de los mapas> <límites comunales.gpkg>
python construir.py
```

## Reglas

- Cada mapa conserva su propia regla. No se suman en una nota ni en un ranking.
- Un punto cuenta en la comuna donde está. En el mar y los lagos, en la más cercana. En el aire se usa la comuna del registro.
- Un pozo marcado como dudoso en el mapa de pozos queda fuera, salvo que su nombre traiga la comuna del registro.
- El suelo de Rancagua y sus alrededores va en un recuadro aparte, solo en las diez comunas del estudio. Con menos de 10 muestras no se da un resultado.
- Que algo no aparezca no quiere decir que no exista.

Código con licencia MIT. Los datos conservan la condición de su fuente, indicada en cada mapa.

Camilo López Barra, geógrafo.
