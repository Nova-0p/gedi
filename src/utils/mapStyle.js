/*
  Recolour the base map to the गedi palette.

  The map tiles come from OpenFreeMap (free, no API key). Their default
  style is grey; here we walk through its layers once and repaint them
  in ivory and ink so the map feels like part of the app.

  A map style is a list of layers ("water", "road_minor", "place_label"…).
  We look at each layer's id and type and decide what colour it should be.
*/

export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/positron'

const COLOURS = {
  land: '#eae6da',
  water: '#c5d0c3',
  green: '#dcdcc4',
  building: '#dfdacb',
  road: '#f7f4ec',
  boundary: '#b9b5a6',
  text: '#182c25',
}

export function applyBrandColours(map) {
  for (const layer of map.getStyle().layers) {
    const id = layer.id

    // Some layers do not accept every property — ignore those and carry on.
    try {
      if (layer.type === 'background') {
        map.setPaintProperty(id, 'background-color', COLOURS.land)
      } else if (layer.type === 'fill') {
        map.setPaintProperty(id, 'fill-color', fillColourFor(id))
        if (id.includes('building')) map.setPaintProperty(id, 'fill-outline-color', COLOURS.building)
      } else if (layer.type === 'line') {
        const isRoad = /road|highway|bridge|tunnel|street|path|rail|aeroway/.test(id)
        const isWater = /water/.test(id)
        const colour = isWater ? COLOURS.water : isRoad ? COLOURS.road : COLOURS.boundary
        map.setPaintProperty(id, 'line-color', colour)
      } else if (layer.type === 'symbol') {
        map.setPaintProperty(id, 'text-color', COLOURS.text)
        map.setPaintProperty(id, 'text-halo-color', COLOURS.land)
      }
    } catch {
      // not paintable — skip
    }
  }
}

function fillColourFor(id) {
  if (id.includes('water')) return COLOURS.water
  if (id.includes('building')) return COLOURS.building
  if (/park|wood|grass|landcover|landuse/.test(id)) return COLOURS.green
  return COLOURS.land
}
