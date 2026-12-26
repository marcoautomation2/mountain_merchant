# Mountain merchant

A rough prototype of a first person walking and climbing game.
You are a poor merchant in 1600 and carry goods between two mountain villages.

Play: https://marcoautomation2.github.io/mountain_merchant/

You need a desktop browser, a keyboard and a mouse.

- `A` and `D`: left foot and right foot.
- Left and right mouse button: left arm and right arm.
- Hold, look at the place to reach, release. A short press goes back, a long press goes far ahead.
- Both feet together: hold briefly to lower the stance and keep walking low, hold longer to sit, tap to stand up.
- Both feet together, tap while standing: jump.
- Sitting: tap a mouse button to put that hand behind you, hold both feet to slide the hips.
- Trading: a bubble shows what a villager gives and what the villager wants. Reach for the offered hand to agree.
- `V`: small side view (right side, left side, off).

## Files

- `vec.js`: vectors and noise.
- `soup.js`: the triangles of the world, with ray, nearest point and column queries.
- `world.js`: builds the mountain, the trail and the villages.
- `body.js`: the simulation of the body. It has no graphics.
- `view.js`: the drawing, with three.js.
- `folk.js`: the villagers and their bubbles.
- `game.js`: input, trading and the main loop.

To run the game from a copy of this folder, serve the folder with any local web server and open `index.html`.
