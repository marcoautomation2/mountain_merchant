# Mountain merchant

A rough prototype of a first person walking and climbing game.
You are a poor merchant in 1600 and carry goods between six mountain villages.
There are two maps, chosen in the menu.
The sky platform is for practice: each path that leaves the platform is one obstacle, and the sloping obstacles come twice, going up and going down.
The mountain roads are the map of the story.
The game starts on the sky platform, on a bench in front of a tall trunk.
The roads of the valley are easy; the pass between the lower village and the upper village is hard.

Play: https://marcoautomation2.github.io/mountain_merchant/

You need a desktop browser, a keyboard and a mouse.

- `A` and `D`: left foot and right foot.
- Left and right mouse button: left arm and right arm.
- Hold, look at the place to reach, release. A short press goes back, a long press goes far ahead.
- To walk, alternate `A` and `D` at a steady pace: a quarter to a third of a second each is a brisk walk, slower presses walk slower.
- Low branches, trunks, thick grass and roots can be held.
- Both feet together: hold briefly to lower the stance and keep walking low, hold longer to sit, tap to stand up.
- Both feet together, tap while standing: jump.
- Looking down rounds the back: the hips go back, the shoulders and the neck go forward. The spine bends and turns to keep the own torso out of the view. While holding a wall, looking down leans the body back.
- Around a trunk: hold it with one hand or with both, look past it on the side where you want to go, and walk. The hands slide around the trunk and both feet go to that side.
- On a narrow ledge the torso faces the wall and the feet open to the left and to the right, wherever you look.
- Holding hands place the torso, the torso places the hips, and the hips place the feet. Where the player looks only decides where a hand or a foot goes.
- A hand points along its arm, never toward the feet, and its elbow opens to keep the wrist straight.
- On steep ground a foot is placed together with a position of the body where every leg and arm fits; the foot turns with the knee.
- Both hands holding close together: hold both mouse buttons to pull the head up to the hands, tap to let go.
- Benches and logs with a banner: sit there to save the place. After a hard fall you start again from the last saved place.
- Sitting: tap a mouse button to put that hand behind you, hold both feet to slide the hips.
- Trading: a bubble shows what a villager gives and what the villager wants. Reach for the offered hand to agree.
- `V`: small side view (right side, left side, off). `M`: map. `R`: back to the last saved place.
- `P`: copy the state. The text holds the body and the last ten seconds of input, or up to a minute when little happens; paste it in the menu to load it.

## Files

- `vec.js`: vectors and noise.
- `soup.js`: the triangles of the world, with ray, nearest point and column queries.
- `obstacles.js`: the obstacles, used by both maps.
- `sky.js`: builds the sky platform and its courses.
- `world.js`: builds the pass, its two villages and the lists of villagers, signs and resting places.
- `land.js`: builds the valley: roads, rivers, bridges and four villages.
- `props.js`: rocks, houses, trees, benches and logs.
- `body.js`: the simulation of the body: balance, forces, steps and holds. It has no graphics.
- `flesh.js`: the only place where the pose of the body changes. A pose is accepted only if no part of the body is inside the world, inside another part of the body or inside a villager, and only if every joint is within the range of a human joint.
- `view.js`: the drawing, with three.js.
- `people.js`: how the villagers step aside and step closer. It has no graphics.
- `folk.js`: the drawing of the villagers and their bubbles.
- `record.js`: copies the state as a text, loads it and replays its input.
- `game.js`: input, trading and the main loop.

To run the game from a copy of this folder, serve the folder with any local web server and open `index.html`.
