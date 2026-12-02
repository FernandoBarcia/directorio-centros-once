# Directorio 11

Herramienta para consultar un directorio de centros desde el navegador. Importas un JSON con los centros y los muestra en tarjetas o en lista, con búsqueda instantánea y filtros.

## Uso

1. Descarga `Directorio-ONCE.html` de la última [release](../../releases/latest) y ábrelo con doble clic. Es un único archivo, sin instalación ni internet.
2. Pulsa **Importar JSON** o arrastra el archivo a la página.
3. Busca por cualquier dato: nombre, código, localidad, teléfono… La búsqueda no distingue acentos ni mayúsculas y todas las palabras deben coincidir.

Atajos: `/` enfoca el buscador, `Esc` lo vacía. Al pulsar un centro se abre su ficha completa, con copiar ficha y ver en el mapa.

## Formato del JSON

Acepta cualquiera de estas formas:

```json
[{ "codigo": "001", "nombre": "Centro A Coruña", "localidad": "A Coruña", "provincia": "A Coruña", "telefono": "981 000 000" }]
```

```json
{ "centros": [ { "...": "..." } ] }
```

```json
{ "001": { "nombre": "Centro A Coruña" }, "002": { "nombre": "..." } }
```

Los campos se detectan por su nombre (`nombre`, `codigo`, `direccion`, `cp`, `localidad`, `provincia`, `telefono`, `email`, `tipo` y variantes). Los objetos anidados se aplanan, y cualquier otro campo aparece en la ficha de detalle.

## Desarrollo

El código está en módulos (`js/`) y necesita un servidor local para abrirse desde `index.html`. Para generar el archivo único:

```sh
npm run build   # → dist/Directorio-ONCE.html
```

## Privacidad

Todo funciona en local. El JSON no se sube a ningún sitio: se guarda solo en el `localStorage` de tu navegador para recordarlo al volver. **Vaciar** lo borra.
