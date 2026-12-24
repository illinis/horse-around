# horse-around

A low-poly 3D browser race with four independently controlled hooves. Choose a field of 4–16 horses. The only game mode is a 100 m race.

## Run

With Node.js 22 or later, run `node server.js` and open [localhost:3000](http://localhost:3000). There are no packages to install. Set the `PORT` environment variable to use another port.

- **Race bots** starts a local race. Once the game loads, the match needs no network requests.
- **Host a lobby** creates a room with a share link and a five-character code. Guests can also choose **Create match → Join with a code**. At least two people are needed. Guests ready up, then the host starts the race. Bots fill the remaining spots.
- For a second tab on the same machine, use the localhost link. For devices on the same network, open the **Network play** address printed by the server before hosting. A localhost link on a friend's device points back to their own device.
- For internet play, run the Node server on a host all players can reach. Use a single process and keep HTTP event streams unbuffered. A static file host alone cannot run a lobby. Rooms exist in memory and disappear when everyone leaves or the server restarts.

## Race

Open **How to play** for 13 illustrated cards. Use the arrows or the topic list to jump between lessons.

- On cards 2–5, try the keys or touch buttons to take over the demo horse. The example resumes after a few seconds of inactivity.
- On cards 6–9, the horse runs for you. Practice jumping, holding the brake for runners, sliding over oil and using a carrot. Each attempt repeats after you finish or fall.
- On card 10, tap any item or press **E** to try the highlighted one against a practice rival.

**Create match** and **Join lobby** both offer 16 named horses, each with a different hat or accessory. Enter a username to appear as **Alex (Biscuit)**, or leave it blank to use the horse’s name. If your horse is taken, the lobby assigns a free horse and shows you the new name.

**Q** and **W** control the rear legs. **O** and **P** control the front. Hold a key to lift one hoof and release to push the horse forward. Touchscreens support multiple buttons at once.

Look for your red scarf. Alternate **Q + P** with **W + O** when the timing bar reaches green. Lifting too many legs together can land you on your nose.

| Difficulty | What to expect |
| --- | --- |
| Easy | Practice the original stride on a clear track. |
| Medium | The beat accelerates with clean steps. Rushing or lagging tips your balance. Press **Space** at the jump cue to clear each hurdle. |
| Hard | Watch for hurdles, runners, oil and item crates. Hold **Shift** to brake for runners or start a controlled slide through oil. Release when prompted. |

Crates grant one item at a time. Press **E** to use it. A pie slows a rival, a bell knocks a nearby horse off balance and a carrot gives you a burst of speed. Touch controls appear for every action available on the selected course.

The race ends when everyone finishes or time runs out. The 90-second limit shortens once someone wins. The remaining riders have up to 12 seconds on Easy, 15 on Medium and 18 on Hard. Unfinished horses are ranked by distance.

## Development

Run `node --test` for the automated tests.

The browser and server share a fixed 60 Hz simulation in [public/race.js](public/race.js). Solo races run in the browser. Multiplayer uses input changes over HTTP and compressed server-sent events at up to 20 updates per second. The browser interpolates poses between updates. WebGL reuses triangle buffers across frames and caps the pixel budget on large displays. Browsers without WebGL load a separate software 3D renderer capped at 30 frames per second. Web Audio synthesizes the sounds.

[Lilita One](https://fonts.google.com/specimen/Lilita+One) and [Luckiest Guy](https://fonts.google.com/specimen/Luckiest+Guy) are bundled as Latin subsets. Their licenses are in [public/fonts](public/fonts).
