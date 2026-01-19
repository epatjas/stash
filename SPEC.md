# stash - spec

## stack
- react (vite)
- vanilla css
- supabase (auth, database, realtime)
- pwa (manifest, service worker, push notifications)

## database

users
- id
- phone
- name
- address
- lat/lng
- created_at

items
- id
- user_id
- name
- details (optional)
- available (boolean)
- borrowed_by_user_id (nullable)
- created_at

messages
- id
- item_id
- from_user_id
- to_user_id
- text
- created_at

## screens

home
- "stash" header
- "what are you looking for?" text
- search bar with placeholder "ie. höyryimuri"
- search button
- bottom button: "+ add stuff" if not logged in, "my stuff" if logged in

map (after search)
- full screen map centered on user area
- pins: green dot = available, orange dot = reserved
- bottom button: "+ add stuff" if not logged in, "my stuff" if logged in

item sheet (tap a pin)
- slides up from bottom
- availability badge (green "available" or orange "reserved")
- owner first name in italics
- item name large
- address
- "message" button (black, full width)
- if not logged in, message button triggers signup first

signup (triggered by message or add stuff)
- phone number input
- verification code
- name
- address (free text, used for lat/lng)

my stuff (logged in only)
- list of your items
- each shows: name, available or "lent to [name]"
- tap to edit or remove
- "+ add" button to add more items

add item flow
- grid of common items, tap to select
- optional details per item
- done

chat
- simple message thread
- first message prefilled: "hey, can i borrow your [item]? i'm [name] from [address]"
- owner can "mark as lent"
- owner can "mark as returned"

## common items grid

drill, ladder, pressure washer, carpet cleaner, roof box, bike trailer, tent, camping stove, projector, fondue set, waffle iron, hand truck, hedge trimmer, circular saw, sewing machine, ice drill, pulkka, moving dolly, paint sprayer, wallpaper steamer, car vacuum, extension cord (long), party speakers, karaoke machine, raclette grill, ice cream maker, bread machine, stand mixer, power sander, jigsaw, angle grinder, tile cutter, wet saw, dehumidifier, fan (big), space heater, clothing steamer, carpet shampooer, pressure cooker, slow cooker, air fryer, deep fryer, cotton candy machine, popcorn machine, chocolate fountain, punch bowl set, folding tables, folding chairs, canopy tent, cooler (large), camping chairs, sleeping bags, hiking poles, ski carrier, bike rack, kayak, paddleboard, metal detector, telescope, drone, gopro, camera tripod, ring light, microphone, guitar, keyboard, amp, toolbox, socket set, torque wrench, car jack, jumper cables, roof rake, snow blower, leaf blower, chainsaw, log splitter, wood chipper, generator, air compressor, nail gun, staple gun, glue gun, heat gun, soldering iron, multimeter, stud finder, laser level, other
