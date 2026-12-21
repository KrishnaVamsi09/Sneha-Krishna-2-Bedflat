# 2 Bedroom Flat – interactive 3D model

A 3D model of the flat, built from the estate agent's floor plan
(`assets/floorplan-reference.png`), with the lounge and kitchen finished to
match the viewing and listing photos. You can orbit, zoom and pan around it in
the browser.

## Open it

```bash
cd ~/Desktop/"Marriage Planning/2 Bedroom flat"
python3 tools/serve.py        # or: npm start
```

Then open **http://localhost:8765/**. It has to be served; opening `index.html`
directly from Finder won't load the model data.

## Using the viewer

| Action | How |
| --- | --- |
| Orbit | left-drag (one finger on touch) |
| Pan | right-drag, Shift-drag, or arrow keys (two fingers on touch) |
| Zoom | scroll / pinch (zooms towards the cursor) |
| Fly to a room | click its label or its name in the side panel |
| Focus a spot | double-click; zoom right in to stand inside a room |
| Views | **3D**, **Top** (plan view), **Front**, **Walk** (first-person walkthrough); keys `R` / `T` / `V` |
| Walk inside | **Walk** (`V`) or drag & drop the **Drop to walk** man icon onto any room: `WASD`/arrows to move, drag to look, click floor to walk there, `Q`/`E` turn, **Stand/Sit** (`C`), **Mouse look**, `Esc` to exit |
| Wall height | slider, or Full / Cutaway / Plan |
| Measure | **Measure** (or `M`), then click two floor points; shows metres and feet/inches |
| Toggles | room labels (`L`), doors open/closed (`D`), furniture (`F`), plan colours, original-plan overlay |
| Export | **Download 3D model (.glb)** saves the current state, including your furniture where you've put it |

Ready-made exports are in `model/`: `flat.glb` (no furniture) and
`flat-furnished.glb` (furniture in its starting layout). Both open in Blender,
macOS Preview / Reality Composer, Windows 3D Viewer and similar tools.

## Your furniture

The lounge starts with the pieces and layout from your room-planner screenshot:

* along the hallway wall: a coat stand in the corner by the door, the TV bench,
  and the fridge-freezer at the kitchen end
* along the front-door wall: a shoe cabinet and two glass-door bookcases
* in the room: the corner sofa facing the TV with its chaise towards the bookcases,
  a round rug with the nest of coffee tables, a side table at the sofa's end, and a
  striped rug inside the door

**Moving things.** Click a piece to select it, then drag it. Dragging works
across the whole flat, so you can also try pieces in other rooms.

* **Rotate:** the toolbar buttons, or `Q` / `E` (15°; hold Shift for 90°).
* **Nudge:** arrow keys, 1 cm at a time (hold Shift for 10 cm).
* **Undo / Redo:** `⌘Z` / `Ctrl+Z` undoes the last furniture move, rotation, resize, hide, mode change or reset (`⌘⇧Z` / `Ctrl+Y` redoes), or click **Undo** in the side panel.
* **Hide:** `Delete`, or the checkbox next to the piece in the side panel.
* **Deselect:** `Esc` or **Done**.
* **Distances:** while a piece is selected, dashed lines show its distance to the
  surrounding walls.
* **Overlaps:** the outline turns red, with a warning, if a piece overlaps a wall,
  the kitchen units, the radiator, a bathroom fitting or another piece. Rugs can
  go under things.
* **Snapping:** when an edge comes within 8 cm of a wall, the piece snaps flush to
  it. Hold `Alt` while dragging, or untick **Snap to walls**, to place it freely.
* **Sizes:** each piece's size is editable in the toolbar (W × D × H in cm). The
  starting sizes are typical ones for these items, so change them to your actual
  measurements.
* **Saving:** your layout and sizes save automatically in this browser.
  **Reset layout** puts everything back.

Starting sizes, W × D × H in cm:

| Piece | Size |
| --- | --- |
| FRIHETEN sofa-bed (Skiftebo dark grey) | 230 × 151 × 86 (seat 44, backrest/chaise arm 66, open seat-level end, pull-out bed 140 × 204, chaise storage) |
| Glass-door bookcase (×2) | 80 × 30 × 202 |
| Shoe cabinet | 61 × 30 × 130 |
| Coat stand | 35 × 35 × 180 |
| TV bench | 180 × 41 × 53 |
| Fridge-freezer | 60 × 66 × 186 |
| Side table | 46 × 35 × 70 |
| Nest of coffee tables | 110 × 50 × 50 |
| Round rug | 140 cm across (hidden by default; toggle in sidebar) |
| Fluffy dark grey rug (Homaxy) | 120 × 160 × 3 cm (plush shaggy pile) |
| Striped rug | 85 × 55 |
| Fiddle-leaf fig | 34 cm pot, 155 tall |
| Monstera | 38 cm pot, 115 tall |
| Snake plant | 26 cm pot, 85 tall |
| Ottoman bed (King, Bedroom 1) | 166 × 209 × 100 (black frame, footboard 38, mattress 150 × 200, inside storage 151 × 201 × 27, open height 155) |
| RÅDMANSÖ wardrobe (Bedroom 1) | 118 × 64 × 190 (brown walnut effect, 13 cm black steel legs, 2 open shelves + 4 drawers) |
| STORKLINTA 2-drawer chest (×2, Bedroom 1) | 40 × 50 × 53 (dark brown oak effect, left & right of bed) |
| MICKE tall desk + hutch (Bedroom 1) | 105 × 50 × 140 (white, 75 cm desktop, upper shelf/whiteboard hutch) |
| FLINTAN office chair (Bedroom 1) | 71 × 71 × 108 (beige mesh back, armrests, 5-star caster base) |
| Monstera (Bedroom 1) | 38 cm pot, 115 tall (by the window) |
| 5-drawer chest (Bedroom 2) | 80 × 39 × 98 (dark espresso wood, centered silver rectangular handles) |
| Rolling whiteboard (Bedroom 2) | 186 × 54 × 188 (180 × 90 cm) or 126 × 54 × 181 (120 × 90 cm), switchable in panel/toolbar |
| Rolling A-frame TV stand (Bedroom 2) | 137 × 59.5 × 113 (wood shelf 137 × 44, VESA rails, rear cable tray, casters) |
| OSKARSHAMN wing chair (Bedroom 2) | 82 × 86 × 99 (seat 54 × 54 × 44, birch legs; colour switchable: Black / Red / Grey) |
| OSKARSHAMN footstool (Bedroom 2) | 57 × 40 × 42 (storage lid, birch feet, leather pull strap; matches chair colour) |
| Sliding wardrobe (Bedroom 2) | 117 × 55 × 176 (white, 2 sliding doors open/closed toggle, rails & storage boxes) |
| AndaSeat Kaiser 3 (Bedroom 2) | 69 × 69 × 128 (maroon PVC leather, carbon-fiber back, 4D armrests, 65 mm casters) |
| Standing desk (Bedroom 2) | 120 × 60 × 75 (light natural oak rounded top, white electric T-legs, LED keypad) |
| STORKLINTA 6-drawer chest (Bedroom 2) | 140 × 50 × 75 (dark brown oak effect, 2×3 handleless drawers with recessed pulls) |
| BARLAST floor lamp (Lounge) | 34 cm X-base, 30 cm white shade, 150 tall |

### TV, decor and plants

These are attached to their furniture, so they move, rotate and resize with it:

* **TV bench:** a **65″ TV** (144 × 81 cm screen; switchable between **65″** and
  **55″** in the side panel or furniture toolbar) on a pedestal stand, a
  succulent and a vase at the ends, and books on the open shelf
* **Coat stand:** a camel coat, a navy jacket, a hoodie, a mustard scarf, a hat
  and a tote bag
* **Bookcases:** books (rows, stacks and a few leaning), plus vases, framed
  photos, a small plant, candles and a bowl. On top: a woven basket on one and a
  vase with dried stems on the other.
* **Other pieces:** a trailing pothos and a key bowl on the shoe cabinet, a
  candle on the lounge side table, two table lamps on the Bedroom 1 bedside
  chests (toggleable on/off together or individually), and a tray with a candle
  and a vase on the coffee tables, with two books on the lower shelf

The **floor plants** are separate pieces you can drag like the rest:

* **Fiddle-leaf fig:** in the corner between the bookcases and the French doors.
  This is the brightest spot in the room, and it's out of every walkway.
* **Monstera:** in the far corner beyond the sofa's side table. It's clear of the
  kitchen opening and keeps its distance from the radiator.
* **Snake plant:** in the 42 cm gap between the TV bench and the fridge. It copes
  with low light and frames the TV.

## Taken from the photos

**Lounge/diner**

* grey speckled carpet and dark grey painted walls
* silver trellis feature wallpaper on the hallway wall
* white skirting
* white 4-panel door with architraves, hung on the same side as in the photos
* radiator on the kitchen side of the French doors
* two bare-bulb pendant lights
* sockets and a light switch where the photos show them

**Kitchen**

* light-oak shaker units with matching oak plinth, cornice/pelmet trim, curved
  steel bow handles, and a black worktop with matching black upstand
* along the hob wall (with a small gap to the left): 5-slot wine rack (base and
  wall), built-in oven under the hob with integrated oak extractor hood and white
  ceiling duct boxing, drawer-door unit, and a deeper corner boiler wall cabinet
* along the sink wall (with space remaining at the lounge end): corner
  drawer-door unit, two open appliance bays with oak divider/end panels and white
  backing, sink under the wide Georgian-barred window (silver venetian blind),
  and a double wall cabinet to the right
* curved 3-spot chrome ceiling bar, dark wood-effect vinyl floor, grey walls,
  and switches/sockets placed as in the photo

**Bedroom 2**

* warm off-white painted walls, white skirting, grey speckled carpet
* Georgian-barred 2-casement window with brushed-steel curtain pole and gathered
  mid-grey eyelet curtains
* white panelled radiator directly below the window, double wall socket on the
  back wall, and a central bare-bulb ceiling pendant

**Changes to the plan**

* The **kitchen window** isn't drawn on the plan. The photos show it above the
  sink, so it has been added there, with glazing bars and a blind.
* The **kitchen opening** is a plain plastered opening with no door, about
  1.2 m wide and 2.1 m high. The plan shows it narrower.
* The **French doors** sit on a low threshold with a deep white board. They're
  shown closed.

**Measured on site**

* **Lounge–hallway door:** 87 cm of wall between the corner and the door frame,
  on the left as you face the door from the lounge. The plan draws about 48 cm.

## How accurate is it?

The drawing gives the **layout**: wall angles, which rooms connect, and where
the doors, windows and fixtures are. It isn't drawn to one consistent scale.
`tools/fit-plan.mjs` solves for the wall positions so that every junction in the
plan stays closed and each room matches the agent's stated size as closely as
the layout allows.

| Room | Stated | Model |
| --- | --- | --- |
| Lounge/Diner | 4.57 × 3.61 m | 4.58 × 3.63 m |
| Hallway | 5.44 × 1.22 m | 5.45 × 1.23 m |
| Bathroom | 2.13 × 1.73 m | 2.14 × 1.72 m |
| Ensuite | 2.43 × 1.21 m | 2.44 × 1.21 m |
| Kitchen | 2.79 × 2.57 m | 2.73 × 2.50 m |
| Bedroom 1 | 4.55 × 4.42 m | **4.14** × 4.41 m |
| Bedroom 2 | 4.20 × 4.08 m | 4.13 × **3.62** m |

**Total floor area:** the listing gives **679 sq ft (63.1 m²)** and the model's
rooms add up to **675 sq ft (62.7 m²)**.

**Bedrooms:** given the other rooms' measurements and the plan's layout, there
isn't room for the agent's bedroom figures. If the bedrooms were that size, the
flat would be about 715 sq ft, more than the listing's own figure. Measure them
at a viewing if furniture sizes matter.

**Assumptions** (not shown on the plan):

* 2.40 m ceilings; 250 mm external and 100 mm internal walls
* 2.04 m door openings, with standard UK door widths
* bedroom and bathroom window heights
* the bathroom door, which isn't drawn on the plan: it's placed on the hallway wall,
  the only practical position
* bedroom, hallway and bathroom finishes, which aren't in the photos

## Files

```
index.html, css/, js/app.js   viewer (Three.js r170, served from node_modules/)
js/flat.js                    builds the 3D model from data/plan.json (browser + Node)
js/furniture.js               your furniture pieces (browser + Node)
js/decor.js                   TV, books, ornaments, clothes, lamp and plants (merged meshes)
js/arrange.js                 select / drag / rotate / resize furniture, overlaps, distances
js/walk.js                    first-person walkthrough (eye-level movement, head-bob, wall collision, ceiling)
js/textures.js                procedural textures (carpet, oak, vinyl, wallpaper, tiles, rugs)
data/plan.json                fitted plan: walls, openings, rooms, finishes, fixtures, furniture (metres)
model/flat.glb, flat-furnished.glb   exported 3D models
tools/fit-plan.mjs            plan fitting + fixture layout → data/plan.json
tools/export-glb.mjs          data/plan.json → model/*.glb
tools/serve.py                local no-cache web server
assets/                       the original plan + a transparent copy for the overlay
```

To rebuild after editing `tools/fit-plan.mjs`, run `npm run fit && npm run export`.
